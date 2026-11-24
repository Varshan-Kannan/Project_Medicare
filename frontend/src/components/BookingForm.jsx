import { useMemo, useState } from 'react';
import { todayISO } from '../utils.js';

// Patients pick department -> doctor -> date -> time slot. No free typing for the doctor.
export default function BookingForm({ catalog, user, initial, onSave, onCancel }) {
  const [form, setForm] = useState(
    initial
      ? {
          patientName: initial.patientName,
          department: initial.department,
          doctorName: initial.doctorName,
          appointmentDate: String(initial.appointmentDate).slice(0, 10),
          timeSlot: initial.timeSlot,
          reason: initial.reason || '',
        }
      : { patientName: user.name, department: '', doctorName: '', appointmentDate: '', timeSlot: '', reason: '' }
  );
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const doctors = useMemo(
    () => catalog.doctors.filter((d) => d.department === form.department),
    [catalog.doctors, form.department]
  );
  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  function chooseDepartment(department) {
    // Changing department clears the doctor so the pair always matches
    setForm({ ...form, department, doctorName: '' });
  }

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (!form.timeSlot) {
      setError('Please choose a time slot');
      return;
    }
    setBusy(true);
    try {
      await onSave(form);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card form-card" onSubmit={submit}>
      {error && <p className="alert">{error}</p>}

      <div className="step">
        <span className="step-num">1</span>
        <div className="step-body">
          <span className="step-title">Department</span>
          <div className="chips">
            {catalog.departments.map((d) => (
              <button
                type="button"
                key={d}
                className={`chip ${form.department === d ? 'chip-on' : ''}`}
                onClick={() => chooseDepartment(d)}
              >
                {d}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="step">
        <span className="step-num">2</span>
        <div className="step-body">
          <label className="field">
            <span className="step-title">Doctor</span>
            <select value={form.doctorName} onChange={set('doctorName')} disabled={!form.department} required>
              <option value="">{form.department ? 'Choose a doctor' : 'Choose a department first'}</option>
              {doctors.map((d) => (
                <option key={d.name} value={d.name}>
                  {d.name} — {d.department}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div className="step">
        <span className="step-num">3</span>
        <div className="step-body">
          <label className="field">
            <span className="step-title">Date</span>
            <input
              type="date"
              min={initial ? undefined : todayISO()}
              value={form.appointmentDate}
              onChange={set('appointmentDate')}
              required
            />
          </label>
          <span className="step-title">Time</span>
          <div className="slots">
            {catalog.timeSlots.map((t) => (
              <button
                type="button"
                key={t}
                className={`slot ${form.timeSlot === t ? 'slot-on' : ''}`}
                onClick={() => setForm({ ...form, timeSlot: t })}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="step">
        <span className="step-num">4</span>
        <div className="step-body">
          <label className="field">
            <span className="step-title">Patient name</span>
            <input value={form.patientName} onChange={set('patientName')} maxLength={100} required />
            <small className="hint">Booking for a family member? Change the name.</small>
          </label>
          <label className="field">
            <span className="step-title">Reason for visit (optional)</span>
            <textarea value={form.reason} onChange={set('reason')} maxLength={300} rows={2} />
          </label>
        </div>
      </div>

      <div className="form-actions">
        {onCancel && (
          <button type="button" className="btn btn-ghost" onClick={onCancel}>
            Cancel
          </button>
        )}
        <button className="btn btn-primary" disabled={busy}>
          {busy ? 'Saving…' : initial ? 'Save changes' : 'Book appointment'}
        </button>
      </div>
    </form>
  );
}
