'use client';
import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { usePoll, api, toast } from '@/lib/client';
import { money, pct, tone, timeAgo } from '@/lib/format';
import { Skeleton } from '@/components/ui';

function endsText(endsAt, final) {
  if (final) return 'Final standings';
  if (!endsAt) return 'No end date';
  const ms = endsAt - Date.now();
  if (ms <= 0) return 'Ending now';
  const d = Math.floor(ms / 86400000);
  const h = Math.floor((ms % 86400000) / 3600000);
  return d > 0 ? `Ends in ${d}d ${h}h` : `Ends in ${h}h`;
}

export default function LeaguePage() {
  const code = String(useParams().code || '').toUpperCase();
  const router = useRouter();
  const { data, error, reload } = usePoll(`/api/leagues/${code}`, 60000);
  const [busy, setBusy] = useState(false);

  const join = async () => {
    setBusy(true);
    try {
      await api('/api/leagues/join', { method: 'POST', body: { code } });
      toast('You joined the league', 'success');
      await reload();
    } catch (e) {
      toast(e.message, 'error');
    }
    setBusy(false);
  };

  const leave = async () => {
    if (!confirm('Leave this league? Your ranking will be removed.')) return;
    await api(`/api/leagues/${code}`, { method: 'DELETE' });
    toast('You left the league', 'success');
    router.push('/leagues');
  };

  const share = async () => {
    const url = `${window.location.origin}/leagues/${code}`;
    const text = `Join my Redmark paper-trading league "${data.league.name}". Code ${code}: ${url}`;
    try {
      if (navigator.share) await navigator.share({ text });
      else {
        await navigator.clipboard.writeText(text);
        toast('Invite copied to clipboard', 'success');
      }
    } catch { /* cancelled */ }
  };

  if (error && !data) return <div className="card empty">{error} · <Link href="/leagues" className="link">Back to leagues</Link></div>;
  if (!data) return <Skeleton h={420} />;
  const { league, rows } = data;
  const leader = rows.find((r) => r.rank === 1);
  const me = rows.find((r) => r.isMe);

  return (
    <>
      <Link href="/leagues" className="muted" style={{ fontSize: 13 }}>← Leagues</Link>
      <div className="between wrap" style={{ margin: '12px 0 24px' }}>
        <div>
          <h1 className="page-title">{league.name}</h1>
          <div className="muted">{league.description || `${league.memberCount} members`}</div>
        </div>
        <div className="row wrap">
          <span className="code-pill num">{code}</span>
          {data.isMember ? (
            <>
              <button className="btn primary" onClick={share}>Invite friends</button>
              <button className="btn ghost" onClick={leave}>Leave</button>
            </>
          ) : !data.final && <button className="btn primary" onClick={join} disabled={busy}>{busy ? 'Joining…' : 'Join this league'}</button>}
        </div>
      </div>

      <div className="grid cols-4" style={{ marginBottom: 20 }}>
        <div className="card stat-card"><div className="label">Status</div><div className="mid">{endsText(league.endsAt, data.final)}</div></div>
        <div className="card stat-card"><div className="label">Members</div><div className="mid num">{league.memberCount}</div></div>
        <div className="card stat-card"><div className="label">Leader</div><div className="mid" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{leader ? leader.name : '—'}</div>{leader && <div className={`num ${tone(leader.returnPct)}`} style={{ fontSize: 13 }}>{pct(leader.returnPct)}</div>}</div>
        <div className="card stat-card"><div className="label">Your rank</div><div className="mid num">{me ? (me.rank ? `#${me.rank}` : 'Disqualified') : '—'}</div>{me?.returnPct != null && <div className={`num ${tone(me.returnPct)}`} style={{ fontSize: 13 }}>{pct(me.returnPct)}</div>}</div>
      </div>

      <div className="card tight">
        <div className="card-h">
          <h3 className="card-t">Leaderboard</h3>
          <span className="faint" style={{ fontSize: 12 }}>{data.final ? 'Frozen' : `Live · updated ${timeAgo(data.at)}`}</span>
        </div>
        <div className="scroll-x" style={{ marginTop: 6 }}>
          <table className="t num">
            <thead><tr><th>#</th><th style={{ textAlign: 'left' }}>Trader</th><th>Return</th><th>Portfolio now</th><th>Trades</th><th>Joined</th></tr></thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i} className={r.isMe ? 'me-row' : ''}>
                  <td>{r.rank ? <span className={`rank r${r.rank}`}>{r.rank}</span> : <span className="faint">—</span>}</td>
                  <td style={{ textAlign: 'left' }}>{r.name}{r.isMe && <span className="tag" style={{ marginLeft: 8 }}>You</span>}{r.disqualified && <span className="tag" style={{ marginLeft: 8 }}>Reset account</span>}</td>
                  <td className={r.returnPct != null ? tone(r.returnPct) : 'faint'}>{r.returnPct != null ? pct(r.returnPct) : '—'}</td>
                  <td>{money(r.netWorthInr, 'INR', 0)}</td>
                  <td>{r.trades}</td>
                  <td className="muted">{new Date(r.joinedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <p className="faint" style={{ fontSize: 12, marginTop: 12 }}>
        Return = change in total portfolio value (Indian + US, in rupees at the live USD/INR rate) since joining. Everyone starts from their own value on join day, so it's fair regardless of account size.
      </p>
    </>
  );
}
