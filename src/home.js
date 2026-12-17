import './styles.css';
import { initHeader, initChrome, observeReveals } from './ui.js';
import { mountGrid } from './components.js';
import { products, SIZES, SIZE_META, formatBDT, getProduct, minPrice } from './data.js';

initHeader();
initChrome();
observeReveals();
/* live counts so the hero never goes stale when the catalogue changes */
document.querySelectorAll('[data-count-products]').forEach((el) => (el.textContent = products.length));

/* ------------------------------------------------------------------ */
/*  Hero: four ingredient pictures                                      */
/* ------------------------------------------------------------------ */
const heroSlides = [...document.querySelectorAll('.hero__slide')];
const heroDots = document.querySelector('[data-hero-dots]');
heroDots.innerHTML = heroSlides.map((_, i) => `<button type="button" class="hero__dot ${i === 0 ? 'is-on' : ''}" data-hi="${i}" aria-label="Picture ${i + 1}"></button>`).join('');
let hi = 0;
const heroFloats = [...document.querySelectorAll('.hero__float .float')];
function hShow(i) {
  hi = ((i % heroSlides.length) + heroSlides.length) % heroSlides.length;
  heroSlides.forEach((s, k) => s.classList.toggle('is-on', k === hi));
  heroDots.querySelectorAll('.hero__dot').forEach((d, k) => d.classList.toggle('is-on', k === hi));
  heroFloats.forEach((f) => f.classList.toggle('is-on', f.dataset.slides.split(',').map(Number).includes(hi)));
}
hShow(0);
/* mouse parallax: nearer sprites drift more */
const heroInner = document.querySelector('.hero__inner');
/* the parallax eases toward the pointer instead of jumping to it */
const par = { tx: 0, ty: 0, x: 0, y: 0 };
heroInner.addEventListener('pointermove', (e) => {
  const r = heroInner.getBoundingClientRect();
  par.tx = (e.clientX - r.left) / r.width - 0.5;
  par.ty = (e.clientY - r.top) / r.height - 0.5;
});
heroInner.addEventListener('pointerleave', () => { par.tx = 0; par.ty = 0; });
/* the ingredient under the pointer follows the cursor's movement (shift + tilt) and settles back on leave */
const floatState = heroFloats.map((f) => ({ f, tx: 0, ty: 0, tr: 0, x: 0, y: 0, r: 0 }));
heroFloats.forEach((f, i) => {
  const st = floatState[i];
  f.addEventListener('pointermove', (e) => {
    const r = f.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width - 0.5;
    const ny = (e.clientY - r.top) / r.height - 0.5;
    st.tx = nx * 2;
    st.ty = ny * 2;
    st.tr = nx * 14;
    f.classList.add('is-touch');
  });
  f.addEventListener('pointerleave', () => {
    st.tx = 0; st.ty = 0; st.tr = 0;
    f.classList.remove('is-touch');
  });
});
/* the group follows the cursor with a deliberate ~2.5 second lag (time-based, frame-rate independent) */
let lastT = performance.now();
(function parallaxLoop(now = performance.now()) {
  const dt = Math.min(0.1, (now - lastT) / 1000);
  lastT = now;
  const k = 1 - Math.exp(-dt / 2.5);
  par.x += (par.tx - par.x) * k;
  par.y += (par.ty - par.y) * k;
  heroInner.style.setProperty('--mx', par.x.toFixed(4));
  heroInner.style.setProperty('--my', par.y.toFixed(4));
  const kf = 1 - Math.exp(-dt / 0.5);
  for (const st of floatState) {
    st.x += (st.tx - st.x) * kf;
    st.y += (st.ty - st.y) * kf;
    st.r += (st.tr - st.r) * kf;
    st.f.style.setProperty('--fx', st.x.toFixed(3));
    st.f.style.setProperty('--fy', st.y.toFixed(3));
    st.f.style.setProperty('--fr', `${st.r.toFixed(2)}deg`);
  }
  requestAnimationFrame(parallaxLoop);
})();
let hTimer = setInterval(() => hShow(hi + 1), 5000);
const hRestart = () => { clearInterval(hTimer); hTimer = setInterval(() => hShow(hi + 1), 5000); };
heroDots.addEventListener('click', (e) => { const d = e.target.closest('[data-hi]'); if (d) { hShow(+d.dataset.hi); hRestart(); } });

