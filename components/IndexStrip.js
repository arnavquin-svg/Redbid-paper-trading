'use client';
import { usePoll } from '@/lib/client';
import { INDICES } from '@/lib/universe';
import { num, pct, tone } from '@/lib/format';

export default function IndexStrip() {
  const { data } = usePoll(`/api/quote?symbols=${encodeURIComponent(INDICES.map((i) => i.symbol).join(','))}`, 20000);
  return (
    <div className="strip">
      <div className="container strip-in num">
        {INDICES.map((i) => {
          const q = data?.quotes?.[i.symbol];
          return (
            <div key={i.symbol} className="strip-item">
              <b>{i.name}</b>
              <span>{q ? num(q.price, 2, i.market === 'US' ? 'USD' : 'INR') : '—'}</span>
              {q && <span className={tone(q.changePct)}>{pct(q.changePct)}</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
