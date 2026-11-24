// DEMO MODE ONLY - a fake backend that stores data in the browser (localStorage).
// Used when the frontend is started with VITE_DEMO=true. No real security here:
// it exists only to preview the screens without the Express API and MongoDB.
// Demo hospital login: staff@demo.local / Hospital123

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

const read = (key) => JSON.parse(localStorage.getItem(key) || '[]');
const write = (key, value) => localStorage.setItem(key, JSON.stringify(value));
const newId = () => Math.random().toString(16).slice(2, 14).padEnd(12, '0') + Date.now().toString(16).slice(-12);
const publicUser = (u) => ({ _id: u._id, name: u.name, email: u.email, role: u.role });

function fail(message) {
  throw new Error(message);
}

function users() {
  const list = read('demo_users');
  if (!list.some((u) => u.role === 'hospital')) {
    list.push({ _id: newId(), name: 'City Care Hospital', email: 'staff@demo.local', password: 'Hospital123', role: 'hospital' });
    write('demo_users', list);
  }
  return list;
}

function currentUser() {
  const token = localStorage.getItem('token') || '';
  const user = token.startsWith('demo-') && users().find((u) => u._id === token.slice(5));
  if (!user) fail('Not authorized, please log in');
  return user;
}

const withOwner = (a) => {
  const owner = users().find((u) => u._id === a.createdBy);
  return { ...a, createdBy: owner ? { _id: owner._id, name: owner.name, email: owner.email } : a.createdBy };
};

export async function mockApi(path, { method = 'GET', body } = {}) {
  await new Promise((r) => setTimeout(r, 120)); // feel like a real request

  if (path === '/auth/register' && method === 'POST') {
    const { name, email, password } = body;
    if (!name || !email || !password) fail('Name, email and password are required');
    const list = users();
    if (list.some((u) => u.email === email.toLowerCase())) fail('Email is already registered');
    const user = { _id: newId(), name, email: email.toLowerCase(), password, role: 'patient' };
    write('demo_users', [...list, user]);
    return { token: `demo-${user._id}`, user: publicUser(user) };
  }

  if (path === '/auth/login' && method === 'POST') {
    const user = users().find((u) => u.email === (body.email || '').toLowerCase());
    if (!user || user.password !== body.password) fail('Invalid email or password');
    return { token: `demo-${user._id}`, user: publicUser(user) };
  }

  const me = currentUser();
  const all = read('demo_appointments');

  if (path === '/doctors') return { doctors: DOCTORS, departments: DEPARTMENTS, timeSlots: TIME_SLOTS };

  if (path.startsWith('/hospital/')) {
    if (me.role !== 'hospital') fail('You do not have permission to do this');
    if (path === '/hospital/appointments') return all.map(withOwner);
    const id = path.split('/')[3];
    const index = all.findIndex((a) => a._id === id);
    if (index < 0) fail('Appointment not found');
    if (!STATUSES.includes(body.status)) fail('Invalid status');
    all[index] = { ...all[index], status: body.status };
    write('demo_appointments', all);
    return withOwner(all[index]);
  }

  if (path.startsWith('/appointments')) {
    if (me.role !== 'patient') fail('You do not have permission to do this');
    const id = path.split('/')[2];

    if (!id && method === 'GET') return all.filter((a) => a.createdBy === me._id);
    if (!id && method === 'POST') {
      const { patientName, doctorName, department, appointmentDate, timeSlot, reason = '' } = body;
      if (!patientName || !doctorName || !department || !appointmentDate || !timeSlot) {
        fail('Please fill in all required fields');
      }
      const appt = {
        _id: newId(),
        patientName,
        doctorName,
        department,
        appointmentDate: `${appointmentDate}T00:00:00.000Z`,
        timeSlot,
        reason,
        status: 'Scheduled',
        createdBy: me._id,
      };
      write('demo_appointments', [...all, appt]);
      return appt;
    }

    const index = all.findIndex((a) => a._id === id && a.createdBy === me._id);
    if (index < 0) fail('Appointment not found');
    if (method === 'GET') return all[index];
    if (method === 'PUT') {
      const { appointmentDate, ...rest } = body;
      all[index] = { ...all[index], ...rest, appointmentDate: `${String(appointmentDate).slice(0, 10)}T00:00:00.000Z` };
      write('demo_appointments', all);
      return all[index];
    }
    if (method === 'DELETE') {
      all.splice(index, 1);
      write('demo_appointments', all);
      return { message: 'Appointment deleted' };
    }
  }

  fail('Route not found');
}
