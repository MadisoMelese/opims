const express = require('express');
const router = express.Router();
const {
  register,
  login,
  getMe,
  forgotPassword,
  verifyOtp,
  resetPassword,
} = require('../controllers/visitorAuthController');
const { protectVisitor } = require('../middleware/visitorAuth');
const { protect, authorize } = require('../middleware/auth');
const Visitor = require('../models/Visitor');

// Public
router.post('/register',        register);
router.post('/login',           login);
router.post('/forgot-password', forgotPassword);
router.post('/verify-otp',      verifyOtp);
router.post('/reset-password',  resetPassword);

// Protected (visitor token)
router.get('/me', protectVisitor, getMe);

// ── Admin routes (staff JWT + administrator role) ─────────────────────────────
router.get('/admin/list', protect, authorize('administrator'), async (req, res) => {
  try {
    const { page = 1, limit = 50, search, status } = req.query;
    const filter = {};
    if (search) {
      filter.$or = [
        { fullName: { $regex: search, $options: 'i' } },
        { email:    { $regex: search, $options: 'i' } },
        { idNumber: { $regex: search, $options: 'i' } },
      ];
    }
    if (status === 'active')   filter.isActive = true;
    if (status === 'inactive') filter.isActive = false;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [visitors, total] = await Promise.all([
      Visitor.find(filter).sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)),
      Visitor.countDocuments(filter),
    ]);
    res.status(200).json({ success: true, total, data: visitors });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.patch('/admin/:id/toggle-status', protect, authorize('administrator'), async (req, res) => {
  try {
    const visitor = await Visitor.findById(req.params.id);
    if (!visitor) return res.status(404).json({ success: false, message: 'Visitor not found.' });
    visitor.isActive = !visitor.isActive;
    await visitor.save({ validateBeforeSave: false });
    res.status(200).json({ success: true, data: visitor });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
