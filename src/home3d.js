/* ------------------------------------------------------------------ */
/*  Decantbechi — cinematic WebGL sequence                             */
/*  One pinned canvas, six scenes, a single scroll-driven timeline.    */
/* ------------------------------------------------------------------ */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { SCENE_STARTS } from './timeline.js';

const { clamp, lerp } = THREE.MathUtils;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const C = (hex) => new THREE.Color(hex);
const win = (p, a, b) => clamp((p - a) / (b - a), 0, 1);
const ease = (t) => t * t * (3 - 2 * t);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const UP = V(0, 1, 0);

export { SCENE_STARTS };

/* ------------------------------------------------------------------ */
/*  Procedural textures                                                */
/* ------------------------------------------------------------------ */
function makeTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const radial = (stops) =>
  makeTexture(256, 256, (ctx) => {
    const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    stops.forEach(([o, c]) => g.addColorStop(o, c));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
  });

const glowTex = () => radial([[0, 'rgba(255,255,255,1)'], [0.2, 'rgba(255,255,255,.6)'], [0.55, 'rgba(255,255,255,.12)'], [1, 'rgba(255,255,255,0)']]);
const shadowTex = () => radial([[0, 'rgba(0,0,0,.95)'], [0.45, 'rgba(0,0,0,.5)'], [1, 'rgba(0,0,0,0)']]);

const smokeTex = () =>
  makeTexture(256, 256, (ctx) => {
    ctx.clearRect(0, 0, 256, 256);
    ctx.filter = 'blur(12px)';
    for (let i = 0; i < 90; i++) {
      const x = 40 + Math.random() * 176;
      const y = 40 + Math.random() * 176;
      const r = 10 + Math.random() * 44;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(255,255,255,.16)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  });

const noiseTex = (base, fleck, n = 700) =>
  makeTexture(128, 128, (ctx) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = fleck;
      ctx.globalAlpha = Math.random() * 0.45;
      const s = 1 + Math.random() * 3;
      ctx.fillRect(Math.random() * 128, Math.random() * 128, s, s);
    }
    ctx.globalAlpha = 1;
  });

const grainLinesTex = (base, line) =>
  makeTexture(128, 128, (ctx) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = line;
    ctx.globalAlpha = 0.4;
    for (let i = 0; i < 34; i++) {
      const x = Math.random() * 128;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(x + 4, 40, x - 5, 90, x + 2, 128);
      ctx.lineWidth = 0.8 + Math.random() * 2.2;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  });

function textTexture(w, h, draw) {
  const t = makeTexture(w, h, draw);
  t.anisotropy = 8;
  return t;
}

function spaced(ctx, text, cx, y, spacing, font, color) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const chars = [...text];
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const total = widths.reduce((a, b) => a + b, 0) + spacing * (chars.length - 1);
  let x = cx - total / 2;
  chars.forEach((ch, i) => {
    ctx.fillText(ch, x + widths[i] / 2, y);
    x += widths[i] + spacing;
  });
}

const SERIF = '"Cormorant Garamond", Georgia, serif';
const SANS = 'Poppins, system-ui, sans-serif';

const label9PM = () =>
  textTexture(512, 256, (ctx) => {
    ctx.clearRect(0, 0, 512, 256);
    spaced(ctx, 'AFNAN', 256, 44, 12, `500 24px ${SANS}`, '#D4AF37');
    ctx.fillStyle = '#F7F2E9';
    ctx.font = `300 140px ${SERIF}`;
    ctx.fillText('9PM', 256, 140);
    ctx.fillStyle = '#C5A572';
    ctx.fillRect(206, 218, 100, 2);
  });

const labelKhamrah = () =>
  textTexture(512, 256, (ctx) => {
    ctx.clearRect(0, 0, 512, 256);
    spaced(ctx, 'LATTAFA', 256, 40, 12, `500 22px ${SANS}`, '#D4AF37');
    ctx.fillStyle = '#F5F0E8';
    ctx.font = `italic 500 96px ${SERIF}`;
    ctx.fillText('Khamrah', 256, 130);
    ctx.fillStyle = '#C5A572';
    ctx.fillRect(196, 200, 120, 2);
    spaced(ctx, 'EAU DE PARFUM', 256, 232, 6, `400 16px ${SANS}`, 'rgba(245,240,232,.75)');
  });

const labelCDNIM = () =>
  textTexture(512, 512, (ctx) => {
    ctx.clearRect(0, 0, 512, 512);
    spaced(ctx, 'CLUB DE NUIT', 256, 150, 10, `500 30px ${SANS}`, '#C9CDD2');
    ctx.fillStyle = '#F5F0E8';
    ctx.font = `italic 500 108px ${SERIF}`;
    ctx.fillText('Intense', 256, 250);
    ctx.fillStyle = '#F5F0E8';
    ctx.font = `300 44px ${SERIF}`;
    ctx.fillText('MAN', 256, 312);
    ctx.fillStyle = '#C5A572';
    ctx.fillRect(206, 360, 100, 2);
    spaced(ctx, 'PARFUM · 150 ML', 256, 400, 8, `500 18px ${SANS}`, '#C5A572');
  });

const labelLV = () =>
  textTexture(512, 384, (ctx) => {
    ctx.clearRect(0, 0, 512, 384);
    ctx.fillStyle = '#f2f6f6';
    ctx.font = `500 64px ${SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('IMAGINATION', 256, 170);
    spaced(ctx, 'LOUIS VUITTON', 256, 230, 7, `400 22px ${SANS}`, '#d6e2e2');
  });

const label212 = () =>
  textTexture(512, 768, (ctx) => {
    ctx.clearRect(0, 0, 512, 768);
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 260px ${SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('212', 256, 330);
    spaced(ctx, 'MEN', 256, 500, 14, `600 40px ${SANS}`, '#ffffff');
    spaced(ctx, 'NEW YORK', 256, 560, 8, `400 26px ${SANS}`, '#e6e6e6');
    ctx.fillStyle = 'rgba(255,255,255,.9)';
    ctx.fillRect(196, 440, 120, 2);
  });

const tagTexture = (text) =>
  textTexture(256, 96, (ctx) => {
    ctx.clearRect(0, 0, 256, 96);
    ctx.fillStyle = '#C5A572';
    ctx.font = `500 44px ${SERIF}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 128, 48);
  });

/* ------------------------------------------------------------------ */
/*  Studio environment (custom HDR-ish room for glass reflections)     */
/* ------------------------------------------------------------------ */
function studioEnvironment(renderer) {
  const env = new THREE.Scene();
  env.add(new THREE.Mesh(new THREE.BoxGeometry(40, 24, 40), new THREE.MeshBasicMaterial({ color: 0x030303, side: THREE.BackSide })));
  const panel = (color, intensity, w, h, pos) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: C(color).multiplyScalar(intensity), side: THREE.DoubleSide }));
    m.position.copy(pos);
    m.lookAt(0, 1, 0);
    env.add(m);
  };
  panel(0xffd9a8, 7, 7, 1.4, V(-7, 6, 4)); // warm key strip
  panel(0xd6deff, 3.5, 4, 4, V(8, 2, -1)); // cool fill panel
  panel(0xffffff, 12, 1.4, 1.4, V(0, 9, 0)); // top spot
  panel(0xC5A572, 2.2, 12, 0.3, V(0, 0.6, -10)); // gold horizon
  panel(0x9FB4D8, 1.2, 10, 0.25, V(0, 3, 10)); // faint front line
  const pmrem = new THREE.PMREMGenerator(renderer);
  const tex = pmrem.fromScene(env, 0.03).texture;
  pmrem.dispose();
  return tex;
}

/* ------------------------------------------------------------------ */
/*  Materials                                                          */
/* ------------------------------------------------------------------ */
const glassMat = (tint = 0xffffff) =>
  new THREE.MeshPhysicalMaterial({
    color: tint,
    metalness: 0,
    roughness: 0.04,
    transmission: 1,
    thickness: 0.5,
    ior: 1.5,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.4,
    specularIntensity: 1,
  });

/* Juice is opaque so it is captured by the glass transmission pass */
const liquidMat = (color, glow = color) =>
  new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.1,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
    envMapIntensity: 0.9,
    emissive: C(glow).multiplyScalar(0.14),
  });

