import { cart } from './cart.js';
import { getProduct, formatBDT, FREE_SHIPPING_THRESHOLD, SHIPPING } from './data.js';
import { bottleSVG } from './components.js';

/* ------------------------------------------------------------------ */
/*  Header                                                             */
/* ------------------------------------------------------------------ */
export function initHeader({ solidAfter = () => 40 } = {}) {
  const header = document.querySelector('.site-header');
  if (!header) return;
  let lastY = 0;
  const onScroll = () => {
    const y = window.scrollY;
    header.classList.toggle('is-solid', y > solidAfter());
    const menuOpen = document.body.classList.contains('menu-open');
    header.classList.toggle('is-hidden', !menuOpen && y > 720 && y > lastY + 6);
    lastY = y;
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  header.querySelector('.menu-btn')?.addEventListener('click', () => document.body.classList.toggle('menu-open'));
  document.querySelectorAll('.mobile-menu a, .mobile-menu button').forEach((a) =>
    a.addEventListener('click', () => document.body.classList.remove('menu-open')),
  );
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
          <a class="citem__thumb" href="product.html?p=${p.id}" style="--stage:${p.accent}">${bottleSVG(p, { label: false })}</a>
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
    const p = getProduct(id);
    toast(`<span class="toast__eyebrow">Added to bag</span><strong>${p.brand} ${p.name}</strong> · ${size} ml decant`);
    drawer?.open();
  });
}

/* ------------------------------------------------------------------ */
/*  Boot                                                               */
/* ------------------------------------------------------------------ */
export function initChrome() {
  drawer = mountCart();
  initAddToCart();
}
