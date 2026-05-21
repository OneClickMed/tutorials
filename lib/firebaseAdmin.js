import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

export function getDb() {
  if (!getApps().length) {
    const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;

    if (!raw) {
      throw new Error(
        'Missing Firebase Admin credentials. Set FIREBASE_SERVICE_ACCOUNT_JSON. Firebase web config (apiKey/authDomain/etc) cannot be used for firebase-admin.'
      );
    }
    let serviceAccount;
    try {
      serviceAccount = JSON.parse(raw);
    } catch {
      throw new Error(
        'Invalid FIREBASE_SERVICE_ACCOUNT_JSON. It must be a single-line JSON string (minified), not multi-line .env JSON.'
      );
    }

    if (!serviceAccount?.client_email || !serviceAccount?.private_key) {
      throw new Error(
        'Invalid Admin credentials. Expected service account fields like client_email and private_key. Firebase web config is not supported here.'
      );
    }

    initializeApp({
      credential: cert(serviceAccount),
    });
  }

  return getFirestore();
}
