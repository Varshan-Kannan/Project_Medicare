require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const appointmentRoutes = require('./routes/appointmentRoutes');
const doctorRoutes = require('./routes/doctorRoutes');
const hospitalRoutes = require('./routes/hospitalRoutes');
const errorHandler = require('./middleware/errorHandler');

// FIX-6 (defence in depth): Mongoose wraps any {"$..."} objects in query filters
// so they are treated as plain values, not query operators
mongoose.set('sanitizeFilter', true);

// nosemgrep: express-check-csurf-middleware-usage -- reviewed: login token is sent in the Authorization header (no cookies), so CSRF does not apply
const app = express();

// FIX-1: security headers (CSP, X-Content-Type-Options, X-Frame-Options, HSTS, ...)
// and the X-Powered-By header removed
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
app.use(express.json({ limit: '10kb' }));

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', authRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/doctors', doctorRoutes);
app.use('/api/hospital', hospitalRoutes);
app.use('/api', (req, res) => res.status(404).json({ message: 'Route not found' }));

app.use(errorHandler);

if (require.main === module) {
  // FIX-3: refuse to start without a proper secret in .env
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    console.error('JWT_SECRET is missing or too short (min 32 characters). Set it in backend/.env');
    process.exit(1);
  }
  const PORT = process.env.PORT || 5001;
  connectDB(process.env.MONGO_URI)
    .then(() => app.listen(PORT, () => console.log(`MediCare API running on http://localhost:${PORT}`)))
    .catch((err) => {
      console.error('Could not connect to MongoDB:', err.message);
      process.exit(1);
    });
}

module.exports = app;
