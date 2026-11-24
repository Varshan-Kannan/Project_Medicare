import { useEffect, useState } from 'react';
import { api } from '../api.js';
import AppointmentForm from '../components/AppointmentForm.jsx';
import AppointmentTable from '../components/AppointmentTable.jsx';

export default function Dashboard() {
  const [appointments, setAppointments] = useState([]);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');

  async function load() {
    try {
      setAppointments(await api('/appointments'));
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    load();
  }, []);

  // Create or update - errors are shown inside the form
  async function save(data) {
    if (editing) {
      await api(`/appointments/${editing._id}`, { method: 'PUT', body: data });
      setEditing(null);
    } else {
      await api('/appointments', { method: 'POST', body: data });
    }
    load();
  }

  async function remove(id) {
    if (!window.confirm('Delete this appointment?')) return;
    try {
      await api(`/appointments/${id}`, { method: 'DELETE' });
      if (editing && editing._id === id) setEditing(null);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="grid">
      <AppointmentForm key={editing ? editing._id : 'new'} initial={editing} onSave={save} onCancel={() => setEditing(null)} />
      <section className="card">
        <h2>My appointments</h2>
        {error && <p className="error">{error}</p>}
        <AppointmentTable items={appointments} onEdit={setEditing} onDelete={remove} />
      </section>
    </div>
  );
}
