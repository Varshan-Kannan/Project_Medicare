/*
 * MediCare - security check script (authorized lab use only, against YOUR OWN local app)
 *
 * Runs one safe test for each of the 6 weaknesses and prints VULNERABLE or FIXED.
 * Run it once on baseline-v1 (save as "before") and once on secure-v2 (save as "after").
 *
 *   node demo/security-tests.js                       -> tests http://localhost:5001
 *   node demo/security-tests.js --out reports/before/security-tests.json
 *
 * Needs Node 18+ (built-in fetch). No extra packages. Creates synthetic test users only.
 */
const crypto = require('crypto');
const fs = require('fs');

const args = process.argv.slice(2);
const BASE = (args.find((a) => a.startsWith('http')) || 'http://localhost:5001').replace(/\/$/, '');
const outIndex = args.indexOf('--out');
const OUT = outIndex >= 0 ? args[outIndex + 1] : null;

const PASSWORD = 'Test@12345';
const stamp = Date.now();
const results = [];

async function call(method, path, { token, body } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }
  return { status: res.status, headers: res.headers, data };
}

function record(id, name, vulnerable, evidence) {
  results.push({ id, name, result: vulnerable ? 'VULNERABLE' : 'FIXED', evidence });
}

// Builds a JWT by hand (HS256) - used to show what an attacker can do with a leaked secret
function forgeToken(payload, secret) {
  const b64 = (obj) => Buffer.from(JSON.stringify(obj)).toString('base64url');
  const unsigned = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ ...payload, iat: Math.floor(Date.now() / 1000) })}`;
  const sig = crypto.createHmac('sha256', secret).update(unsigned).digest('base64url');
  return `${unsigned}.${sig}`;
}

const sampleAppointment = {
  patientName: 'Test Patient',
  doctorName: 'Dr. Ananya Rao',
  department: 'General Medicine',
  appointmentDate: '2027-01-15',
  timeSlot: '10:00',
  reason: 'Routine check-up (synthetic test data)',
};

async function main() {
  console.log(`\nMediCare security checks against ${BASE}\n`);

  const health = await call('GET', '/api/health');
  if (health.status !== 200) throw new Error('API is not running - start the backend first');

  // Two synthetic users: A (victim) and B (attacker)
  const a = await call('POST', '/api/auth/register', {
    body: { name: 'User A', email: `usera.${stamp}@test.local`, password: PASSWORD },
  });
  const b = await call('POST', '/api/auth/register', {
    body: { name: 'User B', email: `userb.${stamp}@test.local`, password: PASSWORD },
  });
  if (a.status !== 201 || b.status !== 201) throw new Error(`Registration failed: ${JSON.stringify(a.data)}`);
  const tokenA = a.data.token;
  const tokenB = b.data.token;
  const userAId = a.data.user._id;

  const created = await call('POST', '/api/appointments', { token: tokenA, body: sampleAppointment });
  if (created.status !== 201) throw new Error(`Could not create appointment: ${JSON.stringify(created.data)}`);
  const victimId = created.data._id;

  // 1. Missing security headers
  const missing = ['content-security-policy', 'x-content-type-options', 'x-frame-options', 'strict-transport-security'].filter(
    (h) => !health.headers.get(h)
  );
  const poweredBy = health.headers.get('x-powered-by');
  record(
    1,
    'Missing security headers',
    missing.length > 0 || !!poweredBy,
    missing.length || poweredBy
      ? `Missing: ${missing.join(', ') || 'none'}; X-Powered-By: ${poweredBy || 'hidden'}`
      : 'Security headers present, X-Powered-By hidden'
  );

  // 2. Insufficient input validation / mass assignment
  const planted = await call('POST', '/api/appointments', {
    token: tokenB,
    body: { ...sampleAppointment, patientName: 'Planted by User B', createdBy: userAId },
  });
  const listA = await call('GET', '/api/appointments', { token: tokenA });
  const plantedInA = Array.isArray(listA.data) && listA.data.some((x) => x.patientName === 'Planted by User B');
  const badDate = await call('POST', '/api/appointments', {
    token: tokenA,
    body: { ...sampleAppointment, appointmentDate: 'not-a-date' },
  });
  record(
    2,
    'Insufficient input validation (mass assignment)',
    plantedInA || badDate.status !== 400,
    `User B sent createdBy = User A -> ${plantedInA ? 'ACCEPTED (record planted in User A\'s account)' : 'ignored (record saved under User B)'} (HTTP ${planted.status}); ` +
      `invalid date -> HTTP ${badDate.status}`
  );

  // 3. Hardcoded secret: forge a token for User A using the secret found by Semgrep
  const forged = forgeToken({ id: userAId }, 'medicare-dev-secret-2026');
  const forgedRes = await call('GET', '/api/appointments', { token: forged });
  record(
    3,
    'Hardcoded JWT secret',
    forgedRes.status === 200,
    `Token forged with the hardcoded secret -> HTTP ${forgedRes.status}` +
      (forgedRes.status === 200 ? " (attacker reads User A's records without a password)" : '')
  );

  // 4. Broken access control (IDOR): User B uses User A's appointment ID
  const view = await call('GET', `/api/appointments/${victimId}`, { token: tokenB });
  const edit = await call('PUT', `/api/appointments/${victimId}`, { token: tokenB, body: { status: 'Cancelled' } });
  const del = await call('DELETE', `/api/appointments/${victimId}`, { token: tokenB });
  record(
    4,
    'Broken access control (IDOR)',
    [view.status, edit.status, del.status].includes(200),
    `User B on User A's record -> view ${view.status}, edit ${edit.status}, delete ${del.status}`
  );

  // 5. Information disclosure in error responses
  const err = await call('GET', '/api/appointments/not-a-valid-id', { token: tokenA });
  const body = JSON.stringify(err.data);
  const leaks = /stack|at .*\.js|CastError|node_modules/i.test(body);
  record(5, 'Information disclosure (error details)', leaks, `HTTP ${err.status}: ${body.slice(0, 120)}${body.length > 120 ? '...' : ''}`);

  // 6. NoSQL injection in login: a regex operator instead of an email address,
  // so the attacker logs in without knowing anyone's exact email
  const inj = await call('POST', '/api/auth/login', { body: { email: { $regex: '^user' }, password: PASSWORD } });
  record(
    6,
    'NoSQL injection (login)',
    inj.status === 200,
    `email = {"$regex": "^user"} -> HTTP ${inj.status}` + (inj.status === 200 ? ` (logged in as ${inj.data.user.email})` : '')
  );

  // Functional check: the app still works for a normal user
  const ok = await call('POST', '/api/auth/login', { body: { email: `usera.${stamp}@test.local`, password: PASSWORD } });
  const functional = ok.status === 200 && listA.status === 200;

  console.table(results.map(({ id, name, result }) => ({ id, name, result })));
  results.forEach((r) => console.log(`${r.id}. ${r.name}\n   ${r.evidence}`));
  console.log(`\nNormal login and listing still work: ${functional ? 'YES' : 'NO'}\n`);

  if (OUT) {
    fs.writeFileSync(OUT, JSON.stringify({ target: BASE, date: new Date().toISOString(), functional, results }, null, 2));
    console.log(`Saved to ${OUT}`);
  }
}

main().catch((e) => {
  console.error('Error:', e.message);
  process.exit(1);
});
