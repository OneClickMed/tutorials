import { readFile } from 'node:fs/promises';
import { validateTutorialPayload } from '../lib/oneclickmed/config.js';
import { createLocalTutorial } from '../lib/oneclickmed/local-tutorials.js';

async function run() {
  const seedPath = new URL('../../seeddata.js', import.meta.url);
  const entries = JSON.parse(await readFile(seedPath, 'utf8'));
  if (!Array.isArray(entries)) throw new Error('Expected a JSON array in seeddata.js');

  let created = 0;
  let skipped = 0;
  let failed = 0;

  for (const [index, item] of entries.entries()) {
    const { data, errors } = validateTutorialPayload(item || {});
    if (errors.length || !data.slug) {
      failed += 1;
      console.error(`Row ${index + 1} invalid: ${errors.join('; ') || 'missing filename slug'}`);
      continue;
    }

    const now = Date.now();
    const tutorial = await createLocalTutorial({ ...data, createdAtMs: now, updatedAtMs: now }, data.slug);
    if (tutorial) created += 1;
    else skipped += 1;
  }

  console.log(`Created ${created} local tutorials, skipped ${skipped} existing files, and found ${failed} invalid entries.`);
  if (failed) process.exitCode = 1;
}

run().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
