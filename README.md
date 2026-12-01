<div align="center">

<img src="docs/banner.png" alt="Redbid: paper trading for Indian and US stocks" width="100%" />

<h3>Practise investing like it's real. Without risking a rupee.</h3>

<p>
  <a href="https://redbid.in"><strong>redbid.in</strong></a> ·
  <a href="#-features">Features</a> ·
  <a href="#-how-it-works">How it works</a> ·
  <a href="#-run-it-locally">Run locally</a>
</p>

<p>
  <img alt="Next.js" src="https://img.shields.io/badge/Next.js-15-000000?logo=nextdotjs&logoColor=white" />
  <img alt="React" src="https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white" />
  <img alt="Postgres" src="https://img.shields.io/badge/Neon-Postgres-00e599?logo=postgresql&logoColor=white" />
  <img alt="Vercel" src="https://img.shields.io/badge/Deployed%20on-Vercel-000000?logo=vercel&logoColor=white" />
  <img alt="Markets" src="https://img.shields.io/badge/Markets-NSE%20·%20BSE%20·%20NYSE%20·%20NASDAQ-6e9bff" />
  <img alt="Status" src="https://img.shields.io/badge/status-live-3ecf8e" />
</p>

<img src="docs/preview.gif" alt="Redbid feature preview" width="400" />

</div>

---

## Why Redbid?

Most people learn trading by losing real money. They only find out about STT, stamp duty and capital-gains tax after the money is gone, and nobody tells them that their real problem is selling winners too early and holding losers too long.

**Redbid** is a paper-trading platform for Indian and US stocks. Every account starts with **₹10,00,000 and $10,000 of virtual money**, and trades at live market prices. Unlike most simulators, it doesn't make trading look easier than it is: you pay realistic charges on every order, see your tax the way Indian tax rules work it out, and get coached on your habits.

<p align="center">
  <img src="docs/landing-hero.png" alt="Redbid landing page" width="100%" />
</p>

## ✨ Features

| | |
|---|---|
| 📈 **Live markets** | NSE, BSE, NYSE and NASDAQ stocks with live quotes, search and 1D–5Y charts. |
| 🧾 **Real charges** | STT, exchange fees, SEBI fee, GST, stamp duty and DP charges on Indian trades; brokerage, GST and US regulatory fees on US trades. Every order shows its break-even price before you place it. |
| 🏛️ **Tax P&L** | Financial-year capital gains with FIFO lot matching: STCG and LTCG, the ₹1.25 lakh LTCG exemption, loss set-off and carry-forward, and US shares converted to rupees at each date's exchange rate. |
| 🤖 **AI trade coach** | Tag every trade with a reason and a note. Redbid analyses your win rate, holding times and charges drag, spots panic-selling and FOMO, and an AI coach explains your habits in plain English. It never recommends stocks. |
| 🏆 **Leagues** | Create a private competition, share a 6-character code, and rank on % return from the day each person joined, so it's fair whenever you start. |
| 💼 **Full portfolio** | Market and limit orders, average cost, realised and unrealised P&L, day change, allocation, watchlist and order history. Net worth is shown in rupees using the live USD/INR rate. |
| 📱 **Works on mobile** | A responsive layout with a bottom tab bar on phones. |

<table>
  <tr>
    <td width="50%"><img src="docs/feature-1.png" alt="Real charges and tax P&L" /></td>
    <td width="50%"><img src="docs/feature-2.png" alt="AI trade coach and journal" /></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/feature-3.png" alt="Leagues" /></td>
    <td width="50%" align="center"><img src="docs/mobile.png" alt="Redbid on mobile" width="220" /></td>
  </tr>
</table>

## 🧠 How it works

```mermaid
flowchart LR
    U[Browser] -->|HTTPS| E[Vercel Edge<br/>middleware: auth, CSRF, rate limits]
    E --> N[Next.js App Router<br/>pages + API routes]
    N --> M[Market data<br/>quotes, charts, search]
    N --> DB[(Neon Postgres<br/>JSON documents)]
    N --> AI[Vercel AI Gateway<br/>trade coach]
```

