'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { usePoll, toast } from '@/lib/client';
import { money, signedMoney, pct, tone, num, ticker, cur, timeAgo } from '@/lib/format';
import { SymbolCell, Change, Donut, Skeleton, Sparkline, RAMP } from '@/components/ui';

function Wallet({ title, flag, b, currency }) {
  return (
    <div className="card" style={{ padding: 18 }}>
      <div className="between" style={{ marginBottom: 12 }}>
        <div className="row" style={{ gap: 8 }}><b style={{ fontWeight: 500 }}>{title}</b><span className="tag">{flag}</span></div>
        <span className={`pill ${tone(b.totalReturn)} num`}>{pct((b.totalReturn / b.start) * 100)}</span>
      </div>
      <div className="mid num">{money(b.total, currency)}</div>
      <div className="muted" style={{ fontSize: 12, marginBottom: 10 }}>Account value</div>
      <div className="kv"><span>Cash available</span><span className="num">{money(b.available, currency)}</span></div>
      <div className="kv"><span>Invested</span><span className="num">{money(b.invested, currency)}</span></div>
      <div className="kv"><span>Current value</span><span className="num">{money(b.value, currency)}</span></div>
      <div className="kv"><span>Unrealised P&L</span><span className={`num ${tone(b.pnl)}`}>{signedMoney(b.pnl, currency)}</span></div>
      <div className="kv"><span>Realised P&L</span><span className={`num ${tone(b.realized)}`}>{signedMoney(b.realized, currency)}</span></div>
      <div className="kv"><span>Charges paid</span><span className="num">{money(b.charges || 0, currency)}</span></div>
    </div>
  );
}

