import 'dotenv/config';
import { app } from './app';
import { env } from './config/env';
import { connectDB } from './config/db';
import { redisConnection, redisPublisher, redisSubscriber } from './config/redis';
import { startWorker } from './queues/importWorker';
import { startCronScheduler } from './cron/feedCron';

async function bootstrap(): Promise<void> {
  console.log('Starting job importer server');

  await connectDB();
  startWorker();
  startCronScheduler();

  const server = app.listen(env.PORT, () => {
    console.log(`HTTP listening on port ${env.PORT} (${env.NODE_ENV})`);
    console.log(`workerConcurrency=${env.WORKER_CONCURRENCY} batchSize=${env.BATCH_SIZE} cron=${env.CRON_SCHEDULE}`);
  });

  const shutdown = async (signal: string) => {
    console.log(`shutdown: ${signal}`);

    server.close(async () => {
      await redisConnection.quit();
      await redisPublisher.quit();
      await redisSubscriber.quit();
      console.log('shutdown complete');
      process.exit(0);
    });

    setTimeout(() => {
      console.error('shutdown timed out, exiting');
      process.exit(1);
    }, 10_000);
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('uncaughtException', (err) => {
    console.error('uncaughtException:', err);
    shutdown('uncaughtException');
  });
  process.on('unhandledRejection', (reason) => {
    console.error('unhandledRejection:', reason);
  });
}

bootstrap().catch((err) => {
  console.error('bootstrap failed:', err);
  process.exit(1);
});
