'use client';
import { useEffect, useMemo, useState } from 'react';
import { api, toast } from '@/lib/client';
import { money, ticker } from '@/lib/format';
import { computeCharges, breakEvenPrice } from '@/lib/charges';
import { BUY_TAGS, SELL_TAGS } from '@/lib/journal';

export default function OrderPanel({ quote, account, onDone }) {
  const [side, setSide] = useState('BUY');
  const [type, setType] = useState('MARKET');
  const [qty, setQty] = useState('1');
  const [limit, setLimit] = useState('');
  const [busy, setBusy] = useState(false);
  const [showCharges, setShowCharges] = useState(false);
  const [tags, setTags] = useState([]);
  const [note, setNote] = useState('');
  const [confidence, setConfidence] = useState(null);
  const currency = quote.currency === 'INR' ? 'INR' : 'USD';

  useEffect(() => {
    if (!limit && quote?.price) setLimit(quote.price.toFixed(2));
  }, [quote?.price]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => setTags([]), [side]);

  const q = parseInt(qty, 10) || 0;
  const px = type === 'LIMIT' ? parseFloat(limit) || 0 : quote.price;
  const value = q * px;
  const charges = useMemo(
    () => (q > 0 && px > 0 ? computeCharges({ symbol: quote.symbol, side, qty: q, price: px, dpAlreadyCharged: false }) : null),
    [quote.symbol, side, q, px]
  );
  const total = charges ? (side === 'BUY' ? value + charges.total : value - charges.total) : 0;
  const breakEven = side === 'BUY' && charges ? breakEvenPrice({ symbol: quote.symbol, qty: q, totalCost: total }) : null;
  const cash = account?.available?.[currency] ?? 0;
  const owned = account?.available?.qty ?? 0;
  const maxBuy = useMemo(() => {
    if (!(px > 0)) return 0;
    const fits = (n) => n * px + computeCharges({ symbol: quote.symbol, side: 'BUY', qty: n, price: px }).total <= cash;
    let n = Math.max(0, Math.floor(cash / (px * 1.0015)));
    while (fits(n + 1)) n++;
    while (n > 0 && !fits(n)) n--;
    return n;
  }, [cash, px, quote.symbol]);
  const insufficient = side === 'BUY' ? total > cash : q > owned;
  const tagList = side === 'BUY' ? BUY_TAGS : SELL_TAGS;

  const toggleTag = (t) => setTags((x) => (x.includes(t) ? x.filter((y) => y !== t) : x.length < 5 ? [...x, t] : x));

  const submit = async () => {
    setBusy(true);
    try {
      const { order } = await api('/api/orders', {
        method: 'POST',
        body: {
          symbol: quote.symbol, side, type, qty: q, limitPrice: type === 'LIMIT' ? parseFloat(limit) : undefined,
          journal: { tags, note, confidence },
        },
      });
      toast(
        order.status === 'FILLED'
          ? `${side === 'BUY' ? 'Bought' : 'Sold'} ${order.qty} ${ticker(order.symbol)} @ ${money(order.fillPrice, currency)} · charges ${money(order.charges.total, currency)}`
          : `Limit order placed: ${side} ${order.qty} ${ticker(order.symbol)} @ ${money(order.limitPrice, currency)}`,
        'success'
      );
      setTags([]);
      setNote('');
      setConfidence(null);
      onDone?.();
    } catch (e) {
      toast(e.message, 'error');
    }
    setBusy(false);
  };

  return (
    <div className="card">
      <div className="side-toggle">
        <button className={`buy ${side === 'BUY' ? 'on' : ''}`} onClick={() => setSide('BUY')}>Buy</button>
        <button className={`sell ${side === 'SELL' ? 'on' : ''}`} onClick={() => setSide('SELL')}>Sell</button>
      </div>
      <div className="tabs" style={{ width: '100%', marginBottom: 16 }}>
        <button style={{ flex: 1 }} className={type === 'MARKET' ? 'on' : ''} onClick={() => setType('MARKET')}>Market</button>
        <button style={{ flex: 1 }} className={type === 'LIMIT' ? 'on' : ''} onClick={() => setType('LIMIT')}>Limit</button>
      </div>
      <label className="field">
        <span className="between">
          <span>Quantity</span>
          <span style={{ cursor: 'pointer', color: 'var(--text)' }} onClick={() => setQty(String(side === 'BUY' ? maxBuy : owned))}>
            Max {side === 'BUY' ? maxBuy : owned}
          </span>
        </span>
        <input className="input num" type="number" min="1" step="1" value={qty} onChange={(e) => setQty(e.target.value)} />
      </label>
      {type === 'LIMIT' && (
        <label className="field">
          <span>Limit price ({currency === 'INR' ? '₹' : '$'})</span>
          <input className="input num" type="number" min="0" step="0.05" value={limit} onChange={(e) => setLimit(e.target.value)} />
        </label>
      )}

      <div className="kv"><span>Order value</span><span className="num">{money(value, currency)}</span></div>
      <div className="kv">
        <span className="click-text" onClick={() => setShowCharges((s) => !s)}>Charges {showCharges ? '▴' : '▾'}</span>
        <span className="num">{charges ? money(charges.total, currency) : '—'}</span>
      </div>
      {showCharges && charges && (
        <div className="breakdown">
          {charges.items.filter((i) => i.amount > 0 || i.key === 'brokerage').map((i) => (
            <div key={i.key} className="kv"><span>{i.label}</span><span className="num">{money(i.amount, currency)}</span></div>
          ))}
          {side === 'SELL' && currency === 'INR' && <div className="faint" style={{ fontSize: 11.5 }}>DP charges apply once per stock per day.</div>}
        </div>
      )}
      <div className="kv"><span>{side === 'BUY' ? 'Total payable' : 'You receive'}</span><b className="num">{money(total, currency)}</b></div>
      {breakEven && (
        <div className="kv"><span title="Price you must sell at to get back exactly what you paid, after all charges">Break-even price</span><span className="num">{money(breakEven, currency)}</span></div>
      )}
      <div className="kv">
        <span>{side === 'BUY' ? 'Cash available' : 'Shares available'}</span>
        <span className="num">{side === 'BUY' ? money(cash, currency) : owned}</span>
      </div>

      <div className="journal-box">
        <div className="between" style={{ marginBottom: 8 }}>
          <span className="label">Why this trade? <span className="faint">(optional)</span></span>
        </div>
        <div className="chips">
          {tagList.map((t) => (
            <button key={t} type="button" className={`chip ${tags.includes(t) ? 'on' : ''}`} onClick={() => toggleTag(t)}>{t}</button>
          ))}
        </div>
        <textarea className="input textarea" rows={2} maxLength={500} placeholder={side === 'BUY' ? 'e.g. Q2 profit up 18%, buying for 1 year' : 'e.g. Hit my target of 10%'}
          value={note} onChange={(e) => setNote(e.target.value)} />
        <div className="between" style={{ marginTop: 8 }}>
          <span className="faint" style={{ fontSize: 12 }}>Confidence</span>
          <div className="row" style={{ gap: 4 }}>
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" className={`conf ${confidence === n ? 'on' : ''}`} onClick={() => setConfidence(confidence === n ? null : n)}>{n}</button>
            ))}
          </div>
        </div>
      </div>

      <button
        className={`btn block ${side === 'BUY' ? 'buy' : 'sell'}`}
        style={{ height: 46, marginTop: 16, fontSize: 15 }}
        disabled={busy || q < 1 || px <= 0 || insufficient}
        onClick={submit}
      >
        {busy ? 'Placing order…' : insufficient ? (side === 'BUY' ? 'Insufficient balance' : 'Not enough shares') : `${side === 'BUY' ? 'Buy' : 'Sell'} ${ticker(quote.symbol)}`}
      </button>
      <p className="faint" style={{ fontSize: 11.5, marginBottom: 0, marginTop: 12 }}>
        {type === 'MARKET'
          ? 'Market orders fill instantly at the latest traded price. Outside market hours they fill at the last close.'
          : 'Limit orders stay open until the live price reaches your limit, or until you cancel them.'}
        {' '}Charges follow a typical zero-brokerage broker's rate card.
      </p>
    </div>
  );
}
