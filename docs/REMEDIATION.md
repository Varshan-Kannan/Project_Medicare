# Remediation – Before and After

Full diff: `git diff baseline-v1 secure-v2 -- backend/`

## FIX-1 Security headers (Helmet)
**Before** (`server.js`): no Helmet.
**After:**
```js
const helmet = require('helmet');
app.use(helmet());
```
**Verify:** response now has `Content-Security-Policy`, `X-Content-Type-Options`, `X-Frame-Options`, `Strict-Transport-Security`; `X-Powered-By` is gone.

## FIX-2 Input validation + field allowlist
**Before:**
```js
const appointment = await Appointment.create({ createdBy: req.user._id, ...req.body });
const appointment = await Appointment.findByIdAndUpdate(req.params.id, req.body, { new: true });
```
**After:** `middleware/validate.js` checks types/formats (the doctor must be on the list for the chosen department) and copies only allowed fields into `req.validated`. Patients may only set the status to Cancelled; confirming and completing is done by hospital staff.
```js
const { status, ...fields } = req.validated;
const appointment = await Appointment.create({ ...fields, createdBy: req.user._id });
```
**Verify:** sending `createdBy` is ignored; invalid date → `400 Validation failed`. Semgrep custom rule: 0 findings.

## FIX-3 Secret moved to environment variable
**Before:** `jwt.sign({ id: user._id }, 'medicare-dev-secret-2026', ...)`
**After:** `jwt.sign({ id: user._id }, process.env.JWT_SECRET, ...)` — server refuses to start if `JWT_SECRET` is missing or shorter than 32 characters. `.env` is in `.gitignore`; only `.env.example` is committed.
**Verify:** token forged with the old secret → `401`. Semgrep `hardcoded-jwt-secret`: 0 findings.

## FIX-4 Ownership verification
**Before:** `Appointment.findById(req.params.id)` (no owner check).
**After:** `middleware/ownership.js`
```js
const appointment = await Appointment.findOne({ _id: req.params.id, createdBy: req.user._id });
if (!appointment) return res.status(404).json({ message: 'Appointment not found' });
```
**Verify:** User B on User A's record → view/edit/delete all `404`.

## FIX-5 Generic error responses
**Before:** `res.status(500).json({ message: err.message, stack: err.stack });`
**After:** details logged on the server only; client gets `{ "message": "Something went wrong. Please try again later." }`. Invalid IDs return `400 Invalid appointment ID`.

## FIX-6 Safe query construction
**Before:** `User.findOne({ email: req.body.email })`
**After:** `validateLogin` rejects anything that is not a string, the route uses `req.validated.email`, and `mongoose.set('sanitizeFilter', true)` adds a second layer.
**Verify:** `{"email": {"$regex": "^user"}}` → `400`. Semgrep custom rule: 0 findings.

## Results summary

| ID | Before (baseline-v1) | After (secure-v2) |
|---|---|---|
| W1 Headers | Missing, X-Powered-By: Express | Present, hidden |
| W2 Validation | createdBy accepted, bad date → 500 | createdBy ignored, bad date → 400 |
| W3 Secret | Forged token → 200 | Forged token → 401 |
| W4 IDOR | view/edit/delete → 200 | 404 |
| W5 Errors | Stack trace returned | Generic message |
| W6 NoSQL injection | Login with a `$regex` email → 200 | 400 |
| App still works | Yes | Yes |