/* ------------------------------------------------------------------ */
/*  Best sellers: four featured scents                                */
/* ------------------------------------------------------------------ */
const FEATURED = ['dior-sauvage', 'armaf-club-de-nuit-intense-man', 'lattafa-khamrah', 'creed-aventus', 'armani-stronger-with-you-intensely', 'hugo-boss-bottled-absolute', 'junaid-perfumes-sanaya', 'rasasi-hawas'];
const best = FEATURED.map((id) => getProduct(id)).filter(Boolean);
mountGrid(document.querySelector('[data-featured]'), best);
observeReveals();
document.querySelectorAll('[data-count-products]').forEach((el) => (el.textContent = products.length));

/* ------------------------------------------------------------------ */
/*  Sizes table with price per ml                                      */
/* ------------------------------------------------------------------ */
const sizeSelect = document.querySelector('[data-size-select]');
const sizeTable = document.querySelector('[data-sizetable]');
sizeSelect.innerHTML = products.map((p) => `<option value="${p.id}">${p.brand} — ${p.name}</option>`).join('');
sizeSelect.value = 'dior-sauvage';
function renderSizes() {
  const p = products.find((x) => x.id === sizeSelect.value);
  sizeTable.innerHTML = SIZES.map(
    (s) => `<li><span class="sizetable__vol">${s}<small>ml</small></span><span class="sizetable__note">${SIZE_META[s].note}</span><span class="sizetable__price">${formatBDT(p.prices[s])}<em>${formatBDT(p.prices[s] / s)} per ml</em></span></li>`,
  ).join('');
}
sizeSelect.addEventListener('change', renderSizes);
renderSizes();

/* ------------------------------------------------------------------ */
/*  Showcase — the most-wanted bottles on a ring                        */
/*  Drag to spin the ring; it also steps forward on its own.            */
/* ------------------------------------------------------------------ */
const SHOWCASE = ['armani-stronger-with-you-intensely', 'carolina-herrera-212-men', 'armaf-club-de-nuit-intense-man', 'azzaro-the-most-wanted', 'afnan-9pm', 'lattafa-khamrah', 'creed-aventus', 'dior-sauvage'];
/* white space below the bottle in each 900px packshot, in % of its height — box-and-bottle shots sit higher, so each is lowered onto the floor by this amount */
const PACKSHOT_BASE = { 'armaf-club-de-nuit-intense-man': 9, 'azzaro-the-most-wanted': 9.2, 'carolina-herrera-very-good-girl': 7.3, 'chanel-no-5': 9.3, 'creed-aventus': 6.4, 'jean-paul-gaultier-le-male-elixir': 6.7, 'lattafa-asad': 7.2, 'lattafa-yara': 6, 'hugo-boss-bottled-absolute': 6.7, 'versace-eros-edp': 20.5, 'ysl-myslf-labsolu': 4.9 };
const showcase = document.querySelector('[data-showcase]');
const stage = document.querySelector('[data-stage]');
const caption = document.querySelector('[data-caption]');
const dots = document.querySelector('[data-dots]');
const scItems = SHOWCASE.map((id) => getProduct(id)).filter(Boolean);
const scN = scItems.length;

stage.innerHTML = scItems
  .map((p, i) => `<a class="showcase__item" href="product.html?p=${p.id}" data-i="${i}" style="--b:${(PACKSHOT_BASE[p.id] || 4.4) + 1}%" aria-label="${p.title} decant, from ${formatBDT(minPrice(p))}"><img src="${import.meta.env.BASE_URL}images/showcase/${p.id}.webp" alt="" loading="${i < 3 ? 'eager' : 'lazy'}" decoding="async" /></a>`)
  .join('');
dots.innerHTML = scItems.map((p, i) => `<button type="button" class="showcase__dot" data-go="${i}" aria-label="Show ${p.brand} ${p.name}"></button>`).join('');
const scEls = [...stage.querySelectorAll('.showcase__item')];
const scDotEls = [...dots.querySelectorAll('.showcase__dot')];

/* rot = ring position in items: the bottle at index round(rot) sits at the front */
let scRot = 0;
let scTarget = 0;
let scShown = -1;
let scTimer = null;
let scDrag = null;
let scVel = 0;
let scLastT = 0;
const scReduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

