import './styles.css';
import { initHeader, initChrome, observeReveals } from './ui.js';
import { productVisual, productCard, stars } from './components.js';
import { getProduct, products, SIZES, SIZE_META, formatBDT, minPrice } from './data.js';

initChrome();
initHeader();

const id = new URLSearchParams(location.search).get('p');
const p = getProduct(id) || products[0];
const $ = (s) => document.querySelector(s);

document.title = `${p.brand} ${p.name} ${p.concentration} Decant · 5 / 10 / 15 / 30 ml | Decantbechi`;
document.querySelector('meta[name="description"]').content = `${p.tagline} ${p.family} fragrance by ${p.brand}, decanted by hand in Dhaka from ৳ ${Math.min(...SIZES.map((x) => p.prices[x])).toLocaleString('en-IN')}. Cash on delivery across Bangladesh.`;

$('[data-crumb-brand]').textContent = p.brand;
$('[data-crumb-name]').textContent = p.name;
$('[data-badge]').textContent = p.badge || p.family;
$('[data-badge]').style.display = p.badge ? '' : 'none';
$('[data-bottle]').innerHTML = productVisual(p, { eager: true });
$('[data-brand]').textContent = p.brand;
$('[data-name]').textContent = p.title;
$('[data-sub]').innerHTML = `<span>${p.gender}</span><span>${p.family}</span><span>Launched ${p.launched}</span><span>${stars(p.rating)}</span>`;
$('[data-tagline]').textContent = p.tagline;
$('[data-desc]').textContent = p.desc;
const HOURS = { 3: '4–6 hours', 4: '6–8 hours', 5: '8+ hours' };
const REACH = { 2: 'Close to the skin', 3: 'Arm’s reach', 4: 'Fills the room', 5: 'Commands the room' };
const meter = (n) => `<i class="meter">${[1, 2, 3, 4, 5].map((i) => `<b class="${i <= n ? 'on' : ''}"></b>`).join('')}</i>`;
$('[data-wears]').innerHTML = `
  <h3 class="wears__title">How it wears</h3>
  <p class="wears__story">${p.story}</p>
  <div class="wears__meters">
    <div><span>Longevity</span>${meter(p.longevity)}<em>${HOURS[p.longevity]}</em></div>
    <div><span>Projection</span>${meter(p.sillage)}<em>${REACH[p.sillage]}</em></div>
  </div>
  <div class="wears__grid">
    <div><h4>When to wear it</h4><p>${p.when}</p></div>
    <div><h4>Who it's for</h4><p>${p.who}</p></div>
  </div>
  <ul class="wears__vibes">${p.vibes.map((v) => `<li>${v}</li>`).join('')}</ul>`;
$('[data-from]').textContent = formatBDT(minPrice(p));
$('[data-full]').textContent = `Full bottle ${p.bottle.ml} ml · ${formatBDT(p.bottle.price)}`;

const pyramid = $('[data-pyramid]');
pyramid.innerHTML = [
  ['Top', p.notes.top],
  ['Middle', p.notes.middle],
  ['Base', p.notes.base],
]
  .map(([label, notes]) => `<div><h4><i></i>${label}</h4><ul>${notes.map((n) => `<li>${n}</li>`).join('')}</ul></div>`)
  .join('');

$('[data-acc-desc]').innerHTML = `<p>${p.desc}</p><p>${p.story}</p><p>Main accords: ${p.accords}. Best worn ${p.seasons.toLowerCase()}. Our decants are drawn from the current batch stocked in our Dhaka atelier; the batch number appears on your label.</p>`;
$('[data-acc-notes]').innerHTML = `<p><strong style="color:var(--ivory);font-weight:500">Top.</strong> ${p.notes.top.join(', ')}<br/><strong style="color:var(--ivory);font-weight:500">Middle.</strong> ${p.notes.middle.join(', ')}<br/><strong style="color:var(--ivory);font-weight:500">Base.</strong> ${p.notes.base.join(', ')}</p><p>Alcohol denat., parfum, aqua — exactly as in the original flacon. Decantbechi never dilutes, rebottles or alters a fragrance.</p>`;

/* sizes */
const sizesEl = $('[data-sizes]');
const WEARS = { 5: '≈ 60 sprays', 10: '≈ 120 sprays', 15: '≈ 180 sprays', 30: '≈ 360 sprays' };
let size = 10;
let qty = 1;
const addBtn = $('[data-add]');
addBtn.dataset.add = p.id;

function renderSizes() {
  sizesEl.innerHTML = SIZES.map(
    (s) => `<label class="size-opt ${s === size ? 'is-on' : ''}">
      <input type="radio" name="size" value="${s}" ${s === size ? 'checked' : ''} />
      <span class="size-opt__ml">${s}<small>ml</small></span>
      <span class="size-opt__price">${formatBDT(p.prices[s])}</span>
      <span class="size-opt__tag">${SIZE_META[s].label}</span>
    </label>`,
  ).join('');
  $('[data-sprays]').textContent = `${WEARS[size]} · ${formatBDT(p.prices[size] / size)} per ml`;
  addBtn.dataset.size = size;
  addBtn.dataset.qty = qty;
  $('[data-add-price]').textContent = formatBDT(p.prices[size] * qty);
  $('[data-compare]').innerHTML = `A ${size} ml decant costs <strong>${Math.round((p.prices[size] / p.bottle.price) * 100)}%</strong> of the ${p.bottle.ml} ml bottle — the same fragrance, decanted by hand.`;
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

/* related */
const related = products.filter((x) => x.id !== p.id && (x.category === p.category || x.brand === p.brand)).slice(0, 4);
const filler = products.filter((x) => x.id !== p.id && !related.includes(x)).slice(0, 4 - related.length);
$('[data-related]').innerHTML = [...related, ...filler].map((x, i) => productCard(x, { index: i })).join('');

observeReveals();
