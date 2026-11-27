// Order execution, limit-order matching and portfolio valuation for the paper-trading engine.
// Holdings are tracked as FIFO tax lots so that charges, realised P&L and capital gains are exact.
import { randomUUID } from 'crypto';
import { currencyOf, marketOf } from './universe';
import { computeCharges, istDate } from './charges';
import { cleanJournal } from './journal';

const r2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
const MAX_ORDERS = 500;

function openOrders(account) {
  return account.orders.filter((o) => o.status === 'OPEN');
}

// Upgrades holdings created before lot tracking existed into a single lot.
export function ensureLots(h) {
  if (!h.lots) {
    h.lots = [{ qty: h.qty, price: h.avgPrice, at: h.firstBought || Date.now(), fx: null, charges: 0, taxCharges: 0, orderId: null }];
  }
  return h;
}

function refreshHolding(h) {
  h.lots = h.lots.filter((l) => l.qty > 0);
  h.qty = h.lots.reduce((s, l) => s + l.qty, 0);
  h.avgPrice = h.qty ? h.lots.reduce((s, l) => s + l.qty * l.price, 0) / h.qty : 0;
  h.chargesPaid = r2(h.lots.reduce((s, l) => s + l.charges, 0));
}

// Funds needed to fill a BUY order of qty @ price, including charges.
export function buyCost(symbol, qty, price) {
  return r2(qty * price + computeCharges({ symbol, side: 'BUY', qty, price }).total);
}

// Cash minus funds blocked by open BUY limit orders (limit value + their estimated charges).
export function availableCash(account, currency, excludeId) {
  const blocked = openOrders(account)
    .filter((o) => o.side === 'BUY' && o.currency === currency && o.id !== excludeId)
    .reduce((s, o) => s + buyCost(o.symbol, o.qty, o.limitPrice), 0);
  return r2(account.cash[currency] - blocked);
}

// Shares held minus shares committed to open SELL limit orders.
export function availableQty(account, symbol, excludeId) {
  const held = account.holdings[symbol]?.qty || 0;
  const committed = openOrders(account)
    .filter((o) => o.side === 'SELL' && o.symbol === symbol && o.id !== excludeId)
    .reduce((s, o) => s + o.qty, 0);
  return held - committed;
}

function reject(order, reason) {
  order.status = 'REJECTED';
  order.reason = reason;
  order.updatedAt = Date.now();
  return order;
}

// DP charges apply once per stock per day on the sell side.
function dpChargedToday(account, symbol, now, excludeId) {
  const day = istDate(now);
  return account.orders.some(
    (o) => o.id !== excludeId && o.status === 'FILLED' && o.side === 'SELL' && o.symbol === symbol &&
      o.filledAt && istDate(o.filledAt) === day && o.charges?.items?.some((i) => i.key === 'dp')
  );
}

