import { updateAccount } from '@/lib/db';
import { cleanSymbol } from '@/lib/universe';
import { withAuth, json, fail } from '@/lib/api';

// Toggle a symbol in the watchlist.
export const POST = withAuth(async (req, session) => {
  const symbol = cleanSymbol((await req.json()).symbol);
  if (!symbol) return fail('Invalid symbol');
  const { account } = await updateAccount(session.uid, (acc) => {
    acc.watchlist = acc.watchlist.includes(symbol)
      ? acc.watchlist.filter((s) => s !== symbol)
      : [...acc.watchlist, symbol].slice(-50);
  });
  return json({ watchlist: account.watchlist });
});
