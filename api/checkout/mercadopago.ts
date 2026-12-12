import { createMercadoPagoPreference } from '../../server/mercadopago.ts';

interface ReqLike {
  method?: string;
  body?: Record<string, unknown>;
  headers: Record<string, string | string[] | undefined>;
}

interface ResLike {
  status: (code: number) => ResLike;
  json: (body: unknown) => void;
}

export default async function handler(req: ReqLike, res: ResLike) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const body = req.body || {};
  const hostHeader = req.headers['x-forwarded-host'] || req.headers.host;
  const host = Array.isArray(hostHeader) ? hostHeader[0] : hostHeader;
  const protoHeader = req.headers['x-forwarded-proto'];
  const proto = Array.isArray(protoHeader)
    ? protoHeader[0]
    : protoHeader || 'https';
  const derivedOrigin = host ? `${proto}://${host}` : '';

  const result = await createMercadoPagoPreference({
    planId: body.planId,
    billingCycle: body.billingCycle,
    userId: body.userId,
    email: body.email,
    originUrl: body.originUrl || derivedOrigin,
  });

  res.status(200).json(result);
}
