// Portlance Exports: header, hero slider, scroll reveal, product detail, enquiry form
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
document.querySelectorAll('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });

// header: solid once the page scrolls; mobile menu
const head = document.querySelector('.site-head');
const solid = () => head && head.classList.toggle('solid', scrollY > 40);
addEventListener('scroll', solid, { passive: true }); solid();
const menuBtn = document.querySelector('.menu-btn'), nav = document.querySelector('.nav');
if (menuBtn) menuBtn.addEventListener('click', () => { const open = menuBtn.getAttribute('aria-expanded') !== 'true'; menuBtn.setAttribute('aria-expanded', open); nav.classList.toggle('open', open); });

// hero slider: crossfade + slow zoom, dots, autoplay (paused on hover, off for reduced motion)
const slides = [...document.querySelectorAll('.slide')], dots = document.querySelector('.dots');
if (slides.length) {
  let i = 0, timer = null;
  const show = n => { i = (n + slides.length) % slides.length; slides.forEach((s, k) => { s.classList.toggle('on', k === i); s.setAttribute('aria-hidden', k !== i); });
    dots && [...dots.children].forEach((d, k) => d.setAttribute('aria-current', k === i)); };
  slides.forEach((s, k) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', `Show slide ${k + 1}`); b.onclick = () => { show(k); play(); }; dots.appendChild(b); });
  const play = () => { clearInterval(timer); if (!reduce) timer = setInterval(() => show(i + 1), 6500); };
  const hero = document.querySelector('.hero'); hero.addEventListener('mouseenter', () => clearInterval(timer)); hero.addEventListener('mouseleave', play);
  show(0); play();
}

// reveal on scroll
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .15 });
document.querySelectorAll('.reveal').forEach(el => io.observe(el));

// product detail page (product.html?p=black-pepper | green-cardamom)
const PRODUCTS = {
  'black-pepper': {
    name: 'Black Pepper, Whole',
    lead: 'Whole black peppercorns, sun-dried and machine cleaned, graded by size and bulk density to the specification on your contract. A reference sample is kept for every lot.',
    images: [['img/heap-pepper.webp', 'cut'], ['img/hero-pepper.jpg', ''], ['img/story-wide.jpg', '']],
    highlights: ['Whole, sun-dried peppercorns', 'Machine cleaned and destoned', 'Graded by size and density (g/L)', 'Moisture, colour and purity tested', 'Samples before you contract'],
    packing: [['Moisture', '≤ 12 % typical'], ['Grade', 'To your specification'], ['Packing', '25 / 50 kg jute or PP bags'], ['Shipment', '20′ / 40′ FCL · LCL'], ['Terms', 'FOB · CFR · CIF']],
    enquire: 'Black pepper, whole (grade to specification)' },
  'green-cardamom': {
    name: 'Green Cardamom 7–8 mm',
    lead: 'Whole green cardamom capsules, 7–8 mm, deep green. Cured on trays at gentle heat rather than in the sun, to hold the colour and the aromatic oil buyers pay for.',
    images: [['img/heap-cardamom.webp', 'cut'], ['img/hero-cardamom.jpg', ''], ['img/cardamom-flat.jpg', '']],
    highlights: ['Capsule size 7–8 mm', 'Deep green colour', 'Cured at 45–50 °C', 'Sieved and colour-sorted', 'Samples before you contract'],
    packing: [['Moisture', '≤ 10 %'], ['Size', '7–8 mm'], ['Packing', '10 / 25 kg lined cartons or bags'], ['Shipment', '20′ / 40′ FCL · LCL'], ['Terms', 'FOB · CFR · CIF']],
    enquire: 'Green cardamom 7–8 mm, deep green' } };
