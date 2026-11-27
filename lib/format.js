// Client-safe formatting helpers.
const fmtCache = {};
function nf(locale, opts) {
  const k = locale + JSON.stringify(opts);
  return (fmtCache[k] ||= new Intl.NumberFormat(locale, opts));
}

export function money(v, currency = 'INR', digits = 2) {
  if (v == null || Number.isNaN(v)) return '—';
  return nf(currency === 'INR' ? 'en-IN' : 'en-US', {
    style: 'currency', currency, minimumFractionDigits: digits, maximumFractionDigits: digits,
  }).format(v);
}

export function signedMoney(v, currency = 'INR') {
  if (v == null || Number.isNaN(v)) return '—';
  return (v > 0 ? '+' : v < 0 ? '−' : '') + money(Math.abs(v), currency);
}

export function num(v, digits = 2, currency = 'INR') {
  if (v == null || Number.isNaN(v)) return '—';
  return nf(currency === 'INR' ? 'en-IN' : 'en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(v);
}

export function pct(v) {
  if (v == null || Number.isNaN(v)) return '—';
  return (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(2) + '%';
}

export function compact(v) {
  if (v == null) return '—';
  return nf('en-US', { notation: 'compact', maximumFractionDigits: 2 }).format(v);
}

export const tone = (v) => (v > 0 ? 'up' : v < 0 ? 'down' : 'flat');

export const cur = (symbol) =>
  /\.(NS|BO)$/i.test(symbol) || ['^NSEI', '^BSESN', '^NSEBANK'].includes(symbol) ? 'INR' : 'USD';

export const ticker = (symbol) => String(symbol).replace(/\.(NS|BO)$/i, '');

export const exch = (symbol) => (/\.NS$/i.test(symbol) ? 'NSE' : /\.BO$/i.test(symbol) ? 'BSE' : 'US');

export function timeAgo(ts) {
  const s = Math.round((Date.now() - ts) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return new Date(ts).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function dateTime(ts) {
  return new Date(ts).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}
