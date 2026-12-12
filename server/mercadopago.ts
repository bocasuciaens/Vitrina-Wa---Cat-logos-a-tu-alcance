import crypto from 'node:crypto';
import type { BillingCycle, SubscriptionPlanId } from '../src/types/catalog.ts';
import {
  activateUserSubscription,
  hasProcessedPaymentEvent,
  normalizePlanKey,
  type PlanKey,
  planKeyToPlanDetails,
  planToPlanKey,
  recordProcessedPaymentEvent,
  sanitizeUserId,
} from './subscriptionStore.ts';

function getMercadoPagoAccessToken(): string {
  return (
    process.env.MERCADOPAGO_ACCESS_TOKEN?.trim() ||
    process.env.MP_ACCESS_TOKEN?.trim() ||
    ''
  );
}

function resolvePlanKeyFromInput(params: {
  planKey?: unknown;
  planId?: unknown;
  billingCycle?: unknown;
}): PlanKey | null {
  const direct = normalizePlanKey(params.planKey);
  if (direct) return direct;

  if (params.planId === 'zip') return 'codigo-propio';
  if (params.planId === 'turnkey') return 'llave-en-mano';
  if (params.planId === 'hosted') {
    return params.billingCycle === 'annual'
      ? 'todo-incluido-anual'
      : 'todo-incluido-mensual';
  }
  return null;
}

function inferPlanKeyFromAmount(amount: unknown): PlanKey {
  const num = typeof amount === 'number' ? amount : Number(amount);
  if (num === 390) return 'codigo-propio';
  if (num === 790) return 'llave-en-mano';
  if (num === 1490) return 'todo-incluido-anual';
  return 'todo-incluido-mensual';
}

function parseExternalReference(rawRef: unknown): {
  userEmail: string;
  planKey: PlanKey | null;
} {
  if (typeof rawRef !== 'string') {
    return { userEmail: '', planKey: null };
  }
  const trimmed = rawRef.trim();
  if (!trimmed) {
    return { userEmail: '', planKey: null };
  }

  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed) as {
        userEmail?: unknown;
        email?: unknown;
        userId?: unknown;
        planKey?: unknown;
      };
      return {
        userEmail: sanitizeUserId(parsed.userEmail || parsed.email || parsed.userId),
        planKey: normalizePlanKey(parsed.planKey),
      };
    } catch {
      return { userEmail: '', planKey: null };
    }
  }

  if (trimmed.includes('|')) {
    const [left, right] = trimmed.split('|');
    return {
      userEmail: sanitizeUserId(left),
      planKey: normalizePlanKey(right),
    };
  }

  return {
    userEmail: sanitizeUserId(trimmed),
    planKey: null,
  };
}

export async function createMercadoPagoPreference(params: {
  planKey?: unknown;
  planId?: unknown;
  billingCycle?: unknown;
  userEmail?: unknown;
  userId?: unknown;
  email?: unknown;
  originUrl?: unknown;
}): Promise<{
  configured: boolean;
  preferenceId?: string;
  init_point?: string;
  initPoint?: string;
  error?: string;
}> {
  const planKey = resolvePlanKeyFromInput({
    planKey: params.planKey,
    planId: params.planId,
    billingCycle: params.billingCycle,
  });
  if (!planKey) {
    return { configured: false, error: 'Plan seleccionado inválido.' };
  }

  const pricing = planKeyToPlanDetails(planKey);
  const rawAccount =
    params.userEmail || params.email || params.userId;
  const userEmail = sanitizeUserId(rawAccount);
  if (!userEmail) {
    return {
      configured: false,
      error: 'Correo o identificador de cuenta inválido.',
    };
  }

  const mpToken = getMercadoPagoAccessToken();
  if (!mpToken) {
    return { configured: false };
  }

  const externalReference = JSON.stringify({
    userEmail,
    planKey: pricing.planKey,
  });

  const payerEmail = userEmail.includes('@') ? userEmail : undefined;
  const publicReturnBase = 'https://mivitrinawa.com';
  const notificationUrl =
    process.env.MP_NOTIFICATION_URL?.trim() ||
    'https://mivitrinawa.com/api/webhooks/mercadopago';

  const body: Record<string, unknown> = {
    items: [
      {
        id: pricing.planKey,
        title: pricing.title,
        quantity: 1,
        currency_id: 'MXN',
        unit_price: pricing.unitPrice,
      },
    ],
    external_reference: externalReference,
    metadata: {
      userEmail,
      planKey: pricing.planKey,
      planId: pricing.planId,
      billingCycle: pricing.billingCycle,
    },
    ...(payerEmail ? { payer: { email: payerEmail } } : {}),
    back_urls: {
      success: `${publicReturnBase}/?payment=success&plan=${encodeURIComponent(pricing.planKey)}`,
      pending: `${publicReturnBase}/?payment=pending&plan=${encodeURIComponent(pricing.planKey)}`,
      failure: `${publicReturnBase}/?payment=failure&plan=${encodeURIComponent(pricing.planKey)}`,
    },
    auto_return: 'approved',
    notification_url: notificationUrl,
  };

  try {
    const response = await fetch(
      'https://api.mercadopago.com/checkout/preferences',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${mpToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      }
    );

    if (!response.ok) {
      return {
        configured: true,
        error: `Mercado Pago respondió con estado ${response.status}.`,
      };
    }

    const data = (await response.json()) as {
      id?: string;
      init_point?: string;
      sandbox_init_point?: string;
    };

    const initPoint = data.init_point || data.sandbox_init_point;
    if (!initPoint) {
      return {
        configured: true,
        error: 'No se recibió URL de pago de Mercado Pago.',
      };
    }

    return {
      configured: true,
      preferenceId: data.id,
      init_point: initPoint,
      initPoint,
    };
  } catch {
    return {
      configured: true,
      error: 'Error al conectar con la API de Mercado Pago.',
    };
  }
}

