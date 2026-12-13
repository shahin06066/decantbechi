/* Decantbechi preloader — a classic script so the droplet starts before the app bundle loads. */
(function () {
  const el = document.getElementById('preloader');
  if (!el || el.__pre) return;

  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const win = (t, a, b) => clamp01((t - a) / (b - a));
  const ease = (t) => t * t * (3 - 2 * t);
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);

  const canvas = el.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const S = 600;
  canvas.width = S * dpr;
  canvas.height = S * dpr;
  ctx.scale(dpr, dpr);

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cx = S / 2;
  const cy = S / 2;
  const top = 110;
  const IMPACT = 0.95;
  const MIN_TIME = 1.7;
  const start = performance.now();
  let running = true;
  let impacted = false;

  function droplet(x, y, r, stretch, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    ctx.translate(x, y);
    ctx.scale(1 / Math.sqrt(stretch), stretch);
    const g = ctx.createRadialGradient(-r * 0.35, -r * 0.5, r * 0.1, 0, 0, r * 1.3);
    g.addColorStop(0, '#FFF6E4');
    g.addColorStop(0.35, '#E8C98A');
    g.addColorStop(0.8, '#B8894A');
    g.addColorStop(1, '#6E4E26');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.9);
    ctx.bezierCurveTo(r * 0.9, -r * 0.6, r * 1.05, r * 0.3, 0, r * 1.05);
    ctx.bezierCurveTo(-r * 1.05, r * 0.3, -r * 0.9, -r * 0.6, 0, -r * 1.9);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.35, -r * 0.2, r * 0.2, r * 0.34, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function draw(t) {
    ctx.clearRect(0, 0, S, S);
    const after = t > IMPACT;
    const pulse = after ? 0.6 + 0.4 * Math.sin((t - IMPACT) * 3) * Math.exp(-(t - IMPACT) * 1.5) : 0.35;
    const lg = ctx.createLinearGradient(cx - 240, 0, cx + 240, 0);
    lg.addColorStop(0, 'rgba(197,165,114,0)');
    lg.addColorStop(0.5, 'rgba(197,165,114,' + pulse + ')');
    lg.addColorStop(1, 'rgba(197,165,114,0)');
    ctx.fillStyle = lg;
    ctx.fillRect(cx - 240, cy - 0.5, 480, 1);

    if (!after) {
      const form = ease(win(t, 0.05, 0.35));
      const fall = Math.pow(win(t, 0.42, IMPACT), 2.3);
      const y = top + (cy - 12 - top) * fall;
      const stretch = 1 + 0.55 * fall;
      if (fall > 0.05) {
        const tg = ctx.createLinearGradient(0, y - 120, 0, y);
        tg.addColorStop(0, 'rgba(232,201,138,0)');
        tg.addColorStop(1, 'rgba(232,201,138,' + 0.35 * fall + ')');
        ctx.fillStyle = tg;
        ctx.fillRect(cx - 1.2, y - 120, 2.4, 120);
      }
      droplet(cx, y, 15 * form, stretch);
    } else {
      if (!impacted) {
        impacted = true;
        el.classList.add('is-impact');
      }
      const flash = win(t, IMPACT, IMPACT + 0.6);
      if (flash < 1) {
        const fg = ctx.createRadialGradient(cx, cy, 0, cx, cy, 110);
        fg.addColorStop(0, 'rgba(255,226,170,' + 0.5 * (1 - flash) + ')');
        fg.addColorStop(1, 'rgba(255,220,160,0)');
        ctx.fillStyle = fg;
        ctx.fillRect(cx - 110, cy - 110, 220, 220);
      }
      for (let i = 0; i < 3; i++) {
        const e = (t - IMPACT - i * 0.16) / 1.25;
        if (e < 0 || e > 1) continue;
        const r = 12 + 250 * easeOut(e);
        const a = (1 - e) * (0.95 - i * 0.2);
        ctx.strokeStyle = 'rgba(214,182,130,' + a + ')';
        ctx.lineWidth = 2.6 - i * 0.6;
        ctx.shadowColor = 'rgba(197,165,114,.6)';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.ellipse(cx, cy, r, r * 0.24, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.shadowBlur = 0;
      const sp = (t - IMPACT) / 0.75;
      if (sp < 1) {
        for (let i = 0; i < 7; i++) {
          const ang = -Math.PI / 2 + (i - 3) * 0.42;
          const d = 70 * Math.sin(sp * Math.PI) * (0.6 + (i % 3) * 0.25);
          droplet(cx + Math.cos(ang) * d, cy + Math.sin(ang) * d * 0.9 + 40 * sp * sp, 2.6 * (1 - sp * 0.5), 1.2, 1 - sp);
        }
      }
      const settle = win(t, IMPACT, IMPACT + 0.3);
      if (settle < 1) droplet(cx, cy - 7 * (1 - settle), 15 * (1 - settle), 0.7);
    }
  }

  function frame(now) {
    if (!running) return;
    draw((now - start) / 1000);
    requestAnimationFrame(frame);
  }
  if (!reduced) requestAnimationFrame(frame);
  else el.classList.add('is-impact');

  el.__pre = {
    finish() {
      return new Promise((resolve) => {
        const go = () => {
          el.classList.add('is-done');
          setTimeout(() => {
            running = false;
            el.remove();
            resolve();
          }, 1000);
        };
        if (reduced) return go();
        const wait = () => {
          if ((performance.now() - start) / 1000 < MIN_TIME) return setTimeout(wait, 50);
          go();
        };
        wait();
      });
    },
  };
})();
