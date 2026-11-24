const express = require('express');
const mongoose = require('mongoose');
const Appointment = require('../models/Appointment');
const { STATUSES } = require('../models/Appointment');
const asyncHandler = require('../middleware/asyncHandler');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// Hospital staff only
router.use(protect, authorize('hospital'));

// GET /api/hospital/appointments - every appointment, with the patient account that booked it
router.get(
  '/appointments',
  asyncHandler(async (req, res) => {
    const appointments = await Appointment.find({})
      .populate('createdBy', 'name email')
      .sort({ appointmentDate: 1, timeSlot: 1 });
    res.json(appointments);
  })
);

// PATCH /api/hospital/appointments/:id/status - confirm, complete or cancel
router.patch(
  '/appointments/:id/status',
  asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid appointment ID' });
    }
    const { status } = req.body;
    if (!STATUSES.includes(status)) return res.status(400).json({ message: 'Invalid status' });
    const appointment = await Appointment.findByIdAndUpdate(req.params.id, { status }, { new: true }).populate(
      'createdBy',
      'name email'
    );
    if (!appointment) return res.status(404).json({ message: 'Appointment not found' });
    res.json(appointment);
  })
);

module.exports = router;
