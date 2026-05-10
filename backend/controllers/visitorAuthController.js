const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const Visitor = require('../models/Visitor');
const { sendOtpEmail } = require('../utils/mailer');

const signToken = (id, type = 'visitor') =>
  jwt.sign({ id, type }, process.env.JWT_SECRET, { expiresIn: '24h' });

const OTP_EXPIRES_MS = parseInt(process.env.OTP_EXPIRES_MINUTES || '10') * 60 * 1000;

// ─── Register ─────────────────────────────────────────────────────────────────

// @desc    Register a new visitor account
// @route   POST /api/visitor/auth/register
// @access  Public
const register = async (req, res) => {
  try {
    const { fullName, email, password, phone, idNumber, idType } = req.body;

    if (!fullName || !email || !password || !idNumber) {
      return res.status(400).json({
        success: false,
        message: 'Full name, email, password, and ID number are required.',
      });
    }

    if (password.length < 8) {
      return res.status(400).json({ success: false, message: 'Password must be at least 8 characters.' });
    }

    const existing = await Visitor.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
    }

    const visitor = await Visitor.create({ fullName, email, password, phone, idNumber, idType });
    const token = signToken(visitor._id);

    visitor.password = undefined;
    res.status(201).json({ success: true, token, data: visitor });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── Login ────────────────────────────────────────────────────────────────────

// @desc    Visitor login
// @route   POST /api/visitor/auth/login
// @access  Public
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required.' });
    }

    const visitor = await Visitor.findOne({ email: email.toLowerCase() }).select('+password');
    if (!visitor || !(await visitor.comparePassword(password))) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    if (!visitor.isActive) {
      return res.status(403).json({ success: false, message: 'Account is deactivated.' });
    }

    visitor.lastLogin = new Date();
    await visitor.save({ validateBeforeSave: false });

    const token = signToken(visitor._id);
    visitor.password = undefined;
    res.status(200).json({ success: true, token, data: visitor });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── Get current visitor ──────────────────────────────────────────────────────

