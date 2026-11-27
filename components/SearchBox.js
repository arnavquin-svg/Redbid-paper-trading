'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/client';
import { ticker } from '@/lib/format';

export default function SearchBox() {
  const router = useRouter();
  const [q, setQ] = useState('');
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);
  const [sel, setSel] = useState(0);
  const [loading, setLoading] = useState(false);
  const box = useRef(null);

  useEffect(() => {
    if (!q.trim()) return setResults([]);
    setLoading(true);
    const t = setTimeout(async () => {
      try {
        const d = await api(`/api/search?q=${encodeURIComponent(q)}`);
        setResults(d.results);
        setSel(0);
      } catch {
        setResults([]);
      }
      setLoading(false);
    }, 250);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    const close = (e) => box.current && !box.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const go = (s) => {
    setOpen(false);
    setQ('');
    router.push(`/stock/${encodeURIComponent(s.symbol)}`);
  };

  return (
    <div className="search" ref={box}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
      <input
        className="input"
        placeholder="Search stocks — Reliance, TCS, Apple, NVDA…"
        value={q}
        onChange={(e) => { setQ(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') setSel((s) => Math.min(s + 1, results.length - 1));
          if (e.key === 'ArrowUp') setSel((s) => Math.max(s - 1, 0));
          if (e.key === 'Enter' && results[sel]) go(results[sel]);
          if (e.key === 'Escape') setOpen(false);
        }}
      />
      {open && q.trim() && (
        <div className="search-results">
          {loading && !results.length && <div className="muted" style={{ padding: 10 }}>Searching…</div>}
          {!loading && !results.length && <div className="muted" style={{ padding: 10 }}>No Indian or US stocks found</div>}
          {results.map((r, i) => (
            <div key={r.symbol} className={`search-item ${i === sel ? 'sel' : ''}`} onMouseEnter={() => setSel(i)} onMouseDown={() => go(r)}>
              <span className={`tag ${r.market === 'IN' ? 'in' : 'us'}`}>{r.exchange}</span>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 600 }}>{ticker(r.symbol)}</div>
                <div className="sym-sub">{r.name}</div>
              </div>
              {r.type === 'ETF' && <span className="tag" style={{ marginLeft: 'auto' }}>ETF</span>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
