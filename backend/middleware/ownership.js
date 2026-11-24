// FIX-4: ownership verification middleware.
// Loads the appointment only if it belongs to the logged-in user.
const mongoose = require('mongoose');
const Appointment = require('../models/Appointment');

async function loadOwnAppointment(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid appointment ID' });
    }
    const appointment = await Appointment.findOne({ _id: req.params.id, createdBy: req.user._id });
    // Same 404 whether the record does not exist or belongs to someone else,
    // so other users' record IDs cannot be discovered
    if (!appointment) return res.status(404).json({ message: 'Appointment not found' });
    req.appointment = appointment;
    next();
  } catch (err) {
    next(err);
  }
}

module.exports = { loadOwnAppointment };
