import { notFound } from 'next/navigation';
import { getSession } from '@/lib/session';
import { isAdmin } from '@/lib/admin';
import { adminStats } from '@/lib/db';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Admin · Redbid', robots: { index: false, follow: false } };

const fmt = (d) => new Date(d).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

function Stat({ label, value, sub }) {
  return (
    <div className="card stat-card">
      <div className="label">{label}</div>
      <div className="mid num">{value}</div>
      {sub && <div className="faint" style={{ fontSize: 12 }}>{sub}</div>}
    </div>
  );
}

function Bars({ rows, field }) {
  const max = Math.max(1, ...rows.map((r) => r[field]));
  if (!rows.length) return <div className="faint">No data yet.</div>;
  return (
    <div className="stack">
      {rows.map((r) => (
        <div key={r.day} className="row" style={{ gap: 12, fontSize: 13 }}>
          <span className="muted num" style={{ width: 92 }}>{r.day}</span>
          <div style={{ flex: 1, height: 8, background: 'var(--panel-2)', borderRadius: 4 }}>
            <div style={{ width: `${(r[field] / max) * 100}%`, height: 8, background: 'var(--text)', borderRadius: 4 }} />
          </div>
          <span className="num" style={{ width: 40, textAlign: 'right' }}>{r[field]}</span>
        </div>
      ))}
    </div>
  );
}

export default async function AdminPage() {
  const session = await getSession();
  if (!isAdmin(session)) notFound();
  const { totals: t, daily, tradesDaily, recent, leagues } = await adminStats();
  return (
    <>
      <h1 className="page-title">Admin</h1>
      <p className="muted" style={{ marginTop: 0 }}>Only visible to you. Accounts created before the database move appear here after their first login.</p>
      <div className="grid cols-4" style={{ margin: '20px 0' }}>
        <Stat label="Total users" value={t.users} sub={`+${t.users_24h} today · +${t.users_7d} this week`} />
        <Stat label="Active users" value={t.active_24h} sub={`${t.active_7d} in the last 7 days`} />
        <Stat label="Orders placed" value={t.orders} sub={`${t.traders} users have traded`} />
        <Stat label="Leagues" value={t.leagues} />
      </div>
      <div className="grid cols-2" style={{ marginBottom: 20 }}>
        <div className="card"><div className="card-h"><h3 className="card-t">Sign-ups per day (30 days)</h3></div><Bars rows={daily} field="signups" /></div>
        <div className="card"><div className="card-h"><h3 className="card-t">Orders per day (14 days)</h3></div><Bars rows={tradesDaily} field="orders" /></div>
      </div>
      <div className="card tight" style={{ marginBottom: 20 }}>
        <div className="card-h"><h3 className="card-t">Newest users</h3><span className="faint" style={{ fontSize: 12 }}>Last 50</span></div>
        <div className="scroll-x" style={{ marginTop: 6 }}>
          <table className="t">
            <thead><tr><th>Name</th><th style={{ textAlign: 'left' }}>Email</th><th>Joined</th></tr></thead>
            <tbody>{recent.map((u, i) => (<tr key={i}><td>{u.name}</td><td style={{ textAlign: 'left' }} className="muted">{u.email}</td><td className="muted">{fmt(u.created_at)}</td></tr>))}</tbody>
          </table>
        </div>
      </div>
      <div className="card tight">
        <div className="card-h"><h3 className="card-t">Leagues</h3></div>
        <div className="scroll-x" style={{ marginTop: 6 }}>
          <table className="t">
            <thead><tr><th>Name</th><th>Code</th><th>Members</th><th>Created</th></tr></thead>
            <tbody>{leagues.map((l) => (<tr key={l.key}><td>{l.name}</td><td className="num">{l.key.replace('leagues/', '').replace('.json', '')}</td><td className="num">{l.members}</td><td className="muted">{fmt(l.created_at)}</td></tr>))}</tbody>
          </table>
        </div>
      </div>
    </>
  );
}
