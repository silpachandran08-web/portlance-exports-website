/* index-v4 stage 1. Two jobs, both driven by native scroll, no dependencies:
   1. beat b: three wave copies leave the pilot mark and land as ripples at the trunk base (pilot progress p).
   2. world player: one sticky canvas plays lazy-loaded frame sequences for beats d, e, f1, f2, f3, f4.
   Frame sources come from data-world-src on [data-world]: <src>/<beat>/<desktop|mobile>/manifest.json. */
(() => {
  'use strict';
  const root = document.documentElement;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const lite = (c => !!c && (c.saveData || /2g|3g/.test(c.effectiveType || '')))(navigator.connection); // data saver or a slow link: keep the still photos
  const portrait = matchMedia('(max-width:700px)');
  const clamp = (n, a = 0, b = 1) => Math.max(a, Math.min(b, n));
  const smooth = n => n * n * (3 - 2 * n);
  const lerp = (a, b, t) => a + (b - a) * t;
  const flight = document.querySelector('[data-pilot-flight]');
  const world = document.querySelector('[data-world]');
  const cinematic = () => !!flight && flight.classList.contains('is-cinematic');
  const done = () => root.classList.add('sc-ready');

  /* ------------------------------------------------------------------ beat b */
  // Landing point of the vine on the pilot frames, normalised to the frame (measured on frames 36-72:
  // the first tendril enters from the bottom edge at about x 0.62 on the trunk). Trunk is ~27% of frame width.
  const LAND = { desktop: [0.625, 0.93], mobile: [0.625, 0.9] };
  const TRUNK = 0.27;
  // Timeline in pilot progress p. Travel 0.06 to 0.20, waves staggered 0.015, ripples hold, fade 0.25 to 0.34.
  const B = { start: 0.06, dur: 0.14, stagger: 0.015, fadeFrom: 0.25, fadeTo: 0.34 };
  const inOut = u => (u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2);

  function initWaves() {
    if (!flight) return;
    const stage = flight.querySelector('.pilot-stage');
    const mark = flight.querySelector('.pilot-mark');
    const paths = mark ? [...mark.querySelectorAll('.pilot-mark-wave')] : [];
    if (!stage || paths.length < 1) return;
    const NS = 'http://www.w3.org/2000/svg';
    const layer = document.createElement('div');
    layer.className = 'v4-waves';
    layer.setAttribute('aria-hidden', 'true');
    const waves = paths.map(src => {
      const svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('viewBox', '0 0 180 176');
      svg.setAttribute('class', 'v4-wave');
      svg.setAttribute('focusable', 'false');
      const p = src.cloneNode(true);
      p.setAttribute('class', 'v4-wave-path');
      svg.appendChild(p);
      layer.appendChild(svg);
      return { svg, p };
    });
    mark.after(layer);
    root.classList.add('v4-waves-on');

    let dims = { desktop: [1088, 680], mobile: [612, 1088] };
    fetch(new URL('assets/pepper-pilot/manifest.json', document.baseURI)).then(r => r.json()).then(m => {
      if (m.desktop) dims.desktop = [m.desktop.width, m.desktop.height];
      if (m.mobile) dims.mobile = [m.mobile.width, m.mobile.height];
      geo = null; schedule();
    }).catch(() => {});

    let geo = null, raf = 0, idle = 0;
    function geometry() {
      const box = stage.getBoundingClientRect();
      const W = box.width, H = box.height, mob = portrait.matches;
      const [fw, fh] = mob ? dims.mobile : dims.desktop;
      const sc = Math.max(W / fw, H / fh);               // same centred cover as the pilot canvas
      const map = (nx, ny) => [(W - fw * sc) / 2 + nx * fw * sc, (H - fh * sc) / 2 + ny * fh * sc];
      const L = map(...(mob ? LAND.mobile : LAND.desktop));
      const P0 = [W * (mob ? .55 : .73), H * (mob ? .27 : .48)];   // pilot mark centre
      let initial = Math.min(W * (mob ? .24 : .16), H * .23), cut = 0, dy = 0;
      if (mob) {
        // Stacked layout: fit the ring between the header and the opening text. css/v4.css eases both values out as the ring opens.
        const top = document.querySelector('.hd').offsetHeight + 8;
        const low = flight.querySelector('.pilot-intro').getBoundingClientRect().top - box.top - 16;
        const edge = 72 / 66.5;                                   // outer edge of the ring stroke / its inner radius
        const fit = Math.min(initial, Math.max(40, (low - top) / 2 / edge));
        const cy = Math.max(top + fit * edge, Math.min(P0[1], low - fit * edge));
        cut = initial - fit; dy = cy - P0[1]; initial = fit; P0[1] = cy;
      }
      stage.style.setProperty('--ring-cut', cut.toFixed(2));
      stage.style.setProperty('--ring-dy', `${dy.toFixed(2)}px`);
      const s0 = initial / 66.5;                                  // pilot mark scale at p = 0
      // Union box of the wave glyphs in mark units; centre of the ripples lands on L.
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      waves.forEach(w => { try { const b = w.p.getBBox(); if (b.width) { x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.width); y1 = Math.max(y1, b.y + b.height); } } catch (_) {} });
      if (x1 < x0) { x0 = 79; x1 = 143; y0 = 52; y1 = 118; }
      const gw = x1 - x0, U = [(x0 + x1) / 2, (y0 + y1) / 2];
      const Sx = (TRUNK * fw * sc * .85) / gw, Sy = Sx * .3;
      const M = [90, 88];
      const Tf = [L[0] - Sx * (U[0] - M[0]), L[1] - Sy * (U[1] - M[1])];
      const C = [P0[0] + W * .06, Tf[1] - H * .12];
      geo = { W, H, P0, s0, Sx, Sy, Tf, C };
    }

    function update() {
      raf = 0;
      if (!cinematic()) return;
      if (!geo) geometry();
      const pp = window.__pepperPilot;
      const p = pp ? pp.progress : 0;
      const { P0, s0, Sx, Sy, Tf, C } = geo;
      waves.forEach((w, i) => {
        const u = inOut(clamp((p - B.start - i * B.stagger) / B.dur));
        const a = (1 - u) * (1 - u), b = 2 * (1 - u) * u, c = u * u;
        const x = a * P0[0] + b * C[0] + c * Tf[0], y = a * P0[1] + b * C[1] + c * Tf[1];
        const sx = lerp(s0, Sx, u), sy = lerp(s0, Sy, u);
        const fade = 1 - smooth(clamp((p - B.fadeFrom) / (B.fadeTo - B.fadeFrom)));
        const o = lerp(1, .7, u) * fade;
        w.svg.style.transform = `translate(${(x - 90).toFixed(1)}px,${(y - 88).toFixed(1)}px) scale(${sx.toFixed(4)},${sy.toFixed(4)})`;
        w.svg.style.opacity = o.toFixed(3);
        w.svg.style.visibility = o < .01 ? 'hidden' : 'visible';
      });
      // keep ticking while the pilot is still damping toward its target
      if (performance.now() - idle < 900) raf = requestAnimationFrame(update);
    }
    function schedule() { idle = performance.now(); if (!raf) raf = requestAnimationFrame(update); }
    addEventListener('scroll', schedule, { passive: true });
    addEventListener('resize', () => { geo = null; schedule(); }, { passive: true });
    portrait.addEventListener('change', () => { geo = null; schedule(); });
    document.fonts.ready.then(() => { geo = null; schedule(); });
    new MutationObserver(() => { geo = null; schedule(); }).observe(flight, { attributes: true, attributeFilter: ['class'] });
    window.__v4waves = () => ({ geo, p: window.__pepperPilot && window.__pepperPilot.progress });
    schedule();
  }

  /* ---------------------------------------------------------- header tone */
  const hd = document.querySelector('.hd'), products = document.getElementById('products');
  const tone = () => {
    if (products.getBoundingClientRect().top > hd.offsetHeight) hd.dataset.tone = 'ground'; else delete hd.dataset.tone;
    hd.classList.toggle('is-solid', scrollY > 40);
  };
  addEventListener('scroll', tone, { passive: true }); addEventListener('resize', tone); tone();

  /* ---------------------------------------------------------- world player */
  // [from, to] fraction of each beat during which its copy shows
  const COPY = { d: [0.08, 0.85], e: [0.06, 0.88], f2: [0.03, 0.34], f3: [0.1, 0.85], f4: [0.1, 0.55] };
  function release(f) { if (f && typeof f.close === 'function') f.close(); }

  class Pool {
    constructor(spec, limit, notify) {
      Object.assign(this, { spec, limit, notify, cache: new Map(), pending: new Map(), failed: new Map(), wanted: [], target: 0, painted: -1, direction: 1, stopped: false });
    }
    url(k) { return new URL(this.spec.pattern.replace('{index}', String(this.spec.first + k + 1).padStart(4, '0')), this.spec.base); }
    seek(k) {
      if (k !== this.target) this.direction = k > this.target ? 1 : -1;
      this.target = k;
      const w = [k], n = this.spec.n, add = i => { if (i >= 0 && i < n && !w.includes(i)) w.push(i); };
      for (let d = 1; w.length < this.limit - 1 && d < n; d++) { add(k + d * this.direction); if (w.length < this.limit - 1) add(k - d * this.direction); }
      this.wanted = w;
      this.pump();
    }
    get(k) { const f = this.cache.get(k); if (f) { this.cache.delete(k); this.cache.set(k, f); } return f; }
    prune() {
      while (this.cache.size > this.limit) {
        const key = [...this.cache.keys()].find(i => i !== this.painted && i !== this.target);
        if (key === undefined) break;
        release(this.cache.get(key)); this.cache.delete(key);
      }
    }
    pump() {
      if (this.stopped) return;
      while (this.pending.size < 2) {
        const next = this.wanted.find(i => !this.cache.has(i) && !this.pending.has(i) && (this.failed.get(i) || 0) < Date.now());
        if (next === undefined) break;
        void this.load(next);
      }
    }
    async load(k) {
      const ctl = new AbortController();
      this.pending.set(k, ctl);
      const timer = setTimeout(() => ctl.abort(), 12000);
      let frame;
      try {
        const res = await fetch(this.url(k), { signal: ctl.signal });
        if (!res.ok) throw new Error('frame');
        const blob = await res.blob();
        if ('createImageBitmap' in window) frame = await createImageBitmap(blob);
        else { const u = URL.createObjectURL(blob); try { frame = new Image(); frame.src = u; await frame.decode(); } finally { URL.revokeObjectURL(u); } }
        if (this.stopped || ctl.signal.aborted) { release(frame); return false; }
        this.cache.set(k, frame); this.prune(); this.notify(this, k);
        return true;
      } catch (_) {
        if (!this.stopped && !ctl.signal.aborted) this.failed.set(k, Date.now() + 30000);
        return false;
      } finally {
        clearTimeout(timer); this.pending.delete(k); this.pump();
      }
    }
    stop() { this.stopped = true; this.pending.forEach(c => c.abort()); this.cache.forEach(release); this.cache.clear(); }
  }

  async function initWorld() {
    if (!world || motion.matches || lite) return;
    const stage = world.querySelector('.world-stage');
    const canvas = world.querySelector('.world-canvas');
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;
    const srcBase = new URL(world.dataset.worldSrc || 'assets/world/', document.baseURI);
    const beats = [...world.querySelectorAll('.world-beat')].map(el => ({ el, id: el.dataset.beat, span: parseFloat(el.dataset.span) || 1, top: 0, h: 0, spec: null, specFor: '', pool: null, loading: null }));
    const state = { mode: 'static', beat: '', frame: 0, progress: 0, ys: 0 };
    Object.defineProperty(window, '__v4world', { configurable: true, get: () => ({ ...state, pools: beats.filter(b => b.pool).map(b => `${b.id}:${b.pool.cache.size}`), overlap: world.classList.contains('world-overlap') }) });
    let ys = scrollY, raf = 0, last = 0, lastPool = null, lastK = -1, dirty = true, vw = 0, vh = 0;

    const device = () => (portrait.matches ? 'mobile' : 'desktop');
    async function manifest(b) {
      const dev = device();
      if (b.spec && b.specFor === dev) return b.spec;
      if (b.loading && b.loadingFor === dev) return b.loading;
      b.loadingFor = dev;
      b.loading = (async () => {
        const url = new URL(`${b.id}/${dev}/manifest.json`, srcBase);
        try {
          const res = await fetch(url);
          if (!res.ok) throw new Error('manifest');
          const m = await res.json();
          const s = m[dev] || m;
          b.spec = { pattern: s.pattern, first: 0, n: s.count || 1, width: s.width, height: s.height, base: url };
          b.specFor = dev;
        } catch (_) { b.spec = null; console.warn('world beat has no frames yet:', b.id); }
        return b.spec;
      })();
      return b.loading;
    }
    const mkPool = async (b, limit) => {
      const spec = await manifest(b);
      if (!spec || b.pool) return;
      b.pool = new Pool(spec, limit, onFrame);
    };
    const dropPool = b => { if (b.pool) { b.pool.stop(); b.pool = null; } };
    function onFrame(pool) { if (pool === (cur && cur.pool)) schedule(); }

    let cur = null, worldTop = 0, worldBottom = 0;
    function layout() {
      vw = innerWidth; vh = innerHeight;
      const wt = world.getBoundingClientRect().top + scrollY;
      worldTop = wt;
      beats.forEach(b => { const r = b.el.getBoundingClientRect(); b.top = r.top + scrollY; b.h = r.height; });
      const lastB = beats[beats.length - 1];
      worldBottom = lastB.el.parentElement.getBoundingClientRect().bottom + scrollY; // includes the pinned tail (.world-beats::after)
      dirty = true; schedule();
    }

    function paint(pool, k) {
      const f = pool.get(k);
      if (!f || (!dirty && pool === lastPool && k === lastK)) return;
      const dpr = Math.min(devicePixelRatio || 1, 1.5);
      const w = Math.max(1, Math.round(vw * dpr)), h = Math.max(1, Math.round(vh * dpr));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      const fw = f.width || f.naturalWidth, fh = f.height || f.naturalHeight;
      const s = Math.max(w / fw, h / fh);
      ctx.drawImage(f, (w - fw * s) / 2, (h - fh * s) / 2, fw * s, fh * s);
      pool.painted = k; lastPool = pool; lastK = k; dirty = false; state.frame = k;
    }

    function tick(t) {
      raf = 0;
      const dt = last ? Math.min((t - last) / 1000, .1) : 1 / 60; last = t;
      ys += (scrollY - ys) * (1 - Math.exp(-12 * dt));
      if (Math.abs(scrollY - ys) < .4) ys = scrollY;
      state.ys = ys;
      const overlap = world.classList.contains('world-overlap');
      stage.classList.toggle('is-on', overlap ? scrollY >= worldTop - 2 : true);
      // active beat: the one whose scroll window holds ys (clamped to the ends)
      let idx = 0;
      for (let i = 0; i < beats.length; i++) if (ys >= beats[i].top) idx = i;
      const b = beats[idx];
      cur = b;
      const prog = clamp((ys - b.top) / b.h);
      state.beat = b.id; state.progress = prog;
      // pool lifecycle: active and neighbours within ~1.2 viewports live; others are released
      beats.forEach((o, i) => {
        const near = ys > o.top - vh * 1.2 && ys < o.top + o.h + vh * 1.2;
        const far = ys < o.top - vh * 2.2 || ys > o.top + o.h + vh * 2.2;
        if (i === idx) { if (!o.pool) void mkPool(o, portrait.matches ? 10 : 14); else o.pool.limit = portrait.matches ? 10 : 14; }
        else if (near) { if (!o.pool) void mkPool(o, 4); else o.pool.limit = 4; }
        else if (far) dropPool(o);
        if (o.pool && i !== idx) o.pool.seek(ys < o.top ? 0 : o.pool.spec.n - 1);
      });
      if (b.pool) {
        const n = b.pool.spec.n, k = Math.round(prog * (n - 1));
        b.pool.seek(k);
        if (b.pool.cache.has(k)) paint(b.pool, k);
        else if (b.pool.cache.size && lastPool === b.pool) {
          const near = [...b.pool.cache.keys()].sort((a, c) => Math.abs(a - k) - Math.abs(c - k))[0];
          if (Math.abs(near - k) < Math.abs(lastK - k)) paint(b.pool, near);
        }
        // else hold the previous paint: never clear, never blank
      }
      // copy is fixed on screen and shown only inside its beat window; f2 copy leaves early so the drying plays full-bleed
      // and no copy once the sticky stage starts scrolling off (else the last beat's fixed copy sits over the next section)
      beats.forEach(o => { const c = o.el.querySelector('.world-copy'); if (!c) return; const w = COPY[o.id] || [0, 0], pr = (ys - o.top) / o.h; c.classList.toggle('is-in', ys >= worldTop - 2 && ys <= worldBottom - vh && pr >= w[0] && pr <= w[1]); });
      if (dirty && lastPool) paint(lastPool, lastK);
      if (ys !== scrollY) schedule(); else last = 0;
    }
    function schedule() { if (!raf && !document.hidden) raf = requestAnimationFrame(tick); }

    // Go live only once the first beat has a decoded frame, so the page never shows an empty stage.
    const first = beats[0];
    await mkPool(first, portrait.matches ? 10 : 14);
    if (!first.pool || !(await first.pool.load(0))) { dropPool(first); return; }
    beats.forEach(b => b.el.style.setProperty('--span', b.span));
    world.classList.add('world-live');
    state.mode = device();
    const syncOverlap = () => { world.classList.toggle('world-overlap', cinematic()); layout(); };
    if (flight) new MutationObserver(syncOverlap).observe(flight, { attributes: true, attributeFilter: ['class', 'style'] });
    syncOverlap();
    addEventListener('scroll', schedule, { passive: true });
    addEventListener('resize', layout, { passive: true });
    addEventListener('load', () => { layout(); setTimeout(layout, 600); });
    document.addEventListener('visibilitychange', () => { last = 0; if (!document.hidden) schedule(); });
    portrait.addEventListener('change', () => { beats.forEach(b => { dropPool(b); b.spec = null; b.loading = null; }); lastPool = null; lastK = -1; state.mode = device(); schedule(); });
    schedule();
  }

  motion.addEventListener('change', () => location.reload());
  try { initWaves(); } finally { /* waves are decoration: never block the world */ }
  const startWorld = () => initWorld().catch(e => console.warn('world player', e)).finally(done);
  if (world && 'IntersectionObserver' in window) { // load the world frames only once the reader is within a couple of screens of it
    const near = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { near.disconnect(); startWorld(); } }, { rootMargin: '200% 0px' });
    addEventListener('scroll', () => near.observe(world), { once: true, passive: true }); // the hero is short until its player starts, so measure only once the reader moves
  } else startWorld();
})();
