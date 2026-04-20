import { describe, it, expect } from 'vitest';
import { parseXmlFeed } from './xmlParser';

const minimalRss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>Test</title>
    <item>
      <title>Engineer</title>
      <link>https://example.com/jobs/1</link>
      <guid>https://example.com/jobs/1</guid>
      <description>Desc</description>
      <pubDate>Mon, 01 Jan 2024 00:00:00 GMT</pubDate>
    </item>
  </channel>
</rss>`;

describe('parseXmlFeed', () => {
  it('returns one normalized item for a minimal RSS document', () => {
    const items = parseXmlFeed(minimalRss, 'https://example.com/feed.xml');
    expect(items).toHaveLength(1);
    expect(items[0].title).toBe('Engineer');
    expect(items[0].guid).toContain('example.com');
    expect(items[0].link).toBe('https://example.com/jobs/1');
  });

  it('returns empty array when channel has no items', () => {
    const empty = `<?xml version="1.0"?><rss version="2.0"><channel><title>X</title></channel></rss>`;
    expect(parseXmlFeed(empty, 'https://example.com/empty.xml')).toEqual([]);
  });
});
