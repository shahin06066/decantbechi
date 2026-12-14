import { cart } from './cart.js';
import { getProduct, formatBDT, FREE_SHIPPING_THRESHOLD, SHIPPING, products, categories, brands, minPrice } from './data.js';
import { productVisual } from './components.js';

/* ------------------------------------------------------------------ */
/*  Header, navigation and search                                      */
/* ------------------------------------------------------------------ */
const ICON = {
  search: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
  bag: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M5 8h14l-1 13H6L5 8z"/><path d="M8.5 8V6.5a3.5 3.5 0 0 1 7 0V8"/></svg>',
  user: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 5-6 8-6s6.5 2 8 6"/></svg>',
};

export function mountHeader() {
  const mount = document.getElementById('site-header');
  if (!mount) return;
  const page = location.pathname.split('/').pop() || 'index.html';
  const isActive = (names) => (names.includes(page) ? ' class="is-active"' : '');
  const cats = categories.filter((c) => c !== 'All');
  const brandList = brands.filter((b) => b !== 'All brands');
  const link = (base, key, value) => `${base}?${key}=${encodeURIComponent(value)}`;
  mount.innerHTML = `
    <div class="topbar">
      <p>Welcome to Decantbechi — authentic designer and Middle-Eastern fragrances, decanted by hand in Dhaka. <em>Luxury, one drop at a time.</em></p>
      <div class="topbar__social">
        <a href="https://facebook.com" target="_blank" rel="noopener" aria-label="Facebook"><svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor"><path d="M13.5 22v-8h2.7l.4-3.2h-3.1V8.7c0-.9.3-1.6 1.7-1.6h1.5V4.2c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.5-4 4.1v2.6H7.5V14h2.8v8h3.2z"/></svg></a>
        <a href="https://instagram.com" target="_blank" rel="noopener" aria-label="Instagram"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg></a>
        <a href="https://youtube.com" target="_blank" rel="noopener" aria-label="YouTube"><svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M22 8.2a3 3 0 0 0-2.1-2.1C18 5.6 12 5.6 12 5.6s-6 0-7.9.5A3 3 0 0 0 2 8.2 31 31 0 0 0 1.5 12 31 31 0 0 0 2 15.8a3 3 0 0 0 2.1 2.1c1.9.5 7.9.5 7.9.5s6 0 7.9-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 22.5 12 31 31 0 0 0 22 8.2zM10 15V9l5.2 3L10 15z"/></svg></a>
      </div>
    </div>
    <header class="site-header">
      <a class="brand" href="index.html" aria-label="Decantbechi home"><img class="brand__mark" src="${import.meta.env.BASE_URL}images/brand/logo-mark.png" alt="" width="300" height="170" decoding="async" /><span>Decantbechi</span></a>
      <form class="header-search" role="search" data-header-search>
        <input type="search" placeholder="Search for fragrances, brands or notes…" aria-label="Search products" data-header-search-input />
        <button type="submit" aria-label="Search">${ICON.search}</button>
      </form>
      <div class="header-tools">
        <a class="wa-btn wa-btn--icon" href="https://wa.me/8801700000000" target="_blank" rel="noopener" aria-label="Chat on WhatsApp"><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.49s1.07 2.89 1.22 3.09c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.19 1.87.12.57-.09 1.76-.72 2.01-1.42.25-.7.25-1.29.17-1.42-.07-.12-.27-.2-.57-.35zM12.05 21.79h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 1 1 8.38 4.63zM12.05 2.02A11.75 11.75 0 0 0 1.66 19.9L.4 24.3l4.52-1.34a11.74 11.74 0 0 0 5.63 1.43h.01a11.75 11.75 0 0 0 11.75-11.74c0-3.14-1.22-6.09-3.44-8.31a11.66 11.66 0 0 0-8.32-3.32z"/></svg></a>
        <button class="icon-btn" type="button" data-search-open aria-label="Search">${ICON.search}</button>
        <button class="bag-btn" type="button" data-cart-open aria-label="Open bag">${ICON.bag}<span class="bag-count" data-cart-count>0</span></button>
        <button class="menu-btn" type="button" aria-label="Open menu"><span></span><span></span></button>
      </div>
    </header>
    <nav class="catnav" aria-label="Categories">
      <div class="nav__item has-menu"><a href="shop.html">Shop</a>
        <div class="dropdown">
          <a href="shop.html">All fragrances</a>
          ${cats.map((c) => `<a href="${link('shop.html', 'category', c)}">${c}</a>`).join('')}
        </div>
      </div>
      <a href="${link('shop.html', 'gender', 'Men')}">Men</a>
      <a href="${link('shop.html', 'gender', 'Women')}">Women</a>
      <a href="${link('shop.html', 'gender', 'Unisex')}">Unisex</a>
      <div class="nav__item has-menu"><a href="${link('shop.html', 'brand', brandList[0])}">Brands</a>
        <div class="dropdown dropdown--wide">
          ${brandList.map((b) => `<a href="${link('shop.html', 'brand', b)}">${b}</a>`).join('')}
        </div>
      </div>
      <a href="${link('shop.html', 'category', 'Amber & Vanilla')}">Winter Edit</a>
      <a href="index.html#how">How it works</a>
      <a href="about.html">Our Story</a>
    </nav>
    <div class="mobile-menu" aria-hidden="true">
      <nav>
        <a href="shop.html"><em>01</em>Shop</a>
        <a href="${link('shop.html', 'gender', 'Men')}"><em>02</em>Men</a>
        <a href="${link('shop.html', 'gender', 'Women')}"><em>03</em>Women</a>
        <a href="${link('shop.html', 'gender', 'Unisex')}"><em>04</em>Unisex</a>
        <a href="index.html#how"><em>05</em>How it works</a>
        <a href="about.html"><em>06</em>Our Story</a>
      </nav>
      <div class="mobile-menu__brands">${brandList.map((b) => `<a href="${link('shop.html', 'brand', b)}">${b}</a>`).join('')}</div>
      <p class="mobile-menu__foot">Dhaka, Bangladesh · Cash on delivery nationwide</p>
    </div>
    <div class="search" id="search" aria-hidden="true">
      <div class="search__panel">
        <div class="search__bar">${ICON.search}<input type="search" placeholder="Search fragrances, brands or notes — Khamrah, vanilla, Armaf…" aria-label="Search fragrances" data-search-input /><button type="button" class="icon-btn" data-search-close aria-label="Close search">✕</button></div>
        <div class="search__results" data-search-results></div>
      </div>
    </div>`;

  const search = document.getElementById('search');
  const input = search.querySelector('[data-search-input]');
  const results = search.querySelector('[data-search-results]');
  const openSearch = () => {
    search.classList.add('is-open');
    search.setAttribute('aria-hidden', 'false');
    document.body.classList.add('is-locked');
    renderSearch('');
    setTimeout(() => input.focus(), 60);
  };
  const closeSearch = () => {
    search.classList.remove('is-open');
    search.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('is-locked');
  };
  const row = (p) => `<a class="sresult" href="product.html?p=${p.id}">
      <span class="sresult__thumb"><img src="${p.image}" alt="" width="56" height="56" loading="lazy" decoding="async"></span>
      <span class="sresult__body"><span class="sresult__brand">${p.brand}</span><span class="sresult__name">${p.name}</span><span class="sresult__meta">${p.family} · ${p.concentration}</span></span>
      <span class="sresult__price">from ${formatBDT(minPrice(p))}</span></a>`;
  function renderSearch(q) {
    const query = q.trim().toLowerCase();
    const list = query
      ? products.filter((p) => [p.title, p.brand, p.family, p.scentLine, p.category, ...p.notes.top, ...p.notes.middle, ...p.notes.base].join(' ').toLowerCase().includes(query))
      : products.filter((p) => p.featured).concat(products.filter((p) => !p.featured));
    results.innerHTML = list.length
      ? `<p class="search__label">${query ? `${list.length} result${list.length === 1 ? '' : 's'} for “${q.trim()}”` : 'Popular right now'}</p>` + list.slice(0, 8).map(row).join('')
      : `<div class="search__empty">Nothing matches “${q.trim()}”. Try a brand like Afnan, or a note like vanilla.</div>`;
  }
  input.addEventListener('input', () => renderSearch(input.value));
  document.querySelectorAll('[data-header-search]').forEach((f) =>
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      openSearch();
      const q = f.querySelector('input').value;
      input.value = q;
      renderSearch(q);
    }),
  );
  document.querySelectorAll('[data-search-open]').forEach((b) => b.addEventListener('click', openSearch));
  search.addEventListener('click', (e) => {
    if (e.target.closest('[data-search-close]') || e.target === search) closeSearch();
  });
  window.addEventListener('keydown', (e) => e.key === 'Escape' && closeSearch());

  mount.querySelector('.menu-btn').addEventListener('click', () => document.body.classList.toggle('menu-open'));
  mount.querySelectorAll('.mobile-menu a').forEach((a) => a.addEventListener('click', () => document.body.classList.remove('menu-open')));
}

