const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const asyncHandler = require('../middleware/asyncHandler');

const router = express.Router();

function createToken(user) {
  // WEAKNESS-3: hardcoded JWT secret (should come from process.env.JWT_SECRET)
  return jwt.sign({ id: user._id }, 'medicare-dev-secret-2026', { expiresIn: '1d' });
}

// POST /api/auth/register
router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const { name, email, password } = req.body;
    // Basic validation: mandatory fields only
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email and password are required' });
    }
    const exists = await User.findOne({ email });
    if (exists) return res.status(400).json({ message: 'Email is already registered' });

    const user = await User.create({ name, email, password });
    res.status(201).json({ token: createToken(user), user });
  })
);

// POST /api/auth/login
router.post(
  '/login',
  asyncHandler(async (req, res) => {
    if (!req.body.email || !req.body.password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }
    // WEAKNESS-6: insecure query construction - req.body.email goes straight into the
    // MongoDB filter, so an object like {"$ne": null} is accepted (NoSQL injection)
    const user = await User.findOne({ email: req.body.email });
    if (!user || !(await user.matchPassword(req.body.password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    res.json({ token: createToken(user), user });
  })
);

module.exports = router;
