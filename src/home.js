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
