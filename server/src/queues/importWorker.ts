import dotenv from 'dotenv';
dotenv.config();

import { Worker, Job } from 'bullmq';
import { connectDB } from '../config/db';
import { redisConnection, redisPublisher, REDIS_CHANNELS } from '../config/redis';
import { env } from '../config/env';
import { fetchFeed } from '../services/feedFetcher';
import { processBatch } from '../services/jobProcessor';
import { markImportRunning, finalizeImportLog } from '../services/importLogger';
import { ImportJobPayload, QUEUE_NAME } from './importQueue';
import { ImportStatus } from '../models/ImportLog';

export type ImportProgressEvent = {
  importLogId: string;
  status: ImportStatus;
  totalFetched?: number;
  totalImported?: number;
  newJobs?: number;
  updatedJobs?: number;
  failedJobs?: number;
  message?: string;
};

async function publishProgress(event: ImportProgressEvent): Promise<void> {
  await redisPublisher.publish(
    REDIS_CHANNELS.IMPORT_PROGRESS,
    JSON.stringify(event)
  );
}

async function processImportJob(job: Job<ImportJobPayload>): Promise<void> {
  const { feedUrl, importLogId } = job.data;
  const startTime = Date.now();

  console.log(`import start logId=${importLogId} url=${feedUrl}`);

  await markImportRunning(importLogId);
  await publishProgress({ importLogId, status: 'running', message: 'Fetching feed...' });

  let totalFetched = 0;
  let totalImported = 0;
  let newJobs = 0;
  let updatedJobs = 0;
  let failedJobs = 0;
  const allFailures: Array<{ jobGuid?: string; jobTitle?: string; reason: string }> = [];
  let finalStatus: ImportStatus = 'completed';

  try {
    const items = await fetchFeed(feedUrl);
    totalFetched = items.length;

    console.log(`fetched ${totalFetched} items`);
    await publishProgress({ importLogId, status: 'running', totalFetched, message: `Fetched ${totalFetched}, processing...` });

    const chunks: typeof items[] = [];
    for (let i = 0; i < items.length; i += env.BATCH_SIZE) {
      chunks.push(items.slice(i, i + env.BATCH_SIZE));
    }

    for (let chunkIdx = 0; chunkIdx < chunks.length; chunkIdx++) {
      const chunk = chunks[chunkIdx];
      const batchResult = await processBatch(chunk, feedUrl);

      newJobs += batchResult.newJobs;
      updatedJobs += batchResult.updatedJobs;
      failedJobs += batchResult.failedJobs;
      totalImported += batchResult.newJobs + batchResult.updatedJobs;
      allFailures.push(...batchResult.failures);

      await job.updateProgress(Math.round(((chunkIdx + 1) / chunks.length) * 100));

      await publishProgress({
        importLogId,
        status: 'running',
        totalFetched,
        totalImported,
        newJobs,
        updatedJobs,
        failedJobs,
        message: `Batch ${chunkIdx + 1}/${chunks.length}`,
      });

      console.log(
        `  batch ${chunkIdx + 1}/${chunks.length} new=${batchResult.newJobs} updated=${batchResult.updatedJobs} failed=${batchResult.failedJobs}`
      );
    }
  } catch (err) {
    finalStatus = 'failed';
    const errorMsg = err instanceof Error ? err.message : String(err);
    console.error(`import failed ${feedUrl}:`, errorMsg);
    allFailures.push({ reason: `Worker error: ${errorMsg}` });
    await publishProgress({ importLogId, status: 'failed', message: errorMsg });
  }

  const duration = Date.now() - startTime;

  await finalizeImportLog(importLogId, finalStatus, {
    totalFetched,
    totalImported,
    newJobs,
    updatedJobs,
    failedJobs,
    failureReasons: allFailures.slice(0, 500),
    duration,
  });

  await publishProgress({
    importLogId,
    status: finalStatus,
    totalFetched,
    totalImported,
    newJobs,
    updatedJobs,
    failedJobs,
    message: finalStatus === 'completed'
      ? `Done in ${(duration / 1000).toFixed(1)}s`
      : 'Import failed',
  });

  console.log(
    `import end status=${finalStatus} fetched=${totalFetched} imported=${totalImported} new=${newJobs} updated=${updatedJobs} failed=${failedJobs} ms=${duration}`
  );
}

export function startWorker(): Worker<ImportJobPayload> {
  const worker = new Worker<ImportJobPayload>(
    QUEUE_NAME,
    processImportJob,
    {
      connection: redisConnection,
      concurrency: env.WORKER_CONCURRENCY,
      stalledInterval: 30_000,
      maxStalledCount: 2,
    }
  );

  worker.on('completed', (job) => {
    console.log(`queue job ${job.id} completed`);
  });

  worker.on('failed', (job, err) => {
    console.error(`queue job ${job?.id} failed (attempt ${job?.attemptsMade}):`, err.message);
  });

  worker.on('stalled', (jobId) => {
    console.warn(`queue job ${jobId} stalled`);
  });

  console.log(`worker started concurrency=${env.WORKER_CONCURRENCY}`);
  return worker;
}

if (require.main === module) {
  (async () => {
    await connectDB();
    await redisPublisher.connect();
    startWorker();
    console.log('worker standalone (Ctrl+C to stop)');
  })();
}
