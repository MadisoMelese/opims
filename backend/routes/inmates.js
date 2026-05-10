const express = require('express');
const router = express.Router();
const {
  getInmates,
  getInmate,
  createInmate,
  updateInmate,
  updateInmateStatus,
  getFacilityOccupancy,
  uploadInmatePhoto,
} = require('../controllers/inmateController');
const { protect, authorize } = require('../middleware/auth');
const { audit } = require('../middleware/auditLog');
const { upload } = require('../middleware/upload');

// ── Public search — used by the visitor portal to look up inmates by name ─────
// Returns only safe fields: fullName, prisonerPin, facilityId, status
router.get('/public/search', async (req, res) => {
  try {
    const { search } = req.query;
    if (!search || search.trim().length < 2) {
      return res.status(400).json({ success: false, message: 'Search query must be at least 2 characters.' });
    }
    const Inmate = require('../models/Inmate');
    const inmates = await Inmate.find({
      fullName: { $regex: search.trim(), $options: 'i' },
      status: 'active',
    })
      .select('fullName prisonerPin facilityId')
      .limit(8)
      .sort({ fullName: 1 });

    res.status(200).json({ success: true, data: inmates });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ── All routes below require authentication ───────────────────────────────────
router.use(protect);

// Occupancy stats
router.get(
  '/facility/:facilityId/occupancy',
  authorize('administrator', 'prison_officer', 'registrar'),
  getFacilityOccupancy
);

router
  .route('/')
  .get(getInmates)
  .post(
    authorize('administrator', 'registrar'),
    audit('CREATE_INMATE', 'Inmate'),
    createInmate
  );

router
  .route('/:id')
  .get(getInmate)
  .put(
    authorize('administrator', 'registrar', 'prison_officer'),
    audit('UPDATE_INMATE', 'Inmate'),
    updateInmate
  );

router.patch(
  '/:id/status',
  authorize('administrator', 'prison_officer'),
  audit('UPDATE_INMATE_STATUS', 'Inmate'),
  updateInmateStatus
);

// Photo upload — registrar and admin only
router.put(
  '/:id/photo',
  authorize('administrator', 'registrar'),
  upload.single('photo'),
  audit('UPLOAD_INMATE_PHOTO', 'Inmate'),
  uploadInmatePhoto
);

module.exports = router;
