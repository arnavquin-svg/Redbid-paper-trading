import { search } from '@/lib/market';
import { withAuth, json } from '@/lib/api';

export const dynamic = 'force-dynamic';

export const GET = withAuth(async (req) => {
  const q = (new URL(req.url).searchParams.get('q') || '').trim().slice(0, 40);
  if (q.length < 1) return json({ results: [] });
  try {
    return json({ results: await search(q) });
  } catch {
    return json({ results: [] });
  }
});
