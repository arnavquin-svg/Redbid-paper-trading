// Trading charges, modelled on a zero-brokerage Indian discount broker's published rate card (Nov 2026).
// Pure functions: used by the server (actual debits) and the browser (order preview), so both always agree.

export const RATE_CARD = {
  asOf: 'Nov 2026',
  IN: {
    brokerage: 0, // ₹0 on equity delivery
    stt: 0.001, // 0.1% on buy and sell (delivery)
    exchange: { NSE: 0.0000307, BSE: 0.0000375 }, // 0.00307% / 0.00375% of turnover
    sebi: 10 / 1e7, // ₹10 per crore
    stampBuy: 0.00015, // 0.015% on buy side
    gst: 0.18, // on brokerage + exchange + SEBI charges
    dpPerScripPerDay: 15.34, // on sell, once per stock per day (incl. GST)
  },
  US: {
    brokeragePct: 0.001, // 0.10%, min $0.01, max $10 per order
    brokerageMin: 0.01,
    brokerageMax: 10,
    gst: 0.18, // on brokerage
    secSell: 0.0000206, // SEC fee 0.00206% of sell value
    finraPerShare: 0.000195, // FINRA TAF per share sold
    finraMax: 9.79,
    finraPaused: { from: '2026-10-01', to: '2026-12-31' }, // fee suspended in this window
    ifsca: 0.00005, // 0.005% on buy and sell
  },
};

const r2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

export const isIndian = (symbol) => /\.(NS|BO)$/i.test(String(symbol));
export const exchangeOf = (symbol) => (/\.BO$/i.test(String(symbol)) ? 'BSE' : 'NSE');

// IST calendar date (YYYY-MM-DD) for a timestamp — Indian charges and tax dates use IST.
export function istDate(ts) {
  return new Date(ts + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
}

function finraPaused(ts) {
  const d = new Date(ts).toISOString().slice(0, 10);
  const { from, to } = RATE_CARD.US.finraPaused;
  return d >= from && d <= to;
}

/**
 * Returns { currency, items: [{ key, label, amount }], total, taxDeductible }.
 * taxDeductible = charges allowed as cost / transfer expense for capital gains (everything except STT).
 */
export function computeCharges({ symbol, side, qty, price, at = Date.now(), dpAlreadyCharged = false }) {
  const value = qty * price;
  const items = [];
  const add = (key, label, amount) => items.push({ key, label, amount: r2(amount) });

  if (isIndian(symbol)) {
    const R = RATE_CARD.IN;
    const exch = exchangeOf(symbol);
    const brokerage = R.brokerage;
    const txn = value * R.exchange[exch];
    const sebi = value * R.sebi;
    add('brokerage', 'Brokerage', brokerage);
    add('stt', 'STT (0.1%)', Math.round(value * R.stt)); // contract notes round STT to the nearest rupee
    add('exchange', `${exch} transaction charges`, txn);
    add('sebi', 'SEBI turnover fee', sebi);
    add('gst', 'GST (18%)', R.gst * (brokerage + r2(txn) + r2(sebi)));
    if (side === 'BUY') add('stamp', 'Stamp duty (0.015%)', Math.round(value * R.stampBuy));
    if (side === 'SELL' && !dpAlreadyCharged) add('dp', 'DP charges', R.dpPerScripPerDay);
    const total = r2(items.reduce((s, i) => s + i.amount, 0));
    const stt = items.find((i) => i.key === 'stt').amount;
    return { currency: 'INR', items, total, taxDeductible: r2(total - stt) };
  }

  const R = RATE_CARD.US;
  const brokerage = Math.min(R.brokerageMax, Math.max(R.brokerageMin, value * R.brokeragePct));
  add('brokerage', 'Brokerage (0.1%)', brokerage);
  add('gst', 'GST on brokerage (18%)', R.gst * r2(brokerage));
  add('ifsca', 'IFSCA turnover fee', value * R.ifsca);
  if (side === 'SELL') {
    add('sec', 'SEC fee', value * R.secSell);
    if (!finraPaused(at)) add('finra', 'FINRA TAF', Math.min(R.finraMax, qty * R.finraPerShare));
  }
  const total = r2(items.reduce((s, i) => s + i.amount, 0));
  return { currency: 'USD', items, total, taxDeductible: total };
}

/**
 * Price at which selling `qty` shares returns exactly what was paid (cost incl. buy charges)
 * after paying sell-side charges. Solved numerically because some charges are rounded.
 */
export function breakEvenPrice({ symbol, qty, totalCost, at = Date.now() }) {
  if (!(qty > 0) || !(totalCost > 0)) return null;
  const net = (p) => qty * p - computeCharges({ symbol, side: 'SELL', qty, price: p, at }).total;
  let lo = 0;
  let hi = (totalCost / qty) * 2 + 1;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (net(mid) >= totalCost) hi = mid;
    else lo = mid;
  }
  return Math.ceil(hi * 100) / 100;
}
