import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { BillingCycle, SubscriptionPlanId } from '../src/types/catalog.ts';
import { getAdminFirestore } from './firebaseAdmin.ts';

export type PlanKey =
  | 'codigo-propio'
  | 'todo-incluido-mensual'
  | 'todo-incluido-anual'
  | 'llave-en-mano';

export interface SubscriptionRecord {
  userId: string;
  userEmail: string;
  planId: SubscriptionPlanId;
  planKey: PlanKey;
  billingCycle: BillingCycle;
  status: 'active' | 'inactive';
  active: boolean;
  activatedAt: string;
  expiresAt: string;
  lastPaymentId: string;
  updatedAt: string;
  provider: 'mercadopago' | 'simulation';
}

interface ProcessedEventRecord {
  eventKey: string;
  paymentId: string;
  userId: string;
  processedAt: string;
}

interface SubscriptionStoreState {
  subscriptions: Record<string, SubscriptionRecord>;
  processedEvents: Record<string, ProcessedEventRecord>;
}

const DATA_DIR = process.env.VERCEL
  ? '/tmp/vitrinawa-data'
  : path.resolve(process.cwd(), '.data');
const STORE_FILE = path.join(DATA_DIR, 'subscriptions.json');

let memoryStore: SubscriptionStoreState | null = null;

function createEmptyStore(): SubscriptionStoreState {
  return {
    subscriptions: Object.create(null) as Record<string, SubscriptionRecord>,
    processedEvents: Object.create(null) as Record<string, ProcessedEventRecord>,
  };
}

export function sanitizeUserId(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const cleaned = raw.trim().toLowerCase();
  if (
    !cleaned ||
    cleaned.length > 254 ||
    cleaned === '__proto__' ||
    cleaned === 'constructor' ||
    cleaned === 'prototype' ||
    !/^[a-z0-9._@+-]+$/.test(cleaned)
  ) {
    return '';
  }
  return cleaned;
}

export function sanitizeEmail(raw: unknown): string {
  const cleaned = sanitizeUserId(raw);
  if (!cleaned || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
    return '';
  }
  return cleaned;
}

export function normalizePlanKey(raw: unknown): PlanKey | null {
  if (typeof raw !== 'string') return null;
  const val = raw.trim().toLowerCase();
  if (
    val === 'codigo-propio' ||
    val === 'todo-incluido-mensual' ||
    val === 'todo-incluido-anual' ||
    val === 'llave-en-mano'
  ) {
    return val;
  }
  return null;
}

export function planToPlanKey(
  planId: SubscriptionPlanId,
  billingCycle: BillingCycle
): PlanKey {
  if (planId === 'zip') return 'codigo-propio';
  if (planId === 'turnkey') return 'llave-en-mano';
  return billingCycle === 'annual'
    ? 'todo-incluido-anual'
    : 'todo-incluido-mensual';
}

export function planKeyToPlanDetails(planKey: PlanKey): {
  planKey: PlanKey;
  planId: Exclude<SubscriptionPlanId, 'trial'>;
  billingCycle: BillingCycle;
  title: string;
  unitPrice: number;
} {
  switch (planKey) {
    case 'codigo-propio':
      return {
        planKey: 'codigo-propio',
        planId: 'zip',
        billingCycle: 'one_time',
        title: 'MiVitrinaWa - Código Propio (Pago único)',
        unitPrice: 390,
      };
    case 'todo-incluido-anual':
      return {
        planKey: 'todo-incluido-anual',
        planId: 'hosted',
        billingCycle: 'annual',
        title: 'MiVitrinaWa - Todo Incluido (Plan Anual)',
        unitPrice: 1490,
      };
    case 'llave-en-mano':
      return {
        planKey: 'llave-en-mano',
        planId: 'turnkey',
        billingCycle: 'one_time',
        title: 'MiVitrinaWa - Llave en Mano',
        unitPrice: 790,
      };
    case 'todo-incluido-mensual':
    default:
      return {
        planKey: 'todo-incluido-mensual',
        planId: 'hosted',
        billingCycle: 'monthly',
        title: 'MiVitrinaWa - Todo Incluido (Plan Mensual)',
        unitPrice: 149,
      };
  }
}

