const express = require('express');
const router = express.Router();
const {
  getDashboardStats,
  getPopulationReport,
  getUpcomingReleasesReport,
  getVisitorLogsReport,
  getAuditTrail,
  getVisitorStats,
} = require('../controllers/reportController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

router.get('/dashboard', getDashboardStats);
// Population report — admin, registrar, officer
router.get('/population', authorize('administrator', 'registrar', 'prison_officer'), getPopulationReport);
// Upcoming releases — admin, registrar, officer
router.get('/upcoming-releases', authorize('administrator', 'registrar', 'prison_officer'), getUpcomingReleasesReport);
// Visitor logs — admin, officer
router.get('/visitor-logs', authorize('administrator', 'prison_officer'), getVisitorLogsReport);
// Audit trail — admin only
router.get('/audit-trail', authorize('administrator'), getAuditTrail);
// Visitor stats — admin only
router.get('/visitor-stats', authorize('administrator'), getVisitorStats);

module.exports = router;
