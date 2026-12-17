import './styles.css';
import { initHeader, initChrome, observeReveals } from './ui.js';
import { productVisual, productCard, stars } from './components.js';
import { getProduct, products, SIZES, SIZE_META, formatBDT, minPrice } from './data.js';

initHeader();
initChrome();

const id = new URLSearchParams(location.search).get('p');
const p = getProduct(id) || products[0];
const $ = (s) => document.querySelector(s);

document.title = `${p.brand} ${p.name} ${p.concentration} Decant · 5 / 10 / 15 / 30 ml | Decantbechi`;
document.querySelector('meta[name="description"]').content = `${p.tagline} Decanted by hand in Dhaka into 5, 10, 15 or 30 ml glass atomizers from ${formatBDT(p.prices[5])}. Cash on delivery across Bangladesh.`;

$('[data-crumb-brand]').textContent = p.brand;
$('[data-crumb-name]').textContent = p.name;
$('[data-badge]').textContent = p.badge || p.family;
$('[data-badge]').style.display = p.badge ? '' : 'none';
$('[data-bottle]').innerHTML = productVisual(p, { priority: true });
$('[data-brand]').textContent = p.brand;
$('[data-name]').textContent = `${p.name} ${p.concentration}`;
$('[data-sub]').innerHTML = `<span>${p.gender}</span><span>${p.family}</span><span>Launched ${p.launched}</span><span>${stars(p.rating)}</span>`;
$('[data-tagline]').textContent = p.tagline;
$('[data-desc]').textContent = p.desc;
$('[data-story]').textContent = p.story;
$('[data-pyramid]').innerHTML = [
  ['Top', p.notes.top],
  ['Middle', p.notes.middle],
  ['Base', p.notes.base],
]
  .map(([label, notes]) => `<div><h4><i></i>${label}</h4><ul>${notes.map((n) => `<li>${n}</li>`).join('')}</ul></div>`)
  .join('');
const HOURS = { 3: 'About 4–6 hours', 4: 'About 6–8 hours', 5: '8 hours or more' };
const REACH = { 2: 'Close to the skin', 3: 'Arm’s reach', 4: 'Fills the room', 5: 'Commands the room' };
const meter = (n) => `<i class="meter">${[1, 2, 3, 4, 5].map((i) => `<b class="${i <= n ? 'on' : ''}"></b>`).join('')}</i>`;
$('[data-meters]').innerHTML = `<div><span>Longevity</span>${meter(p.longevity)}<em>${HOURS[p.longevity]}</em></div><div><span>Projection</span>${meter(p.sillage)}<em>${REACH[p.sillage]}</em></div>`;
$('[data-wears-grid]').innerHTML = `<div><h4>When to wear it</h4><p>${p.when}</p></div><div><h4>Who it's for</h4><p>${p.who}</p></div>`;

/* sizes: default 5 ml, every switch updates vial, total, unit price and button */
const sizesEl = $('[data-sizes]');
let size = 5;
let qty = 1;
const addBtns = document.querySelectorAll('[data-add]');
function renderSizes() {
  sizesEl.innerHTML = SIZES.map(
    (s) => `<label class="size-opt ${s === size ? 'is-on' : ''}">
      <input type="radio" name="size" value="${s}" ${s === size ? 'checked' : ''} />
      <span class="size-opt__ml">${s}<small>ml</small></span>
      <span class="size-opt__price">${formatBDT(p.prices[s])}</span>
      <span class="size-opt__tag">${SIZE_META[s].label}</span>
    </label>`,
  ).join('');
  $('[data-sel-title]').textContent = `${size} ml glass atomizer`;
  $('[data-sel-meta]').textContent = `${p.brand} ${p.name} ${p.concentration} · labelled with batch number`;
  $('[data-sel-unit]').textContent = `${formatBDT(p.prices[size] / size)} per ml`;
  $('[data-add-label]').textContent = `${size} ml`;
  $('[data-add-price]').textContent = formatBDT(p.prices[size] * qty);
  $('[data-add-price2]').textContent = formatBDT(p.prices[size] * qty);
  $('[data-sticky-title]').textContent = `${p.brand} ${p.name} · ${size} ml`;
  $('[data-sticky-meta]').textContent = `${p.concentration} · ${formatBDT(p.prices[size] * qty)}`;
  addBtns.forEach((b) => {
    b.dataset.add = p.id;
    b.dataset.size = size;
    b.dataset.qty = qty;
  });
}
sizesEl.addEventListener('change', (e) => {
  size = +e.target.value;
  renderSizes();
});
document.querySelectorAll('[data-qty]').forEach((b) =>
  b.addEventListener('click', () => {
    qty = Math.min(9, Math.max(1, qty + +b.dataset.qty));
    $('[data-qty-value]').textContent = qty;
    renderSizes();
  }),
);
renderSizes();

/* mobile: sticky add bar once the main button leaves view */
const sticky = $('[data-sticky]');
const mainAdd = document.querySelector('.pd__buy [data-add]');
if ('IntersectionObserver' in window && matchMedia('(max-width: 720px)').matches) {
  new IntersectionObserver(([en]) => sticky.classList.toggle('is-on', !en.isIntersecting), { threshold: 0 }).observe(mainAdd);
}

/* related */
const related = products.filter((x) => x.id !== p.id && (x.category === p.category || x.brand === p.brand)).slice(0, 4);
const filler = products.filter((x) => x.id !== p.id && !related.includes(x)).slice(0, 4 - related.length);
$('[data-related]').innerHTML = [...related, ...filler].map((x, i) => productCard(x, { index: i })).join('');

observeReveals();
