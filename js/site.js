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
    lead: 'Whole Indian black peppercorns (Piper nigrum L.), sun-dried, machine-cleaned, destoned and spiral-separated, graded to MG1, TGSEB, FAQ or a custom bulk density. A sealed reference sample is kept for every lot.',
    images: [['img/pepper-leaf.jpg', ''], ['img/pepper-hero.jpg', ''], ['img/pepper-bowl.jpg', '']],
    highlights: ['Grades: MG1, TGSEB, FAQ or custom 500–580+ g/L', 'Sun-dried, machine-cleaned, destoned, spiral-separated', 'Extraneous matter ≤ 0.5 % (ASTA / ESA)', 'Pre-shipment lab testing with COA', 'Samples before you contract'],
    packing: [['Moisture', '≤ 11.5 – 12 % max'], ['Bulk density', '500–580+ g/L'], ['Packing', '25 / 50 kg new jute bags or woven PP sacks'], ['Shipment', '20′ / 40′ FCL · LCL'], ['Terms', 'FOB Cochin / Tuticorin · CFR · CIF']],
    enquire: 'Black pepper, whole (MG1 / TGSEB / FAQ / custom g/L)' },
  'green-cardamom': {
    name: 'Green Cardamom',
    lead: 'Whole Indian green cardamom (Elettaria cardamomum): 7–8 mm Bold, 8 mm+ Super Bold or 6–7 mm, deep green. Cured on trays at 45–50 °C rather than in the sun, to lock in the volatile oils and natural colour.',
    images: [['img/cardamom-hand.jpg', ''], ['img/cardamom-hero.jpg', ''], ['img/cardamom-dark.jpg', '']],
    highlights: ['Grades: 7–8 mm Bold, 8 mm+ Super Bold, 6–7 mm', 'Deep green colour', 'Cured at 45–50 °C', 'Sieved and colour-sorted, lab tested with COA', 'Samples before you contract'],
    packing: [['Moisture', '≤ 10 % max'], ['Bulk density', '380–435 g/L (grade dependent)'], ['Packing', '10 / 25 kg aroma-barrier poly-lined cartons'], ['Shipment', '20′ / 40′ FCL · LCL'], ['Terms', 'FOB Cochin / Tuticorin · CFR · CIF']],
    enquire: 'Green cardamom (7–8 mm Bold / 8 mm+ / 6–7 mm)' } };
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
  detail.querySelector('[data-journey]').href = `journey.html?crop=${key === 'green-cardamom' ? 'cardamom' : 'pepper'}`;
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
    const ctl = new AbortController(), slow = setTimeout(() => { status.textContent = 'Still sending, this can take a few seconds…'; }, 6000), stop = setTimeout(() => ctl.abort(), 25000); // FormSubmit can take ~50 s; don't leave the button hanging
    try {
      const data = Object.fromEntries(f);
      Object.assign(data, { _subject: `Website ${data.request.toLowerCase()} request: ${data.product} (${data.name})`, _replyto: data.email, _template: 'table', _captcha: 'false' });
      const res = await fetch(`https://formsubmit.co/ajax/${form.dataset.email}`, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(data), signal: ctl.signal });
      const out = await res.json().catch(() => ({}));
      if (!res.ok || String(out.success) !== 'true') throw new Error(out.message || res.status);
      clearTimeout(slow); clearTimeout(stop);
      form.reset(); btn.textContent = 'Enquiry sent';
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

