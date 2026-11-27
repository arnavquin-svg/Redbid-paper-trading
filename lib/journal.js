// Trade-journal vocabulary shared by the order panel, the coach and the API.
export const BUY_TAGS = [
  'Breakout', 'Strong results', 'News', 'Long-term conviction', 'Buying the dip', 'Undervalued',
  'Tip from someone', 'FOMO', 'Experiment',
];
export const SELL_TAGS = [
  'Target reached', 'Cutting losses', 'Thesis broken', 'Need cash', 'Rebalancing', 'Panic', 'Tip from someone', 'Experiment',
];
export const ALL_TAGS = [...new Set([...BUY_TAGS, ...SELL_TAGS])];

export function cleanJournal(input) {
  if (!input || typeof input !== 'object') return null;
  const note = String(input.note || '').trim().slice(0, 500);
  const tags = Array.isArray(input.tags) ? [...new Set(input.tags.filter((t) => ALL_TAGS.includes(t)))].slice(0, 5) : [];
  const c = Number(input.confidence);
  const confidence = Number.isInteger(c) && c >= 1 && c <= 5 ? c : null;
  const reflection = input.reflection != null ? String(input.reflection).trim().slice(0, 500) : undefined;
  const out = { note, tags, confidence };
  if (reflection !== undefined) out.reflection = reflection;
  if (!note && !tags.length && !confidence && !out.reflection) return null;
  return out;
}
