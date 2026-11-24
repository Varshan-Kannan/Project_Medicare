const mongoose = require('mongoose');

const DEPARTMENTS = ['General Medicine', 'Cardiology', 'Dermatology', 'Orthopaedics', 'Paediatrics'];
const TIME_SLOTS = ['09:00', '10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00'];
const STATUSES = ['Scheduled', 'Completed', 'Cancelled'];

const appointmentSchema = new mongoose.Schema(
  {
    patientName: { type: String, required: true, trim: true },
    doctorName: { type: String, required: true, trim: true },
    department: { type: String, required: true, enum: DEPARTMENTS },
    appointmentDate: { type: Date, required: true },
    timeSlot: { type: String, required: true, enum: TIME_SLOTS },
    reason: { type: String, trim: true, default: '' },
    status: { type: String, enum: STATUSES, default: 'Scheduled' },
    // Owner of the record - used for authorization (ownership) checks
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Appointment', appointmentSchema);
module.exports.DEPARTMENTS = DEPARTMENTS;
module.exports.TIME_SLOTS = TIME_SLOTS;
module.exports.STATUSES = STATUSES;
