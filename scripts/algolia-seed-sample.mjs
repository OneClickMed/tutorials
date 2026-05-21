import { algoliasearch } from 'algoliasearch';

const appId = process.env.ALGOLIA_APP_ID?.trim();
const adminKey = process.env.ALGOLIA_ADMIN_API_KEY?.trim();
const indexName = process.env.ALGOLIA_TUTORIALS_INDEX?.trim() || 'oneclickmed_tutorials';

if (!appId || !adminKey) {
  console.error('Missing ALGOLIA_APP_ID or ALGOLIA_ADMIN_API_KEY in environment.');
  process.exit(1);
}

const client = algoliasearch(appId, adminKey);

const normalizeMovieToTutorial = (movie = {}, idx = 0) => ({
  objectID: String(movie.objectID || movie.id || `sample-${idx}`),
  id: String(movie.objectID || movie.id || `sample-${idx}`),
  title: movie.title || movie.name || `Sample tutorial ${idx + 1}`,
  slug: String((movie.title || movie.name || `sample-tutorial-${idx + 1}`)).toLowerCase().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, ''),
  videoLink: 'https://youtu.be/dQw4w9WgXcQ',
  videoDescription: movie.overview || 'Sample indexed tutorial record from Algolia dataset.',
  videoBy: 'System',
  body: movie.overview || 'Sample body',
  product: 'Beta Health',
  role: 'front_desk',
  category: 'front_desk',
  status: 'published',
  tags: ['digital_health'],
  createdAtMs: Date.now(),
});

async function processRecords() {
  const datasetRequest = await fetch('https://dashboard.algolia.com/api/1/sample_datasets?type=movie');
  if (!datasetRequest.ok) {
    throw new Error(`Sample dataset fetch failed (${datasetRequest.status})`);
  }

  const movies = await datasetRequest.json();
  const objects = (Array.isArray(movies) ? movies : []).slice(0, 100).map(normalizeMovieToTutorial);

  const result = await client.saveObjects({ indexName, objects });
  return result;
}

processRecords()
  .then(() => console.log(`Successfully indexed sample objects into ${indexName}`))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
