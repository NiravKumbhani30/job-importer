import { describe, it, expect } from 'vitest';
import { FEED_SOURCES } from './feedUrls';

describe('FEED_SOURCES', () => {
  it('includes all 9 task-spec feeds (Jobicy + HigherEdJobs)', () => {
    expect(FEED_SOURCES).toHaveLength(9);
    const urls = FEED_SOURCES.map((f) => f.url);
    expect(urls).toContain('https://jobicy.com/?feed=job_feed');
    expect(urls).toContain('https://www.higheredjobs.com/rss/articleFeed.cfm');
    expect(urls.some((u) => u.includes('job_categories=management'))).toBe(true);
  });

  it('uses HTTPS feed URLs', () => {
    for (const s of FEED_SOURCES) {
      expect(s.url.startsWith('https://')).toBe(true);
    }
  });
});
