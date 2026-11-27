'use client';
import { useEffect, useRef } from 'react';

export default function StockChart({ points, up, intraday, gmtoffset = 0, height = 340 }) {
  const el = useRef(null);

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
        timeScale: { borderVisible: false, timeVisible: intraday, secondsVisible: false },
        crosshair: { mode: CrosshairMode.Magnet },
        handleScroll: false,
        handleScale: false,
      });
      const color = up ? '#3ecf8e' : '#f2555a';
      const area = chart.addAreaSeries({
        lineColor: color, topColor: color + '28', bottomColor: color + '00', lineWidth: 2, priceLineVisible: false,
      });
      const vol = chart.addHistogramSeries({ priceScaleId: 'vol', priceFormat: { type: 'volume' }, lastValueVisible: false, priceLineVisible: false });
      chart.priceScale('vol').applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } });

      const seen = new Set();
      const clean = points.filter((p) => !seen.has(p.time) && seen.add(p.time));
      area.setData(clean.map((p) => ({ time: p.time + gmtoffset, value: p.close })));
      vol.setData(clean.map((p) => ({
        time: p.time + gmtoffset, value: p.volume || 0,
        color: p.close >= p.open ? 'rgba(62,207,142,0.18)' : 'rgba(242,85,90,0.18)',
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
  }, [points, up, intraday, gmtoffset, height]);

  return <div ref={el} style={{ width: '100%', height }} />;
}
