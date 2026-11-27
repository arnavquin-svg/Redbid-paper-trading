// Server-side helpers that combine storage, market data and the trading engine.
import { updateAccount } from './db';
import { getQuotes, getUsdInr } from './market';
import { matchOpenOrders, valuePortfolio } from './trading';

// Loads an account and fills any resting limit orders whose price has been reached.
export async function loadAndMatch(userId, extraSymbols = []) {
  let quotes = {};
  let fills = [];
  const { account } = await updateAccount(userId, async (acc) => {
    const open = acc.orders.filter((o) => o.status === 'OPEN');
    const symbols = [...Object.keys(acc.holdings), ...open.map((o) => o.symbol), ...extraSymbols];
    quotes = symbols.length ? await getQuotes(symbols) : {};
    const usdInr = open.some((o) => o.currency === 'USD') ? await getUsdInr() : null;
    fills = matchOpenOrders(acc, quotes, { usdInr });
    return { skipWrite: fills.length === 0 };
  });
  return { account, quotes, fills };
}

// Current net worth (INR) of an account at live prices.
export async function netWorthOf(account, usdInr, quoteCache = {}) {
  const need = Object.keys(account.holdings).filter((s) => !quoteCache[s]);
  if (need.length) Object.assign(quoteCache, await getQuotes(need));
  return valuePortfolio(account, quoteCache, usdInr).netWorthInr;
}
