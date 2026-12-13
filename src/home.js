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
/*  Hero: short interactive 3D showcase with three presets             */
/* ------------------------------------------------------------------ */
const PRESETS = [
  { id: 'afnan-9pm', p: 0.13 },
  { id: 'louis-vuitton-imagination', p: 0.45, variant: ['b', 'imagination'] },
  { id: 'lattafa-khamrah', p: 0.45, variant: ['b', 'khamrah'] },
  { id: 'carolina-herrera-212-men', p: 0.62, variant: ['c', '212'] },
  { id: 'armaf-club-de-nuit-intense-man', p: 0.62, variant: ['c', 'cdnim'] },
];
const stage = document.querySelector('[data-hero-stage]');
const canvas = document.getElementById('stage');
const poster = document.querySelector('[data-hero-poster]');
const caption = document.querySelector('[data-hero-caption]');
const switchEl = document.querySelector('[data-hero-switch]');
const webgl = (() => {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch {
    return false;
  }
})();
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let cine = null;
let active = 0;
switchEl.innerHTML = PRESETS.map(({ id }, i) => {
  const pr = getProduct(id);
  return `<button type="button" class="hero__chip ${i === 0 ? 'is-on' : ''}" data-hero-i="${i}"><img src="${pr.image}" alt="" width="30" height="30" loading="lazy" decoding="async"><span>${pr.name}<br><small>from ${formatBDT(minPrice(pr))}</small></span></button>`;
}).join('');

function show(i) {
  active = i;
  const pr = getProduct(PRESETS[i].id);
  switchEl.querySelectorAll('.hero__chip').forEach((b, k) => b.classList.toggle('is-on', k === i));
  caption.innerHTML = `<b>${pr.brand} ${pr.name}</b><span>${pr.family} · ${pr.concentration}</span><a href="product.html?p=${pr.id}">Shop from ${formatBDT(minPrice(pr))} →</a>`;
  poster.src = pr.image;
  poster.alt = pr.title;
  if (cine && PRESETS[i].variant) cine.setVariant(PRESETS[i].variant[0], PRESETS[i].variant[1]);
  cine?.setPreset(PRESETS[i].p);
}
show(0);
switchEl.addEventListener('click', (e) => {
  const b = e.target.closest('[data-hero-i]');
  if (b) show(+b.dataset.heroI);
});

/* drag to rotate the bottle */
let dragging = false;
let lastX = 0;
stage.addEventListener('pointerdown', (e) => {
  if (e.target !== canvas) return; /* let the chips and links receive their clicks */
  dragging = true;
  lastX = e.clientX;
  stage.setPointerCapture(e.pointerId);
});
stage.addEventListener('pointermove', (e) => {
  if (!dragging || !cine) return;
  cine.rotateBy((e.clientX - lastX) * 0.012);
  lastX = e.clientX;
});
['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) => stage.addEventListener(ev, () => (dragging = false)));

if (webgl && !reduced) {
  const labelFonts = Promise.all([
    document.fonts.load('300 140px "Cormorant Garamond"'),
    document.fonts.load('italic 500 96px "Cormorant Garamond"'),
    document.fonts.load('500 22px Poppins'),
  ]).catch(() => {});
  labelFonts
    .then(() => import('./home3d.js'))
    .then(({ createCinematic }) => {
      cine = createCinematic(canvas, { centered: true });
      cine.setPreset(PRESETS[active].p);
      return cine.ready;
    })
    .then(() => document.body.classList.add('is-3d'))
    .catch((err) => {
      console.error('3D showcase unavailable, showing the photograph instead.', err);
      document.body.classList.add('no-webgl');
    });
} else {
  document.body.classList.add('no-webgl');
}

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
