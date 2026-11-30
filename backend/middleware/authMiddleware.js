const jwt = require('jsonwebtoken');
const User = require('../models/User');

// ─── REQUIRED AUTH: 401 if no token ───
const protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select('-password');

      if (!user) {
        return res.status(401).json({ success: false, message: 'User no longer exists' });
      }

      req.user = user;
      return next();
    } catch (error) {
      return res.status(401).json({ success: false, message: 'Not authorized, token failed' });
    }
  }

  return res.status(401).json({ success: false, message: 'Not authorized, no token' });
};

// ─── OPTIONAL AUTH: set req.user if token valid, else continue as anonymous ───
const optionalAuth = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer')) {
    // No token — continue as anonymous user (req.user stays undefined)
    return next();
  }

  try {
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');

    if (user) {
      req.user = user;   // ✅ Set user if token valid
    }
    // If user not found, continue as anonymous
  } catch (error) {
    // Invalid token — continue as anonymous (don't 401)
    console.warn('⚠️ Optional auth: invalid token', error.message);
  }

  next();
};

// ─── ROLE AUTHORIZATION ───
const authorize = (...roles) => (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ success: false, message: 'Not authenticated' });
  }
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: `Access denied. ${req.user.role} role is not allowed`,
    });
  }
  next();
};

module.exports = { protect, optionalAuth, authorize };