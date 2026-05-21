function env(name) {
  return typeof process.env[name] === 'string' ? process.env[name].trim() : '';
}

export function getAlgoliaConfig() {
  const appId = env('ALGOLIA_APP_ID');
  const adminKey = env('ALGOLIA_ADMIN_API_KEY');
  const searchKey = env('ALGOLIA_SEARCH_API_KEY');
  const indexName = env('ALGOLIA_TUTORIALS_INDEX') || 'oneclickmed_tutorials';

  return {
    appId,
    adminKey,
    searchKey,
    indexName,
    searchEnabled: Boolean(appId && searchKey),
    indexingEnabled: Boolean(appId && adminKey),
  };
}

export async function indexTutorial(tutorial) {
  const cfg = getAlgoliaConfig();
  if (!cfg.indexingEnabled) return { ok: false, skipped: true, reason: 'Algolia indexing not configured.' };

  const url = `https://${cfg.appId}-dsn.algolia.net/1/indexes/${cfg.indexName}/${encodeURIComponent(tutorial.id)}`;
  const response = await fetch(url, {
    method: 'PUT',
    headers: {
      'content-type': 'application/json',
      'x-algolia-api-key': cfg.adminKey,
      'x-algolia-application-id': cfg.appId,
    },
    body: JSON.stringify({
      objectID: tutorial.id,
      id: tutorial.id,
      title: tutorial.title,
      slug: tutorial.slug,
      videoLink: tutorial.videoLink,
      videoDescription: tutorial.videoDescription,
      videoBy: tutorial.videoBy,
      body: tutorial.body,
      subTopic: tutorial.subTopic || '',
      product: tutorial.product,
      role: tutorial.role || tutorial.category,
      category: tutorial.role || tutorial.category,
      status: tutorial.status || 'draft',
      tags: tutorial.tags || [],
      createdAtMs: tutorial.createdAtMs,
      createdByName: tutorial.createdByName || null,
    }),
  });

  if (!response.ok) {
    const payload = await response.text().catch(() => '');
    throw new Error(`Algolia index failed (${response.status}): ${payload || 'unknown error'}`);
  }

  return { ok: true };
}

export async function deleteTutorialFromIndex(id) {
  const cfg = getAlgoliaConfig();
  if (!cfg.indexingEnabled) return { ok: false, skipped: true, reason: 'Algolia indexing not configured.' };

  const url = `https://${cfg.appId}-dsn.algolia.net/1/indexes/${cfg.indexName}/${encodeURIComponent(id)}`;
  const response = await fetch(url, {
    method: 'DELETE',
    headers: {
      'x-algolia-api-key': cfg.adminKey,
      'x-algolia-application-id': cfg.appId,
    },
  });

  if (!response.ok) {
    const payload = await response.text().catch(() => '');
    throw new Error(`Algolia delete failed (${response.status}): ${payload || 'unknown error'}`);
  }

  return { ok: true };
}

export async function searchTutorials({ query, role, tag, product, subTopic, status, page = 0, hitsPerPage = 20 }) {
  const cfg = getAlgoliaConfig();
  if (!cfg.searchEnabled) {
    return { hits: [], nbHits: 0, page: 0, hitsPerPage, processingTimeMS: 0, disabled: true };
  }

  const filters = [];
  if (role) filters.push(`(role:${JSON.stringify(role)} OR category:${JSON.stringify(role)})`);
  if (tag) filters.push(`tags:${JSON.stringify(tag)}`);
  if (product) filters.push(`product:${JSON.stringify(product)}`);
  if (subTopic) filters.push(`subTopic:${JSON.stringify(subTopic)}`);
  if (status) filters.push(`status:${JSON.stringify(status)}`);

  const body = {
    query: query || '',
    page,
    hitsPerPage,
    ...(filters.length ? { filters: filters.join(' AND ') } : {}),
  };

  const response = await fetch(`https://${cfg.appId}-dsn.algolia.net/1/indexes/${cfg.indexName}/query`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-algolia-api-key': cfg.searchKey,
      'x-algolia-application-id': cfg.appId,
    },
    body: JSON.stringify(body),
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload?.message || 'Algolia search failed');
  }

  return payload;
}
