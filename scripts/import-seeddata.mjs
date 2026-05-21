import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getDb } from '../lib/firebaseAdmin.js';
import { indexTutorial } from '../lib/oneclickmed/algolia.js';
import { validateTutorialPayload } from '../lib/oneclickmed/config.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const seedPath = path.resolve(__dirname, '../../seeddata.js');

function parseSeed(text) {
  const trimmed = text.trim();
  if (!trimmed.startsWith('[')) throw new Error('seeddata.js must contain a JSON array');
  return JSON.parse(trimmed);
}

async function run() {
  const raw = await fs.readFile(seedPath, 'utf8');
  const entries = parseSeed(raw);
  if (!Array.isArray(entries) || entries.length === 0) {
    console.log('No seed entries found.');
    return;
  }

  const db = getDb();
  let created = 0;
  let indexed = 0;
  let failed = 0;

  for (const [i, item] of entries.entries()) {
    const validated = validateTutorialPayload(item);
    if (validated.errors.length) {
      failed += 1;
      console.error(`Row ${i + 1} invalid: ${validated.errors.join('; ')}`);
      continue;
    }

    const now = Date.now();
    const tutorialRef = db.collection('tutorials').doc();
    const tutorial = {
      ...validated.data,
      createdAtMs: now,
      updatedAtMs: now,
      createdByUid: 'seed-script',
      createdByName: 'Seed Script',
    };

    await tutorialRef.set(tutorial);
    created += 1;

    try {
      const res = await indexTutorial({ id: tutorialRef.id, ...tutorial });
      if (res?.ok) indexed += 1;
      else console.warn(`Algolia skipped for row ${i + 1}: ${res?.reason || 'not indexed'}`);
    } catch (err) {
      console.error(`Algolia index failed for row ${i + 1}: ${err.message || err}`);
    }
  }

  console.log(`Done. Created: ${created}, Indexed: ${indexed}, Failed validation: ${failed}`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
