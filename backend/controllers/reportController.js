const Inmate = require('../models/Inmate');
const Sentence = require('../models/Sentence');
const Visitation = require('../models/Visitation');
const MedicalRecord = require('../models/MedicalRecord');
const AuditLog = require('../models/AuditLog');

// @desc    Dashboard summary stats
// @route   GET /api/reports/dashboard
// @access  Private
const getDashboardStats = async (req, res) => {
  try {
    const { facilityId } = req.query;
    const inmateFilter = facilityId ? { facilityId } : {};

    const [
      totalActive,
      totalReleased,
      totalTransferred,
      maleCount,
      femaleCount,
      pendingVisits,
      todayAdmissions,
    ] = await Promise.all([
      Inmate.countDocuments({ ...inmateFilter, status: 'active' }),
      Inmate.countDocuments({ ...inmateFilter, status: 'released' }),
      Inmate.countDocuments({ ...inmateFilter, status: 'transferred' }),
      Inmate.countDocuments({ ...inmateFilter, status: 'active', gender: 'male' }),
      Inmate.countDocuments({ ...inmateFilter, status: 'active', gender: 'female' }),
      Visitation.countDocuments({ status: 'pending' }),
      Inmate.countDocuments({
        ...inmateFilter,
        admissionDate: { $gte: new Date(new Date().setHours(0, 0, 0, 0)) },
      }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        totalActive,
        totalReleased,
        totalTransferred,
        genderBreakdown: { male: maleCount, female: femaleCount },
        pendingVisits,
        todayAdmissions,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Monthly population report
// @route   GET /api/reports/population
// @access  Private
const getPopulationReport = async (req, res) => {
  try {
    const { facilityId, year = new Date().getFullYear() } = req.query;
    const matchFilter = facilityId ? { facilityId } : {};

    const report = await Inmate.aggregate([
      { $match: matchFilter },
      {
        $group: {
          _id: {
            month: { $month: '$admissionDate' },
            year: { $year: '$admissionDate' },
            status: '$status',
          },
          count: { $sum: 1 },
        },
      },
      { $match: { '_id.year': parseInt(year) } },
      { $sort: { '_id.month': 1 } },
    ]);

    res.status(200).json({ success: true, data: report });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Upcoming releases report
// @route   GET /api/reports/upcoming-releases
// @access  Private
const getUpcomingReleasesReport = async (req, res) => {
  try {
    const { facilityId, withinDays = 30 } = req.query;
    const thresholdDate = new Date();
    thresholdDate.setDate(thresholdDate.getDate() + parseInt(withinDays));

    const sentences = await Sentence.find({
      isActive: true,
      expectedReleaseDate: { $gte: new Date(), $lte: thresholdDate },
    }).populate({
      path: 'inmate',
      match: facilityId ? { facilityId, status: 'active' } : { status: 'active' },
      select: 'fullName prisonerPin facilityId cellBlock gender',
    });

    const results = sentences
      .filter((s) => s.inmate !== null)
      .map((s) => ({
        inmate: s.inmate,
        expectedReleaseDate: s.expectedReleaseDate,
        sentenceType: s.sentenceType,
      }));

    res.status(200).json({ success: true, count: results.length, data: results });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Visitor log report
// @route   GET /api/reports/visitor-logs
// @access  Private
const getVisitorLogsReport = async (req, res) => {
  try {
    const { startDate, endDate, facilityId } = req.query;
    const filter = { status: 'completed' };

    if (startDate || endDate) {
      filter.scheduledDate = {};
      if (startDate) filter.scheduledDate.$gte = new Date(startDate);
      if (endDate) filter.scheduledDate.$lte = new Date(endDate);
    }

    const visits = await Visitation.find(filter)
      .populate({
        path: 'inmate',
        match: facilityId ? { facilityId } : {},
        select: 'fullName prisonerPin facilityId',
      })
      .sort({ scheduledDate: -1 });

    const results = visits.filter((v) => v.inmate !== null);
    res.status(200).json({ success: true, count: results.length, data: results });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Audit trail report
// @route   GET /api/reports/audit-trail
// @access  Private/Administrator
const getAuditTrail = async (req, res) => {
  try {
    const { userId, resourceType, startDate, endDate, page = 1, limit = 50 } = req.query;
    const filter = {};
    if (userId) filter.performedBy = userId;
    if (resourceType) filter.resourceType = resourceType;
    if (startDate || endDate) {
      filter.timestamp = {};
      if (startDate) filter.timestamp.$gte = new Date(startDate);
      if (endDate) filter.timestamp.$lte = new Date(endDate);
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [logs, total] = await Promise.all([
      AuditLog.find(filter)
        .populate('performedBy', 'fullName username role')
        .skip(skip)
        .limit(parseInt(limit))
        .sort({ timestamp: -1 }),
      AuditLog.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      data: logs,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Visitor management stats for admin
// @route   GET /api/reports/visitor-stats
// @access  Private/Administrator
const getVisitorStats = async (req, res) => {
  try {
    const Visitor = require('../models/Visitor');

    const [
      totalVisitors,
      activeVisitors,
      inactiveVisitors,
      totalVisitations,
      pendingVisitations,
      approvedVisitations,
      rejectedVisitations,
      completedVisitations,
    ] = await Promise.all([
      Visitor.countDocuments({}),
      Visitor.countDocuments({ isActive: true }),
      Visitor.countDocuments({ isActive: false }),
      Visitation.countDocuments({}),
      Visitation.countDocuments({ status: 'pending' }),
      Visitation.countDocuments({ status: 'approved' }),
      Visitation.countDocuments({ status: 'rejected' }),
      Visitation.countDocuments({ status: 'completed' }),
    ]);

    // Monthly visitation requests for the last 6 months
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
    sixMonthsAgo.setDate(1);
    sixMonthsAgo.setHours(0, 0, 0, 0);

    const monthlyTrend = await Visitation.aggregate([
      { $match: { createdAt: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
            status: '$status',
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]);

    // Relationship breakdown
    const relationshipBreakdown = await Visitation.aggregate([
      { $group: { _id: '$relationshipToInmate', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    // Recent visitors (last 10 registered)
    const recentVisitors = await Visitor.find({})
      .sort({ createdAt: -1 })
      .limit(10)
      .select('fullName email idType isActive lastLogin createdAt');

    res.status(200).json({
      success: true,
      data: {
        visitors: { total: totalVisitors, active: activeVisitors, inactive: inactiveVisitors },
        visitations: {
          total: totalVisitations,
          pending: pendingVisitations,
          approved: approvedVisitations,
          rejected: rejectedVisitations,
          completed: completedVisitations,
        },
        monthlyTrend,
        relationshipBreakdown,
        recentVisitors,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getDashboardStats,
  getPopulationReport,
  getUpcomingReleasesReport,
  getVisitorLogsReport,
  getAuditTrail,
  getVisitorStats,
};
