require('dotenv').config();
const mongoose = require('mongoose');
const Student = require('./models/Student');
const User = require('./models/User');

const sampleStudents = [
  {
    name: 'Meera Sharma',
    rollNumber: '1AT22IS042',
    email: 'meera.sharma@ait.edu',
    marks: [
      { subject: 'DBMS', score: 94 },
      { subject: 'AI Lab', score: 96 },
      { subject: 'Web Tech', score: 91 },
    ],
    isActive: true,
  },
  {
    name: 'Aarav Patel',
    rollNumber: '1AT22IS001',
    email: 'aarav.patel@ait.edu',
    marks: [
      { subject: 'DBMS', score: 85 },
      { subject: 'AI Lab', score: 88 },
      { subject: 'Web Tech', score: 82 },
    ],
    isActive: true,
  },
  {
    name: 'Diya Nair',
    rollNumber: '1AT22IS015',
    email: 'diya.nair@ait.edu',
    marks: [
      { subject: 'DBMS', score: 92 },
      { subject: 'AI Lab', score: 90 },
      { subject: 'Web Tech', score: 95 },
    ],
    isActive: true,
  },
  {
    name: 'Rohan Kulkarni',
    rollNumber: '1AT22IS063',
    email: 'rohan.kulkarni@ait.edu',
    marks: [
      { subject: 'DBMS', score: 74 },
      { subject: 'AI Lab', score: 78 },
      { subject: 'Web Tech', score: 80 },
    ],
    isActive: true,
  },
  {
    name: 'Ananya Rao',
    rollNumber: '1AT22IS008',
    email: 'ananya.rao@ait.edu',
    marks: [
      { subject: 'DBMS', score: 89 },
      { subject: 'AI Lab', score: 93 },
      { subject: 'Web Tech', score: 87 },
    ],
    isActive: true,
  },
  {
    name: 'Vikram Singh',
    rollNumber: '1AT22IS088',
    email: 'vikram.singh@ait.edu',
    marks: [
      { subject: 'DBMS', score: 68 },
      { subject: 'AI Lab', score: 72 },
      { subject: 'Web Tech', score: 70 },
    ],
    isActive: false,
  },
  {
    name: 'Sneha Reddy',
    rollNumber: '1AT22IS072',
    email: 'sneha.reddy@ait.edu',
    marks: [
      { subject: 'DBMS', score: 91 },
      { subject: 'AI Lab', score: 89 },
      { subject: 'Web Tech', score: 94 },
    ],
    isActive: true,
  },
  {
    name: 'Karthik Gowda',
    rollNumber: '1AT22IS034',
    email: 'karthik.gowda@ait.edu',
    marks: [
      { subject: 'DBMS', score: 79 },
      { subject: 'AI Lab', score: 84 },
      { subject: 'Web Tech', score: 81 },
    ],
    isActive: true,
  },
  {
    name: 'Priya Menon',
    rollNumber: '1AT22IS055',
    email: 'priya.menon@ait.edu',
    marks: [
      { subject: 'DBMS', score: 95 },
      { subject: 'AI Lab', score: 97 },
      { subject: 'Web Tech', score: 93 },
    ],
    isActive: true,
  },
  {
    name: 'Aditya Verma',
    rollNumber: '1AT22IS004',
    email: 'aditya.verma@ait.edu',
    marks: [
      { subject: 'DBMS', score: 62 },
      { subject: 'AI Lab', score: 66 },
      { subject: 'Web Tech', score: 64 },
    ],
    isActive: true,
  },
  {
    name: 'Neha Joshi',
    rollNumber: '1AT22IS048',
    email: 'neha.joshi@ait.edu',
    marks: [
      { subject: 'DBMS', score: 83 },
      { subject: 'AI Lab', score: 86 },
      { subject: 'Web Tech', score: 88 },
    ],
    isActive: true,
  },
  {
    name: 'Siddharth Hegde',
    rollNumber: '1AT22IS070',
    email: 'siddharth.hegde@ait.edu',
    marks: [
      { subject: 'DBMS', score: 77 },
      { subject: 'AI Lab', score: 75 },
      { subject: 'Web Tech', score: 79 },
    ],
    isActive: true,
  },
];

async function seedDatabase() {
  try {
    const uri = process.env.MONGODB_URI;
    if (!uri) {
      throw new Error('MONGODB_URI is not defined in .env');
    }

    await mongoose.connect(uri);
    console.log('Connected to MongoDB for seeding...');

    // Seed demo user if not already present
    const demoEmail = 'meera@ait.edu';
    const existingUser = await User.findOne({ email: demoEmail });
    if (!existingUser) {
      await User.create({
        name: 'Meera ISE',
        email: demoEmail,
        password: 'Password123!',
        role: 'admin',
      });
      console.log(`Created demo user: ${demoEmail} (password: Password123!)`);
    } else {
      console.log(`Demo user ${demoEmail} already exists.`);
    }

    // Upsert sample students by rollNumber
    let insertedCount = 0;
    for (const student of sampleStudents) {
      const result = await Student.updateOne(
        { rollNumber: student.rollNumber },
        { $setOnInsert: student },
        { upsert: true }
      );
      if (result.upsertedCount > 0) insertedCount += 1;
    }

    console.log(`Seeding complete. Inserted ${insertedCount} new students (${sampleStudents.length} total in seed list).`);
    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('Seed error:', err.message);
    process.exit(1);
  }
}

if (require.main === module) {
  seedDatabase();
}

module.exports = { sampleStudents };
