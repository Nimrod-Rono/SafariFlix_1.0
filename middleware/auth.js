const jwt = require('jsonwebtoken');
const User = require('../models/User');


// ─────────────────────────────────────────────
// 🔐 Helper: Extract Token
// ─────────────────────────────────────────────
const getToken = (req) => {
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer ')
  ) {
    return req.headers.authorization.split(' ')[1];
  }
  return null;
};


// ─────────────────────────────────────────────
// 🔐 Protect Routes (STRICT)
// ─────────────────────────────────────────────
exports.protect = async (req, res, next) => {
  try {
    const token = getToken(req);

    if (!token) {
      return res.status(401).json({
        message: 'Not authenticated. Please log in.',
      });
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Check user still exists
    const user = await User.findById(decoded.id).select('-password');

    if (!user) {
      return res.status(401).json({
        message: 'User no longer exists.',
      });
    }

    // Attach user to request
    req.user = user;

    next();
  } catch (err) {
    console.error('AUTH ERROR:', err.message);

    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({
        message: 'Session expired. Please log in again.',
      });
    }

    return res.status(401).json({
      message: 'Invalid token.',
    });
  }
};


// ─────────────────────────────────────────────
// 🔓 Optional Auth (NON-BLOCKING)
// ─────────────────────────────────────────────
exports.optionalAuth = async (req, res, next) => {
  try {
    const token = getToken(req);

    if (!token) return next();

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findById(decoded.id).select('-password');

    if (user) {
      req.user = user;
    }

    next();
  } catch (err) {
    // Do NOT block request
    console.warn('Optional auth failed:', err.message);
    next();
  }
};


// ─────────────────────────────────────────────
// 🚫 Role-Based Access Control
// ─────────────────────────────────────────────
exports.restrictTo = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        message: 'Not authenticated.',
      });
    }

    // Default role fallback
    const userRole = req.user.role || 'user';

    if (!roles.includes(userRole)) {
      return res.status(403).json({
        message: 'You do not have permission to perform this action.',
      });
    }

    next();
  };
};


// ─────────────────────────────────────────────
// 🔐 Generate Token (UTILITY)
// ─────────────────────────────────────────────
exports.signToken = (userId) => {
  return jwt.sign(
    { id: userId },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || '30d',
    }
  );
};