function scRadius() {
  const w = stage.clientWidth;
  return Math.min(520, Math.max(150, w * (w < 600 ? 0.42 : 0.3)));
}
function scDraw() {
  const R = scRadius();
  const tau = 2 * Math.PI / scN;
  scEls.forEach((el) => {
    let d = (+el.dataset.i - scRot) % scN;
    if (d > scN / 2) d -= scN;
    if (d < -scN / 2) d += scN;
    const th = d * tau;
    const z = Math.cos(th);
    const depth = (z + 1) / 2;                 /* 1 at the front, 0 at the back */
    const x = Math.sin(th) * R;
    const s = 0.4 + 0.6 * z * z;
    const blur = Math.min(12, (1 - z) ** 1.5 * 20);
    const o = z < -0.1 ? 0 : Math.min(1, (z + 0.1) / 0.35);
    const y = -(1 - z) * 26;                   /* the back of the ring sits a little higher, as seen from above */
    el.style.setProperty('--x', `${x.toFixed(1)}px`);
    el.style.setProperty('--y', `${y.toFixed(1)}px`);
    el.style.setProperty('--s', s.toFixed(3));
    el.style.setProperty('--o', o.toFixed(3));
    el.style.setProperty('--blur', `${blur.toFixed(2)}px`);
    el.style.setProperty('--z', String(Math.round(depth * 10) + 1));
    el.dataset.state = Math.abs(d) < 0.5 ? 'front' : o > 0.05 ? 'side' : 'back';
    el.tabIndex = el.dataset.state === 'front' ? 0 : -1;
  });
  const front = ((Math.round(scRot) % scN) + scN) % scN;
  if (front !== scShown) {
    scShown = front;
    scDotEls.forEach((dt, i) => dt.classList.toggle('is-on', i === front));
    const p = scItems[front];
    caption.classList.remove('is-in');
    setTimeout(() => { caption.innerHTML = `<strong>${p.brand} ${p.name}</strong><span>${p.concentration === 'EDP' ? 'Eau de Parfum' : p.concentration === 'EDT' ? 'Eau de Toilette' : p.concentration} · ${p.category}</span><em>from ${formatBDT(minPrice(p))}</em>`; caption.classList.add('is-in'); }, 160);
  }
}
/* a damped spring toward the target keeps every motion smooth, drag included */
function scTick(t) {
  const dt = Math.min(0.05, (t - scLastT) / 1000 || 0.016);
  scLastT = t;
  if (scDrag === null && Math.abs(scTarget - scRot) > 0.0005) {
    scRot = scReduce ? scTarget : scRot + (scTarget - scRot) * (1 - Math.exp(-dt / 0.14));
    if (Math.abs(scTarget - scRot) < 0.0005) scRot = scTarget;
  }
  scDraw();
  requestAnimationFrame(scTick);
}
requestAnimationFrame(scTick);

function scGo(delta) { scTarget = Math.round(scTarget) + delta; scRestart(); }
function scRestart() { clearInterval(scTimer); if (scReduce) return; scTimer = setInterval(() => { scTarget = Math.round(scTarget) + 1; }, 4500); }

document.querySelector('[data-sc-prev]').addEventListener('click', () => scGo(-1));
document.querySelector('[data-sc-next]').addEventListener('click', () => scGo(1));
dots.addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (!b) return; const to = +b.dataset.go; let d = (to - scTarget) % scN; if (d > scN / 2) d -= scN; if (d < -scN / 2) d += scN; scTarget += d; scRestart(); });

