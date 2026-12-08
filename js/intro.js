// Home page: logo intro (once per visit) that docks into the header, and the two-spice chooser
(() => {
  const root = document.documentElement, intro = document.querySelector('.intro');
  if (intro && root.classList.contains('intro-on')) {
    const lockup = intro.querySelector('.lockup'), target = document.querySelector('.site-head .logo img');
    let done = false;
    const dock = () => {
      if (done) return; done = true; clearTimeout(timer);
      try { sessionStorage.setItem('pl-intro', '1'); } catch (e) {}
      intro.classList.add('leave');
      lockup.getAnimations({ subtree: true }).forEach(a => a.finish()); // an early skip still flies the complete logo
      const a = lockup.getBoundingClientRect(), b = target.getBoundingClientRect();
      // freeze the lockup where it is, then fly it onto the header logo (same artwork, so the hand-off is seamless)
      Object.assign(lockup.style, { left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', transform: 'none', transformOrigin: '0 0' });
      const fly = lockup.animate([{ transform: 'none' }, { transform: `translate(${b.left - a.left}px,${b.top - a.top}px) scale(${b.width / a.width})` }],
        { duration: 900, delay: 250, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'forwards' });
      intro.animate([{ backgroundColor: getComputedStyle(intro).backgroundColor }, { backgroundColor: 'rgba(21,18,16,0)' }], { duration: 800, delay: 450, easing: 'ease', fill: 'forwards' });
      fly.onfinish = () => { root.classList.remove('intro-on'); intro.remove(); };
    };
    const timer = setTimeout(dock, 3600);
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