function execute(account, order, price, ctx = {}) {
  const cur = order.currency;
  const now = Date.now();
  const amount = r2(price * order.qty);
  const fx = cur === 'USD' ? ctx.usdInr || null : 1;
  account.chargesPaid ||= { INR: 0, USD: 0 };

  if (order.side === 'BUY') {
    const charges = computeCharges({ symbol: order.symbol, side: 'BUY', qty: order.qty, price, at: now });
    const total = r2(amount + charges.total);
    if (availableCash(account, cur, order.id) < total - 0.001) return reject(order, `Insufficient ${cur} balance (needs ${total} incl. charges)`);
    account.cash[cur] = r2(account.cash[cur] - total);
    account.chargesPaid[cur] = r2(account.chargesPaid[cur] + charges.total);
    const h = account.holdings[order.symbol] || {
      symbol: order.symbol, name: order.name, market: order.market, currency: cur, qty: 0, avgPrice: 0, firstBought: now, lots: [],
    };
    ensureLots(h);
    h.lots.push({ qty: order.qty, price, at: now, fx, charges: charges.total, taxCharges: charges.taxDeductible, orderId: order.id });
    h.name = order.name || h.name;
    refreshHolding(h);
    account.holdings[order.symbol] = h;
    order.charges = charges;
    order.netAmount = total;
  } else {
    const h = account.holdings[order.symbol];
    if (!h || availableQty(account, order.symbol, order.id) < order.qty) return reject(order, 'Not enough shares to sell');
    ensureLots(h);
    const charges = computeCharges({
      symbol: order.symbol, side: 'SELL', qty: order.qty, price, at: now,
      dpAlreadyCharged: dpChargedToday(account, order.symbol, now, order.id),
    });
    // Consume lots first-in, first-out.
    let remaining = order.qty;
    const used = [];
    for (const lot of h.lots) {
      if (!remaining) break;
      const take = Math.min(lot.qty, remaining);
      const share = take / lot.qty;
      const buyCharges = lot.charges * share;
      const buyTaxCharges = lot.taxCharges * share;
      used.push({
        qty: take, buyPrice: lot.price, buyAt: lot.at, buyFx: lot.fx, orderId: lot.orderId,
        buyCharges: r2(buyCharges), buyTaxCharges: r2(buyTaxCharges),
        sellCharges: r2(charges.total * (take / order.qty)), sellTaxCharges: r2(charges.taxDeductible * (take / order.qty)),
      });
      lot.qty -= take;
      lot.charges -= buyCharges;
      lot.taxCharges -= buyTaxCharges;
      remaining -= take;
    }
    const gross = used.reduce((s, u) => s + (price - u.buyPrice) * u.qty, 0);
    const net = gross - used.reduce((s, u) => s + u.buyCharges, 0) - charges.total;
    const proceeds = r2(amount - charges.total);
    account.cash[cur] = r2(account.cash[cur] + proceeds);
    account.chargesPaid[cur] = r2(account.chargesPaid[cur] + charges.total);
    account.realized[cur] = r2((account.realized[cur] || 0) + net);
    refreshHolding(h);
    if (h.qty <= 0) delete account.holdings[order.symbol];
    order.charges = charges;
    order.lots = used;
    order.sellFx = fx;
    order.realizedGross = r2(gross);
    order.realizedPnl = r2(net);
    order.netAmount = proceeds;
  }
  order.status = 'FILLED';
  order.fillPrice = price;
  order.amount = amount;
  order.fx = fx;
  order.filledAt = now;
  order.updatedAt = now;
  return order;
}

export function validateOrderInput(body) {
  const side = body.side === 'SELL' ? 'SELL' : body.side === 'BUY' ? 'BUY' : null;
  const type = body.type === 'LIMIT' ? 'LIMIT' : 'MARKET';
  const qty = Number(body.qty);
  const limitPrice = body.limitPrice != null ? Number(body.limitPrice) : null;
  if (!side) return { error: 'Choose Buy or Sell' };
  if (!Number.isInteger(qty) || qty < 1 || qty > 1_000_000) return { error: 'Quantity must be a whole number between 1 and 1,000,000' };
  if (type === 'LIMIT' && !(limitPrice > 0)) return { error: 'Enter a valid limit price' };
  return { side, type, qty, limitPrice: type === 'LIMIT' ? r2(limitPrice) : null, journal: cleanJournal(body.journal) };
}

