import './styles.css';
import { initHeader, initChrome, observeReveals } from './ui.js';
import { productCard, emptyState } from './components.js';
import { products, categories, genders, brands, minPrice, spellNumber } from './data.js';

initHeader();
initChrome();
observeReveals();

document.querySelectorAll('[data-count-words]').forEach((el) => (el.textContent = spellNumber(products.length)));

const params = new URLSearchParams(location.search);
const state = {
  category: params.get('category') || 'All',
  gender: params.get('gender') || 'All',
  brand: params.get('brand') || 'All brands',
  price: 'all',
  sort: 'featured',
};

const PRICES = [
  ['all', 'Any price'],
  ['under400', 'Under ৳ 400'],
  ['400to600', '৳ 400 – ৳ 600'],
  ['over600', 'Over ৳ 600'],
];
const priceMatch = (p) =>
  state.price === 'all' ||
  (state.price === 'under400' && p.prices[5] < 400) ||
  (state.price === '400to600' && p.prices[5] >= 400 && p.prices[5] <= 600) ||
  (state.price === 'over600' && p.prices[5] > 600);

const groups = { category: ['All', ...categories.filter((c) => c !== 'All')], gender: genders, brand: brands, price: PRICES.map(([v]) => v) };
const labels = { price: Object.fromEntries(PRICES) };
const mounts = { category: document.querySelector('[data-f-categories]'), gender: document.querySelector('[data-f-genders]'), brand: document.querySelector('[data-f-brands]'), price: document.querySelector('[data-f-price]') };

for (const key of Object.keys(groups)) {
  mounts[key].innerHTML = groups[key]
    .map((v) => `<label class="${state[key] === v ? 'is-on' : ''}"><input type="radio" name="f-${key}" value="${escapeAttr(v)}" ${state[key] === v ? 'checked' : ''} /><span>${labels[key]?.[v] ?? v}</span></label>`)
    .join('');
}
function escapeAttr(v) {
  return v.replace(/"/g, '&quot;');
}

const grid = document.querySelector('[data-grid]');
const count = document.querySelector('[data-result-count]');
const filtersEl = document.querySelector('[data-filters]');

function syncLabels() {
  for (const key of Object.keys(groups)) {
    mounts[key].querySelectorAll('label').forEach((l) => l.classList.toggle('is-on', l.querySelector('input').value === state[key]));
  }
}

function apply() {
  let list = products.filter(
    (p) =>
      (state.category === 'All' || p.category === state.category) &&
      (state.gender === 'All' || p.gender === state.gender) &&
      (state.brand === 'All brands' || p.brand === state.brand) &&
      priceMatch(p),
  );
  const sorters = {
    featured: (a, b) => b.featured - a.featured || b.rating - a.rating,
    popular: (a, b) => b.reviews - a.reviews,
    'price-asc': (a, b) => minPrice(a) - minPrice(b),
    'price-desc': (a, b) => minPrice(b) - minPrice(a),
    name: (a, b) => a.name.localeCompare(b.name),
  };
  list = [...list].sort(sorters[state.sort]);
  grid.innerHTML = list.length
    ? list.map((p, i) => productCard(p, { index: i })).join('')
    : emptyState('Nothing matches those filters', 'Try a different family, brand or price — or start with the best sellers.');
  count.textContent = `${list.length} fragrance${list.length === 1 ? '' : 's'}`;
  const q = new URLSearchParams();
  if (state.category !== 'All') q.set('category', state.category);
  if (state.gender !== 'All') q.set('gender', state.gender);
  if (state.brand !== 'All brands') q.set('brand', state.brand);
  history.replaceState(null, '', q.toString() ? `?${q}` : location.pathname);
  observeReveals(grid);
}

filtersEl.addEventListener('change', (e) => {
  const input = e.target.closest('input[type="radio"]');
  if (!input) return;
  const key = input.name.replace('f-', '');
  state[key] = input.value;
  syncLabels();
  apply();
});
document.querySelector('[data-filter-reset]').addEventListener('click', () => {
  Object.assign(state, { category: 'All', gender: 'All', brand: 'All brands', price: 'all' });
  filtersEl.querySelectorAll('input[type="radio"]').forEach((i) => (i.checked = i.value === 'All' || i.value === 'All brands' || i.value === 'all'));
  syncLabels();
  apply();
});
document.querySelector('[data-sort]').addEventListener('change', (e) => {
  state.sort = e.target.value;
  apply();
});
document.querySelector('[data-filter-open]').addEventListener('click', () => filtersEl.classList.add('is-open'));
document.querySelector('[data-filter-close]').addEventListener('click', () => filtersEl.classList.remove('is-open'));
window.addEventListener('keydown', (e) => e.key === 'Escape' && filtersEl.classList.remove('is-open'));

apply();