export function initHeader() {
  mountHeader();
}

/* ------------------------------------------------------------------ */
/*  Reveal on scroll                                                   */
/* ------------------------------------------------------------------ */
const io = 'IntersectionObserver' in window
  ? new IntersectionObserver(
      (entries) =>
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add('in');
            io.unobserve(en.target);
          }
        }),
      { rootMargin: '0px 0px -6% 0px', threshold: 0.06 },
    )
  : null;

export function observeReveals(root = document) {
  const els = root.querySelectorAll('[data-reveal]:not(.in)');
  if (!io) els.forEach((e) => e.classList.add('in'));
  else els.forEach((e) => io.observe(e));
}

/* ------------------------------------------------------------------ */
/*  Toast                                                              */
/* ------------------------------------------------------------------ */
let toastTimer;
export function toast(html) {
  let el = document.querySelector('.toast');
  if (!el) {
    el = document.createElement('div');
    el.className = 'toast';
    el.setAttribute('role', 'status');
    document.body.appendChild(el);
  }
  el.innerHTML = html;
  requestAnimationFrame(() => el.classList.add('is-on'));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('is-on'), 2800);
}

/* ------------------------------------------------------------------ */
/*  Cart drawer                                                        */
/* ------------------------------------------------------------------ */
const lock = (on) => document.body.classList.toggle('is-locked', on);