const goldMat = new THREE.MeshStandardMaterial({ color: 0xE0B94A, metalness: 1, roughness: 0.24, envMapIntensity: 1.2 });
const silverMat = new THREE.MeshStandardMaterial({ color: 0xC9CDD2, metalness: 1, roughness: 0.2, envMapIntensity: 1.2 });
const darkMetal = new THREE.MeshStandardMaterial({ color: 0x1a1a1c, metalness: 0.9, roughness: 0.35 });
const blackGlass = new THREE.MeshPhysicalMaterial({ color: 0x0b0b0d, metalness: 0.5, roughness: 0.17, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.3 });
const streamMat = new THREE.MeshPhysicalMaterial({ color: 0xE6B45A, roughness: 0.05, metalness: 0.05, transparent: true, opacity: 0.92, clearcoat: 1, emissive: 0x3a2208 });

const mesh = (geo, mat, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  return m;
};

/* ------------------------------------------------------------------ */
/*  Bottles                                                            */
/* ------------------------------------------------------------------ */
function buildAfnan({ cap = true } = {}) {
  const g = new THREE.Group();
  const glass = glassMat(0xfff6e8);
  const body = mesh(new RoundedBoxGeometry(1.5, 2.1, 0.8, 5, 0.14), glass, 0, 1.15, 0);
  body.castShadow = true;
  const juice = mesh(new RoundedBoxGeometry(1.4, 1.8, 0.7, 4, 0.12), liquidMat(0x8C4A1E, 0x5A2A0A), 0, 1.0, 0);
  const neck = mesh(new THREE.CylinderGeometry(0.26, 0.3, 0.24, 32), glass, 0, 2.3, 0);
  const collar = mesh(new THREE.TorusGeometry(0.27, 0.035, 12, 48), goldMat, 0, 2.4, 0);
  collar.rotation.x = Math.PI / 2;
  const label = mesh(new THREE.PlaneGeometry(1.2, 0.6), new THREE.MeshBasicMaterial({ map: label9PM(), transparent: true }), 0, 1.3, 0.41);
  g.add(body, juice, neck, collar, label);
  if (cap) {
    const band = mesh(new RoundedBoxGeometry(0.74, 0.07, 0.54, 2, 0.02), darkMetal, 0, 2.45, 0);
    const capMesh = mesh(new RoundedBoxGeometry(0.72, 0.62, 0.52, 4, 0.08), goldMat, 0, 2.78, 0);
    capMesh.castShadow = true;
    g.add(band, capMesh);
  }
  const mouth = new THREE.Object3D();
  mouth.position.set(0, 2.42, 0);
  g.add(mouth);
  g.userData.mouth = mouth;
  return g;
}

function buildKhamrah() {
  const g = new THREE.Group();
  const glass = glassMat(0xfff3e6);
  const profile = [[0, 0], [0.52, 0], [0.74, 0.16], [0.88, 0.52], [0.92, 0.95], [0.88, 1.3], [0.74, 1.55], [0.52, 1.68], [0.42, 1.74], [0.4, 1.9], [0.44, 1.96], [0, 1.96]].map(([x, y]) => new THREE.Vector2(x, y));
  const body = new THREE.Mesh(new THREE.LatheGeometry(profile, 72), glass);
  body.castShadow = true;
  const juiceProfile = [[0, 0.03], [0.48, 0.03], [0.69, 0.18], [0.82, 0.52], [0.86, 0.95], [0.82, 1.3], [0.7, 1.5], [0.5, 1.6], [0, 1.6]].map(([x, y]) => new THREE.Vector2(x, y));
  const juice = new THREE.Mesh(new THREE.LatheGeometry(juiceProfile, 64), liquidMat(0x7A2414, 0x4A1006));
  const ring = mesh(new THREE.TorusGeometry(0.45, 0.04, 12, 64), goldMat, 0, 1.98, 0);
  ring.rotation.x = Math.PI / 2;
  const cap = mesh(new THREE.CylinderGeometry(0.48, 0.5, 0.52, 48), goldMat, 0, 2.3, 0);
  cap.castShadow = true;
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const ridge = mesh(new THREE.BoxGeometry(0.035, 0.5, 0.05), goldMat, Math.cos(a) * 0.49, 2.3, Math.sin(a) * 0.49);
    ridge.rotation.y = -a;
    g.add(ridge);
  }
  const dome = mesh(new THREE.SphereGeometry(0.48, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), goldMat, 0, 2.56, 0);
  dome.scale.y = 0.4;
  const label = mesh(new THREE.PlaneGeometry(0.9, 0.45), new THREE.MeshBasicMaterial({ map: labelKhamrah(), transparent: true }), 0, 1.05, 0.9);
  g.add(body, juice, ring, cap, dome, label);
  return g;
}

function buildCDNIM() {
  const g = new THREE.Group();
  const body = mesh(new RoundedBoxGeometry(1.36, 2.2, 0.78, 5, 0.1), blackGlass, 0, 1.2, 0);
  body.castShadow = true;
  const neck = mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.18, 32), darkMetal, 0, 2.38, 0);
  const cap = mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.7, 48), silverMat, 0, 2.82, 0);
  cap.castShadow = true;
  const capBand = mesh(new THREE.CylinderGeometry(0.365, 0.365, 0.08, 48), darkMetal, 0, 2.52, 0);
  const capTop = mesh(new THREE.CylinderGeometry(0.3, 0.36, 0.06, 48), darkMetal, 0, 3.19, 0);
  const emblem = mesh(new THREE.PlaneGeometry(0.78, 0.78), new THREE.MeshBasicMaterial({ map: labelCDNIM(), transparent: true }), 0, 1.25, 0.412);
  const plate = mesh(new THREE.BoxGeometry(0.9, 0.9, 0.02), new THREE.MeshStandardMaterial({ color: 0x0e0e10, metalness: 0.6, roughness: 0.3 }), 0, 1.25, 0.395);
  g.add(body, neck, cap, capBand, capTop, plate, emblem);
  return g;
}

function buildImagination() {
  const g = new THREE.Group();
  const glass = glassMat(0xf4ffff);
  const body = mesh(new THREE.CylinderGeometry(0.46, 0.46, 1.95, 64), glass, 0, 1.1, 0);
  body.castShadow = true;
  const base = mesh(new THREE.CylinderGeometry(0.46, 0.44, 0.12, 64), glass, 0, 0.06, 0);
  const juice = mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.7, 48), liquidMat(0x7fcdd2, 0x2f8c96), 0, 0.98, 0);
  const shoulder = mesh(new THREE.SphereGeometry(0.46, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), glass, 0, 2.07, 0);
  shoulder.scale.y = 0.35;
  const neck = mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.18, 32), glass, 0, 2.3, 0);
  const collar = mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.08, 32), darkMetal, 0, 2.4, 0);
  const cap = mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.42, 48), new THREE.MeshPhysicalMaterial({ color: 0x0e0e10, metalness: 0.6, roughness: 0.25, clearcoat: 1 }), 0, 2.64, 0);
  cap.castShadow = true;
  const capTop = mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.02, 48), goldMat, 0, 2.86, 0);
  const label = mesh(new THREE.PlaneGeometry(0.74, 0.56), new THREE.MeshBasicMaterial({ map: labelLV(), transparent: true }), 0, 1.15, 0.468);
  g.add(base, body, juice, shoulder, neck, collar, cap, capTop, label);
  return g;
}

