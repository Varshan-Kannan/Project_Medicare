const express = require('express');
const { DOCTORS, DEPARTMENTS, TIME_SLOTS } = require('../config/doctors');
const { protect } = require('../middleware/auth');

const router = express.Router();

// GET /api/doctors - departments, doctors and time slots for the booking form
router.get('/', protect, (req, res) => res.json({ doctors: DOCTORS, departments: DEPARTMENTS, timeSlots: TIME_SLOTS }));

module.exports = router;