export function getSubscriptionDocId(userKey: string): string {
  return crypto.createHash('sha256').update(userKey).digest('hex').slice(0, 40);
}

function loadStore(): SubscriptionStoreState {
  if (memoryStore) return memoryStore;
  const fresh = createEmptyStore();
  try {
    if (fs.existsSync(STORE_FILE)) {
      const raw = fs.readFileSync(STORE_FILE, 'utf8');
      const parsed = JSON.parse(raw) as Partial<SubscriptionStoreState>;
      if (parsed.subscriptions && typeof parsed.subscriptions === 'object') {
        for (const [k, v] of Object.entries(parsed.subscriptions)) {
          const safeKey = sanitizeUserId(k);
          if (safeKey && v && typeof v === 'object') {
            fresh.subscriptions[safeKey] = v;
          }
        }
      }
      if (parsed.processedEvents && typeof parsed.processedEvents === 'object') {
        for (const [k, v] of Object.entries(parsed.processedEvents)) {
          if (
            k &&
            k !== '__proto__' &&
            k !== 'constructor' &&
            k !== 'prototype' &&
            v &&
            typeof v === 'object'
          ) {
            fresh.processedEvents[k] = v;
          }
        }
      }
    }
  } catch {
    // Fallback to empty store if read fails
  }
  memoryStore = fresh;
  return fresh;
}

