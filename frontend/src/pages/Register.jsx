import { useState } from 'react';
import { api } from '../api.js';

export default function Register({ onAuth, goLogin }) {
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    setError('');
    try {
      onAuth(await api('/auth/register', { method: 'POST', body: form }));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <form className="card narrow" onSubmit={submit}>
      <h2>Create an account</h2>
      {error && <p className="error">{error}</p>}
      <label>
        Full name
        <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
      </label>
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
      <p className="muted small">At least 8 characters, with a letter and a number.</p>
      <button type="submit">Register</button>
      <p className="muted">
        Already registered?{' '}
        <button type="button" className="link" onClick={goLogin}>
          Log in
        </button>
      </p>
    </form>
  );
}
