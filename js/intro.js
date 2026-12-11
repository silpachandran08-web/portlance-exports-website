// Home page: the logo-first brand intro (~3.1 s, once per session, skippable, replayable)
// and the two-spice chooser. The <head> gate adds .intro-on only when the intro should play.
(() => {
  const root = document.documentElement, intro = document.querySelector('.intro');
  const KEY = 'pl_intro_seen', reduce = matchMedia('(prefers-reduced-motion: reduce)');

  if (intro) {
    const lockup = intro.querySelector('.lockup'), mk = intro.querySelector('.mk');
    const route = intro.querySelector('.route'), plan = route.querySelector('.r-plan'), wake = route.querySelector('.r-wake');
    const vessel = route.querySelector('.vessel'), waypoint = route.querySelector('.waypoint'), endLabel = route.querySelector('.r-end');
    const skipBtn = intro.querySelector('.skip-intro'), target = document.querySelector('.site-head .logo img');
    const ease3 = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2, out3 = k => 1 - Math.pow(1 - k, 3), clamp = k => Math.min(1, Math.max(0, k));
    const N = 160, GOLD = [223, 184, 92];
    // timeline (ms): the vessel sails 150–1250, its route coils into the ring 1100–1750, the mark builds, then docks at 2500 (600 ms flight)
    const SAIL = [150, 1100], COIL = [1100, 650], DOCK_AT = 2500, FLY = 600;
    const steps = [[1750, 's-ring'], [1750, 's-waves'], [1950, 's-stamp'], [2050, 's-word'], [2250, 's-tag'], [2300, 's-sheen']];
    let done = true, raf = 0, t0 = 0, timers = [], fly = null;

    // one frame of the route: a calm sea line from Kochi to the horizon, which the vessel sails and which then coils into the ring
    const frame = now => {
      const t = now - (t0 ||= now), W = innerWidth, H = innerHeight, m = mk.getBoundingClientRect(), k = m.height / 176;
      const cx = m.left + 89.5 * k, cy = m.top + 88 * k, r = 83.5 * k;
      const sail = out3(clamp((t - SAIL[0]) / SAIL[1])), coil = ease3(clamp((t - COIL[0]) / COIL[1]));
      const amp = Math.min(W, 1200) * .005 * (1 - coil), sea = x => cy + amp * Math.sin(x * .014 - t * .002);
      let d = '';
      for (let i = 0; i <= N; i++) {
        const lx = -40 + (W + 80) * i / N, a = Math.PI + 2 * Math.PI * i / N;
        const x = lx + (cx + r * Math.cos(a) - lx) * coil, y = sea(lx) + (cy + r * Math.sin(a) - sea(lx)) * coil;
        d += (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
      }
      route.setAttribute('viewBox', `0 0 ${W} ${H}`);
      plan.setAttribute('d', d); wake.setAttribute('d', d); wake.setAttribute('pathLength', 1);
      const sx = -60 + (W + 120) * sail * .86, reach = clamp((sx + 40) / (W + 80));
      wake.style.strokeDasharray = `${reach + (1 - reach) * coil} 2`; // the wake trails the vessel, then closes into the full ring
      wake.style.strokeWidth = 1.6 + (11 * k - 1.6) * coil;
      wake.style.stroke = `rgb(${GOLD.map(c => Math.round(c + (255 - c) * coil))})`;
      plan.style.opacity = clamp(t / 300) * (1 - clamp(coil * 2));
      const slope = Math.atan(amp * .014 * Math.cos(sx * .014 - t * .002)) * 180 / Math.PI, sc = Math.min(1.5, Math.max(.95, W / 900));
      vessel.setAttribute('transform', `translate(${sx.toFixed(1)} ${(sea(sx) - 2).toFixed(1)}) rotate(${slope.toFixed(2)}) scale(${sc.toFixed(3)})`);
      vessel.style.opacity = 1 - clamp(coil * 2.2);
      const wx = Math.max(56, W * .14);
      waypoint.setAttribute('transform', `translate(${wx.toFixed(1)} ${sea(wx).toFixed(1)})`);
      waypoint.style.opacity = clamp((t - 100) / 300) * (1 - clamp(coil * 2.5));
      endLabel.setAttribute('x', W - 24); endLabel.setAttribute('y', (cy - 16).toFixed(1));
      endLabel.style.opacity = clamp((t - 500) / 400) * (1 - clamp(coil * 2.5));
      if (t < COIL[0] + COIL[1] + 60) raf = requestAnimationFrame(frame); else route.style.visibility = 'hidden';
    };

    const onKey = e => { if (e.key !== 'Tab' && e.key !== 'Shift') dock(); };
    const listen = on => {
      const f = on ? addEventListener : removeEventListener;
      f('keydown', onKey); f('wheel', dock, { passive: true }); f('touchstart', dock, { passive: true });
    };

    // fly the finished lockup onto the header logo (same artwork, so the hand-off is seamless)
    function dock() {
      if (done) return; done = true; cancelAnimationFrame(raf); timers.forEach(clearTimeout); listen(false);
      if (!intro.classList.contains('s-sheen')) { // early skip: show the finished mark at once, then fly it
        intro.classList.add('instant', ...steps.map(s => s[1])); route.style.visibility = 'hidden';
        void intro.offsetWidth; intro.classList.remove('instant');
      }
      intro.classList.add('leave');
      const a = lockup.getBoundingClientRect(), b = target.getBoundingClientRect();
      Object.assign(lockup.style, { left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', transform: 'none', transformOrigin: '0 0' });
      fly = lockup.animate([{ transform: 'none' }, { transform: `translate(${b.left - a.left}px,${b.top - a.top}px) scale(${b.width / a.width})` }],
        { duration: FLY, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'forwards' });
      fly.onfinish = () => { root.classList.remove('intro-on'); reset(); };
    }

    // put the intro back to its first frame (kept in the DOM so it can be replayed)
    function reset() {
      if (fly) { fly.cancel(); fly = null; }
      intro.className = 'intro'; lockup.removeAttribute('style'); route.style.visibility = '';
      [wake, plan, vessel, waypoint, endLabel].forEach(el => el.removeAttribute('style'));
    }

    function play() {
      reset(); done = false; t0 = 0; timers = [];
      try { sessionStorage.setItem(KEY, '1'); } catch (e) {}
      root.classList.add('intro-on');
      raf = requestAnimationFrame(frame);
      steps.forEach(([ms, cls]) => timers.push(setTimeout(() => intro.classList.add(cls), ms)));
      timers.push(setTimeout(dock, DOCK_AT));
      setTimeout(() => listen(true), 250); // ignore the click or key that started a replay
    }

    intro.addEventListener('click', dock);
    skipBtn.addEventListener('click', e => { e.stopPropagation(); dock(); });
    if (root.classList.contains('intro-on')) play();

    // "Replay brand story": closes the menu if open and plays the intro again from the top
    document.querySelectorAll('[data-replay-intro]').forEach(btn => btn.addEventListener('click', () => {
      if (reduce.matches || !done) return;
      document.dispatchEvent(new CustomEvent('pl:close-menu'));
      play();
      skipBtn.focus({ preventScroll: true });
    }));
  }

  // chooser: the picked spice opens to full width, then its journey plays
  const choose = document.querySelector('.choose');
  if (choose) {
    choose.addEventListener('click', e => {
      const link = e.target.closest('a[data-journey]'), side = link && link.closest('.side');
      if (!side || e.metaKey || e.ctrlKey || e.shiftKey || e.button || reduce.matches || innerWidth <= 760) return;
      e.preventDefault(); side.classList.add('chosen'); choose.classList.add('picked');
      setTimeout(() => { location.href = link.href; }, 650);
    });
    // warm the journey page the moment a visitor leans toward a spice
    let warmed = false;
    choose.addEventListener('pointerenter', () => {
      if (warmed) return; warmed = true;
      const l = document.createElement('link'); l.rel = 'prefetch'; l.href = 'journey.html'; document.head.appendChild(l);
    }, true);
    addEventListener('pageshow', e => { // the back button restores the chooser
      if (!e.persisted) return;
      choose.classList.remove('picked'); choose.querySelectorAll('.chosen').forEach(s => s.classList.remove('chosen'));
    });
  }
})();
