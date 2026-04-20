import IORedis from 'ioredis';
import { env } from './env';

const redisOptions = {
  maxRetriesPerRequest: null, // Required for BullMQ
  enableReadyCheck: false,
  lazyConnect: true,
};

export const redisConnection = new IORedis(env.REDIS_URL, redisOptions);
export const redisSubscriber = new IORedis(env.REDIS_URL, redisOptions);
export const redisPublisher = new IORedis(env.REDIS_URL, redisOptions);

redisConnection.on('connect', () => console.log('redis connected'));
redisConnection.on('error', (err) => console.error('redis error:', err));

export const REDIS_CHANNELS = {
  IMPORT_PROGRESS: 'import:progress',
} as const;
