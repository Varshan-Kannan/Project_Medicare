require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const appointmentRoutes = require('./routes/appointmentRoutes');
const doctorRoutes = require('./routes/doctorRoutes');
const hospitalRoutes = require('./routes/hospitalRoutes');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// WEAKNESS-1: no security headers (Helmet is not used, X-Powered-By is exposed)
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', authRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/doctors', doctorRoutes);
app.use('/api/hospital', hospitalRoutes);
app.use('/api', (req, res) => res.status(404).json({ message: 'Route not found' }));

app.use(errorHandler);

if (require.main === module) {
  const PORT = process.env.PORT || 5001;
  connectDB(process.env.MONGO_URI)
    .then(() => app.listen(PORT, () => console.log(`MediCare API running on http://localhost:${PORT}`)))
    .catch((err) => {
      console.error('Could not connect to MongoDB:', err.message);
      process.exit(1);
    });
}

module.exports = app;
