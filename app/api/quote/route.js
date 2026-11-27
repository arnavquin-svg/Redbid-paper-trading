import { getQuotes } from '@/lib/market';
import { cleanSymbol } from '@/lib/universe';
import { withAuth, json, fail } from '@/lib/api';

export const dynamic = 'force-dynamic';

export const GET = withAuth(async (req) => {
  const symbols = (new URL(req.url).searchParams.get('symbols') || '')
    .split(',')
    .map(cleanSymbol)
    .filter(Boolean)
    .slice(0, 60);
  if (!symbols.length) return fail('No symbols');
  return json({ quotes: await getQuotes(symbols) });
});
