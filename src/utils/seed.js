/**
 * Seed script — populates the DB with sample users and records.
 * Run: npm run seed
 * Pass --destroy to wipe all data first: node src/utils/seed.js --destroy
 */

require('dotenv').config();
const mongoose = require('mongoose');
const { User } = require('../models/User');
const { Record } = require('../models/Record');

const USERS = [
  { name: 'Alice Admin',    email: 'admin@demo.com',   password: 'admin123',   role: 'admin'   },
  { name: 'Ana Analyst',    email: 'analyst@demo.com', password: 'analyst123', role: 'analyst' },
  { name: 'Vera Viewer',    email: 'viewer@demo.com',  password: 'viewer123',  role: 'viewer'  },
];

const randomBetween = (min, max) => +(Math.random() * (max - min) + min).toFixed(2);
const randomItem = (arr) => arr[Math.floor(Math.random() * arr.length)];
const daysAgo = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return d; };

const INCOME_CATEGORIES  = ['salary', 'freelance', 'investment'];
const EXPENSE_CATEGORIES = ['rent', 'utilities', 'food', 'transport', 'healthcare', 'entertainment', 'shopping', 'education'];

async function seedRecords(adminId) {
  const records = [];

  // Generate 60 records spread over last 6 months
  for (let i = 0; i < 60; i++) {
    const isIncome = Math.random() > 0.55;
    records.push({
      amount: isIncome ? randomBetween(500, 8000) : randomBetween(20, 2000),
      type: isIncome ? 'income' : 'expense',
      category: isIncome ? randomItem(INCOME_CATEGORIES) : randomItem(EXPENSE_CATEGORIES),
      date: daysAgo(Math.floor(Math.random() * 180)),
      notes: isIncome ? 'Regular income entry' : 'Routine expense',
      createdBy: adminId,
    });
  }

  await Record.insertMany(records);
  console.log(`Inserted ${records.length} financial records`);
}

async function main() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to MongoDB');

  if (process.argv.includes('--destroy')) {
    await User.deleteMany({});
    await Record.collection.deleteMany({});
    console.log('Cleared all users and records');
  }

  const created = [];
  for (const u of USERS) {
    const existing = await User.findOne({ email: u.email });
    if (existing) {
      console.log(`User ${u.email} already exists — skipping`);
      created.push(existing);
    } else {
      const user = await User.create(u);
      created.push(user);
      console.log(`Created user: ${u.email} (${u.role})`);
    }
  }

  const admin = created.find((u) => u.role === 'admin');
  await seedRecords(admin._id);

  console.log('\nSeed complete!\n');
  console.log('Demo credentials:');
  USERS.forEach((u) => console.log(`  ${u.role.padEnd(8)} → ${u.email}  /  ${u.password}`));

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  mongoose.disconnect();
  process.exit(1);
});
