// Portlance Exports: header, mobile drawer, grade switcher, gallery, enquiry form
(() => {
  document.querySelectorAll('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });

  // header: solid once the page scrolls
  const head = document.querySelector('.site-head');
  const solid = () => head && head.classList.toggle('solid', scrollY > 40);
  addEventListener('scroll', solid, { passive: true }); solid();

  // mobile drawer: solid frosted panel with the quote CTA; Esc, a link or a wider window closes it
  const menuBtn = document.querySelector('.menu-btn'), nav = document.getElementById('site-nav');
  if (menuBtn && nav) {
    const setMenu = open => {
      menuBtn.setAttribute('aria-expanded', open);
      menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      nav.classList.toggle('open', open); head.classList.toggle('menu-open', open);
      document.body.classList.toggle('menu-lock', open);
    };
    menuBtn.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
    nav.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
    addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menuBtn.focus(); } });
    matchMedia('(min-width: 961px)').addEventListener('change', e => { if (e.matches) setMenu(false); });
    document.addEventListener('pl:close-menu', () => setMenu(false));
  }

  // grade switcher (ARIA tabs, arrow keys move between grades)
  document.querySelectorAll('[role="tablist"]').forEach(list => {
    const tabs = [...list.querySelectorAll('[role="tab"]')];
    const select = (tab, focus) => {
      tabs.forEach(t => {
        const on = t === tab, panel = document.getElementById(t.getAttribute('aria-controls'));
        t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1;
        if (panel) { panel.hidden = !on; if (on) { panel.classList.remove('panel-anim'); void panel.offsetWidth; panel.classList.add('panel-anim'); } }
      });
      if (focus) tab.focus();
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => select(t));
      t.addEventListener('keydown', e => {
        const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (k) { e.preventDefault(); select(tabs[(i + k + tabs.length) % tabs.length], true); }
        else if (e.key === 'Home') { e.preventDefault(); select(tabs[0], true); }
        else if (e.key === 'End') { e.preventDefault(); select(tabs[tabs.length - 1], true); }
      });
    });
  });

  // product gallery: thumbnails swap the main photograph
  document.querySelectorAll('.gallery').forEach(g => {
    const main = g.querySelector('.main img'), thumbs = [...g.querySelectorAll('.thumbs button')];
    thumbs.forEach(b => b.addEventListener('click', () => {
      if (b.getAttribute('aria-pressed') === 'true') return;
      thumbs.forEach(t => t.setAttribute('aria-pressed', t === b));
      const img = b.querySelector('img');
      main.classList.add('swap');
      const next = new Image(); next.src = b.dataset.src;
      const show = () => {
        main.src = b.dataset.src; main.alt = img.alt;
        main.width = +b.dataset.w || main.width; main.height = +b.dataset.h || main.height;
        requestAnimationFrame(() => main.classList.remove('swap'));
      };
      next.decode ? next.decode().then(show, show) : (next.onload = show);
    }));
  });

  // enquiry form: FormSubmit emails data-email; falls back to the visitor's mail app
  const form = document.getElementById('quote');
  if (form) {
    const q = new URLSearchParams(location.search), sel = document.getElementById('f-prod'), type = document.getElementById('f-type');
    const has = (s, v) => s && [...s.options].some(o => o.value === v);
    if (has(sel, q.get('product'))) sel.value = q.get('product');
    if (has(type, q.get('type'))) type.value = q.get('type');
    const grade = (q.get('grade') || '').slice(0, 60), msg = document.getElementById('f-msg');
    if (grade && msg && !msg.value) msg.value = `Grade of interest: ${grade}\n`;

    form.addEventListener('submit', async e => {
      e.preventDefault();
      const btn = form.querySelector('button[type="submit"]'), status = document.getElementById('quote-status'), f = new FormData(form);
      btn.disabled = true; btn.textContent = 'Sending…'; status.textContent = ''; status.classList.remove('ok');
      const ctl = new AbortController(), slow = setTimeout(() => { status.textContent = 'Still sending, this can take a few seconds…'; }, 6000), stop = setTimeout(() => ctl.abort(), 25000); // FormSubmit can be slow; don't leave the button hanging
      try {
        const data = Object.fromEntries(f);
        Object.assign(data, { _subject: `Website ${String(data.request || 'quote').toLowerCase()} request: ${data.product} (${data.name})`, _replyto: data.email, _template: 'table', _captcha: 'false' });
        const res = await fetch(`https://formsubmit.co/ajax/${form.dataset.email}`, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(data), signal: ctl.signal });
        const out = await res.json().catch(() => ({}));
        if (!res.ok || String(out.success) !== 'true') throw new Error(out.message || res.status);
        clearTimeout(slow); clearTimeout(stop);
        form.reset(); btn.textContent = 'Enquiry sent';
        status.classList.add('ok');
        status.textContent = 'Thank you. We have your enquiry and will reply by email, usually within one working day.';
      } catch {
        clearTimeout(slow); clearTimeout(stop);
        btn.disabled = false; btn.textContent = 'Send enquiry';
        status.textContent = 'Could not send from this page, so your email app is opening with the enquiry filled in.';
        const body = `Request: ${f.get('request')}\nName: ${f.get('name')}\nCompany: ${f.get('company')}\nEmail: ${f.get('email')}\nPhone: ${f.get('phone')}\nProduct: ${f.get('product')}\nQuantity: ${f.get('qty')}\nDestination port: ${f.get('port')}\n\n${f.get('msg')}`;
        location.href = `mailto:${form.dataset.email}?subject=${encodeURIComponent('Enquiry: ' + f.get('product'))}&body=${encodeURIComponent(body)}`;
      }
    });
  }
})();
