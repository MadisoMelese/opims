const MedicalRecord = require('../models/MedicalRecord');

// @desc    Get medical record for an inmate
// @route   GET /api/medical/inmate/:inmateId
// @access  Private/Medical Staff, Administrator
const getMedicalRecord = async (req, res) => {
  try {
    const record = await MedicalRecord.findOne({ inmate: req.params.inmateId })
      .populate('inmate', 'fullName prisonerPin')
      .populate('lastExaminedBy', 'fullName');

    if (!record) return res.status(404).json({ success: false, message: 'Medical record not found.' });
    res.status(200).json({ success: true, data: record });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update baseline health info
// @route   PUT /api/medical/inmate/:inmateId
// @access  Private/Medical Staff, Administrator
const updateBaselineHealth = async (req, res) => {
  try {
    const allowedFields = ['bloodType', 'allergies', 'chronicConditions', 'mentalHealthStatus', 'disabilityStatus'];
    const update = {};
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) update[field] = req.body[field];
    });
    update.lastExaminedBy = req.user._id;
    update.lastExaminedAt = new Date();

    const record = await MedicalRecord.findOneAndUpdate(
      { inmate: req.params.inmateId },
      update,
      { new: true, runValidators: true }
    );
    if (!record) return res.status(404).json({ success: false, message: 'Medical record not found.' });
    res.status(200).json({ success: true, data: record });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Add a treatment entry
// @route   POST /api/medical/inmate/:inmateId/treatments
// @access  Private/Medical Staff
const addTreatment = async (req, res) => {
  try {
    const record = await MedicalRecord.findOneAndUpdate(
      { inmate: req.params.inmateId },
      {
        $push: { treatments: req.body },
        $set: { lastExaminedBy: req.user._id, lastExaminedAt: new Date() },
      },
      { new: true, runValidators: true }
    );
    if (!record) return res.status(404).json({ success: false, message: 'Medical record not found.' });
    res.status(201).json({ success: true, data: record });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Add a hospital referral
// @route   POST /api/medical/inmate/:inmateId/referrals
// @access  Private/Medical Staff
const addReferral = async (req, res) => {
  try {
    const record = await MedicalRecord.findOneAndUpdate(
      { inmate: req.params.inmateId },
      { $push: { hospitalReferrals: req.body } },
      { new: true, runValidators: true }
    );
    if (!record) return res.status(404).json({ success: false, message: 'Medical record not found.' });
    res.status(201).json({ success: true, data: record });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update a hospital referral (e.g., add return date and outcome)
// @route   PATCH /api/medical/inmate/:inmateId/referrals/:referralId
// @access  Private/Medical Staff
const updateReferral = async (req, res) => {
  try {
    const record = await MedicalRecord.findOneAndUpdate(
      { inmate: req.params.inmateId, 'hospitalReferrals._id': req.params.referralId },
      {
        $set: {
          'hospitalReferrals.$.returnDate': req.body.returnDate,
          'hospitalReferrals.$.outcome': req.body.outcome,
        },
      },
      { new: true }
    );
    if (!record) return res.status(404).json({ success: false, message: 'Record or referral not found.' });
    res.status(200).json({ success: true, data: record });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Add or update a rehabilitation program
// @route   POST /api/medical/inmate/:inmateId/rehabilitation
// @access  Private/Medical Staff, Prison Officer
const addRehabProgram = async (req, res) => {
  try {
    const record = await MedicalRecord.findOneAndUpdate(
      { inmate: req.params.inmateId },
      { $push: { rehabilitationPrograms: req.body } },
      { new: true, runValidators: true }
    );
    if (!record) return res.status(404).json({ success: false, message: 'Medical record not found.' });
    res.status(201).json({ success: true, data: record });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getMedicalRecord,
  updateBaselineHealth,
  addTreatment,
  addReferral,
  updateReferral,
  addRehabProgram,
};
