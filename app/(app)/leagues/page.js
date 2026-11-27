'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { usePoll, api, toast } from '@/lib/client';
import { Skeleton } from '@/components/ui';

const DURATIONS = [['1w', '1 week'], ['2w', '2 weeks'], ['1m', '1 month'], ['3m', '3 months'], ['none', 'No end date']];

function endsLabel(endsAt) {
  if (!endsAt) return 'No end date';
  const ms = endsAt - Date.now();
  if (ms <= 0) return 'Ended';
  const d = Math.floor(ms / 86400000);
  const h = Math.floor((ms % 86400000) / 3600000);
  return d > 0 ? `Ends in ${d}d ${h}h` : `Ends in ${h}h`;
}

export default function Leagues() {
  const router = useRouter();
  const { data } = usePoll('/api/leagues', 0);
  const [form, setForm] = useState({ name: '', description: '', duration: '1m' });
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState('');

  const create = async (e) => {
    e.preventDefault();
    setBusy('create');
    try {
      const { league } = await api('/api/leagues', { method: 'POST', body: form });
      toast(`League created. Code: ${league.code}`, 'success');
      router.push(`/leagues/${league.code}`);
    } catch (err) {
      toast(err.message, 'error');
      setBusy('');
    }
  };

  const join = async (e) => {
    e.preventDefault();
    setBusy('join');
    try {
      const { league } = await api('/api/leagues/join', { method: 'POST', body: { code } });
      toast(`Joined ${league.name}`, 'success');
      router.push(`/leagues/${league.code}`);
    } catch (err) {
      toast(err.message, 'error');
      setBusy('');
    }
  };

  return (
    <>
      <div style={{ marginBottom: 24 }}>
        <h1 className="page-title">Leagues</h1>
        <div className="muted">Compete with friends, classmates or your college club. Everyone is ranked on % return from the day they join.</div>
      </div>

      <div className="grid cols-2" style={{ marginBottom: 20 }}>
        <form className="card" onSubmit={create}>
          <h3 className="card-t" style={{ marginBottom: 16 }}>Create a league</h3>
          <label className="field"><span>League name</span>
            <input className="input" required minLength={3} maxLength={40} placeholder="e.g. Newton School Trading League" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </label>
          <label className="field"><span>Description <span className="faint">(optional)</span></span>
            <input className="input" maxLength={140} placeholder="e.g. Batch of 2030 · winner gets treated to chai" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </label>
          <label className="field"><span>Duration</span>
            <select className="input select" value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })}>
              {DURATIONS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
          </label>
          <button className="btn primary block" disabled={busy === 'create'}>{busy === 'create' ? 'Creating…' : 'Create league'}</button>
        </form>

        <div className="grid" style={{ alignContent: 'start' }}>
          <form className="card" onSubmit={join}>
            <h3 className="card-t" style={{ marginBottom: 16 }}>Join with a code</h3>
            <div className="row">
              <input className="input num code-input" required maxLength={6} placeholder="ABC123" value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} />
              <button className="btn primary" style={{ height: 44 }} disabled={busy === 'join' || code.length !== 6}>{busy === 'join' ? 'Joining…' : 'Join'}</button>
            </div>
          </form>
          <div className="card">
            <h3 className="card-t" style={{ marginBottom: 10 }}>How leagues work</h3>
            <ul className="rules">
              <li>Your starting point is your portfolio value on the day you join, so it doesn't matter who has more money or joined first.</li>
              <li>Trade normally from your account. Every trade counts towards every league you're in.</li>
              <li>Resetting your paper account disqualifies you from leagues that are still running.</li>
              <li>When a league ends, the final standings are frozen.</li>
            </ul>
          </div>
        </div>
      </div>

      <div className="card tight">
        <div className="card-h"><h3 className="card-t">Your leagues</h3></div>
        {!data ? <div style={{ padding: 24 }}><Skeleton h={60} /></div> : data.leagues.length === 0 ? (
          <div className="empty">You're not in any league yet. Create one and share the code with your friends.</div>
        ) : (
          <table className="t">
            <thead><tr><th>League</th><th>Code</th><th>Members</th><th>Status</th></tr></thead>
            <tbody>
              {data.leagues.map((l) => (
                <tr key={l.code} className="click" onClick={() => router.push(`/leagues/${l.code}`)}>
                  <td><div style={{ fontWeight: 500 }}>{l.name}</div>{l.description && <div className="sym-sub" style={{ maxWidth: 360 }}>{l.description}</div>}</td>
                  <td className="num">{l.code}</td>
                  <td className="num">{l.memberCount}</td>
                  <td className="muted">{endsLabel(l.endsAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <p className="faint" style={{ fontSize: 12, marginTop: 12 }}>Leagues are just for fun and learning. There are no entry fees or prizes.</p>
      <Link href="/markets" className="link" style={{ fontSize: 13 }}>Find stocks to trade →</Link>
    </>
  );
}
