import { getUserSubscription } from '../../server/subscriptionStore.ts';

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

  const headerUserId = req.headers['x-user-email'] || req.headers['x-user-id'];
  const rawUserId =
    req.query?.userEmail ||
    req.query?.userId ||
    (Array.isArray(headerUserId) ? headerUserId[0] : headerUserId);

  const status = await getUserSubscription(rawUserId);
  res.status(200).json(status);
}
