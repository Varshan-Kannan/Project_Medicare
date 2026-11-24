import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../api.js';
import { EmptyState, StatCard, StatusBadge } from '../components/ui.jsx';
import { byDateTime, dayOf, formatDate, initials, isToday, isUpcoming, todayISO } from '../utils.js';

const STATUSES = ['Scheduled', 'Confirmed', 'Completed', 'Cancelled'];
const EMPTY_CATALOG = { doctors: [], departments: [], timeSlots: [] };
const NO_FILTERS = { q: '', status: '', department: '', doctor: '', date: '' };

export default function HospitalDashboard({ view, notify }) {
  const [items, setItems] = useState([]);
  const [catalog, setCatalog] = useState(EMPTY_CATALOG);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState(NO_FILTERS);

  const load = useCallback(async () => {
    try {
      setItems(await api('/hospital/appointments'));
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
      .catch(() => {});
  }, [load]);

  async function setStatus(a, status) {
    try {
      const updated = await api(`/hospital/appointments/${a._id}/status`, { method: 'PATCH', body: { status } });
      setItems((list) => list.map((x) => (x._id === a._id ? updated : x)));
      notify(`${a.patientName}: ${status.toLowerCase()}`);
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  const sorted = useMemo(() => [...items].sort(byDateTime), [items]);
  const today = sorted.filter((a) => isToday(a) && a.status !== 'Cancelled');
  const upcoming = sorted.filter(isUpcoming);
  const pending = sorted.filter((a) => a.status === 'Scheduled' && dayOf(a) >= todayISO());
  const patients = new Set(items.map((a) => a.createdBy?._id || a.createdBy)).size;

  // Upcoming visits per doctor (for the workload bars and the Doctors page)
  const load_ = useMemo(() => {
    const counts = Object.fromEntries(catalog.doctors.map((d) => [d.name, { ...d, upcoming: 0, today: 0, total: 0 }]));
    items.forEach((a) => {
      const row = counts[a.doctorName];
      if (!row) return;
      row.total += 1;
      if (isUpcoming(a)) row.upcoming += 1;
      if (isToday(a) && a.status !== 'Cancelled') row.today += 1;
    });
    return Object.values(counts).sort((x, y) => y.upcoming - x.upcoming);
  }, [items, catalog.doctors]);
  const maxLoad = Math.max(1, ...load_.map((d) => d.upcoming));

  const filtered = useMemo(() => {
    const q = filters.q.trim().toLowerCase();
    return sorted.filter((a) => {
      if (filters.status && a.status !== filters.status) return false;
      if (filters.department && a.department !== filters.department) return false;
      if (filters.doctor && a.doctorName !== filters.doctor) return false;
      if (filters.date && dayOf(a) !== filters.date) return false;
      if (!q) return true;
      return [a.patientName, a.doctorName, a.createdBy?.email, a.createdBy?.name, a.reason]
        .filter(Boolean)
        .some((v) => v.toLowerCase().includes(q));
    });
  }, [sorted, filters]);

  const setFilter = (field) => (e) => setFilters({ ...filters, [field]: e.target.value });

  const quickActions = (a) => (
    <div className="row-actions">
      {a.status === 'Scheduled' && (
        <button className="btn btn-primary btn-sm" onClick={() => setStatus(a, 'Confirmed')}>
          Confirm
        </button>
      )}
      {a.status === 'Confirmed' && (
        <button className="btn btn-success btn-sm" onClick={() => setStatus(a, 'Completed')}>
          Mark completed
        </button>
      )}
    </div>
  );

  if (loading) return <div className="page"><p className="muted">Loading…</p></div>;

  if (view === 'doctors') {
    return (
      <div className="page">
        <header className="page-head">
          <div>
            <h1>Doctors</h1>
            <p className="muted">{catalog.doctors.length} doctors across {catalog.departments.length} departments</p>
          </div>
        </header>
        {catalog.departments.map((dep) => (
          <section key={dep} className="dept-block">
            <h2 className="dept-title">{dep}</h2>
            <div className="doctor-grid">
              {load_
                .filter((d) => d.department === dep)
                .map((d) => (
                  <div key={d.name} className="doctor-card">
                    <span className="avatar avatar-lg">{initials(d.name.replace('Dr. ', ''))}</span>
                    <div>
                      <strong>{d.name}</strong>
                      <div className="doctor-stats">
                        <span><b>{d.today}</b> today</span>
                        <span><b>{d.upcoming}</b> upcoming</span>
                        <span><b>{d.total}</b> total</span>
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          </section>
        ))}
      </div>
    );
  }

  if (view === 'appointments') {
    return (
      <div className="page">
        <header className="page-head">
          <div>
            <h1>All appointments</h1>
            <p className="muted">
              Showing {filtered.length} of {items.length}
            </p>
          </div>
        </header>

        <div className="filters card">
          <input className="search" placeholder="Search patient, doctor or email…" value={filters.q} onChange={setFilter('q')} />
          <select value={filters.status} onChange={setFilter('status')}>
            <option value="">All statuses</option>
            {STATUSES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <select value={filters.department} onChange={setFilter('department')}>
            <option value="">All departments</option>
            {catalog.departments.map((d) => (
              <option key={d}>{d}</option>
            ))}
          </select>
          <select value={filters.doctor} onChange={setFilter('doctor')}>
            <option value="">All doctors</option>
            {catalog.doctors
              .filter((d) => !filters.department || d.department === filters.department)
              .map((d) => (
                <option key={d.name}>{d.name}</option>
              ))}
          </select>
          <input type="date" value={filters.date} onChange={setFilter('date')} />
          <button className="btn btn-ghost btn-sm" onClick={() => setFilters(NO_FILTERS)}>
            Clear
          </button>
        </div>

        {filtered.length ? (
          <div className="card table-card">
            <table className="table">
              <thead>
                <tr>
                  <th>Date &amp; time</th>
                  <th>Patient</th>
                  <th>Doctor</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((a) => (
                  <tr key={a._id} className={isToday(a) ? 'row-today' : ''}>
                    <td>
                      <strong>{formatDate(dayOf(a), { day: 'numeric', month: 'short', year: 'numeric' })}</strong>
                      <div className="muted">{a.timeSlot}</div>
                    </td>
                    <td>
                      {a.patientName}
                      <div className="muted small">{a.createdBy?.email}</div>
                      {a.reason && <div className="muted small">“{a.reason}”</div>}
                    </td>
                    <td>
                      {a.doctorName}
                      <div className="muted small">{a.department}</div>
                    </td>
                    <td>
                      <StatusBadge status={a.status} />
                    </td>
                    <td>
                      <div className="row-actions">
                        {quickActions(a)}
                        <select className="status-select" value={a.status} onChange={(e) => setStatus(a, e.target.value)}>
                          {STATUSES.map((s) => (
                            <option key={s}>{s}</option>
                          ))}
                        </select>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState title="No appointments match" text="Try clearing the filters." />
        )}
      </div>
    );
  }

  // Overview
  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Hospital overview</h1>
          <p className="muted">{formatDate(todayISO(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
        </div>
      </header>

      <div className="stats">
        <StatCard label="Today's visits" value={today.length} tone="teal" />
        <StatCard label="Awaiting confirmation" value={pending.length} tone="amber" hint="Need staff action" />
        <StatCard label="Upcoming" value={upcoming.length} tone="blue" />
        <StatCard label="Completed" value={items.filter((a) => a.status === 'Completed').length} tone="green" />
        <StatCard label="Patients" value={patients} tone="grey" />
      </div>

      <div className="two-col">
        <section className="card">
          <div className="card-head">
            <h2>Today's schedule</h2>
            <span className="muted">{today.length} {today.length === 1 ? 'visit' : 'visits'}</span>
          </div>
          {today.length ? (
            <ul className="schedule">
              {today.map((a) => (
                <li key={a._id}>
                  <span className="time">{a.timeSlot}</span>
                  <div className="schedule-main">
                    <strong>{a.patientName}</strong>
                    <span className="muted">
                      {a.doctorName} · {a.department}
                    </span>
                  </div>
                  <StatusBadge status={a.status} />
                  {quickActions(a)}
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="No visits today" />
          )}
        </section>

        <section className="card">
          <div className="card-head">
            <h2>Awaiting confirmation</h2>
            <span className="muted">{pending.length}</span>
          </div>
          {pending.length ? (
            <ul className="schedule">
              {pending.slice(0, 6).map((a) => (
                <li key={a._id}>
                  <span className="time">{formatDate(dayOf(a), { day: 'numeric', month: 'short' })}</span>
                  <div className="schedule-main">
                    <strong>{a.patientName}</strong>
                    <span className="muted">
                      {a.doctorName} · {a.timeSlot}
                    </span>
                  </div>
                  <div className="row-actions">
                    <button className="btn btn-primary btn-sm" onClick={() => setStatus(a, 'Confirmed')}>
                      Confirm
                    </button>
                    <button className="btn btn-ghost btn-sm" onClick={() => setStatus(a, 'Cancelled')}>
                      Decline
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">All bookings are confirmed. 🎉</p>
          )}
        </section>
      </div>

      <section className="card">
        <div className="card-head">
          <h2>Doctor workload</h2>
          <span className="muted">Upcoming visits per doctor</span>
        </div>
        <div className="bars">
          {load_.map((d) => (
            <div key={d.name} className="bar-row">
              <span className="bar-label">
                {d.name}
                <small>{d.department}</small>
              </span>
              <div className="bar-track">
                <div className="bar-fill" style={{ width: `${(d.upcoming / maxLoad) * 100}%` }} />
              </div>
              <span className="bar-value">{d.upcoming}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
