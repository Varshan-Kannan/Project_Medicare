const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Authentication: only requests with a valid JWT can reach protected routes
async function protect(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Not authorized, please log in' });

  try {
    // WEAKNESS-3: hardcoded JWT secret (should come from process.env.JWT_SECRET)
    const decoded = jwt.verify(token, 'medicare-dev-secret-2026');
    req.user = await User.findById(decoded.id);
    if (!req.user) return res.status(401).json({ message: 'Not authorized, please log in' });
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Not authorized, please log in' });
  }
}

module.exports = { protect };
