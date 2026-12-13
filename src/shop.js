import './styles.css';
import { initHeader, initChrome, observeReveals } from './ui.js';
import { productCard, emptyState } from './components.js';
import { products, categories, genders, brands, minPrice } from './data.js';

initChrome();
initHeader();
observeReveals();

const params = new URLSearchParams(location.search);
const state = {
  category: params.get('category') || 'All',
  gender: params.get('gender') || 'All',
  brand: params.get('brand') || 'All brands',
  sort: 'featured',
};

const catEl = document.querySelector('[data-categories]');
const genEl = document.querySelector('[data-genders]');
const brandEl = document.querySelector('[data-brand]');
const sortEl = document.querySelector('[data-sort]');
const grid = document.querySelector('[data-grid]');
const count = document.querySelector('[data-result-count]');

const chip = (label, group) => `<button type="button" class="chip-btn" data-group="${group}" data-value="${label}">${label}</button>`;
catEl.innerHTML = categories.map((c) => chip(c, 'category')).join('');
genEl.innerHTML = genders.map((g) => chip(g, 'gender')).join('');
brandEl.innerHTML = brands.map((b) => `<option>${b}</option>`).join('');
brandEl.value = state.brand;

function syncChips() {
  document.querySelectorAll('.chip-btn').forEach((b) => b.classList.toggle('is-on', state[b.dataset.group] === b.dataset.value));
}

function apply() {
  let list = products.filter(
    (p) =>
      (state.category === 'All' || p.category === state.category) &&
      (state.gender === 'All' || p.gender === state.gender) &&
      (state.brand === 'All brands' || p.brand === state.brand),
  );
  const sorters = {
    featured: (a, b) => b.featured - a.featured || b.rating - a.rating,
    'price-asc': (a, b) => minPrice(a) - minPrice(b),
    'price-desc': (a, b) => minPrice(b) - minPrice(a),
    rating: (a, b) => b.rating - a.rating,
    name: (a, b) => a.name.localeCompare(b.name),
  };
  list = [...list].sort(sorters[state.sort]);
  grid.innerHTML = list.length
    ? list.map((p, i) => productCard(p, { index: i })).join('')
    : emptyState('Nothing in this corner of the atelier', 'Try a different house, family or gender — or start with the Winter Edit.');
  count.textContent = `${list.length} fragrance${list.length === 1 ? '' : 's'}`;
  const q = new URLSearchParams();
  if (state.category !== 'All') q.set('category', state.category);
  if (state.gender !== 'All') q.set('gender', state.gender);
  if (state.brand !== 'All brands') q.set('brand', state.brand);
  history.replaceState(null, '', q.toString() ? `?${q}` : location.pathname);
  observeReveals(grid);
}

document.querySelector('[data-filters]').addEventListener('click', (e) => {
  const b = e.target.closest('.chip-btn');
  if (!b) return;
  state[b.dataset.group] = b.dataset.value;
  syncChips();
  apply();
});
brandEl.addEventListener('change', () => {
  state.brand = brandEl.value;
  apply();
});
sortEl.addEventListener('change', () => {
  state.sort = sortEl.value;
  apply();
});

syncChips();
apply();
