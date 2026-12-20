import mongoose from 'mongoose';

let memoryServer = null;

/**
 * Connects to MongoDB.
 * Uses MONGO_URI when provided; otherwise spins up an in-memory MongoDB so the
 * project runs with zero setup during development.
 */
export async function connectDB() {
  mongoose.set('strictQuery', true);

  let uri = process.env.MONGO_URI;

  if (!uri) {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri('lms');
    console.log('⚠  No MONGO_URI set — started in-memory MongoDB (data resets on restart)');
  }

  const conn = await mongoose.connect(uri);
  console.log(`✔ MongoDB connected: ${conn.connection.host}`);
  return conn;
}

export async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) await memoryServer.stop();
}

export const isMemoryDB = () => memoryServer !== null;
