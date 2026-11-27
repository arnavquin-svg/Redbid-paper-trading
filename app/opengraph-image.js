import { ImageResponse } from 'next/og';

export const alt = 'Redmark: paper trading for Indian and US stocks with real charges, tax P&L, an AI coach and leagues';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

// Social preview card shown when the link is shared on LinkedIn, X, WhatsApp etc.
export default function OgImage() {
  const pill = { border: '1px solid #2a2a30', borderRadius: 999, padding: '10px 22px', fontSize: 26, color: '#d4d4d8' };
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: 72, background: '#0a0a0b', color: '#fafafa', fontFamily: 'sans-serif' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, fontSize: 34, fontWeight: 700 }}>
          <div style={{ width: 52, height: 52, borderRadius: 12, background: '#c1121f', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 30, fontWeight: 700 }}>R</div>
          Redmark
          <div style={{ fontSize: 18, color: '#c9a961', border: '1px solid #4a3f28', borderRadius: 6, padding: '4px 10px', marginLeft: 6 }}>PAPER</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontSize: 72, fontWeight: 700, letterSpacing: -2, lineHeight: 1.05 }}>Practise investing like it's real.</div>
          <div style={{ fontSize: 72, fontWeight: 700, letterSpacing: -2, lineHeight: 1.05, color: '#8b8b93' }}>Without risking a rupee.</div>
        </div>
        <div style={{ display: 'flex', gap: 14 }}>
          <div style={pill}>NSE · BSE · US stocks</div>
          <div style={pill}>Real charges & tax P&L</div>
          <div style={pill}>AI coach</div>
          <div style={pill}>Leagues</div>
        </div>
      </div>
    ),
    size
  );
}
