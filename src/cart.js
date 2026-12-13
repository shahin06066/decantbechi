import { getProduct, SIZES } from './data.js';

const KEY = 'decantbechi.cart.v1';

class Cart {
  constructor() {
    this.items = this.load();
    this.subs = new Set();
  }

  load() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY));
      if (!Array.isArray(raw)) return [];
      return raw.filter((it) => getProduct(it.id) && SIZES.includes(it.size) && it.qty > 0);
    } catch {
      return [];
    }
  }

  save() {
    localStorage.setItem(KEY, JSON.stringify(this.items));
    this.subs.forEach((fn) => fn(this.items));
  }

  add(id, size, qty = 1) {
    const product = getProduct(id);
    if (!product) return;
    const found = this.items.find((it) => it.id === id && it.size === size);
    if (found) found.qty = Math.min(9, found.qty + qty);
    else this.items.push({ id, size, qty });
    this.save();
  }

  setQty(id, size, qty) {
    const found = this.items.find((it) => it.id === id && it.size === size);
    if (!found) return;
    found.qty = qty;
    if (found.qty <= 0) this.remove(id, size);
    else this.save();
  }

  remove(id, size) {
    this.items = this.items.filter((it) => !(it.id === id && it.size === size));
    this.save();
  }

  clear() {
    this.items = [];
    this.save();
  }

  count() {
    return this.items.reduce((n, it) => n + it.qty, 0);
  }

  subtotal() {
    return this.items.reduce((n, it) => {
      const p = getProduct(it.id);
      return n + (p ? p.prices[it.size] * it.qty : 0);
    }, 0);
  }

  onChange(fn) {
    this.subs.add(fn);
    return () => this.subs.delete(fn);
  }
}

export const cart = new Cart();
