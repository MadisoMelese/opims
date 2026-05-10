const jwt = require('jsonwebtoken');
const Visitor = require('../models/Visitor');

/**
 * Middleware to protect visitor-only routes.
 * Attaches req.visitor (not req.user).
 */
const protectVisitor = async (req, res, next) => {
  let token;
  if (req.headers.authorization?.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({ success: false, message: 'Not authorized. No token provided.' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (decoded.type !== 'visitor') {
      return res.status(401).json({ success: false, message: 'Invalid token type.' });
    }

    const visitor = await Visitor.findById(decoded.id);
    if (!visitor || !visitor.isActive) {
      return res.status(401).json({ success: false, message: 'Visitor account not found or inactive.' });
    }

    req.visitor = visitor;
    next();
  } catch {
    return res.status(401).json({ success: false, message: 'Invalid or expired token.' });
  }
};

module.exports = { protectVisitor };
