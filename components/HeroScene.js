'use client';
// 3D hero background: a field of candlesticks rising like a market, tilted toward the viewer.
// Reacts to the mouse (camera parallax) and to scrolling (camera glides forward, scene fades).
// Pauses when off-screen or the tab is hidden; renders one still frame for reduced-motion users.
import { useEffect, useRef } from 'react';

export default function HeroScene() {
  const ref = useRef(null);

  useEffect(() => {
    const host = ref.current;
    if (!host) return;
    let disposed = false;
    let cleanup = () => {};

    (async () => {
      const THREE = await import('three');
      if (disposed) return;
      let canvasTest;
      try { canvasTest = document.createElement('canvas').getContext('webgl2') || document.createElement('canvas').getContext('webgl'); } catch { canvasTest = null; }
      if (!canvasTest) return; // no WebGL: the page still looks fine without the scene

      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const small = window.innerWidth < 720;
      const COLS = small ? 34 : 56;
      const ROWS = small ? 10 : 16;
      const GAP = 1.0;

      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1.5 : 1.75));
      renderer.setClearColor(0x000000, 0);
      host.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      scene.fog = new THREE.Fog(0x0a0a0b, 18, 46);
      const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);

      scene.add(new THREE.AmbientLight(0xffffff, 0.55));
      const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(6, 14, 10); scene.add(key);
      const rim = new THREE.DirectionalLight(0x6e9bff, 0.9); rim.position.set(-10, 4, -12); scene.add(rim);

      const body = new THREE.BoxGeometry(0.46, 1, 0.46);
      const wick = new THREE.BoxGeometry(0.07, 1, 0.07);
      const mat = new THREE.MeshStandardMaterial({ roughness: 0.42, metalness: 0.15, vertexColors: false });
      const wmat = new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0.0 });
      const N = COLS * ROWS;
      const bodies = new THREE.InstancedMesh(body, mat, N);
      const wicks = new THREE.InstancedMesh(wick, wmat, N);
      bodies.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      wicks.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      scene.add(bodies, wicks);

      // Deterministic pseudo-random noise per candle so the "market" looks organic.
      const seed = new Float32Array(N * 3);
      for (let i = 0; i < seed.length; i++) seed[i] = Math.abs(Math.sin(i * 12.9898 + 78.233) * 43758.5453) % 1;

      const UP = new THREE.Color(0x3ecf8e), DOWN = new THREE.Color(0xf2555a), GREY = new THREE.Color(0x2a2a30);
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
      const price = (x, z, t) => 0.11 * x + 1.4 * Math.sin(x * 0.23 + t * 0.6 + z * 0.35) + 0.6 * Math.sin(x * 0.61 - t * 0.9 + z * 0.8) + 0.25 * z;

      function layout(t) {
        for (let z = 0; z < ROWS; z++) {
          for (let x = 0; x < COLS; x++) {
            const i = z * COLS + x;
            const open = price(x - 1, z, t), close = price(x, z, t);
            const hiN = seed[i * 3] * 0.9, loN = seed[i * 3 + 1] * 0.9;
            const lo = Math.min(open, close) - loN, hi = Math.max(open, close) + hiN;
            const h = Math.max(0.12, Math.abs(close - open));
            const px = (x - COLS / 2) * GAP, pz = -z * GAP * 1.35;
            const base = -3.2;
            p.set(px, base + (open + close) / 2, pz); s.set(1, h, 1); m.compose(p, q, s); bodies.setMatrixAt(i, m);
            p.set(px, base + (hi + lo) / 2, pz); s.set(1, hi - lo, 1); m.compose(p, q, s); wicks.setMatrixAt(i, m);
            const depthFade = 1 - z / ROWS;
            c.copy(close >= open ? UP : DOWN).lerp(GREY, 0.5 + 0.45 * (1 - depthFade));
            bodies.setColorAt(i, c); wicks.setColorAt(i, c);
          }
        }
        bodies.instanceMatrix.needsUpdate = true; wicks.instanceMatrix.needsUpdate = true;
        if (bodies.instanceColor) bodies.instanceColor.needsUpdate = true;
        if (wicks.instanceColor) wicks.instanceColor.needsUpdate = true;
      }

      let w = 0, h = 0;
      function resize() {
        w = host.clientWidth; h = host.clientHeight;
        renderer.setSize(w, h, false);
        camera.aspect = w / Math.max(1, h);
        camera.fov = w < 720 ? 58 : 42;
        camera.updateProjectionMatrix();
      }
      resize();
      const ro = new ResizeObserver(resize); ro.observe(host);

      const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
      const onMove = (e) => { mouse.tx = (e.clientX / window.innerWidth) * 2 - 1; mouse.ty = (e.clientY / window.innerHeight) * 2 - 1; };
      window.addEventListener('pointermove', onMove, { passive: true });

      let visible = true, raf = 0;
      const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible && !reduce) loop(); }, { threshold: 0 });
      io.observe(host);

      const t0 = performance.now();
      function frame(now) {
        const t = reduce ? 4 : (now - t0) / 1000;
        mouse.x += (mouse.tx - mouse.x) * 0.05; mouse.y += (mouse.ty - mouse.y) * 0.05;
        const sp = Math.min(1, window.scrollY / Math.max(1, window.innerHeight)); // 0 at top, 1 after one screen
        layout(t);
        camera.position.set(mouse.x * 2.2, 5.2 + mouse.y * -0.8 - sp * 2.2, 13 - sp * 6);
        camera.lookAt(mouse.x * 0.8, -1.2 - sp * 1.5, -9);
        bodies.rotation.y = wicks.rotation.y = -0.18 + mouse.x * 0.06;
        renderer.domElement.style.opacity = String(Math.max(0, (small ? 0.55 : 0.8) * (1 - sp * 1.15)));
        renderer.render(scene, camera);
      }
      function loop() {
        cancelAnimationFrame(raf);
        const tick = (now) => {
          if (disposed || !visible || document.hidden) return;
          frame(now); raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      }
      const onVis = () => { if (!document.hidden && visible && !reduce) loop(); };
      document.addEventListener('visibilitychange', onVis);
      const onScrollStill = () => { if (reduce) frame(performance.now()); };
      window.addEventListener('scroll', onScrollStill, { passive: true });

      if (reduce) frame(performance.now()); else loop();
      requestAnimationFrame(() => host.classList.add('ready'));

      cleanup = () => {
        cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
        window.removeEventListener('pointermove', onMove); window.removeEventListener('scroll', onScrollStill);
        document.removeEventListener('visibilitychange', onVis);
        body.dispose(); wick.dispose(); mat.dispose(); wmat.dispose(); renderer.dispose();
        renderer.domElement.remove();
      };
    })();

    return () => { disposed = true; cleanup(); };
  }, []);

  return <div ref={ref} className="hero-scene" aria-hidden="true" />;
}