function build212() {
  const g = new THREE.Group();
  const glass = glassMat(0xf6fbff);
  const body = mesh(new THREE.CylinderGeometry(0.4, 0.4, 2.1, 64), glass, 0, 1.15, 0);
  body.castShadow = true;
  const base = mesh(new THREE.CylinderGeometry(0.4, 0.38, 0.1, 64), glass, 0, 0.05, 0);
  const juice = mesh(new THREE.CylinderGeometry(0.36, 0.36, 1.9, 48), liquidMat(0x9fb8c8, 0x557389), 0, 1.1, 0);
  const shoulder = mesh(new THREE.SphereGeometry(0.4, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), glass, 0, 2.2, 0);
  shoulder.scale.y = 0.3;
  const neck = mesh(new THREE.CylinderGeometry(0.17, 0.19, 0.16, 32), glass, 0, 2.42, 0);
  const cap = mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.7, 64), silverMat, 0, 2.85, 0);
  cap.castShadow = true;
  const dome = mesh(new THREE.SphereGeometry(0.36, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), silverMat, 0, 3.2, 0);
  dome.scale.y = 0.35;
  const ring = mesh(new THREE.TorusGeometry(0.37, 0.012, 8, 64), darkMetal, 0, 2.5, 0);
  ring.rotation.x = Math.PI / 2;
  const label = mesh(new THREE.PlaneGeometry(0.56, 0.84), new THREE.MeshBasicMaterial({ map: label212(), transparent: true }), 0, 1.3, 0.405);
  g.add(base, body, juice, shoulder, neck, cap, dome, ring, label);
  g.scale.setScalar(0.92);
  return g;
}

function buildAtomizer({ h = 0.7, r = 0.22, liquid = 0xE0A84A, level = 0.85, cap = true, capMat = silverMat } = {}) {
  const g = new THREE.Group();
  const glass = mesh(new THREE.CylinderGeometry(r * 0.94, r, h, 40), glassMat(0xffffff), 0, h / 2, 0);
  glass.castShadow = true;
  const base = mesh(new THREE.CylinderGeometry(r * 0.98, r * 0.98, 0.05, 40), glassMat(0xffffff), 0, 0.025, 0);
  const juiceGeo = new THREE.CylinderGeometry(r * 0.86, r * 0.9, h * 0.9, 32);
  juiceGeo.translate(0, (h * 0.9) / 2, 0);
  const juice = new THREE.Mesh(juiceGeo, liquidMat(liquid, 0x6A3E08));
  juice.position.y = 0.06;
  juice.scale.y = level;
  const collar = mesh(new THREE.CylinderGeometry(r * 0.78, r * 0.84, 0.09, 32), capMat, 0, h + 0.045, 0);
  const sprayer = mesh(new THREE.CylinderGeometry(r * 0.42, r * 0.45, 0.16, 24), capMat, 0, h + 0.17, 0);
  const nozzle = mesh(new THREE.BoxGeometry(r * 0.5, 0.07, r * 0.5), darkMetal, 0, h + 0.25, r * 0.25);
  g.add(glass, base, juice, collar, sprayer, nozzle);
  if (cap) {
    const c = mesh(new THREE.CylinderGeometry(r * 0.92, r * 0.92, 0.32, 32), capMat, 0, h + 0.34, 0);
    c.castShadow = true;
    g.add(c);
  }
  g.userData.juice = juice;
  g.userData.height = h;
  return g;
}

/* ------------------------------------------------------------------ */
/*  Ingredients                                                        */
/* ------------------------------------------------------------------ */
function ingredientApple() {
  const g = new THREE.Group();
  const flesh = new THREE.MeshStandardMaterial({ color: 0xF6EBD2, roughness: 0.55, map: noiseTex('#F6EBD2', '#E2D0AC', 500) });
  const skin = new THREE.MeshPhysicalMaterial({ color: 0xB3202A, roughness: 0.28, clearcoat: 0.8, clearcoatRoughness: 0.2 });
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.08, 32, 1, false, 0, Math.PI), flesh);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.08), flesh);
  face.rotation.y = -Math.PI / 2;
  const peel = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.41, 0.08, 32, 1, true, 0, Math.PI), skin);
  const seedMat = new THREE.MeshStandardMaterial({ color: 0x3a2a1a, roughness: 0.4 });
  const s1 = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 8), seedMat);
  s1.scale.set(1, 0.5, 1.6);
  s1.position.set(0.01, 0.045, 0.09);
  const s2 = s1.clone();
  s2.position.z = -0.09;
  g.add(core, face, peel, s1, s2);
  g.rotation.set(0.3, -0.6, 0.2);
  return g;
}

function ingredientCinnamon() {
  const g = new THREE.Group();
  const bark = new THREE.MeshStandardMaterial({ color: 0x8B4A2A, roughness: 0.9, map: grainLinesTex('#8B4A2A', '#4A2210') });
  const inner = new THREE.MeshStandardMaterial({ color: 0xC89868, roughness: 0.95 });
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.95, 18), bark);
  stick.castShadow = true;
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.956, 18), inner);
  g.add(stick, core);
  g.rotation.set(0.4, 0.2, 0.9);
  return g;
}

function ingredientVanilla() {
  const curve = new THREE.CatmullRomCurve3([V(-0.42, -0.1, 0), V(-0.15, 0.06, 0.03), V(0.15, -0.06, -0.03), V(0.44, 0.08, 0)]);
  const pod = new THREE.Mesh(new THREE.TubeGeometry(curve, 28, 0.045, 10, false), new THREE.MeshPhysicalMaterial({ color: 0x2B1A12, roughness: 0.5, clearcoat: 0.35, map: grainLinesTex('#2B1A12', '#120A06') }));
  const g = new THREE.Group();
  g.add(pod);
  g.rotation.set(0.6, 0.4, 0.3);
  return g;
}

function ingredientDate() {
  const g = new THREE.Group();
  const date = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.34, 6, 16), new THREE.MeshPhysicalMaterial({ color: 0x4A2416, roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.25, map: noiseTex('#4A2416', '#2A1008', 400) }));
  date.scale.set(1, 1, 0.85);
  date.castShadow = true;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.02, 0.14, 8), new THREE.MeshStandardMaterial({ color: 0x6B5A3A, roughness: 0.8 }));
  stem.position.y = 0.32;
  g.add(date, stem);
  g.rotation.set(0.5, 0.3, 0.6);
  return g;
}

function ingredientPraline() {
  const g = new THREE.Group();
  const caramel = new THREE.MeshPhysicalMaterial({ color: 0xB8783A, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.1 });
  const flake = new THREE.MeshStandardMaterial({ color: 0xE0B070, metalness: 0.6, roughness: 0.3 });
  const offsets = [[0, 0, 0, 0.17], [0.16, 0.06, 0.08, 0.12], [-0.14, 0.1, -0.06, 0.11], [0.04, -0.12, -0.1, 0.12], [-0.06, -0.05, 0.15, 0.1]];
  offsets.forEach(([x, y, z, r]) => {
    const s = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), caramel);
    s.position.set(x, y, z);
    s.castShadow = true;
    g.add(s);
  });
  for (let i = 0; i < 5; i++) {
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.01, 0.03), flake);
    f.position.set((Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.4);
    f.rotation.set(Math.random() * 3, Math.random() * 3, 0);
    g.add(f);
  }
  return g;
}

function ingredientCitrus(peel = 0xF2A531) {
  const g = new THREE.Group();
  const pith = new THREE.MeshStandardMaterial({ color: 0xF7F0DC, roughness: 0.7 });
  const rind = new THREE.MeshPhysicalMaterial({ color: peel, roughness: 0.45, clearcoat: 0.4 });
  const seg = new THREE.MeshPhysicalMaterial({ color: C(peel).offsetHSL(0, 0, 0.12), roughness: 0.3, clearcoat: 0.6 });
  const side = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.07, 40, 1, true), rind);
  const top = new THREE.Mesh(new THREE.CircleGeometry(0.36, 40), pith);
  top.rotation.x = -Math.PI / 2;
  top.position.y = 0.036;
  const bottom = top.clone();
  bottom.rotation.x = Math.PI / 2;
  bottom.position.y = -0.036;
  g.add(side, top, bottom);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    [0.04, -0.04].forEach((y) => {
      const w = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.012, 0.07), seg);
      w.position.set(Math.cos(a) * 0.17, y, Math.sin(a) * 0.17);
      w.rotation.y = -a;
      g.add(w);
    });
  }
  g.rotation.set(1.1, 0.3, 0.4);
  return g;
}

function ingredientWood() {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: 0x2A1E16, roughness: 0.95, map: grainLinesTex('#2A1E16', '#120C08') });
  const a = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.8, 0.3), wood);
  a.castShadow = true;
  const b = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.55, 0.22), wood);
  b.position.set(0.22, -0.25, 0.1);
  b.rotation.z = 0.5;
  g.add(a, b);
  g.rotation.set(0.3, 0.5, 0.4);
  return g;
}

