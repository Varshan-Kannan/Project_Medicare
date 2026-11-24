import { useState } from 'react';

export const DEPARTMENTS = ['General Medicine', 'Cardiology', 'Dermatology', 'Orthopaedics', 'Paediatrics'];
export const TIME_SLOTS = ['09:00', '10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00'];
export const STATUSES = ['Scheduled', 'Completed', 'Cancelled'];

const empty = { patientName: '', doctorName: '', department: '', appointmentDate: '', timeSlot: '', reason: '' };

export default function AppointmentForm({ initial, onSave, onCancel }) {
  const [form, setForm] = useState(
    initial
      ? {
          patientName: initial.patientName,
          doctorName: initial.doctorName,
          department: initial.department,
          appointmentDate: initial.appointmentDate.slice(0, 10),
          timeSlot: initial.timeSlot,
          reason: initial.reason || '',
          status: initial.status,
        }
      : empty
  );
  const [error, setError] = useState('');
  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError('');
    try {
      await onSave(form);
      if (!initial) setForm(empty);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <form className="card" onSubmit={submit}>
      <h2>{initial ? 'Edit appointment' : 'Book an appointment'}</h2>
      {error && <p className="error">{error}</p>}
      <label>
        Patient name
        <input value={form.patientName} onChange={set('patientName')} maxLength={100} required />
      </label>
      <label>
        Doctor name
        <input value={form.doctorName} onChange={set('doctorName')} maxLength={100} placeholder="Dr. Ananya Rao" required />
      </label>
      <label>
        Department
        <select value={form.department} onChange={set('department')} required>
          <option value="">Choose a department</option>
          {DEPARTMENTS.map((d) => (
            <option key={d}>{d}</option>
          ))}
        </select>
      </label>
      <div className="row">
        <label>
          Date
          <input type="date" value={form.appointmentDate} onChange={set('appointmentDate')} required />
        </label>
        <label>
          Time
          <select value={form.timeSlot} onChange={set('timeSlot')} required>
            <option value="">--</option>
            {TIME_SLOTS.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
      </div>
      <label>
        Reason for visit
        <textarea value={form.reason} onChange={set('reason')} maxLength={300} rows={2} />
      </label>
      {initial && (
        <label>
          Status
          <select value={form.status} onChange={set('status')}>
            {STATUSES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
      )}
      <div className="row">
        <button type="submit">{initial ? 'Save changes' : 'Book appointment'}</button>
        {initial && (
          <button type="button" className="secondary" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
