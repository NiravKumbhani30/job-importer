import { Job } from '../models/Job';
import { ParsedJobItem } from '../helpers/xmlParser';

export interface ProcessResult {
  isNew: boolean;
  isUpdated: boolean;
  error?: string;
}

function validateJob(item: ParsedJobItem): string | undefined {
  if (!item.guid || item.guid.trim().length === 0) {
    return 'Missing guid/identifier';
  }
  if (!item.title || item.title.trim().length === 0) {
    return 'Missing job title';
  }
  if (!item.link || item.link.trim().length === 0) {
    return 'Missing job link/URL';
  }
  return undefined;
}

export async function processJob(
  item: ParsedJobItem,
  sourceUrl: string
): Promise<ProcessResult> {
  const validationError = validateJob(item);
  if (validationError) {
    return { isNew: false, isUpdated: false, error: validationError };
  }

  try {
    const pubDate = item.pubDate ? new Date(item.pubDate) : new Date();
    if (isNaN(pubDate.getTime())) {
      pubDate.setTime(Date.now());
    }

    const result = await Job.findOneAndUpdate(
      { guid: item.guid },
      {
        $set: {
          title: item.title,
          company: item.company,
          location: item.location,
          jobType: item.jobType,
          category: item.category,
          description: item.description,
          link: item.link,
          pubDate,
          sourceUrl,
          salary: item.salary,
          tags: item.tags,
          region: item.region,
        },
      },
      {
        upsert: true,
        new: false,
        lean: true,
        timestamps: true,
      }
    );

    const isNew = result === null;

    return { isNew, isUpdated: !isNew };
  } catch (err) {
    const error = err as Error & { code?: number };

    if (error.code === 11000) {
      return { isNew: false, isUpdated: false, error: 'Duplicate key (concurrent insert)' };
    }

    return { isNew: false, isUpdated: false, error: error.message };
  }
}

export async function processBatch(
  items: ParsedJobItem[],
  sourceUrl: string
): Promise<{
  newJobs: number;
  updatedJobs: number;
  failedJobs: number;
  failures: Array<{ jobGuid?: string; jobTitle?: string; reason: string }>;
}> {
  const results = await Promise.allSettled(
    items.map((item) => processJob(item, sourceUrl))
  );

  let newJobs = 0;
  let updatedJobs = 0;
  let failedJobs = 0;
  const failures: Array<{ jobGuid?: string; jobTitle?: string; reason: string }> = [];

  results.forEach((result, idx) => {
    const item = items[idx];

    if (result.status === 'rejected') {
      failedJobs++;
      failures.push({
        jobGuid: item?.guid,
        jobTitle: item?.title,
        reason: result.reason instanceof Error ? result.reason.message : String(result.reason),
      });
    } else {
      const { isNew, isUpdated, error } = result.value;
      if (error) {
        failedJobs++;
        failures.push({ jobGuid: item?.guid, jobTitle: item?.title, reason: error });
      } else if (isNew) {
        newJobs++;
      } else if (isUpdated) {
        updatedJobs++;
      }
    }
  });

  return { newJobs, updatedJobs, failedJobs, failures };
}
