import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../api.js';
import BookingForm from '../components/BookingForm.jsx';
import AppointmentCard from '../components/AppointmentCard.jsx';
import { ConfirmDialog, EmptyState, StatCard, StatusBadge } from '../components/ui.jsx';
import { byDateTime, dayOf, formatDate, isUpcoming, todayISO } from '../utils.js';

const EMPTY_CATALOG = { doctors: [], departments: [], timeSlots: [] };

// Fields the patient form sends (status is controlled by the hospital, except "Cancelled")
const toPayload = (a) => ({
  patientName: a.patientName,
  doctorName: a.doctorName,
  department: a.department,
  appointmentDate: String(a.appointmentDate).slice(0, 10),
  timeSlot: a.timeSlot,
  reason: a.reason || '',
});

export default function PatientDashboard({ user, view, setView, notify }) {
  const [items, setItems] = useState([]);
  const [catalog, setCatalog] = useState(EMPTY_CATALOG);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [tab, setTab] = useState('upcoming');
  const [confirm, setConfirm] = useState(null);

  const load = useCallback(async () => {
    try {
      setItems(await api('/appointments'));
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    load();
    api('/doctors')
      .then(setCatalog)
      .catch((err) => notify(err.message, 'error'));
  }, [load, notify]);

  const groups = useMemo(() => {
    const sorted = [...items].sort(byDateTime);
    return {
      upcoming: sorted.filter(isUpcoming),
      past: sorted.filter((a) => a.status !== 'Cancelled' && !isUpcoming(a)).reverse(),
      cancelled: sorted.filter((a) => a.status === 'Cancelled').reverse(),
    };
  }, [items]);
  const next = groups.upcoming[0];

  async function save(data) {
    if (editing) {
      await api(`/appointments/${editing._id}`, { method: 'PUT', body: data });
      notify('Appointment updated');
      setEditing(null);
    } else {
      await api('/appointments', { method: 'POST', body: data });
      notify('Appointment booked — the hospital will confirm it');
    }
    await load();
    setTab('upcoming');
    setView('appointments');
  }

  function startEdit(a) {
    setEditing(a);
    setView('book');
  }

  async function runConfirmed() {
    const { kind, a } = confirm;
    setConfirm(null);
    try {
      if (kind === 'cancel') {
        await api(`/appointments/${a._id}`, { method: 'PUT', body: { ...toPayload(a), status: 'Cancelled' } });
        notify('Appointment cancelled');
      } else {
        await api(`/appointments/${a._id}`, { method: 'DELETE' });
        notify('Appointment deleted');
      }
      load();
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  const dialog = (
    <ConfirmDialog
      open={!!confirm}
      title={confirm?.kind === 'cancel' ? 'Cancel this visit?' : 'Delete this appointment?'}
      text={
        confirm
          ? `${confirm.a.doctorName} on ${formatDate(dayOf(confirm.a))} at ${confirm.a.timeSlot}.` +
            (confirm.kind === 'delete' ? ' It will be removed permanently.' : ' The hospital will see it as cancelled.')
          : ''
      }
      confirmLabel={confirm?.kind === 'cancel' ? 'Cancel visit' : 'Delete'}
      danger
      onConfirm={runConfirmed}
      onCancel={() => setConfirm(null)}
    />
  );

  if (view === 'book') {
    return (
      <div className="page">
        <header className="page-head">
          <div>
            <h1>{editing ? 'Edit appointment' : 'Book an appointment'}</h1>
            <p className="muted">Choose a department, then a doctor, date and time.</p>
          </div>
        </header>
        <BookingForm
          key={editing ? editing._id : 'new'}
          catalog={catalog}
          user={user}
          initial={editing}
          onSave={save}
          onCancel={
            editing
              ? () => {
                  setEditing(null);
                  setView('appointments');
                }
              : undefined
          }
        />
      </div>
    );
  }

  if (view === 'appointments') {
    const list = groups[tab];
    return (
      <div className="page">
        <header className="page-head">
          <div>
            <h1>My appointments</h1>
            <p className="muted">Edit or cancel a visit until the hospital confirms it.</p>
          </div>
          <button className="btn btn-primary" onClick={() => setView('book')}>
            + Book appointment
          </button>
        </header>

        <div className="tabs">
          {[
            ['upcoming', 'Upcoming'],
            ['past', 'Past'],
            ['cancelled', 'Cancelled'],
          ].map(([id, label]) => (
            <button key={id} className={`tab ${tab === id ? 'tab-on' : ''}`} onClick={() => setTab(id)}>
              {label} <span className="tab-count">{groups[id].length}</span>
            </button>
          ))}
        </div>

        {loading ? (
          <p className="muted">Loading…</p>
        ) : list.length ? (
          <div className="appt-list">
            {list.map((a) => (
              <AppointmentCard
                key={a._id}
                a={a}
                onEdit={startEdit}
                onCancel={(x) => setConfirm({ kind: 'cancel', a: x })}
                onDelete={(x) => setConfirm({ kind: 'delete', a: x })}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            title={`No ${tab} appointments`}
            action={
              tab === 'upcoming' && (
                <button className="btn btn-primary" onClick={() => setView('book')}>
                  Book your first visit
                </button>
              )
            }
          />
        )}
        {dialog}
      </div>
    );
  }

  // Overview
  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Hello, {user.name.split(' ')[0]} 👋</h1>
          <p className="muted">{formatDate(todayISO(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
        </div>
        <button className="btn btn-primary" onClick={() => setView('book')}>
          + Book appointment
        </button>
      </header>

      <div className="stats">
        <StatCard label="Upcoming" value={groups.upcoming.length} tone="teal" />
        <StatCard
          label="Awaiting confirmation"
          value={groups.upcoming.filter((a) => a.status === 'Scheduled').length}
          tone="amber"
        />
        <StatCard label="Completed visits" value={items.filter((a) => a.status === 'Completed').length} tone="green" />
        <StatCard label="Cancelled" value={groups.cancelled.length} tone="grey" />
      </div>

      <div className="two-col">
        <section className="card">
          <div className="card-head">
            <h2>Next visit</h2>
          </div>
          {next ? (
            <div className="next-visit">
              <div className="next-date">
                <span>{formatDate(dayOf(next), { day: 'numeric' })}</span>
                <small>{formatDate(dayOf(next), { month: 'short' })}</small>
              </div>
              <div>
                <strong>{next.doctorName}</strong>
                <p className="muted">
                  {next.department} · {formatDate(dayOf(next), { weekday: 'long' })} at {next.timeSlot}
                </p>
                <StatusBadge status={next.status} />
              </div>
            </div>
          ) : (
            <EmptyState
              title="No upcoming visits"
              text="Book an appointment with one of our doctors."
              action={
                <button className="btn btn-primary" onClick={() => setView('book')}>
                  Book now
                </button>
              }
            />
          )}
        </section>

        <section className="card">
          <div className="card-head">
            <h2>Coming up</h2>
            <button className="link" onClick={() => setView('appointments')}>
              See all
            </button>
          </div>
          {groups.upcoming.length ? (
            <ul className="mini-list">
              {groups.upcoming.slice(0, 4).map((a) => (
                <li key={a._id}>
                  <span>
                    <strong>{formatDate(dayOf(a), { day: 'numeric', month: 'short' })}</strong> · {a.timeSlot}
                  </span>
                  <span className="muted">{a.doctorName}</span>
                  <StatusBadge status={a.status} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">Nothing scheduled.</p>
          )}
        </section>
      </div>
      {dialog}
    </div>
  );
}
