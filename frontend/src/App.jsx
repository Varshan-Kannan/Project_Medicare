import { useCallback, useEffect, useState } from 'react';
import AuthPage from './pages/AuthPage.jsx';
import Layout from './components/Layout.jsx';
import PatientDashboard from './pages/PatientDashboard.jsx';
import HospitalDashboard from './pages/HospitalDashboard.jsx';
import { Toasts } from './components/ui.jsx';

export default function App() {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('user');
    return saved && localStorage.getItem('token') ? JSON.parse(saved) : null;
  });
  const [view, setView] = useState('overview');
  const [toasts, setToasts] = useState([]);

  const notify = useCallback((message, type = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((list) => [...list.slice(-2), { id, message, type }]);
    setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), 3500);
  }, []);

  function handleAuth({ token, user: loggedIn }) {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(loggedIn));
    setView('overview');
    setUser(loggedIn);
  }

  // Logout: clear the authentication state
  const logout = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToasts([]);
    setUser(null);
  }, []);

  useEffect(() => {
    window.addEventListener('logout', logout);
    return () => window.removeEventListener('logout', logout);
  }, [logout]);

  if (!user) {
    return (
      <>
        <AuthPage onAuth={handleAuth} />
        <Toasts items={toasts} />
      </>
    );
  }

  const isHospital = user.role === 'hospital';
  return (
    <Layout user={user} view={view} setView={setView} onLogout={logout}>
      {isHospital ? (
        <HospitalDashboard view={view} notify={notify} />
      ) : (
        <PatientDashboard user={user} view={view} setView={setView} notify={notify} />
      )}
      <Toasts items={toasts} />
    </Layout>
  );
}
