// Live market data from Yahoo Finance's public chart & search endpoints (server-side only).
import { marketOf, currencyOf } from './universe';

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const cache = new Map(); // in-memory cache per serverless instance

const RANGES = {
  '1D': { range: '1d', interval: '5m' },
  '5D': { range: '5d', interval: '15m' },
  '1M': { range: '1mo', interval: '1d' },
  '6M': { range: '6mo', interval: '1d' },
  '1Y': { range: '1y', interval: '1d' },
  '5Y': { range: '5y', interval: '1wk' },
};

async function fetchJSON(path, ttlMs) {
  const hit = cache.get(path);
  if (hit && Date.now() - hit.t < ttlMs) return hit.v;
  let lastErr;
  for (const host of ['query1', 'query2']) {
    try {
      const res = await fetch(`https://${host}.finance.yahoo.com${path}`, {
        headers: { 'User-Agent': UA, Accept: 'application/json' },
        cache: 'no-store',
      });
      if (!res.ok) throw new Error(`Market data error ${res.status}`);
      const json = await res.json();
      cache.set(path, { t: Date.now(), v: json });
      if (cache.size > 2000) cache.delete(cache.keys().next().value);
      return json;
    } catch (e) {
      lastErr = e;
    }
  }
  if (hit) return hit.v; // serve stale rather than failing
  throw lastErr;
}

async function chartRaw(symbol, rangeKey = '1D') {
  const { range, interval } = RANGES[rangeKey] || RANGES['1D'];
  const path = `/v8/finance/chart/${encodeURIComponent(symbol)}?range=${range}&interval=${interval}&includePrePost=false`;
  const json = await fetchJSON(path, rangeKey === '1D' ? 15000 : 5 * 60000);
  const result = json?.chart?.result?.[0];
  if (!result) throw new Error(json?.chart?.error?.description || `No data for ${symbol}`);
  return result;
}

function toQuote(symbol, r) {
  const m = r.meta || {};
  const q = r.indicators?.quote?.[0] || {};
  const price = m.regularMarketPrice;
  const prevClose = m.chartPreviousClose ?? m.previousClose ?? price;
  const firstOpen = (q.open || []).find((v) => v != null);
  const period = m.currentTradingPeriod?.regular;
  const now = Date.now() / 1000;
  const closes = (q.close || []).filter((v) => v != null);
  return {
    symbol,
    name: m.longName || m.shortName || symbol,
    shortName: m.shortName || m.longName || symbol,
    exchange: m.fullExchangeName || m.exchangeName || '',
    market: marketOf(symbol),
    currency: m.currency || currencyOf(symbol),
    price,
    prevClose,
    change: price - prevClose,
    changePct: prevClose ? ((price - prevClose) / prevClose) * 100 : 0,
    open: firstOpen ?? null,
    dayHigh: m.regularMarketDayHigh ?? null,
    dayLow: m.regularMarketDayLow ?? null,
    volume: m.regularMarketVolume ?? null,
    high52: m.fiftyTwoWeekHigh ?? null,
    low52: m.fiftyTwoWeekLow ?? null,
    time: m.regularMarketTime ? m.regularMarketTime * 1000 : Date.now(),
    marketOpen: period ? now >= period.start && now <= period.end : false,
    spark: closes.length > 40 ? closes.filter((_, i) => i % Math.ceil(closes.length / 40) === 0) : closes,
  };
}

export async function getQuote(symbol) {
  return toQuote(symbol, await chartRaw(symbol, '1D'));
}

// Returns { [symbol]: quote } — symbols that fail are simply omitted.
export async function getQuotes(symbols) {
  const unique = [...new Set(symbols.filter(Boolean))];
  const out = {};
  await Promise.all(
    unique.map(async (s) => {
      try {
        out[s] = await getQuote(s);
      } catch {
        /* skip */
      }
    })
  );
  return out;
}

export async function getChart(symbol, rangeKey) {
  const r = await chartRaw(symbol, rangeKey);
  const ts = r.timestamp || [];
  const q = r.indicators?.quote?.[0] || {};
  const points = [];
  for (let i = 0; i < ts.length; i++) {
    if (q.close?.[i] == null) continue;
    points.push({
      time: ts[i],
      open: q.open?.[i] ?? q.close[i],
      high: q.high?.[i] ?? q.close[i],
      low: q.low?.[i] ?? q.close[i],
      close: q.close[i],
      volume: q.volume?.[i] ?? 0,
    });
  }
  return { quote: toQuote(symbol, r), points, gmtoffset: r.meta?.gmtoffset || 0 };
}

const EXCHANGES = {
  NSI: 'NSE', BSE: 'BSE', NMS: 'NASDAQ', NGM: 'NASDAQ', NCM: 'NASDAQ', NYQ: 'NYSE', ASE: 'NYSE American',
  PCX: 'NYSE Arca', BTS: 'Cboe',
};

export async function search(query) {
  const path = `/v1/finance/search?q=${encodeURIComponent(query)}&quotesCount=15&newsCount=0&listsCount=0`;
  const json = await fetchJSON(path, 10 * 60000);
  return (json?.quotes || [])
    .filter((q) => EXCHANGES[q.exchange] && ['EQUITY', 'ETF'].includes(q.quoteType))
    .slice(0, 10)
    .map((q) => ({
      symbol: q.symbol,
      name: q.longname || q.shortname || q.symbol,
      exchange: EXCHANGES[q.exchange],
      type: q.quoteType,
      market: marketOf(q.symbol),
    }));
}

export async function getUsdInr() {
  try {
    const q = await getQuote('INR=X');
    return q.price;
  } catch {
    return 93; // fallback only if FX feed is unavailable
  }
}
