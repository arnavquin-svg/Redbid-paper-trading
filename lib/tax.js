// Capital gains report for a resident Indian individual, following the rules in force for FY 2025-26 / 2026-27:
// • Listed Indian shares (STT paid): STCG (held ≤ 12 months) 20% u/s 111A; LTCG (> 12 months) 12.5% u/s 112A
//   on gains above ₹1,25,000 per financial year.
// • Foreign (US) shares: STCG (held ≤ 24 months) at the slab rate; LTCG (> 24 months) 12.5% u/s 112, no exemption.
//   Gains are computed in rupees using the USD/INR rate on the buy and sell dates.
// • Same-day buy and sell of Indian shares is intraday (speculative business income), taxed at the slab rate.
// • STT is not deductible; other charges are added to cost or deducted from sale value.
// • Set-off: short-term losses against any capital gain, long-term losses only against long-term gains,
//   speculative losses only against speculative income. 4% health & education cess. Surcharge, rebates and the
//   basic exemption limit are not applied.
import { istDate, isIndian } from './charges';

const r2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
export const LTCG_EXEMPTION = 125000;
export const CESS = 0.04;
export const RATES = { '111A': 0.2, '112A': 0.125, '112': 0.125 };
export const SLABS = [0, 5, 10, 15, 20, 25, 30];

export function fyOf(ts) {
  const [y, m] = istDate(ts).split('-').map(Number);
  return m >= 4 ? y : y - 1;
}
export const fyLabel = (start) => `FY ${start}-${String(start + 1).slice(2)}`;
export function currentFy() {
  return fyOf(Date.now());
}

function addMonths(dateStr, n) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const total = y * 12 + (m - 1) + n;
  const ny = Math.floor(total / 12);
  const nm = (total % 12) + 1;
  const last = new Date(Date.UTC(ny, nm, 0)).getUTCDate();
  return `${ny}-${String(nm).padStart(2, '0')}-${String(Math.min(d, last)).padStart(2, '0')}`;
}

// "More than N months": long-term only if the sale date is after buy date + N months.
export function isLongTerm(buyTs, sellTs, months) {
  return istDate(sellTs) > addMonths(istDate(buyTs), months);
}

export function classify(buyTs, sellTs, symbol) {
  if (isIndian(symbol)) {
    if (istDate(buyTs) === istDate(sellTs)) return 'INTRADAY';
    return isLongTerm(buyTs, sellTs, 12) ? '112A' : '111A';
  }
  return isLongTerm(buyTs, sellTs, 24) ? '112' : 'SLAB';
}

export const BUCKET_INFO = {
  '111A': { label: 'Short-term (Indian shares)', short: 'STCG 111A', rate: '20%' },
  '112A': { label: 'Long-term (Indian shares)', short: 'LTCG 112A', rate: '12.5% above ₹1.25 lakh' },
  SLAB: { label: 'Short-term (US shares)', short: 'STCG (slab)', rate: 'Your slab rate' },
  112: { label: 'Long-term (US shares)', short: 'LTCG 112', rate: '12.5%' },
  INTRADAY: { label: 'Intraday (speculative)', short: 'Intraday', rate: 'Your slab rate' },
};

