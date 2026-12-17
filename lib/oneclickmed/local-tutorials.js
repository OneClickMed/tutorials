import { randomUUID } from 'node:crypto';
import { link, mkdir, readFile, readdir, rename, rm, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';

const directory = path.join(process.cwd(), 'content', 'tutorials');
const localPrefix = 'local-';
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const pendingChanges = new Map();

function tutorialPath(id) {
  if (typeof id !== 'string' || !id.startsWith(localPrefix)) return null;
  const slug = id.slice(localPrefix.length);
  return slugPattern.test(slug) ? path.join(directory, slug + '.json') : null;
}

async function writeTutorial(filename, data, replace) {
  const temporary = filename + '.' + randomUUID() + '.tmp';
  try {
    await writeFile(temporary, JSON.stringify(data, null, 2) + '\n', { flag: 'wx' });
    if (replace) await rename(temporary, filename);
    else await link(temporary, filename);
  } finally {
    await rm(temporary, { force: true });
  }
}

export async function createLocalTutorial(data, slug = `${data.slug || 'tutorial'}-${randomUUID()}`) {
  const id = localPrefix + slug;
  const filename = tutorialPath(id);
  if (!filename) throw new Error('Invalid local tutorial filename');

  await mkdir(directory, { recursive: true });
  try {
    await writeTutorial(filename, data, false);
    return { ...data, id };
  } catch (error) {
    if (error.code === 'EEXIST') return null;
    throw error;
  }
}

export async function readLocalTutorial(id) {
  const filename = tutorialPath(id);
  if (!filename) return null;
  try {
    const data = JSON.parse(await readFile(filename, 'utf8'));
    return { ...data, id };
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}

export async function listLocalTutorials() {
  let files;
  try {
    files = await readdir(directory, { withFileTypes: true });
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }

  const tutorials = await Promise.all(files
    .filter((file) => file.isFile() && file.name.endsWith('.json'))
    .map((file) => readLocalTutorial(localPrefix + file.name.slice(0, -5))));
  return tutorials.filter(Boolean);
}

function changeLocalTutorial(id, change) {
  const previous = pendingChanges.get(id) || Promise.resolve();
  const next = previous.catch(() => {}).then(async () => {
    const tutorial = await readLocalTutorial(id);
    return tutorial ? change(tutorial, tutorialPath(id)) : null;
  });
  pendingChanges.set(id, next);
  return next.finally(() => {
    if (pendingChanges.get(id) === next) pendingChanges.delete(id);
  });
}

export function updateLocalTutorial(id, prepareUpdate) {
  return changeLocalTutorial(id, async (tutorial, filename) => {
    const result = prepareUpdate(tutorial);
    if (result.errors.length) return result;

    await writeTutorial(filename, result.data, true);
    return { errors: [], data: { ...result.data, id } };
  });
}

export function deleteLocalTutorial(id) {
  return changeLocalTutorial(id, async (_, filename) => {
    await unlink(filename);
    return true;
  });
}
