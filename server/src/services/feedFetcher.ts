import axios from 'axios';
import { parseXmlFeed, ParsedJobItem } from '../helpers/xmlParser';

const HTTP_TIMEOUT_MS = 30_000;
const MAX_RETRIES = 3;

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function fetchFeed(feedUrl: string, retryCount = 0): Promise<ParsedJobItem[]> {
  try {
    const response = await axios.get<string>(feedUrl, {
      timeout: HTTP_TIMEOUT_MS,
      headers: {
        'User-Agent': 'JobImporter/1.0',
        Accept: 'application/rss+xml, application/xml, text/xml, */*',
      },
      responseType: 'text',
    });

    if (response.status !== 200) {
      throw new Error(`Feed responded with HTTP ${response.status}`);
    }

    const contentType = String(response.headers['content-type'] ?? '');
    const isXml =
      contentType.includes('xml') ||
      contentType.includes('rss') ||
      contentType.includes('text/plain');

    if (!isXml && !response.data.trimStart().startsWith('<')) {
      throw new Error(`Unexpected content-type: ${contentType}`);
    }

    const items = parseXmlFeed(response.data, feedUrl);

    if (items.length === 0) {
      console.warn(`feed returned 0 items: ${feedUrl}`);
    }

    return items;
  } catch (error) {
    if (retryCount < MAX_RETRIES) {
      const waitTime = Math.pow(2, retryCount) * 2000 + Math.random() * 1000;
      console.warn(`fetch retry ${retryCount + 1}/${MAX_RETRIES} ${feedUrl} in ${Math.round(waitTime)}ms`);
      await delay(waitTime);
      return fetchFeed(feedUrl, retryCount + 1);
    }
    throw error;
  }
}

