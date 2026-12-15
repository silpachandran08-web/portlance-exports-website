/* Native scroll, a bounded decoded-frame cache, and a static-first fallback.
   No dependencies. Frame numbers exposed to the harness are one-based. */
(() => {
  'use strict';
  const flight = document.querySelector('[data-pilot-flight]');
  if (!flight) return;
  const stage = flight.querySelector('.pilot-stage');
  const canvas = flight.querySelector('canvas');
  const poster = flight.querySelector('.pilot-poster');
  const beats = [...flight.querySelectorAll('[data-beat]')];
  const replay = flight.querySelector('.pilot-replay');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const lite = (c => !!c && (c.saveData || /2g|3g/.test(c.effectiveType || '')))(navigator.connection); // data saver or a slow link: keep the still photos
  const portrait = matchMedia('(max-width: 700px)');
  const base = new URL('assets/pepper-pilot/', document.baseURI);
  const clamp = (n, a = 0, b = 1) => Math.max(a, Math.min(b, n));
  const smooth = n => n * n * (3 - 2 * n);
  const state = { progress: 0, requestedFrame: 0, drawnFrame: 0, mode: 'static', ready: false, failed: false };
  let manifest, pool, context, raf = 0, lastTime = 0, target = 0;
  let generation = 0, active = false, lastDrawn = -1, drawDirty = true;
  let viewWidth = 0, viewHeight = 0, trackTop = 0, trackLength = 1;
  Object.defineProperty(window, '__pepperPilot', {
    configurable: true,
    get: () => Object.freeze({ ...state, cacheSize: pool ? pool.cache.size : 0 })
  });

  function release(frame) {
    if (frame && typeof frame.close === 'function') frame.close();
  }

  class FramePool {
    constructor(spec, mobile, notify) {
      this.spec = spec;
      this.limit = mobile ? 12 : 20;
      this.cache = new Map();
      this.pending = new Map();
      this.failed = new Map();
      this.wanted = [];
      this.target = 0;
      this.painted = -1;
      this.direction = 1;
      this.stopped = false;
      this.notify = notify;
    }
    url(index) {
      return new URL(this.spec.pattern.replace('{index}', String(index + 1).padStart(4, '0')), base);
    }
    seek(index) {
      if (index !== this.target) this.direction = index > this.target ? 1 : -1;
      this.target = index;
      // Target first, then progressive look-ahead and look-back. Never preload
      // the full sequence. Keep one cache slot available for the painted frame.
      const wanted = [index];
      const add = n => { if (n >= 0 && n < this.spec.count && !wanted.includes(n)) wanted.push(n); };
      for (let distance = 1; wanted.length < this.limit - 1 && distance < this.spec.count; distance++) {
        add(index + distance * this.direction);
        if (wanted.length < this.limit - 1) add(index - distance * this.direction);
      }
      this.wanted = wanted;
      // Let the two in-flight requests finish. Cancelling on every wheel tick
      // starves decoding on slower connections; the next pump seeks the latest target.
      this.pump();
    }
    get(index) {
      const frame = this.cache.get(index);
      if (frame) { this.cache.delete(index); this.cache.set(index, frame); }
      return frame;
    }
    prune() {
      while (this.cache.size > this.limit) {
        const key = [...this.cache.keys()].find(n => n !== this.painted && n !== this.target);
        if (key === undefined) break;
        release(this.cache.get(key));
        this.cache.delete(key);
      }
    }
    pump() {
      if (this.stopped) return;
      while (this.pending.size < 2) {
        const next = this.wanted.find(n => !this.cache.has(n) && !this.pending.has(n) && (this.failed.get(n) || 0) < Date.now());
        if (next === undefined) break;
        void this.load(next);
      }
    }
    async load(index) {
      const controller = new AbortController();
      this.pending.set(index, controller);
      const timeout = setTimeout(() => controller.abort(), 12000);
      let frame;
      try {
        const response = await fetch(this.url(index), { signal: controller.signal });
        if (!response.ok) throw new Error('Frame unavailable');
        const blob = await response.blob();
        if ('createImageBitmap' in window) frame = await createImageBitmap(blob);
        else {
          const url = URL.createObjectURL(blob);
          try { frame = new Image(); frame.src = url; await frame.decode(); }
          finally { URL.revokeObjectURL(url); }
        }
        if (this.stopped || controller.signal.aborted) { release(frame); return false; }
        this.cache.set(index, frame);
        this.prune();
        this.notify(index);
        return true;
      } catch (_) {
        // Failed frames stay out of the queue briefly. A missing target never
        // clears the canvas; the preceding successful paint remains visible.
        if (!this.stopped && !controller.signal.aborted) this.failed.set(index, Date.now() + 30000);
        return false;
      } finally {
        clearTimeout(timeout);
        this.pending.delete(index);
        this.pump();
      }
    }
    stop() {
      this.stopped = true;
      this.pending.forEach(controller => controller.abort());
      this.cache.forEach(release);
      this.cache.clear();
    }
  }

  function valid(spec) {
    return spec && Number.isInteger(spec.count) && spec.count > 0 && spec.count <= 10000 &&
      Number.isFinite(spec.width) && spec.width > 0 && Number.isFinite(spec.height) && spec.height > 0 &&
      typeof spec.pattern === 'string' && spec.pattern.includes('{index}');
  }

  function usePoster(path) {
    const image = new Image();
    image.onload = () => { if (!active) { poster.src = image.src; poster.width = image.naturalWidth; poster.height = image.naturalHeight; } };
    image.src = new URL(path || 'poster.webp', base).href;
  }

  function measure() {
    const box = stage.getBoundingClientRect();
    viewWidth = box.width;
    viewHeight = box.height;
    trackTop = flight.getBoundingClientRect().top + window.scrollY;
    trackLength = Math.max(1, flight.offsetHeight - viewHeight);
    drawDirty = true;
  }

  function readScroll() {
    target = clamp((window.scrollY - trackTop) / trackLength);
    if (active && !document.hidden && !raf) raf = requestAnimationFrame(tick);
  }

  function paint(index) {
    const frame = pool.get(index);
    if (!frame || (!drawDirty && index === lastDrawn)) return;
    // Resize only with a decoded source in hand, then paint in the same task.
    // No clearRect and no resizing while a requested frame is unavailable.
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = Math.max(1, Math.round(viewWidth * dpr));
    const h = Math.max(1, Math.round(viewHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    const fw = frame.width || frame.naturalWidth;
    const fh = frame.height || frame.naturalHeight;
    const scale = Math.max(w / fw, h / fh);
    context.drawImage(frame, (w - fw * scale) / 2, (h - fh * scale) / 2, fw * scale, fh * scale);
    pool.painted = index;
    lastDrawn = index;
    state.drawnFrame = index + 1;
    drawDirty = false;
  }

  function updateCopy(progress) {
    const windows = [[0, .22], [.2, .46], [.44, .71], [.69, 1.1]];
    beats.forEach((beat, i) => {
      const [start, end] = windows[i];
      const fadeIn = i === 0 ? 1 : smooth(clamp((progress - start) / .055));
      const fadeOut = i === 3 ? 1 : 1 - smooth(clamp((progress - (end - .055)) / .055));
      const opacity = Math.min(fadeIn, fadeOut);
      beat.style.setProperty('--beat-opacity', opacity.toFixed(4));
      beat.classList.toggle('is-active', opacity > .01);
      // Invisible links must not remain in the keyboard tab sequence.
      beat.inert = opacity <= .01;
    });
    const opening = smooth(clamp(progress / .12));
    const cx = viewWidth * (portrait.matches ? .55 : .73);
    const cy = viewHeight * (portrait.matches ? .27 : .48);
    const radius = Math.hypot(Math.max(cx, viewWidth - cx), Math.max(cy, viewHeight - cy));
    const initial = Math.min(viewWidth * (portrait.matches ? .24 : .16), viewHeight * .23);
    stage.style.setProperty('--pilot-radius', `${initial + (radius - initial) * opening}px`);
    stage.style.setProperty('--pilot-progress', progress.toFixed(5));
    stage.style.setProperty('--pilot-mark-scale', String((initial + (radius - initial) * opening) / 66.5));
    stage.style.setProperty('--pilot-ring-opacity', (1 - smooth(clamp(progress / .11))).toFixed(4));
    stage.style.setProperty('--pilot-wave-opacity', (1 - smooth(clamp(progress / .07))).toFixed(4));
    replay.hidden = progress < .91;
  }

  function tick(time) {
    raf = 0;
    if (!active || document.hidden) return;
    const dt = lastTime ? Math.min((time - lastTime) / 1000, .1) : 1 / 60;
    lastTime = time;
    // Exponential damping has the same response at 30, 60, or 120 Hz.
    state.progress += (target - state.progress) * (1 - Math.exp(-12 * dt));
    if (Math.abs(target - state.progress) < .0001) state.progress = target;
    const index = Math.round(state.progress * (pool.spec.count - 1));
    state.requestedFrame = index + 1;
    pool.seek(index);
    if (pool.cache.has(index)) paint(index);
    else if (pool.cache.size) {
      const nearest = [...pool.cache.keys()].sort((a,b) => Math.abs(a-index)-Math.abs(b-index))[0];
      if (lastDrawn < 0 || Math.abs(nearest-index) < Math.abs(lastDrawn-index)) paint(nearest);
    }
    // Preserve the last painted frame across viewport changes as well.
    if (drawDirty && lastDrawn >= 0) paint(lastDrawn);
    updateCopy(state.progress);
    if (state.progress !== target) raf = requestAnimationFrame(tick);
    else lastTime = 0;
  }

  function resetStatic() {
    active = false;
    cancelAnimationFrame(raf); raf = 0; lastTime = 0;
    if (pool) pool.stop();
    pool = null;
    flight.classList.remove('is-cinematic');
    canvas.hidden = true;
    replay.hidden = true;
    beats.forEach(beat => { beat.inert = false; beat.classList.remove('is-active'); beat.style.removeProperty('--beat-opacity'); });
    state.mode = 'static'; state.ready = false;
    state.progress = 0; state.requestedFrame = 0; state.drawnFrame = 0;
    lastDrawn = -1;
  }

  async function configure() {
    const run = ++generation;
    resetStatic();
    state.failed = false;
    if (motion.matches) { state.mode = 'reduced-motion'; usePoster(manifest.poster); return; }
    if (lite) { state.mode = 'lite'; usePoster(manifest.poster); return; }
    const mobile = portrait.matches;
    const spec = mobile ? manifest.mobile : manifest.desktop;
    if (!valid(spec)) { state.failed = true; usePoster(manifest.poster); return; }
    context = canvas.getContext('2d', { alpha: false });
    if (!context) { state.failed = true; usePoster(manifest.poster); return; }
    const candidate = new FramePool(spec, mobile, () => {
      if (active && pool === candidate) readScroll();
    });
    pool = candidate;
    // Always open on frame 0001, never on the mature poster. Spec patterns also
    // choose the correct first frame when crossing the portrait breakpoint.
    const firstReady = await candidate.load(0);
    if (run !== generation) return;
    if (!firstReady) { candidate.stop(); state.failed = true; usePoster(manifest.poster); return; }
    active = true;
    state.mode = mobile ? 'mobile' : 'desktop';
    flight.classList.add('is-cinematic');
    measure();
    paint(0);
    canvas.hidden = false;
    state.ready = true;
    updateCopy(0);
    readScroll();
  }

  // A first-frame image is useful even while a manifest is still being
  // published. On error the local botanical photograph stays in place.
  usePoster(portrait.matches ? 'mobile/frame-0001.webp' : 'desktop/frame-0001.webp');
  const manifestController = new AbortController();
  const manifestTimeout = setTimeout(() => manifestController.abort(), 8000);
  fetch(new URL('manifest.json', base), { signal: manifestController.signal })
    .then(response => { if (!response.ok) throw new Error('Manifest unavailable'); return response.json(); })
    .then(data => { manifest = data; return configure(); })
    .catch(() => { state.failed = true; })
    .finally(() => clearTimeout(manifestTimeout));

  window.addEventListener('scroll', readScroll, { passive: true });
  window.addEventListener('resize', () => { if (active) { measure(); readScroll(); } }, { passive: true });
  document.addEventListener('visibilitychange', () => {
    lastTime = 0;
    if (document.hidden) { cancelAnimationFrame(raf); raf = 0; }
    else if (active) readScroll();
  });
  motion.addEventListener('change', () => { if (manifest) void configure(); });
  portrait.addEventListener('change', () => { if (manifest) void configure(); });
  replay.addEventListener('click', event => {
    if (!active) return;
    event.preventDefault();
    // Native scroll keeps wheel, touch, keyboard, and reverse seeking intact.
    window.scrollTo({ top: trackTop, behavior: 'instant' });
    readScroll();
  });
})();
