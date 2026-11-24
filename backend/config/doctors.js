// The hospital's doctors, grouped by department. Patients choose from this list.
const DOCTORS = [
  { name: 'Dr. Ananya Rao', department: 'General Medicine' },
  { name: 'Dr. Vikram Sethi', department: 'General Medicine' },
  { name: 'Dr. Rahul Menon', department: 'Cardiology' },
  { name: 'Dr. Meera Krishnan', department: 'Cardiology' },
  { name: 'Dr. Priya Sharma', department: 'Dermatology' },
  { name: 'Dr. Karan Malhotra', department: 'Dermatology' },
  { name: 'Dr. Arjun Iyer', department: 'Orthopaedics' },
  { name: 'Dr. Sneha Pillai', department: 'Orthopaedics' },
  { name: 'Dr. Kavya Nair', department: 'Paediatrics' },
  { name: 'Dr. Rohan Das', department: 'Paediatrics' },
];

const DEPARTMENTS = [...new Set(DOCTORS.map((d) => d.department))];
const TIME_SLOTS = ['09:00', '10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00'];
const STATUSES = ['Scheduled', 'Confirmed', 'Completed', 'Cancelled'];

module.exports = { DOCTORS, DEPARTMENTS, TIME_SLOTS, STATUSES };
