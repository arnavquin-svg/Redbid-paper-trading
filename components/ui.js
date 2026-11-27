'use client';
import { useEffect, useState } from 'react';
import { ticker, exch, tone, pct } from '@/lib/format';

// Restrained greyscale ramp with a single accent, used for allocation slices.
export const RAMP = ['#6e9bff', '#ededef', '#b4b4bb', '#85858d', '#5f5f67', '#46464d'];
export function colorFor() {
  return '#8b8b93';
}

export function SymbolCell({ symbol, name }) {
  const t = ticker(symbol);
  const c = colorFor(t);
  const e = exch(symbol);
  return (
    <div className="sym">
      <div className="sym-logo" style={{ background: c + '22', color: c }}>{t.replace('^', '').slice(0, 2)}</div>
      <div style={{ minWidth: 0 }}>
        <div className="sym-name row" style={{ gap: 6 }}>
          {t} <span className={`tag ${e === 'US' ? 'us' : 'in'}`}>{e === 'US' ? 'US' : e}</span>
        </div>
        <div className="sym-sub">{name || ''}</div>
      </div>
    </div>
  );
}

export function Change({ value, pill }) {
  return <span className={`${pill ? 'pill ' : ''}${tone(value)} num`}>{pct(value)}</span>;
}

export function Sparkline({ data, width = 90, height = 30, up }) {
  if (!data || data.length < 2) return <svg width={width} height={height} />;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = max - min || 1;
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * width},${height - ((v - min) / span) * (height - 4) - 2}`).join(' ');
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      <polyline points={pts} fill="none" stroke={up ? 'var(--up)' : 'var(--down)'} strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  );
}

export function Skeleton({ h = 16, w = '100%', style }) {
  return <div className="sk" style={{ height: h, width: w, ...style }} />;
}

export function Toaster() {
  const [items, setItems] = useState([]);
  useEffect(() => {
    const on = (e) => {
      const id = Math.random();
      setItems((x) => [...x, { id, ...e.detail }]);
      setTimeout(() => setItems((x) => x.filter((i) => i.id !== id)), 4500);
    };
    window.addEventListener('bp-toast', on);
    return () => window.removeEventListener('bp-toast', on);
  }, []);
  return (
    <div className="toasts">
      {items.map((t) => (
        <div key={t.id} className={`toast ${t.kind}`}>{t.message}</div>
      ))}
    </div>
  );
}

export function Donut({ slices, size = 172, thickness = 10, center }) {
  const total = slices.reduce((s, x) => s + x.value, 0);
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--panel-2)" strokeWidth={thickness} />
      {total > 0 &&
        slices.map((s, i) => {
          const len = (s.value / total) * c;
          const el = (
            <circle key={i} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={s.color} strokeWidth={thickness}
              strokeDasharray={`${Math.max(len - 3, 0.5)} ${c}`} strokeLinecap="butt" strokeDashoffset={-offset}
              transform={`rotate(-90 ${size / 2} ${size / 2})`} />
          );
          offset += len;
          return el;
        })}
      {center && (
        <text x="50%" y="50%" textAnchor="middle" dominantBaseline="central" fill="var(--muted)" fontSize="13" fontWeight="500">{center}</text>
      )}
    </svg>
  );
}
