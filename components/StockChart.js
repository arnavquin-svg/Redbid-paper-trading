'use client';
import { useEffect, useRef, useState } from 'react';

const UP = '#3ecf8e';
const DOWN = '#f2555a';

// Price chart with a Candles / Line toggle. Candles are the default; the choice is remembered per browser.
export default function StockChart({ points, up, intraday, gmtoffset = 0, height = 340 }) {
  const el = useRef(null);
  const [mode, setMode] = useState('candles');

  useEffect(() => {
    try { const saved = localStorage.getItem('chartMode'); if (saved === 'line' || saved === 'candles') setMode(saved); } catch {}
  }, []);

  const choose = (m) => {
    setMode(m);
    try { localStorage.setItem('chartMode', m); } catch {}
  };

  useEffect(() => {
    let chart;
    let ro;
    let cancelled = false;
    import('lightweight-charts').then(({ createChart, ColorType, CrosshairMode }) => {
      if (cancelled || !el.current) return;
      chart = createChart(el.current, {
        width: el.current.clientWidth,
        height,
        layout: { background: { type: ColorType.Solid, color: 'transparent' }, textColor: '#7d869a', fontFamily: 'Geist, Inter, system-ui, sans-serif' },
        grid: { vertLines: { visible: false }, horzLines: { color: 'rgba(255,255,255,0.04)' } },
        rightPriceScale: { borderVisible: false, scaleMargins: { top: 0.1, bottom: 0.22 } },
        timeScale: { borderVisible: false, timeVisible: intraday, secondsVisible: false, rightOffset: 2 },
        crosshair: { mode: mode === 'candles' ? CrosshairMode.Normal : CrosshairMode.Magnet },
        handleScroll: false,
        handleScale: false,
      });

      const seen = new Set();
      const clean = points
        .filter((p) => p && Number.isFinite(p.close) && !seen.has(p.time) && seen.add(p.time))
        .sort((a, b) => a.time - b.time);

      if (mode === 'candles') {
        const candles = chart.addCandlestickSeries({
          upColor: UP, downColor: DOWN, borderUpColor: UP, borderDownColor: DOWN, wickUpColor: UP, wickDownColor: DOWN,
          priceLineVisible: false,
        });
        candles.setData(clean.map((p) => {
          const open = Number.isFinite(p.open) ? p.open : p.close;
          const high = Math.max(Number.isFinite(p.high) ? p.high : p.close, open, p.close);
          const low = Math.min(Number.isFinite(p.low) ? p.low : p.close, open, p.close);
          return { time: p.time + gmtoffset, open, high, low, close: p.close };
        }));
      } else {
        const color = up ? UP : DOWN;
        const area = chart.addAreaSeries({
          lineColor: color, topColor: color + '28', bottomColor: color + '00', lineWidth: 2, priceLineVisible: false,
        });
        area.setData(clean.map((p) => ({ time: p.time + gmtoffset, value: p.close })));
      }

      const vol = chart.addHistogramSeries({ priceScaleId: 'vol', priceFormat: { type: 'volume' }, lastValueVisible: false, priceLineVisible: false });
      chart.priceScale('vol').applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } });
      vol.setData(clean.map((p) => ({
        time: p.time + gmtoffset, value: p.volume || 0,
        color: p.close >= (p.open ?? p.close) ? 'rgba(62,207,142,0.18)' : 'rgba(242,85,90,0.18)',
      })));

      chart.timeScale().fitContent();
      ro = new ResizeObserver(() => el.current && chart.applyOptions({ width: el.current.clientWidth }));
      ro.observe(el.current);
    });
    return () => {
      cancelled = true;
      ro?.disconnect();
      chart?.remove();
    };
  }, [points, up, intraday, gmtoffset, height, mode]);

  return (
    <div style={{ position: 'relative' }}>
      <div className="chart-mode" role="group" aria-label="Chart type">
        <button type="button" className={mode === 'candles' ? 'on' : ''} aria-pressed={mode === 'candles'} onClick={() => choose('candles')}>Candles</button>
        <button type="button" className={mode === 'line' ? 'on' : ''} aria-pressed={mode === 'line'} onClick={() => choose('line')}>Line</button>
      </div>
      <div ref={el} style={{ width: '100%', height }} />
    </div>
  );
}