export function mountCart() {
  const root = document.createElement('div');
  root.className = 'drawer';
  root.id = 'cart-drawer';
  root.setAttribute('aria-hidden', 'true');
  root.innerHTML = `
    <div class="drawer__scrim" data-close></div>
    <aside class="drawer__panel" role="dialog" aria-modal="true" aria-label="Your bag">
      <header class="drawer__head">
        <div>
          <span class="eyebrow">Your selection</span>
          <h2 class="drawer__title">The Bag <span class="drawer__count" data-count></span></h2>
        </div>
        <button class="icon-btn" type="button" data-close aria-label="Close bag">✕</button>
      </header>
      <div class="drawer__ship" data-ship></div>
      <ul class="drawer__items" data-items></ul>
      <div class="drawer__empty" data-empty>
        <span class="drawer__empty-mark">✦</span>
        <p>Your bag is empty.</p>
        <a class="btn btn--outline" href="shop.html" data-close>Explore the collection</a>
      </div>
      <footer class="drawer__foot" data-foot>
        <div class="drawer__line"><span>Subtotal</span><strong data-subtotal>৳ 0</strong></div>
        <p class="drawer__note">Cash on delivery, bKash and Nagad accepted. Free delivery on orders over ${formatBDT(FREE_SHIPPING_THRESHOLD)}.</p>
        <button class="btn btn--gold btn--block" type="button" data-checkout>Proceed to checkout</button>
      </footer>
    </aside>`;
  document.body.appendChild(root);

  const $ = (s) => root.querySelector(s);
  const itemsEl = $('[data-items]');
  const shipEl = $('[data-ship]');

  const open = () => {
    document.querySelector('.toast')?.classList.remove('is-on');
    root.classList.add('is-open');
    root.setAttribute('aria-hidden', 'false');
    lock(true);
  };
  const close = () => {
    if (document.querySelector('.modal.is-open')) return;
    root.classList.remove('is-open');
    root.setAttribute('aria-hidden', 'true');
    lock(false);
  };

  function render(items) {
    document.querySelectorAll('[data-cart-count]').forEach((el) => {
      el.textContent = cart.count();
      el.classList.toggle('is-empty', cart.count() === 0);
    });
    const total = cart.subtotal();
    const has = items.length > 0;
    itemsEl.innerHTML = items
      .map((it) => {
        const p = getProduct(it.id);
        return `<li class="citem" data-id="${p.id}" data-size="${it.size}">
          <a class="citem__thumb" href="product.html?p=${p.id}">${productVisual(p)}</a>
          <div class="citem__body">
            <span class="citem__brand">${p.brand}</span>
            <a class="citem__name" href="product.html?p=${p.id}">${p.name}</a>
            <span class="citem__size">${it.size} ml decant</span>
            <div class="citem__row">
              <div class="stepper">
                <button type="button" data-qty="-1" aria-label="Decrease">−</button>
                <span>${it.qty}</span>
                <button type="button" data-qty="1" aria-label="Increase">+</button>
              </div>
              <strong class="citem__price">${formatBDT(p.prices[it.size] * it.qty)}</strong>
            </div>
          </div>
          <button class="citem__remove" type="button" data-remove aria-label="Remove ${p.name}">✕</button>
        </li>`;
      })
      .join('');
    $('[data-subtotal]').textContent = formatBDT(total);
    $('[data-count]').textContent = has ? `· ${cart.count()}` : '';
    $('[data-empty]').classList.toggle('is-on', !has);
    itemsEl.classList.toggle('is-hidden', !has);
    $('[data-foot]').classList.toggle('is-hidden', !has);
    const remaining = FREE_SHIPPING_THRESHOLD - total;
    shipEl.innerHTML = has
      ? `<div class="ship__bar"><span style="width:${Math.min(100, (total / FREE_SHIPPING_THRESHOLD) * 100).toFixed(1)}%"></span></div>
         <p>${remaining > 0 ? `Add <strong>${formatBDT(remaining)}</strong> more for free delivery.` : 'Your order qualifies for <strong>free delivery</strong>.'}</p>`
      : '';
  }

  cart.onChange(render);
  render(cart.items);

  root.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]')) {
      if (e.target.closest('[data-close]').tagName === 'A') lock(false);
      close();
    }
    if (e.target.closest('[data-checkout]') && cart.items.length) {
      root.classList.remove('is-open');
      openCheckout();
    }
    const li = e.target.closest('.citem');
    if (!li) return;
    const id = li.dataset.id;
    const size = +li.dataset.size;
    const item = cart.items.find((it) => it.id === id && it.size === size);
    const q = e.target.closest('[data-qty]');
    if (q && item) cart.setQty(id, size, item.qty + +q.dataset.qty);
    if (e.target.closest('[data-remove]')) cart.remove(id, size);
  });

  document.querySelectorAll('[data-cart-open]').forEach((b) => b.addEventListener('click', open));
  window.addEventListener('keydown', (e) => e.key === 'Escape' && close());
  return { open, close };
}