function saveStore(store: SubscriptionStoreState): void {
  memoryStore = store;
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const tmpFile = `${STORE_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(store, null, 2), 'utf8');
    fs.renameSync(tmpFile, STORE_FILE);
  } catch {
    // Keep memory state even if filesystem is read-only
  }
}

export function computeExpirationIsoByPlanKey(
  planKey: PlanKey,
  fromDate = new Date()
): string {
  const expires = new Date(fromDate.getTime());
  if (planKey === 'todo-incluido-mensual') {
    expires.setUTCDate(expires.getUTCDate() + 30);
  } else if (planKey === 'todo-incluido-anual') {
    expires.setUTCDate(expires.getUTCDate() + 365);
  } else {
    // One-time plans (codigo-propio, llave-en-mano): valid long-term
    expires.setUTCFullYear(expires.getUTCFullYear() + 10);
  }
  return expires.toISOString();
}

function parseFirestoreTimestampOrString(raw: unknown): string | null {
  if (!raw) return null;
  if (typeof raw === 'string') return raw;
  if (raw instanceof Date) return raw.toISOString();
  if (
    typeof raw === 'object' &&
    'toDate' in raw &&
    typeof (raw as { toDate?: unknown }).toDate === 'function'
  ) {
    return (raw as { toDate: () => Date }).toDate().toISOString();
  }
  return null;
}

export function isFutureTimestamp(expiresAtIso: string | null | undefined): boolean {
  if (!expiresAtIso) return false;
  const expiresAtMs = new Date(expiresAtIso).getTime();
  return Number.isFinite(expiresAtMs) && expiresAtMs > Date.now();
}

export async function getUserSubscription(rawUserKey: unknown): Promise<{
  active: boolean;
  planKey: PlanKey | null;
  expiresAt: string | null;
  subscription: SubscriptionRecord | null;
}> {
  const userKey = sanitizeUserId(rawUserKey);
  if (!userKey) {
    return { active: false, planKey: null, expiresAt: null, subscription: null };
  }

  const db = getAdminFirestore();
  if (db) {
    try {
      const docId = getSubscriptionDocId(userKey);
      const docSnap = await db.collection('subscriptions').doc(docId).get();

      let data: Record<string, unknown> | undefined = docSnap.exists
        ? (docSnap.data() as Record<string, unknown>)
        : undefined;

      if (!data) {
        const querySnap = await db
          .collection('subscriptions')
          .where('userEmail', '==', userKey)
          .limit(1)
          .get();
        if (!querySnap.empty) {
          data = querySnap.docs[0].data() as Record<string, unknown>;
        }
      }

      if (data) {
        const status = String(data.status || '').toLowerCase();
        const expiresAtIso = parseFirestoreTimestampOrString(data.expiresAt);
        const planKey = normalizePlanKey(data.planKey) || 'todo-incluido-mensual';
        const active = status === 'active' && isFutureTimestamp(expiresAtIso);
        const details = planKeyToPlanDetails(planKey);
        const updatedIso =
          parseFirestoreTimestampOrString(data.updatedAt) ||
          new Date().toISOString();

        const record: SubscriptionRecord = {
          userId: userKey,
          userEmail: String(data.userEmail || userKey),
          planId: details.planId,
          planKey,
          billingCycle: details.billingCycle,
          status: status === 'active' ? 'active' : 'inactive',
          active,
          activatedAt: updatedIso,
          expiresAt: expiresAtIso || '',
          lastPaymentId: String(data.lastPaymentId || ''),
          updatedAt: updatedIso,
          provider: 'mercadopago',
        };

        return {
          active,
          planKey: active ? planKey : null,
          expiresAt: active ? expiresAtIso : null,
          subscription: active ? record : null,
        };
      }
    } catch {
      // Fall back to local store if Firestore read errors in preview
    }
  }

  const store = loadStore();
  const record = store.subscriptions[userKey] || null;
  const active =
    Boolean(record) &&
    record.status === 'active' &&
    isFutureTimestamp(record.expiresAt);

  return {
    active,
    planKey: active && record ? record.planKey : null,
    expiresAt: active && record ? record.expiresAt : null,
    subscription: active ? record : null,
  };
}

export async function hasProcessedPaymentEvent(
  eventKey: string,
  paymentId: string
): Promise<boolean> {
  if (!eventKey) return false;

  const db = getAdminFirestore();
  if (db) {
    try {
      const safeDocKey = paymentId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
      if (safeDocKey) {
        const existingSub = await db
          .collection('subscriptions')
          .where('lastPaymentId', '==', paymentId)
          .limit(1)
          .get();
        if (!existingSub.empty) {
          return true;
        }
      }
    } catch {
      // Fall through to local deduplication check
    }
  }

  const store = loadStore();
  return Boolean(store.processedEvents[eventKey]);
}

export function recordProcessedPaymentEvent(
  eventKey: string,
  paymentId: string,
  rawUserId: unknown
): void {
  const userId = sanitizeUserId(rawUserId) || 'unknown';
  if (!eventKey) return;
  const store = loadStore();
  store.processedEvents[eventKey] = {
    eventKey,
    paymentId,
    userId,
    processedAt: new Date().toISOString(),
  };
  saveStore(store);
}

export async function activateUserSubscription(params: {
  userEmail: string;
  planKey: PlanKey;
  paymentId: string;
  provider?: 'mercadopago' | 'simulation';
}): Promise<SubscriptionRecord | null> {
  const userKey = sanitizeUserId(params.userEmail);
  if (!userKey) return null;

  const details = planKeyToPlanDetails(params.planKey);
  const now = new Date();
  const nowIso = now.toISOString();
  const expiresAtIso = computeExpirationIsoByPlanKey(params.planKey, now);

  const record: SubscriptionRecord = {
    userId: userKey,
    userEmail: userKey,
    planId: details.planId,
    planKey: details.planKey,
    billingCycle: details.billingCycle,
    status: 'active',
    active: true,
    activatedAt: nowIso,
    expiresAt: expiresAtIso,
    lastPaymentId: params.paymentId,
    updatedAt: nowIso,
    provider: params.provider || 'mercadopago',
  };

  const db = getAdminFirestore();
  if (db) {
    const docId = getSubscriptionDocId(userKey);
    const docRef = db.collection('subscriptions').doc(docId);

    await db.runTransaction(async (tx) => {
      const current = await tx.get(docRef);
      const currentData = current.data();
      if (currentData && currentData.lastPaymentId === params.paymentId) {
        return;
      }
      tx.set(
        docRef,
        {
          userEmail: userKey,
          planKey: details.planKey,
          status: 'active',
          expiresAt: expiresAtIso,
          lastPaymentId: params.paymentId,
          updatedAt: nowIso,
        },
        { merge: true }
      );
    });
  }

  const store = loadStore();
  store.subscriptions[userKey] = record;
  saveStore(store);

  return record;
}
