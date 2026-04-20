import { Queue } from 'bullmq';
import { redisConnection } from '../config/redis';

export interface ImportJobPayload {
  feedUrl: string;
  importLogId: string;
}

export const QUEUE_NAME = 'job-import';

export const importQueue = new Queue<ImportJobPayload>(QUEUE_NAME, {
  connection: redisConnection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000,  // 2s, 4s, 8s
    },
    removeOnComplete: {
      age: 60 * 60 * 24,  // Keep completed jobs for 24h
      count: 1000,
    },
    removeOnFail: {
      age: 60 * 60 * 24 * 7,  // Keep failed jobs for 7 days
    },
  },
});

export async function enqueueImport(payload: ImportJobPayload): Promise<string> {
  const job = await importQueue.add('import-feed', payload, {
    jobId: `import-${payload.importLogId}`,
  });
  return job.id ?? payload.importLogId;
}
