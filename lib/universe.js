// Curated symbols shown on the Markets page. Prices come live from the market-data API.
export const INDICES = [
  { symbol: '^NSEI', name: 'NIFTY 50', market: 'IN' },
  { symbol: '^BSESN', name: 'SENSEX', market: 'IN' },
  { symbol: '^NSEBANK', name: 'BANK NIFTY', market: 'IN' },
  { symbol: '^GSPC', name: 'S&P 500', market: 'US' },
  { symbol: '^IXIC', name: 'NASDAQ', market: 'US' },
  { symbol: '^DJI', name: 'DOW JONES', market: 'US' },
  { symbol: 'INR=X', name: 'USD / INR', market: 'FX' },
];

export const IN_STOCKS = [
  'RELIANCE.NS', 'TCS.NS', 'HDFCBANK.NS', 'INFY.NS', 'ICICIBANK.NS', 'BHARTIARTL.NS',
  'SBIN.NS', 'ITC.NS', 'HINDUNILVR.NS', 'LT.NS', 'KOTAKBANK.NS', 'AXISBANK.NS',
  'BAJFINANCE.NS', 'MARUTI.NS', 'SUNPHARMA.NS', 'TITAN.NS', 'ASIANPAINT.NS', 'WIPRO.NS',
  'HCLTECH.NS', 'NTPC.NS', 'TATASTEEL.NS', 'ULTRACEMCO.NS', 'POWERGRID.NS', 'ADANIENT.NS',
];

export const US_STOCKS = [
  'AAPL', 'MSFT', 'NVDA', 'AMZN', 'GOOGL', 'META', 'TSLA', 'AVGO', 'JPM', 'V', 'NFLX', 'AMD',
  'COST', 'WMT', 'KO', 'DIS', 'ORCL', 'CRM', 'UBER', 'INTC', 'PEP', 'BAC', 'ADBE', 'PLTR',
];

export const STARTING_CASH = { INR: 1000000, USD: 10000 };

export function marketOf(symbol) {
  const s = String(symbol).toUpperCase();
  if (s.endsWith('.NS') || s.endsWith('.BO') || ['^NSEI', '^BSESN', '^NSEBANK'].includes(s)) return 'IN';
  if (s.endsWith('=X')) return 'FX';
  return 'US';
}

export function currencyOf(symbol) {
  return marketOf(symbol) === 'IN' ? 'INR' : 'USD';
}

export function cleanSymbol(symbol) {
  const s = String(symbol || '').trim().toUpperCase();
  return /^[A-Z0-9^.=\-&]{1,20}$/.test(s) ? s : null;
}
