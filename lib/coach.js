// Behaviour analytics for the trade coach. Everything here is computed from the user's own orders,
// so the AI only has to explain numbers that are already correct.
const r2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
const DAY = 86400000;

export function computeCoachStats(account, usdInr) {
  const toInr = (v, cur, fx) => (cur === 'USD' ? v * (fx || usdInr) : v);
  const filled = account.orders.filter((o) => o.status === 'FILLED');
  const byId = Object.fromEntries(account.orders.map((o) => [o.id, o]));
  const sells = filled.filter((o) => o.side === 'SELL' && o.realizedPnl != null);

  // One closed trade per sell order.
  const closed = sells.map((o) => {
    const lots = o.lots || [];
    const qty = lots.reduce((s, l) => s + l.qty, 0) || o.qty;
    const holdDays = lots.length ? lots.reduce((s, l) => s + l.qty * ((o.filledAt - l.buyAt) / DAY), 0) / qty : null;
    const entryTags = [...new Set(lots.flatMap((l) => byId[l.orderId]?.journal?.tags || []))];
    const pnlInr = toInr(o.realizedPnl, o.currency, o.fx);
    const cost = lots.reduce((s, l) => s + l.qty * l.buyPrice + l.buyCharges, 0);
    return {
      id: o.id, symbol: o.symbol, at: o.filledAt, pnlInr: r2(pnlInr), pnlPct: cost ? r2((o.realizedPnl / cost) * 100) : null,
      holdDays: holdDays != null ? r2(holdDays) : null, entryTags, exitTags: o.journal?.tags || [],
      chargesInr: r2(toInr((o.charges?.total || 0) + lots.reduce((s, l) => s + l.buyCharges, 0), o.currency, o.fx)),
    };
  });

  const wins = closed.filter((t) => t.pnlInr > 0);
  const losses = closed.filter((t) => t.pnlInr < 0);
  const sum = (a, f) => a.reduce((s, x) => s + f(x), 0);
  const avg = (a, f) => (a.length ? sum(a, f) / a.length : null);
  const withHold = (a) => a.filter((t) => t.holdDays != null);

  // Tag performance by entry reason.
  const tagMap = {};
  for (const t of closed) {
    for (const tag of t.entryTags.length ? t.entryTags : ['(no reason given)']) {
      tagMap[tag] ||= { tag, trades: 0, wins: 0, pnlInr: 0 };
      tagMap[tag].trades++;
      if (t.pnlInr > 0) tagMap[tag].wins++;
      tagMap[tag].pnlInr = r2(tagMap[tag].pnlInr + t.pnlInr);
    }
  }

  // Activity patterns.
  const perDay = {};
  for (const o of filled) {
    const d = new Date(o.filledAt + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
    perDay[d] = (perDay[d] || 0) + 1;
  }
  const activeDays = Object.keys(perDay).length;
  const maxPerDay = Math.max(0, ...Object.values(perDay));

  const buys = filled.filter((o) => o.side === 'BUY');
  const averagingDown = buys.filter((o) => {
    // a buy that added to a position while that position was below its earlier buy prices
    const earlier = filled.filter((p) => p.side === 'BUY' && p.symbol === o.symbol && p.filledAt < o.filledAt);
    return earlier.length && o.fillPrice < Math.min(...earlier.map((p) => p.fillPrice)) * 0.97;
  }).length;

  const journaled = filled.filter((o) => o.journal && (o.journal.note || o.journal.tags?.length)).length;
  const grossProfit = sum(wins, (t) => t.pnlInr);
  const grossLoss = -sum(losses, (t) => t.pnlInr);
  const chargesInr = sum(filled, (o) => toInr(o.charges?.total || 0, o.currency, o.fx));

  const holdings = Object.values(account.holdings);
  return {
    totals: {
      orders: filled.length, buys: buys.length, sells: sells.length, closedTrades: closed.length,
      wins: wins.length, losses: losses.length,
      winRate: closed.length ? r2((wins.length / closed.length) * 100) : null,
      avgWinInr: avg(wins, (t) => t.pnlInr) != null ? r2(avg(wins, (t) => t.pnlInr)) : null,
      avgLossInr: avg(losses, (t) => t.pnlInr) != null ? r2(avg(losses, (t) => t.pnlInr)) : null,
      profitFactor: grossLoss > 0 ? r2(grossProfit / grossLoss) : null,
      netRealizedInr: r2(sum(closed, (t) => t.pnlInr)),
      avgHoldWinDays: avg(withHold(wins), (t) => t.holdDays) != null ? r2(avg(withHold(wins), (t) => t.holdDays)) : null,
      avgHoldLossDays: avg(withHold(losses), (t) => t.holdDays) != null ? r2(avg(withHold(losses), (t) => t.holdDays)) : null,
      chargesInr: r2(chargesInr),
      chargesPctOfProfit: grossProfit > 0 ? r2((chargesInr / grossProfit) * 100) : null,
      activeDays, maxPerDay, avgPerActiveDay: activeDays ? r2(filled.length / activeDays) : 0,
      averagingDown, journaledPct: filled.length ? r2((journaled / filled.length) * 100) : null,
      openPositions: holdings.length,
    },
    best: closed.length ? closed.reduce((a, b) => (b.pnlInr > a.pnlInr ? b : a)) : null,
    worst: closed.length ? closed.reduce((a, b) => (b.pnlInr < a.pnlInr ? b : a)) : null,
    quickLossSells: losses.filter((t) => t.holdDays != null && t.holdDays < 3).length,
    tags: Object.values(tagMap).sort((a, b) => b.trades - a.trades),
    recent: closed.slice(0, 15),
  };
}

// Plain-language insights derived from the stats with fixed rules (shown even without AI).
export function ruleInsights(stats, valuation) {
  const t = stats.totals;
  const out = [];
  const money = (v) => `₹${Math.round(Math.abs(v)).toLocaleString('en-IN')}`;
  if (!t.orders) return [{ type: 'info', title: 'No trades yet', detail: 'Place a few trades and add a reason for each one. Your coach needs some history to learn from.' }];

  if (t.closedTrades >= 3 && t.winRate != null) {
    out.push(t.winRate >= 50
      ? { type: 'good', title: `You win ${t.winRate}% of trades`, detail: `${t.wins} of your ${t.closedTrades} closed trades made money.` }
      : { type: 'warn', title: `Only ${t.winRate}% of your trades are winners`, detail: 'That can still work if your wins are much bigger than your losses. Check your average win against your average loss.' });
  }
  if (t.avgWinInr != null && t.avgLossInr != null) {
    const ratio = t.avgWinInr / Math.abs(t.avgLossInr);
    out.push(ratio >= 1
      ? { type: 'good', title: 'Your winners are bigger than your losers', detail: `Average win ${money(t.avgWinInr)} vs average loss ${money(t.avgLossInr)} (${r2(ratio)}×).` }
      : { type: 'warn', title: 'Your losses are bigger than your wins', detail: `Average win ${money(t.avgWinInr)} vs average loss ${money(t.avgLossInr)}. Consider exiting losing trades earlier with a stop-loss price you decide before buying.` });
  }
  if (t.avgHoldWinDays != null && t.avgHoldLossDays != null && t.avgHoldLossDays > t.avgHoldWinDays * 1.5) {
    out.push({ type: 'warn', title: 'You hold losers longer than winners', detail: `Winners held ${t.avgHoldWinDays} days on average, losers ${t.avgHoldLossDays} days. This is the "disposition effect": selling winners too early and hoping losers recover.` });
  }
  if (stats.quickLossSells >= 2) {
    out.push({ type: 'warn', title: `${stats.quickLossSells} quick loss-making exits`, detail: 'You sold at a loss within 3 days of buying more than once. Ask whether your reason for buying had actually changed, or whether it was a reaction to a small move.' });
  }
  if (t.maxPerDay >= 10) {
    out.push({ type: 'warn', title: 'Possible overtrading', detail: `You placed ${t.maxPerDay} trades in a single day. More trades means more charges and more decisions made in a hurry.` });
  }
  if (t.chargesPctOfProfit != null && t.chargesPctOfProfit >= 20) {
    out.push({ type: 'warn', title: 'Charges are eating your profits', detail: `Charges were ${t.chargesPctOfProfit}% of your gross profit. Fewer, larger, better-planned trades help.` });
  }
  if (t.averagingDown >= 2) {
    out.push({ type: 'info', title: `You averaged down ${t.averagingDown} times`, detail: 'Buying more of a falling stock lowers your average cost but raises your risk. It works only if your original reason still holds.' });
  }
  const fomo = stats.tags.find((x) => x.tag === 'FOMO' || x.tag === 'Tip from someone');
  if (fomo && fomo.trades >= 2 && fomo.pnlInr < 0) {
    out.push({ type: 'warn', title: `"${fomo.tag}" trades are losing money`, detail: `${fomo.trades} trades tagged "${fomo.tag}" lost ${money(fomo.pnlInr)} in total.` });
  }
  const bestTag = stats.tags.filter((x) => x.trades >= 2 && x.tag !== '(no reason given)').sort((a, b) => b.pnlInr - a.pnlInr)[0];
  if (bestTag && bestTag.pnlInr > 0) {
    out.push({ type: 'good', title: `Your best setup: "${bestTag.tag}"`, detail: `${bestTag.trades} trades, ${bestTag.wins} winners, ${money(bestTag.pnlInr)} total profit.` });
  }
  if (valuation) {
    const top = valuation.holdings[0];
    if (top && valuation.investedInr > 0) {
      const share = (top.valueInr / valuation.holdings.reduce((s, h) => s + h.valueInr, 0)) * 100;
      if (valuation.holdings.length >= 2 && share >= 50) out.push({ type: 'info', title: `${Math.round(share)}% of your invested money is in one stock`, detail: `${top.symbol.replace(/\.(NS|BO)$/, '')} dominates your portfolio. One bad result could hurt a lot.` });
    }
  }
  if (t.journaledPct != null && t.journaledPct < 50) {
    out.push({ type: 'info', title: `Only ${Math.round(t.journaledPct)}% of trades have a reason`, detail: 'Write down why you buy or sell. It is the single best habit for learning from your own trades.' });
  }
  if (!out.length) out.push({ type: 'info', title: 'Keep going', detail: 'Close a few more trades to unlock more detailed insights.' });
  return out;
}
