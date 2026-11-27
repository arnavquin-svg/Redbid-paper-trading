'use client';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { usePoll, api, toast } from '@/lib/client';
import { money, signedMoney, num, pct, tone, compact, ticker, exch, dateTime } from '@/lib/format';
import { Skeleton, colorFor } from '@/components/ui';
import StockChart from '@/components/StockChart';
import OrderPanel from '@/components/OrderPanel';
import { breakEvenPrice } from '@/lib/charges';

const RANGES = ['1D', '5D', '1M', '6M', '1Y', '5Y'];

export default function StockPage() {
  const symbol = decodeURIComponent(useParams().symbol).toUpperCase();
  const [range, setRange] = useState('1D');
  const { data, error } = usePoll(`/api/chart?symbol=${encodeURIComponent(symbol)}&range=${range}`, range === '1D' ? 20000 : 0);
  const { data: live } = usePoll(range === '1D' ? null : `/api/quote?symbols=${encodeURIComponent(symbol)}`, 20000);
  const { data: acct, reload } = usePoll(`/api/orders?symbol=${encodeURIComponent(symbol)}`, 30000);

  const quote = (range === '1D' ? data?.quote : live?.quotes?.[symbol]) || data?.quote;
  const points = data?.points || [];
  const first = points[0]?.close;
  const rangeChange = range === '1D' ? quote?.change : quote && first ? quote.price - first : null;
  const rangePct = range === '1D' ? quote?.changePct : first ? (rangeChange / first) * 100 : null;
  const currency = quote?.currency === 'INR' ? 'INR' : 'USD';
  const pos = acct?.position;
  const starred = acct?.watchlist?.includes(symbol);
  const isIndex = symbol.startsWith('^') || symbol.endsWith('=X');

  const toggleStar = async () => {
    await api('/api/watchlist', { method: 'POST', body: { symbol } });
    toast(starred ? 'Removed from watchlist' : 'Added to watchlist', 'success');
    reload();
  };

  const cancel = async (id) => {
    try {
      await api(`/api/orders/${id}`, { method: 'DELETE' });
      toast('Order cancelled', 'success');
      reload();
    } catch (e) {
      toast(e.message, 'error');
    }
  };

  if (error && !data) {
    return <div className="card empty"><h3>Couldn’t find “{ticker(symbol)}”</h3><p>Try searching for the company name in the search bar.</p></div>;
  }

  const c = colorFor(ticker(symbol));
  const openOrders = (acct?.orders || []).filter((o) => o.status === 'OPEN');

  return (
    <div className="grid main-side">
      <div className="grid" style={{ alignContent: 'start' }}>
        <div className="card">
          <div className="between wrap" style={{ alignItems: 'flex-start' }}>
            <div className="row" style={{ gap: 14 }}>
              <div className="sym-logo" style={{ width: 48, height: 48, fontSize: 15, background: c + '22', color: c }}>{ticker(symbol).replace('^', '').slice(0, 2)}</div>
              <div>
                <div className="row" style={{ gap: 8 }}>
                  <h1 className="page-title" style={{ margin: 0 }}>{quote ? quote.name : ticker(symbol)}</h1>
                </div>
                <div className="row muted" style={{ gap: 8, fontSize: 13 }}>
                  <span className={`tag ${exch(symbol) === 'US' ? 'us' : 'in'}`}>{quote?.exchange || exch(symbol)}</span>
                  <span>{ticker(symbol)}</span>
                  {quote && <><i className={`dot ${quote.marketOpen ? 'live' : 'closed'}`} />{quote.marketOpen ? 'Market open' : 'Market closed'}</>}
                </div>
              </div>
            </div>
            {!isIndex && (
              <button className="btn sm" onClick={toggleStar} disabled={!acct}>{starred ? '★ Watching' : '☆ Watchlist'}</button>
            )}
          </div>

          <div style={{ margin: '18px 0 4px' }}>
            {quote ? (
              <>
                <span className="big num">{money(quote.price, currency)}</span>
                <span className={`num ${tone(rangeChange)}`} style={{ marginLeft: 12, fontWeight: 600, fontSize: 16 }}>
                  {rangeChange >= 0 ? '+' : ''}{num(rangeChange, 2, currency)} ({pct(rangePct)})
                </span>
                <span className="muted" style={{ marginLeft: 8 }}>{range === '1D' ? 'today' : `past ${range}`}</span>
                <div className="faint" style={{ fontSize: 12, marginTop: 4 }}>As of {dateTime(quote.time)}</div>
              </>
            ) : <Skeleton h={40} w={260} />}
          </div>

          <div className="between wrap" style={{ margin: '14px 0 8px' }}>
            <div className="tabs">
              {RANGES.map((r) => <button key={r} className={range === r ? 'on' : ''} onClick={() => setRange(r)}>{r}</button>)}
            </div>
          </div>
          {data && points.length > 1 ? (
            <StockChart points={points} up={(rangeChange ?? 0) >= 0} intraday={range === '1D' || range === '5D'} gmtoffset={data.gmtoffset} />
          ) : data ? (
            <div className="empty" style={{ height: 340, display: 'grid', placeItems: 'center' }}>No chart data for this range yet</div>
          ) : <Skeleton h={340} />}
        </div>

        {quote && (
          <div className="stats num">
            <div><div className="label">Open</div>{num(quote.open, 2, currency)}</div>
            <div><div className="label">Prev. close</div>{num(quote.prevClose, 2, currency)}</div>
            <div><div className="label">Day high</div>{num(quote.dayHigh, 2, currency)}</div>
            <div><div className="label">Day low</div>{num(quote.dayLow, 2, currency)}</div>
            <div><div className="label">52W high</div>{num(quote.high52, 2, currency)}</div>
            <div><div className="label">52W low</div>{num(quote.low52, 2, currency)}</div>
            <div><div className="label">Volume</div>{compact(quote.volume)}</div>
            <div><div className="label">Currency</div>{currency}</div>
          </div>
        )}

        {acct?.orders?.length > 0 && (
          <div className="card tight">
            <div className="card-h"><h3 className="card-t">Your orders in {ticker(symbol)}</h3></div>
            <div className="scroll-x" style={{ marginTop: 10 }}>
              <table className="t num">
                <thead><tr><th>Time</th><th>Side</th><th>Type</th><th>Qty</th><th>Price</th><th>Status</th><th></th></tr></thead>
                <tbody>
                  {acct.orders.slice(0, 15).map((o) => (
                    <tr key={o.id}>
                      <td className="muted">{dateTime(o.createdAt)}</td>
                      <td className={o.side === 'BUY' ? 'up' : 'down'} style={{ fontWeight: 600 }}>{o.side}</td>
                      <td>{o.type}</td>
                      <td>{o.qty}</td>
                      <td>{money(o.fillPrice || o.limitPrice || o.priceAtOrder, o.currency)}</td>
                      <td><span className={`status ${o.status}`}>{o.status}</span></td>
                      <td>{o.status === 'OPEN' && <button className="btn sm" onClick={() => cancel(o.id)}>Cancel</button>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <div className="grid" style={{ alignContent: 'start' }}>
        {isIndex ? (
          <div className="card muted">Indices and currency pairs can’t be traded directly. Search for a stock or ETF to place an order.</div>
        ) : quote ? (
          <OrderPanel quote={quote} account={acct} onDone={reload} />
        ) : <Skeleton h={380} />}

        {pos && quote && (
          <div className="card">
            <h3 className="card-t" style={{ marginBottom: 10 }}>Your position</h3>
            <div className="kv"><span>Shares</span><span className="num">{pos.qty}</span></div>
            <div className="kv"><span>Average cost</span><span className="num">{money(pos.avgPrice, currency)}</span></div>
            <div className="kv"><span>Invested</span><span className="num">{money(pos.avgPrice * pos.qty, currency)}</span></div>
            <div className="kv"><span>Current value</span><span className="num">{money(quote.price * pos.qty, currency)}</span></div>
            <div className="kv">
              <span>Total P&L</span>
              <span className={`num ${tone(quote.price - pos.avgPrice)}`}>
                {signedMoney((quote.price - pos.avgPrice) * pos.qty, currency)} ({pct(((quote.price - pos.avgPrice) / pos.avgPrice) * 100)})
              </span>
            </div>
            <div className="kv"><span>Today’s P&L</span><span className={`num ${tone(quote.change)}`}>{signedMoney(quote.change * pos.qty, currency)}</span></div>
            {pos.lots && (() => {
              const buyCharges = pos.lots.reduce((s, l) => s + (l.charges || 0), 0);
              const be = breakEvenPrice({ symbol, qty: pos.qty, totalCost: pos.avgPrice * pos.qty + buyCharges });
              return (
                <>
                  <div className="kv"><span>Buy charges paid</span><span className="num">{money(buyCharges, currency)}</span></div>
                  <div className="kv"><span title="Sell above this price to make a profit after all charges">Break-even price</span><span className="num">{money(be, currency)}</span></div>
                  <div className="kv"><span>Oldest lot bought</span><span className="num">{new Date(Math.min(...pos.lots.map((l) => l.at))).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span></div>
                </>
              );
            })()}
          </div>
        )}
        {openOrders.length > 0 && (
          <div className="card muted" style={{ fontSize: 13 }}>
            You have {openOrders.length} open limit order{openOrders.length > 1 ? 's' : ''} in {ticker(symbol)}.
          </div>
        )}
      </div>
    </div>
  );
}
