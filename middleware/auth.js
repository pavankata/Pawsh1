const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Middleware 1: Check if user is logged in
exports.protect = async (req, res, next) => { // 'next' is required here!
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = await User.findById(decoded.id).select('-password');
      next(); // Move on to the route handler
    } catch (error) {
      console.error(error);
      return res.status(401).json({ message: 'Not authorized, token failed' });
    }
  }

  if (!token) {
    return res.status(401).json({ message: 'Not authorized, no token' });
  }
};

// Middleware 2: Check if user is an ADMIN
exports.admin = (req, res, next) => { // 'next' is required here!
  if (req.user && req.user.role === 'admin') {
    next(); // They are an admin! Proceed.
  } else {
    res.status(403).json({ message: 'Not authorized as an admin' }); // 403 Forbidden
  }
};