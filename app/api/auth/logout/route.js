import { NextResponse } from 'next/server';
import { getDb } from '../../../../lib/firebaseAdmin.js';
import { AUTH_COOKIE_NAME, getSessionFromRequest } from '../../../../lib/sessionAuth.js';

export async function POST(request) {
  const session = getSessionFromRequest(request);

  if (session?.uid && session?.sessionId) {
    try {
      const db = getDb();
      const docRef = db
        .collection('device_sessions')
        .doc('ehr')
        .collection('users')
        .doc(String(session.uid));

      const snap = await docRef.get();
      if (snap.exists) {
        const data = snap.data() || {};
        if (data.session_id && data.session_id === session.sessionId) {
          await docRef.update({ session_id: null });
        }
      }
    } catch {
      // best effort logout cleanup
    }
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(AUTH_COOKIE_NAME, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
  return response;
}
