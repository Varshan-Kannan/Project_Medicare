import { useState } from 'react';
import { api } from '../api.js';

export default function AuthPage({ onAuth }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const isLogin = mode === 'login';
  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const body = isLogin ? { email: form.email, password: form.password } : form;
      onAuth(await api(`/auth/${isLogin ? 'login' : 'register'}`, { method: 'POST', body }));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function switchMode() {
    setMode(isLogin ? 'register' : 'login');
    setError('');
  }

  return (
    <div className="auth">
      <section className="auth-hero">
        <div className="brand brand-light">
          <span className="brand-mark">✚</span>
          <div>
            <strong>MediCare</strong>
            <small>Appointments made simple</small>
          </div>
        </div>
        <h1>Your health, booked in minutes.</h1>
        <p>Choose a department and doctor, pick a slot, and track every visit in one place.</p>
        <ul className="hero-points">
          <li>🩺 10 doctors across 5 departments</li>
          <li>📅 See upcoming and past visits</li>
          <li>🏥 Hospital staff confirm every booking</li>
        </ul>
      </section>

      <section className="auth-panel">
        <form className="auth-card" onSubmit={submit}>
          <h2>{isLogin ? 'Welcome back' : 'Create your patient account'}</h2>
          <p className="muted">{isLogin ? 'Patients and hospital staff sign in here.' : 'It takes less than a minute.'}</p>

          {error && <p className="alert">{error}</p>}

          {!isLogin && (
            <label className="field">
              Full name
              <input value={form.name} onChange={set('name')} autoComplete="name" required />
            </label>
          )}
          <label className="field">
            Email
            <input type="email" value={form.email} onChange={set('email')} autoComplete="email" required />
          </label>
          <label className="field">
            Password
            <input
              type="password"
              value={form.password}
              onChange={set('password')}
              autoComplete={isLogin ? 'current-password' : 'new-password'}
              required
            />
          </label>
          {!isLogin && <p className="hint">At least 8 characters, with a letter and a number.</p>}

          <button className="btn btn-primary btn-block" disabled={busy}>
            {busy ? 'Please wait…' : isLogin ? 'Sign in' : 'Create account'}
          </button>

          <p className="muted center">
            {isLogin ? 'New patient?' : 'Already have an account?'}{' '}
            <button type="button" className="link" onClick={switchMode}>
              {isLogin ? 'Create an account' : 'Sign in'}
            </button>
          </p>
        </form>
      </section>
    </div>
  );
}
