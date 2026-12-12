import { processMercadoPagoWebhook } from '../../server/mercadopago.ts';

interface ReqLike {
  method?: string;
  body?: Record<string, unknown>;
  query?: Record<string, unknown>;
  headers: Record<string, string | string[] | undefined>;
}

interface ResLike {
  status: (code: number) => ResLike;
  json: (body: unknown) => void;
}

export default async function handler(req: ReqLike, res: ResLike) {
  if (req.method !== 'POST') {
    res.status(200).json({ ok: true, ignored: 'non_post' });
    return;
  }

  const outcome = await processMercadoPagoWebhook({
    body: req.body || {},
    query: req.query || {},
    headers: req.headers || {},
  });

  res.status(200).json(outcome);
}
