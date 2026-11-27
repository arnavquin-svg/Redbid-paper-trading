'use client';
import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { usePoll } from '@/lib/client';
import { IN_STOCKS, US_STOCKS, INDICES } from '@/lib/universe';
import { money, num, pct, tone, compact } from '@/lib/format';
import { SymbolCell, Change, Sparkline, Skeleton } from '@/components/ui';

const SORTS = { change: 'Top movers', gainers: 'Gainers', losers: 'Losers', name: 'A–Z' };

export default function Markets() {
  const router = useRouter();
  const [mkt, setMkt] = useState('IN');
  const [sort, setSort] = useState('change');
  const list = mkt === 'IN' ? IN_STOCKS : US_STOCKS;
  const currency = mkt === 'IN' ? 'INR' : 'USD';
  const idx = INDICES.filter((i) => i.market === mkt);
  const { data } = usePoll(`/api/quote?symbols=${encodeURIComponent([...idx.map((i) => i.symbol), ...list].join(','))}`, 20000);
  const quotes = data?.quotes || {};

  const rows = useMemo(() => {
    const r = list.map((s) => quotes[s]).filter(Boolean);
    if (sort === 'gainers') return r.sort((a, b) => b.changePct - a.changePct);
    if (sort === 'losers') return r.sort((a, b) => a.changePct - b.changePct);
    if (sort === 'name') return r.sort((a, b) => a.symbol.localeCompare(b.symbol));
    return r.sort((a, b) => Math.abs(b.changePct) - Math.abs(a.changePct));
  }, [quotes, list, sort]);

  const anyQuote = rows[0];
  const advancers = rows.filter((r) => r.change > 0).length;

  return (
    <>
      <div className="between wrap" style={{ marginBottom: 20 }}>
        <div>
          <h1 className="page-title">Markets</h1>
          <div className="row muted" style={{ gap: 8 }}>
            {anyQuote && <><i className={`dot ${anyQuote.marketOpen ? 'live' : 'closed'}`} />{mkt === 'IN' ? 'NSE / BSE' : 'NYSE / NASDAQ'} {anyQuote.marketOpen ? 'open' : 'closed'}</>}
            {rows.length > 0 && <span>· {advancers} advancing, {rows.length - advancers} declining</span>}
          </div>
        </div>
        <div className="tabs">
          <button className={mkt === 'IN' ? 'on' : ''} onClick={() => setMkt('IN')}>India</button>
          <button className={mkt === 'US' ? 'on' : ''} onClick={() => setMkt('US')}>United States</button>
        </div>
      </div>

      <div className="grid cols-3" style={{ marginBottom: 16 }}>
        {idx.map((i) => {
          const q = quotes[i.symbol];
          return (
            <div key={i.symbol} className="card" style={{ padding: 18 }}>
              <div className="between">
                <div>
                  <div className="label">{i.name}</div>
                  <div className="mid num" style={{ marginTop: 6 }}>{q ? num(q.price, 2, currency) : <Skeleton h={24} w={120} />}</div>
                  {q && <div className={`num ${tone(q.change)}`} style={{ fontWeight: 600, marginTop: 2 }}>{q.change >= 0 ? '+' : ''}{num(q.change, 2, currency)} ({pct(q.changePct)})</div>}
                </div>
                {q && <Sparkline data={q.spark} up={q.change >= 0} width={110} height={44} />}
              </div>
            </div>
          );
        })}
      </div>

      <div className="card tight">
        <div className="card-h">
          <h3 className="card-t">{mkt === 'IN' ? 'Popular Indian stocks' : 'Popular US stocks'}</h3>
          <div className="tabs">
            {Object.entries(SORTS).map(([k, l]) => (
              <button key={k} className={sort === k ? 'on' : ''} onClick={() => setSort(k)}>{l}</button>
            ))}
          </div>
        </div>
        <div className="scroll-x" style={{ marginTop: 10 }}>
          {!data ? (
            <div style={{ padding: 20 }} className="stack">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} h={36} />)}</div>
          ) : (
            <table className="t num">
              <thead>
                <tr><th>Company</th><th>Price</th><th>Change</th><th>Today</th><th>Day range</th><th>52W range</th><th>Volume</th></tr>
              </thead>
              <tbody>
                {rows.map((q) => (
                  <tr key={q.symbol} className="click" onClick={() => router.push(`/stock/${encodeURIComponent(q.symbol)}`)}>
                    <td><SymbolCell symbol={q.symbol} name={q.shortName} /></td>
                    <td style={{ fontWeight: 600 }}>{money(q.price, currency)}</td>
                    <td>
                      <div className={tone(q.change)}>{q.change >= 0 ? '+' : ''}{num(q.change, 2, currency)}</div>
                      <Change value={q.changePct} />
                    </td>
                    <td><Sparkline data={q.spark} up={q.change >= 0} /></td>
                    <td className="muted">{num(q.dayLow, 2, currency)} – {num(q.dayHigh, 2, currency)}</td>
                    <td className="muted">{num(q.low52, 2, currency)} – {num(q.high52, 2, currency)}</td>
                    <td className="muted">{compact(q.volume)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
      <p className="faint" style={{ fontSize: 12, marginTop: 12 }}>Can’t find a stock? Use the search bar to look up any NSE, BSE, NYSE or NASDAQ listed company or ETF (e.g. IRCTC, NIFTYBEES, SPY, QQQ).</p>
    </>
  );
}