/* drag anywhere on the ring: horizontal movement spins it; on release it glides and settles on the nearest bottle */
const scItemWidth = () => (2 * Math.PI * scRadius()) / scN;
stage.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  scDrag = { x: e.clientX, rot: scRot, moved: 0, samples: [{ t: performance.now(), x: e.clientX }] };
  scVel = 0;
  clearInterval(scTimer);
  stage.classList.add('is-dragging');
  stage.setPointerCapture(e.pointerId);
});
stage.addEventListener('pointermove', (e) => {
  if (!scDrag) return;
  const now = performance.now();
  scDrag.moved += Math.abs(e.clientX - scDrag.samples[scDrag.samples.length - 1].x);
  scDrag.samples.push({ t: now, x: e.clientX });
  while (scDrag.samples.length > 2 && now - scDrag.samples[0].t > 120) scDrag.samples.shift();
  scRot = scDrag.rot - (e.clientX - scDrag.x) / scItemWidth();
  scTarget = scRot;
});
const scRelease = () => {
  if (!scDrag) return;
  const moved = scDrag.moved;
  const startRot = scDrag.rot;
  const samples = scDrag.samples;
  scDrag = null;
  stage.classList.remove('is-dragging');
  /* velocity from the last ~120 ms of the drag, in items per second */
  const first = samples[0];
  const last = samples[samples.length - 1];
  const span = (last.t - first.t) / 1000;
  /* too few samples to call it a flick: treat as a plain release */
  scVel = samples.length >= 3 && span >= 0.06 ? ((last.x - first.x) / scItemWidth()) / span : 0;
  if (scReduce) scVel = 0;
  const glide = Math.max(-6, Math.min(6, -scVel * 0.3));
  scTarget = Math.round(scRot + glide);
  /* a deliberate pull of more than a fifth of a step always lands at least one bottle along */
  if (scRot - startRot > 0.2) scTarget = Math.max(scTarget, Math.floor(startRot + 1e-6) + 1);
  else if (scRot - startRot < -0.2) scTarget = Math.min(scTarget, Math.ceil(startRot - 1e-6) - 1);
  scRestart();
  stage.dataset.moved = moved > 6 ? '1' : '';
};
stage.addEventListener('pointerup', scRelease);
stage.addEventListener('pointercancel', scRelease);
/* a side bottle comes to the front; the front one opens its page — unless the ring was just dragged */
stage.addEventListener('click', (e) => {
  const a = e.target.closest('.showcase__item');
  if (!a) return;
  e.preventDefault();
  if (stage.dataset.moved) { delete stage.dataset.moved; return; }
  if (a.dataset.state !== 'front') { let d = (+a.dataset.i - scTarget) % scN; if (d > scN / 2) d -= scN; if (d < -scN / 2) d += scN; scTarget += d; scRestart(); return; }
  location.href = a.getAttribute('href');
});
showcase.addEventListener('pointerenter', () => clearInterval(scTimer));
showcase.addEventListener('pointerleave', () => { if (!scDrag) scRestart(); });
showcase.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') { e.preventDefault(); scGo(-1); } if (e.key === 'ArrowRight') { e.preventDefault(); scGo(1); } });

scDraw();
new IntersectionObserver((entries, obs) => entries.forEach((en) => { if (en.isIntersecting) { showcase.classList.add('in'); scRestart(); obs.disconnect(); } }), { threshold: 0.3 }).observe(showcase);

