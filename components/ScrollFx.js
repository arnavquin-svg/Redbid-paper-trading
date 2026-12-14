'use client';
// Landing-page motion, all driven from one place:
//  [data-reveal]        fades/slides in once when it enters the viewport (optional data-delay in ms)
//  [data-scroll]        gets --p from 0 (entering at the bottom) to 1 (centred) while scrolling
//  [data-tilt]          tilts in 3D toward the pointer on hover (desktop only)
//  [data-count]         counts up to its number when revealed (data-prefix / data-suffix / data-dec)
// Everything is skipped for prefers-reduced-motion, and content is fully visible without JS.
import { useEffect } from 'react';

export default function ScrollFx() {
  useEffect(() => {
    const root = document.documentElement;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;
    root.classList.add('fx');

    const fmt = (v, dec) => v.toLocaleString('en-IN', { minimumFractionDigits: dec, maximumFractionDigits: dec });
    const countUp = (el) => {
      const to = parseFloat(el.dataset.count), dec = parseInt(el.dataset.dec || '0', 10);
      const pre = el.dataset.prefix || '', suf = el.dataset.suffix || '';
      const start = performance.now(), dur = 1400;
      const step = (now) => {
        const k = Math.min(1, (now - start) / dur), e = 1 - Math.pow(1 - k, 3);
        el.textContent = pre + fmt(to * e, dec) + suf;
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };

    const io = new IntersectionObserver((entries) => {
      for (const en of entries) {
        if (!en.isIntersecting) continue;
        const el = en.target;
        el.style.transitionDelay = (el.dataset.delay || 0) + 'ms';
        el.classList.add('in');
        el.querySelectorAll('[data-count]').forEach(countUp);
        if (el.dataset.count) countUp(el);
        io.unobserve(el);
      }
    }, { threshold: 0.18, rootMargin: '0px 0px -6% 0px' });
    document.querySelectorAll('[data-reveal]').forEach((el) => io.observe(el));

    const scrollEls = [...document.querySelectorAll('[data-scroll]')];
    let ticking = false;
    const update = () => {
      ticking = false;
      const vh = window.innerHeight;
      for (const el of scrollEls) {
        const r = el.getBoundingClientRect();
        const centre = r.top + r.height / 2;
        const p = Math.max(0, Math.min(1, (vh - centre) / (vh / 2)));
        el.style.setProperty('--p', p.toFixed(4));
      }
      root.style.setProperty('--scroll', String(window.scrollY));
    };
    const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();

    const fine = window.matchMedia('(pointer: fine)').matches;
    const tilts = fine ? [...document.querySelectorAll('[data-tilt]')] : [];
    const handlers = tilts.map((el) => {
      const move = (e) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        el.style.setProperty('--rx', (-y * 8).toFixed(2) + 'deg');
        el.style.setProperty('--ry', (x * 10).toFixed(2) + 'deg');
        el.style.setProperty('--gx', ((x + 0.5) * 100).toFixed(1) + '%');
        el.style.setProperty('--gy', ((y + 0.5) * 100).toFixed(1) + '%');
      };
      const leave = () => { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); };
      el.addEventListener('pointermove', move); el.addEventListener('pointerleave', leave);
      return () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave); };
    });

    return () => {
      io.disconnect(); window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll);
      handlers.forEach((h) => h()); root.classList.remove('fx');
    };
  }, []);
  return null;
}
