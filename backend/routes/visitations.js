const express = require('express');
const router = express.Router();
const {
  getVisitations,
  getVisitation,
  bookVisit,
  publicRequestVisit,
  publicCheckStatus,
  reviewVisit,
  logVisit,
  getInmateVisitHistory,
} = require('../controllers/visitationController');
const { protect, authorize } = require('../middleware/auth');
const { audit } = require('../middleware/auditLog');

// ── Public routes (no auth) ───────────────────────────────────────────────────
router.post('/public',        publicRequestVisit);
router.get('/public/status',  publicCheckStatus);

// ── Visitor-authenticated routes ──────────────────────────────────────────────
// Registered visitors can submit requests with their account
const { protectVisitor } = require('../middleware/visitorAuth');
router.post('/visitor-request', protectVisitor, async (req, res) => {
  // Inject visitor details from their account
  req.body.visitorName      = req.body.visitorName      || req.visitor.fullName;
  req.body.visitorIdNumber  = req.body.visitorIdNumber  || req.visitor.idNumber;
  req.body.visitorIdType    = req.body.visitorIdType    || req.visitor.idType;
  req.body.visitorPhone     = req.body.visitorPhone     || req.visitor.phone;
  req.body.visitorEmail     = req.body.visitorEmail     || req.visitor.email;
  return publicRequestVisit(req, res);
});

router.get('/visitor-history', protectVisitor, async (req, res) => {
  try {
    const visits = await require('../models/Visitation')
      .find({ visitorIdNumber: req.visitor.idNumber })
      .populate('inmate', 'fullName prisonerPin facilityId')
      .sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: visits });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── Protected routes ──────────────────────────────────────────────────────────
router.use(protect);

router.get('/inmate/:inmateId/history', getInmateVisitHistory);

router
  .route('/')
  .get(authorize('administrator', 'prison_officer'), getVisitations)
  .post(authorize('administrator', 'prison_officer'), audit('BOOK_VISIT', 'Visitation'), bookVisit);

router
  .route('/:id')
  .get(authorize('administrator', 'prison_officer'), getVisitation);

router.patch(
  '/:id/review',
  authorize('administrator', 'prison_officer'),
  audit('REVIEW_VISIT', 'Visitation'),
  reviewVisit
);

router.patch(
  '/:id/log',
  authorize('administrator', 'prison_officer'),
  audit('LOG_VISIT', 'Visitation'),
  logVisit
);

module.exports = router;
