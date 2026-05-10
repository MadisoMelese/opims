const express = require('express');
const router = express.Router();
const {
  getMedicalRecord,
  updateBaselineHealth,
  addTreatment,
  addReferral,
  updateReferral,
  addRehabProgram,
} = require('../controllers/medicalController');
const { protect, authorize } = require('../middleware/auth');
const { audit } = require('../middleware/auditLog');

router.use(protect);

// Medical staff and administrators can access all medical routes
const medicalAccess = authorize('administrator', 'medical_staff');

router
  .route('/inmate/:inmateId')
  .get(medicalAccess, getMedicalRecord)
  .put(medicalAccess, audit('UPDATE_MEDICAL_BASELINE', 'MedicalRecord'), updateBaselineHealth);

router.post(
  '/inmate/:inmateId/treatments',
  medicalAccess,
  audit('ADD_TREATMENT', 'MedicalRecord'),
  addTreatment
);

router.post(
  '/inmate/:inmateId/referrals',
  medicalAccess,
  audit('ADD_REFERRAL', 'MedicalRecord'),
  addReferral
);

router.patch(
  '/inmate/:inmateId/referrals/:referralId',
  medicalAccess,
  audit('UPDATE_REFERRAL', 'MedicalRecord'),
  updateReferral
);

router.post(
  '/inmate/:inmateId/rehabilitation',
  authorize('administrator', 'medical_staff', 'prison_officer'),
  audit('ADD_REHAB_PROGRAM', 'MedicalRecord'),
  addRehabProgram
);

module.exports = router;
