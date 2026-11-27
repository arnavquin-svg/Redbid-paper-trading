import { getUsdInr } from '@/lib/market';
import { valuePortfolio } from '@/lib/trading';
import { loadAndMatch } from '@/lib/engine';
import { withAuth, json } from '@/lib/api';

export const dynamic = 'force-dynamic';

// Returns the account with a live valuation (filling any limit orders whose price was reached).
export const GET = withAuth(async (req, session) => {
  const [{ account, quotes, fills }, usdInr] = await Promise.all([loadAndMatch(session.uid), getUsdInr()]);
  return json({
    user: { name: session.name, email: session.email },
    ...valuePortfolio(account, quotes, usdInr),
    openOrders: account.orders.filter((o) => o.status === 'OPEN'),
    recentOrders: account.orders.slice(0, 8),
    watchlist: account.watchlist,
    fills,
    createdAt: account.createdAt,
  });
});
