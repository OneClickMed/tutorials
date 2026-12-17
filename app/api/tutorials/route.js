import { NextResponse } from 'next/server';
import { getSessionFromRequest } from '../../../lib/sessionAuth.js';
import {
  PRODUCT_OPTIONS,
  STATUS_OPTIONS,
  TUTORIAL_ROLES,
  validateTutorialPayload,
} from '../../../lib/oneclickmed/config.js';
import { createLocalTutorial, listLocalTutorials } from '../../../lib/oneclickmed/local-tutorials.js';
import { getTutorialRoles } from '../../../lib/oneclickmed/tutorial-details.js';

function normalize(value) {
  return typeof value === 'string' ? value.trim() : '';
}

export async function POST(request) {
  if (!getSessionFromRequest(request)) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return NextResponse.json({ ok: false, error: 'Expected a tutorial object' }, { status: 400 });
  }
  const validated = validateTutorialPayload(body);
  if (validated.errors.length) {
    return NextResponse.json({ ok: false, error: validated.errors.join('; ') }, { status: 400 });
  }

  const now = Date.now();
  const tutorial = await createLocalTutorial({ ...validated.data, createdAtMs: now, updatedAtMs: now });
  if (!tutorial) {
    return NextResponse.json({ ok: false, error: 'Tutorial already exists' }, { status: 409 });
  }
  return NextResponse.json({ ok: true, tutorial });
}

function matchesTutorial(tutorial, { role, status, tag, subTopic, area, product, query }) {
  if (role && !getTutorialRoles(tutorial).includes(role)) return false;
  if (status && (tutorial.status || 'draft') !== status) return false;
  if (tag && !tutorial.tags?.includes(tag)) return false;
  if (subTopic && !normalize(tutorial.subTopic).toLowerCase().includes(subTopic.toLowerCase())) return false;
  if (area && tutorial.subTopic !== area) return false;
  if (product && tutorial.product !== product) return false;
  if (!query) return true;

  const keyword = query.toLowerCase();
  return [
    tutorial.title, tutorial.videoDescription, tutorial.subTopic, tutorial.body, tutorial.beforeYouStart,
    ...getTutorialRoles(tutorial), ...(tutorial.tags || []),
    ...(tutorial.steps || []).flatMap((step) => [
      step.title, step.instructions, ...Object.values(step.roleInstructions || {}),
    ]),
  ].some((value) => normalize(value).toLowerCase().includes(keyword));
}

export async function GET(request) {
  const session = getSessionFromRequest(request);

  const { searchParams } = new URL(request.url);
  const query = normalize(searchParams.get('query'));
  const role = normalize(searchParams.get('role') || searchParams.get('category')).toLowerCase();
  const tag = normalize(searchParams.get('tag')).toLowerCase();
  const product = normalize(searchParams.get('product'));
  const subTopic = normalize(searchParams.get('subTopic'));
  const area = normalize(searchParams.get('area'));
  const status = normalize(searchParams.get('status')).toLowerCase();
  const includeDrafts = searchParams.get('includeDrafts') === '1' || searchParams.get('includeDrafts') === 'true';
  const limit = Math.min(50, Math.max(1, Number.parseInt(searchParams.get('limit'), 10) || 20));
  const effectiveStatus = session ? (includeDrafts ? '' : status || 'published') : 'published';

  if (role && !TUTORIAL_ROLES.includes(role)) {
    return NextResponse.json({ ok: false, error: `Invalid role. Allowed: ${TUTORIAL_ROLES.join(', ')}` }, { status: 400 });
  }
  if (product && !PRODUCT_OPTIONS.includes(product)) {
    return NextResponse.json({ ok: false, error: `Invalid product. Allowed: ${PRODUCT_OPTIONS.join(', ')}` }, { status: 400 });
  }
  if (status && !STATUS_OPTIONS.includes(status)) {
    return NextResponse.json({ ok: false, error: `Invalid status. Allowed: ${STATUS_OPTIONS.join(', ')}` }, { status: 400 });
  }

  const filters = { role, tag, product, subTopic, area, query, status: effectiveStatus };
  const tutorials = (await listLocalTutorials()).filter((item) => matchesTutorial(item, filters));
  tutorials.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
  return NextResponse.json({
    ok: true,
    source: 'local',
    tutorials: tutorials.slice(0, limit),
    total: tutorials.length,
  });
}
