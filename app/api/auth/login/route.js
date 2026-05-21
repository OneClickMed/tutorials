import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { getDb } from '../../../../lib/firebaseAdmin.js';
import {
  AUTH_COOKIE_NAME,
  authCookieOptions,
  createSessionToken,
  getAuthConfig,
} from '../../../../lib/sessionAuth.js';

const UI_ROLE_TO_SYSTEM_ROLE = {
  'Front desk': ['frontdesk', 'front_desk'],
  Billing: ['billing', 'accountant'],
  Nurse: ['nurse'],
  Doctor: ['doctor'],
  'Lab scientist': ['lab_scientist', 'labscientist', 'lab'],
  Pharmacist: ['pharmacist'],
};

function normalize(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function getRequiredHospitalId() {
  return normalize(process.env.QA_HOSPITAL_ID);
}

function getConfiguredHospitalName() {
  return normalize(process.env.QA_HOSPITAL_NAME);
}

function getFirebaseAuthTenantId() {
  return normalize(process.env.FIREBASE_AUTH_TENANT_ID);
}

async function firebaseSignInWithEmailPassword({ apiKey, email, password, tenantId }) {
  const response = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        email,
        password,
        returnSecureToken: true,
        ...(tenantId ? { tenantId } : {}),
      }),
    }
  );

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = new Error(data?.error?.message || 'Invalid email or password.');
    err.code = data?.error?.message || 'FIREBASE_AUTH_ERROR';
    err.details = data?.error || null;
    throw err;
  }

  return {
    uid: data.localId,
    email: data.email,
  };
}

async function findStaffByUid(db, uid) {
  const snap = await db.collection('staff').doc(String(uid)).get();
  if (!snap.exists) return null;
  return snap;
}

function isStaffActive(staff) {
  if (typeof staff.active === 'boolean') return staff.active;
  if (typeof staff.isActive === 'boolean') return staff.isActive;
  if (typeof staff.is_active === 'boolean') return staff.is_active;
  return false;
}

function getStaffHospitalId(staff) {
  return normalize(staff?.hospital_id || staff?.hospitalId || '');
}

function getStaffSystemRole(staff) {
  return normalize(staff?.role || staff?.systemRole || staff?.user_role || staff?.staff_role || '').toLowerCase();
}

function canonicalizeRole(role) {
  return normalize(role).toLowerCase().replace(/[\s-]+/g, '_');
}

function getStaffName(staff) {
  const full = normalize(staff?.name || '');
  if (full) return full;
  return [normalize(staff?.first_name), normalize(staff?.last_name)].filter(Boolean).join(' ').trim();
}

async function loadRoleStaffForHospital(db, hospitalId) {
  const [a, b] = await Promise.all([
    db.collection('staff').where('hospital_id', '==', hospitalId).get(),
    db.collection('staff').where('hospitalId', '==', hospitalId).get(),
  ]);
  const merged = new Map();
  for (const d of a.docs) merged.set(d.id, { id: d.id, ...(d.data() || {}) });
  for (const d of b.docs) merged.set(d.id, { id: d.id, ...(d.data() || {}) });
  const rows = [...merged.values()];

  const out = {};
  for (const [uiRole, roleVariants] of Object.entries(UI_ROLE_TO_SYSTEM_ROLE)) {
    const variants = roleVariants.map(canonicalizeRole);
    const match = rows.find((s) => variants.includes(canonicalizeRole(getStaffSystemRole(s))) && isStaffActive(s));
    if (!match) continue;
    out[uiRole] = {
      staffId: match.id,
      name: getStaffName(match) || match.email || match.id,
      systemRole: canonicalizeRole(getStaffSystemRole(match)),
    };
  }

  return out;
}

async function resolveHospitalName(db, hospitalId) {
  const fromEnv = getConfiguredHospitalName();
  if (fromEnv) return fromEnv;

  try {
    const snap = await db.collection('hospitals').doc(hospitalId).get();
    if (!snap.exists) return hospitalId;
    const data = snap.data() || {};
    return normalize(data.name || data.hospitalName || data.title || '') || hospitalId;
  } catch {
    return hospitalId;
  }
}

