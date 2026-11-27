'use client';
import LogoMark from '@/components/LogoMark';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import SearchBox from './SearchBox';
import { api, toast } from '@/lib/client';

const LINKS = [
  ['/dashboard', 'Portfolio'],
  ['/markets', 'Markets'],
  ['/orders', 'Orders'],
  ['/coach', 'Coach'],
  ['/leagues', 'Leagues'],
  ['/taxes', 'Tax P&L'],
];

export default function AppNav({ name, email }) {
  const path = usePathname();
  const [menu, setMenu] = useState(false);
  const [del, setDel] = useState(false);
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const close = (e) => ref.current && !ref.current.contains(e.target) && setMenu(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const logout = async () => {
    await api('/api/auth/logout', { method: 'POST' });
    window.location.href = '/login';
  };

  const reset = async () => {
    setMenu(false);
    if (!confirm('Reset your paper account? All holdings, orders and journal notes will be cleared and balances go back to ₹10,00,000 and $10,000. You will be disqualified from any running leagues.')) return;
    await api('/api/account/reset', { method: 'POST' });
    toast('Paper account reset', 'success');
    window.location.href = '/dashboard';
  };

  const deleteAccount = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api('/api/account/delete', { method: 'POST', body: { password: pw } });
      window.location.href = '/';
    } catch (err) {
      toast(err.message, 'error');
      setBusy(false);
    }
  };

  return (
    <>
      <nav className="nav">
        <div className="container nav-in">
          <Link href="/dashboard" className="logo">
            <LogoMark /> Redmark <span className="paper">PAPER</span>
          </Link>
          <div className="nav-links">
            {LINKS.map(([href, label]) => (
              <Link key={href} href={href} className={path.startsWith(href) ? 'active' : ''}>{label}</Link>
            ))}
          </div>
          <div className="nav-right">
            <SearchBox />
            <div style={{ position: 'relative' }} ref={ref}>
              <div className="avatar" onClick={() => setMenu((m) => !m)}>{(name || '?')[0].toUpperCase()}</div>
              {menu && (
                <div className="menu">
                  <div style={{ padding: '10px 12px' }}>
                    <div style={{ fontWeight: 700 }}>{name}</div>
                    <div className="muted" style={{ fontSize: 12 }}>{email}</div>
                  </div>
                  <div className="sep" style={{ margin: '4px 0' }} />
                  <Link href="/watchlist" onClick={() => setMenu(false)}>Watchlist</Link>
                  <button onClick={reset}>Reset paper account</button>
                  <button onClick={logout}>Log out</button>
                  <button onClick={() => { setMenu(false); setDel(true); }} style={{ color: 'var(--down)' }}>Delete account</button>
                </div>
              )}
            </div>
          </div>
        </div>
      </nav>
      {del && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 100, background: 'rgba(0,0,0,.6)', display: 'grid', placeItems: 'center', padding: 20 }} onMouseDown={(e) => e.target === e.currentTarget && !busy && setDel(false)}>
          <form className="card" style={{ width: '100%', maxWidth: 420 }} onSubmit={deleteAccount}>
            <h3 className="card-t" style={{ marginBottom: 8 }}>Delete your account?</h3>
            <p className="muted" style={{ fontSize: 13.5, marginTop: 0 }}>This permanently deletes your login, paper portfolio, orders, journal and league rankings. It can't be undone.</p>
            <label className="field"><span>Enter your password to confirm</span>
              <input className="input" type="password" autoComplete="current-password" required value={pw} onChange={(e) => setPw(e.target.value)} autoFocus />
            </label>
            <div className="row" style={{ justifyContent: 'flex-end' }}>
              <button type="button" className="btn ghost" onClick={() => setDel(false)} disabled={busy}>Cancel</button>
              <button className="btn sell" disabled={busy || !pw}>{busy ? 'Deleting…' : 'Delete permanently'}</button>
            </div>
          </form>
        </div>
      )}
      <div className="mobile-tabs">
        {LINKS.map(([href, label]) => (
          <Link key={href} href={href} className={path.startsWith(href) ? 'active' : ''}>{label}</Link>
        ))}
      </div>
    </>
  );
}
