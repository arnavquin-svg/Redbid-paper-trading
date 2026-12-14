import LogoMark from '@/components/LogoMark';
import Link from 'next/link';
import HeroScene from '@/components/HeroScene';
import ScrollFx from '@/components/ScrollFx';

export const metadata = {
  title: 'Redbid · Paper trading for Indian & US stocks, with real charges, an AI coach and leagues',
  description: 'Practise investing in NSE, BSE and US stocks with ₹10 lakh and $10,000 of virtual money. Real charges and tax P&L, an AI trade coach and leagues with friends.',
};

const TAPE = ["TCS ▲ 1.24%", "NVDA ▲ 2.10%", "RELIANCE ▼ 0.42%", "INFY ▲ 0.88%", "AAPL ▲ 0.61%", "HDFCBANK ▼ 0.64%", "TSLA ▲ 3.05%", "SBIN ▲ 1.12%", "MSFT ▲ 0.37%", "ITC ▼ 0.21%"];

const FAQ = [
  ['Is any real money involved?', 'No. Redbid is a paper-trading simulator. Every balance and trade is virtual, and there are no deposits, entry fees or prizes.'],
  ['Where do the prices come from?', 'Live prices from public market data for NSE, BSE, NYSE and NASDAQ. Data may be delayed by up to 15 minutes, which is fine for learning.'],
  ['How realistic are the charges?', 'Every trade pays the charges a typical zero-brokerage Indian broker would pass on: STT, exchange fees, SEBI fee, GST, stamp duty and DP charges. US trades pay brokerage, GST and US regulatory fees.'],
  ['Is the tax report accurate?', 'It follows the current rules for listed Indian shares and foreign shares: STCG, LTCG, the ₹1.25 lakh exemption, holding periods, FIFO matching and loss set-off. It is an educational estimate, not tax advice.'],
  ['What does the AI coach see?', 'Only your own trades and the notes you write in your journal on Redbid. It explains patterns in your behaviour. It never tells you which stock to buy.'],
];