export default function Dashboard() {
  const router = useRouter();
  const { data, error } = usePoll('/api/portfolio', 20000);
  const [tab, setTab] = useState('ALL');
  const wl = data?.watchlist || [];
  const { data: wq } = usePoll(wl.length ? `/api/quote?symbols=${encodeURIComponent(wl.join(','))}` : null, 20000);

  useEffect(() => {
    data?.fills?.forEach((o) =>
      toast(o.status === 'FILLED'
        ? `Limit order filled: ${o.side} ${o.qty} ${ticker(o.symbol)} @ ${money(o.fillPrice, o.currency)}`
        : `Order rejected: ${o.reason}`, o.status === 'FILLED' ? 'success' : 'error'));
  }, [data?.fills]);

  const holdings = useMemo(() => (data?.holdings || []).filter((h) => tab === 'ALL' || (tab === 'IN' ? h.currency === 'INR' : h.currency === 'USD')), [data, tab]);

  const slices = useMemo(() => {
    if (!data) return [];
    const hs = data.holdings.slice(0, 6).map((h, i) => ({ label: ticker(h.symbol), value: h.valueInr, color: RAMP[i] }));
    const rest = data.holdings.slice(6).reduce((s, h) => s + h.valueInr, 0);
    if (rest > 0) hs.push({ label: 'Others', value: rest, color: '#3a3a40' });
    const cashInr = data.book.INR.cash + data.book.USD.cash * data.usdInr;
    hs.push({ label: 'Cash', value: cashInr, color: '#26262b' });
    return hs;
  }, [data]);

  if (error && !data) return <div className="card empty">Couldn’t load your portfolio: {error}</div>;

  return (
    <>
      <div className="between wrap" style={{ marginBottom: 20 }}>
        <div>
          <h1 className="page-title">{data ? `Hi, ${data.user.name.split(' ')[0]}` : 'Portfolio'}</h1>
          <div className="muted">Your paper portfolio across Indian and US markets</div>
        </div>
        <Link href="/markets" className="btn primary">Explore markets</Link>
      </div>

      <div className="grid main-side" style={{ marginBottom: 16 }}>
        <div className="card">
          <div className="label">Net worth (INR)</div>
          {data ? (
            <>
              <div className="big num" style={{ margin: '6px 0 8px' }}>{money(data.netWorthInr, 'INR')}</div>
              <div className="row wrap" style={{ gap: 18 }}>
                <div>
                  <span className="muted">Total return </span>
                  <span className={`num ${tone(data.totalReturnInr)}`} style={{ fontWeight: 600 }}>
                    {signedMoney(data.totalReturnInr, 'INR')} ({pct(data.totalReturnPct)})
                  </span>
                </div>
                <div>
                  <span className="muted">Today </span>
                  <span className={`num ${tone(data.dayPnlInr)}`} style={{ fontWeight: 600 }}>{signedMoney(data.dayPnlInr, 'INR')}</span>
                </div>
                <div className="muted num">USD/INR {num(data.usdInr, 2)}</div>
              </div>
              <div className="grid cols-2" style={{ marginTop: 18 }}>
                <Wallet title="India" flag="INR" b={data.book.INR} currency="INR" />
                <Wallet title="United States" flag="USD" b={data.book.USD} currency="USD" />
              </div>
            </>
          ) : (
            <div className="stack" style={{ marginTop: 10 }}>
              <Skeleton h={40} w="50%" /><Skeleton h={18} w="70%" /><Skeleton h={220} />
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-h"><h3 className="card-t">Allocation</h3></div>
          {data ? (
            <>
              <div style={{ display: 'grid', placeItems: 'center', marginBottom: 14 }}>
                <Donut slices={slices} center={`${data.holdings.length} stocks`} />
              </div>
              {slices.map((s) => (
                <div key={s.label} className="kv">
                  <span className="row" style={{ gap: 8 }}><i className="legend-dot" style={{ background: s.color }} />{s.label}</span>
                  <span className="num">{((s.value / data.netWorthInr) * 100).toFixed(1)}%</span>
                </div>
              ))}
            </>
          ) : <Skeleton h={300} />}
        </div>
      </div>

      <div className="grid main-side">
        <div className="card tight">
          <div className="card-h">
            <h3 className="card-t">Holdings</h3>
            <div className="tabs">
              {[['ALL', 'All'], ['IN', 'India'], ['US', 'US']].map(([k, l]) => (
                <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>
              ))}
            </div>
          </div>
          <div className="scroll-x" style={{ marginTop: 10 }}>
            {!data ? (
              <div style={{ padding: 20 }} className="stack"><Skeleton h={36} /><Skeleton h={36} /><Skeleton h={36} /></div>
            ) : holdings.length === 0 ? (
              <div className="empty">
                No holdings yet. Search for a stock above or <Link href="/markets" style={{ color: 'var(--text)', textDecoration: 'underline', textUnderlineOffset: 3 }}>browse markets</Link> to place your first trade.
              </div>
            ) : (
              <table className="t num">
                <thead>
                  <tr><th>Stock</th><th>Qty</th><th>Avg cost</th><th>LTP</th><th>Day</th><th>Current value</th><th>P&L</th></tr>
                </thead>
                <tbody>
                  {holdings.map((h) => (
                    <tr key={h.symbol} className="click" onClick={() => router.push(`/stock/${encodeURIComponent(h.symbol)}`)}>
                      <td><SymbolCell symbol={h.symbol} name={h.name} /></td>
                      <td>{h.qty}</td>
                      <td>{money(h.avgPrice, h.currency)}</td>
                      <td>{money(h.price, h.currency)}</td>
                      <td><Change value={h.changePct} /></td>
                      <td>{money(h.value, h.currency)}</td>
                      <td>
                        <div className={tone(h.pnl)}>{signedMoney(h.pnl, h.currency)}</div>
                        <div className={tone(h.pnl)} style={{ fontSize: 12 }}>{pct(h.pnlPct)}</div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        <div className="grid" style={{ alignContent: 'start' }}>
          <div className="card tight">
            <div className="card-h"><h3 className="card-t">Watchlist</h3><Link href="/watchlist" className="muted" style={{ fontSize: 13 }}>View all</Link></div>
            <div style={{ padding: '8px 8px 10px' }}>
              {wl.length === 0 && <div className="empty">Star stocks to add them here</div>}
              {wl.slice(0, 8).map((s) => {
                const q = wq?.quotes?.[s];
                return (
                  <Link key={s} href={`/stock/${encodeURIComponent(s)}`} className="between search-item">
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 500 }}>{ticker(s)}</div>
                      <div className="sym-sub" style={{ maxWidth: 110 }}>{q?.shortName || ''}</div>
                    </div>
                    <Sparkline data={q?.spark} up={q?.change >= 0} width={70} height={26} />
                    <div style={{ textAlign: 'right' }} className="num">
                      <div>{q ? money(q.price, cur(s)) : '—'}</div>
                      {q && <Change value={q.changePct} />}
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="card tight">
            <div className="card-h"><h3 className="card-t">Recent orders</h3><Link href="/orders" className="muted" style={{ fontSize: 13 }}>All orders</Link></div>
            <div style={{ padding: '8px 24px 14px' }}>
              {data?.recentOrders?.length === 0 && <div className="empty" style={{ padding: 20 }}>No orders yet</div>}
              {data?.recentOrders?.map((o) => (
                <div key={o.id} className="between" style={{ padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                  <div>
                    <div style={{ fontWeight: 500 }}>
                      <span className={o.side === 'BUY' ? 'up' : 'down'}>{o.side}</span> {o.qty} {ticker(o.symbol)}
                    </div>
                    <div className="faint" style={{ fontSize: 12 }}>{o.type} · {timeAgo(o.createdAt)}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span className={`status ${o.status}`}>{o.status}</span>
                    <div className="muted num" style={{ fontSize: 12, marginTop: 4 }}>
                      {o.fillPrice ? money(o.fillPrice, o.currency) : o.limitPrice ? `@ ${money(o.limitPrice, o.currency)}` : ''}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
