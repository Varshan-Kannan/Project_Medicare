# Risk Assessment – MediCare (baseline-v1)

Severity = Likelihood × Impact. Healthcare data (appointments, reasons for visit) is sensitive, which raises impact.

| ID | Weakness | Location | OWASP Top 10 (2021) | CWE | Likelihood | Impact | Severity | Detected by | Priority |
|---|---|---|---|---|---|---|---|---|---|
| W4 | Broken access control (IDOR) – any user can view/edit/delete others' appointments | `routes/appointmentRoutes.js` GET/PUT/DELETE `/:id` | A01 Broken Access Control | CWE-639 | High | High | **Critical** | Manual API test | 1 |
| W3 | Hardcoded JWT secret – anyone with the code can forge login tokens | `middleware/auth.js`, `routes/authRoutes.js` | A07 Identification & Authentication Failures / A02 Cryptographic Failures | CWE-798 | Medium | High | **High** | Semgrep (`hardcoded-jwt-secret`) | 2 |
| W6 | NoSQL injection in login/register (`{"$regex": "^user"}` or `{"$ne": null}` instead of an email) | `routes/authRoutes.js` | A03 Injection | CWE-943 | Medium | High | **High** | Semgrep custom rule + manual test | 3 |
| W2 | Insufficient input validation / mass assignment (`createdBy` can be set by the client, bad types accepted) | `routes/appointmentRoutes.js` POST/PUT | A04 Insecure Design / A08 Data Integrity Failures | CWE-915, CWE-20 | High | Medium | **High** | Semgrep custom rule + manual test | 4 |
| W5 | Information disclosure – stack traces in error responses | `middleware/errorHandler.js` | A05 Security Misconfiguration | CWE-209 | High | Low | **Medium** | ZAP + manual test | 5 |
| W1 | Missing security headers, `X-Powered-By: Express` exposed | `server.js` | A05 Security Misconfiguration | CWE-693 | High | Low | **Medium** | ZAP | 6 |

## Notes
- Role checks (patient vs hospital routes) are in place in **both** versions; they are not one of the 6 weaknesses.
- **W4 is the most serious:** a patient can read another patient's appointment and reason for visit (health data) just by changing an ID.
- **W3:** with the secret `medicare-dev-secret-2026` an attacker can sign a token for any user ID and read their records without a password (shown by `demo/security-tests.js`).
- **W6:** an attacker can log in without knowing an exact email address (a pattern such as `^user` matches) if they guess one common password.
- Semgrep also reports `express-check-csurf-middleware-usage` (INFO). This is a **false positive** for this app: it uses a JWT in the `Authorization` header, not cookies, so CSRF does not apply.
