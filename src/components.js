import { SIZES, formatBDT, minPrice } from './data.js';

/* Packshot with the illustrated bottle as a fallback if the photo cannot load.
   `eager` just drops loading="lazy" for cards near the top of the page; `priority`
   additionally marks the single true LCP image (the product gallery hero) so it
   doesn't compete with other eager images for bandwidth. */
export function productImage(p, { eager = false, priority = false, className = '' } = {}) {
  const loading = priority || eager ? '' : 'loading="lazy"';
  const fetchpriority = priority ? 'fetchpriority="high"' : '';
  return `<img class="packshot ${className}" src="${p.image}" alt="${p.title}" width="900" height="900" decoding="async" ${loading} ${fetchpriority} onerror="this.hidden=true;this.nextElementSibling&&(this.nextElementSibling.hidden=false)">`;
}
export function productVisual(p, { eager = false, priority = false, className = '' } = {}) {
  return `${productImage(p, { eager, priority, className })}${bottleSVG(p, { className: 'bottle-fallback' }).replace('<svg ', '<svg hidden ')}`;
}

/* ---------- colour helpers ---------- */
const shade = (hex, amt) => {
  const n = parseInt(hex.slice(1), 16);
  const f = (c) => Math.round(amt > 0 ? c + (255 - c) * amt : c * (1 + amt));
  return '#' + [n >> 16, (n >> 8) & 255, n & 255].map((c) => f(c).toString(16).padStart(2, '0')).join('');
};

const CAPS = {
  gold: ['#F1DDB0', '#C5A572', '#7E6036'],
  silver: ['#FFFFFF', '#C9CDD2', '#6E757D'],
  black: ['#4A4A4E', '#161618', '#040405'],
  rose: ['#F0D2C6', '#C98A7A', '#7E4B40'],
};

const SHAPES = {
  rect: {
    body: '<rect x="56" y="116" width="88" height="164" rx="14"/>',
    top: 116,
    liquidTop: 160,
    neck: { x: 86, y: 98, w: 28, h: 22 },
    cap: { x: 74, y: 48, w: 52, h: 54, rx: 5 },
    labelY: 198,
    hl: { x: 64, y: 128, h: 140 },
  },
  round: {
    body: '<path d="M100 108C146 108 160 150 160 196C160 250 134 284 100 284C66 284 40 250 40 196C40 150 54 108 100 108Z"/>',
    top: 108,
    liquidTop: 168,
    neck: { x: 86, y: 92, w: 28, h: 20 },
    cap: { x: 78, y: 40, w: 44, h: 56, rx: 22 },
    labelY: 204,
    hl: { x: 52, y: 132, h: 130 },
  },
  flask: {
    body: '<path d="M62 128H138L152 146V266L140 282H60L48 266V146Z"/>',
    top: 128,
    liquidTop: 170,
    neck: { x: 86, y: 102, w: 28, h: 28 },
    cap: { x: 76, y: 44, w: 48, h: 62, rx: 4 },
    labelY: 200,
    hl: { x: 56, y: 150, h: 120 },
  },
  tall: {
    body: '<rect x="66" y="96" width="68" height="184" rx="8"/>',
    top: 96,
    liquidTop: 150,
    neck: { x: 88, y: 80, w: 24, h: 18 },
    cap: { x: 80, y: 28, w: 40, h: 56, rx: 4 },
    labelY: 192,
    hl: { x: 73, y: 108, h: 150 },
  },
};

