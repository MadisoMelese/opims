const Inmate = require('../models/Inmate');
const MedicalRecord = require('../models/MedicalRecord');
const { generatePIN } = require('../utils/pinGenerator');
const { toDataUri } = require('../middleware/upload');

// @desc    Get all inmates with filtering and pagination
// @route   GET /api/inmates
// @access  Private
const getInmates = async (req, res) => {
  try {
    const {
      status,
      facilityId,
      gender,
      securityLevel,
      search,
      page = 1,
      limit = 20,
    } = req.query;

    const filter = {};
    if (status) filter.status = status;
    if (facilityId) filter.facilityId = facilityId;
    if (gender) filter.gender = gender;
    if (securityLevel) filter.securityLevel = securityLevel;
    if (search) {
      filter.$or = [
        { fullName: { $regex: search, $options: 'i' } },
        { prisonerPin: { $regex: search, $options: 'i' } },
        { offenseType: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [inmates, total] = await Promise.all([
      Inmate.find(filter)
        .populate('registeredBy', 'fullName username')
        .skip(skip)
        .limit(parseInt(limit))
        .sort({ createdAt: -1 }),
      Inmate.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      data: inmates,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get single inmate by ID or PIN
// @route   GET /api/inmates/:id
// @access  Private
const getInmate = async (req, res) => {
  try {
    const query = req.params.id.startsWith('ETH-PR')
      ? { prisonerPin: req.params.id }
      : { _id: req.params.id };

    const inmate = await Inmate.findOne(query).populate('registeredBy', 'fullName username');
    if (!inmate) return res.status(404).json({ success: false, message: 'Inmate not found.' });

    res.status(200).json({ success: true, data: inmate });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Register a new inmate
// @route   POST /api/inmates
// @access  Private/Registrar, Administrator
const createInmate = async (req, res) => {
  try {
    // Check for potential duplicate using name + DOB
    const existing = await Inmate.findOne({
      fullName: req.body.fullName,
      dateOfBirth: req.body.dateOfBirth,
      status: 'active',
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'A potential duplicate record exists. Verify biometric data before proceeding.',
        existingPin: existing.prisonerPin,
      });
    }

    const pin = await generatePIN();
    const inmate = await Inmate.create({
      ...req.body,
      prisonerPin: pin,
      registeredBy: req.user._id,
    });

    // Auto-create an empty medical record for the new inmate
    await MedicalRecord.create({ inmate: inmate._id });

    res.status(201).json({ success: true, data: inmate });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update inmate details
// @route   PUT /api/inmates/:id
// @access  Private/Registrar, Prison Officer, Administrator
const updateInmate = async (req, res) => {
  try {
    // Prevent changing the PIN
    delete req.body.prisonerPin;
    delete req.body.registeredBy;

    const inmate = await Inmate.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!inmate) return res.status(404).json({ success: false, message: 'Inmate not found.' });

    res.status(200).json({ success: true, data: inmate });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update inmate status (release, transfer, etc.)
// @route   PATCH /api/inmates/:id/status
// @access  Private/Administrator, Prison Officer
const updateInmateStatus = async (req, res) => {
  try {
    const { status, releaseDate } = req.body;
    const update = { status };
    if (releaseDate) update.releaseDate = releaseDate;

    const inmate = await Inmate.findByIdAndUpdate(req.params.id, update, {
      new: true,
      runValidators: true,
    });
    if (!inmate) return res.status(404).json({ success: false, message: 'Inmate not found.' });

    res.status(200).json({ success: true, data: inmate });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get cell occupancy stats for a facility
// @route   GET /api/inmates/facility/:facilityId/occupancy
// @access  Private
const getFacilityOccupancy = async (req, res) => {
  try {
    const { facilityId } = req.params;
    const stats = await Inmate.aggregate([
      { $match: { facilityId, status: 'active' } },
      {
        $group: {
          _id: '$cellBlock',
          count: { $sum: 1 },
          cells: { $addToSet: '$cellNumber' },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    const total = stats.reduce((sum, block) => sum + block.count, 0);
    res.status(200).json({ success: true, facilityId, totalActive: total, blocks: stats });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Upload / replace inmate photograph
// @route   PUT /api/inmates/:id/photo
// @access  Private/Registrar, Administrator
const uploadInmatePhoto = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No image file provided.' });
    }

    const dataUri = toDataUri(req.file);

    const inmate = await Inmate.findByIdAndUpdate(
      req.params.id,
      { photographUrl: dataUri },
      { new: true }
    );

    if (!inmate) {
      return res.status(404).json({ success: false, message: 'Inmate not found.' });
    }

    res.status(200).json({ success: true, data: { photographUrl: inmate.photographUrl } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getInmates,
  getInmate,
  createInmate,
  updateInmate,
  updateInmateStatus,
  getFacilityOccupancy,
  uploadInmatePhoto,
};
