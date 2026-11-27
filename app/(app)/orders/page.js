'use client';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { usePoll, api, toast } from '@/lib/client';
import { money, signedMoney, tone, dateTime } from '@/lib/format';
import { SymbolCell, Skeleton } from '@/components/ui';

const FILTERS = [['ALL', 'All'], ['OPEN', 'Open'], ['FILLED', 'Executed'], ['CANCELLED', 'Cancelled'], ['REJECTED', 'Rejected']];

export default function Orders() {
  const { data, reload } = usePoll('/api/orders', 30000);
  const [filter, setFilter] = useState('ALL');
  const orders = useMemo(() => (data?.orders || []).filter((o) => filter === 'ALL' || o.status === filter), [data, filter]);

  const cancel = async (id) => {
    try {
      await api(`/api/orders/${id}`, { method: 'DELETE' });
      toast('Order cancelled', 'success');
      reload();
    } catch (e) {
      toast(e.message, 'error');
    }
  };

  const stats = useMemo(() => {
    const all = data?.orders || [];
    return {
      total: all.length,
      open: all.filter((o) => o.status === 'OPEN').length,
      filled: all.filter((o) => o.status === 'FILLED').length,
    };
  }, [data]);

  return (
    <>
      <div className="between wrap" style={{ marginBottom: 20 }}>
        <div>
          <h1 className="page-title">Orders</h1>
          <div className="muted">{stats.total} orders · {stats.filled} executed · {stats.open} open</div>
        </div>
        <div className="tabs">
          {FILTERS.map(([k, l]) => <button key={k} className={filter === k ? 'on' : ''} onClick={() => setFilter(k)}>{l}</button>)}
        </div>
      </div>
      <div className="card tight">
        <div className="scroll-x">
          {!data ? (
            <div style={{ padding: 20 }} className="stack">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} h={36} />)}</div>
          ) : orders.length === 0 ? (
            <div className="empty">No orders here yet. <Link href="/markets" style={{ color: 'var(--brand-2)' }}>Find a stock to trade</Link>.</div>
          ) : (
            <table className="t num">
              <thead>
                <tr><th>Stock</th><th>Placed</th><th>Side</th><th>Type</th><th>Qty</th><th>Limit</th><th>Fill price</th><th>Amount</th><th>Charges</th><th>Realised P&L</th><th>Status</th><th></th></tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td><Link href={`/stock/${encodeURIComponent(o.symbol)}`}><SymbolCell symbol={o.symbol} name={o.name} /></Link></td>
                    <td className="muted">{dateTime(o.createdAt)}</td>
                    <td className={o.side === 'BUY' ? 'up' : 'down'} style={{ fontWeight: 700 }}>{o.side}</td>
                    <td>{o.type}</td>
                    <td>{o.qty}</td>
                    <td>{o.limitPrice ? money(o.limitPrice, o.currency) : '—'}</td>
                    <td>{o.fillPrice ? money(o.fillPrice, o.currency) : '—'}</td>
                    <td>{o.amount ? money(o.amount, o.currency) : '—'}</td>
                    <td className="muted">{o.charges ? money(o.charges.total, o.currency) : '—'}</td>
                    <td className={o.realizedPnl != null ? tone(o.realizedPnl) : 'faint'}>{o.realizedPnl != null ? signedMoney(o.realizedPnl, o.currency) : '—'}</td>
                    <td title={o.reason || ''}><span className={`status ${o.status}`}>{o.status}</span></td>
                    <td>{o.status === 'OPEN' && <button className="btn sm" onClick={() => cancel(o.id)}>Cancel</button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
      {orders.some((o) => o.status === 'REJECTED') && (
        <p className="faint" style={{ fontSize: 12 }}>Hover over a rejected order to see why. Most rejections are due to insufficient cash or shares when the order was due to fill.</p>
      )}
    </>
  );
}
