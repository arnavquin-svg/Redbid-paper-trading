import { updateAccount } from '@/lib/db';
import { loadAndMatch } from '@/lib/engine';
import { getQuote, getUsdInr } from '@/lib/market';
import { cleanSymbol, marketOf, currencyOf } from '@/lib/universe';
import { placeOrder, validateOrderInput, availableCash, availableQty } from '@/lib/trading';
import { withAuth, json, fail } from '@/lib/api';

export const dynamic = 'force-dynamic';

export const GET = withAuth(async (req, session) => {
  const symbol = cleanSymbol(new URL(req.url).searchParams.get('symbol'));
  const { account, fills } = await loadAndMatch(session.uid);
  const position = symbol ? account.holdings[symbol] || null : null;
  return json({
    orders: symbol ? account.orders.filter((o) => o.symbol === symbol) : account.orders,
    position,
    available: {
      INR: availableCash(account, 'INR'),
      USD: availableCash(account, 'USD'),
      qty: symbol ? availableQty(account, symbol) : null,
    },
    watchlist: account.watchlist,
    fills,
  });
});

export const POST = withAuth(async (req, session) => {
  const body = await req.json();
  const symbol = cleanSymbol(body.symbol);
  if (!symbol || marketOf(symbol) === 'FX' || symbol.startsWith('^')) return fail('This instrument cannot be traded');
  const input = validateOrderInput(body);
  if (input.error) return fail(input.error);

  let quote;
  try {
    quote = await getQuote(symbol);
  } catch {
    return fail('Live price unavailable right now, please try again');
  }
  if (!(quote.price > 0)) return fail('Live price unavailable right now, please try again');

  const usdInr = currencyOf(symbol) === 'USD' ? await getUsdInr() : null;
  const { result: order } = await updateAccount(session.uid, (acc) => placeOrder(acc, input, quote, { usdInr }));
  if (order.status === 'REJECTED') return json({ order, error: order.reason }, 400);
  return json({ order });
});
