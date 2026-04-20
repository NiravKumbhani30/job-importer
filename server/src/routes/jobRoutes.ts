import { Router, Request, Response, NextFunction } from 'express';
import { Job } from '../models/Job';

const router = Router();

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = Math.max(1, parseInt(String(req.query['page'] ?? '1'), 10));
    const limit = Math.min(100, Math.max(1, parseInt(String(req.query['limit'] ?? '20'), 10)));
    const category = req.query['category'] as string | undefined;
    const sourceUrl = req.query['sourceUrl'] as string | undefined;
    const search = req.query['search'] as string | undefined;

    const filter: Record<string, unknown> = {};
    if (category) filter['category'] = { $regex: category, $options: 'i' };
    if (sourceUrl) filter['sourceUrl'] = sourceUrl;
    if (search) {
      filter['$text'] = { $search: search };
    }

    const [data, total] = await Promise.all([
      Job.find(filter)
        .sort({ pubDate: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .select('-description')
        .lean(),
      Job.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data,
      total,
      page,
      pages: Math.ceil(total / limit),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const job = await Job.findById(req.params['id']).lean();
    if (!job) {
      res.status(404).json({ success: false, message: 'Job not found' });
      return;
    }
    res.json({ success: true, data: job });
  } catch (err) {
    next(err);
  }
});

export { router as jobRoutes };