export function placeOrder(account, input, quote, ctx = {}) {
  const order = {
    id: randomUUID(),
    symbol: quote.symbol,
    name: quote.shortName || quote.name,
    market: marketOf(quote.symbol),
    currency: currencyOf(quote.symbol),
    side: input.side,
    type: input.type,
    qty: input.qty,
    limitPrice: input.limitPrice,
    status: 'OPEN',
    createdAt: Date.now(),
    priceAtOrder: quote.price,
  };
  if (input.journal) order.journal = { ...input.journal, at: Date.now() };
  account.orders.unshift(order);
  if (account.orders.length > MAX_ORDERS) account.orders.length = MAX_ORDERS;

  const marketable =
    order.type === 'MARKET' ||
    (order.side === 'BUY' && quote.price <= order.limitPrice) ||
    (order.side === 'SELL' && quote.price >= order.limitPrice);

  if (marketable) return execute(account, order, quote.price, ctx);

  // Resting limit order: check that funds (incl. charges) or shares are available to commit.
  if (order.side === 'BUY' && availableCash(account, order.currency, order.id) < buyCost(order.symbol, order.qty, order.limitPrice))
    return reject(order, `Insufficient ${order.currency} balance`);
  if (order.side === 'SELL' && availableQty(account, order.symbol, order.id) < order.qty)
    return reject(order, 'Not enough shares to sell');
  return order;
}

// Fills any resting limit orders whose price has been reached. Returns the orders that changed.
export function matchOpenOrders(account, quotes, ctx = {}) {
  const changed = [];
  for (const o of openOrders(account).reverse()) {
    const q = quotes[o.symbol];
    if (!q?.price) continue;
    if ((o.side === 'BUY' && q.price <= o.limitPrice) || (o.side === 'SELL' && q.price >= o.limitPrice)) {
      changed.push(execute(account, o, q.price, ctx));
    }
  }
  return changed;
}

export function valuePortfolio(account, quotes, usdInr) {
  const holdings = Object.values(account.holdings).map((raw) => {
    const h = ensureLots({ ...raw });
    const q = quotes[h.symbol];
    const price = q?.price ?? h.avgPrice;
    const prevClose = q?.prevClose ?? price;
    const value = price * h.qty;
    const invested = h.avgPrice * h.qty;
    const charges = h.lots.reduce((s, l) => s + (l.charges || 0), 0);
    return {
      ...h,
      price,
      prevClose,
      changePct: q?.changePct ?? 0,
      value,
      invested,
      buyCharges: r2(charges),
      pnl: value - invested,
      pnlPct: invested ? ((value - invested) / invested) * 100 : 0,
      dayPnl: (price - prevClose) * h.qty,
      valueInr: h.currency === 'USD' ? value * usdInr : value,
      live: !!q,
    };
  });

  const book = {};
  for (const cur of ['INR', 'USD']) {
    const hs = holdings.filter((h) => h.currency === cur);
    const value = hs.reduce((s, h) => s + h.value, 0);
    const invested = hs.reduce((s, h) => s + h.invested, 0);
    const start = account.startingCash?.[cur] ?? (cur === 'INR' ? 1000000 : 10000);
    book[cur] = {
      cash: account.cash[cur],
      available: availableCash(account, cur),
      value,
      invested,
      pnl: value - invested,
      dayPnl: hs.reduce((s, h) => s + h.dayPnl, 0),
      realized: account.realized?.[cur] || 0,
      charges: account.chargesPaid?.[cur] || 0,
      total: account.cash[cur] + value,
      start,
      totalReturn: account.cash[cur] + value - start,
    };
  }
  const toInr = (cur, v) => (cur === 'USD' ? v * usdInr : v);
  const netWorthInr = toInr('INR', book.INR.total) + toInr('USD', book.USD.total);
  const startInr = toInr('INR', book.INR.start) + toInr('USD', book.USD.start);
  const dayPnlInr = toInr('INR', book.INR.dayPnl) + toInr('USD', book.USD.dayPnl);
  return {
    holdings: holdings.sort((a, b) => b.valueInr - a.valueInr),
    book,
    usdInr,
    netWorthInr,
    totalReturnInr: netWorthInr - startInr,
    totalReturnPct: startInr ? ((netWorthInr - startInr) / startInr) * 100 : 0,
    dayPnlInr,
    investedInr: toInr('INR', book.INR.invested) + toInr('USD', book.USD.invested),
  };
}