function ingredientBerry() {
  const g = new THREE.Group();
  const m = new THREE.MeshPhysicalMaterial({ color: 0x1E1A2E, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.1 });
  [[0, 0, 0, 0.13], [0.14, 0.08, 0.05, 0.1], [-0.1, -0.06, -0.08, 0.11]].forEach(([x, y, z, r]) => {
    const b = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 12), m);
    b.position.set(x, y, z);
    g.add(b);
  });
  return g;
}

function ingredientResin() {
  const g = new THREE.Group();
  const m = new THREE.MeshPhysicalMaterial({ color: 0xD98A2B, roughness: 0.1, clearcoat: 1, emissive: 0x3a1a05, transparent: true, opacity: 0.9 });
  [[0, 0, 0, 0.12], [0.15, -0.05, 0.06, 0.08], [-0.12, 0.07, -0.04, 0.07]].forEach(([x, y, z, r]) => {
    const d = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), m);
    d.scale.y = 1.25;
    d.position.set(x, y, z);
    g.add(d);
  });
  return g;
}

/* ------------------------------------------------------------------ */
/*  Main                                                               */
/* ------------------------------------------------------------------ */
export function createCinematic(canvas, { centered = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = C(0x020203);
  scene.fog = new THREE.FogExp2(0x020203, 0.055);
  scene.environment = studioEnvironment(renderer);

  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  camera.position.set(0, 1.5, 12);

  /* lights */
  const key = new THREE.SpotLight(0xC5A572, 0, 40, 0.62, 0.9, 1);
  key.position.set(3.5, 7, 4.5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.bias = -0.0005;
  key.shadow.intensity = 0.55;
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 30;
  key.target.position.set(0, 1, 0);
  const rim = new THREE.DirectionalLight(0x9FB4D8, 1);
  rim.position.set(-5, 4, -4);
  const fill = new THREE.PointLight(0xC5A572, 0, 20, 1.2);
  fill.position.set(-3, 1.5, 3);
  const amb = new THREE.AmbientLight(0xffffff, 0.1);
  scene.add(key, key.target, rim, fill, amb);

  /* floor + light pool + contact shadow */
  const floor = new THREE.Mesh(new THREE.CircleGeometry(40, 64), new THREE.MeshStandardMaterial({ color: 0x07070a, metalness: 0.7, roughness: 0.42, envMapIntensity: 0.22 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(6, 3), new THREE.MeshBasicMaterial({ map: glowTex(), color: 0xC5A572, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false }));
  glow.rotation.x = -Math.PI / 2;
  glow.position.y = 0.012;
  const contact = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.3), new THREE.MeshBasicMaterial({ map: shadowTex(), transparent: true, opacity: 0.85, depthWrite: false }));
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = 0.016;
  scene.add(floor, glow, contact);

  /* volumetric beam */
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 1.4, 9, 40, 1, true),
    new THREE.ShaderMaterial({
      uniforms: { uColor: { value: C(0xF6DF9E) }, uOpacity: { value: 0 } },
      vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV;
        void main(){ vUv = uv; vec4 wp = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - wp.xyz); gl_Position = projectionMatrix * viewMatrix * wp; }`,
      fragmentShader: `uniform vec3 uColor; uniform float uOpacity; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
        void main(){ float fres = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 1.8); float grad = pow(vUv.y, 1.6) * smoothstep(0.0, 0.18, vUv.y); float streak = 0.85 + 0.15 * sin(vUv.y * 38.0 + vUv.x * 20.0); gl_FragColor = vec4(uColor, uOpacity * grad * (0.3 + 0.7 * fres) * streak); }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    }),
  );
  {
    const from = V(1.8, 6.5, 1.6);
    const dir = V(0, 1.0, 0).sub(from).normalize();
    beam.quaternion.setFromUnitVectors(V(0, -1, 0), dir);
    beam.position.copy(from).add(dir.multiplyScalar(4.5));
  }
  scene.add(beam);

  /* bottles */
  const afnan = buildAfnan();
  const khamrah = buildKhamrah();
  const cdnim = buildCDNIM();
  const imagination = buildImagination();
  const nyc212 = build212();
  /* slot B / slot C carry a second bottle each so the showcase can swap variants in the same lighting */
  const slotB = new THREE.Group();
  slotB.add(khamrah, imagination);
  const slotC = new THREE.Group();
  slotC.add(cdnim, nyc212);
  [afnan, slotB, slotC].forEach((b) => {
    b.visible = false;
    scene.add(b);
  });
  let variantB = 'khamrah';
  let variantC = 'cdnim';
  const applyVariants = () => {
    khamrah.visible = variantB === 'khamrah';
    imagination.visible = variantB === 'imagination';
    cdnim.visible = variantC === 'cdnim';
    nyc212.visible = variantC === '212';
  };
  applyVariants();

  /* ingredients */
  const defsA = [
    { make: ingredientApple, angle: 0.2, radius: 2.4, y: 2.0, z: 0.4, spin: 1.4, float: 0.9, rot: 0.35, s: 1.1 },
    { make: ingredientApple, angle: 2.4, radius: 2.1, y: 0.7, z: -0.6, spin: 1.1, float: 1.2, rot: 0.5, s: 0.9 },
    { make: ingredientApple, angle: 4.3, radius: 2.6, y: 1.5, z: 0.2, spin: 1.6, float: 0.8, rot: 0.3, s: 1.25 },
    { make: ingredientCinnamon, angle: 1.1, radius: 2.0, y: 1.6, z: 0.9, spin: 1.3, float: 1.0, rot: 0.6, s: 1 },
    { make: ingredientCinnamon, angle: 3.3, radius: 2.5, y: 2.3, z: -0.3, spin: 1.0, float: 0.7, rot: 0.5, s: 1.15 },
    { make: ingredientCinnamon, angle: 5.2, radius: 1.9, y: 0.5, z: 0.1, spin: 1.5, float: 1.1, rot: 0.7, s: 0.9 },
    { make: ingredientVanilla, angle: 1.8, radius: 2.3, y: 1.1, z: -0.9, spin: 1.2, float: 0.9, rot: 0.4, s: 1 },
    { make: ingredientVanilla, angle: 4.8, radius: 2.2, y: 2.1, z: 0.7, spin: 1.4, float: 1.3, rot: 0.45, s: 0.95 },
    { make: ingredientResin, angle: 0.8, radius: 1.7, y: 0.9, z: 0.3, spin: 1.6, float: 1.4, rot: 0.3, s: 1 },
    { make: ingredientResin, angle: 3.9, radius: 1.8, y: 1.9, z: -0.5, spin: 1.2, float: 1.1, rot: 0.3, s: 0.8 },
    { make: ingredientResin, angle: 5.6, radius: 2.4, y: 1.2, z: 0.8, spin: 1.5, float: 1.0, rot: 0.3, s: 1.1 },
  ];
  const defsK = [
    { make: ingredientCinnamon, angle: 0.3, radius: 2.2, y: 2.0, z: 0.5, spin: 1.3, float: 0.9, rot: 0.6, s: 1.2 },
    { make: ingredientCinnamon, angle: 2.7, radius: 2.5, y: 0.8, z: -0.4, spin: 1.1, float: 1.2, rot: 0.5, s: 1.05 },
    { make: ingredientCinnamon, angle: 4.6, radius: 2.0, y: 1.7, z: 0.9, spin: 1.5, float: 0.8, rot: 0.7, s: 0.95 },
    { make: ingredientDate, angle: 1.4, radius: 2.3, y: 1.3, z: -0.8, spin: 1.2, float: 1.0, rot: 0.5, s: 1.1 },
    { make: ingredientDate, angle: 3.6, radius: 2.1, y: 2.3, z: 0.4, spin: 1.4, float: 0.9, rot: 0.4, s: 1 },
    { make: ingredientDate, angle: 5.4, radius: 2.4, y: 0.6, z: 0.2, spin: 1.0, float: 1.2, rot: 0.6, s: 0.9 },
    { make: ingredientVanilla, angle: 2.0, radius: 2.2, y: 1.0, z: 0.8, spin: 1.3, float: 1.1, rot: 0.4, s: 1 },
    { make: ingredientVanilla, angle: 4.9, radius: 1.9, y: 2.0, z: -0.6, spin: 1.2, float: 0.9, rot: 0.5, s: 0.9 },
    { make: ingredientPraline, angle: 0.9, radius: 2.0, y: 1.6, z: 0.2, spin: 1.4, float: 1.0, rot: 0.4, s: 1 },
    { make: ingredientPraline, angle: 3.1, radius: 2.6, y: 0.9, z: -0.3, spin: 1.1, float: 1.2, rot: 0.3, s: 0.85 },
    { make: ingredientPraline, angle: 5.8, radius: 2.1, y: 1.9, z: 0.6, spin: 1.5, float: 0.9, rot: 0.4, s: 1.1 },
  ];
  const defsC = [
    { make: () => ingredientCitrus(0xF2A531), angle: 0.4, radius: 2.3, y: 2.1, z: 0.5, spin: 1.4, float: 0.9, rot: 0.5, s: 1.1 },
    { make: () => ingredientCitrus(0xF7E07A), angle: 2.9, radius: 2.0, y: 0.8, z: -0.6, spin: 1.2, float: 1.2, rot: 0.6, s: 0.95 },
    { make: () => ingredientCitrus(0xF2A531), angle: 5.1, radius: 2.5, y: 1.5, z: 0.3, spin: 1.5, float: 1.0, rot: 0.4, s: 1.2 },
    { make: ingredientWood, angle: 1.5, radius: 2.2, y: 1.2, z: 0.7, spin: 1.3, float: 0.8, rot: 0.5, s: 1.1 },
    { make: ingredientWood, angle: 3.8, radius: 2.4, y: 2.2, z: -0.4, spin: 1.1, float: 1.0, rot: 0.6, s: 0.9 },
    { make: ingredientWood, angle: 5.9, radius: 1.9, y: 0.6, z: 0.1, spin: 1.4, float: 1.1, rot: 0.4, s: 1 },
    { make: ingredientBerry, angle: 2.2, radius: 1.9, y: 1.8, z: 0.6, spin: 1.2, float: 1.3, rot: 0.3, s: 1 },
    { make: ingredientBerry, angle: 4.4, radius: 2.3, y: 0.9, z: -0.8, spin: 1.5, float: 0.9, rot: 0.3, s: 0.85 },
  ];
  const buildIngredients = (defs) =>
    defs.map((d, i) => {
      const m = d.make();
      m.scale.setScalar((d.s ?? 1) * 1.3);
      const g = new THREE.Group();
      g.add(m);
      g.visible = false;
      scene.add(g);
      return { g, ...d, phase: i * 1.73 };
    });
  const ingA = buildIngredients(defsA);
  const ingK = buildIngredients(defsK);
  const ingC = buildIngredients(defsC);
  const center = V(0, 0, 0);

  /* golden liquid burst (Khamrah entrance) */
  const burstGroup = new THREE.Group();
  const burstRing = new THREE.Mesh(new THREE.RingGeometry(0.6, 1.0, 80), new THREE.MeshBasicMaterial({ color: 0xFFC070, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  burstRing.rotation.x = -Math.PI / 2;
  burstRing.position.y = 0.03;
  const burstDisc = new THREE.Mesh(new THREE.CircleGeometry(1, 64), new THREE.MeshBasicMaterial({ color: 0xE6A24A, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  burstDisc.rotation.x = -Math.PI / 2;
  burstDisc.position.y = 0.025;
  const burstPts = (() => {
    const n = 260;
    const pos = new Float32Array(n * 3);
    const rand = new Float32Array(n);
    const size = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      pos[i * 3] = 0;
      pos[i * 3 + 1] = 0;
      pos[i * 3 + 2] = 0;
      rand[i] = Math.random();
      size[i] = 6 + Math.random() * 14;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aRand', new THREE.BufferAttribute(rand, 1));
    geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    const mat = new THREE.ShaderMaterial({
      uniforms: { uBurst: { value: 0 }, uTime: { value: 0 }, uPixelRatio: { value: renderer.getPixelRatio() }, uColor: { value: C(0xFFC070) } },
      vertexShader: `attribute float aRand; attribute float aSize; uniform float uBurst; uniform float uTime; uniform float uPixelRatio; varying float vA;
        void main(){ float ang = aRand * 6.2831 + uBurst * 1.6 + uTime * 0.1; float r = 0.5 + uBurst * 3.2 * (0.5 + aRand); vec3 p = vec3(cos(ang) * r, aRand * 0.15 + uBurst * uBurst * 2.4 * (0.25 + aRand * 0.75), sin(ang) * r); vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = min(aSize * uPixelRatio * (160.0 / -mv.z), 26.0 * uPixelRatio); vA = 1.0 - uBurst; }`,
      fragmentShader: `uniform vec3 uColor; varying float vA;
        void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.05, d); a *= a; gl_FragColor = vec4(uColor, a * vA); }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    return new THREE.Points(geo, mat);
  })();
  burstGroup.add(burstRing, burstDisc, burstPts);
  burstGroup.visible = false;
  scene.add(burstGroup);

  /* atmospheric smoke (Club de Nuit) */
  const smokeGroup = new THREE.Group();
  const sTex = smokeTex();
  const smokes = [];
  for (let i = 0; i < 7; i++) {
    const m = new THREE.SpriteMaterial({ map: sTex, color: 0x9FB0C8, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    const s = new THREE.Sprite(m);
    s.position.set((Math.random() - 0.5) * 4, 0.6 + Math.random() * 2.4, -1 - Math.random() * 1.5);
    const sc = 3 + Math.random() * 2.5;
    s.scale.set(sc, sc, 1);
    s.userData = { rot: (Math.random() - 0.5) * 0.08, phase: Math.random() * 6, baseY: s.position.y };
    smokes.push(s);
    smokeGroup.add(s);
  }
  smokeGroup.visible = false;
  scene.add(smokeGroup);

  /* decanting rig */
  const rig = new THREE.Group();
  rig.position.x = -0.75;
  rig.scale.setScalar(0.92);
  const source = buildAfnan({ cap: false });
  source.scale.setScalar(0.72);
  source.position.set(-1.35, 1.45, 0);
  source.rotation.z = -1.05;
  const atom = buildAtomizer({ h: 0.95, r: 0.3, liquid: 0xE0A84A, level: 0.001, cap: false });
  atom.position.set(0.02, 0, 0);
  const streamGeo = new THREE.CylinderGeometry(0.014, 0.024, 1, 14, 1, true);
  streamGeo.translate(0, -0.5, 0);
  const stream = new THREE.Mesh(streamGeo, streamMat);
  stream.visible = false;
  const ripple = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.008, 8, 48), new THREE.MeshBasicMaterial({ color: 0xFFD9A0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  ripple.rotation.x = Math.PI / 2;
  ripple.visible = false;
  rig.add(source, atom);
  /* stream + ripple live in world space so endpoints can be taken from world matrices */
  scene.add(stream, ripple);
  rig.visible = false;
  scene.add(rig);

  /* size range */
  const sizesGroup = new THREE.Group();
  const platform = mesh(new THREE.CylinderGeometry(2.4, 2.4, 0.07, 72), new THREE.MeshStandardMaterial({ color: 0x0a0a0c, metalness: 0.85, roughness: 0.25, envMapIntensity: 0.3 }), 0, -0.035, 0);
  platform.receiveShadow = true;
  sizesGroup.add(platform);
  const sizeSpecs = [
    { ml: 5, h: 0.36, x: -1.5 },
    { ml: 10, h: 0.48, x: -0.5 },
    { ml: 15, h: 0.58, x: 0.5 },
    { ml: 30, h: 0.8, x: 1.5 },
  ];
  const sizeBottles = sizeSpecs.map(({ ml, h, x }) => {
    const holder = new THREE.Group();
    const b = buildAtomizer({ h, r: 0.2, liquid: 0xC98A2E, level: 0.86 });
    b.position.y = 0.07;
    const ring = mesh(new THREE.TorusGeometry(0.24, 0.012, 8, 48), goldMat, 0, 0.08, 0);
    ring.rotation.x = Math.PI / 2;
    const tag = mesh(new THREE.PlaneGeometry(0.46, 0.17), new THREE.MeshBasicMaterial({ map: tagTexture(`${ml} ml`), transparent: true }), 0, 0.17, 0.46);
    holder.add(b, ring, tag);
    holder.position.x = x;
    sizesGroup.add(holder);
    return holder;
  });
  sizesGroup.visible = false;
  scene.add(sizesGroup);

  /* floating particles */
  const particles = (() => {
    const n = 380;
    const pos = new Float32Array(n * 3);
    const phase = new Float32Array(n);
    const size = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 14;
      pos[i * 3 + 1] = Math.random() * 7;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 7 - 1.5;
      phase[i] = Math.random() * Math.PI * 2;
      size[i] = 1.6 + Math.random() * 4.2;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
    geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    const mat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uColor: { value: C(0xC5A572) }, uOpacity: { value: 0.6 }, uPixelRatio: { value: renderer.getPixelRatio() } },
      vertexShader: `attribute float aPhase; attribute float aSize; uniform float uTime; uniform float uPixelRatio; varying float vA;
        void main(){ vec3 p = position; p.y += sin(uTime * 0.25 + aPhase) * 0.35; p.x += cos(uTime * 0.18 + aPhase * 1.7) * 0.22; vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = min(aSize * uPixelRatio * (170.0 / -mv.z), 22.0 * uPixelRatio); vA = 0.2 + 0.8 * (0.5 + 0.5 * sin(uTime * 0.9 + aPhase * 4.0)); }`,
      fragmentShader: `uniform vec3 uColor; uniform float uOpacity; varying float vA;
        void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.05, d); a *= a; gl_FragColor = vec4(uColor, a * vA * uOpacity); }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    return new THREE.Points(geo, mat);
  })();
  scene.add(particles);

  /* ------------------------------------------------------------------ */
  /*  Keyframes                                                          */
  /* ------------------------------------------------------------------ */
  const CAM = [
    { p: 0.0, pos: V(0.3, 1.7, 15.5), tgt: V(-0.9, 1.35, 0), fov: 34 },
    { p: 0.065, pos: V(0.15, 1.45, 10.2), tgt: V(-0.85, 1.3, 0), fov: 34 },
    { p: 0.13, pos: V(0.7, 1.25, 7.4), tgt: V(-0.8, 1.3, 0), fov: 34 },
    { p: 0.2, pos: V(4.8, 2.2, 4.6), tgt: V(0.1, 1.25, 0), fov: 38 },
    { p: 0.2375, pos: V(0.2, 2.4, 7.6), tgt: V(0, 1.3, 0), fov: 38 },
    { p: 0.275, pos: V(-4.4, 2.5, 4.8), tgt: V(-0.1, 1.35, 0), fov: 38 },
    { p: 0.335, pos: V(-3.6, 1.7, 6.6), tgt: V(0.5, 1.3, 0), fov: 34 },
    { p: 0.41, pos: V(3.8, 1.5, 6.4), tgt: V(0.9, 1.25, 0), fov: 34 },
    { p: 0.49, pos: V(2.9, 1.1, 6.4), tgt: V(0.85, 1.3, 0), fov: 34 },
    { p: 0.565, pos: V(-3.8, 0.6, 5.8), tgt: V(-0.85, 1.5, 0), fov: 34 },
    { p: 0.64, pos: V(2.7, 0.7, 6.0), tgt: V(-0.8, 1.55, 0), fov: 34 },
    { p: 0.7, pos: V(1.5, 1.4, 6.8), tgt: V(-0.3, 1.3, 0), fov: 34 },
    { p: 0.775, pos: V(0.4, 1.5, 6.8), tgt: V(0.45, 1.35, 0), fov: 34 },
    { p: 0.84, pos: V(-0.7, 1.4, 6.4), tgt: V(0.4, 1.3, 0), fov: 34 },
    { p: 0.905, pos: V(0, 1.2, 7.4), tgt: V(0, 0.62, 0), fov: 34 },
    { p: 1.0, pos: V(0, 1.4, 8.2), tgt: V(0, 0.7, 0), fov: 34 },
  ];

  const ENV = [
    { p: 0.0, bg: C(0x020203), key: C(0xE8C56A), keyI: 6, rim: C(0x9FB4D8), rimI: 1.8, amb: 0.07, fog: 0.055, part: C(0xE8C56A), keyPos: V(3.5, 7, 4.5), glow: 0.2, fillI: 1, fillPos: V(-3.5, 3.2, 2.5) },
    { p: 0.065, bg: C(0x040406), key: C(0xE8C56A), keyI: 11, rim: C(0x9FB4D8), rimI: 1.4, amb: 0.08, fog: 0.05, part: C(0xC5A572), keyPos: V(3.5, 7, 4.5), glow: 0.4, fillI: 1.5, fillPos: V(-3.5, 3.2, 2.5) },
    { p: 0.15, bg: C(0x070A12), key: C(0xE8C56A), keyI: 12, rim: C(0xC9CDD2), rimI: 1.8, amb: 0.12, fog: 0.045, part: C(0xF0D58A), keyPos: V(3.5, 7, 4.5), glow: 0.45, fillI: 2, fillPos: V(-3.5, 3.2, 2.5) },
    { p: 0.3, bg: C(0x070A12), key: C(0xE8C56A), keyI: 12, rim: C(0xC9CDD2), rimI: 1.8, amb: 0.12, fog: 0.045, part: C(0xF0D58A), keyPos: V(3.5, 7, 4.5), glow: 0.45, fillI: 2, fillPos: V(-3.5, 3.2, 2.5) },
    { p: 0.4, bg: C(0x170902), key: C(0xFFB870), keyI: 15, rim: C(0xFFD9A0), rimI: 1.6, amb: 0.16, fog: 0.06, part: C(0xFFC080), keyPos: V(4, 5.5, 3), glow: 0.75, fillI: 3, fillPos: V(3.5, 3, 2.5) },
    { p: 0.5, bg: C(0x170902), key: C(0xFFB870), keyI: 15, rim: C(0xFFD9A0), rimI: 1.6, amb: 0.16, fog: 0.06, part: C(0xFFC080), keyPos: V(4, 5.5, 3), glow: 0.75, fillI: 3, fillPos: V(3.5, 3, 2.5) },
    { p: 0.58, bg: C(0x040507), key: C(0xF2F4F7), keyI: 13, rim: C(0x8FB0FF), rimI: 2.4, amb: 0.07, fog: 0.075, part: C(0xC9CDD2), keyPos: V(-5, 3.5, 1.5), glow: 0.25, fillI: 0.8, fillPos: V(-3.5, 3.2, 2.5) },
    { p: 0.68, bg: C(0x040507), key: C(0xF2F4F7), keyI: 13, rim: C(0x8FB0FF), rimI: 2.4, amb: 0.07, fog: 0.075, part: C(0xC9CDD2), keyPos: V(-5, 3.5, 1.5), glow: 0.25, fillI: 0.8, fillPos: V(-3.5, 3.2, 2.5) },
    { p: 0.76, bg: C(0x110803), key: C(0xFFC98A), keyI: 15, rim: C(0xC5A572), rimI: 1.2, amb: 0.14, fog: 0.05, part: C(0xFFD090), keyPos: V(2, 5, 3), glow: 0.6, fillI: 2.5, fillPos: V(1.8, 2.6, 2.4) },
    { p: 0.86, bg: C(0x08090C), key: C(0xEEDFB8), keyI: 12, rim: C(0xC9CDD2), rimI: 1.6, amb: 0.14, fog: 0.045, part: C(0xE8D9BE), keyPos: V(2, 6, 5), glow: 0.5, fillI: 2, fillPos: V(2.5, 3, 3) },
    { p: 1.0, bg: C(0x08090C), key: C(0xEEDFB8), keyI: 12, rim: C(0xC9CDD2), rimI: 1.6, amb: 0.14, fog: 0.045, part: C(0xE8D9BE), keyPos: V(2, 6, 5), glow: 0.5, fillI: 2, fillPos: V(2.5, 3, 3) },
  ];

  const catmull = (p0, p1, p2, p3, t, out) => {
    const t2 = t * t;
    const t3 = t2 * t;
    return out.set(
      0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
      0.5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
      0.5 * (2 * p1.z + (-p0.z + p2.z) * t + (2 * p0.z - 5 * p1.z + 4 * p2.z - p3.z) * t2 + (-p0.z + 3 * p1.z - 3 * p2.z + p3.z) * t3),
    );
  };

  const camState = { pos: V(0, 0, 0), tgt: V(0, 0, 0), fov: 34 };
  function sampleCam(p) {
    let i = 0;
    while (i < CAM.length - 2 && p > CAM[i + 1].p) i++;
    const k0 = CAM[i];
    const k1 = CAM[i + 1];
    const t = clamp((p - k0.p) / (k1.p - k0.p), 0, 1);
    const km = CAM[Math.max(i - 1, 0)];
    const kp = CAM[Math.min(i + 2, CAM.length - 1)];
    catmull(km.pos, k0.pos, k1.pos, kp.pos, t, camState.pos);
    catmull(km.tgt, k0.tgt, k1.tgt, kp.tgt, t, camState.tgt);
    camState.fov = lerp(k0.fov, k1.fov, ease(t));
    return camState;
  }

  const envState = { bg: C(0), key: C(0), rim: C(0), part: C(0), keyPos: V(0, 0, 0), fillPos: V(0, 0, 0), keyI: 0, rimI: 0, amb: 0, fog: 0, glow: 0, fillI: 0 };
  function sampleEnv(p) {
    let i = 0;
    while (i < ENV.length - 2 && p > ENV[i + 1].p) i++;
    const a = ENV[i];
    const b = ENV[i + 1];
    const t = ease(clamp((p - a.p) / (b.p - a.p), 0, 1));
    for (const f in envState) {
      const va = a[f];
      const vb = b[f];
      if (va && va.isColor) envState[f].lerpColors(va, vb, t);
      else if (va && va.isVector3) envState[f].lerpVectors(va, vb, t);
      else envState[f] = lerp(va, vb, t);
    }
    return envState;
  }

  /* ------------------------------------------------------------------ */
  /*  Post-processing                                                    */
  /* ------------------------------------------------------------------ */
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.32, 0.6, 1.0);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uGrain: { value: 0.045 }, uVignette: { value: 0.75 }, uCA: { value: 0.9 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime; uniform vec2 uRes; uniform float uGrain; uniform float uVignette; uniform float uCA; varying vec2 vUv;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){
        vec2 d = vUv - 0.5; float r2 = dot(d, d);
        vec2 off = d * r2 * 0.012 * uCA;
        vec4 col; col.r = texture2D(tDiffuse, vUv + off).r; col.g = texture2D(tDiffuse, vUv).g; col.b = texture2D(tDiffuse, vUv - off).b; col.a = 1.0;
        float v = smoothstep(0.9, 0.2, length(d) * 1.25);
        col.rgb *= mix(1.0, v, uVignette);
        float g = hash(vUv * uRes * 0.5 + fract(uTime * 7.0) * 100.0) - 0.5;
        col.rgb += g * uGrain;
        gl_FragColor = col;
      }`,
  });
  composer.addPass(grade);

  /* ------------------------------------------------------------------ */
  /*  Resize                                                             */
  /* ------------------------------------------------------------------ */
  let narrow = false;
  function resize() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    narrow = w / h < 0.9;
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    grade.uniforms.uRes.value.set(w, h);
    const pr = renderer.getPixelRatio();
    particles.material.uniforms.uPixelRatio.value = pr;
    burstPts.material.uniforms.uPixelRatio.value = pr;
    sizesGroup.scale.setScalar(narrow ? 0.62 : 1);
    rig.scale.setScalar(narrow ? 0.75 : 0.92);
  }
  window.addEventListener('resize', resize);
  resize();

  /* ------------------------------------------------------------------ */
  /*  Scroll + mouse                                                     */
  /* ------------------------------------------------------------------ */
  let target = 0;
  let progress = 0;
  let rate = 7.5;
  let userRot = 0;
  let visible = true;
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  window.addEventListener('pointermove', (e) => {
    mouse.x = (e.clientX / window.innerWidth - 0.5) * 2;
    mouse.y = (e.clientY / window.innerHeight - 0.5) * 2;
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([en]) => (visible = en.isIntersecting), { threshold: 0 }).observe(canvas);
  }

  const listeners = new Set();
  const tmpA = V(0, 0, 0);
  const tmpB = V(0, 0, 0);
  const lookAt = V(0, 0, 0);
  const dir = V(0, 0, 0);

  function updateIngredients(list, p, a, b, t) {
    list.forEach((it, i) => {
      const e = ease(win(p, a + i * 0.012, a + i * 0.012 + 0.085));
      const x = ease(win(p, b - 0.035, b + 0.005));
      it.g.visible = e > 0.001 && x < 0.999;
      if (!it.g.visible) return;
      const ang = it.angle + (p - a) * it.spin + t * 0.1;
      const r = it.radius * (0.15 + 0.85 * e) * (1 - 0.45 * x);
      it.g.position.set(Math.cos(ang) * r, it.y + Math.sin(t * it.float + it.phase) * 0.12 * e - (1 - e) * 0.6, Math.sin(ang) * r * 0.75 + it.z);
      it.g.rotation.set(t * it.rot * 0.3 + it.phase, t * it.rot + ang * 0.5, Math.sin(t * 0.3 + it.phase) * 0.2);
      it.g.scale.setScalar((0.3 + 0.7 * e) * (1 - 0.3 * x));
    });
  }

  /* ------------------------------------------------------------------ */
  /*  Timeline                                                           */
  /* ------------------------------------------------------------------ */
  function update(p, t) {
    /* camera */
    const cam = sampleCam(p);
    const shift = centered ? 0 : narrow ? 0.3 : 1;
    const zMul = (narrow ? 1.28 : 1) * (centered ? 1.4 : 1);
    camera.position.set(cam.pos.x + mouse.sx * 0.18, cam.pos.y - mouse.sy * 0.12, cam.pos.z * zMul);
    lookAt.set(cam.tgt.x * shift + mouse.sx * 0.2, cam.tgt.y - mouse.sy * 0.1, cam.tgt.z);
    camera.lookAt(lookAt);
    camera.fov = cam.fov;
    camera.updateProjectionMatrix();

    /* environment */
    const env = sampleEnv(p);
    scene.background.copy(env.bg);
    scene.fog.color.copy(env.bg);
    scene.fog.density = env.fog;
    key.color.copy(env.key);
    key.intensity = env.keyI;
    key.position.copy(env.keyPos);
    rim.color.copy(env.rim);
    rim.intensity = env.rimI;
    amb.intensity = env.amb;
    fill.intensity = env.fillI;
    fill.color.copy(env.key);
    fill.position.copy(env.fillPos);
    particles.material.uniforms.uColor.value.copy(env.part);
    particles.material.uniforms.uTime.value = t;
    particles.material.uniforms.uOpacity.value = p > 0.7 && p < 0.86 ? 0.35 : 0.6;
    glow.material.color.copy(env.key);
    burstPts.material.uniforms.uTime.value = t;

    /* Scene 01 — beam + Afnan entrance */
    const beamA = ease(win(p, -0.02, 0.015)) * (1 - ease(win(p, 0.1, 0.17)));
    beam.visible = beamA > 0.001;
    beam.material.uniforms.uOpacity.value = beamA * (0.3 + 0.05 * Math.sin(t * 2.3)) * (0.5 + 0.5 * ease(win(p, 0.09, 0.15)));

    /* the photo card owns scene 01; the 3D bottle takes over as the card fades */
    const aIn = easeOut(win(p, 0.09, 0.15));
    const aOut = ease(win(p, 0.3, 0.37));
    afnan.visible = p > 0.085 && p < 0.385;
    afnan.position.set(-7.5 * aOut, -0.4 * (1 - aIn) + Math.sin(t * 0.9) * 0.025 * aIn, 0);
    afnan.rotation.set(0, -0.55 + p * 3.4 + t * 0.06 + userRot, -0.14 * aOut);
    afnan.scale.setScalar((0.9 + 0.1 * aIn) * (1 - 0.12 * aOut));
    updateIngredients(ingA, p, 0.155, 0.31, t);

    /* Scene 03 — Khamrah */
    const kIn = easeOut(win(p, 0.3, 0.38));
    const kOut = ease(win(p, 0.5, 0.57));
    slotB.visible = p > 0.295 && p < 0.58;
    slotB.position.set(7.5 * kOut, -3.2 * (1 - kIn) + Math.sin(t * 0.8) * 0.025, 0);
    slotB.rotation.set(0, 0.5 + (p - 0.3) * 4 + t * 0.05 + userRot, 0.22 * kOut);
    slotB.scale.setScalar(0.86 + 0.14 * kIn);
    const b = win(p, 0.305, 0.41);
    burstGroup.visible = b > 0 && b < 1;
    burstRing.scale.setScalar(1 + 7 * easeOut(b));
    burstRing.material.opacity = (1 - b) * 0.9;
    burstDisc.scale.setScalar(0.2 + 3.8 * easeOut(b));
    burstDisc.material.opacity = (1 - b) * 0.5;
    burstPts.material.uniforms.uBurst.value = b;
    updateIngredients(ingK, p, 0.365, 0.5, t);
    if (variantB !== 'khamrah') ingK.forEach((it) => (it.g.visible = false));

    /* Scene 04 — Club de Nuit */
    const cIn = easeOut(win(p, 0.52, 0.6));
    const cOut = ease(win(p, 0.68, 0.75));
    slotC.visible = p > 0.515 && p < 0.76;
    slotC.position.set(-7.5 * cOut, -3.2 * (1 - cIn) + Math.sin(t * 0.7) * 0.025, 0);
    slotC.rotation.set(0, -0.4 + (p - 0.52) * 3 + t * 0.04 + userRot, 0.12 * cOut);
    slotC.scale.setScalar(0.86 + 0.14 * cIn);
    const sm = ease(win(p, 0.53, 0.61)) * (1 - ease(win(p, 0.68, 0.73)));
    smokeGroup.visible = sm > 0.001;
    smokes.forEach((s, i) => {
      s.material.opacity = (0.1 + 0.06 * Math.sin(t * 0.5 + s.userData.phase)) * sm;
      s.material.rotation = t * s.userData.rot;
      s.position.y = s.userData.baseY + Math.sin(t * 0.3 + i) * 0.08;
    });
    updateIngredients(ingC, p, 0.575, 0.69, t);

    /* Scene 05 — decanting */
    const rIn = easeOut(win(p, 0.7, 0.76));
    const rOut = ease(win(p, 0.85, 0.89));
    rig.visible = p > 0.695 && p < 0.9;
    rig.position.y = -2.6 * (1 - rIn) - 3.2 * rOut;
    const pour = ease(win(p, 0.755, 0.79));
    const stop = 1 - ease(win(p, 0.84, 0.86));
    const level = ease(win(p, 0.765, 0.85));
    const juice = atom.userData.juice;
    juice.scale.y = Math.max(0.001, level);
    rig.updateMatrixWorld(true);
    source.userData.mouth.getWorldPosition(tmpA);
    tmpB.set(0, 0.06 + 0.95 * 0.9 * level, 0);
    atom.localToWorld(tmpB);
    stream.visible = rig.visible && pour > 0.001 && stop > 0.001;
    if (stream.visible) {
      dir.copy(tmpB).sub(tmpA);
      const len = dir.length();
      dir.normalize();
      stream.position.copy(tmpA);
      stream.quaternion.setFromUnitVectors(V(0, -1, 0), dir);
      stream.scale.set(1 + 0.25 * Math.sin(t * 30), len * stop, 1 + 0.25 * Math.cos(t * 27));
      ripple.visible = true;
      ripple.position.set(tmpB.x, tmpB.y + 0.005, tmpB.z);
      const ph = (t * 1.4) % 1;
      ripple.scale.setScalar(0.6 + ph * 2.4);
      ripple.material.opacity = (1 - ph) * 0.8 * stop;
    } else ripple.visible = false;

    /* Scene 06 — sizes */
    sizesGroup.visible = p > 0.855;
    if (sizesGroup.visible) {
      sizesGroup.rotation.y = Math.sin(t * 0.22) * 0.14;
      sizeBottles.forEach((s, i) => {
        const e = easeOut(win(p, 0.865 + i * 0.018, 0.935 + i * 0.018));
        s.position.y = -1.6 * (1 - e);
        s.scale.setScalar(0.7 + 0.3 * e);
      });
    }

    /* light pool + contact shadow follow the hero object */
    let hx = 0;
    let hOn = 1;
    if (p < 0.34) hx = afnan.position.x;
    else if (p < 0.54) hx = slotB.position.x;
    else if (p < 0.72) hx = slotC.position.x;
    else if (p < 0.86) {
      hx = atom.position.x + rig.position.x;
      hOn = 0.6;
    } else hOn = 0;
    glow.position.x = hx;
    glow.material.opacity = env.glow * hOn * 0.7 * (0.85 + 0.15 * Math.sin(t * 1.3));
    contact.position.x = hx;
    contact.material.opacity = 0.85 * hOn;
    contact.scale.setScalar(p > 0.7 && p < 0.86 ? 0.7 : 1);

    grade.uniforms.uTime.value = t;
  }

  /* ------------------------------------------------------------------ */
  /*  Loop                                                               */
  /* ------------------------------------------------------------------ */
  let last = performance.now();
  let resolveReady;
  const ready = new Promise((r) => (resolveReady = r));
  let first = true;
  let compiled = false;
  /* warm every shader (including hidden objects) off the main thread so scrolling never hitches */
  const compilePromise = renderer.compileAsync ? renderer.compileAsync(scene, camera) : Promise.resolve();
  compilePromise.then(() => (compiled = true), () => (compiled = true));

  /* adaptive quality: step down if the device cannot hold ~30fps */
  let quality = 2;
  let acc = 0;
  let frames = 0;
  function applyQuality() {
    const pr = quality === 2 ? Math.min(window.devicePixelRatio || 1, 1.5) : quality === 1 ? Math.min(window.devicePixelRatio || 1, 1) : 0.6;
    renderer.setPixelRatio(pr);
    composer.setPixelRatio(pr);
    bloom.enabled = quality > 0;
    resize();
  }

  renderer.setAnimationLoop((now) => {
    const raw = (now - last) / 1000;
    const dt = Math.min(0.05, raw);
    last = now;
    mouse.sx += (mouse.x - mouse.sx) * 0.05;
    mouse.sy += (mouse.y - mouse.sy) * 0.05;
    progress += (target - progress) * (1 - Math.exp(-dt * rate));
    if (Math.abs(target - progress) < 0.00005) progress = target;
    if (!visible && !first) return;
    update(progress, now / 1000);
    if (!compiled) return;
    composer.render();
    listeners.forEach((fn) => fn(progress));
    if (first) {
      first = false;
      resolveReady();
    }
    if (quality > 0 && frames < 120) {
      acc += raw;
      frames++;
      if (frames === 30 || frames === 90) {
        const avg = acc / frames;
        if (avg > 0.085) quality = 0;
        else if (avg > 0.04 && quality === 2) quality = 1;
        else return;
        applyQuality();
      }
    }
  });

  return {
    ready,
    setProgress(p, smoothing = 7.5) {
      target = clamp(p, 0, 1);
      rate = smoothing;
    },
    /* showcase mode: glide to a preset (0.13 = 9 PM, 0.45 = Khamrah, 0.62 = Club de Nuit) */
    setPreset(p) {
      this.setProgress(p, 2.2);
    },
    rotateBy(delta) {
      userRot += delta;
    },
    setVariant(slot, name) {
      if (slot === 'b') variantB = name;
      else variantC = name;
      applyVariants();
    },
    getProgress: () => progress,
    onFrame(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    resize,
    dispose() {
      renderer.setAnimationLoop(null);
      renderer.dispose();
    },
  };
}