export function buildTaxReport(account, { fy = currentFy(), slab = 30 } = {}) {
  const slabRate = (SLABS.includes(slab) ? slab : 30) / 100;
  const rows = [];
  let legacySells = 0;
  const fys = new Set([currentFy()]);

  for (const o of account.orders) {
    if (o.status !== 'FILLED') continue;
    fys.add(fyOf(o.filledAt));
    if (o.side !== 'SELL') continue;
    if (!o.lots?.length) {
      if (fyOf(o.filledAt) === fy) legacySells++;
      continue;
    }
    if (fyOf(o.filledAt) !== fy) continue;
    const indian = isIndian(o.symbol);
    const sellFx = indian ? 1 : o.sellFx || o.fx || null;
    for (const u of o.lots) {
      const bucket = classify(u.buyAt, o.filledAt, o.symbol);
      const buyFx = indian ? 1 : u.buyFx || sellFx;
      const sale = (u.qty * o.fillPrice - u.sellTaxCharges) * (sellFx || 0);
      const cost = (u.qty * u.buyPrice + u.buyTaxCharges) * (buyFx || 0);
      rows.push({
        orderId: o.id, symbol: o.symbol, name: o.name, qty: u.qty, currency: o.currency,
        buyAt: u.buyAt, sellAt: o.filledAt, buyPrice: u.buyPrice, sellPrice: o.fillPrice,
        buyFx: indian ? null : buyFx, sellFx: indian ? null : sellFx, fxEstimated: !indian && !u.buyFx,
        holdingDays: Math.max(0, Math.round((o.filledAt - u.buyAt) / 86400000)),
        saleInr: r2(sale), costInr: r2(cost), gainInr: r2(sale - cost), bucket,
      });
    }
  }

  const net = { '111A': 0, '112A': 0, SLAB: 0, 112: 0, INTRADAY: 0 };
  for (const r of rows) net[r.bucket] += r.gainInr;
  for (const k in net) net[k] = r2(net[k]);

  // Set-off of losses.
  const pos = {};
  for (const k of ['111A', 'SLAB', '112', '112A']) pos[k] = Math.max(0, net[k]);
  let stLoss = -(Math.min(0, net['111A']) + Math.min(0, net.SLAB));
  let ltLoss = -(Math.min(0, net['112A']) + Math.min(0, net['112']));
  const setOffs = [];
  const apply = (lossType, order) => {
    for (const k of order) {
      const loss = lossType === 'ST' ? stLoss : ltLoss;
      const used = Math.min(pos[k], loss);
      if (used > 0) {
        pos[k] = r2(pos[k] - used);
        if (lossType === 'ST') stLoss = r2(stLoss - used);
        else ltLoss = r2(ltLoss - used);
        setOffs.push({ from: lossType === 'ST' ? 'Short-term losses' : 'Long-term losses', against: BUCKET_INFO[k].short, amount: r2(used) });
      }
    }
  };
  const stOrder = slabRate >= RATES['111A'] ? ['SLAB', '111A', '112', '112A'] : ['111A', 'SLAB', '112', '112A'];
  apply('ST', stOrder);
  apply('LT', ['112', '112A']);

  const exemptionUsed = Math.min(LTCG_EXEMPTION, pos['112A']);
  const taxable = {
    '111A': pos['111A'], SLAB: pos.SLAB, 112: pos['112'], '112A': r2(pos['112A'] - exemptionUsed), INTRADAY: Math.max(0, net.INTRADAY),
  };
  const tax = {
    '111A': taxable['111A'] * RATES['111A'],
    SLAB: taxable.SLAB * slabRate,
    112: taxable['112'] * RATES['112'],
    '112A': taxable['112A'] * RATES['112A'],
    INTRADAY: taxable.INTRADAY * slabRate,
  };
  for (const k in tax) tax[k] = r2(tax[k]);
  const taxBeforeCess = r2(Object.values(tax).reduce((s, v) => s + v, 0));
  const cess = r2(taxBeforeCess * CESS);

  // Charges paid during the FY.
  const charges = { INR: {}, USD: {}, totalInr: 0 };
  for (const o of account.orders) {
    if (o.status !== 'FILLED' || !o.charges || fyOf(o.filledAt) !== fy) continue;
    const bucket = charges[o.charges.currency];
    for (const i of o.charges.items) bucket[i.label] = r2((bucket[i.label] || 0) + i.amount);
    charges.totalInr = r2(charges.totalInr + o.charges.total * (o.charges.currency === 'USD' ? o.fx || 0 : 1));
  }

  return {
    fy, fyLabel: fyLabel(fy), fys: [...fys].sort((a, b) => b - a), slab: slabRate * 100,
    rows: rows.sort((a, b) => b.sellAt - a.sellAt),
    net, taxable, tax, setOffs, exemptionUsed: r2(exemptionUsed), exemptionLeft: r2(LTCG_EXEMPTION - exemptionUsed),
    carryForward: { shortTerm: r2(stLoss), longTerm: r2(ltLoss), speculative: r2(-Math.min(0, net.INTRADAY)) },
    taxBeforeCess, cess, totalTax: r2(taxBeforeCess + cess), charges, legacySells,
  };
}
