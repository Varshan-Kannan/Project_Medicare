// Shared helpers for dates and appointment status

export const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// appointmentDate comes back as an ISO string; the first 10 characters are the booked day
export const dayOf = (a) => String(a.appointmentDate).slice(0, 10);

export function formatDate(iso, opts = { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', opts);
}

export const isActive = (a) => a.status === 'Scheduled' || a.status === 'Confirmed';
export const isUpcoming = (a) => isActive(a) && dayOf(a) >= todayISO();
export const isToday = (a) => dayOf(a) === todayISO();

export const byDateTime = (a, b) => (dayOf(a) + a.timeSlot).localeCompare(dayOf(b) + b.timeSlot);

export const STATUS_LABEL = {
  Scheduled: 'Awaiting confirmation',
  Confirmed: 'Confirmed',
  Completed: 'Completed',
  Cancelled: 'Cancelled',
};

export const initials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');