/* ------------------------------------------------------------------ */
/*  Testimonial carousel                                              */
/* ------------------------------------------------------------------ */
const REVIEWS = [
  { stars: 5, text: '“Ordered the 10 ml Khamrah on a Wednesday, it was in Uttara by Friday. The atomizer feels expensive — not like a sample.”', name: 'Nusrat Jahan', city: 'Dhaka' },
  { stars: 5, text: '“I\u2019ve stopped buying full bottles. Three decants a month and my collection finally fits in one drawer.”', name: 'Rafiul Islam', city: 'Chattogram' },
  { stars: 4, text: '“COD, real batch codes, and the 9PM lasts a full evening on my skin. This is how perfume should be sold here.”', name: 'Tanvir Ahmed', city: 'Sylhet' },
  { stars: 5, text: '“The 5 ml of Sauvage arrived in two days with the batch code on the label. Smells exactly like my friend\u2019s full bottle.”', name: 'Mehedi Hasan', city: 'Chattogram' },
  { stars: 5, text: '“Four decants so far and every single one was filled the same day I ordered. That kind of care is rare in Bangladesh.”', name: 'Sadia Akter', city: 'Dhaka' },
  { stars: 5, text: '“Yara Moi lasted through an entire wedding night. I\u2019ve already ordered the 30 ml.”', name: 'Farhana Rahman', city: 'Khulna' },
  { stars: 5, text: '“Club de Nuit fills the room the moment I walk in. Two sprays is genuinely enough — the decant will last me months.”', name: 'Arif Chowdhury', city: 'Dhaka' },
  { stars: 4, text: '“Hawas in this heat is a lifesaver. Fresh in the morning, still noticeable by evening. COD made it easy to try.”', name: 'Tanisha Sultana', city: 'Narayanganj' },
  { stars: 5, text: '“Imagination was the one I could never justify buying. The 10 ml decant smells identical to a friend\u2019s full bottle. Zero regrets.”', name: 'Rashed Karim', city: 'Gulshan, Dhaka' },
  { stars: 5, text: '“Cool Water arrived in Rajshahi in three days, packed carefully with the batch number printed on the label. Very professional.”', name: 'Sabbir Hossain', city: 'Rajshahi' },
  { stars: 4, text: '“Asad is my everyday winter scent now. Smooth, not too loud, and the atomizer sprays a fine, even mist.”', name: 'Nabila Afrin', city: 'Cumilla' },
  { stars: 5, text: '“Shuhrah for my brother\u2019s wedding — the oud and leather lasted until the reception ended. Everyone asked what it was.”', name: 'Imran Malik', city: 'Sylhet' },
  { stars: 5, text: '“Tried Voyage as a 5 ml before committing. Loved it, came back for the 15 ml a week later. This is how I\u2019ll buy perfume from now on.”', name: 'Priyanka Das', city: 'Chattogram' },
  { stars: 4, text: '“CK Be is my office scent — clean and unisex. The decant arrived half the price of a bottle elsewhere.”', name: 'Shakib Reza', city: 'Barishal' },
  { stars: 5, text: '“Club de Nuit Woman smells like a much more expensive rose. My mother took my 10 ml, so I\u2019m ordering two this time.”', name: 'Mim Akter', city: 'Uttara, Dhaka' },
];
const ttrack = document.querySelector('[data-ttrack]');
const tdots = document.querySelector('[data-tdots]');
const initials = (n) => n.split(' ').map((w) => w[0]).slice(0, 2).join('');
ttrack.innerHTML = REVIEWS.map(
  (r) => `<figure class="tslide">
    <span class="tslide__quote" aria-hidden="true">“</span>
    <div class="tslide__top"><div class="stars">${[1, 2, 3, 4, 5].map((i) => `<span class="star ${i <= r.stars ? 'is-on' : ''}">★</span>`).join('')}<em>${r.stars}.0</em></div><span class="tslide__verified">✓ Verified buyer</span></div>
    <blockquote>${r.text}</blockquote>
    <figcaption><span class="tslide__avatar">${initials(r.name)}</span><span class="tslide__who"><strong>${r.name}</strong><span>${r.city}</span></span></figcaption>
  </figure>`,
).join('');
/* three cards are visible at once (one on phones); the track moves a single card per step */
const visibleCount = () => (window.innerWidth <= 720 ? 1 : window.innerWidth <= 1024 ? 2 : 4);
const positions = () => Math.max(1, REVIEWS.length - visibleCount() + 1);
function renderDots() {
  tdots.innerHTML = Array.from({ length: positions() }, (_, i) => `<button type="button" class="tdot ${i === 0 ? 'is-on' : ''}" data-ti="${i}" aria-label="Go to review ${i + 1}"></button>`).join('');
}
let ti = 0;
function tShow(i) {
  const n = positions();
  ti = ((i % n) + n) % n;
  const card = ttrack.querySelector('.tslide');
  const gap = parseFloat(getComputedStyle(ttrack).gap) || 0;
  ttrack.style.transform = `translateX(-${ti * (card.offsetWidth + gap)}px)`;
  tdots.querySelectorAll('.tdot').forEach((d, k) => d.classList.toggle('is-on', k === ti));
}
renderDots();
let tTimer = setInterval(() => tShow(ti + 1), 2000);
const tRestart = () => {
  clearInterval(tTimer);
  tTimer = setInterval(() => tShow(ti + 1), 2000);
};
document.querySelector('[data-tprev]').addEventListener('click', () => { tShow(ti - 1); tRestart(); });
document.querySelector('[data-tnext]').addEventListener('click', () => { tShow(ti + 1); tRestart(); });
tdots.addEventListener('click', (e) => {
  const d = e.target.closest('[data-ti]');
  if (d) { tShow(+d.dataset.ti); tRestart(); }
});
window.addEventListener('resize', () => { renderDots(); tShow(Math.min(ti, positions() - 1)); });
const tcar = document.querySelector('[data-tcarousel]');
tcar.addEventListener('pointerenter', () => clearInterval(tTimer));
tcar.addEventListener('pointerleave', tRestart);
/* mouse-follow spotlight and a gentle tilt of the quote toward the cursor */
tcar.addEventListener('pointermove', (e) => {
  const r = tcar.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width - 0.5;
  const y = (e.clientY - r.top) / r.height - 0.5;
  tcar.style.setProperty('--px', `${((x + 0.5) * 100).toFixed(1)}%`);
  tcar.style.setProperty('--py', `${((y + 0.5) * 100).toFixed(1)}%`);
  tcar.style.setProperty('--tx', x.toFixed(3));
  tcar.style.setProperty('--ty', y.toFixed(3));
  tcar.classList.add('is-hover');
});
tcar.addEventListener('pointerleave', () => {
  tcar.classList.remove('is-hover');
  tcar.style.setProperty('--tx', 0);
  tcar.style.setProperty('--ty', 0);
});
tShow(0);

