import { getChart } from '@/lib/market';
import { cleanSymbol } from '@/lib/universe';
import { withAuth, json, fail } from '@/lib/api';

export const dynamic = 'force-dynamic';

export const GET = withAuth(async (req) => {
  const params = new URL(req.url).searchParams;
  const symbol = cleanSymbol(params.get('symbol'));
  if (!symbol) return fail('Invalid symbol');
  try {
    return json(await getChart(symbol, params.get('range') || '1D'));
  } catch {
    return fail(`No market data found for ${symbol}`, 404);
  }
});
