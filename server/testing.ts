import { fetchFeed } from './src/services/feedFetcher';

async function test() {
  try {
    const jobs = await fetchFeed('https://www.higheredjobs.com/rss/articleFeed.cfm');
    console.log(`Success! Fetched ${jobs.length} jobs.`);
  } catch (err) {
    console.error(`Failed:`, err);
  }
}

test();
