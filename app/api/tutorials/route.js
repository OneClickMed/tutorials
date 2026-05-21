import { NextResponse } from 'next/server';
import { getDb } from '../../../lib/firebaseAdmin.js';
import { getSessionFromRequest } from '../../../lib/sessionAuth.js';
import { indexTutorial, searchTutorials } from '../../../lib/oneclickmed/algolia.js';
import {
  PRODUCT_OPTIONS,
  STATUS_OPTIONS,
  TUTORIAL_ROLES,
  validateTutorialPayload,
} from '../../../lib/oneclickmed/config.js';

function normalize(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function requireSession(request) {
  const session = getSessionFromRequest(request);
  if (!session) {
    return { ok: false, response: NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 }) };
  }
  return { ok: true, session };
}

function mapDoc(doc) {
  const data = doc.data() || {};
  return {
    id: doc.id,
    ...data,
  };
}

export async function POST(request) {
  const auth = requireSession(request);
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => ({}));
  const validated = validateTutorialPayload(body);

  if (validated.errors.length) {
    return NextResponse.json({ ok: false, error: validated.errors.join('; ') }, { status: 400 });
  }

  const db = getDb();
  const now = Date.now();
  const tutorialRef = db.collection('tutorials').doc();

  const tutorial = {
    ...validated.data,
    createdAtMs: now,
    updatedAtMs: now,
    createdByUid: auth.session.uid || null,
    createdByName: auth.session.staffName || auth.session.uid || 'Unknown',
  };

  await tutorialRef.set(tutorial);

  const tutorialWithId = { id: tutorialRef.id, ...tutorial };
  let algolia = { ok: false, skipped: true, reason: 'Not attempted' };
  try {
    algolia = await indexTutorial(tutorialWithId);
  } catch (error) {
    algolia = { ok: false, skipped: false, reason: error.message || 'Algolia indexing failed' };
  }

  return NextResponse.json({
    ok: true,
    tutorial: tutorialWithId,
    algolia,
  });
}

export async function GET(request) {
  const session = getSessionFromRequest(request);

  const { searchParams } = new URL(request.url);
  const query = normalize(searchParams.get('query'));
  const role = normalize(searchParams.get('role') || searchParams.get('category')).toLowerCase();
  const tag = normalize(searchParams.get('tag')).toLowerCase();
  const product = normalize(searchParams.get('product'));
  const subTopic = normalize(searchParams.get('subTopic'));
  const status = normalize(searchParams.get('status')).toLowerCase();
  const includeDrafts = searchParams.get('includeDrafts') === '1' || searchParams.get('includeDrafts') === 'true';
  const limit = Math.min(50, Math.max(1, Number(searchParams.get('limit') || 20)));
  const effectiveStatus = includeDrafts && session ? '' : (status || 'published');

  if (role && !TUTORIAL_ROLES.includes(role)) {
    return NextResponse.json({ ok: false, error: `Invalid role. Allowed: ${TUTORIAL_ROLES.join(', ')}` }, { status: 400 });
  }
  if (product && !PRODUCT_OPTIONS.includes(product)) {
    return NextResponse.json({ ok: false, error: `Invalid product. Allowed: ${PRODUCT_OPTIONS.join(', ')}` }, { status: 400 });
  }
  if (effectiveStatus && !STATUS_OPTIONS.includes(effectiveStatus)) {
    return NextResponse.json({ ok: false, error: `Invalid status. Allowed: ${STATUS_OPTIONS.join(', ')}` }, { status: 400 });
  }

  if (query) {
    try {
      const result = await searchTutorials({ query, role, tag, product, subTopic, status: effectiveStatus, page: 0, hitsPerPage: limit });
      const tutorials = (result.hits || []).map((hit) => ({
        id: hit.id || hit.objectID,
        title: hit.title,
        slug: hit.slug,
        videoLink: hit.videoLink,
        videoDescription: hit.videoDescription,
        videoBy: hit.videoBy,
        body: hit.body,
        product: hit.product,
        role: hit.role || hit.category,
        status: hit.status || 'draft',
        subTopic: hit.subTopic || '',
        tags: hit.tags || [],
        createdAtMs: hit.createdAtMs,
        createdByName: hit.createdByName || null,
      }));

      return NextResponse.json({
        ok: true,
        source: result.disabled ? 'firestore_fallback' : 'algolia',
        tutorials,
        total: result.nbHits ?? tutorials.length,
      });
    } catch (error) {
      return NextResponse.json({ ok: false, error: error.message || 'Search failed' }, { status: 500 });
    }
  }

  const db = getDb();
  let ref = db.collection('tutorials').orderBy('createdAtMs', 'desc').limit(limit);
  // Keep query backward-compatible with older docs that still use `category`
  if (product) ref = ref.where('product', '==', product);

  const snap = await ref.get();
  let tutorials = snap.docs.map(mapDoc);
  if (role) tutorials = tutorials.filter((item) => (item.role || item.category) === role);
  if (effectiveStatus) tutorials = tutorials.filter((item) => (item.status || 'draft') === effectiveStatus);
  if (tag) tutorials = tutorials.filter((item) => Array.isArray(item.tags) && item.tags.includes(tag));
  if (subTopic) tutorials = tutorials.filter((item) => String(item.subTopic || '').toLowerCase().includes(subTopic.toLowerCase()));

  return NextResponse.json({ ok: true, source: 'firestore', tutorials, total: tutorials.length });
}
