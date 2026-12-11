// Portlance journey: photographic canvas scrubbed by scroll across seven pinned stages,
// story bar and rail, crop switcher, guided tour, spec-sheet hooks. No libraries.
(() => {
  const root = document.documentElement;
  root.classList.add('js');
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const canvas = $('#cinema'), stagesEl = $('#stages'), stages = $$('.stage');
  if (!canvas || !stagesEl || !stages.length) return;
  const ctx = canvas.getContext('2d');
  const N = stages.length - 1;
  const mqReduce = matchMedia('(prefers-reduced-motion: reduce)');
  const mqFine = matchMedia('(hover: hover) and (pointer: fine) and (min-width: 761px)');
  let reduce = mqReduce.matches;

  // camera per stage: plate, zoom, focal point (like object-position) on wide screens (x) and portrait (m)
  const plate = (src, z, x, y, m) => ({ src, z, x, y, m });
  const CAMS = {
    pepper: [
      plate('pepper-01-grow', 1.04, .6, .5, .62),
      plate('pepper-01-grow', 1.32, .72, .4, .64),
      plate('pepper-02-fruit', 1.06, .72, .4, .7),
      plate('pepper-03-harvest', 1.06, .76, .45, .74),
      plate('pepper-04-dry', 1.06, .74, .5, .76),
      plate('pepper-05-pack', 1.06, .8, .55, .78),
      plate('port-06-ship', 1.06, .56, .6, .72)],
    cardamom: [
      plate('cardamom-01-grow', 1.04, .6, .5, .62),
      plate('cardamom-01-grow', 1.32, .7, .5, .64),
      plate('cardamom-02-fruit', 1.06, .7, .6, .66),
      plate('cardamom-03-harvest', 1.06, .74, .5, .72),
      plate('cardamom-04-cure', 1.06, .7, .45, .7),
      plate('cardamom-05-pack', 1.06, .8, .6, .8),
      plate('port-06-ship', 1.06, .56, .6, .72)]
  };
  // atmosphere per stage: morning mist and pollen on the estate, warm dust over drying and packing, bokeh at the port
  const MOOD = [
    { mist: 1, pollen: .55 }, { mist: .75, pollen: .8 }, { mist: .45, pollen: 1 }, { mist: .3, pollen: .7 },
    { dust: 1 }, { dust: .5 }, { bokeh: 1 }];
  const NAMES = ['Start', 'Grow', 'Fruit', 'Harvest', { pepper: 'Dry', cardamom: 'Cure' }, 'Pack', 'Ship'];
  const WAVES = ['', 'Origin', 'Craft', 'Voyage'];
  const waveOf = i => (i === 0 ? 0 : i <= 3 ? 1 : i <= 5 ? 2 : 3);
  const pad = i => String(i).padStart(2, '0');
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  let crop = CAMS[root.dataset.crop] ? root.dataset.crop : 'pepper', fromCrop = null, swapK = 1;

  // ---------- plates: decode stage 00 first, then the rest in order ----------
  const cache = new Map();
  const load = name => {
    if (!cache.has(name)) {
      const img = new Image(), entry = { img, ok: false };
      img.decoding = 'async';
      img.src = `img/journey/${name}.webp`;
      entry.p = img.decode().then(() => { entry.ok = true; kick(); }, () => {});
      cache.set(name, entry);
    }
    return cache.get(name).p;
  };
  const ready = name => cache.has(name) && cache.get(name).ok;
  const loadCrop = c => [...new Set(CAMS[c].map(s => s.src))].reduce((p, n) => p.then(() => load(n)), Promise.resolve());
  // nearest decoded plate, so a stage whose plate is still loading never shows a blank frame
  const camFor = (c, i) => {
    for (let d = 0; d <= N; d++) for (const j of [i - d, i + d]) { const s = CAMS[c][j]; if (s && ready(s.src)) return s; }
    return null;
  };

  // ---------- layout ----------
  let W = 1, H = 1, dpr = 1, stTop = 0, stH = 1, pinH = 1, stagesH = 1, portrait = false;
  const measure = () => {
    dpr = Math.min(devicePixelRatio || 1, 2);
    const cw = canvas.clientWidth, ch = canvas.clientHeight;
    W = Math.max(1, Math.round(cw * dpr)); H = Math.max(1, Math.round(ch * dpr));
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    portrait = ch > cw;
    stTop = stagesEl.getBoundingClientRect().top + scrollY;
    stH = stages[0].offsetHeight || 1;
    pinH = stages[0].firstElementChild.offsetHeight || 1;
    stagesH = stagesEl.offsetHeight;
    onScroll();
    render(); // a resize clears the canvas; repaint in the same frame
  };

  // ---------- scroll state ----------
  let target = 0, cur = 0, active = -1;
  const split = pos => { // stage index, Ken Burns progress inside it, dissolve to the next
    const i = Math.min(Math.floor(pos), N), f = pos - i;
    const hold = stH - pinH, t = clamp((f * stH - hold) / pinH, 0, 1);
    return { i, d: f, t };
  };
  const onScroll = () => {
    target = clamp((scrollY - stTop) / stH, 0, N);
    if (reduce) cur = target;
    const { i, t } = split(target);
    setActive(Math.min(N, i + (t > .5 ? 1 : 0)));
    root.classList.toggle('past', scrollY > stTop + stagesH - innerHeight * .55);
    kick();
  };

  // ---------- pointer parallax (desktop only) ----------
  let tx = 0, ty = 0, mx = 0, my = 0;
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || !mqFine.matches) return;
    tx = (e.clientX / innerWidth - .5) * 2; ty = (e.clientY / innerHeight - .5) * 2; kick();
  }, { passive: true });

  // ---------- particles ----------
  const sprite = (rgb, hard) => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, `rgba(${rgb},1)`); r.addColorStop(hard ? .55 : .25, `rgba(${rgb},${hard ? .85 : .45})`); r.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = r; g.fillRect(0, 0, 64, 64); return c;
  };
  const KINDS = {
    mist: { n: 9, img: sprite('214,226,216'), size: [260, 520], a: [.05, .1], vx: [5, 14], vy: [-2, 2], y: [.35, 1.05], depth: .5, add: false },
    pollen: { n: 26, img: sprite('243,235,210'), size: [3, 7], a: [.35, .75], vx: [-6, 8], vy: [-12, -3], y: [0, 1], depth: 1.6, add: true },
    dust: { n: 30, img: sprite('232,196,110'), size: [3, 8], a: [.3, .8], vx: [3, 11], vy: [-9, -2], y: [0, 1], depth: 1.3, add: true },
    bokeh: { n: 14, img: sprite('242,184,102', true), size: [14, 46], a: [.06, .16], vx: [-3, 3], vy: [-3, 1], y: [.05, .6], depth: .4, add: true }
  };
  const rnd = ([a, b]) => a + Math.random() * (b - a);
  const motes = [];
  for (const [kind, k] of Object.entries(KINDS)) {
    for (let j = 0; j < k.n; j++) motes.push({ kind, k, x: Math.random(), y: rnd(k.y), s: rnd(k.size), a: rnd(k.a), vx: rnd(k.vx), vy: rnd(k.vy), ph: Math.random() * 6.28, sp: .6 + Math.random() * 1.4, mobile: j % 2 === 0 });
  }
  const drawMotes = (mood, dt, now) => {
    const cw = W / dpr, ch = H / dpr, few = cw < 761;
    for (const p of motes) {
      const w = mood[p.kind] || 0;
      p.x += (p.vx + Math.sin(now * .0004 * p.sp + p.ph) * 3) * dt / cw;
      p.y += p.vy * dt / ch;
      if (p.x > 1.1) p.x = -.1; else if (p.x < -.1) p.x = 1.1;
      if (p.y < p.k.y[0] - .1) p.y = p.k.y[1] + .05; else if (p.y > p.k.y[1] + .1) p.y = p.k.y[0] - .05;
      if (w < .01 || (few && !p.mobile)) continue;
      const tw = p.kind === 'mist' ? 1 : .55 + .45 * Math.sin(now * .0016 * p.sp + p.ph);
      const s = p.s * (p.kind === 'mist' ? 1 : 4) * dpr;
      ctx.globalCompositeOperation = p.k.add ? 'lighter' : 'source-over';
      ctx.globalAlpha = p.a * tw * w;
      ctx.drawImage(p.k.img, p.x * W - mx * 12 * p.k.depth * dpr - s / 2, p.y * H - my * 12 * p.k.depth * dpr - s / 2, s, s);
    }
    ctx.globalCompositeOperation = 'source-over';
  };

  // ---------- render ----------
  const drawPlate = (cam, zoom, alpha, pan) => {
    const img = cache.get(cam.src).img, iw = img.naturalWidth, ih = img.naturalHeight;
    const s = Math.max(W / iw, H / ih) * zoom, dw = iw * s, dh = ih * s;
    const fx = (portrait ? cam.m : cam.x) + pan, ox = reduce ? 0 : -mx * 12 * dpr, oy = reduce ? 0 : -my * 12 * dpr;
    const dx = clamp((W - dw) * fx + ox, W - dw, 0), dy = clamp((H - dh) * cam.y + oy, H - dh, 0);
    ctx.globalAlpha = alpha;
    ctx.drawImage(img, dx, dy, dw, dh);
  };
  const lerpCam = (a, b, k) => ({ src: a.src, z: a.z + (b.z - a.z) * k, x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, m: a.m + (b.m - a.m) * k });
  // one crop's frame: current plate with a slow dolly-in and drift, the next plate dissolving in over it
  const scene = (c, alpha) => {
    const { i, d, t } = split(cur), k = smooth(.22, .78, t);
    const a = camFor(c, i), b = i < N ? camFor(c, i + 1) : null;
    if (!a) return false;
    const kb = reduce ? 0 : 1, zA = 1 + .045 * d * kb;
    if (b && a.src === b.src) { // same photograph: the camera moves instead of dissolving
      const m = lerpCam(a, b, k);
      drawPlate(m, m.z * zA, alpha, .02 * d * kb);
    } else {
      drawPlate(a, a.z * zA, alpha, .02 * d * kb);
      if (b && k > 0) drawPlate(b, b.z * (1 + .03 * (1 - k) * kb), alpha * k, 0);
    }
    return true;
  };
  const moodAt = () => {
    const { i, t } = split(cur), k = smooth(.22, .78, t), a = MOOD[i], b = MOOD[Math.min(i + 1, N)], out = {};
    for (const key of Object.keys(KINDS)) out[key] = (a[key] || 0) * (1 - k) + (b[key] || 0) * k;
    return out;
  };
  let lastNow = performance.now();
  const bar = $('.sb-progress i');
  function render(now = performance.now(), dt = 0) {
    let drawn = false;
    if (fromCrop && swapK < 1) drawn = scene(fromCrop, 1);
    const k = fromCrop && swapK < 1 ? swapK * swapK * (3 - 2 * swapK) : 1;
    if (!drawn) ctx.clearRect(0, 0, W, H); // CSS background shows until stage 00 decodes
    drawn = scene(crop, drawn ? k : 1) || drawn;
    if (drawn && !reduce) drawMotes(moodAt(), dt, now);
    ctx.globalAlpha = 1;
    if (bar) bar.style.transform = `scaleX(${(cur / N).toFixed(4)})`;
  }

  // ---------- frame loop: runs while the stages are on screen ----------
  let raf = 0, live = true;
  const kick = () => { if (!raf && live) { lastNow = performance.now(); raf = requestAnimationFrame(frame); } };
  function frame(now) {
    raf = 0;
    const dt = Math.min((now - lastNow) / 1000, .1); lastNow = now;
    const e = 1 - Math.exp(-dt * 7.5);
    cur = reduce ? target : cur + (target - cur) * e;
    if (Math.abs(target - cur) < 1e-4) cur = target;
    const pe = 1 - Math.exp(-dt * 3);
    mx += (tx - mx) * pe; my += (ty - my) * pe;
    if (fromCrop && swapK < 1 && ready(CAMS[crop][Math.min(N, Math.round(cur))].src)) swapK = reduce ? 1 : Math.min(1, swapK + dt / .7);
    render(now, dt);
    const busy = cur !== target || (fromCrop && swapK < 1) || Math.abs(tx - mx) + Math.abs(ty - my) > .002;
    if (live && (!reduce || busy)) raf = requestAnimationFrame(frame);
  }
  new IntersectionObserver(([en]) => { live = en.isIntersecting; if (live) kick(); else if (raf) { cancelAnimationFrame(raf); raf = 0; } }).observe(stagesEl);

  // ---------- stage UI: rail, chapters, waves, progress label ----------
  const waveEls = $$('.sb-mark .w'), sbWave = $('.sb-wave'), sbNow = $('.sb-now');
  const nameOf = i => (typeof NAMES[i] === 'string' ? NAMES[i] : NAMES[i][crop]);
  function setActive(i, force) {
    if (i === active && !force) return;
    active = i;
    stages.forEach((s, j) => s.classList.toggle('on', j === i));
    $$('[data-go]').forEach(b => (+b.dataset.go === i ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')));
    const w = waveOf(i);
    waveEls.forEach(el => { const n = +el.dataset.wave; el.classList.toggle('on', n === w); el.classList.toggle('done', n < w); });
    sbWave.innerHTML = w ? `<b>Wave ${w}</b> ${WAVES[w]}` : '<b>00</b> Kerala';
    sbNow.innerHTML = `<b>${pad(i)}</b> / ${pad(N)} ${nameOf(i)}`;
  }
  const posOf = i => stTop + i * stH;

  // ---------- guided tour: glide 2.2 s, hold 2.6 s per stage ----------
  let tour = null;
  const toggles = $$('[data-toggle]');
  const setPlaying = on => toggles.forEach(b => { b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', on ? 'Pause the journey' : 'Play the journey'); });
  const stop = () => {
    if (!tour) return;
    clearTimeout(tour.timer); cancelAnimationFrame(tour.raf);
    const wake = tour.wake; tour = null; setPlaying(false); if (wake) wake();
  };
  const play = async () => {
    if (tour) return;
    const me = tour = {};
    setPlaying(true);
    const sleep = ms => new Promise(r => { me.wake = r; me.timer = setTimeout(r, ms); });
    const glide = (to, ms) => new Promise(r => {
      me.wake = r;
      if (reduce) { scrollTo({ top: to, behavior: 'instant' }); return r(); }
      const from = scrollY, t0 = performance.now();
      const step = now => {
        if (tour !== me) return r();
        const k = Math.min((now - t0) / ms, 1), e = k < .5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
        scrollTo({ top: from + (to - from) * e, behavior: 'instant' });
        if (k < 1) me.raf = requestAnimationFrame(step); else r();
      };
      me.raf = requestAnimationFrame(step);
    });
    let i = active;
    if (i >= N) { i = 0; scrollTo({ top: posOf(0), behavior: 'instant' }); }
    else if (Math.abs(scrollY - posOf(i)) > 4) await glide(posOf(i), 900);
    while (tour === me && i < N) {
      await sleep(i === active && i === 0 ? 1400 : 2600);
      if (tour !== me) return;
      await glide(posOf(++i), 2200);
    }
    if (tour === me) { await sleep(2600); if (tour === me) stop(); }
  };
  addEventListener('wheel', stop, { passive: true });
  addEventListener('touchstart', stop, { passive: true });
  addEventListener('keydown', e => { if (!e.target.closest || !e.target.closest('[data-toggle],[data-play]')) stop(); });

  const goTo = i => { stop(); scrollTo({ top: posOf(clamp(i, 0, N)), behavior: reduce ? 'instant' : 'smooth' }); };

  // ---------- crop switch ----------
  // the enquiry form follows the chosen crop, unless the visitor picked "Both" (the option with no data-crop)
  const prod = $('#f-prod');
  const syncProd = () => {
    const o = prod && prod.querySelector(`option[data-crop="${crop}"]`);
    if (o && prod.selectedOptions[0] && prod.selectedOptions[0].dataset.crop) prod.value = o.value;
  };
  const setCrop = c => {
    if (c === crop || !CAMS[c]) return;
    fromCrop = crop; swapK = 0; crop = c; root.dataset.crop = c;
    $$('[data-crop-set]').forEach(b => b.setAttribute('aria-pressed', b.dataset.cropSet === c));
    const u = new URL(location.href); u.searchParams.set('crop', c); history.replaceState(null, '', u);
    const tab = document.getElementById(`st-${c}`); if (tab && tab.getAttribute('aria-selected') !== 'true') tab.click();
    load(CAMS[c][clamp(Math.round(cur), 0, N)].src); loadCrop(c);
    setActive(active, true); kick(); syncProd();
  };
  syncProd();
  $$('[data-crop-set]').forEach(b => b.setAttribute('aria-pressed', b.dataset.cropSet === crop));
  ['pepper', 'cardamom'].forEach(c => { const t = document.getElementById(`st-${c}`); if (t) t.addEventListener('click', () => setCrop(c)); });
  // site.js binds the spec tabs after this script; select the right one once it has
  if (crop === 'cardamom') addEventListener('DOMContentLoaded', () => { const t = $('#st-cardamom'); if (t) t.click(); });

  // ---------- clicks ----------
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-go],[data-step],[data-toggle],[data-play],[data-crop-set],[data-print],[data-add]');
    if (!el) return;
    const ds = el.dataset;
    if ('go' in ds) goTo(+ds.go);
    else if ('step' in ds) goTo(active + +ds.step);
    else if ('toggle' in ds) tour ? stop() : play();
    else if ('play' in ds) play();
    else if ('cropSet' in ds) setCrop(ds.cropSet);
    else if ('print' in ds) print();
    else if ('add' in ds) {
      const sel = $('#f-prod'); if (sel && [...sel.options].some(o => o.value === ds.add)) sel.value = ds.add;
      $('#enquiries').scrollIntoView({ behavior: reduce ? 'instant' : 'smooth' });
      const name = $('#f-name'); if (name) name.focus({ preventScroll: true });
    }
  });

  mqReduce.addEventListener('change', e => { reduce = e.matches; measure(); });
  addEventListener('scroll', onScroll, { passive: true });
  new ResizeObserver(measure).observe(canvas);
  measure();

  // stage 00 first so it paints the moment it decodes, then this crop, then the other one in the background
  load(CAMS[crop][0].src).then(() => {
    kick();
    loadCrop(crop).then(() => loadCrop(crop === 'pepper' ? 'cardamom' : 'pepper'));
    if (new URLSearchParams(location.search).get('play') === '1') setTimeout(play, 700);
  });
})();
