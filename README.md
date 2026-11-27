# Redmark — Paper Trading for Indian & US Stocks

A paper-trading platform: trade real NSE/BSE and NYSE/NASDAQ stocks at live market prices using **virtual money** (₹10,00,000 + $10,000 per account).

## Features
- Email + password accounts (bcrypt hashes, JWT session in an httpOnly cookie)
- Live quotes, search and charts (1D–5Y) for Indian and US stocks
- Market and limit orders, with funds and shares reserved for open limit orders
- Portfolio: average cost, unrealised and realised P&L, day change, allocation, and net worth in INR using the live USD/INR rate
- Watchlist, order history, account reset and self-service account deletion
- Real trading charges (STT, exchange, SEBI, GST, stamp duty, DP; US brokerage + fees) with break-even price
- Tax P&L: FY-wise STCG/LTCG with FIFO lots, ₹1.25L exemption, set-off and carry-forward
- Trade journal + Coach (behaviour analytics + AI review via Vercel AI Gateway)
- Leagues: private competitions ranked on % return since joining

## Security
HTTPS + HSTS, Content Security Policy, X-Frame-Options DENY, CSRF origin checks on every state-changing API call,
per-IP rate limits, account lockout after 5 wrong passwords, constant-time login responses, bcrypt (cost 12),
httpOnly/SameSite/Secure session cookie, generic error messages, secrets only in environment variables.

## Stack
Next.js 15 (App Router) · Vercel Blob (private) as a JSON document store with ETag locking · Yahoo Finance public chart/search endpoints for market data · lightweight-charts.

## Deploy on Vercel
1. Import this folder as a new Vercel project (framework: Next.js).
2. Storage → Create **Blob** store → access **Private** → connect it to the project (adds `BLOB_READ_WRITE_TOKEN`).
3. Settings → Environment Variables → add `AUTH_SECRET` = any long random string (`openssl rand -hex 32`). Optionally `NEXT_PUBLIC_SITE_URL` once you have a custom domain.
4. Deploy.

## Run locally
```bash
npm install
# .env.local needs BLOB_READ_WRITE_TOKEN and AUTH_SECRET
npm run dev
```

## Project layout
- `lib/market.js`: market data (quotes, charts, search)
- `lib/trading.js`: order execution, limit-order matching, portfolio valuation
- `lib/db.js`: Blob-backed JSON store (users, accounts)
- `app/api/*`: REST endpoints · `app/(app)/*`: logged-in pages
