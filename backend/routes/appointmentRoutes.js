const express = require('express');
const Appointment = require('../models/Appointment');
const asyncHandler = require('../middleware/asyncHandler');
const { protect, authorize } = require('../middleware/auth');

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
  asyncHandler(async (req, res) => {
    const { patientName, doctorName, department, appointmentDate, timeSlot } = req.body;
    // Basic validation: mandatory fields only (no type or format checks)
    if (!patientName || !doctorName || !department || !appointmentDate || !timeSlot) {
      return res.status(400).json({ message: 'Please fill in all required fields' });
    }
    // WEAKNESS-2: insufficient input validation / mass assignment - the whole request
    // body is saved, so the client can override fields such as createdBy
    const appointment = await Appointment.create({ createdBy: req.user._id, ...req.body });
    res.status(201).json(appointment);
  })
);

// GET /api/appointments/:id - view one appointment
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    // WEAKNESS-4: broken access control (IDOR) - no check that the record belongs to req.user
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) return res.status(404).json({ message: 'Appointment not found' });
    res.json(appointment);
  })
);

// PUT /api/appointments/:id - update an appointment
router.put(
  '/:id',
  asyncHandler(async (req, res) => {
    // WEAKNESS-4: broken access control (IDOR) - any logged-in user can edit any appointment
    // WEAKNESS-2: whole request body applied without validation (can change createdBy, status, ...)
    const appointment = await Appointment.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!appointment) return res.status(404).json({ message: 'Appointment not found' });
    res.json(appointment);
  })
);

// DELETE /api/appointments/:id - delete an appointment
router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    // WEAKNESS-4: broken access control (IDOR) - any logged-in user can delete any appointment
    const appointment = await Appointment.findByIdAndDelete(req.params.id);
    if (!appointment) return res.status(404).json({ message: 'Appointment not found' });
    res.json({ message: 'Appointment deleted' });
  })
);

module.exports = router;
