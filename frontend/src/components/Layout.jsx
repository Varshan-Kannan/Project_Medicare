import { initials } from '../utils.js';

const NAV = {
  patient: [
    { id: 'overview', icon: '🏠', label: 'Overview' },
    { id: 'book', icon: '➕', label: 'Book appointment' },
    { id: 'appointments', icon: '📋', label: 'My appointments' },
  ],
  hospital: [
    { id: 'overview', icon: '📊', label: 'Overview' },
    { id: 'appointments', icon: '📋', label: 'All appointments' },
    { id: 'doctors', icon: '🩺', label: 'Doctors' },
  ],
};

export default function Layout({ user, view, setView, onLogout, children }) {
  const items = NAV[user.role] || NAV.patient;
  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">✚</span>
          <div>
            <strong>MediCare</strong>
            <small>{user.role === 'hospital' ? 'Hospital portal' : 'Patient portal'}</small>
          </div>
        </div>

        <nav className="nav">
          {items.map((item) => (
            <button
              key={item.id}
              className={`nav-item ${view === item.id ? 'active' : ''}`}
              onClick={() => setView(item.id)}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="user-card">
          <span className="avatar">{initials(user.name)}</span>
          <div className="user-meta">
            <strong>{user.name}</strong>
            <small>{user.email}</small>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onLogout} title="Log out">
            Log out
          </button>
        </div>
      </aside>

      <main className="content">{children}</main>
    </div>
  );
}
