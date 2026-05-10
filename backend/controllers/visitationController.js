const Visitation = require('../models/Visitation');
const Inmate = require('../models/Inmate');
const {
  onVisitRequestSubmitted,
  onVisitApproved,
  onVisitRejected,
} = require('../utils/notificationService');

// @desc    Get all visitation requests (with filters)
// @route   GET /api/visitations
// @access  Private/Admin, Officer
const getVisitations = async (req, res) => {
  try {
    const { status, inmateId, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (inmateId) filter.inmate = inmateId;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [visits, total] = await Promise.all([
      Visitation.find(filter)
        .populate('inmate', 'fullName prisonerPin facilityId photographUrl')
        .populate('reviewedBy', 'fullName')
        .skip(skip)
        .limit(parseInt(limit))
        .sort({ requestedDate: 1 }),
      Visitation.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      data: visits,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get single visitation
// @route   GET /api/visitations/:id
// @access  Private
const getVisitation = async (req, res) => {
  try {
    const visit = await Visitation.findById(req.params.id)
      .populate('inmate', 'fullName prisonerPin photographUrl')
      .populate('reviewedBy', 'fullName');
    if (!visit) return res.status(404).json({ success: false, message: 'Visitation not found.' });
    res.status(200).json({ success: true, data: visit });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Book a visit (internal — by logged-in officer/admin)
// @route   POST /api/visitations
// @access  Private/Admin, Officer
const bookVisit = async (req, res) => {
  try {
    const visit = await Visitation.create({
      ...req.body,
      requestedBy: req.user._id,
    });
    res.status(201).json({ success: true, data: visit });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Public visitor submits a visit request (no login required)
// @route   POST /api/visitations/public
// @access  Public
const publicRequestVisit = async (req, res) => {
  try {
    const {
      prisonerPin,
      inmateName,        // visitor can search by name instead of PIN
      visitorName,
      visitorIdNumber,
      visitorIdType,
      visitorPhone,
      visitorEmail,
      relationshipToInmate,
      requestedDate,
      duration,
      purposeOfVisit,
    } = req.body;

    if (!visitorName || !visitorIdNumber || !relationshipToInmate || !requestedDate) {
      return res.status(400).json({
        success: false,
        message: 'Visitor name, ID number, relationship, and requested date are required.',
      });
    }

    if (!prisonerPin && !inmateName) {
      return res.status(400).json({
        success: false,
        message: 'Either Prisoner PIN or prisoner name is required.',
      });
    }

    // Look up inmate — by PIN first, then by name
    let inmate = null;
    if (prisonerPin) {
      inmate = await Inmate.findOne({
        prisonerPin: prisonerPin.trim().toUpperCase(),
        status: 'active',
      });
    }
    if (!inmate && inmateName) {
      // Case-insensitive name search — return first active match
      inmate = await Inmate.findOne({
        fullName: { $regex: new RegExp(inmateName.trim(), 'i') },
        status: 'active',
      });
    }

    if (!inmate) {
      return res.status(404).json({
        success: false,
        message: prisonerPin
          ? 'No active inmate found with that PIN. Please verify and try again.'
          : 'No active inmate found with that name. Please check the spelling and try again.',
      });
    }

    // Prevent duplicate pending requests
    const duplicate = await Visitation.findOne({
      inmate: inmate._id,
      visitorIdNumber: visitorIdNumber.trim(),
      status: 'pending',
    });
    if (duplicate) {
      return res.status(409).json({
        success: false,
        message: 'You already have a pending visit request for this inmate. Please wait for it to be reviewed.',
      });
    }

    if (new Date(requestedDate) <= new Date()) {
      return res.status(400).json({
        success: false,
        message: 'Requested visit date must be in the future.',
      });
    }

    const visit = await Visitation.create({
      inmate: inmate._id,
      visitorName: visitorName.trim(),
      visitorIdNumber: visitorIdNumber.trim(),
      visitorIdType: visitorIdType || 'national_id',
      visitorPhone: visitorPhone?.trim() || '',
      visitorEmail: visitorEmail?.trim() || '',
      relationshipToInmate,
      requestedDate: new Date(requestedDate),
      duration: duration || 30,
      notes: purposeOfVisit || '',
      status: 'pending',
      requestedBy: null,
    });

    // Fire notifications (non-blocking)
    onVisitRequestSubmitted({
      visit,
      inmate,
      visitorEmail: visitorEmail?.trim() || null,
    }).catch((e) => console.error('[NOTIFY] onVisitRequestSubmitted:', e.message));

    res.status(201).json({
      success: true,
      message: `Your visit request for ${inmate.fullName} has been submitted and is pending review.`,
      data: {
        referenceId: visit._id,
        inmateName: inmate.fullName,
        inmatePin: inmate.prisonerPin,
        facilityId: inmate.facilityId,
        requestedDate: visit.requestedDate,
        status: 'pending',
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Public visitor checks status of their request by reference ID + ID number
// @route   GET /api/visitations/public/status
// @access  Public
const publicCheckStatus = async (req, res) => {
  try {
    const { referenceId, visitorIdNumber } = req.query;

    if (!referenceId || !visitorIdNumber) {
      return res.status(400).json({
        success: false,
        message: 'Reference ID and your ID number are required.',
      });
    }

    const visit = await Visitation.findOne({
      _id: referenceId,
      visitorIdNumber: visitorIdNumber.trim(),
    }).populate('inmate', 'fullName prisonerPin facilityId');

    if (!visit) {
      return res.status(404).json({
        success: false,
        message: 'No visit request found with those details. Please check your Reference ID and ID number.',
      });
    }

    res.status(200).json({
      success: true,
      data: {
        referenceId: visit._id,
        status: visit.status,
        inmateName: visit.inmate?.fullName,
        inmatePin: visit.inmate?.prisonerPin,
        facilityId: visit.inmate?.facilityId,
        requestedDate: visit.requestedDate,
        scheduledDate: visit.scheduledDate,
        rejectionReason: visit.rejectionReason,
        submittedAt: visit.createdAt,
        visitorName: visit.visitorName,
        relationship: visit.relationshipToInmate,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Approve or reject a visit request
// @route   PATCH /api/visitations/:id/review
// @access  Private/Prison Officer, Administrator
const reviewVisit = async (req, res) => {
  try {
    const { status, scheduledDate, rejectionReason } = req.body;

    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Status must be approved or rejected.' });
    }

    const update = {
      status,
      reviewedBy: req.user._id,
      reviewedAt: new Date(),
    };

    if (status === 'approved' && scheduledDate) update.scheduledDate = scheduledDate;
    if (status === 'rejected' && rejectionReason) update.rejectionReason = rejectionReason;

    const visit = await Visitation.findByIdAndUpdate(req.params.id, update, {
      new: true,
      runValidators: true,
    });
    if (!visit) return res.status(404).json({ success: false, message: 'Visitation not found.' });

    // Fire notifications (non-blocking)
    const inmate = await Inmate.findById(visit.inmate).select('fullName prisonerPin facilityId');
    if (status === 'approved') {
      onVisitApproved({ visit, inmate, reviewerName: req.user.fullName })
        .catch((e) => console.error('[NOTIFY] onVisitApproved:', e.message));
    } else {
      onVisitRejected({ visit, inmate })
        .catch((e) => console.error('[NOTIFY] onVisitRejected:', e.message));
    }

    res.status(200).json({ success: true, data: visit });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Log actual check-in / check-out times
// @route   PATCH /api/visitations/:id/log
// @access  Private/Prison Officer
const logVisit = async (req, res) => {
  try {
    const { actualCheckInTime, actualCheckOutTime, notes } = req.body;
    const update = {};
    if (actualCheckInTime) update.actualCheckInTime = actualCheckInTime;
    if (actualCheckOutTime) {
      update.actualCheckOutTime = actualCheckOutTime;
      update.status = 'completed';
    }
    if (notes) update.notes = notes;

    const visit = await Visitation.findByIdAndUpdate(req.params.id, update, { new: true });
    if (!visit) return res.status(404).json({ success: false, message: 'Visitation not found.' });

    res.status(200).json({ success: true, data: visit });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get visit history for a specific inmate
// @route   GET /api/visitations/inmate/:inmateId/history
// @access  Private
const getInmateVisitHistory = async (req, res) => {
  try {
    const visits = await Visitation.find({ inmate: req.params.inmateId })
      .sort({ requestedDate: -1 })
      .populate('reviewedBy', 'fullName');
    res.status(200).json({ success: true, count: visits.length, data: visits });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getVisitations,
  getVisitation,
  bookVisit,
  publicRequestVisit,
  publicCheckStatus,
  reviewVisit,
  logVisit,
  getInmateVisitHistory,
};
