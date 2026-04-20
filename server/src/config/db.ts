import mongoose from 'mongoose';
import { env } from './env';

let isConnected = false;

export async function connectDB(): Promise<void> {
  if (isConnected) return;

  try {
    await mongoose.connect(env.MONGODB_URI, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });

    isConnected = true;
    console.log('mongodb connected');

    mongoose.connection.on('error', (err: Error) => {
      console.error('MongoDB error:', err);
    });

    mongoose.connection.on('disconnected', () => {
      isConnected = false;
      console.warn('mongodb disconnected');
    });
  } catch (err) {
    console.error('mongodb connection failed:', err);
    process.exit(1);
  }
}

export async function disconnectDB(): Promise<void> {
  if (!isConnected) return;
  await mongoose.disconnect();
  isConnected = false;
  console.log('MongoDB disconnected');
}
