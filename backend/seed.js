require('dotenv').config();

const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const Doctor = require('./models/Doctor');
const User = require('./models/User');

const SEED_DOCTORS = [
  {
    name: 'Dr. Aarav Mehta',
    specialization: 'Cardiology',
    consultationFee: 600,
    isAvailable: true,
  },
  {
    name: 'Dr. Priya Sharma',
    specialization: 'Dermatology',
    consultationFee: 500,
    isAvailable: true,
  },
  {
    name: 'Dr. Rohan Patel',
    specialization: 'Orthopedics',
    consultationFee: 800,
    isAvailable: true,
  },
  {
    name: 'Dr. Kavita Desai',
    specialization: 'Pediatrics',
    consultationFee: 450,
    isAvailable: false,
  },
];

async function seedDatabase() {
  if (!process.env.MONGO_URI) {
    console.error('Missing MONGO_URI in .env');
    process.exit(1);
  }

  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB for seeding');

    await Doctor.deleteMany({});
    const doctors = await Doctor.insertMany(SEED_DOCTORS);
    console.log(`Seeded ${doctors.length} doctors (including 1 unavailable doctor)`);

    const doctorPassword = await bcrypt.hash('doctor123', 10);
    await User.findOneAndUpdate(
      { email: 'doctor@medislot.com' },
      {
        name: 'Dr. Priya Sharma',
        email: 'doctor@medislot.com',
        password: doctorPassword,
        phone: '9876543210',
        role: 'doctor',
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    const patientPassword = await bcrypt.hash('patient123', 10);
    await User.findOneAndUpdate(
      { email: 'patient@medislot.com' },
      {
        name: 'Vidhi Sutariya',
        email: 'patient@medislot.com',
        password: patientPassword,
        phone: '9876501234',
        role: 'patient',
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    console.log('Seeded accounts:');
    console.log('  Doctor : doctor@medislot.com / doctor123 (role: doctor)');
    console.log('  Patient: patient@medislot.com / patient123 (role: patient)');

    await mongoose.disconnect();
    console.log('Database seeding completed');
  } catch (err) {
    console.error('Seeding failed:', err.message);
    process.exit(1);
  }
}

seedDatabase();
