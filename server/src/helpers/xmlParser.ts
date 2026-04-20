import { XMLParser } from 'fast-xml-parser';

export interface ParsedJobItem {
  guid: string;
  title: string;
  link: string;
  description: string;
  pubDate: string;
  company: string;
  location: string;
  jobType: string;
  category: string;
  salary: string;
  tags: string[];
  region: string;
}

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  textNodeName: '#text',
  parseAttributeValue: true,
  processEntities: false,
  isArray: (tagName) =>
    ['item', 'category', 'tag'].includes(tagName),
});

function str(val: unknown): string {
  if (val === undefined || val === null) return '';
  if (typeof val === 'string') return val.trim();
  if (typeof val === 'number') return String(val);
  if (typeof val === 'object') {
    const obj = val as Record<string, unknown>;
    if ('#text' in obj) return str(obj['#text']);
  }
  return '';
}

function extractStringArray(val: unknown): string[] {
  if (!val) return [];
  const arr = Array.isArray(val) ? val : [val];
  return arr.map(str).filter(Boolean);
}

export function parseXmlFeed(xmlString: string, sourceUrl: string): ParsedJobItem[] {
  let parsed: Record<string, unknown>;

  try {
    parsed = parser.parse(xmlString) as Record<string, unknown>;
  } catch (err) {
    throw new Error(`XML parse error: ${(err as Error).message}`);
  }

  const rss = parsed['rss'] as Record<string, unknown> | undefined;
  if (!rss) throw new Error('Invalid RSS feed: missing <rss> root element');

  const channel = rss['channel'] as Record<string, unknown> | undefined;
  if (!channel) throw new Error('Invalid RSS feed: missing <channel> element');

  const items = channel['item'];
  if (!items) return [];

  const itemArray = Array.isArray(items) ? items : [items];

  return itemArray.map((item: unknown): ParsedJobItem => {
    const i = item as Record<string, unknown>;

    const rawGuid = str(i['guid'] || i['link']);
    const guid = rawGuid || `${sourceUrl}::${str(i['title'])}`;

    const jobType =
      str(i['job_types']) ||
      str(i['job-type']) ||
      str(i['employment_type']) ||
      '';

    const location =
      str(i['job_listing_region']) ||
      str(i['location']) ||
      str(i['region']) ||
      '';

    const company =
      str(i['job_listing_company']) ||
      str(i['company']) ||
      str(i['author']) ||
      str(channel['managingEditor']) ||
      '';

    const salary =
      str(i['job_listing_salary']) ||
      str(i['salary']) ||
      '';

    const region =
      str(i['job_listing_region']) ||
      str(i['region']) ||
      '';

    const categories = extractStringArray(i['category']);
    const tags = extractStringArray(i['tag'] || i['tags']);

    const primaryCategory =
      str(i['job_categories']) ||
      (categories.length > 0 ? categories[0] : '') ||
      '';

    return {
      guid,
      title: str(i['title']),
      link: str(i['link']),
      description: str(i['description']),
      pubDate: str(i['pubDate']),
      company,
      location,
      jobType,
      category: primaryCategory,
      salary,
      tags: [...categories, ...tags].filter(Boolean),
      region,
    };
  });
}
