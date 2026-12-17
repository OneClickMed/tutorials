import { NextResponse } from 'next/server';
import { getSessionFromRequest } from '../../../../lib/sessionAuth.js';
import { validateTutorialPayload } from '../../../../lib/oneclickmed/config.js';
import {
  deleteLocalTutorial,
  readLocalTutorial,
  updateLocalTutorial,
} from '../../../../lib/oneclickmed/local-tutorials.js';
import { getTutorialSteps } from '../../../../lib/oneclickmed/tutorial-details.js';

function notFound() {
  return NextResponse.json({ ok: false, error: 'Tutorial not found' }, { status: 404 });
}

function invalidTutorial(errors) {
  return NextResponse.json({ ok: false, error: errors.join('; ') }, { status: 400 });
}

function prepareUpdate(prev, body) {
  const payload = { ...prev, ...body };
  if (!Object.hasOwn(body, 'steps') && prev.steps?.length) {
    payload.steps = getTutorialSteps(prev);
  }
  if (!Object.hasOwn(body, 'roles') && (body.role || body.category)) {
    const submittedRole = body.role || body.category;
    if (submittedRole !== (prev.role || prev.category)) {
      delete payload.roles;
      payload.role = submittedRole;
    }
  }
  const validated = validateTutorialPayload(payload);
  if (validated.errors.length) {
    return validated;
  }

  const data = {
    ...validated.data,
    createdAtMs: prev.createdAtMs || Date.now(),
    updatedAtMs: Date.now(),
  };
  return { errors: [], data };
}

export async function GET(request, { params }) {
  const session = getSessionFromRequest(request);

  const id = params?.id;
  if (!id) {
    return NextResponse.json({ ok: false, error: 'Tutorial id is required' }, { status: 400 });
  }

  const tutorial = await readLocalTutorial(id);
  if (!tutorial || (!session && tutorial.status !== 'published')) return notFound();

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
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return invalidTutorial(['Expected a tutorial object']);
  }
  const result = await updateLocalTutorial(id, (previous) => prepareUpdate(previous, body));
  if (!result) return notFound();
  if (result.errors.length) return invalidTutorial(result.errors);
  return NextResponse.json({ ok: true, tutorial: result.data });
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

  return await deleteLocalTutorial(id) ? NextResponse.json({ ok: true }) : notFound();
}
