# MediCare – Healthcare Appointment Manager (Cybersecurity Sprint 1)

A MERN app with two portals:

- **Patient portal** – register, then book appointments by choosing a **department → doctor (dropdown) → date → time slot**. View upcoming, past and cancelled visits; edit, cancel or delete a booking.
- **Hospital portal** – staff see **every** appointment: today's schedule, bookings awaiting confirmation, doctor workload, a searchable and filterable table, and a Doctors page. Staff confirm, complete or cancel visits.

Built to demonstrate DevSecOps: scan → find → fix → verify.

| Part | Tech |
|---|---|
| Frontend | React (Vite): sign-in/register, patient dashboard, hospital dashboard |
| Backend | Node.js + Express REST API |
| Database | MongoDB (Mongoose) – `users` (role: patient / hospital), `appointments` (`createdBy` owner field) |
| Security | bcrypt, JWT, role checks, validation, ownership check, Helmet, generic errors |

## Two versions (Git tags)

| Tag | What it is |
|---|---|
| `baseline-v1` | Working app with 6 deliberate weaknesses (marked `WEAKNESS-1..6` in the code) |
| `secure-v2` | Same app with all 6 fixed (marked `FIX-1..6`) |

```bash
git checkout baseline-v1   # vulnerable version
git checkout secure-v2     # secured version
git diff baseline-v1 secure-v2 -- backend/   # before-and-after code
```

## Run it

Needs Node.js 18+ and MongoDB (local or Atlas). The API uses **port 5001** (macOS uses 5000 for AirPlay).

```bash
cd backend
cp .env.example .env        # set MONGO_URI, a long random JWT_SECRET (32+ chars) and the HOSPITAL_* values
npm install
npm run seed                # creates the hospital staff account from HOSPITAL_EMAIL / HOSPITAL_PASSWORD
npm run dev                 # http://localhost:5001

cd ../frontend              # in a second terminal
npm install
npm run dev                 # http://localhost:5173
```

Generate a JWT secret: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

- Patients: use **Create an account** on the sign-in page.
- Hospital staff: sign in with the `HOSPITAL_EMAIL` / `HOSPITAL_PASSWORD` you put in `.env` (staff accounts cannot self-register).

**Preview without a backend:** `VITE_DEMO=true npm run dev` in `frontend/` stores everything in the browser. Demo hospital login: `staff@demo.local` / `Hospital123`. Not for security testing.

## API

| Method | Route | Who |
|---|---|---|
| POST | /api/auth/register, /api/auth/login | anyone |
| GET | /api/doctors | logged in |
| GET / POST | /api/appointments | patient |
| GET / PUT / DELETE | /api/appointments/:id | patient (+ owner in secure-v2) |
| GET | /api/hospital/appointments | hospital |
| PATCH | /api/hospital/appointments/:id/status | hospital |

## Security check script

With the backend running: `node demo/security-tests.js --out reports/before/security-tests.json`
It tries all 6 weaknesses on your own local app and prints VULNERABLE / FIXED.

## Docs
- `docs/DEMO_GUIDE.md` – step-by-step commands and screenshots to take
- `docs/RISK_ASSESSMENT.md` – classification of the 6 weaknesses
- `docs/REMEDIATION.md` – before-and-after code for each fix

Security testing is only for this app on your own machine / lab environment.

## Run with Docker Compose

```bash
cp backend/.env.example backend/.env   # then set JWT_SECRET (32+ chars) and the hospital account
docker compose up --build -d           # mongo + backend + frontend
docker compose exec backend npm run seed   # create the hospital staff account
```

Open http://localhost:8080. Stop with `docker compose down` (add `-v` to delete the database volume).

| Service  | Image                     | Notes |
|----------|---------------------------|-------|
| mongo    | mongo:7                   | not exposed to the host, data in the `mongo-data` volume |
| backend  | medicare-backend:v1       | Node 22, production deps only, runs as non-root `node` user |
| frontend | medicare-frontend:v1      | Vite build served by non-root Nginx, proxies `/api` to the backend, sends CSP and other security headers |

## Security automation (GitHub Actions)

`.github/workflows/security.yml` runs on every push to `main`, every pull request, weekly, and on demand:

| Job | Tool | What it checks |
|-----|------|----------------|
| Semgrep SAST | Semgrep (built-in + custom rules) | insecure code, NoSQL injection, missing validation |
| Secret scan | TruffleHog | secrets anywhere in the git history |
| DAST | OWASP ZAP | the running API |
| Dependency audit | `npm audit` | known-vulnerable packages (backend and frontend) |
| Dockerfile lint | Hadolint | Dockerfile best practices |
| Containers | Docker Compose + Trivy + ZAP | builds the images, scans them for critical CVEs, starts the full stack and runs ZAP against it |
