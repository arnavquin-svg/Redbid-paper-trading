import { updateAccount } from '@/lib/db';
import { loadAndMatch } from '@/lib/engine';
import { getUsdInr } from '@/lib/market';
import { valuePortfolio } from '@/lib/trading';
import { computeCoachStats, ruleInsights } from '@/lib/coach';
import { chatJSON } from '@/lib/ai';
import { withAuth, json, fail } from '@/lib/api';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const DAILY_LIMIT = 8;

function journalEntries(account) {
  return account.orders
    .filter((o) => o.status === 'FILLED')
    .slice(0, 60)
    .map((o) => ({
      id: o.id, symbol: o.symbol, name: o.name, side: o.side, qty: o.qty, price: o.fillPrice, currency: o.currency,
      at: o.filledAt, realizedPnl: o.realizedPnl ?? null, journal: o.journal || null,
    }));
}

export const GET = withAuth(async (req, session) => {
  const [{ account, quotes }, usdInr] = await Promise.all([loadAndMatch(session.uid), getUsdInr()]);
  const valuation = valuePortfolio(account, quotes, usdInr);
  const stats = computeCoachStats(account, usdInr);
  return json({
    stats,
    insights: ruleInsights(stats, valuation),
    report: account.coach?.report || null,
    reportAt: account.coach?.at || null,
    journal: journalEntries(account),
  });
});

// Generates a fresh AI review from the computed stats and the user's own journal notes.
export const POST = withAuth(async (req, session) => {
  const usdInr = await getUsdInr();
  const { account } = await loadAndMatch(session.uid);
  const today = new Date().toISOString().slice(0, 10);
  const used = account.coach?.day === today ? account.coach.count || 0 : 0;
  if (used >= DAILY_LIMIT) return fail(`You've used today's ${DAILY_LIMIT} AI reviews. Try again tomorrow.`, 429);
  if (!account.orders.some((o) => o.status === 'FILLED')) return fail('Place a few trades first so the coach has something to review.');

  const stats = computeCoachStats(account, usdInr);
  const notes = account.orders
    .filter((o) => o.status === 'FILLED' && o.journal)
    .slice(0, 25)
    .map((o) => ({ side: o.side, stock: o.symbol, tags: o.journal.tags, note: o.journal.note, confidence: o.journal.confidence, reflection: o.journal.reflection, pnl: o.realizedPnl ?? null }));

  const system = `You are a supportive but honest trading coach inside a PAPER-TRADING app for students in India (virtual money).
You receive pre-computed statistics (always correct, amounts in INR) and the user's own journal notes.
Rules: use ONLY the numbers given; never invent figures; never recommend specific stocks to buy or sell; focus on behaviour, process and risk;
plain English a first-year student understands; be specific; each point max 2 sentences.
Reply with JSON only: {"headline": string, "strengths": string[2-3], "mistakes": string[2-3], "actions": string[3], "habit": string}`;
  const user = JSON.stringify({ stats: { totals: stats.totals, best: stats.best, worst: stats.worst, quickLossSells: stats.quickLossSells, tags: stats.tags }, journal: notes });

  const ai = await chatJSON(system, user);
  if (ai.error) return fail(`AI coach is unavailable right now (${ai.error}). Your rule-based insights above still work.`, 503);
  const d = ai.data || {};
  const list = (x, n) => (Array.isArray(x) ? x.filter((s) => typeof s === 'string').slice(0, n) : []);
  const report = {
    headline: String(d.headline || '').slice(0, 200),
    strengths: list(d.strengths, 3), mistakes: list(d.mistakes, 3), actions: list(d.actions, 3),
    habit: String(d.habit || '').slice(0, 300), model: ai.model,
  };
  await updateAccount(session.uid, (acc) => {
    const c = acc.coach?.day === today ? acc.coach.count || 0 : 0;
    acc.coach = { report, at: Date.now(), day: today, count: c + 1 };
  });
  return json({ report, reportAt: Date.now() });
});
