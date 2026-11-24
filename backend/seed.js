// Creates (or resets) the hospital staff account: npm run seed
// The name, email and password come from backend/.env - nothing is hardcoded here.
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');

async function seed() {
  const { HOSPITAL_NAME = 'Hospital Staff', HOSPITAL_EMAIL, HOSPITAL_PASSWORD, MONGO_URI } = process.env;
  if (!HOSPITAL_EMAIL || !HOSPITAL_PASSWORD) {
    console.error('Set HOSPITAL_EMAIL and HOSPITAL_PASSWORD in backend/.env first');
    process.exit(1);
  }

  await mongoose.connect(MONGO_URI);
  const email = HOSPITAL_EMAIL.toLowerCase();
  let user = await User.findOne({ email });
  if (user) {
    user.name = HOSPITAL_NAME;
    user.password = HOSPITAL_PASSWORD;
    user.role = 'hospital';
  } else {
    user = new User({ name: HOSPITAL_NAME, email, password: HOSPITAL_PASSWORD, role: 'hospital' });
  }
  await user.save(); // password is hashed by the User model
  console.log(`Hospital account ready: ${email}`);
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
