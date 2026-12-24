// Prints everyone who ticked the news box (NEWS_FROM in session.js), with when they did, as CSV.
//   vercel env run -e production -- node scripts/news-list.mjs > news.csv     (keep the file out of git)
import { createRequire } from 'node:module';
if (!process.env.KV_REST_API_URL) { console.error('No database settings. Run it through `vercel env run -e production -- …`.'); process.exit(1); }
const [flat] = await createRequire(import.meta.url)('../api/_store.js').run([['HGETALL', 'northpole:news']]);
console.log('email,signed up'); for (let i = 0; i < flat.length; i += 2) console.log(`${flat[i]},${flat[i + 1]}`);
