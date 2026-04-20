import cron from 'node-cron';
import { FEED_SOURCES } from '../helpers/feedUrls';
import { createImportLog } from '../services/importLogger';
import { enqueueImport } from '../queues/importQueue';
import { env } from '../config/env';

export function startCronScheduler(): void {
  console.log(`cron schedule="${env.CRON_SCHEDULE}"`);

  cron.schedule(env.CRON_SCHEDULE, async () => {
    console.log(`cron tick ${new Date().toISOString()}`);

    const promises = FEED_SOURCES.map(async (source) => {
      try {
        const log = await createImportLog(source.url);
        await enqueueImport({ feedUrl: source.url, importLogId: String(log._id) });
        console.log(`  enqueued ${source.name}`);
      } catch (err) {
        console.error(`  enqueue failed ${source.name}:`, err);
      }
    });

    await Promise.all(promises);
    console.log(`cron enqueued ${FEED_SOURCES.length} feeds`);
  });
}
