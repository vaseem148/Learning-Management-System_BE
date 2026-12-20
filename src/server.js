import dotenv from 'dotenv';

dotenv.config();

const { default: app } = await import('./app.js');
const { connectDB, disconnectDB, isMemoryDB } = await import('./config/db.js');

const PORT = process.env.PORT || 5000;

if (!process.env.JWT_SECRET) {
  console.error('✖ JWT_SECRET is missing — copy .env.example to .env');
  process.exit(1);
}

let server;

try {
  await connectDB();

  // An in-memory database starts empty, so load the demo data automatically.
  if (isMemoryDB()) {
    const { seedDatabase } = await import('./seed/seedData.js');
    await seedDatabase({ silent: false });
  }

  server = app.listen(PORT, () => {
    console.log(`\n🚀 LMS API listening on http://localhost:${PORT}`);
    console.log(`   Health check: http://localhost:${PORT}/api/health\n`);
  });
} catch (err) {
  console.error('✖ Failed to start server:', err.message);
  process.exit(1);
}

const shutdown = async (signal) => {
  console.log(`\n${signal} received — shutting down`);
  server?.close();
  await disconnectDB();
  process.exit(0);
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('unhandledRejection', (err) => {
  console.error('✖ Unhandled rejection:', err);
});
