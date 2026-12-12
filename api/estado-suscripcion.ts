import { getUserSubscription } from '../server/subscriptionStore.ts';

interface ReqLike {
  method?: string;
  query?: Record<string, unknown>;
  headers: Record<string, string | string[] | undefined>;
}

interface ResLike {
  status: (code: number) => ResLike;
  json: (body: unknown) => void;
}

export default async function handler(req: ReqLike, res: ResLike) {
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const headerEmail = req.headers['x-user-email'] || req.headers['x-user-id'];
  const rawUserEmail =
    req.query?.userEmail ||
    req.query?.userId ||
    (Array.isArray(headerEmail) ? headerEmail[0] : headerEmail);

  const status = await getUserSubscription(rawUserEmail);
  res.status(200).json({
    active: status.active,
    planKey: status.planKey,
    expiresAt: status.expiresAt,
    subscription: status.subscription,
  });
}
