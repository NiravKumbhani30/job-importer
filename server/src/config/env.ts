import { z } from 'zod';
import dotenv from 'dotenv';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.string().default('5000'),
  MONGODB_URI: z.string().default('mongodb://localhost:27017/job_importer'),
  REDIS_URL: z.string().default('redis://localhost:6379'),
  WORKER_CONCURRENCY: z.string().default('5'),
  BATCH_SIZE: z.string().default('50'),
  FRONTEND_URL: z.string().default('http://localhost:3000'),
  CRON_SCHEDULE: z.string().default('0 * * * *'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('invalid environment variables:');
  console.error(JSON.stringify(parsed.error.format(), null, 2));
  process.exit(1);
}

export const env = {
  ...parsed.data,
  PORT: parseInt(parsed.data.PORT, 10),
  WORKER_CONCURRENCY: parseInt(parsed.data.WORKER_CONCURRENCY, 10),
  BATCH_SIZE: parseInt(parsed.data.BATCH_SIZE, 10),
};
