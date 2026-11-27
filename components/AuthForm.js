'use client';
import LogoMark from '@/components/LogoMark';
import Link from 'next/link';
import { useState } from 'react';
import { api } from '@/lib/client';

export default function AuthForm({ mode }) {
  const signup = mode === 'signup';
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api(`/api/auth/${mode}`, { method: 'POST', body: form });
      const next = new URLSearchParams(window.location.search).get('next');
      window.location.href = next && next.startsWith('/') ? next : '/dashboard';
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <Link href="/" className="logo" style={{ justifyContent: 'center', marginBottom: 24 }}>
          <LogoMark /> Redmark <span className="paper">PAPER</span>
        </Link>
        <div className="card" style={{ padding: 28 }}>
          <h1 className="page-title" style={{ fontSize: 22 }}>{signup ? 'Create your paper account' : 'Welcome back'}</h1>
          <p className="muted" style={{ marginTop: 0, marginBottom: 22 }}>
            {signup ? 'Start with ₹10,00,000 and $10,000 in virtual money.' : 'Log in to your paper trading account.'}
          </p>
          {error && <div className="error">{error}</div>}
          <form onSubmit={submit}>
            {signup && (
              <label className="field"><span>Full name</span>
                <input className="input" value={form.name} onChange={set('name')} required autoComplete="name" />
              </label>
            )}
            <label className="field"><span>Email</span>
              <input className="input" type="email" value={form.email} onChange={set('email')} required autoComplete="email" />
            </label>
            <label className="field"><span>Password</span>
              <input className="input" type="password" value={form.password} onChange={set('password')} required minLength={signup ? 8 : 1}
                autoComplete={signup ? 'new-password' : 'current-password'} maxLength={72} placeholder={signup ? '8+ characters, with a letter and a number' : ''} />
            </label>
            <button className="btn primary block" style={{ height: 46, marginTop: 6 }} disabled={busy}>
              {busy ? 'Please wait…' : signup ? 'Create account' : 'Log in'}
            </button>
          </form>
        </div>
        <p className="muted" style={{ textAlign: 'center', marginTop: 18 }}>
          {signup ? 'Already have an account? ' : "Don't have an account? "}
          <Link href={signup ? '/login' : '/signup'} style={{ color: 'var(--brand-2)', fontWeight: 600 }}>{signup ? 'Log in' : 'Sign up free'}</Link>
        </p>
        <p className="faint" style={{ textAlign: 'center', fontSize: 12 }}>Simulated trading with virtual money. No real funds involved. <Link href="/privacy" className="link">Privacy &amp; safety</Link></p>
      </div>
    </div>
  );
}
