'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { usePoll, api, toast } from '@/lib/client';
import { money, num, tone, compact, cur } from '@/lib/format';
import { SymbolCell, Change, Sparkline, Skeleton } from '@/components/ui';

export default function Watchlist() {
  const router = useRouter();
  const { data: acct, reload } = usePoll('/api/orders', 0);
  const list = acct?.watchlist || [];
  const { data } = usePoll(list.length ? `/api/quote?symbols=${encodeURIComponent(list.join(','))}` : null, 20000);

  const remove = async (e, symbol) => {
    e.stopPropagation();
    await api('/api/watchlist', { method: 'POST', body: { symbol } });
    toast('Removed from watchlist', 'success');
    reload();
  };

  return (
    <>
      <div style={{ marginBottom: 20 }}>
        <h1 className="page-title">Watchlist</h1>
        <div className="muted">Stocks you’re tracking. Open a stock and tap ☆ Watchlist to add it here.</div>
      </div>
      <div className="card tight">
        <div className="scroll-x">
          {!acct ? (
            <div style={{ padding: 20 }} className="stack">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} h={36} />)}</div>
          ) : list.length === 0 ? (
            <div className="empty">Your watchlist is empty. <Link href="/markets" style={{ color: 'var(--brand-2)' }}>Browse markets</Link></div>
          ) : (
            <table className="t num">
              <thead><tr><th>Stock</th><th>Price</th><th>Change</th><th>Today</th><th>Day range</th><th>52W high</th><th>Volume</th><th></th></tr></thead>
              <tbody>
                {list.map((s) => {
                  const q = data?.quotes?.[s];
                  const c = cur(s);
                  return (
                    <tr key={s} className="click" onClick={() => router.push(`/stock/${encodeURIComponent(s)}`)}>
                      <td><SymbolCell symbol={s} name={q?.shortName} /></td>
                      <td style={{ fontWeight: 600 }}>{q ? money(q.price, c) : '—'}</td>
                      <td>{q ? <><div className={tone(q.change)}>{q.change >= 0 ? '+' : ''}{num(q.change, 2, c)}</div><Change value={q.changePct} /></> : '—'}</td>
                      <td><Sparkline data={q?.spark} up={q?.change >= 0} /></td>
                      <td className="muted">{q ? `${num(q.dayLow, 2, c)} – ${num(q.dayHigh, 2, c)}` : '—'}</td>
                      <td className="muted">{q ? num(q.high52, 2, c) : '—'}</td>
                      <td className="muted">{q ? compact(q.volume) : '—'}</td>
                      <td><button className="btn sm ghost" onClick={(e) => remove(e, s)}>Remove</button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </>
  );
}
