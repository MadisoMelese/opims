const express = require('express');
const router = express.Router();
const {
  getSentenceByInmate,
  createSentence,
  updateSentence,
  calculatePreview,
  addCourtAppearance,
  getAlerts,
} = require('../controllers/sentenceController');
const { protect, authorize } = require('../middleware/auth');
const { audit } = require('../middleware/auditLog');

router.use(protect);

// Alert dashboard — accessible to all authenticated users
router.get('/alerts', getAlerts);

// Release date preview calculator — no DB write
router.post('/calculate', calculatePreview);

// Sentence by inmate
router.get('/inmate/:inmateId', getSentenceByInmate);

router.post(
  '/',
  authorize('administrator', 'registrar'),
  audit('CREATE_SENTENCE', 'Sentence'),
  createSentence
);

router.put(
  '/:id',
  authorize('administrator', 'registrar'),
  audit('UPDATE_SENTENCE', 'Sentence'),
  updateSentence
);

router.post(
  '/:id/court-appearances',
  authorize('administrator', 'registrar', 'prison_officer'),
  audit('ADD_COURT_APPEARANCE', 'Sentence'),
  addCourtAppearance
);

module.exports = router;
