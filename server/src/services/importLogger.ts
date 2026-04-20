import { Types } from 'mongoose';
import { ImportLog, IImportLog, ImportStatus } from '../models/ImportLog';

type LeanImportLog = Omit<IImportLog, '__v'> & { _id: Types.ObjectId };

export async function createImportLog(fileName: string): Promise<IImportLog> {
  const log = new ImportLog({
    fileName,
    timestamp: new Date(),
    status: 'pending',
    totalFetched: 0,
    totalImported: 0,
    newJobs: 0,
    updatedJobs: 0,
    failedJobs: 0,
    failureReasons: [],
    duration: 0,
  });
  return log.save();
}

export async function markImportRunning(logId: string): Promise<void> {
  await ImportLog.findByIdAndUpdate(logId, {
    $set: { status: 'running', timestamp: new Date() },
  });
}

export async function finalizeImportLog(
  logId: string,
  status: ImportStatus,
  stats: {
    totalFetched: number;
    totalImported: number;
    newJobs: number;
    updatedJobs: number;
    failedJobs: number;
    failureReasons: Array<{ jobGuid?: string; jobTitle?: string; reason: string }>;
    duration: number;
  }
): Promise<IImportLog | null> {
  return ImportLog.findByIdAndUpdate(
    logId,
    {
      $set: {
        status,
        ...stats,
      },
    },
    { new: true }
  );
}

export async function getImportLogs(options: {
  page: number;
  limit: number;
  status?: string;
  from?: Date;
  to?: Date;
}): Promise<{ data: LeanImportLog[]; total: number; page: number; pages: number }> {
  const { page, limit, status, from, to } = options;

  const filter: Record<string, unknown> = {};
  if (status) filter['status'] = status;
  if (from || to) {
    filter['timestamp'] = {
      ...(from ? { $gte: from } : {}),
      ...(to ? { $lte: to } : {}),
    };
  }

  const [data, total] = await Promise.all([
    ImportLog.find(filter)
      .sort({ timestamp: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean<LeanImportLog[]>(),
    ImportLog.countDocuments(filter),
  ]);

  return {
    data,
    total,
    page,
    pages: Math.ceil(total / limit),
  };
}
