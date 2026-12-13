import './styles.css';
import { initHeader, initChrome, observeReveals } from './ui.js';
import { bottleSVG, productCard, stars } from './components.js';
import { getProduct, products, SIZES, SIZE_META, formatBDT, minPrice } from './data.js';

initChrome();
initHeader();

const id = new URLSearchParams(location.search).get('p');
const p = getProduct(id) || products[0];
const $ = (s) => document.querySelector(s);

document.title = `${p.brand} ${p.name} — Decantbechi`;
document.querySelector('meta[name="description"]').content = p.desc;

$('[data-crumb-brand]').textContent = p.brand;
$('[data-crumb-name]').textContent = p.name;
const stage = $('[data-stage]');
stage.style.setProperty('--stage', p.accent);
$('[data-badge]').textContent = p.badge || p.category;
$('[data-badge]').style.display = p.badge ? '' : 'none';
$('[data-bottle]').innerHTML = bottleSVG(p);
$('[data-brand]').textContent = p.brand;
$('[data-name]').textContent = p.name;
$('[data-sub]').innerHTML = `<span>${p.concentration}</span><span>${p.gender}</span><span>${p.category}</span><span>${stars(p.rating)}</span>`;
$('[data-desc]').textContent = p.desc;
$('[data-from]').textContent = formatBDT(minPrice(p));
$('[data-full]').textContent = `Full bottle ${p.fullBottle.ml} ml · ${formatBDT(p.fullBottle.price)}`;

const pyramid = $('[data-pyramid]');
pyramid.innerHTML = [
  ['Top', p.notes.top],
  ['Heart', p.notes.heart],
  ['Base', p.notes.base],
]
  .map(([label, notes]) => `<div><h4><i></i>${label}</h4><ul>${notes.map((n) => `<li>${n}</li>`).join('')}</ul></div>`)
  .join('');

$('[data-acc-desc]').innerHTML = `<p>${p.desc}</p><p>Composed by ${p.brand} as an ${p.concentration.toLowerCase()}. Our decants are drawn from the current batch stocked in our Dhaka atelier; the batch number appears on your label.</p>`;
$('[data-acc-notes]').innerHTML = `<p><strong style="color:var(--ivory);font-weight:500">Top.</strong> ${p.notes.top.join(', ')}<br/><strong style="color:var(--ivory);font-weight:500">Heart.</strong> ${p.notes.heart.join(', ')}<br/><strong style="color:var(--ivory);font-weight:500">Base.</strong> ${p.notes.base.join(', ')}</p><p>Alcohol denat., parfum, aqua — exactly as in the original flacon. Decantbechi never dilutes, rebottles or alters a fragrance.</p>`;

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
  $('[data-wears]').textContent = `${WEARS[size]} · ${formatBDT(p.prices[size] / size)} per ml`;
  addBtn.dataset.size = size;
  addBtn.dataset.qty = qty;
  $('[data-add-price]').textContent = formatBDT(p.prices[size] * qty);
  $('[data-compare]').innerHTML = `A ${size} ml decant costs <strong>${Math.round((p.prices[size] / p.fullBottle.price) * 100)}%</strong> of the ${p.fullBottle.ml} ml bottle — the same fragrance, decanted by hand.`;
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