/* ------------------------------------------------------------------ */
/*  Checkout                                                           */
/* ------------------------------------------------------------------ */
let drawer;
export function openCheckout() {
  mountCheckout();
  document.querySelector('.toast')?.classList.remove('is-on');
  const modal = document.getElementById('checkout');
  modal.classList.add('is-open');
  modal.setAttribute('aria-hidden', 'false');
  lock(true);
  renderCheckoutForm();
}

function mountCheckout() {
  if (document.getElementById('checkout')) return;
  const el = document.createElement('div');
  el.className = 'modal';
  el.id = 'checkout';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `
    <div class="modal__scrim" data-close></div>
    <div class="modal__panel" role="dialog" aria-modal="true" aria-label="Checkout">
      <button class="icon-btn modal__close" type="button" data-close aria-label="Close">✕</button>
      <div class="modal__body" data-body></div>
    </div>`;
  document.body.appendChild(el);
  el.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]')) closeCheckout();
  });
}

export function closeCheckout() {
  const modal = document.getElementById('checkout');
  if (!modal) return;
  modal.classList.remove('is-open');
  modal.setAttribute('aria-hidden', 'true');
  lock(false);
}

function shippingCost(region) {
  if (cart.subtotal() >= FREE_SHIPPING_THRESHOLD) return 0;
  return region === 'dhaka' ? SHIPPING.dhaka : SHIPPING.outside;
}

