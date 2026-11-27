'use client';
import { useState } from 'react';
import Link from 'next/link';
import { usePoll, api, toast } from '@/lib/client';
import { money, signedMoney, tone, ticker, dateTime, timeAgo } from '@/lib/format';
import { Skeleton } from '@/components/ui';
import { BUY_TAGS, SELL_TAGS } from '@/lib/journal';

function Stat({ label, value, sub, cls }) {
  return (
    <div className="card stat-card">
      <div className="label">{label}</div>
      <div className={`mid num ${cls || ''}`}>{value}</div>
      {sub && <div className="faint" style={{ fontSize: 12 }}>{sub}</div>}
    </div>
  );
}

function JournalRow({ e, onSaved }) {
  const [edit, setEdit] = useState(false);
  const [tags, setTags] = useState(e.journal?.tags || []);
  const [note, setNote] = useState(e.journal?.note || '');
  const [reflection, setReflection] = useState(e.journal?.reflection || '');
  const [busy, setBusy] = useState(false);
  const list = e.side === 'BUY' ? BUY_TAGS : SELL_TAGS;
  const cur = e.currency;

  const save = async () => {
    setBusy(true);
    try {
      await api(`/api/orders/${e.id}`, { method: 'PATCH', body: { journal: { tags, note, reflection, confidence: e.journal?.confidence ?? null } } });
      toast('Journal saved', 'success');
      setEdit(false);
      onSaved();
    } catch (err) {
      toast(err.message, 'error');
    }
    setBusy(false);
  };

  return (
    <div className="journal-row">
      <div className="between wrap">
        <div className="row" style={{ gap: 10 }}>
          <span className={`side-badge ${e.side === 'BUY' ? 'up' : 'down'}`}>{e.side}</span>
          <Link href={`/stock/${encodeURIComponent(e.symbol)}`} style={{ fontWeight: 500 }}>{e.qty} × {ticker(e.symbol)}</Link>
          <span className="muted num">@ {money(e.price, cur)}</span>
          {e.realizedPnl != null && <span className={`num ${tone(e.realizedPnl)}`}>{signedMoney(e.realizedPnl, cur)}</span>}
        </div>
        <div className="row" style={{ gap: 10 }}>
          <span className="faint" style={{ fontSize: 12 }}>{dateTime(e.at)}</span>
          {!edit && <button className="btn sm ghost" onClick={() => setEdit(true)}>{e.journal ? 'Edit' : 'Add note'}</button>}
        </div>
      </div>
      {!edit && e.journal && (
        <div style={{ marginTop: 8 }}>
          {e.journal.tags?.length > 0 && <div className="chips">{e.journal.tags.map((t) => <span key={t} className="chip on static">{t}</span>)}</div>}
          {e.journal.note && <p className="jnote">“{e.journal.note}”</p>}
          {e.journal.confidence && <div className="faint" style={{ fontSize: 12 }}>Confidence {e.journal.confidence}/5</div>}
          {e.journal.reflection && <p className="jnote reflect"><b>Looking back:</b> {e.journal.reflection}</p>}
        </div>
      )}
      {!edit && !e.journal && <div className="faint" style={{ fontSize: 12.5, marginTop: 6 }}>No reason recorded.</div>}
      {edit && (
        <div style={{ marginTop: 10 }}>
          <div className="chips">
            {list.map((t) => (
              <button key={t} type="button" className={`chip ${tags.includes(t) ? 'on' : ''}`}
                onClick={() => setTags((x) => (x.includes(t) ? x.filter((y) => y !== t) : x.length < 5 ? [...x, t] : x))}>{t}</button>
            ))}
          </div>
          <textarea className="input textarea" rows={2} maxLength={500} placeholder="Why did you make this trade?" value={note} onChange={(ev) => setNote(ev.target.value)} />
          <textarea className="input textarea" rows={2} maxLength={500} placeholder="Looking back, what did you learn?" value={reflection} onChange={(ev) => setReflection(ev.target.value)} style={{ marginTop: 8 }} />
          <div className="row" style={{ marginTop: 10 }}>
            <button className="btn primary sm" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
            <button className="btn sm ghost" onClick={() => setEdit(false)}>Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function Coach() {
  const { data, reload } = usePoll('/api/coach', 0);
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState(null);
  const [filter, setFilter] = useState('ALL');
  const t = data?.stats?.totals;
  const shown = report || data?.report;
  const shownAt = report ? Date.now() : data?.reportAt;

  const generate = async () => {
    setBusy(true);
    try {
      const r = await api('/api/coach', { method: 'POST' });
      setReport(r.report);
    } catch (e) {
      toast(e.message, 'error');
    }
    setBusy(false);
  };

  const journal = (data?.journal || []).filter((e) => filter === 'ALL' || (filter === 'NOTE' ? !e.journal : e.side === filter));

  return (
    <>
      <div className="between wrap" style={{ marginBottom: 24 }}>
        <div>
          <h1 className="page-title">Coach</h1>
          <div className="muted">Learn from your own trades: your habits, your best setups and your mistakes.</div>
        </div>
      </div>

      {!data ? <Skeleton h={420} /> : (
        <>
          <div className="grid cols-4" style={{ marginBottom: 20 }}>
            <Stat label="Win rate" value={t.winRate != null ? `${t.winRate}%` : '—'} sub={`${t.wins} wins · ${t.losses} losses`} />
            <Stat label="Realised P&L (net)" value={signedMoney(t.netRealizedInr, 'INR')} cls={tone(t.netRealizedInr)} sub={`${t.closedTrades} closed trades`} />
            <Stat label="Avg win / avg loss" value={t.avgWinInr != null || t.avgLossInr != null ? `${t.avgWinInr != null ? money(t.avgWinInr, 'INR', 0) : '—'} / ${t.avgLossInr != null ? money(Math.abs(t.avgLossInr), 'INR', 0) : '—'}` : '—'} sub={t.profitFactor != null ? `Profit factor ${t.profitFactor}` : 'Profit factor needs a losing trade'} />
            <Stat label="Charges paid" value={money(t.chargesInr, 'INR')} sub={t.chargesPctOfProfit != null ? `${t.chargesPctOfProfit}% of gross profit` : `${t.orders} executed orders`} />
          </div>

          <div className="grid main-side" style={{ marginBottom: 20 }}>
            <div className="card">
              <div className="card-h">
                <h3 className="card-t">AI coach review</h3>
                <button className="btn primary sm" onClick={generate} disabled={busy || !t.orders}>{busy ? 'Analysing your trades…' : shown ? 'Refresh review' : 'Get AI review'}</button>
              </div>
              {!shown ? (
                <p className="muted" style={{ margin: 0 }}>
                  The coach reads your trade statistics and journal notes, then tells you what you're doing well, what's costing you money and what to try next.
                  {t.orders ? '' : ' Place a few trades first.'}
                </p>
              ) : (
                <div className="ai-report">
                  <p className="ai-headline">{shown.headline}</p>
                  {shown.strengths?.length > 0 && (<><div className="ai-h up">What you're doing well</div><ul>{shown.strengths.map((s, i) => <li key={i}>{s}</li>)}</ul></>)}
                  {shown.mistakes?.length > 0 && (<><div className="ai-h down">What's costing you</div><ul>{shown.mistakes.map((s, i) => <li key={i}>{s}</li>)}</ul></>)}
                  {shown.actions?.length > 0 && (<><div className="ai-h">Try this next</div><ol>{shown.actions.map((s, i) => <li key={i}>{s}</li>)}</ol></>)}
                  {shown.habit && <div className="notice" style={{ marginTop: 12 }}><b>Habit to build:</b> {shown.habit}</div>}
                  <div className="faint" style={{ fontSize: 11.5, marginTop: 12 }}>Generated {shownAt ? timeAgo(shownAt) : ''} from your own numbers. Educational only, not investment advice.</div>
                </div>
              )}
            </div>

            <div className="card">
              <h3 className="card-t" style={{ marginBottom: 12 }}>Patterns we spotted</h3>
              <div className="stack">
                {data.insights.map((i, k) => (
                  <div key={k} className={`insight ${i.type}`}>
                    <div className="insight-t">{i.title}</div>
                    <div className="muted" style={{ fontSize: 13 }}>{i.detail}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="grid cols-2" style={{ marginBottom: 20 }}>
            <div className="card">
              <h3 className="card-t" style={{ marginBottom: 12 }}>Holding time</h3>
              <div className="kv"><span>Average days holding winners</span><span className="num">{t.avgHoldWinDays ?? '—'}</span></div>
              <div className="kv"><span>Average days holding losers</span><span className="num">{t.avgHoldLossDays ?? '—'}</span></div>
              <div className="kv"><span>Loss-making exits within 3 days</span><span className="num">{data.stats.quickLossSells}</span></div>
              <div className="kv"><span>Most trades in one day</span><span className="num">{t.maxPerDay}</span></div>
              <div className="kv"><span>Times you averaged down</span><span className="num">{t.averagingDown}</span></div>
              <div className="kv"><span>Trades with a written reason</span><span className="num">{t.journaledPct != null ? `${Math.round(t.journaledPct)}%` : '—'}</span></div>
            </div>
            <div className="card tight">
              <div className="card-h"><h3 className="card-t">Results by reason for buying</h3></div>
              {data.stats.tags.length === 0 ? <div className="empty" style={{ padding: 28 }}>Close a trade to see which reasons make you money.</div> : (
                <table className="t num">
                  <thead><tr><th>Reason</th><th>Trades</th><th>Win rate</th><th>Net P&L</th></tr></thead>
                  <tbody>
                    {data.stats.tags.map((x) => (
                      <tr key={x.tag}>
                        <td>{x.tag}</td>
                        <td>{x.trades}</td>
                        <td>{Math.round((x.wins / x.trades) * 100)}%</td>
                        <td className={tone(x.pnlInr)}>{signedMoney(x.pnlInr, 'INR')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          <div className="card tight">
            <div className="card-h">
              <h3 className="card-t">Trade journal</h3>
              <div className="tabs">
                {[['ALL', 'All'], ['BUY', 'Buys'], ['SELL', 'Sells'], ['NOTE', 'Missing reason']].map(([k, l]) => (
                  <button key={k} className={filter === k ? 'on' : ''} onClick={() => setFilter(k)}>{l}</button>
                ))}
              </div>
            </div>
            <div style={{ padding: '4px 24px 12px' }}>
              {journal.length === 0 ? <div className="empty">Nothing here yet.</div> : journal.map((e) => <JournalRow key={e.id} e={e} onSaved={reload} />)}
            </div>
          </div>
        </>
      )}
    </>
  );
}