async function mapSessionContext({ uid, staffId, staff, db }) {
  const role = getStaffSystemRole(staff) || null;
  const permissions = Array.isArray(staff.permissions) ? staff.permissions : [];
  const hospitalId = getStaffHospitalId(staff) || null;
  const staffName = getStaffName(staff) || null;
  const hospitalName = hospitalId ? await resolveHospitalName(db, hospitalId) : null;
  const staffByRole = hospitalId ? await loadRoleStaffForHospital(db, hospitalId) : {};

  return {
    uid,
    role,
    permissions,
    hospitalId,
    hospitalName,
    staffId,
    staffName,
    staffByRole,
    hospitalInitials: null,
    hospitalContactInfo: { phone: null, email: null },
    sessionId: crypto.randomUUID(),
    iat: Date.now(),
  };
}

export async function POST(request) {
  const cfg = getAuthConfig();
  if (!cfg.enabled) {
    return NextResponse.json({ ok: false, error: 'Authentication is not configured. Set FIREBASE_WEB_API_KEY or FIREBASE_API_KEY.' }, { status: 500 });
  }

  const requiredHospitalId = getRequiredHospitalId();
  if (!requiredHospitalId) {
    return NextResponse.json({ ok: false, error: 'Missing QA_HOSPITAL_ID environment variable.' }, { status: 500 });
  }
  const tenantId = getFirebaseAuthTenantId();

  const body = await request.json().catch(() => ({}));
  const email = typeof body?.email === 'string' ? body.email.trim() : '';
  const password = typeof body?.password === 'string' ? body.password : '';

  if (!email || !password) {
    return NextResponse.json({ ok: false, error: 'Email and password are required.' }, { status: 400 });
  }

  try {
    const auth = await firebaseSignInWithEmailPassword({ apiKey: cfg.apiKey, email, password, tenantId });
    const db = getDb();
    console.error('[auth/login] firebase sign-in success', {
      uid: auth.uid,
      email: auth.email || email,
      tenantId: tenantId || null,
    });

    const staffDoc = await findStaffByUid(db, auth.uid);
    if (!staffDoc) {
      return NextResponse.json({ ok: false, error: 'Staff profile not found for authenticated user.' }, { status: 403 });
    }
    const staff = staffDoc.data() || {};
    const staffHospitalId = getStaffHospitalId(staff);
    const activeFlag = isStaffActive(staff);

    console.error('[auth/login] staff lookup result', {
      lookupMode: 'uid-only',
      staffDocId: staffDoc.id,
      requiredHospitalId,
      staffHospitalId,
      isActive: activeFlag,
      rawRole: staff?.role || staff?.systemRole || staff?.user_role || staff?.staff_role || null,
      hasHospitalIdField: Object.prototype.hasOwnProperty.call(staff, 'hospitalId'),
      hasHospitalUnderscoreField: Object.prototype.hasOwnProperty.call(staff, 'hospital_id'),
      hasIsActiveField: Object.prototype.hasOwnProperty.call(staff, 'isActive'),
      hasIsActiveUnderscoreField: Object.prototype.hasOwnProperty.call(staff, 'is_active'),
    });

    if (!activeFlag) {
      return NextResponse.json({ ok: false, error: 'Staff account is inactive.' }, { status: 403 });
    }

    if (staffHospitalId !== requiredHospitalId) {
      return NextResponse.json({ ok: false, error: 'Staff does not belong to configured hospital.' }, { status: 403 });
    }

    const session = await mapSessionContext({
      uid: auth.uid,
      staffId: staffDoc.id,
      staff,
      db,
    });

    console.error('[auth/login] session context prepared', {
      uid: session.uid,
      staffId: session.staffId,
      hospitalId: session.hospitalId,
      staffByRoleKeys: Object.keys(session.staffByRole || {}),
      roleCount: Object.keys(session.staffByRole || {}).length,
    });

    const token = createSessionToken(session);
    const response = NextResponse.json({ ok: true, session });
    response.cookies.set(AUTH_COOKIE_NAME, token, authCookieOptions());
    return response;
  } catch (error) {
    // Server-side diagnostic logs (frontend still gets generic message)
    console.error('[auth/login] failed', {
      message: error?.message || null,
      code: error?.code || null,
      details: error?.details || null,
      hasTenant: Boolean(getFirebaseAuthTenantId()),
      requiredHospitalId: getRequiredHospitalId() || null,
    });

    const status = error?.code === 'INVALID_LOGIN_CREDENTIALS' ? 401 : 400;
    return NextResponse.json(
      {
        ok: false,
        error: error.message || 'Login failed.',
        code: error.code || 'AUTH_LOGIN_ERROR',
        details: error.details || null,
      },
      { status }
    );
  }
}
