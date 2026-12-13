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
const stage = document.querySelector('[data-hero-stage]');
const heroImgs = [document.querySelector('[data-hero-img]'), document.querySelector('[data-hero-img2]')];
const caption = document.querySelector('[data-hero-caption]');
const switchEl = document.querySelector('[data-hero-switch]');
let flip = 0;
switchEl.innerHTML = SHOWCASE.map((id, i) => {
  const pr = getProduct(id);
  return `<button type="button" class="hero__chip ${i === 0 ? 'is-on' : ''}" data-hero-i="${i}"><img src="${pr.image}" alt="" width="30" height="30" loading="lazy" decoding="async"><span>${pr.name}<br><small>from ${formatBDT(minPrice(pr))}</small></span></button>`;
}).join('');

function show(i) {
  const pr = getProduct(SHOWCASE[i]);
  switchEl.querySelectorAll('.hero__chip').forEach((b, k) => b.classList.toggle('is-on', k === i));
  const showEl = heroImgs[(flip = (flip + 1) % 2)];
  const heroSrc = `${import.meta.env.BASE_URL}images/hero/${pr.id}.webp`;
  const hideEl = heroImgs[(flip + 1) % 2];
  showEl.src = heroSrc;
  showEl.alt = pr.title;
  showEl.classList.add('is-on');
  hideEl.classList.remove('is-on');
  caption.innerHTML = `<b>${pr.brand} ${pr.name}</b><span>${pr.family} · ${pr.concentration}</span><a href="product.html?p=${pr.id}">Shop from ${formatBDT(minPrice(pr))} →</a>`;
}
show(0);
switchEl.addEventListener('click', (e) => {
  const b = e.target.closest('[data-hero-i]');
  if (b) show(+b.dataset.heroI);
});

/* gentle parallax tilt that follows the pointer */
stage.addEventListener('pointermove', (e) => {
  const r = stage.getBoundingClientRect();
  stage.style.setProperty('--mx', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
  stage.style.setProperty('--my', ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
});
stage.addEventListener('pointerleave', () => {
  stage.style.setProperty('--mx', 0);
  stage.style.setProperty('--my', 0);
});

/* ------------------------------------------------------------------ */
/*  Shop by brand: brand logos                                        */
/* ------------------------------------------------------------------ */
const brandSlugs = { Afnan: 'afnan', Lattafa: 'lattafa', Armaf: 'armaf', Rasasi: 'rasasi', Davidoff: 'davidoff', 'Calvin Klein': 'calvin-klein', Nautica: 'nautica', 'Louis Vuitton': 'louis-vuitton', 'Carolina Herrera': 'carolina-herrera', Dior: 'dior' };
const BASE = import.meta.env.BASE_URL;
const byBrand = new Map();
products.forEach((p) => byBrand.set(p.brand, (byBrand.get(p.brand) || 0) + 1));
const brandGrid = document.querySelector('[data-brandgrid]');
brandGrid.innerHTML = [...byBrand]
  .map(([brand, n], i) => {
    const slug = brandSlugs[brand] || brand.toLowerCase().replace(/[^a-z]+/g, '-');
    return `<a class="brandtile" href="shop.html?brand=${encodeURIComponent(brand)}" data-reveal style="--d:${(i % 5) * 0.05}s"><span class="brandtile__logo" style="--logo:url('${BASE}images/brands/${slug}.png')" aria-hidden="true"></span><span class="brandtile__name">${brand}</span><span class="brandtile__count">${n} fragrance${n === 1 ? '' : 's'}</span></a>`;
  })
  .join('');

/* carousel: arrows, drag and a gentle auto-advance that pauses on hover */
const carousel = document.querySelector('.brandcarousel');
const step = () => Math.max(240, Math.floor(carousel.clientWidth * 0.8));
document.querySelector('[data-carousel-prev]').addEventListener('click', () => brandGrid.scrollBy({ left: -step(), behavior: 'smooth' }));
document.querySelector('[data-carousel-next]').addEventListener('click', () => brandGrid.scrollBy({ left: step(), behavior: 'smooth' }));
let dragX = null;
brandGrid.addEventListener('pointerdown', (e) => {
  dragX = { x: e.clientX, left: brandGrid.scrollLeft };
  brandGrid.setPointerCapture(e.pointerId);
});
brandGrid.addEventListener('pointermove', (e) => {
  if (!dragX) return;
  brandGrid.scrollLeft = dragX.left - (e.clientX - dragX.x);
});
['pointerup', 'pointercancel'].forEach((ev) => brandGrid.addEventListener(ev, () => (dragX = null)));
let brandTimer = setInterval(() => {
  if (document.body.classList.contains('is-locked') || carousel.matches(':hover') || dragX) return;
  const max = brandGrid.scrollWidth - brandGrid.clientWidth;
  if (brandGrid.scrollLeft >= max - 4) brandGrid.scrollTo({ left: 0, behavior: 'smooth' });
  else brandGrid.scrollBy({ left: 180, behavior: 'smooth' });
}, 3200);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) clearInterval(brandTimer);
  else brandTimer = setInterval(() => brandGrid.scrollBy({ left: 180, behavior: 'smooth' }), 3200);
});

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