function verifyMercadoPagoSignature(params: {
  xSignature: string | undefined;
  xRequestId: string | undefined;
  resourceId: string;
}): boolean {
  const secret = process.env.MP_WEBHOOK_SECRET?.trim();
  if (!secret) return true;
  if (!params.xSignature || !params.xRequestId) return false;

  const parts = params.xSignature.split(',');
  let ts = '';
  let v1 = '';
  for (const part of parts) {
    const [key, val] = part.split('=').map((s) => s.trim());
    if (key === 'ts') ts = val || '';
    if (key === 'v1') v1 = val || '';
  }
  if (!ts || !v1) return false;

  const manifest = `id:${params.resourceId};request-id:${params.xRequestId};ts:${ts};`;
  const expected = crypto
    .createHmac('sha256', secret)
    .update(manifest)
    .digest('hex');

  const expectedBuf = Buffer.from(expected, 'utf8');
  const receivedBuf = Buffer.from(v1, 'utf8');
  if (expectedBuf.length !== receivedBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
}

export async function processMercadoPagoWebhook(input: {
  body: Record<string, unknown> | undefined;
  query: Record<string, unknown> | undefined;
  headers: Record<string, string | string[] | undefined>;
}): Promise<{
  ok: true;
  activated?: boolean;
  deduplicated?: boolean;
  skipped?: string;
}> {
  try {
    const body = input.body || {};
    const query = input.query || {};
    const bodyData =
      body.data && typeof body.data === 'object'
        ? (body.data as Record<string, unknown>)
        : {};

    const rawType = String(
      body.type || body.topic || query.type || query.topic || ''
    ).toLowerCase();
    const rawId = String(
      bodyData.id || body.id || query['data.id'] || query.id || ''
    ).trim();

    if (!rawId || !/^[A-Za-z0-9_-]{1,64}$/.test(rawId)) {
      return { ok: true, skipped: 'missing_or_invalid_resource_id' };
    }

    const headerSig = Array.isArray(input.headers['x-signature'])
      ? input.headers['x-signature'][0]
      : input.headers['x-signature'];
    const headerReqId = Array.isArray(input.headers['x-request-id'])
      ? input.headers['x-request-id'][0]
      : input.headers['x-request-id'];

    if (
      !verifyMercadoPagoSignature({
        xSignature: headerSig,
        xRequestId: headerReqId,
        resourceId: rawId,
      })
    ) {
      return { ok: true, skipped: 'invalid_webhook_signature' };
    }

    const mpToken = getMercadoPagoAccessToken();
    if (!mpToken) {
      return { ok: true, skipped: 'mercadopago_access_token_not_configured' };
    }

    const isSubscription =
      rawType.includes('preapproval') || rawType.includes('subscription');
    const isPayment = !isSubscription && (rawType === 'payment' || !rawType);
    if (!isSubscription && !isPayment) {
      return { ok: true, skipped: `ignored_event_${rawType}` };
    }

    const eventKey = `${isSubscription ? 'preapproval' : 'payment'}:${rawId}`;
    if (await hasProcessedPaymentEvent(eventKey, rawId)) {
      return { ok: true, deduplicated: true };
    }

    const apiUrl = isSubscription
      ? `https://api.mercadopago.com/preapproval/${encodeURIComponent(rawId)}`
      : `https://api.mercadopago.com/v1/payments/${encodeURIComponent(rawId)}`;

    const mpResponse = await fetch(apiUrl, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${mpToken}`,
      },
    });

    if (!mpResponse.ok) {
      return { ok: true, skipped: `mp_fetch_${mpResponse.status}` };
    }

    const resource = (await mpResponse.json()) as {
      id?: string | number;
      status?: string;
      external_reference?: string;
      transaction_amount?: number;
      metadata?: Record<string, unknown>;
      payer?: { email?: string };
    };

    const status = String(resource.status || '').toLowerCase();
    const isApproved = isSubscription
      ? status === 'authorized'
      : status === 'approved';

    if (!isApproved) {
      return { ok: true, skipped: `status_${status || 'unknown'}` };
    }

    const parsedRef = parseExternalReference(resource.external_reference);
    const meta = resource.metadata || {};

    const resolvedUserEmail = sanitizeUserId(
      parsedRef.userEmail ||
        meta.userEmail ||
        meta.userId ||
        meta.user_id ||
        resource.payer?.email
    );

    if (!resolvedUserEmail) {
      return { ok: true, skipped: 'missing_user_reference' };
    }

    const metaPlanKey = normalizePlanKey(meta.planKey || meta.plan_key);
    const metaLegacyPlan = resolvePlanKeyFromInput({
      planId: (meta.planId || meta.plan_id) as SubscriptionPlanId | undefined,
      billingCycle: (meta.billingCycle || meta.billing_cycle) as
        | BillingCycle
        | undefined,
    });
    const finalPlanKey: PlanKey =
      parsedRef.planKey ||
      metaPlanKey ||
      metaLegacyPlan ||
      inferPlanKeyFromAmount(resource.transaction_amount);

    const paymentId = String(resource.id || rawId);

    await activateUserSubscription({
      userEmail: resolvedUserEmail,
      planKey: finalPlanKey,
      paymentId,
      provider: 'mercadopago',
    });

    recordProcessedPaymentEvent(eventKey, paymentId, resolvedUserEmail);

    return { ok: true, activated: true };
  } catch {
    return { ok: true, skipped: 'internal_error_handled' };
  }
}

export { planToPlanKey };