/* ---------- bottle illustration ---------- */
export function bottleSVG(p, { label = true, className = '' } = {}) {
  const uid = 'b' + p.id.replace(/[^a-z0-9]/gi, '');
  const s = SHAPES[p.shape] || SHAPES.rect;
  const [c0, c1, c2] = CAPS[p.cap] || CAPS.gold;
  const dark = ['#2B2F36', '#3A2418', '#2A2E33', '#3B1A14'].includes(p.liquid);
  const text = dark ? '#D9DDE3' : '#F5F0E8';
  const liq = p.liquid || '#8C512D';
  const words = p.name.split(' ');
  let lines = [p.name];
  if (p.name.length > 12 && words.length > 1) {
    /* split near the middle for a two-line label */
    let best = 1;
    let bestDiff = Infinity;
    for (let i = 1; i < words.length; i++) {
      const a = words.slice(0, i).join(' ').length;
      const b = words.slice(i).join(' ').length;
      if (Math.abs(a - b) < bestDiff) {
        bestDiff = Math.abs(a - b);
        best = i;
      }
    }
    lines = [words.slice(0, best).join(' '), words.slice(best).join(' ')];
  }
  const n = lines.length > 1 ? 14 : p.name.length > 9 ? 17 : 20;
  const labelLines = lines
    .map((ln, i) => `<text x="100" y="${s.labelY + 18 + i * (n + 2)}" font-family="'Cormorant Garamond', Georgia, serif" font-style="italic" font-size="${n}" fill="${text}">${ln}</text>`)
    .join('');
  const cap = s.cap;
  const neck = s.neck;

  return `
<svg class="bottle-svg ${className}" viewBox="0 0 200 320" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${p.fullName}">
  <defs>
    <linearGradient id="${uid}-l" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${shade(liq, 0.28)}"/>
      <stop offset="1" stop-color="${shade(liq, -0.35)}"/>
    </linearGradient>
    <linearGradient id="${uid}-g" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#fff" stop-opacity=".30"/>
      <stop offset=".28" stop-color="#fff" stop-opacity=".05"/>
      <stop offset=".62" stop-color="#fff" stop-opacity="0"/>
      <stop offset=".88" stop-color="#fff" stop-opacity=".10"/>
      <stop offset="1" stop-color="#fff" stop-opacity=".26"/>
    </linearGradient>
    <linearGradient id="${uid}-c" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${c2}"/>
      <stop offset=".35" stop-color="${c1}"/>
      <stop offset=".55" stop-color="${c0}"/>
      <stop offset=".8" stop-color="${c1}"/>
      <stop offset="1" stop-color="${c2}"/>
    </linearGradient>
    <clipPath id="${uid}-clip">${s.body}</clipPath>
    <filter id="${uid}-blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5"/></filter>
  </defs>

  <ellipse cx="100" cy="293" rx="60" ry="7" fill="#000" opacity=".6" filter="url(#${uid}-blur)"/>

  <!-- liquid -->
  <g clip-path="url(#${uid}-clip)">
    <rect x="0" y="${s.liquidTop}" width="200" height="${320 - s.liquidTop}" fill="url(#${uid}-l)"/>
    <ellipse cx="100" cy="${s.liquidTop}" rx="60" ry="5" fill="${shade(liq, 0.45)}" opacity=".55"/>
  </g>

  <!-- glass body -->
  ${s.body.replace('/>', ` fill="url(#${uid}-g)" stroke="rgba(255,255,255,.30)" stroke-width="1"/>`)}
  <g clip-path="url(#${uid}-clip)">
    <rect x="${s.hl.x}" y="${s.hl.y}" width="7" height="${s.hl.h}" rx="3.5" fill="#fff" opacity=".20"/>
    <rect x="${s.hl.x + 11}" y="${s.hl.y + 10}" width="2" height="${s.hl.h - 30}" rx="1" fill="#fff" opacity=".12"/>
  </g>

  <!-- neck & cap -->
  <rect x="${neck.x}" y="${neck.y}" width="${neck.w}" height="${neck.h}" fill="url(#${uid}-g)" stroke="rgba(255,255,255,.35)" stroke-width="1"/>
  <rect x="${cap.x}" y="${cap.y}" width="${cap.w}" height="${cap.h}" rx="${cap.rx}" fill="url(#${uid}-c)"/>
  <rect x="${cap.x + 7}" y="${cap.y + 8}" width="5" height="${cap.h - 16}" rx="2.5" fill="#fff" opacity=".38"/>
  <rect x="${cap.x - 2}" y="${cap.y + cap.h - 4}" width="${cap.w + 4}" height="4" rx="2" fill="${c2}" opacity=".9"/>

  <!-- label -->
  ${label ? `
  <g text-anchor="middle" font-family="Manrope, system-ui, sans-serif">
    <rect x="86" y="${s.labelY - 22}" width="28" height="1" fill="#C5A572" opacity=".9"/>
    <text x="100" y="${s.labelY - 6}" font-size="8.5" letter-spacing="2.4" fill="${text}" opacity=".85">${p.brand.toUpperCase()}</text>
    ${labelLines}
  </g>` : ''}
</svg>`;
}

/* ---------- small pieces ---------- */
export function stars(rating, { showValue = true } = {}) {
  const full = Math.round(rating);
  let s = '';
  for (let i = 1; i <= 5; i++) s += `<span class="star ${i <= full ? 'is-on' : ''}">★</span>`;
  return `<span class="stars" aria-label="${rating} out of 5">${s}${showValue ? `<em>${rating.toFixed(1)}</em>` : ''}</span>`;
}

export function sizeChips(p, { from = true } = {}) {
  return `<span class="chips">${SIZES.map((s) => `<span class="chip">${s} ml</span>`).join('')}</span>${from ? '' : ''}`;
}

/* ---------- product card: decant-first, one starting price ---------- */
export function productCard(p, { index = 0 } = {}) {
  const eager = index < 4; /* first row loads immediately; the rest waits until scrolled near */
  return `
<article class="pcard" data-reveal style="--d:${(index % 4) * 0.08}s">
  <a class="pcard__stage" href="product.html?p=${p.id}" aria-label="${p.title} decant">
    ${productVisual(p, { eager })}
    ${p.badge ? `<span class="pcard__badge">${p.badge}</span>` : ''}
    <span class="pcard__view">View decant <i>→</i></span>
  </a>
  <div class="pcard__meta">
    <div class="pcard__top">
      <span class="pcard__brand">${p.brand}</span>
      ${stars(p.rating)}
    </div>
    <h3 class="pcard__name"><a href="product.html?p=${p.id}">${p.name}</a></h3>
    <p class="pcard__family">Decant · ${p.concentration} · ${p.family}</p>
    <p class="pcard__notes">${p.scentLine}</p>
    <div class="pcard__row">
      <span class="pcard__price">5 ml · ${formatBDT(p.prices[5])}<small>also 10, 15, 30 ml</small></span>
    </div>
  </div>
  <a class="pcard__choose" href="product.html?p=${p.id}"><span>Choose size</span><i class="pcard__choose-arrow">→</i></a>
</article>`;
}
export function mountGrid(el, list) {
  el.innerHTML = list.map((p, i) => productCard(p, { index: i })).join('');
}

/* ---------- empty state ---------- */
export function emptyState(title, text) {
  return `<div class="empty" data-reveal>
    <span class="empty__mark">✦</span>
    <h3>${title}</h3>
    <p>${text}</p>
  </div>`;
}
