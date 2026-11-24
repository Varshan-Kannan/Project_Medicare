const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Authentication: only requests with a valid JWT can reach protected routes
async function protect(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Not authorized, please log in' });

  try {
    // FIX-3: secret comes from the environment (.env), not from the source code
    const decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    req.user = await User.findById(decoded.id);
    if (!req.user) return res.status(401).json({ message: 'Not authorized, please log in' });
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Not authorized, please log in' });
  }
}

// Authorization by role: only the listed roles may use the route
function authorize(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'You do not have permission to do this' });
    }
    next();
  };
}

module.exports = { protect, authorize };