function renderCheckoutForm() {
  const body = document.querySelector('#checkout [data-body]');
  const items = cart.items;
  const sub = cart.subtotal();
  const region = 'dhaka';
  const ship = shippingCost(region);
  body.innerHTML = `
    <span class="eyebrow">Secure checkout</span>
    <h2 class="modal__title">Delivery <em>details</em></h2>
    <form class="form" novalidate>
      <div class="form__grid">
        <label class="field"><span>Full name</span><input name="name" autocomplete="name" required></label>
        <label class="field"><span>Mobile number</span><input name="phone" inputmode="tel" placeholder="01XXX XXXXXX" autocomplete="tel" required></label>
      </div>
      <label class="field"><span>Delivery address</span><textarea name="address" rows="2" autocomplete="street-address" required></textarea></label>
      <div class="form__grid">
        <label class="field"><span>Region</span>
          <select name="region">
            <option value="dhaka">Inside Dhaka — ${formatBDT(SHIPPING.dhaka)}</option>
            <option value="outside">Outside Dhaka — ${formatBDT(SHIPPING.outside)}</option>
          </select>
        </label>
        <label class="field"><span>City</span>
          <select name="city">
            ${['Dhaka', 'Chattogram', 'Sylhet', 'Khulna', 'Rajshahi', 'Barishal', 'Rangpur', 'Cumilla', 'Narayanganj', 'Gazipur', 'Other']
              .map((c) => `<option>${c}</option>`).join('')}
          </select>
        </label>
      </div>
      <fieldset class="pay">
        <legend>Payment method</legend>
        <label class="pay__opt"><input type="radio" name="payment" value="cod" checked><span>Cash on delivery</span></label>
        <label class="pay__opt"><input type="radio" name="payment" value="bkash"><span>bKash</span></label>
        <label class="pay__opt"><input type="radio" name="payment" value="nagad"><span>Nagad</span></label>
      </fieldset>
      <ul class="summary">
        ${items
          .map((it) => {
            const p = getProduct(it.id);
            return `<li><span>${p.brand} ${p.name} · ${it.size} ml × ${it.qty}</span><strong>${formatBDT(p.prices[it.size] * it.qty)}</strong></li>`;
          })
          .join('')}
        <li class="summary__sub"><span>Subtotal</span><span data-sub>${formatBDT(sub)}</span></li>
        <li class="summary__sub"><span>Delivery</span><span data-ship>${ship === 0 ? 'Free' : formatBDT(ship)}</span></li>
        <li class="summary__total"><span>Total</span><strong data-total>${formatBDT(sub + ship)}</strong></li>
      </ul>
      <button class="btn btn--gold btn--block" type="submit">Place order · <span data-total2>${formatBDT(sub + ship)}</span></button>
      <p class="form__fine">An SMS confirms your order. bKash and Nagad payment instructions arrive by SMS once the order is verified.</p>
    </form>`;

  const form = body.querySelector('form');
  form.addEventListener('change', (e) => {
    if (e.target.name === 'region') update();
  });
  function update() {
    const s = shippingCost(form.region.value);
    const total = sub + s;
    form.querySelector('[data-ship]').textContent = s === 0 ? 'Free' : formatBDT(s);
    form.querySelector('[data-total]').textContent = formatBDT(total);
    form.querySelector('[data-total2]').textContent = formatBDT(total);
  }
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const errors = [];
    if (!fd.get('name').trim()) errors.push(['name', 'Please enter your name']);
    if (!/^01[3-9]\d{8}$/.test(fd.get('phone').replace(/[\s-]/g, ''))) errors.push(['phone', 'Enter a valid Bangladeshi mobile number']);
    if (!fd.get('address').trim()) errors.push(['address', 'Please enter a delivery address']);
    form.querySelectorAll('.field').forEach((f) => f.classList.remove('has-error'));
    if (errors.length) {
      errors.forEach(([n, msg]) => {
        const field = form[n].closest('.field');
        field.classList.add('has-error');
        field.querySelector('span').textContent = msg;
      });
      return;
    }
    const orderId = 'DB-' + Math.random().toString(36).slice(2, 8).toUpperCase();
    const payment = fd.get('payment');
    const total = sub + shippingCost(fd.get('region'));
    body.innerHTML = `
      <div class="success">
        <span class="success__mark">✦</span>
        <span class="eyebrow">Order confirmed</span>
        <h2 class="modal__title">Thank you, <em>${fd.get('name').trim().split(' ')[0]}</em>.</h2>
        <p class="success__id">Order <strong>${orderId}</strong> · ${payment === 'cod' ? 'Cash on delivery' : payment === 'bkash' ? 'bKash' : 'Nagad'} · ${formatBDT(total)}</p>
        <p class="success__text">We're decanting your order now. An SMS with delivery updates is on its way to ${fd.get('phone')}.</p>
        <a class="btn btn--outline" href="shop.html" data-close>Continue exploring</a>
      </div>`;
    cart.clear();
  });
}

/* ------------------------------------------------------------------ */
/*  Add-to-cart delegation                                             */
/* ------------------------------------------------------------------ */
export function initAddToCart() {
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-add]');
    if (!btn) return;
    e.preventDefault();
    e.stopPropagation();
    const id = btn.dataset.add;
    const size = +(btn.dataset.size || 10);
    const qty = +(btn.dataset.qty || 1);
    cart.add(id, size, qty);
    drawer?.open(); /* the bag opening is the confirmation */
  });
}

/* ------------------------------------------------------------------ */
/*  Boot                                                               */
/* ------------------------------------------------------------------ */
export function initChrome() {
  drawer = mountCart();
  initAddToCart();
}