export default function Landing() {
  return (
    <div className="shell">
      <nav className="nav">
        <div className="container nav-in">
          <Link href="/" className="logo"><LogoMark /> Redbid <span className="paper">PAPER</span></Link>
          <div className="nav-right">
            <Link href="/login" className="btn ghost">Log in</Link>
            <Link href="/signup" className="btn primary">Start free</Link>
          </div>
        </div>
      </nav>

      <main className="container">
        <section className="hero hero-3d">
          <HeroScene />
          <span className="eyebrow" data-reveal><i /> Live NSE, BSE &amp; US prices · ₹0 real money</span>
          <h1 data-reveal data-delay="80">Practise investing like it's real.<br /><span className="grad">Without risking a rupee.</span></h1>
          <p data-reveal data-delay="160">Trade Indian and US stocks with ₹10 lakh and $10,000 of virtual money. Redbid charges you real fees, shows your real tax, coaches you with AI and lets you compete with friends.</p>
          <div className="hero-cta" data-reveal data-delay="240">
            <Link href="/signup" className="btn primary">Create free account</Link>
            <Link href="/login" className="btn">Log in</Link>
          </div>
          <div className="hero-note" data-reveal data-delay="300">Free for students · No card, no KYC, no deposits</div>

          <div className="preview-stage" data-scroll>
          <div className="preview" data-tilt>
            <div className="preview-bar"><i /><i /><i /></div>
            <div className="preview-body">
              <div>
                <div className="label">Net worth</div>
                <div className="big num" style={{ margin: '6px 0 4px', fontSize: 36 }}>₹19,48,212.40</div>
                <div className="num" style={{ fontSize: 13 }}><span className="up">+₹15,212.40 (+0.79%)</span> <span className="faint">total return</span></div>
                <div style={{ marginTop: 20 }}>
                  {[['TCS', 'NSE', '+4.82%', 'up'], ['NVDA', 'US', '+2.10%', 'up'], ['HDFCBANK', 'NSE', '−0.64%', 'down']].map(([s, e, c, t]) => (
                    <div key={s} className="kv" style={{ fontSize: 14 }}><span className="row" style={{ gap: 8, color: 'var(--text)' }}>{s} <span className="tag">{e}</span></span><span className={`num ${t}`}>{c}</span></div>
                  ))}
                </div>
              </div>
              <div>
                <div className="label">Buy 40 × TCS @ ₹2,500.00</div>
                <div style={{ marginTop: 10 }}>
                  {[['Order value', '₹1,00,000.00'], ['STT (0.1%)', '₹100.00'], ['Exchange + SEBI + GST', '₹3.74'], ['Stamp duty', '₹15.00']].map(([k, v]) => (
                    <div key={k} className="kv"><span>{k}</span><span className="num">{v}</span></div>
                  ))}
                  <div className="kv"><span>Total payable</span><b className="num">₹1,00,118.74</b></div>
                  <div className="kv"><span>Break-even price</span><span className="num">₹2,505.95</span></div>
                </div>
              </div>
            </div>
          </div>
          </div>
        </section>

        <section className="tape-stage" aria-hidden="true">
          <div className="tape"><div className="tape-track">
            {[0, 1].map((k) => (
              <div key={k} className="tape-run">
                {TAPE.map((t) => <span key={t} className={t.includes('▲') ? 'up' : 'down'}>{t}</span>)}
              </div>
            ))}
          </div></div>
        </section>

        <section className="stats">
          <div className="stat" data-reveal><div className="stat-n num" data-count="1000000" data-prefix="₹">₹10,00,000</div><div className="stat-l">virtual cash to start</div></div>
          <div className="stat" data-reveal data-delay="80"><div className="stat-n num" data-count="10000" data-prefix="$">$10,000</div><div className="stat-l">for US stocks</div></div>
          <div className="stat" data-reveal data-delay="160"><div className="stat-n num" data-count="4">4</div><div className="stat-l">exchanges: NSE, BSE, NYSE, NASDAQ</div></div>
          <div className="stat" data-reveal data-delay="240"><div className="stat-n num">₹0</div><div className="stat-l">real money, ever</div></div>
        </section>


        <section className="section">
          <div className="section-h" data-reveal>
            <div className="kicker">What makes Redbid different</div>
            <h2>Most simulators make trading look easier than it is.</h2>
            <p>Free trades, no taxes, no feedback. Redbid shows you what real investing costs and what your habits are doing to your returns.</p>
          </div>

          <div className="feature-big" data-scroll>
            <div>
              <div className="kicker">Real charges &amp; tax P&amp;L</div>
              <h3>See what you'd actually take home.</h3>
              <p>Every order shows its full charges and your break-even price before you buy. At the end of the year, Redbid works out your capital gains and estimated tax the way India's tax rules do.</p>
              <ul>
                <li>STT, exchange fees, SEBI fee, GST, stamp duty and DP charges</li>
                <li>Short-term and long-term gains with FIFO lot matching</li>
                <li>₹1.25 lakh LTCG exemption, loss set-off and carry-forward</li>
                <li>US shares taxed in rupees, using the exchange rate on each date</li>
              </ul>
            </div>
            <div className="mock" data-tilt>
              <div className="between" style={{ marginBottom: 12 }}><b style={{ fontWeight: 500 }}>Tax P&amp;L · FY 2026-27</b><span className="tag">Slab 30%</span></div>
              {[['Short-term · Indian shares', '+₹50,000', '₹10,000'], ['Long-term · Indian shares', '+₹3,00,000', '₹21,875'], ['Short-term · US shares', '+₹62,500', '₹18,750']].map(([a, b, c]) => (
                <div key={a} className="kv"><span>{a}</span><span className="num"><span className="up">{b}</span> <span className="faint">→</span> {c}</span></div>
              ))}
              <div className="kv"><span>Cess (4%)</span><span className="num">₹2,025</span></div>
              <div className="kv"><span>Estimated tax</span><b className="num">₹52,650</b></div>
            </div>
          </div>

          <div className="feature-big" data-scroll>
            <div className="mock" data-tilt>
              <p style={{ margin: '0 0 12px', fontSize: 15, fontWeight: 500, lineHeight: 1.45 }}>"You pick good stocks, but you sell your winners too early and hold your losers too long."</p>
              <div className="insight warn" style={{ marginBottom: 8 }}><div className="insight-t">You hold losers longer than winners</div><div className="muted">Winners held 4 days on average, losers 19 days.</div></div>
              <div className="insight good"><div className="insight-t">Your best setup: "Strong results"</div><div className="muted">6 trades, 5 winners, ₹18,420 profit.</div></div>
            </div>
            <div>
              <div className="kicker">AI trade coach &amp; journal</div>
              <h3>Find out why you're winning or losing.</h3>
              <p>Tag every trade with your reason and a quick note. Redbid analyses your history and an AI coach turns the numbers into plain-English feedback on your habits.</p>
              <ul>
                <li>Win rate, average win vs loss, holding time and charges drag</li>
                <li>Spots panic-selling, overtrading, averaging down and FOMO</li>
                <li>Shows which reasons for buying actually make you money</li>
                <li>Never recommends stocks. It coaches your process.</li>
              </ul>
            </div>
          </div>

          <div className="feature-big" data-scroll>
            <div>
              <div className="kicker">Leagues</div>
              <h3>Compete with your class, club or friends.</h3>
              <p>Create a league in seconds and share a 6-character code. Everyone is ranked on % return from the day they join, so it's fair no matter when you start.</p>
              <ul>
                <li>Live leaderboards with frozen final standings</li>
                <li>1 week to 3 months, or open-ended</li>
                <li>Reset your account mid-league and you're out, so no cheating</li>
                <li>No entry fees, no prizes. Just bragging rights.</li>
              </ul>
            </div>
            <div className="mock" data-tilt>
              <div className="between" style={{ marginBottom: 12 }}><b style={{ fontWeight: 500 }}>Campus Trading League</b><span className="code-pill num" style={{ padding: '3px 8px', fontSize: 12 }}>K7PX2M</span></div>
              {[['1', 'Aarav', '+8.42%'], ['2', 'Isha', '+6.10%'], ['3', 'Kabir', '+3.95%'], ['4', 'You', '+2.31%']].map(([r, n, p]) => (
                <div key={r} className="kv" style={{ fontSize: 14 }}><span className="row" style={{ gap: 10, color: 'var(--text)' }}><span className={`rank r${r}`}>{r}</span>{n}</span><span className="num up">{p}</span></div>
              ))}
            </div>
          </div>
        </section>

        <section className="section">
          <div className="section-h" data-reveal>
            <div className="kicker">Built for</div>
            <h2>Students learning, and traders testing.</h2>
          </div>
          <div className="audience">
            <div className="card glow" data-reveal data-tilt>
              <h3>Students</h3>
              <ul>
                <li>Learn with real prices before you invest your own money</li>
                <li>Run a trading competition for your batch or finance club</li>
                <li>Understand STT, capital gains and tax filing by doing it</li>
                <li>Build a trading journal you can talk about in interviews</li>
              </ul>
            </div>
            <div className="card glow" data-reveal data-delay="100" data-tilt>
              <h3>Traders</h3>
              <ul>
                <li>Test a strategy with realistic costs before going live</li>
                <li>Know your break-even price on every order</li>
                <li>Measure your win rate, profit factor and holding behaviour</li>
                <li>Practise Indian and US markets from a single account</li>
              </ul>
            </div>
          </div>
        </section>

        <section className="section">
          <div className="section-h" data-reveal><div className="kicker">How it works</div><h2>Up and trading in a minute.</h2></div>
          <div className="steps">
            <div className="step" data-reveal data-delay="0"><b>Sign up free</b><span className="muted">Get ₹10,00,000 and $10,000 of virtual money instantly.</span></div>
            <div className="step" data-reveal data-delay="110"><b>Trade with a reason</b><span className="muted">Buy and sell real stocks at live prices. Note why each time.</span></div>
            <div className="step" data-reveal data-delay="220"><b>Review and improve</b><span className="muted">Check your coach, your tax P&amp;L and your league rank.</span></div>
          </div>
        </section>

        <section className="section">
          <div className="section-h" data-reveal><div className="kicker">FAQ</div><h2>Questions</h2></div>
          <div className="faq" data-reveal>
            {FAQ.map(([q, a]) => (
              <details key={q}><summary>{q}</summary><p>{a}</p></details>
            ))}
          </div>
        </section>

        <section className="cta-band" data-reveal>
          <h2>Make your mistakes here, not with real money.</h2>
          <p>₹10 lakh and $10,000 of virtual money is waiting.</p>
          <Link href="/signup" className="btn primary" style={{ height: 46, padding: '0 24px', fontSize: 15 }}>Create free account</Link>
        </section>
      </main>
      <ScrollFx />

      <footer className="foot" style={{ marginTop: 96 }}>
        <div className="container between wrap">
          <span>Redbid is a paper-trading simulator for learning. All balances and trades are virtual. It is not a broker, does not hold or move money, and nothing here is investment or tax advice. Market data may be delayed.</span>
          <span>© {new Date().getFullYear()} Redbid</span>
        </div>
      </footer>
    </div>
  );
}
