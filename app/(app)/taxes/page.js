'use client';
import { useState } from 'react';
import Link from 'next/link';
import { usePoll } from '@/lib/client';
import { money, signedMoney, tone, ticker, num } from '@/lib/format';
import { Skeleton } from '@/components/ui';
import { RATE_CARD } from '@/lib/charges';

const SLABS = [0, 5, 10, 15, 20, 25, 30];
const BUCKETS = [
  ['111A', 'Short-term · Indian shares', 'Held ≤ 12 months', '20%'],
  ['112A', 'Long-term · Indian shares', 'Held > 12 months', '12.5% above ₹1.25 lakh'],
  ['SLAB', 'Short-term · US shares', 'Held ≤ 24 months', 'Slab rate'],
  ['112', 'Long-term · US shares', 'Held > 24 months', '12.5%'],
  ['INTRADAY', 'Intraday · Indian shares', 'Bought & sold same day', 'Slab rate'],
];
const SHORT = { '111A': 'STCG', '112A': 'LTCG', SLAB: 'STCG (US)', 112: 'LTCG (US)', INTRADAY: 'Intraday' };
const fmtDate = (ts) => new Date(ts).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

export default function Taxes() {
  const [fy, setFy] = useState(null);
  const [slab, setSlab] = useState(30);
  const { data } = usePoll(`/api/taxes?slab=${slab}${fy ? `&fy=${fy}` : ''}`, 0);

  return (
    <>
      <div className="between wrap" style={{ marginBottom: 24 }}>
        <div>
          <h1 className="page-title">Tax P&L</h1>
          <div className="muted">Capital gains and charges for your paper trades, worked out the way India's tax rules do it.</div>
        </div>
        <div className="row wrap">
          <select className="input select" value={fy ?? data?.fy ?? ''} onChange={(e) => setFy(Number(e.target.value))}>
            {(data?.fys || []).map((y) => <option key={y} value={y}>FY {y}-{String(y + 1).slice(2)}</option>)}
          </select>
          <select className="input select" value={slab} onChange={(e) => setSlab(Number(e.target.value))} title="Your income tax slab rate (used for US short-term and intraday gains)">
            {SLABS.map((s) => <option key={s} value={s}>Slab {s}%</option>)}
          </select>
        </div>
      </div>

      {!data ? <Skeleton h={400} /> : (
        <>
          <div className="grid cols-4" style={{ marginBottom: 20 }}>
            <div className="card stat-card">
              <div className="label">Estimated tax</div>
              <div className="mid num">{money(data.totalTax, 'INR', 0)}</div>
              <div className="faint" style={{ fontSize: 12 }}>incl. 4% cess · {data.fyLabel}</div>
            </div>
            <div className="card stat-card">
              <div className="label">Short-term gains</div>
              <div className={`mid num ${tone(data.net['111A'] + data.net.SLAB)}`}>{signedMoney(data.net['111A'] + data.net.SLAB, 'INR')}</div>
              <div className="faint" style={{ fontSize: 12 }}>Indian + US</div>
            </div>
            <div className="card stat-card">
              <div className="label">Long-term gains</div>
              <div className={`mid num ${tone(data.net['112A'] + data.net['112'])}`}>{signedMoney(data.net['112A'] + data.net['112'], 'INR')}</div>
              <div className="faint" style={{ fontSize: 12 }}>₹1.25L exemption used: {money(data.exemptionUsed, 'INR', 0)}</div>
            </div>
            <div className="card stat-card">
              <div className="label">Charges paid</div>
              <div className="mid num">{money(data.charges.totalInr, 'INR')}</div>
              <div className="faint" style={{ fontSize: 12 }}>STT, exchange, GST, stamp, DP…</div>
            </div>
          </div>

          {data.exemptionLeft > 0 && data.rows.length > 0 && (
            <div className="notice" style={{ marginBottom: 20 }}>
              <b>Tip:</b> you still have {money(data.exemptionLeft, 'INR', 0)} of the ₹1.25 lakh long-term exemption left in {data.fyLabel}.
              Long-term gains on Indian shares up to that amount are tax-free this year.
            </div>
          )}

          <div className="card tight" style={{ marginBottom: 20 }}>
            <div className="card-h"><h3 className="card-t">How your tax is calculated</h3></div>
            <div className="scroll-x" style={{ marginTop: 6 }}>
              <table className="t num">
                <thead><tr><th>Type</th><th>Rule</th><th>Net gain</th><th>Taxable</th><th>Rate</th><th>Tax</th></tr></thead>
                <tbody>
                  {BUCKETS.map(([k, label, rule, rate]) => (
                    <tr key={k}>
                      <td>{label}</td>
                      <td className="muted">{rule}</td>
                      <td className={tone(data.net[k])}>{signedMoney(data.net[k], 'INR')}</td>
                      <td>{money(data.taxable[k], 'INR')}</td>
                      <td className="muted">{k === 'SLAB' || k === 'INTRADAY' ? `${data.slab}% (slab)` : rate}</td>
                      <td>{money(data.tax[k], 'INR')}</td>
                    </tr>
                  ))}
                  <tr><td colSpan={5} className="muted">Health & education cess (4%)</td><td>{money(data.cess, 'INR')}</td></tr>
                  <tr><td colSpan={5}><b>Total estimated tax</b></td><td><b>{money(data.totalTax, 'INR')}</b></td></tr>
                </tbody>
              </table>
            </div>
            {(data.setOffs.length > 0 || data.carryForward.shortTerm > 0 || data.carryForward.longTerm > 0 || data.carryForward.speculative > 0) && (
              <div style={{ padding: '4px 24px 20px' }} className="stack">
                {data.setOffs.map((s, i) => (
                  <div key={i} className="muted" style={{ fontSize: 13 }}>↳ {s.from} of {money(s.amount, 'INR')} set off against {s.against}.</div>
                ))}
                {data.carryForward.shortTerm > 0 && <div className="muted" style={{ fontSize: 13 }}>↳ Short-term loss of {money(data.carryForward.shortTerm, 'INR')} can be carried forward for 8 years (if you file your return on time).</div>}
                {data.carryForward.longTerm > 0 && <div className="muted" style={{ fontSize: 13 }}>↳ Long-term loss of {money(data.carryForward.longTerm, 'INR')} can be carried forward for 8 years, against long-term gains only.</div>}
                {data.carryForward.speculative > 0 && <div className="muted" style={{ fontSize: 13 }}>↳ Intraday loss of {money(data.carryForward.speculative, 'INR')} can only be set off against intraday profits, carried forward for 4 years.</div>}
              </div>
            )}
          </div>

          <div className="card tight" style={{ marginBottom: 20 }}>
            <div className="card-h"><h3 className="card-t">Realised trades in {data.fyLabel}</h3><span className="faint" style={{ fontSize: 12 }}>Matched first-in, first-out (FIFO)</span></div>
            <div className="scroll-x" style={{ marginTop: 6 }}>
              {data.rows.length === 0 ? (
                <div className="empty">No sells in this financial year yet. Gains are only taxed when you sell. <Link href="/markets" className="link">Find a stock</Link></div>
              ) : (
                <table className="t num">
                  <thead><tr><th>Stock</th><th>Qty</th><th>Bought</th><th>Sold</th><th>Held</th><th>Buy price</th><th>Sell price</th><th>Gain (₹)</th><th>Type</th></tr></thead>
                  <tbody>
                    {data.rows.map((r, i) => (
                      <tr key={i}>
                        <td><Link href={`/stock/${encodeURIComponent(r.symbol)}`}>{ticker(r.symbol)}</Link></td>
                        <td>{r.qty}</td>
                        <td className="muted">{fmtDate(r.buyAt)}</td>
                        <td className="muted">{fmtDate(r.sellAt)}</td>
                        <td className="muted">{r.holdingDays}d</td>
                        <td>{money(r.buyPrice, r.currency)}{r.buyFx ? <div className="faint" style={{ fontSize: 11 }}>@ ₹{num(r.buyFx, 2)}{r.fxEstimated ? '*' : ''}</div> : null}</td>
                        <td>{money(r.sellPrice, r.currency)}{r.sellFx ? <div className="faint" style={{ fontSize: 11 }}>@ ₹{num(r.sellFx, 2)}</div> : null}</td>
                        <td className={tone(r.gainInr)}>{signedMoney(r.gainInr, 'INR')}</td>
                        <td><span className="tag">{SHORT[r.bucket]}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
            {data.legacySells > 0 && <div className="faint" style={{ padding: '0 24px 16px', fontSize: 12 }}>{data.legacySells} sell(s) made before tax tracking was added are not included.</div>}
          </div>

          <div className="grid cols-2" style={{ marginBottom: 20 }}>
            {['INR', 'USD'].map((cur) => (
              <div key={cur} className="card">
                <h3 className="card-t" style={{ marginBottom: 12 }}>Charges paid · {cur === 'INR' ? 'Indian trades' : 'US trades'}</h3>
                {Object.keys(data.charges[cur]).length === 0 ? <div className="muted">None in this year.</div> : (
                  Object.entries(data.charges[cur]).map(([k, v]) => (
                    <div key={k} className="kv"><span>{k}</span><span className="num">{money(v, cur)}</span></div>
                  ))
                )}
              </div>
            ))}
          </div>

          <div className="card">
            <h3 className="card-t" style={{ marginBottom: 12 }}>The rules used</h3>
            <ul className="rules">
              <li><b>Indian shares</b> held more than 12 months are long-term: 12.5% on gains above ₹1,25,000 a year. Held 12 months or less: 20%.</li>
              <li><b>US shares</b> held more than 24 months are long-term: 12.5% with no exemption. Otherwise gains are added to your income and taxed at your slab rate. Gains are converted to rupees at the USD/INR rate on the buy and sell dates.</li>
              <li><b>Same-day</b> buy and sell of Indian shares counts as intraday (speculative business income), taxed at your slab rate.</li>
              <li><b>Charges:</b> brokerage, exchange charges, SEBI fee, GST, stamp duty and DP charges reduce your gain. <b>STT is not deductible.</b></li>
              <li><b>Losses:</b> short-term losses can be set off against any capital gain, long-term losses only against long-term gains.</li>
              <li><b>Charges model:</b> zero-brokerage equity delivery, STT 0.1% on buy and sell, NSE {(RATE_CARD.IN.exchange.NSE * 100).toFixed(5)}% / BSE {(RATE_CARD.IN.exchange.BSE * 100).toFixed(5)}%, SEBI ₹10/crore, stamp duty 0.015% on buys, 18% GST, DP ₹{RATE_CARD.IN.dpPerScripPerDay} per stock per sell day. US: 0.1% brokerage (min $0.01, max $10) + GST, SEC and FINRA fees on sells, 0.005% IFSCA fee. Rates as of {RATE_CARD.asOf}.</li>
            </ul>
            <p className="faint" style={{ fontSize: 12, marginBottom: 0 }}>
              This is an educational estimate for virtual trades, not tax advice. It ignores surcharge, the rebate under section 87A, the basic exemption limit, dividends and other income.
              Real tax depends on your full situation, so check with a chartered accountant before filing.
            </p>
          </div>
        </>
      )}
    </>
  );
}
