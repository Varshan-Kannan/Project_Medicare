const express = require('express');
const Appointment = require('../models/Appointment');
const asyncHandler = require('../middleware/asyncHandler');
const { protect, authorize } = require('../middleware/auth');
const { validateAppointment } = require('../middleware/validate');
const { loadOwnAppointment } = require('../middleware/ownership');

const router = express.Router();

// Every appointment route requires a logged-in patient
router.use(protect, authorize('patient'));

// GET /api/appointments - list the logged-in user's appointments
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const appointments = await Appointment.find({ createdBy: req.user._id }).sort({ appointmentDate: 1 });
    res.json(appointments);
  })
);

// POST /api/appointments - add an appointment
router.post(
  '/',
  validateAppointment,
  asyncHandler(async (req, res) => {
    // FIX-2: only allowlisted, validated fields are saved; the owner always comes from the token
    // and every new booking starts as "Scheduled"
    const { status, ...fields } = req.validated;
    const appointment = await Appointment.create({ ...fields, createdBy: req.user._id });
    res.status(201).json(appointment);
  })
);

// GET /api/appointments/:id - view one appointment (FIX-4: owner only)
router.get('/:id', loadOwnAppointment, (req, res) => res.json(req.appointment));

// PUT /api/appointments/:id - update an appointment (FIX-4: owner only, FIX-2: validated fields)
router.put(
  '/:id',
  loadOwnAppointment,
  validateAppointment,
  asyncHandler(async (req, res) => {
    const { status } = req.validated;
    // Patients may only cancel; confirming and completing is done by hospital staff
    if (status !== undefined && status !== 'Cancelled' && status !== req.appointment.status) {
      return res.status(403).json({ message: 'Only the hospital can change this status' });
    }
    Object.assign(req.appointment, req.validated);
    await req.appointment.save();
    res.json(req.appointment);
  })
);

// DELETE /api/appointments/:id - delete an appointment (FIX-4: owner only)
router.delete(
  '/:id',
  loadOwnAppointment,
  asyncHandler(async (req, res) => {
    await Appointment.findOneAndDelete({ _id: req.appointment._id, createdBy: req.user._id });
    res.json({ message: 'Appointment deleted' });
  })
);

module.exports = router;
