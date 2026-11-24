// FIX-2 / FIX-6: backend input validation with an allowlist of fields.
// Each validator checks types and formats, then puts ONLY the allowed, cleaned
// fields into req.validated. Routes use req.validated, never req.body directly.
const { DOCTORS, DEPARTMENTS, TIME_SLOTS, STATUSES } = require('../config/doctors');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})?)?$/;

const isText = (v, min, max) => typeof v === 'string' && v.trim().length >= min && v.trim().length <= max;

function finish(errors, cleaned, req, res, next) {
  if (errors.length) return res.status(400).json({ message: 'Validation failed', errors });
  req.validated = cleaned;
  next();
}

function validateRegister(req, res, next) {
  const { name, email, password } = req.body;
  const errors = [];
  if (!isText(name, 2, 60)) errors.push('Name must be 2-60 characters');
  if (typeof email !== 'string' || !EMAIL_RE.test(email) || email.length > 100) errors.push('A valid email is required');
  if (typeof password !== 'string' || password.length < 8 || password.length > 72 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    errors.push('Password must be 8-72 characters and contain a letter and a number');
  }
  finish(errors, errors.length ? null : { name: name.trim(), email: email.trim().toLowerCase(), password }, req, res, next);
}

function validateLogin(req, res, next) {
  const { email, password } = req.body;
  const errors = [];
  // typeof checks block objects such as {"$ne": null} (NoSQL operator injection)
  if (typeof email !== 'string' || !email.trim()) errors.push('Email is required');
  if (typeof password !== 'string' || !password) errors.push('Password is required');
  finish(errors, errors.length ? null : { email: email.trim().toLowerCase(), password }, req, res, next);
}

function validateAppointment(req, res, next) {
  const { patientName, doctorName, department, appointmentDate, timeSlot, reason = '', status } = req.body;
  const errors = [];
  if (!isText(patientName, 2, 100)) errors.push('Patient name must be 2-100 characters');
  if (!DEPARTMENTS.includes(department)) errors.push('Please choose a valid department');
  // The doctor must be one of the hospital's doctors, in the chosen department
  if (!DOCTORS.some((d) => d.name === doctorName && d.department === department)) {
    errors.push('Please choose a doctor from the list for this department');
  }
  if (typeof appointmentDate !== 'string' || !DATE_RE.test(appointmentDate) || Number.isNaN(Date.parse(appointmentDate))) {
    errors.push('Appointment date must be a valid date (YYYY-MM-DD)');
  }
  if (!TIME_SLOTS.includes(timeSlot)) errors.push('Please choose a valid time slot');
  if (typeof reason !== 'string' || reason.length > 300) errors.push('Reason must be text up to 300 characters');
  if (status !== undefined && !STATUSES.includes(status)) errors.push('Invalid status');

  // Allowlist: createdBy and any other unexpected fields are ignored
  const cleaned = {
    patientName: errors.length ? null : patientName.trim(),
    doctorName,
    department,
    appointmentDate,
    timeSlot,
    reason: typeof reason === 'string' ? reason.trim() : '',
  };
  if (status !== undefined) cleaned.status = status;
  finish(errors, cleaned, req, res, next);
}

module.exports = { validateRegister, validateLogin, validateAppointment };
