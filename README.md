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
index.html            Homepage: 3D hero showcase, category tiles, best sellers, how it works, sizes, reviews
shop.html             Catalogue with category / gender / brand / sort filters (URL-driven)
product.html?p=<id>   Product page: notes pyramid, size picker, accordions, related
about.html            Story, process, guarantee, delivery, FAQ
src/home3d.js         The WebGL sequence: procedural bottles, ingredients, decanting rig, timeline
src/home.js           Hero presets, drag-rotate, best sellers, size guide, fallbacks
src/ui.js             Shared header (nav dropdowns, search overlay), cart drawer, checkout modal, toasts
src/cart.js           localStorage cart
src/data.js           Catalogue, prices (BDT), sizes, shipping rules
src/components.js     SVG bottle illustrations + product cards
src/styles.css        Design system (Obsidian / Midnight / Champagne Gold / Ivory / Amber / Silver)
```

## The 3D showcase

The homepage keeps a short interactive 3D moment instead of a scroll film: a hero stage with a live
bottle that you can drag to rotate, and three presets (Afnan 9 PM, Lattafa Khamrah, Club de Nuit
Intense Man). Switching glides the camera and lighting through the cinematic transitions defined in
`src/home3d.js`; the bottle geometry, materials and environment are shared with the earlier film.
Rendering pauses when the stage leaves the viewport, and a photograph is shown when WebGL is
unavailable. Quality adapts automatically on devices that cannot hold ~30 fps.

## Commerce

Cash on delivery, bKash and Nagad; ৳ 60 inside Dhaka / ৳ 120 outside, free over ৳ 1,500. Checkout
validates Bangladeshi mobile numbers and produces an order reference. Orders are simulated
client-side — connect a backend in `src/ui.js` (`renderCheckoutForm` submit handler).
