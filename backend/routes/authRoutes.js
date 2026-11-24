const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const asyncHandler = require('../middleware/asyncHandler');
const { validateRegister, validateLogin } = require('../middleware/validate');

const router = express.Router();

function createToken(user) {
  // FIX-3: secret comes from the environment (.env), not from the source code
  return jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '1d', algorithm: 'HS256' });
}

// POST /api/auth/register
router.post(
  '/register',
  validateRegister,
  asyncHandler(async (req, res) => {
    const { name, email, password } = req.validated;
    const exists = await User.findOne({ email });
    if (exists) return res.status(400).json({ message: 'Email is already registered' });

    const user = await User.create({ name, email, password });
    res.status(201).json({ token: createToken(user), user });
  })
);

// POST /api/auth/login
router.post(
  '/login',
  validateLogin,
  asyncHandler(async (req, res) => {
    // FIX-6: only a validated string reaches the query (objects like {"$ne": null} are rejected)
    const { email, password } = req.validated;
    const user = await User.findOne({ email });
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    res.json({ token: createToken(user), user });
  })
);

module.exports = router;
