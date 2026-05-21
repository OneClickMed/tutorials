import { NextResponse } from 'next/server';
import { getAuthConfig, getSessionFromRequest } from '../../../../lib/sessionAuth.js';

export async function GET(request) {
  const cfg = getAuthConfig();
  if (!cfg.enabled) {
    return NextResponse.json({ ok: false, authenticated: false, error: 'Authentication is not configured.' }, { status: 500 });
  }

  const session = getSessionFromRequest(request);
  return NextResponse.json({ ok: true, authenticated: Boolean(session), session: session || null });
}
