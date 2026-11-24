import { mockApi } from './mockApi.js';

// Start with VITE_DEMO=true to use the browser-only demo backend (no Express/MongoDB)
const DEMO = import.meta.env.VITE_DEMO === 'true';

// Small fetch helper: adds the JWT and turns API errors into readable messages
export async function api(path, options = {}) {
  if (DEMO) return mockApi(path, options);
  const { method = 'GET', body } = options;
  const token = localStorage.getItem('token');
  const res = await fetch(`/api${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && token) {
    // Token expired or invalid: clear it so the user is sent back to login
    localStorage.removeItem('token');
    window.dispatchEvent(new Event('logout'));
  }
  if (!res.ok) {
    const details = Array.isArray(data.errors) ? data.errors.join(', ') : '';
    throw new Error(details || data.message || 'Cannot reach the server. Is the backend running?');
  }
  return data;
}
