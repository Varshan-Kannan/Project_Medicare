import { StatusBadge } from './ui.jsx';
import { formatDate, isToday } from '../utils.js';

export default function AppointmentCard({ a, onEdit, onCancel, onDelete }) {
  const day = String(a.appointmentDate);
  const canChange = a.status === 'Scheduled';
  const canCancel = a.status === 'Scheduled' || a.status === 'Confirmed';
  return (
    <article className={`appt ${isToday(a) ? 'appt-today' : ''}`}>
      <div className="appt-date">
        <span className="appt-day">{formatDate(day, { day: 'numeric' })}</span>
        <span className="appt-month">{formatDate(day, { month: 'short' })}</span>
      </div>
      <div className="appt-main">
        <div className="appt-top">
          <strong>{a.doctorName}</strong>
          <StatusBadge status={a.status} />
        </div>
        <div className="muted">
          {a.department} · {formatDate(day, { weekday: 'long' })} at {a.timeSlot}
          {isToday(a) && <span className="today-tag">Today</span>}
        </div>
        <div className="appt-meta">
          Patient: {a.patientName}
          {a.reason && <> · {a.reason}</>}
        </div>
      </div>
      <div className="appt-actions">
        {canChange && onEdit && (
          <button className="btn btn-ghost btn-sm" onClick={() => onEdit(a)}>
            Edit
          </button>
        )}
        {canCancel && onCancel && (
          <button className="btn btn-ghost btn-sm" onClick={() => onCancel(a)}>
            Cancel visit
          </button>
        )}
        {onDelete && (
          <button className="btn btn-danger-ghost btn-sm" onClick={() => onDelete(a)}>
            Delete
          </button>
        )}
      </div>
    </article>
  );
}
