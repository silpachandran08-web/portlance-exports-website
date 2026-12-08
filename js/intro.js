// Home page: logo intro (once per visit) that docks into the header, and the two-spice chooser
(() => {
  const root = document.documentElement, intro = document.querySelector('.intro');
  if (intro && root.classList.contains('intro-on')) {
    const lockup = intro.querySelector('.lockup'), mk = intro.querySelector('.mk'), target = document.querySelector('.site-head .logo img');
    const route = intro.querySelector('.route'), plan = route.querySelector('.r-plan'), wake = route.querySelector('.r-wake'), ship = route.querySelector('.ship');
    const ease3 = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2, out3 = k => 1 - Math.pow(1 - k, 3), clamp = k => Math.min(1, Math.max(0, k));
    const N = 180, GOLD = [217, 164, 65];
    let done = false, raf = 0, t0 = 0;
    const steps = [[2600, 's-ring'], [2600, 's-waves'], [3150, 's-stamp'], [3300, 's-word'], [3750, 's-tag'], [4050, 's-sheen']], timers = [];

    // one frame of the route: a gently rolling sea line the ship sails along, which then coils into the ring of the mark
    const frame = now => {
      const t = now - (t0 ||= now), W = innerWidth, H = innerHeight, m = mk.getBoundingClientRect(), k = m.height / 176;
      const cx = m.left + 89.5 * k, cy = m.top + 88 * k, r = 83.5 * k;
      const sail = out3(clamp((t - 200) / 1500)), coil = ease3(clamp((t - 1700) / 900)), amp = Math.min(W, 1200) * .006 * (1 - coil);
      const sea = x => cy + amp * Math.sin(x * .016 - t * .0024);
      let d = '';
      for (let i = 0; i <= N; i++) {
        const lx = -40 + (W + 80) * i / N, a = Math.PI + 2 * Math.PI * i / N;
        const x = lx + (cx + r * Math.cos(a) - lx) * coil, y = sea(lx) + (cy + r * Math.sin(a) - sea(lx)) * coil;
        d += (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
      }
      route.setAttribute('viewBox', `0 0 ${W} ${H}`);
      plan.setAttribute('d', d); wake.setAttribute('d', d);
      const sx = -60 + (cx + 60) * sail, reach = clamp((sx + 40) / (W + 80));
      wake.style.strokeDasharray = `${reach + (1 - reach) * coil} 2`; wake.setAttribute('pathLength', 1); // the wake is drawn behind the ship, then closes into the full ring
      wake.style.strokeWidth = 2 + (11 * k - 2) * coil;
      wake.style.stroke = `rgb(${GOLD.map(c => Math.round(c + (255 - c) * coil))})`;
      plan.style.opacity = clamp(t / 400) * (1 - clamp(coil * 2));
      const slope = Math.atan(amp * .016 * Math.cos(sx * .016 - t * .0024)) * 180 / Math.PI, sc = Math.min(1.6, Math.max(.9, W / 900)) * (1 - .6 * coil);
      ship.setAttribute('transform', `translate(${sx.toFixed(1)} ${sea(sx).toFixed(1)}) rotate(${slope.toFixed(2)}) scale(${sc.toFixed(3)})`);
      ship.style.opacity = 1 - clamp(coil * 1.6);
      if (t < 2600) raf = requestAnimationFrame(frame); else route.style.display = 'none';
    };

    const dock = () => {
      if (done) return; done = true; cancelAnimationFrame(raf); timers.forEach(clearTimeout);
      try { sessionStorage.setItem('pl-intro', '1'); } catch (e) {}
      if (!intro.classList.contains('s-sheen')) { intro.classList.add('instant', ...steps.map(s => s[1])); route.style.display = 'none'; void intro.offsetWidth; intro.classList.remove('instant'); } // early skip: show the finished logo, then fly it
      intro.classList.add('leave');
      const a = lockup.getBoundingClientRect(), b = target.getBoundingClientRect();
      // freeze the lockup where it is, then fly it onto the header logo (same artwork, so the hand-off is seamless)
      Object.assign(lockup.style, { left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', transform: 'none', transformOrigin: '0 0' });
      const fly = lockup.animate([{ transform: 'none' }, { transform: `translate(${b.left - a.left}px,${b.top - a.top}px) scale(${b.width / a.width})` }],
        { duration: 950, delay: 250, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'forwards' });
      fly.onfinish = () => { root.classList.remove('intro-on'); intro.remove(); };
    };
    raf = requestAnimationFrame(frame);
    steps.forEach(([ms, cls]) => timers.push(setTimeout(() => intro.classList.add(cls), ms)));
    timers.push(setTimeout(dock, 5300));
    intro.addEventListener('click', dock);
    addEventListener('keydown', dock, { once: true });
    addEventListener('wheel', dock, { once: true, passive: true });
    addEventListener('touchstart', dock, { once: true, passive: true });
  }

  // chooser: the picked spice opens to full width, then its journey plays
  const choose = document.querySelector('.choose');
  if (choose) choose.addEventListener('click', e => {
    const side = e.target.closest('.side');
    if (!side || e.metaKey || e.ctrlKey || e.shiftKey || e.button || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    e.preventDefault(); side.classList.add('chosen'); choose.classList.add('picked');
    setTimeout(() => { location.href = side.href; }, 650);
  });
  addEventListener('pageshow', e => { if (e.persisted && choose) { choose.classList.remove('picked'); choose.querySelectorAll('.chosen').forEach(s => s.classList.remove('chosen')); } }); // back button restores the chooser
})();
