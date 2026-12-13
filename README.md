# Decantbechi

**Discover Luxury, One Drop at a Time.** A cinematic perfume-decant e-commerce experience for Bangladesh — Winter 2026 edit.

## Run

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/
npm run preview    # serve the production build
```

## Stack

- Vite · Three.js (WebGL 2, physical materials, post-processing) · vanilla JS/CSS — no UI framework.
- Fonts: Cormorant Garamond (editorial serif) + Manrope (interface), Noto Bengali for the ৳ glyph.

## Structure

```
index.html            Cinematic homepage (preloader → 6-scene scroll film → shop sections)
shop.html             Catalogue with category / gender / brand / sort filters (URL-driven)
product.html?p=<id>   Product page: notes pyramid, size picker, accordions, related
about.html            Story, process, guarantee, delivery, FAQ
public/preloader.js   Classic script: golden droplet loader, starts before the app bundle
src/home3d.js         The WebGL sequence: procedural bottles, ingredients, decanting rig, timeline
src/home.js           Scroll → progress, overlay choreography, size guide, fallbacks
src/ui.js             Header, cart drawer, checkout modal, toasts, reveals
src/cart.js           localStorage cart
src/data.js           Catalogue, prices (BDT), sizes, shipping rules
src/components.js     SVG bottle illustrations + product cards
src/styles.css        Design system (Obsidian / Midnight / Champagne Gold / Ivory / Amber / Silver)
```

## The scroll film

One pinned canvas, one normalised progress value (`0 → 1` over 760vh), smoothed each frame so every
animation reverses cleanly on upward scroll. Scene boundaries are shared with the DOM overlays:

| # | Scene | Progress | Environment |
|---|-------|----------|-------------|
| 01 | The Grand Entrance — 9PM in a beam of light | 0.00 – 0.15 | Obsidian, champagne key |
| 02 | Inside the Fragrance — ingredient explosion | 0.15 – 0.34 | Midnight blue |
| 03 | The Warmth of Winter — Khamrah through a golden burst | 0.34 – 0.54 | Amber |
| 04 | The Bold Statement — Club de Nuit, low angle, smoke | 0.54 – 0.72 | Black & silver |
| 05 | The Art of Decanting — pour, rising liquid level | 0.72 – 0.88 | Warm macro |
| 06 | Choose Your Experience — 5 / 10 / 15 / 30 ml | 0.88 – 1.00 | Ivory key |

Glass uses `transmission`; the juice inside is deliberately opaque so the glass refraction pass
"sees" it. Quality adapts automatically on devices that cannot hold ~30 fps, and a static poster
with the same overlays is shown when WebGL or reduced-motion is requested.

## Commerce

Cash on delivery, bKash and Nagad; ৳ 60 inside Dhaka / ৳ 120 outside, free over ৳ 1,500. Checkout
validates Bangladeshi mobile numbers and produces an order reference. Orders are simulated
client-side — connect a backend in `src/ui.js` (`renderCheckoutForm` submit handler).
