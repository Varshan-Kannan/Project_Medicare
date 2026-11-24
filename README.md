# MediCare – Healthcare Appointment Manager (Cybersecurity Sprint 1)

A simple MERN app where a patient registers, logs in and manages their own doctor appointments
(add, view, edit, delete). Built to demonstrate DevSecOps: scan → find → fix → verify.

| Part | Tech |
|---|---|
| Frontend | React (Vite) – Login, Register, Dashboard |
| Backend | Node.js + Express REST API |
| Database | MongoDB (Mongoose) – `users`, `appointments` (with `createdBy` owner field) |
| Security | bcrypt, JWT, protected routes, validation, ownership check, Helmet, generic errors |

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

Needs Node.js 18+ and MongoDB (local or Atlas).

```bash
cd backend
cp .env.example .env        # then set MONGO_URI and a long random JWT_SECRET (32+ chars)
npm install
npm run dev                 # http://localhost:5000

cd ../frontend              # in a second terminal
npm install
npm run dev                 # http://localhost:5173
```

Generate a JWT secret: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

## API

| Method | Route | Auth |
|---|---|---|
| POST | /api/auth/register | – |
| POST | /api/auth/login | – |
| GET / POST | /api/appointments | JWT |
| GET / PUT / DELETE | /api/appointments/:id | JWT + owner |

## Security check script

With the backend running: `node demo/security-tests.js --out reports/before/security-tests.json`
It tries all 6 weaknesses on your own local app and prints VULNERABLE / FIXED.

## Docs
- `docs/DEMO_GUIDE.md` – step-by-step commands and screenshots to take
- `docs/RISK_ASSESSMENT.md` – classification of the 6 weaknesses
- `docs/REMEDIATION.md` – before-and-after code for each fix

Security testing is only for this app on your own machine / lab environment.
