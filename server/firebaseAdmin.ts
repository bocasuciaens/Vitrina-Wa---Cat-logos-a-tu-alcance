import { cert, getApp, getApps, initializeApp, type App } from 'firebase-admin/app';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';

export const DEFAULT_FIREBASE_DATABASE_ID =
  'ai-studio-vitrinawacatlogo-027b0139-ba5a-40e0-b53f-36b89bc8c1c2';

let cachedDb: Firestore | null = null;

export function getFirebaseDatabaseId(): string {
  const configured = process.env.FIREBASE_DATABASE_ID?.trim();
  return configured || DEFAULT_FIREBASE_DATABASE_ID;
}

export function isFirebaseAdminConfigured(): boolean {
  return Boolean(
    process.env.FIREBASE_PROJECT_ID?.trim() &&
      process.env.FIREBASE_CLIENT_EMAIL?.trim() &&
      process.env.FIREBASE_PRIVATE_KEY?.trim()
  );
}

export function getAdminApp(): App | null {
  if (!isFirebaseAdminConfigured()) {
    return null;
  }

  if (getApps().length > 0) {
    return getApp();
  }

  try {
    const projectId = process.env.FIREBASE_PROJECT_ID!.trim();
    const clientEmail = process.env.FIREBASE_CLIENT_EMAIL!.trim();
    let rawKey = process.env.FIREBASE_PRIVATE_KEY!.trim();
    if (rawKey.startsWith('"') && rawKey.endsWith('"')) {
      rawKey = rawKey.slice(1, -1);
    }
    const privateKey = rawKey.replace(/\\n/g, '\n');

    return initializeApp({
      credential: cert({
        projectId,
        clientEmail,
        privateKey,
      }),
      projectId,
    });
  } catch (error) {
    console.error('Firebase Admin initialization error:', error);
    return null;
  }
}

export function getAdminFirestore(): Firestore | null {
  if (cachedDb) return cachedDb;
  try {
    const app = getAdminApp();
    if (!app) return null;

    const databaseId = getFirebaseDatabaseId();
    cachedDb = getFirestore(app, databaseId);
    return cachedDb;
  } catch (error) {
    console.error('Firebase Admin Firestore connection error:', error);
    return null;
  }
}