- **Frontend and API:** Next.js 15 (App Router) with React 19, deployed on Vercel in the Mumbai region (`bom1`).
- **Database:** Neon Postgres, used as a JSON document store: one row per user, account and league. Each row has a version number, and every write uses optimistic locking, so two requests changing the same portfolio at once never overwrite each other.
- **Trading engine:** market orders fill at the live price; limit orders reserve cash or shares and are matched against later prices. Charges and tax are calculated by pure functions in `lib/charges.js` and `lib/tax.js`.
- **AI coach:** behaviour statistics are computed in code first; the language model only turns them into feedback. Reviews are limited per user per day.
- **Charts:** TradingView's open-source [lightweight-charts](https://github.com/tradingview/lightweight-charts).

## 🔒 Security

- Passwords hashed with **bcrypt** (cost 12); sessions are signed JWTs in an **httpOnly, Secure, SameSite** cookie.
- **CSRF** origin checks on every state-changing API request.
- **Rate limits** per IP on sign-up, login, the AI coach and the API, plus **account lockout** after repeated wrong passwords and constant-time login responses.
- Strict **Content-Security-Policy**, HSTS, `X-Frame-Options: DENY` and other security headers.
- Secrets live only in environment variables. Users can delete their account and data at any time.

Found a vulnerability? Please see [SECURITY.md](SECURITY.md).

## 🛠️ Run it locally

**Requirements:** Node.js 22 and a Postgres database (a free [Neon](https://neon.tech) project works).

```bash
git clone https://github.com/arnavquin-svg/Redbid-paper-trading.git
cd Redbid-paper-trading
npm install
cp .env.example .env.local   # then fill in the values
npm run dev                  # http://localhost:3000
```

| Variable | Required | What it's for |
|---|---|---|
| `DATABASE_URL` | Yes | Postgres connection string. The `docs` table is created automatically. |
| `AUTH_SECRET` | Yes | A long random string for signing sessions (`openssl rand -hex 32`). |
| `NEXT_PUBLIC_SITE_URL` | No | Public URL used for links, the sitemap and share images. |
| `ADMIN_EMAILS` | No | Comma-separated emails allowed to open the `/admin` dashboard. |
| `BLOB_READ_WRITE_TOKEN` | No | Only needed to read accounts created before the move to Postgres. |

The AI coach uses Vercel AI Gateway and works automatically when deployed on Vercel. Locally, everything else works without it.

## 📁 Project structure

```
app/
  (app)/          logged-in pages: dashboard, markets, stock, orders, coach, leagues, taxes, admin
  api/            REST endpoints: auth, orders, portfolio, quote, chart, coach, leagues, taxes
  page.js         landing page
components/       navigation, order panel, chart, search, UI primitives
lib/
  trading.js      order execution, limit-order matching, portfolio valuation
  charges.js      Indian and US trading charges
  tax.js          capital-gains engine (FIFO lots, set-off, exemptions)
  coach.js        trading-behaviour analytics
  leagues.js      league creation, joining and ranking
  market.js       market data
  db.js           Postgres document store with optimistic locking
middleware.js     auth gate, CSRF checks, rate limits
```

## ⚠️ Disclaimer

Redbid is an **educational simulator**. All balances and trades are virtual; it is not a broker, does not hold or move money, and nothing in it is investment or tax advice. Market data may be delayed by up to 15 minutes. Tax figures are estimates for learning only.

## 👤 Author

Built by **Arnav Agarwal**, a first-year B.Tech CS & AI student at Newton School of Technology.

If you like the project, give it a ⭐ and try it at **[redbid.in](https://redbid.in)**.

## 📄 License

© 2026 Arnav Agarwal. All rights reserved. The code is public so you can read and learn from it; please ask before reusing it in your own product.
