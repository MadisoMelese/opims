const express = require('express');
const router = express.Router();
const {
  login,
  getMe,
  updateProfile,
  changePassword,
  adminResetPassword,
  getMyActivity,
  uploadAvatar,
} = require('../controllers/authController');
const { protect, authorize } = require('../middleware/auth');
const { upload } = require('../middleware/upload');

const {
  staffForgotPassword,
  staffVerifyOtp,
  staffResetPasswordOtp,
} = require('../controllers/visitorAuthController');

// Public
router.post('/login', login);
router.post('/forgot-password',    staffForgotPassword);
router.post('/verify-otp',         staffVerifyOtp);
router.post('/reset-password-otp', staffResetPasswordOtp);

// Any authenticated user
router.get('/me',              protect, getMe);
router.put('/profile',         protect, updateProfile);
router.put('/change-password', protect, changePassword);
router.get('/activity',        protect, getMyActivity);
router.put('/avatar',          protect, upload.single('avatar'), uploadAvatar);

// Admin only — reset another user's password
router.put('/reset-password/:userId', protect, authorize('administrator'), adminResetPassword);

module.exports = router;
