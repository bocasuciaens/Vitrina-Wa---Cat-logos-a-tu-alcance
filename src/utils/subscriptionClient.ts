import {
  getPaymentLinkForPlan,
  normalizePlanId,
  SINGLE_PAYMENT_URL,
} from '../data/plans';
import type { BillingCycle, SubscriptionPlanId } from '../types/catalog';

const ACCOUNT_ID_STORAGE_KEY = 'vitrinawa_account_id_v1';
const SELECTED_PLAN_STORAGE_KEY = 'vitrinawa_selected_plan_v1';

export type PlanKey =
  | 'codigo-propio'
  | 'todo-incluido-mensual'
  | 'todo-incluido-anual'
  | 'llave-en-mano';

export function toPlanKey(
  planId: SubscriptionPlanId,
  billingCycle: BillingCycle
): PlanKey {
  if (planId === 'zip') return 'codigo-propio';
  if (planId === 'turnkey') return 'llave-en-mano';
  return billingCycle === 'annual'
    ? 'todo-incluido-anual'
    : 'todo-incluido-mensual';
}

export function fromPlanKey(planKey: string | null | undefined): {
  planId: SubscriptionPlanId;
  billingCycle: BillingCycle;
} {
  switch (planKey) {
    case 'codigo-propio':
      return { planId: 'zip', billingCycle: 'one_time' };
    case 'todo-incluido-anual':
      return { planId: 'hosted', billingCycle: 'annual' };
    case 'llave-en-mano':
      return { planId: 'turnkey', billingCycle: 'one_time' };
    case 'todo-incluido-mensual':
    default:
      return { planId: 'hosted', billingCycle: 'monthly' };
  }
}

export interface ServerSubscriptionStatus {
  active: boolean;
  planKey: PlanKey | null;
  expiresAt: string | null;
  subscription: {
    userId: string;
    planId: SubscriptionPlanId;
    planKey?: PlanKey;
    billingCycle: BillingCycle;
    active: boolean;
    activatedAt: string;
    expiresAt: string | null;
    lastPaymentId: string;
    provider: string;
  } | null;
}

export function getOrCreateAccountId(sessionEmail?: string): string {
  if (sessionEmail && sessionEmail.trim()) {
    return sessionEmail.trim().toLowerCase();
  }
  if (typeof window === 'undefined') return 'anon_local';
  try {
    const existing = localStorage.getItem(ACCOUNT_ID_STORAGE_KEY);
    if (existing && /^[a-z0-9._@+-]{4,128}$/.test(existing)) {
      return existing;
    }
    const generated = `usr_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
    localStorage.setItem(ACCOUNT_ID_STORAGE_KEY, generated);
    return generated;
  } catch {
    return 'anon_local';
  }
}

export function saveSelectedPlanToStorage(
  planId: SubscriptionPlanId,
  billingCycle: BillingCycle
): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(
      SELECTED_PLAN_STORAGE_KEY,
      JSON.stringify({
        planId,
        billingCycle,
        updatedAt: new Date().toISOString(),
      })
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSelectedPlanFromStorage(): {
  planId: SubscriptionPlanId;
  billingCycle: BillingCycle;
} {
  if (typeof window === 'undefined') {
    return { planId: 'hosted', billingCycle: 'monthly' };
  }
  try {
    const raw = localStorage.getItem(SELECTED_PLAN_STORAGE_KEY);
    if (!raw) return { planId: 'hosted', billingCycle: 'monthly' };
    const parsed = JSON.parse(raw) as {
      planId?: string;
      billingCycle?: string;
    };
    const normalized = normalizePlanId(parsed.planId);
    const planId: SubscriptionPlanId =
      normalized === 'trial' ? 'hosted' : normalized;
    const billingCycle: BillingCycle =
      parsed.billingCycle === 'annual' ||
      parsed.billingCycle === 'one_time' ||
      parsed.billingCycle === 'monthly'
        ? parsed.billingCycle
        : planId === 'hosted'
          ? 'monthly'
          : 'one_time';
    return { planId, billingCycle };
  } catch {
    return { planId: 'hosted', billingCycle: 'monthly' };
  }
}

export function isSafeHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export async function requestMercadoPagoCheckout(params: {
  planId: SubscriptionPlanId;
  billingCycle: BillingCycle;
  userId: string;
  email?: string;
}): Promise<{
  paymentUrl: string;
  source: 'mercadopago_api' | 'single_payment_url';
  error?: string;
}> {
  const fallbackUrl =
    getPaymentLinkForPlan(params.planId, params.billingCycle) ||
    SINGLE_PAYMENT_URL;
  const planKey = toPlanKey(params.planId, params.billingCycle);
  const userEmail = (params.email || params.userId || '').trim().toLowerCase();

  try {
    const res = await fetch('/api/crear-pago', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        userEmail,
        planKey,
        planId: params.planId,
        billingCycle: params.billingCycle,
      }),
    });

    if (res.ok) {
      const data = (await res.json()) as {
        configured?: boolean;
        init_point?: string;
        initPoint?: string;
        error?: string;
      };
      const redirectUrl = data.init_point || data.initPoint;
      if (data.configured && redirectUrl && isSafeHttpUrl(redirectUrl)) {
        return {
          paymentUrl: redirectUrl,
          source: 'mercadopago_api',
        };
      }
      if (data.configured && data.error) {
        return {
          paymentUrl: isSafeHttpUrl(fallbackUrl)
            ? fallbackUrl
            : SINGLE_PAYMENT_URL,
          source: 'single_payment_url',
          error: data.error,
        };
      }
    }
  } catch {
    // Fallback cleanly to configured SINGLE_PAYMENT_URL
  }

  return {
    paymentUrl: isSafeHttpUrl(fallbackUrl) ? fallbackUrl : SINGLE_PAYMENT_URL,
    source: 'single_payment_url',
  };
}

export async function fetchSubscriptionStatus(
  userEmailOrId: string
): Promise<ServerSubscriptionStatus> {
  if (!userEmailOrId) {
    return { active: false, planKey: null, expiresAt: null, subscription: null };
  }
  try {
    const res = await fetch(
      `/api/estado-suscripcion?userEmail=${encodeURIComponent(userEmailOrId)}`,
      {
        method: 'GET',
        headers: {
          'x-user-email': userEmailOrId,
        },
      }
    );
    if (!res.ok) {
      return { active: false, planKey: null, expiresAt: null, subscription: null };
    }
    const data = (await res.json()) as Partial<ServerSubscriptionStatus>;
    const active = Boolean(data.active);
    return {
      active,
      planKey: active && data.planKey ? data.planKey : null,
      expiresAt: active && data.expiresAt ? data.expiresAt : null,
      subscription: data.subscription || null,
    };
  } catch {
    return { active: false, planKey: null, expiresAt: null, subscription: null };
  }
}
