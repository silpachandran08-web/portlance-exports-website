// Farm-to-container journey on product.html: one SVG scene per step, switched as each step text scrolls to mid-screen
(() => {
  const box = document.getElementById('journey');
  if (!box) return;
  const cardamom = new URLSearchParams(location.search).get('p') === 'green-cardamom';
  let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647; // fixed seed: same scene every load
  const C = { leaf: '#3d7436', leaf2: '#2c5a29', leaf3: '#4e8c40', stem: '#4d7d33', bark: '#87664b', soil: '#6b4a31', berry: '#7ca23c', ripe: '#b8402a', jute: '#c9a26a', sea: '#2d5a70' };
  const st = body => `<g class="st">${body}</g>`;
  const at = (x, y, inner, extra = '') => `<g transform="translate(${x} ${y}) ${extra}">${inner}</g>`;
  const d = s => `style="--d:${s}s"`;

  // shared scenery
  const sky = '<rect width="600" height="480" fill="url(#jsky)"/>';
  const hills = '<path d="M0 290C90 240 170 252 250 278S420 238 600 272V400H0Z" fill="#dde4c8"/><path d="M0 326C110 296 210 314 320 330S500 300 600 322V400H0Z" fill="#cbd7ae"/>';
  const ground = `<path d="M0 384Q150 374 300 384T600 384V480H0Z" fill="#87995a"/><path d="M0 396Q150 390 300 396T600 396V480H0Z" fill="${C.soil}"/>`;
  const outdoor = sky + hills + ground;
  const indoor = '<rect width="600" height="480" fill="#efe6d5"/><rect y="378" width="600" height="102" fill="#d8caae"/><path d="M0 378H600" stroke="#c4b393" stroke-width="2"/><rect x="40" y="60" width="120" height="90" rx="4" fill="#dfeaf0" stroke="#cdbb98" stroke-width="6"/><path d="M100 60V150M40 105H160" stroke="#cdbb98" stroke-width="4"/>';
  const sun = (x, y) => at(x, y, `<g class="spin">${Array.from({ length: 12 }, (_, i) => `<path d="M0-46V-58" transform="rotate(${i * 30})" stroke="#f0b13f" stroke-width="4" stroke-linecap="round"/>`).join('')}</g><circle r="32" fill="#f3bb48"/>`);
  const water = at(392, 268, '<g transform="rotate(-25)"><rect x="0" y="-16" width="52" height="34" rx="7" fill="#8f9ca3"/><path d="M2 -8L-34 -24" stroke="#8f9ca3" stroke-width="6" stroke-linecap="round"/><path d="M50 -10Q72 0 50 14" fill="none" stroke="#7d8a91" stroke-width="5"/></g>')
    + [0, .4, .8].map((t, i) => `<ellipse class="drip" style="animation-delay:${t}s" cx="${354 + i * 6}" cy="290" rx="2.4" ry="4" fill="#6fb2d6"/>`).join('');
  const basket = (x, y, pile) => at(x, y, `<ellipse cy="-46" rx="46" ry="10" fill="#6e4d2c"/>${pile}<path d="M-46-46L-36 0H36L46-46Q0-34-46-46Z" fill="#a8783f"/><path d="M-43-32H43M-40-18H40" stroke="#8a6131" stroke-width="2"/>`);
  const tick = (y, delay, label) => `<rect x="14" y="${y - 9}" width="16" height="16" rx="3" fill="none" stroke="#9a8d7c" stroke-width="2"/><path class="g-draw" ${d(delay)} pathLength="1" d="M16 ${y}l5 5 10-12" fill="none" stroke="#c8432b" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><text x="40" y="${y + 4}" font-size="11.5" fill="#3a332c">${label}</text>`;
  const checklist = items => at(440, 150, `<rect width="128" height="196" rx="10" fill="#87664b"/><rect x="8" y="18" width="112" height="170" rx="4" fill="#fff"/><rect x="40" y="6" width="48" height="20" rx="5" fill="#5a4636"/><text x="16" y="48" font-size="12" font-weight="700" fill="#151210">Quality check</text>${items.map((t, i) => tick(82 + i * 38, 1.3 + i * .45, t)).join('')}`);

  // packing: three bags (pepper) or cartons (cardamom) drop onto a pallet, then the checklist ticks
  const pack = () => {
    const sack = (x, y, t) => at(x, y, `<g class="g-drop" style="--d:${t}s;--y:-300px"><path d="M-54 0C-60-40-58-90-47-112Q0-124 47-112C58-90 60-40 54 0Q0 7-54 0Z" fill="${C.jute}"/><path d="M-44-104Q0-114 44-104" fill="none" stroke="#9c7742" stroke-width="2" stroke-dasharray="5 4"/><path d="M-40-30Q0-24 40-30M-46-70Q0-64 46-70" fill="none" stroke="#b58f58" stroke-width="1.5"/><text y="-58" text-anchor="middle" font-size="10" font-weight="800" fill="#5a3218">PORTLANCE</text><text y="-44" text-anchor="middle" font-size="8.5" font-weight="700" fill="#5a3218">BLACK PEPPER</text><text y="-31" text-anchor="middle" font-size="8.5" fill="#5a3218">50 KG</text></g>`);
    const carton = (x, y, t) => at(x, y, `<g class="g-drop" style="--d:${t}s;--y:-300px"><rect x="-52" y="-82" width="104" height="82" fill="#cfa66b"/><rect x="-52" y="-82" width="104" height="10" fill="#b98f55"/><rect x="-8" y="-82" width="16" height="30" fill="#e8d6b4"/><text y="-40" text-anchor="middle" font-size="10" font-weight="800" fill="#2f5a1f">PORTLANCE</text><text y="-27" text-anchor="middle" font-size="8.5" font-weight="700" fill="#2f5a1f">GREEN CARDAMOM</text><text y="-15" text-anchor="middle" font-size="8.5" fill="#2f5a1f">7–8 mm</text></g>`);
    const pallet = '<rect x="96" y="372" width="280" height="10" fill="#a47c4f"/><rect x="104" y="382" width="16" height="10" fill="#8a6640"/><rect x="228" y="382" width="16" height="10" fill="#8a6640"/><rect x="352" y="382" width="16" height="10" fill="#8a6640"/>';
    const goods = cardamom ? carton(180, 372, .1) + carton(292, 372, .35) + carton(236, 290, .7)
      : sack(178, 372, .1) + sack(294, 372, .35) + sack(236, 268, .7);
    return st(indoor + pallet + goods + checklist(cardamom ? ['Size 7–8 mm', 'Deep green', 'Moisture ≤10%'] : ['Moisture ≤12%', 'Size &amp; density', 'Purity']));
  };

  // export: crane lowers the Portlance container onto the ship, which then sails
  const ship = () => {
    const stack = [['#2f6f8f', 190], ['#8a6a4f', 232], ['#3d7436', 274], ['#9aa3a8', 316], ['#2f6f8f', 358], ['#b0874f', 400], ['#566270', 442]]
      .map(([c, x]) => `<rect x="${x}" y="304" width="40" height="26" fill="${c}"/><path d="M${x + 8} 307v20M${x + 16} 307v20M${x + 24} 307v20M${x + 32} 307v20" stroke="rgba(0,0,0,.18)"/>`).join('')
      + '<rect x="190" y="278" width="40" height="26" fill="#566270"/><rect x="400" y="278" width="82" height="26" fill="#3d7436"/>';
    const box = '<g class="g-drop" style="--d:.2s;--y:-170px"><rect x="274" y="278" width="82" height="26" fill="#c8432b"/><path d="M282 281v20M290 281v20M340 281v20M348 281v20" stroke="rgba(0,0,0,.2)"/><text x="315" y="295" text-anchor="middle" font-size="9" font-weight="800" fill="#fff" letter-spacing="1">PORTLANCE</text></g>';
    const vessel = `<g class="g-sail" style="--d:2s"><g class="bob">${stack}${box}<rect x="500" y="236" width="48" height="94" fill="#f3efe7"/><rect x="506" y="246" width="36" height="8" fill="#2d5a70"/><rect x="520" y="214" width="10" height="22" fill="#c8432b"/><path d="M150 330H568L546 384H176Z" fill="#1d1916"/><path d="M154 340H564" stroke="#c8432b" stroke-width="6"/><text x="200" y="370" font-size="11" font-weight="700" fill="#efe6d5" letter-spacing="2">PORTLANCE</text></g></g>`;
    const crane = '<rect x="0" y="318" width="140" height="162" fill="#77726c"/><rect x="0" y="314" width="140" height="8" fill="#5e5a55"/><path d="M34 316L44 112M110 316L100 112M38 230H106" stroke="#e0a43a" stroke-width="8"/><path d="M10 108H430" stroke="#e0a43a" stroke-width="10"/><path d="M60 108L72 70L84 108" fill="none" stroke="#e0a43a" stroke-width="6"/><rect x="300" y="100" width="30" height="14" fill="#5e5a55"/>';
    const cable = '<path class="cable" d="M315 114V278" stroke="#3a332c" stroke-width="2"/>';
    const waves = y => `<path class="wave" d="M-120 ${y}${Array.from({ length: 12 }, () => 'q30 -8 60 0t60 0').join('')}" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="3"/>`;
    return st(sky + `<rect y="336" width="600" height="144" fill="${C.sea}"/>` + crane + cable + vessel + waves(400) + waves(440).replace('class="wave"', 'class="wave w2"'));
  };

  let scenes, steps;
  if (!cardamom) {
    const trunk = '<path d="M284 398L290 30H312L318 398Z" fill="#87664b"/><path d="M296 380V320M306 300V240M298 200V150M305 120V70" stroke="#6f523b" stroke-width="2"/><g fill="#5c7f3d"><ellipse cx="300" cy="18" rx="130" ry="44"/><ellipse cx="200" cy="40" rx="70" ry="28"/><ellipse cx="400" cy="40" rx="70" ry="28"/></g>';
    const nodes = [[300, 392], [320, 352], [289, 314], [318, 276], [289, 238], [316, 200], [291, 162], [313, 126], [298, 92]];
    let vinePath = `M${nodes[0]}`;
    for (let i = 1; i < nodes.length - 1; i++) vinePath += `Q${nodes[i]} ${(nodes[i][0] + nodes[i + 1][0]) / 2},${(nodes[i][1] + nodes[i + 1][1]) / 2}`;
    vinePath += `L${nodes[nodes.length - 1]}`;
    const leaf = (x, y, a, cls, t) => at(x, y, `<g class="${cls}" ${d(t)}><path d="M0 0C9-13 32-14 42 0C32 14 9 13 0 0Z" fill="${C.leaf}"/><path d="M3 0H38" stroke="${C.leaf2}" stroke-width="1.3"/></g>`, `rotate(${a})`);
    const leaves = cls => nodes.slice(1).map(([x, y], i) => leaf(x, y, i % 2 ? 196 : -16, cls, .3 + i * .26)).join('');
    const spikeAt = nodes.slice(2, 8).map(([x, y], i) => [x + (i % 2 ? -26 : 26), y + 6]);
    const spike = ripe => Array.from({ length: 8 }, (_, k) => `<circle cx="${Math.sin(k * .7) * 1.6}" cy="${k * 7.2}" r="4.3" fill="${ripe && k < 2 ? C.ripe : C.berry}"/>`).join('') + '<path d="M0 -4V0" stroke="#4d7d33" stroke-width="2"/>';
    const vine = (cls = '') => `<path class="${cls}" pathLength="1" d="${vinePath}" fill="none" stroke="${C.stem}" stroke-width="5" stroke-linecap="round"/>`;
    const ladder = '<path d="M236 398L272 150M262 398L296 152" stroke="#b4925f" stroke-width="5"/>' + Array.from({ length: 8 }, (_, i) => `<path d="M${240 + i * 4.4} ${370 - i * 30}H${266 + i * 4.2}" stroke="#b4925f" stroke-width="4"/>`).join('');
    const corns = Array.from({ length: 64 }, () => { const y = 338 + rnd() * 66, half = 160 + (y - 338) * .8; return `<circle class="g-dry" style="--d:${(rnd() * 1.8).toFixed(2)}s" cx="${(300 + (rnd() * 2 - 1) * (half - 14)).toFixed(1)}" cy="${y.toFixed(1)}" r="5.4"/>`; }).join('');
    scenes = [
      st(outdoor + trunk + '<ellipse cx="340" cy="396" rx="42" ry="9" fill="#5a3d28"/>' + at(340, 394, `<g class="g-up" ${d(.4)}><path d="M0 0C-3-22 3-44 0-66" fill="none" stroke="${C.stem}" stroke-width="3.5"/>${leaf(0, -40, 200, '', 0)}${leaf(0, -62, -30, '', 0)}</g>`) + water),
      st(outdoor + trunk + vine('g-draw') + leaves('g-leaf') + spikeAt.map(([x, y], i) => at(x, y, `<g class="g-hang" ${d(2.6 + i * .14)}>${spike(false)}</g>`)).join('')),
      st(outdoor + trunk + vine() + leaves('') + ladder + spikeAt.map(([x, y], i) => at(x, y, `<g class="g-fall" style="--d:${.5 + i * .3}s;--tx:${150 - x}px;--ty:${350 - y}px">${spike(true)}</g>`)).join('')
        + basket(150, 398, `<ellipse class="g-up" ${d(2.2)} cy="-48" rx="40" ry="12" fill="${C.berry}"/>`)),
      st(outdoor + sun(500, 90) + '<path d="M140 336H460L520 408H80Z" fill="#cfab70"/><path d="M130 348H470M118 362H482M106 376H494M94 390H506" stroke="#bb975c" stroke-width="1.5"/>' + `<g fill="${C.berry}">${corns}</g>` + [190, 300, 410].map((x, i) => `<path class="heat" style="animation-delay:${i * .7}s" d="M${x} 330q8-10 0-20t0-20" fill="none" stroke="rgba(240,177,63,.7)" stroke-width="3" stroke-linecap="round"/>`).join('')),
      pack(), ship()];
    steps = [['Planting', 'Vines are planted from cuttings at the foot of shade trees in the hill estates, timed with the monsoon rains.'],
      ['Growing', 'The vine climbs its support tree. From around the third year it flowers and sets long green spikes of berries.'],
      ['Harvest', 'Spikes are hand-picked once a berry or two on each turns red, then threshed to separate the berries.'],
      ['Sun-drying', 'Berries are spread on clean mats in the sun for 5–7 days until they turn black, wrinkled and below 12 % moisture.'],
      ['Grading & packing', 'Cleaned, destoned and graded by size and density, tested for moisture and purity, then packed in 25 / 50 kg bags.'],
      ['Export', 'Bags are loaded and the container is sealed at origin, with phytosanitary, origin and quality documents ready.']];
  } else {
    const tree = (x, h, w, trunkC, crown) => `<rect x="${x - w / 2}" y="${398 - h}" width="${w}" height="${h}" fill="${trunkC}"/><g fill="${crown}"><ellipse cx="${x}" cy="${398 - h}" rx="${w * 4.2}" ry="${w * 1.7}"/><ellipse cx="${x - w * 2.6}" cy="${410 - h}" rx="${w * 2.4}" ry="${w * 1.2}"/><ellipse cx="${x + w * 2.6}" cy="${412 - h}" rx="${w * 2.4}" ry="${w * 1.2}"/></g>`;
    const forest = tree(90, 330, 18, '#a48a70', '#9fb37f') + tree(520, 350, 20, '#a48a70', '#9fb37f') + tree(330, 400, 14, '#b39c84', '#b4c495');
    const shoots = (anim) => Array.from({ length: 7 }, (_, k) => {
      const a = -27 + k * 9, h = 170 + [0, 50, 20, 80, 30, 60, 10][k];
      const lv = [1, 2, 3, 4].map(j => at(0, -h * (.3 + j * .16), `<path d="M0 0C20-10 62-10 88 0C62 7 20 9 0 0Z" fill="${j % 2 ? C.leaf : C.leaf3}"/>`, `rotate(${(j + k) % 2 ? -58 : -122})`)).join('');
      return at(300, 394, `<g class="${anim ? 'g-up' : ''}" ${d(.2 + k * .16)}><path d="M0 0V${-h}" stroke="#5b8a3a" stroke-width="4"/>${lv}</g>`, `rotate(${a})`);
    }).join('');
    const pods = [[270, 396], [250, 399], [230, 398], [212, 396], [332, 398], [354, 400], [376, 399], [396, 396]];
    const panicles = cls => `<path class="${cls}" ${d(1.6)} pathLength="1" d="M300 394Q250 404 200 396M300 394Q360 406 410 396" fill="none" stroke="#6d8f3e" stroke-width="2.5"/>`;
    const pod = ([x, y], cls, extra) => `<ellipse class="${cls}" ${extra} cx="${x}" cy="${y - 4}" rx="7" ry="5" fill="#86b24c" stroke="#5f8a35" stroke-width="1"/>`;
    const trays = [176, 246, 316].map(y => `<rect x="170" y="${y}" width="220" height="8" fill="#b08a5a"/>` + Array.from({ length: 13 }, (_, i) => `<ellipse class="g-cure" style="--d:${(.4 + rnd() * 1.4).toFixed(2)}s" cx="${184 + i * 16.5}" cy="${y - 5}" rx="7" ry="5"/>`).join('')).join('');
    scenes = [
      st(outdoor + forest + '<ellipse cx="300" cy="398" rx="44" ry="10" fill="#5a3d28"/><ellipse cx="300" cy="396" rx="18" ry="9" fill="#9a6e44"/>' + [-14, 0, 12].map((x, i) => at(300 + x, 392, `<path class="g-up" ${d(.5 + i * .25)} d="M0 0C-2-24 2-48 ${x / 2}-${70 + i * 16}" fill="none" stroke="${C.stem}" stroke-width="4" stroke-linecap="round"/>`)).join('') + water),
      st(outdoor + forest + shoots(true) + panicles('g-draw') + pods.map((p, i) => pod(p, 'g-pop', d(2.4 + i * .12))).join('')),
      st(outdoor + forest + shoots(false) + panicles('') + pods.map((p, i) => pod(p, 'g-fall', `style="--d:${.4 + i * .22}s;--tx:${480 - p[0]}px;--ty:${350 - p[1]}px"`)).join('')
        + basket(480, 398, `<ellipse class="g-up" ${d(2.4)} cy="-48" rx="40" ry="12" fill="#86b24c"/>`)),
      st(indoor + '<rect x="150" y="110" width="260" height="270" rx="8" fill="#5a4030"/><rect x="162" y="122" width="236" height="246" fill="#3a2a20"/>' + trays
        + '<rect class="flicker" x="190" y="350" width="180" height="10" rx="5" fill="#e0703a"/>' + [210, 280, 350].map((x, i) => `<path class="heat" style="animation-delay:${i * .6}s" d="M${x} 344q7-9 0-18t0-18" fill="none" stroke="rgba(240,140,70,.6)" stroke-width="3" stroke-linecap="round"/>`).join('')
        + at(470, 130, `<rect x="-11" width="22" height="200" rx="11" fill="#fff" stroke="#c9bba3" stroke-width="2"/><circle cy="214" r="20" fill="#c8432b"/><rect class="g-up" ${d(.5)} x="-5" y="70" width="10" height="140" rx="5" fill="#c8432b"/><path d="M11 70h10M11 90h10" stroke="#3a332c" stroke-width="2"/><text x="26" y="74" font-size="12" font-weight="700" fill="#3a332c">50°</text><text x="26" y="94" font-size="12" font-weight="700" fill="#3a332c">45°</text>`)),
      pack(), ship()];
    steps = [['Planting', 'Young plants are set in the shade of the forest canopy, in the cool, humid hills where cardamom grows best.'],
      ['Growing', 'The clump sends up tall leafy shoots. Flowering stems creep along the ground at its base and set green capsules.'],
      ['Harvest', 'Capsules are picked by hand, round by round every few weeks, only when they are fully mature.'],
      ['Curing', 'Pods are cured on trays at a gentle 45–50 °C, which locks in the deep green colour and the aroma.'],
      ['Grading & packing', 'Polished, sieved to 7–8 mm and colour-sorted, moisture checked below 10 %, then packed in lined cartons.'],
      ['Export', 'Cartons are loaded and the container is sealed at origin, with phytosanitary, origin and quality documents ready.']];
  }

  const scene = box.querySelector('.scene'), list = box.querySelector('.jr-steps'), label = box.querySelector('.jr-label'), bar = box.querySelector('.jr-bar');
  scene.innerHTML = `<svg viewBox="0 0 600 480" font-family="Inter,system-ui,sans-serif" role="img" aria-label="Illustrated journey from farm to container"><defs><linearGradient id="jsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4ead8"/><stop offset="1" stop-color="#eef0e2"/></linearGradient></defs>${scenes.join('')}</svg>`;
  list.innerHTML = steps.map(([h, p], i) => `<li data-i="${i}"><span class="n">${String(i + 1).padStart(2, '0')}</span><h3>${h}</h3><p>${p}</p></li>`).join('');
  const groups = [...scene.querySelectorAll('.st')], items = [...list.children];
  let cur = -1;
  const set = i => {
    if (i === cur) return; cur = i;
    groups.forEach((g, k) => g.classList.toggle('on', k === i));
    items.forEach((li, k) => li.classList.toggle('on', k === i));
    label.innerHTML = `<b>${String(i + 1).padStart(2, '0')}</b><span>${steps[i][0]}</span>`;
    bar.style.setProperty('--p', (i + 1) / steps.length);
  };
  const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && set(+e.target.dataset.i)), { rootMargin: '-50% 0px -40% 0px' });
  items.forEach(li => io.observe(li));
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { if (cur < 0) set(0); o.disconnect(); } }, { threshold: .2 }).observe(box);
})();
