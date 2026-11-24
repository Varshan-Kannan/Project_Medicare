import { useEffect, useState } from 'react';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Dashboard from './pages/Dashboard.jsx';

export default function App() {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('user');
    return saved && localStorage.getItem('token') ? JSON.parse(saved) : null;
  });
  const [page, setPage] = useState('login');

  function handleAuth({ token, user: loggedIn }) {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(loggedIn));
    setUser(loggedIn);
  }

  // Logout: clear the authentication state
  function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    setPage('login');
  }

  useEffect(() => {
    window.addEventListener('logout', logout);
    return () => window.removeEventListener('logout', logout);
  }, []);

  return (
    <div className="app">
      <header className="topbar">
        <h1>🏥 MediCare Appointments</h1>
        {user && (
          <div className="who">
            <span>Hi, {user.name}</span>
            <button className="secondary" onClick={logout}>
              Log out
            </button>
          </div>
        )}
      </header>

      <main>
        {user ? (
          <Dashboard />
        ) : page === 'login' ? (
          <Login onAuth={handleAuth} goRegister={() => setPage('register')} />
        ) : (
          <Register onAuth={handleAuth} goLogin={() => setPage('login')} />
        )}
      </main>
    </div>
  );
}