const detail = document.getElementById('product-detail');
if (detail) {
  const key = new URLSearchParams(location.search).get('p'), P = PRODUCTS[key] || PRODUCTS['black-pepper'];
  document.title = `${P.name} | Portlance Exports`;
  const main = detail.querySelector('.main-img img'), thumbs = detail.querySelector('.thumbs');
  const pick = k => { const [src, cls] = P.images[k]; main.src = src; main.className = cls; main.alt = P.name; [...thumbs.children].forEach((b, n) => b.setAttribute('aria-current', n === k)); };
  P.images.forEach(([src], k) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', `Photo ${k + 1}`); b.innerHTML = `<img src="${src}" alt="">`; b.onclick = () => pick(k); thumbs.appendChild(b); });
  pick(0);
  detail.querySelector('h1').textContent = P.name;
  detail.querySelector('.lead').textContent = P.lead;
  detail.querySelector('.ticks').innerHTML = P.highlights.map(h => `<li>${h}</li>`).join('');
  detail.querySelector('.kv').innerHTML = P.packing.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');
  detail.querySelector('[data-enquire]').href = `contact.html?product=${encodeURIComponent(P.enquire)}`;
}

// enquiry form: FormSubmit emails data-email; falls back to the visitor's mail app
const form = document.getElementById('quote');
if (form) {
  const q = new URLSearchParams(location.search), sel = document.getElementById('f-prod');
  if (q.get('product')) sel.value = q.get('product');
  if (q.get('type')) document.getElementById('f-type').value = q.get('type');
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const btn = form.querySelector('button'), status = document.getElementById('quote-status'), f = new FormData(form);
    btn.disabled = true; btn.textContent = 'Sending…'; status.textContent = '';
    try {
      const data = Object.fromEntries(f);
      Object.assign(data, { _subject: `Website ${data.request.toLowerCase()} request: ${data.product} (${data.name})`, _replyto: data.email, _template: 'table', _captcha: 'false' });
      const res = await fetch(`https://formsubmit.co/ajax/${form.dataset.email}`, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(data) });
      const out = await res.json().catch(() => ({}));
      if (!res.ok || String(out.success) !== 'true') throw new Error(out.message || res.status);
      form.reset(); btn.textContent = 'Enquiry sent';
      status.textContent = 'Thank you. We have your enquiry and will reply by email, usually within one working day.';
    } catch {
      btn.disabled = false; btn.textContent = 'Send enquiry';
      status.textContent = 'Could not send from this page, so your email app is opening with the enquiry filled in.';
      const body = `Request: ${f.get('request')}\nName: ${f.get('name')}\nCompany: ${f.get('company')}\nEmail: ${f.get('email')}\nPhone: ${f.get('phone')}\nProduct: ${f.get('product')}\nQuantity: ${f.get('qty')}\nDestination port: ${f.get('port')}\n\n${f.get('msg')}`;
      location.href = `mailto:${form.dataset.email}?subject=${encodeURIComponent('Enquiry: ' + f.get('product'))}&body=${encodeURIComponent(body)}`;
    }
  });
}

// floating cardamom: starts large above the hero spices, then follows the page down the right margin,
// turning as you scroll (frame = scroll distance). Static for reduced motion.
const pod = document.querySelector('.float-pod');
if (pod) {
  const FR = 60, COLS = 10, ROWS = 6, BOX = 180, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, k) => a + (b - a) * k;
  let ticking = false;
  const place = () => {
    ticking = false;
    const W = innerWidth, H = innerHeight, y = scrollY, mobile = W < 760, hasHero = !!document.querySelector('.hero');
    const k = hasHero ? clamp(y / (H * .75), 0, 1) : 1, k2 = k * k * (3 - 2 * k);
    const size = lerp(mobile ? 120 : 190, mobile ? 64 : 112, k2);
    const margin = Math.max(0, (W - 1200) / 2);
    const sideX = margin > size + 16 ? W - margin / 2 - size / 2 : W - size * .78;           // in the margin, or tucked against the edge
    const sway = Math.sin(y / 260) * (margin > size + 16 ? Math.min(28, margin / 2 - size / 2) : 6);
    const x = lerp(mobile ? W * .62 - size / 2 : W * .55 - size / 2, sideX + sway, k2);
    const yy = lerp(mobile ? H * .14 : H * .18, H * .46 + Math.sin(y / 340) * H * .1 - size / 2, k2);
    const f = reduce ? 0 : Math.floor(((y / 9) % FR + FR) % FR), c = f % COLS, r = Math.floor(f / COLS);
    pod.style.backgroundPosition = `${c / (COLS - 1) * 100}% ${r / (ROWS - 1) * 100}%`;
    pod.style.transform = `translate3d(${x}px,${yy}px,0) scale(${size / BOX})`;
    const foot = document.querySelector('.site-foot'), fb = foot ? foot.getBoundingClientRect().top : 1e9;
    pod.style.opacity = fb < H * .55 ? 0 : '';                                                   // step aside for the footer links
  };
  const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(place); } };
  addEventListener('scroll', req, { passive: true }); addEventListener('resize', req);
  const img = new Image(); img.onload = () => { place(); pod.classList.add('on'); }; img.src = 'img/cardamom-spin.webp';
}
