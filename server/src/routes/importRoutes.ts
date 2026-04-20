import { Router, Request, Response, NextFunction } from 'express';
import { FEED_SOURCES } from '../helpers/feedUrls';
import { createImportLog } from '../services/importLogger';
import { getImportLogs } from '../services/importLogger';
import { enqueueImport } from '../queues/importQueue';
import { ImportLog } from '../models/ImportLog';

const router = Router();

router.get('/feeds', (_req: Request, res: Response) => {
  res.json({ success: true, data: FEED_SOURCES });
});

router.post('/trigger', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { feedUrl } = req.body as { feedUrl?: string };

    const targets = feedUrl
      ? FEED_SOURCES.filter((f) => f.url === feedUrl)
      : FEED_SOURCES;

    if (feedUrl && targets.length === 0) {
      res.status(400).json({ success: false, message: 'Unknown feed URL' });
      return;
    }

    const enqueued = await Promise.all(targets.map(async (source) => {
      const log = await createImportLog(source.url);
      await enqueueImport({ feedUrl: source.url, importLogId: String(log._id) });
      return { feedUrl: source.url, importLogId: String(log._id), name: source.name };
    }));

    res.status(202).json({
      success: true,
      message: `Enqueued ${enqueued.length} import(s)`,
      data: enqueued,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = Math.max(1, parseInt(String(req.query['page'] ?? '1'), 10));
    const limit = Math.min(100, Math.max(1, parseInt(String(req.query['limit'] ?? '20'), 10)));
    const status = req.query['status'] as string | undefined;
    const from = req.query['from'] ? new Date(String(req.query['from'])) : undefined;
    const to = req.query['to'] ? new Date(String(req.query['to'])) : undefined;

    const result = await getImportLogs({ page, limit, status, from, to });

    res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const log = await ImportLog.findById(req.params['id']).lean();
    if (!log) {
      res.status(404).json({ success: false, message: 'Import log not found' });
      return;
    }
    res.json({ success: true, data: log });
  } catch (err) {
    next(err);
  }
});

router.get('/stats/summary', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const [totals] = await ImportLog.aggregate([
      {
        $group: {
          _id: null,
          totalRuns: { $sum: 1 },
          totalFetched: { $sum: '$totalFetched' },
          totalImported: { $sum: '$totalImported' },
          totalNew: { $sum: '$newJobs' },
          totalUpdated: { $sum: '$updatedJobs' },
          totalFailed: { $sum: '$failedJobs' },
        },
      },
    ]);

    res.json({ success: true, data: totals ?? {} });
  } catch (err) {
    next(err);
  }
});

export { router as importRoutes };
