import { useState } from 'react';
import { api } from '../api.js';

export default function Login({ onAuth, goRegister }) {
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    setError('');
    try {
      onAuth(await api('/auth/login', { method: 'POST', body: form }));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <form className="card narrow" onSubmit={submit}>
      <h2>Log in</h2>
      {error && <p className="error">{error}</p>}
      <label>
        Email
        <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
      </label>
      <label>
        Password
        <input
          type="password"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          required
        />
      </label>
      <button type="submit">Log in</button>
      <p className="muted">
        New here?{' '}
        <button type="button" className="link" onClick={goRegister}>
          Create an account
        </button>
      </p>
    </form>
  );
}
