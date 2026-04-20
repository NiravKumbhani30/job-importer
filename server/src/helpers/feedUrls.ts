/**
 * All feed URLs to import from.
 * Adding a new feed is as simple as adding an entry to this array.
 */
export interface FeedSource {
  url: string;
  name: string;           // Human-readable label
  category?: string;      // Optional category hint
}

export const FEED_SOURCES: FeedSource[] = [
  {
    url: 'https://jobicy.com/?feed=job_feed',
    name: 'Jobicy — All Jobs',
  },
  {
    url: 'https://jobicy.com/?feed=job_feed&job_categories=smm&job_types=full-time',
    name: 'Jobicy — Social Media (Full-time)',
    category: 'smm',
  },
  {
    url: 'https://jobicy.com/?feed=job_feed&job_categories=seller&job_types=full-time&search_region=france',
    name: 'Jobicy — Sales/France (Full-time)',
    category: 'seller',
  },
  {
    url: 'https://jobicy.com/?feed=job_feed&job_categories=design-multimedia',
    name: 'Jobicy — Design & Multimedia',
    category: 'design-multimedia',
  },
  {
    url: 'https://jobicy.com/?feed=job_feed&job_categories=data-science',
    name: 'Jobicy — Data Science',
    category: 'data-science',
  },
  {
    url: 'https://jobicy.com/?feed=job_feed&job_categories=copywriting',
    name: 'Jobicy — Copywriting',
    category: 'copywriting',
  },
  {
    url: 'https://jobicy.com/?feed=job_feed&job_categories=business',
    name: 'Jobicy — Business',
    category: 'business',
  },
  {
    url: 'https://jobicy.com/?feed=job_feed&job_categories=management',
    name: 'Jobicy — Management',
    category: 'management',
  },
  {
    url: 'https://www.higheredjobs.com/rss/articleFeed.cfm',
    name: 'HigherEdJobs — Articles',
  },
];