// @desc    Get logged-in visitor profile
// @route   GET /api/visitor/auth/me
// @access  Private (visitor token)
const getMe = async (req, res) => {
  try {
    const visitor = await Visitor.findById(req.visitor._id);
    if (!visitor) return res.status(404).json({ success: false, message: 'Visitor not found.' });
    res.status(200).json({ success: true, data: visitor });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── Forgot password — send OTP ───────────────────────────────────────────────

// @desc    Send OTP to visitor email for password reset
// @route   POST /api/visitor/auth/forgot-password
// @access  Public
const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ success: false, message: 'Email is required.' });

    const visitor = await Visitor.findOne({ email: email.toLowerCase() }).select('+resetOtp +resetOtpExpires');

    // Always return 200 to prevent email enumeration
    if (!visitor) {
      return res.status(200).json({
        success: true,
        message: 'If an account with that email exists, an OTP has been sent.',
      });
    }

    // Generate 6-digit OTP
    const otp = crypto.randomInt(100000, 999999).toString();
    const hashedOtp = crypto.createHash('sha256').update(otp).digest('hex');

    visitor.resetOtp = hashedOtp;
    visitor.resetOtpExpires = new Date(Date.now() + OTP_EXPIRES_MS);
    await visitor.save({ validateBeforeSave: false });

    // Send email non-blocking — OTP is already saved so the user can verify
    // even if the email is slightly delayed. Errors are logged, not surfaced.
    sendOtpEmail({
      to: visitor.email,
      name: visitor.fullName,
      otp,
      expiresMinutes: parseInt(process.env.OTP_EXPIRES_MINUTES || '10'),
    }).catch((err) => console.error('[OTP] Email send failed:', err.message));

    res.status(200).json({
      success: true,
      message: 'If an account with that email exists, an OTP has been sent.',
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── Verify OTP ───────────────────────────────────────────────────────────────

// @desc    Verify OTP (returns a short-lived reset token)
// @route   POST /api/visitor/auth/verify-otp
// @access  Public
const verifyOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) {
      return res.status(400).json({ success: false, message: 'Email and OTP are required.' });
    }

    const hashedOtp = crypto.createHash('sha256').update(otp.trim()).digest('hex');

    const visitor = await Visitor.findOne({
      email: email.toLowerCase(),
      resetOtp: hashedOtp,
      resetOtpExpires: { $gt: new Date() },
    }).select('+resetOtp +resetOtpExpires');

    if (!visitor) {
      return res.status(400).json({ success: false, message: 'Invalid or expired OTP.' });
    }

    // Issue a short-lived reset token (5 min)
    const resetToken = jwt.sign(
      { id: visitor._id, type: 'visitor_reset' },
      process.env.JWT_SECRET,
      { expiresIn: '5m' }
    );

    res.status(200).json({ success: true, resetToken });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── Reset password ───────────────────────────────────────────────────────────

// @desc    Reset password using the reset token from verifyOtp
// @route   POST /api/visitor/auth/reset-password
// @access  Public (requires resetToken from verifyOtp)
const resetPassword = async (req, res) => {
  try {
    const { resetToken, newPassword } = req.body;

    if (!resetToken || !newPassword) {
      return res.status(400).json({ success: false, message: 'Reset token and new password are required.' });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({ success: false, message: 'Password must be at least 8 characters.' });
    }

    let decoded;
    try {
      decoded = jwt.verify(resetToken, process.env.JWT_SECRET);
    } catch {
      return res.status(400).json({ success: false, message: 'Reset token is invalid or expired.' });
    }

    if (decoded.type !== 'visitor_reset') {
      return res.status(400).json({ success: false, message: 'Invalid reset token.' });
    }

    const visitor = await Visitor.findById(decoded.id).select('+resetOtp +resetOtpExpires');
    if (!visitor) {
      return res.status(404).json({ success: false, message: 'Visitor not found.' });
    }

    visitor.password = newPassword;
    visitor.resetOtp = undefined;
    visitor.resetOtpExpires = undefined;
    await visitor.save();

    res.status(200).json({ success: true, message: 'Password reset successfully. You can now log in.' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── Staff forgot password (OTP via email) ────────────────────────────────────

// @desc    Send OTP to staff email for password reset
// @route   POST /api/auth/forgot-password
// @access  Public
const staffForgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ success: false, message: 'Email is required.' });

    const User = require('../models/User');
    const user = await User.findOne({ email: email.toLowerCase() }).select('+resetOtp +resetOtpExpires');

    if (!user) {
      return res.status(200).json({ success: true, message: 'If an account exists, an OTP has been sent.' });
    }

    const otp = crypto.randomInt(100000, 999999).toString();
    const hashedOtp = crypto.createHash('sha256').update(otp).digest('hex');

    user.resetOtp = hashedOtp;
    user.resetOtpExpires = new Date(Date.now() + OTP_EXPIRES_MS);
    await user.save({ validateBeforeSave: false });

    // Non-blocking — response is sent immediately, email delivers async
    sendOtpEmail({
      to: user.email,
      name: user.fullName,
      otp,
      expiresMinutes: parseInt(process.env.OTP_EXPIRES_MINUTES || '10'),
    }).catch((err) => console.error('[OTP] Staff email send failed:', err.message));

    res.status(200).json({ success: true, message: 'If an account exists, an OTP has been sent.' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Verify staff OTP and return reset token
// @route   POST /api/auth/verify-otp
// @access  Public
const staffVerifyOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) return res.status(400).json({ success: false, message: 'Email and OTP required.' });

    const User = require('../models/User');
    const hashedOtp = crypto.createHash('sha256').update(otp.trim()).digest('hex');

    const user = await User.findOne({
      email: email.toLowerCase(),
      resetOtp: hashedOtp,
      resetOtpExpires: { $gt: new Date() },
    }).select('+resetOtp +resetOtpExpires');

    if (!user) return res.status(400).json({ success: false, message: 'Invalid or expired OTP.' });

    const resetToken = jwt.sign(
      { id: user._id, type: 'staff_reset' },
      process.env.JWT_SECRET,
      { expiresIn: '5m' }
    );

    res.status(200).json({ success: true, resetToken });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Reset staff password using reset token
// @route   POST /api/auth/reset-password-otp
// @access  Public
const staffResetPasswordOtp = async (req, res) => {
  try {
    const { resetToken, newPassword } = req.body;
    if (!resetToken || !newPassword) return res.status(400).json({ success: false, message: 'Token and password required.' });
    if (newPassword.length < 8) return res.status(400).json({ success: false, message: 'Password must be at least 8 characters.' });

    let decoded;
    try { decoded = jwt.verify(resetToken, process.env.JWT_SECRET); }
    catch { return res.status(400).json({ success: false, message: 'Reset token invalid or expired.' }); }

    if (decoded.type !== 'staff_reset') return res.status(400).json({ success: false, message: 'Invalid token type.' });

    const User = require('../models/User');
    const user = await User.findById(decoded.id).select('+resetOtp +resetOtpExpires');
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });

    user.password = newPassword;
    user.resetOtp = undefined;
    user.resetOtpExpires = undefined;
    await user.save();

    res.status(200).json({ success: true, message: 'Password reset successfully.' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  register, login, getMe,
  forgotPassword, verifyOtp, resetPassword,
  staffForgotPassword, staffVerifyOtp, staffResetPasswordOtp,
};
