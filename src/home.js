import './styles.css';
import { initHeader, initChrome, observeReveals } from './ui.js';
import { mountGrid } from './components.js';
import { products, SIZES, SIZE_META, formatBDT, getProduct, minPrice } from './data.js';

initChrome();
initHeader();
observeReveals();
/* live counts so the hero never goes stale when the catalogue changes */
document.querySelectorAll('[data-count-products]').forEach((el) => (el.textContent = products.length));

/* ------------------------------------------------------------------ */
/*  Hero: real product photographs, switchable                         */
/* ------------------------------------------------------------------ */
const SHOWCASE = ['afnan-9pm', 'louis-vuitton-imagination', 'lattafa-khamrah', 'carolina-herrera-212-men', 'armaf-club-de-nuit-intense-man'];
const heroImgs = [document.querySelector('[data-hero-img]'), document.querySelector('[data-hero-img2]')];
let flip = 0;

const dots = document.querySelector('[data-hero-dots]');
dots.innerHTML = SHOWCASE.map((id, i) => `<button type="button" class="hero__dot ${i === 0 ? 'is-on' : ''}" data-hero-i="${i}" aria-label="Show ${getProduct(id).name}"></button>`).join('');
dots.addEventListener('click', (e) => {
  const b = e.target.closest('[data-hero-i]');
  if (b) {
    show(+b.dataset.heroI);
    restart();
  }
});
document.querySelector('[data-hero-prev]').addEventListener('click', () => { show((current - 1 + SHOWCASE.length) % SHOWCASE.length); restart(); });
document.querySelector('[data-hero-next]').addEventListener('click', () => { show((current + 1) % SHOWCASE.length); restart(); });

/* the image slides automatically every few seconds; hovering or dragging pauses it */
let current = 0;
let slideTimer = setInterval(() => show((current + 1) % SHOWCASE.length), 4500);
function restart() {
  clearInterval(slideTimer);
  slideTimer = setInterval(() => show((current + 1) % SHOWCASE.length), 4500);
}
const media = document.querySelector('[data-hero-media]');
media.addEventListener('pointerenter', () => clearInterval(slideTimer));
media.addEventListener('pointerleave', restart);

/* mouse-move parallax: the photo drifts and tilts slightly toward the cursor */
const photo = document.querySelector('[data-hero-photo]');
media.addEventListener('pointermove', (e) => {
  const r = media.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width - 0.5;
  const y = (e.clientY - r.top) / r.height - 0.5;
  photo.style.setProperty('--mx', x.toFixed(3));
  photo.style.setProperty('--my', y.toFixed(3));
});
media.addEventListener('pointerleave', () => {
  photo.style.setProperty('--mx', 0);
  photo.style.setProperty('--my', 0);
});

function show(i) {
  current = i;
  const pr = getProduct(SHOWCASE[i]);
  dots.querySelectorAll('.hero__dot').forEach((d, k) => d.classList.toggle('is-on', k === i));
  const showEl = heroImgs[(flip = (flip + 1) % 2)];
  const hideEl = heroImgs[(flip + 1) % 2];
  showEl.src = `${import.meta.env.BASE_URL}images/hero/${pr.id}.webp`;
  showEl.alt = pr.title;
  showEl.classList.add('is-on');
  hideEl.classList.remove('is-on');
}
show(0);

/* ------------------------------------------------------------------ */
/*  Shop by brand: brand logos                                        */
/* ------------------------------------------------------------------ */
const brandSlugs = { Afnan: 'afnan', Lattafa: 'lattafa', Armaf: 'armaf', Rasasi: 'rasasi', Davidoff: 'davidoff', 'Calvin Klein': 'calvin-klein', Nautica: 'nautica', 'Louis Vuitton': 'louis-vuitton', 'Carolina Herrera': 'carolina-herrera', Dior: 'dior' };
const BASE = import.meta.env.BASE_URL;
const byBrand = new Map();
products.forEach((p) => byBrand.set(p.brand, (byBrand.get(p.brand) || 0) + 1));
const brandTile = ([brand, n]) => {
  const slug = brandSlugs[brand] || brand.toLowerCase().replace(/[^a-z]+/g, '-');
  return `<a class="brandtile" href="shop.html?brand=${encodeURIComponent(brand)}" aria-label="Shop ${brand} — ${n} fragrance${n === 1 ? '' : 's'}"><span class="brandtile__logo" style="--logo:url('${BASE}images/brands/${slug}.png')" aria-hidden="true"></span></a>`;
};
/* two copies of the list make the marquee loop seamlessly */
const tiles = [...byBrand].map(brandTile).join('');
document.querySelector('[data-brandgrid]').innerHTML = tiles + tiles;

/* ------------------------------------------------------------------ */
/*  Best sellers                                                      */
/* ------------------------------------------------------------------ */
const best = [...products].sort((a, b) => b.reviews - a.reviews).slice(0, 8);
mountGrid(document.querySelector('[data-best-sellers]'), best);
observeReveals();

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
ttrack.innerHTML = REVIEWS.map(
  (r) => `<figure class="tslide"><div class="stars">${[1, 2, 3, 4, 5].map((i) => `<span class="star ${i <= r.stars ? 'is-on' : ''}">★</span>`).join('')}</div><blockquote>${r.text}</blockquote><figcaption><strong>${r.name}</strong><span>${r.city}</span></figcaption></figure>`,
).join('');
/* three cards are visible at once (one on phones); the track moves a single card per step */
const visibleCount = () => (window.innerWidth <= 720 ? 1 : window.innerWidth <= 1024 ? 2 : 3);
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
let tTimer = setInterval(() => tShow(ti + 1), 1500);
const tRestart = () => {
  clearInterval(tTimer);
  tTimer = setInterval(() => tShow(ti + 1), 1500);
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

/* ------------------------------------------------------------------ */
/*  Size guide                                                        */
/* ------------------------------------------------------------------ */
const sizeSelect = document.querySelector('[data-size-select]');
const sizeGrid = document.querySelector('[data-size-grid]');
sizeSelect.innerHTML = products.map((p) => `<option value="${p.id}">${p.brand} — ${p.name}</option>`).join('');
sizeSelect.value = 'afnan-9pm';
const BARS = [46, 70, 90, 130];
function renderSizes() {
  const p = products.find((x) => x.id === sizeSelect.value);
  sizeGrid.innerHTML = SIZES.map(
    (s, i) => `<article class="size" style="--h:${BARS[i]}px;--d:${i * 0.08}s" data-reveal>
      <div class="size__visual"><span class="size__bottle" style="height:calc(64px + var(--h))"><i class="size__liquid"></i><i class="size__cap"></i></span></div>
      <h3 class="size__vol">${s}<span>ml</span></h3>
      <p class="size__label">${SIZE_META[s].label}</p>
      <p class="size__note">${SIZE_META[s].note}</p>
      <p class="size__price">${formatBDT(p.prices[s])}<em>${formatBDT(p.prices[s] / s)} / ml</em></p>
      <button class="btn btn--ghost btn--sm" type="button" data-add="${p.id}" data-size="${s}">Add ${s} ml to bag</button>
    </article>`,
  ).join('');
  observeReveals(sizeGrid);
}
sizeSelect.addEventListener('change', renderSizes);
renderSizes();
