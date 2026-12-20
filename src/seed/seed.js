import dotenv from 'dotenv';

dotenv.config();

const { connectDB, disconnectDB } = await import('../config/db.js');
const { seedDatabase } = await import('./seedData.js');

try {
  await connectDB();
  await seedDatabase();
} catch (err) {
  console.error('✖ Seed failed:', err);
  process.exitCode = 1;
} finally {
  await disconnectDB();
}
