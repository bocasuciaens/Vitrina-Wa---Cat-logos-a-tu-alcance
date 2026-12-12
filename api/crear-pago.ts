import { createMercadoPagoPreference } from '../server/mercadopago.ts';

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
  const result = await createMercadoPagoPreference({
    userEmail: body.userEmail,
    email: body.email,
    userId: body.userId,
    planKey: body.planKey,
    planId: body.planId,
    billingCycle: body.billingCycle,
  });

  if (result.error && !result.configured) {
    res.status(400).json(result);
    return;
  }

  res.status(200).json(result);
}
