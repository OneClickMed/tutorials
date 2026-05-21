import { NextResponse } from 'next/server';
import { getDb } from '../../../../lib/firebaseAdmin.js';
import { getSessionFromRequest } from '../../../../lib/sessionAuth.js';
import { deleteTutorialFromIndex, indexTutorial } from '../../../../lib/oneclickmed/algolia.js';
import { validateTutorialPayload } from '../../../../lib/oneclickmed/config.js';

export async function GET(request, { params }) {
  const session = getSessionFromRequest(request);

  const id = params?.id;
  if (!id) {
    return NextResponse.json({ ok: false, error: 'Tutorial id is required' }, { status: 400 });
  }

  const db = getDb();
  const doc = await db.collection('tutorials').doc(String(id)).get();
  if (!doc.exists) {
    return NextResponse.json({ ok: false, error: 'Tutorial not found' }, { status: 404 });
  }
  const tutorial = { id: doc.id, ...(doc.data() || {}) };
  const isPublished = (tutorial.status || 'draft') === 'published';
  if (!session && !isPublished) {
    return NextResponse.json({ ok: false, error: 'Tutorial not found' }, { status: 404 });
  }

  return NextResponse.json({ ok: true, tutorial });
}

export async function PATCH(request, { params }) {
  const session = getSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  const id = params?.id;
  if (!id) {
    return NextResponse.json({ ok: false, error: 'Tutorial id is required' }, { status: 400 });
  }

  const body = await request.json().catch(() => ({}));
  const validated = validateTutorialPayload(body);
  if (validated.errors.length) {
    return NextResponse.json({ ok: false, error: validated.errors.join('; ') }, { status: 400 });
  }

  const db = getDb();
  const docRef = db.collection('tutorials').doc(String(id));
  const existing = await docRef.get();
  if (!existing.exists) {
    return NextResponse.json({ ok: false, error: 'Tutorial not found' }, { status: 404 });
  }

  const prev = existing.data() || {};
  const update = {
    ...validated.data,
    createdAtMs: prev.createdAtMs || Date.now(),
    createdByUid: prev.createdByUid || null,
    createdByName: prev.createdByName || null,
    updatedAtMs: Date.now(),
    updatedByUid: session.uid || null,
    updatedByName: session.staffName || session.uid || 'Unknown',
  };

  await docRef.set(update, { merge: false });

  const tutorial = { id: docRef.id, ...update };
  let algolia = { ok: false, skipped: true, reason: 'Not attempted' };
  try {
    algolia = await indexTutorial(tutorial);
  } catch (error) {
    algolia = { ok: false, skipped: false, reason: error.message || 'Algolia indexing failed' };
  }

  return NextResponse.json({ ok: true, tutorial, algolia });
}

export async function DELETE(request, { params }) {
  const session = getSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  const id = params?.id;
  if (!id) {
    return NextResponse.json({ ok: false, error: 'Tutorial id is required' }, { status: 400 });
  }

  const db = getDb();
  const docRef = db.collection('tutorials').doc(String(id));
  const existing = await docRef.get();
  if (!existing.exists) {
    return NextResponse.json({ ok: false, error: 'Tutorial not found' }, { status: 404 });
  }

  await docRef.delete();
  let algolia = { ok: false, skipped: true, reason: 'Not attempted' };
  try {
    algolia = await deleteTutorialFromIndex(String(id));
  } catch (error) {
    algolia = { ok: false, skipped: false, reason: error.message || 'Algolia delete failed' };
  }

  return NextResponse.json({ ok: true, algolia });
}
