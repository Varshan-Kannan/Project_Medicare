# Demo Guide – what to run and what to screenshot

Run the tools in Kali Linux or WSL from the project root. 📸 = take a screenshot.

## Phase 1 – MERN application (Artifact 1)
```bash
git checkout baseline-v1
```
Start backend + frontend (see README; run `npm run seed` once in `backend/` to create the hospital account), then in the browser:
- [ ] Register a patient 📸
- [ ] Log in; try a wrong password (rejected) 📸
- [ ] Book an appointment: department → doctor dropdown → date → time 📸
- [ ] View it under My appointments; edit it; cancel one; delete one 📸
- [ ] Log out, sign in as hospital staff: overview, confirm a booking, mark one completed 📸
- [ ] Hospital: All appointments with search/filters, Doctors page 📸
- [ ] Log out
- [ ] Open `http://localhost:5001/api/appointments` with no token → 401 📸
- [ ] MongoDB Compass/Atlas: `users` collection shows a bcrypt hash (`$2a$10$...`) 📸
- [ ] `git status` showing `.env` is NOT tracked 📸

```bash
mkdir -p reports/before reports/after
```

## Phase 2 – Semgrep SAST (Artifact 2)
```bash
semgrep --version
semgrep scan --config auto --exclude node_modules --exclude dist --exclude build .            # 📸
semgrep scan --config auto --exclude node_modules --exclude dist --exclude build \
  --json --output reports/before/semgrep.json .
semgrep scan --config semgrep-rules/ backend/                                                  # 📸
semgrep scan --config semgrep-rules/ --json --output reports/before/semgrep-custom.json backend/
```
**Expected findings:**

| Rule | File : line | Meaning |
|---|---|---|
| `hardcoded-jwt-secret` | middleware/auth.js:12, routes/authRoutes.js:10 | JWT secret in code (W3) |
| `direct-request-body-in-create` (custom) | routes/appointmentRoutes.js:31, 53 | req.body saved directly (W2) |
| `request-data-in-mongoose-query` (custom) | routes/authRoutes.js:22, 39 | request data in DB query (W6) |
| `express-check-csurf-middleware-usage` | server.js | False positive (JWT header, no cookies) |

Fill the Step 9 table (Rule ID, file, line, severity, description, reason, fix) for each.

## Manual tests + proof script (for Risk Assessment)
```bash
node demo/security-tests.js --out reports/before/security-tests.json   # 📸 all VULNERABLE
```

## Phase 3 – ZAP / Phase 4 – TruffleHog
To be done later.

## Phase 5 – Risk assessment
Use `docs/RISK_ASSESSMENT.md`.

## Phase 6–7 – Remediation and retesting
```bash
git checkout secure-v2
cd backend && npm install && cd ..        # helmet was added
# restart the backend
git diff baseline-v1 secure-v2 -- backend/                                  # 📸 before/after code
semgrep scan --config auto --exclude node_modules --exclude dist --exclude build \
  --json --output reports/after/semgrep.json .
semgrep scan --config semgrep-rules/ backend/                               # 📸 0 findings
semgrep scan --config semgrep-rules/ --json --output reports/after/semgrep-custom.json backend/
node demo/security-tests.js --out reports/after/security-tests.json         # 📸 all FIXED
```
Then repeat the Phase 1 browser checks to show the app still works 📸.

## Phase 8 – GitHub Actions
Push to a GitHub repo → **Actions** tab → "Security Scan" runs Semgrep automatically 📸.
On `secure-v2` the custom-rule step passes; on `baseline-v1` it fails (shows the gate works).
TruffleHog and ZAP jobs will be added in Phases 3–4.
