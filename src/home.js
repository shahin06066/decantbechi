import './styles.css';
import { SCENE_STARTS } from './timeline.js';
import { initHeader, initChrome, observeReveals } from './ui.js';
import { mountGrid } from './components.js';
import { featured, products, SIZES, SIZE_META, formatBDT } from './data.js';

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const win = (p, a, b) => clamp01((p - a) / (b - a));
const ease = (t) => t * t * (3 - 2 * t);

initChrome();

const story = document.getElementById('story');
const canvas = document.getElementById('stage');
const scenes = [...document.querySelectorAll('.scene')].map((el) => ({ el, a: +el.dataset.in, b: +el.dataset.out }));
const railBtns = [...document.querySelectorAll('.rail button')];
const hint = document.querySelector('.scroll-hint');
const storyEnd = () => story.offsetHeight - window.innerHeight;

initHeader({ solidAfter: () => storyEnd() - 10 });

/* featured grid + size guide */
mountGrid(document.querySelector('[data-featured]'), featured);
observeReveals();

const sizeSelect = document.querySelector('[data-size-select]');
const sizeGrid = document.querySelector('[data-size-grid]');
sizeSelect.innerHTML = products.map((p) => `<option value="${p.id}">${p.brand} — ${p.name}</option>`).join('');
sizeSelect.value = 'afnan-9pm';
const BARS = [46, 70, 90, 130];
function renderSizes() {
  const p = products.find((x) => x.id === sizeSelect.value);
  sizeGrid.innerHTML = SIZES.map(
    (s, i) => `<article class="size" style="--h:${BARS[i]}px;--d:${i * 0.08}s" data-reveal>
      <div class="size__visual"><span class="size__bottle" style="height:calc(64px + var(--h))"><i class="size__liquid"></i><i class="size__cap"></i></span></div>
      <h3 class="size__vol">${s}<span>ml</span></h3>
      <p class="size__label">${SIZE_META[s].label}</p>
      <p class="size__note">${SIZE_META[s].note}</p>
      <p class="size__price">${formatBDT(p.prices[s])}<em>${formatBDT(p.prices[s] / s)} / ml</em></p>
      <button class="btn btn--outline btn--sm" type="button" data-add="${p.id}" data-size="${s}">Add ${s} ml to bag</button>
    </article>`,
  ).join('');
  observeReveals(sizeGrid);
}
sizeSelect.addEventListener('change', renderSizes);
renderSizes();

/* rail navigation */
railBtns.forEach((btn, i) =>
  btn.addEventListener('click', () => {
    const y = story.offsetTop + SCENE_STARTS[i] * (story.offsetHeight - window.innerHeight) + (i ? 2 : 0);
    window.scrollTo({ top: y, behavior: 'smooth' });
  }),
);

/* scroll-driven overlays */
function updateScenes(p) {
  scenes.forEach((s) => {
    const i = ease(win(p, s.a, s.a + 0.03));
    const o = ease(win(p, s.b - 0.03, s.b));
    const op = i * (1 - o);
    s.el.style.opacity = op.toFixed(3);
    s.el.style.transform = `translate3d(0, ${((1 - i) * 42 - o * 42).toFixed(1)}px, 0)`;
    s.el.classList.toggle('is-live', op > 0.001);
    s.el.classList.toggle('is-active', op > 0.5);
  });
  let idx = 0;
  SCENE_STARTS.forEach((s, i) => p >= s - 0.005 && (idx = i));
  railBtns.forEach((b, i) => b.classList.toggle('is-active', i === idx));
  if (hint) hint.style.opacity = (1 - win(p, 0.015, 0.05)).toFixed(2);
}

/* capability check */
const webgl = (() => {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch {
    return false;
  }
})();
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const preloaderEl = document.getElementById('preloader');
const preloader = preloaderEl.__pre || { finish: () => Promise.resolve() }; /* started by /preloader.js before this bundle loaded */
document.body.classList.add('is-locked');

/* the hero text is live immediately; the poster carries the frame until WebGL is ready */
updateScenes(0);
const fontsReady = Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]);
fontsReady.then(() => preloader.finish()).then(() => document.body.classList.remove('is-locked'));

if (webgl && !reduced) {
  /* the 3D engine ships as its own chunk and never blocks first paint */
  /* the 3D bottle labels use the serif + Poppins; make sure both are in memory before the canvas draws them */
  const labelFonts = Promise.all([
    document.fonts.load('300 140px "Cormorant Garamond"'),
    document.fonts.load('italic 500 96px "Cormorant Garamond"'),
    document.fonts.load('500 22px Poppins'),
  ]).catch(() => {});
  labelFonts
    .then(() => import('./home3d.js'))
    .then(({ createCinematic }) => {
      const cine = createCinematic(canvas);
      cine.onFrame(updateScenes);
      const onScroll = () => cine.setProgress(clamp01((window.scrollY - story.offsetTop) / storyEnd()));
      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', onScroll);
      onScroll();
      return cine.ready;
    })
    .then(() => document.body.classList.add('is-3d'))
    .catch((err) => {
      console.error('Cinematic scene unavailable, showing the static edit.', err);
      document.body.classList.add('no-webgl');
    });
} else {
  document.body.classList.add('no-webgl');
  window.setTimeout(() => preloader.finish(), reduced ? 200 : 1100);
}
