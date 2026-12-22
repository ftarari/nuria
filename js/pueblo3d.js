// Vista 3D del pueblo: una maqueta con la sierra, olivares, dehesa y el pueblo que va creciendo.
// Gestos: un dedo arrastra el terreno, dos dedos acercan, giran e inclinan; tocar elige una casilla o un edificio.
// Para que vaya fluido con el pueblo lleno: los edificios iguales se dibujan de una vez (InstancedMesh), lo que
// queda fuera de la pantalla no se dibuja, y de lejos se usan modelos sencillos (ver «Edificios por lotes»).
import * as THREE from './lib/three.min.js';
import { model, modelKey, Builder, olive, oak, pine, bush, PAL } from './pueblo-modelos.js';
import { wheel, cabin } from './pueblo-modelos2.js';
import { N, CELL, STREETS, byId, dims, cells } from './pueblo-datos.js';

const HALF = (N * CELL) / 2, RIM = 17.6, BASE = -2.1; // medio lado del terreno edificable y radio de la maqueta
const DEG = Math.PI / 180, PI2 = Math.PI * 2;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const cellX = (x) => (x + 0.5) * CELL - HALF;                      // centro de una casilla
const toCell = (v) => Math.floor((v + HALF) / CELL);

// ---------------- Ruido para el paisaje ----------------
const hash2 = (x, z, s) => { let h = (Math.imul(x, 374761393) + Math.imul(z, 668265263) + Math.imul(s, 1442695041)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function vnoise(x, z, s) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  return lerp(lerp(hash2(xi, zi, s), hash2(xi + 1, zi, s), u), lerp(hash2(xi, zi + 1, s), hash2(xi + 1, zi + 1, s), u), v);
}
const fbm = (x, z, s) => vnoise(x, z, s) * 0.55 + vnoise(x * 2.03, z * 2.03, s + 1) * 0.3 + vnoise(x * 4.1, z * 4.1, s + 2) * 0.15;
// Veredas que llegan al pueblo; empiezan donde acaban los caminos de entrada (casilla 24 abajo y casilla 21 a la derecha)
const PATH = [[0.25, 11.6], [0.35, 13], [1.4, 14.4], [1.1, 16.2], [2.4, 18.2]];
const PATH2 = [[11.6, -1.25], [13, -1.4], [14.4, -0.7], [16.2, -1.4], [18.2, -0.9]];
const POND = { x: -14.7, z: 5.6, r: 1.25 };
function segDist(x, z, P) {
  let best = 1e9;
  for (let i = 0; i < P.length - 1; i++) {
    const [ax, az] = P[i], [bx, bz] = P[i + 1], dx = bx - ax, dz = bz - az;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1);
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
}
const pathDist = (x, z) => Math.min(segDist(x, z, PATH), segDist(x, z, PATH2));
const outside = (x, z) => Math.max(Math.abs(x), Math.abs(z)) - HALF; // distancia al borde del terreno edificable
const rimAt = (a) => RIM / Math.pow(Math.pow(Math.abs(Math.cos(a)), 4) + Math.pow(Math.abs(Math.sin(a)), 4), 0.25); // cuadrado de esquinas redondas
function sierraF(x, z) {
  const ang = Math.atan2(x, -z);
  const sec = Math.exp(-(ang * ang) / (2 * 0.62 * 0.62)) + 0.6 * Math.exp(-((ang + 1.3) ** 2) / (2 * 0.4 * 0.4));
  return smooth(0.5, 3.9, outside(x, z)) * Math.min(1, sec);
}
function height(x, z) {
  const f = smooth(0.35, 3.4, outside(x, z));
  if (f <= 0) return 0;
  let h = (fbm(x * 0.3, z * 0.3, 3) - 0.42) * 1.9 * f;
  const sf = sierraF(x, z);
  if (sf > 0) { const rn = 1 - Math.abs(vnoise(x * 0.42, z * 0.42, 9) * 2 - 1); h += sf * (1.8 + 3.6 * rn * rn + 1.0 * fbm(x * 0.9, z * 0.9, 11)); }
  const pd = pathDist(x, z);
  if (pd < 0.7) h = lerp(h * 0.45, h, smooth(0.15, 0.7, pd));
  const dp = Math.hypot(x - POND.x, z - POND.z);
  if (dp < POND.r + 0.7) h = lerp(-0.12, h, smooth(POND.r - 0.1, POND.r + 0.7, dp));
  return h;
}
const oliveZone = (x, z) => outside(x, z) > 0.7 && fbm(x * 0.2 + 5, z * 0.2 - 3, 21) > 0.5 && sierraF(x, z) < 0.25 && pathDist(x, z) > 0.45 && Math.hypot(x - POND.x, z - POND.z) > POND.r + 0.5;

// ---------------- Luz según la hora ----------------
const LIGHTS = {
  manana: { sky: 0xFFF5E4, gnd: 0xB8A486, hemi: 1.55, sun: 0xFFE6C4, sunI: 2.35, az: 72, el: 30, bg: ['#F6EFDF', '#E3E9E4'], fog: 0xF1EDE0, glow: 0x3E4A53, lamp: 0 },
  tarde: { sky: 0xFFF8EE, gnd: 0xBBA686, hemi: 1.6, sun: 0xFFF2DE, sunI: 2.55, az: 18, el: 50, bg: ['#F7F2E7', '#EAE6D6'], fog: 0xF2EEE3, glow: 0x3E4A53, lamp: 0 },
  atardecer: { sky: 0xFFE9D4, gnd: 0xA99A86, hemi: 1.45, sun: 0xFFC690, sunI: 2.35, az: -62, el: 15, bg: ['#F6E3CF', '#EBCFC0'], fog: 0xF1DFD0, glow: 0xFFC56C, lamp: 0.65 },
  noche: { sky: 0xB4C3E6, gnd: 0x5B6380, hemi: 1.45, sun: 0xCFDAF7, sunI: 1.25, az: -28, el: 46, bg: ['#22325A', '#3D5180'], fog: 0x34466E, glow: 0xFFC768, lamp: 1 },
};
export const LIGHT_NAMES = { auto: 'Luz según la hora', manana: 'Mañana', tarde: 'Mediodía', atardecer: 'Atardecer', noche: 'Noche' };
function sunTimes(d = new Date()) {
  const doy = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5);
  const c = Math.cos((2 * Math.PI * (doy - 172)) / 365);
  return { rise: 7.6 - 0.65 * c, set: 19.85 + 1.85 * c };
}
function lightAt(mode, d = new Date()) {
  if (mode && mode !== 'auto' && LIGHTS[mode]) return LIGHTS[mode];
  const h = d.getHours() + d.getMinutes() / 60, { rise, set } = sunTimes(d);
  const K = [[0, 'noche'], [rise - 0.9, 'noche'], [rise + 0.6, 'manana'], [rise + 2.6, 'tarde'], [set - 2.2, 'tarde'], [set - 0.1, 'atardecer'], [set + 1.1, 'noche'], [24, 'noche']];
  for (let i = 0; i < K.length - 1; i++) if (h >= K[i][0] && h < K[i + 1][0]) return mixLight(LIGHTS[K[i][1]], LIGHTS[K[i + 1][1]], smooth(K[i][0], K[i + 1][0], h));
  return LIGHTS.noche;
}
const _ca = new THREE.Color(), _cb = new THREE.Color();
const mixHex = (a, b, t) => _ca.set(a).lerp(_cb.set(b), t).getHex();
const mixCss = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
function mixLight(A, B, t) {
  const o = {};
  for (const k of Object.keys(A)) {
    if (k === 'bg') o.bg = [mixCss(A.bg[0], B.bg[0], t), mixCss(A.bg[1], B.bg[1], t)];
    else if (['sky', 'gnd', 'sun', 'fog', 'glow'].includes(k)) o[k] = mixHex(A[k], B[k], t);
    else if (k === 'az') { let d = B.az - A.az; o.az = A.az + d * t; }
    else o[k] = lerp(A[k], B[k], t);
  }
  return o;
}

// ---------------- Texturas pequeñas hechas a mano ----------------
function canvasTex(size, draw) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const haloTex = () => canvasTex(64, (g, s) => { const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); r.addColorStop(0, 'rgba(255,230,170,1)'); r.addColorStop(0.25, 'rgba(255,205,120,.55)'); r.addColorStop(1, 'rgba(255,190,100,0)'); g.fillStyle = r; g.fillRect(0, 0, s, s); });
const shadowTex = () => canvasTex(128, (g, s) => { const r = g.createRadialGradient(s / 2, s / 2, s * 0.18, s / 2, s / 2, s / 2); r.addColorStop(0, 'rgba(70,52,30,.32)'); r.addColorStop(0.55, 'rgba(70,52,30,.14)'); r.addColorStop(1, 'rgba(70,52,30,0)'); g.fillStyle = r; g.fillRect(0, 0, s, s); });
const coinTex = () => canvasTex(64, (g, s) => {
  g.beginPath(); g.arc(32, 32, 28, 0, Math.PI * 2); g.fillStyle = '#C9CED4'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#8F979E'; g.stroke();
  g.beginPath(); g.arc(32, 32, 19, 0, Math.PI * 2); g.lineWidth = 2.5; g.strokeStyle = '#A2A9B0'; g.stroke();
  g.beginPath(); g.arc(25, 24, 6, 0, Math.PI * 2); g.fillStyle = 'rgba(255,255,255,.7)'; g.fill();
});

// ---------------- Paisaje (maqueta) ----------------
function buildLand() {
  const group = new THREE.Group();
  const G = 44, K = G * 4, J = 13, S = HALF + 0.35; // cuadro central y coronas hasta el borde
  const P = [], C = [], col = new THREE.Color();
  const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), nn = new THREE.Vector3();
  const tri = (a, b, c) => {
    e1.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); e2.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]); nn.crossVectors(e1, e2);
    if (nn.y < 0) { const t = b; b = c; c = t; nn.negate(); }
    nn.normalize();
    const cx = (a[0] + b[0] + c[0]) / 3, cy = (a[1] + b[1] + c[1]) / 3, cz = (a[2] + b[2] + c[2]) / 3;
    groundColor(col, cx, cy, cz, nn.y);
    const f = 1 + (hash2(Math.round(cx * 50), Math.round(cz * 50), 77) - 0.5) * 0.06;
    for (const v of [a, b, c]) { P.push(v[0], v[1], v[2]); C.push(col.r * f, col.g * f, col.b * f); }
  };
  // terreno edificable: llano
  const g = [];
  for (let i = 0; i <= G; i++) { const row = []; for (let k = 0; k <= G; k++) { let x = -S + (2 * S * k) / G, z = -S + (2 * S * i) / G; if (i && k && i < G && k < G) { x += (hash2(i, k, 5) - 0.5) * 0.3; z += (hash2(i, k, 6) - 0.5) * 0.3; } row.push([x, 0, z]); } g.push(row); }
  for (let i = 0; i < G; i++) for (let k = 0; k < G; k++) { const a = g[i][k], b = g[i][k + 1], c = g[i + 1][k], d = g[i + 1][k + 1]; if (hash2(i, k, 8) < 0.5) { tri(a, c, d); tri(a, d, b); } else { tri(a, c, b); tri(b, c, d); } }
  // coronas: del borde del cuadro al borde de la maqueta
  const ring = [[]];
  for (let k = 0; k < K; k++) { const s = Math.floor(k / G), q = k % G; ring[0].push(s === 0 ? g[0][q] : s === 1 ? g[q][G] : s === 2 ? g[G][G - q] : g[G - q][0]); }
  for (let j = 1; j <= J; j++) {
    const row = [];
    for (let k = 0; k < K; k++) {
      const [bx, , bz] = ring[0][k], a = Math.atan2(bz, bx), r = rimAt(a), t = Math.pow(j / J, 0.92);
      let x = lerp(bx, Math.cos(a) * r, t), z = lerp(bz, Math.sin(a) * r, t);
      if (j < J) { x += (hash2(j, k, 5) - 0.5) * 0.2; z += (hash2(j, k, 6) - 0.5) * 0.2; }
      row.push([x, height(x, z), z]);
    }
    ring.push(row);
  }
  for (let j = 0; j < J; j++) for (let k = 0; k < K; k++) { const k2 = (k + 1) % K, a = ring[j][k], b = ring[j][k2], c = ring[j + 1][k], d = ring[j + 1][k2]; if ((j + k) % 2) { tri(a, c, d); tri(a, d, b); } else { tri(a, c, b); tri(b, c, d); } }
  const terrain = mesh(P, C, landMat); terrain.receiveShadow = true; group.add(terrain);
  // canto de la maqueta (estratos de tierra) y base
  const SP = [], SC = [], bands = [0x6F5844, 0xBFA27C, 0xA3866A];
  for (let k = 0; k < K; k++) {
    const q = ring[J][k], p = ring[J][(k + 1) % K], ys = (h) => [h, h - 0.2, Math.min(h - 0.25, -0.95), BASE], A = ys(p[1]), B = ys(q[1]);
    for (let s = 0; s < 3; s++) {
      col.set(bands[s]); const f = 1 + (hash2(k, s, 3) - 0.5) * 0.06;
      const quad = [[p[0], A[s], p[2]], [q[0], B[s], q[2]], [q[0], B[s + 1], q[2]], [p[0], A[s + 1], p[2]]];
      for (const i of [0, 1, 2, 0, 2, 3]) { const v = quad[i]; SP.push(v[0], v[1], v[2]); SC.push(col.r * f, col.g * f, col.b * f); }
    }
  }
  const rim = mesh(SP, SC, landMat); rim.material = rimMat; group.add(rim);
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(RIM * 3.4, RIM * 3.4), new THREE.MeshBasicMaterial({ map: shadowTex(), transparent: true, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2; sh.position.y = BASE - 0.4; sh.renderOrder = -1; group.add(sh);
  const pond = new THREE.Mesh(new THREE.CircleGeometry(POND.r + 0.25, 20), new THREE.MeshLambertMaterial({ color: 0x79AFC0, transparent: true, opacity: 0.92 }));
  pond.rotation.x = -Math.PI / 2; pond.position.set(POND.x, -0.06, POND.z); pond.receiveShadow = true; group.add(pond);
  group.add(buildTrees());
  return group;
}
function groundColor(col, x, y, z, ny) {
  const out = outside(x, z);
  if (out < 0.2) { const n = fbm(x * 0.45, z * 0.45, 61); return col.set(n > 0.62 ? 0xB6BD80 : n > 0.5 ? 0xADBA7C : n > 0.38 ? 0xA5B474 : 0x9DAF6D); }
  const dp = Math.hypot(x - POND.x, z - POND.z);
  if (dp < POND.r + 0.35) return col.set(dp < POND.r + 0.1 ? 0x8C9B6E : 0xA6AE7C);
  const pd = pathDist(x, z);
  if (pd < 0.3) return col.set(0xD9C79F);
  const sf = sierraF(x, z), slope = 1 - ny;
  if (y > 4.9 || (slope > 0.62 && y > 2.4)) return col.set(fbm(x, z, 31) > 0.5 ? 0xA9A08F : 0x9C9483);
  if (sf > 0.3 && y > 0.7) { const n = fbm(x * 0.8, z * 0.8, 41); return col.set(n > 0.6 ? 0x7C9762 : n > 0.45 ? 0x6E8A57 : 0x617D4E); }
  if (oliveZone(x, z)) return col.set(fbm(x * 1.5, z * 1.5, 51) > 0.5 ? 0xC6A57A : 0xBE9D71);
  const n = fbm(x * 0.7, z * 0.7, 61);
  return col.set(n > 0.62 ? 0xB3B97A : n > 0.45 ? 0xA3B472 : 0x96AA69);
}
function mesh(P, C, mat) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.computeVertexNormals(); g.computeBoundingSphere();
  return new THREE.Mesh(g, mat);
}
const treeGeo = (fn, s, seed = 11) => { const b = new Builder(seed, true); fn(b, 0, 0, s); return b.build().geo; };
const _up = new THREE.Vector3(0, 1, 0);
function scatter(geo, list, shadow = true) { // list: [x, y, z, escala, giro]
  const im = new THREE.InstancedMesh(geo, cityMat, Math.max(1, list.length)), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3();
  list.forEach(([x, y, z, sc, ry], i) => { q.setFromAxisAngle(_up, ry); im.setMatrixAt(i, m4.compose(p.set(x, y, z), q, s.set(sc, sc, sc))); });
  im.count = list.length; im.castShadow = shadow; im.receiveShadow = true; im.computeBoundingSphere();
  return im;
}
function buildTrees() {
  const g = new THREE.Group(), L = { olive: [], oak: [], pine: [], bush: [] };
  const ok = (x, z) => Math.hypot(x, z) < rimAt(Math.atan2(z, x)) - 0.45 && outside(x, z) > 0.55 && pathDist(x, z) > 0.45 && Math.hypot(x - POND.x, z - POND.z) > POND.r + 0.45;
  const add = (k, x, z, s, r) => L[k].push([x, height(x, z) - 0.02, z, s, r]);
  const ca = Math.cos(0.35), sa = Math.sin(0.35);
  for (let i = -34; i <= 34; i++) for (let k = -34; k <= 34; k++) {
    const u = i * 0.66, v = k * 0.66, x = u * ca - v * sa, z = u * sa + v * ca;
    if (ok(x, z) && oliveZone(x, z)) add('olive', x, z, 0.85 + hash2(i, k, 1) * 0.25, hash2(i, k, 2) * 6.28);
  }
  let seed = 1; const rnd = () => hash2(seed++, 17, 99), far = (l, x, z, d) => !l.some((o) => Math.hypot(o[0] - x, o[2] - z) < d);
  const any = () => [(rnd() * 2 - 1) * 20.5, (rnd() * 2 - 1) * 20.5];
  for (let n = 0; n < 2500 && L.oak.length < 56; n++) { const [x, z] = any(); if (ok(x, z) && !oliveZone(x, z) && sierraF(x, z) < 0.3 && fbm(x * 0.25, z * 0.25, 71) > 0.42 && far(L.oak, x, z, 0.85)) add('oak', x, z, 1 + rnd() * 0.5, rnd() * 6.28); }
  for (let n = 0; n < 3500 && L.pine.length < 95; n++) { const [x, z] = any(); if (!ok(x, z) || sierraF(x, z) < 0.35) continue; const y = height(x, z); if (y < 4.3 && y > 0.6 && far(L.pine, x, z, 0.6)) add('pine', x, z, 1 + rnd() * 0.5, rnd() * 6.28); }
  for (let n = 0; n < 4000 && L.bush.length < 230; n++) { const [x, z] = any(); if (ok(x, z) && !oliveZone(x, z) && (sierraF(x, z) > 0.3 || rnd() < 0.3)) add('bush', x, z, 1.4 + rnd() * 1.6, rnd() * 6.28); }
  const geos = { olive: treeGeo(olive, 1.1), oak: treeGeo(oak, 1.3), pine: treeGeo(pine, 1.4), bush: treeGeo((b, x, z, s) => bush(b, x, z, s * 1.3, 0x63804B), 1) };
  for (const [k, list] of Object.entries(L)) if (list.length) g.add(scatter(geos[k], list, k !== 'bush'));
  return g;
}
// Monte dentro del terreno edificable: solo adorna, y se quita solo donde se construye
function wildSpots() {
  const L = { oak: [], bush: [], rock: [], flor: [] };
  for (let n = 0; n < 520; n++) {
    const x = Math.floor(hash2(n, 1, 501) * N), y = Math.floor(hash2(n, 2, 502) * N), q = fbm(x * 0.13, y * 0.13, 505), k = hash2(n, 3, 503);
    if (q < 0.4 && k < 0.75) continue;
    const kind = k < 0.12 ? 'oak' : k < 0.5 ? 'bush' : k < 0.62 ? 'rock' : 'flor';
    L[kind].push({ i: y * N + x, m: [cellX(x) + (hash2(n, 4, 5) - 0.5) * 0.2, 0, cellX(y) + (hash2(n, 5, 5) - 0.5) * 0.2, 0.85 + hash2(n, 6, 5) * 0.5, hash2(n, 7, 5) * 6.28] });
  }
  return L;
}
const wildGeo = {
  oak: () => treeGeo(oak, 1.05, 5), bush: () => treeGeo((b, x, z, s) => bush(b, x, z, s, 0x6E8A4E), 1.7),
  rock: () => { const b = new Builder(4, true); b.ico(0.07, 0, 0.03, 0, 0xA9A08F, { sy: 0.6, jit: 0.1, keep: true }); b.ico(0.045, 0.08, 0.02, 0.04, 0x9C9483, { sy: 0.7, keep: true }); return b.build().geo; },
  flor: () => { const b = new Builder(4, true); [[0, 0, 0xE0B03C], [0.09, 0.04, 0xF4EFE6], [-0.05, 0.09, 0xC9333C], [0.03, -0.09, 0xE0B03C]].forEach(([x, z, c]) => { b.cone(0.035, 0.05, 4, x, 0, z, 0x7F9A52, { noao: true, keep: true }); b.ico(0.017, x, 0.06, z, c, { noao: true, keep: true }); }); return b.build().geo; },
};

// ---------------- Calles ----------------
// Una sola malla con todas las casillas de calle. list: [[x, y, tipo]]; at(x, y) dice qué hay en una casilla (o null)
const ST = { camino: { y: 0.009, n: 2, c: [0xD9C79F, 0xD0BC90], j: 0.05 }, calle: { y: 0.013, n: 3, c: [0xC9BB9C, 0xBDAC8A], j: 0.08, curb: 0xE4DDCF }, paseo: { y: 0.015, n: 2, c: [0xEADFC8, 0xDCCBA8], j: 0.03, curb: 0xBDA983 }, carretera: { y: 0.013, n: 1, c: [0x66676A, 0x66676A], j: 0.05, curb: 0xBDB8AC } };
function streetMesh(list, at) {
  const P = [], C = [], col = new THREE.Color();
  const q4 = (x0, z0, x1, z1, y, c, f = 1) => { col.set(c); for (const v of [[x0, z0], [x0, z1], [x1, z1], [x0, z0], [x1, z1], [x1, z0]]) { P.push(v[0], y, v[1]); C.push(col.r * f, col.g * f, col.b * f); } };
  const wall = (ax, az, bx, bz, y, c) => { col.set(c); for (const v of [[ax, y, az], [ax, 0, az], [bx, 0, bz], [ax, y, az], [bx, 0, bz], [bx, y, bz]]) { P.push(...v); C.push(col.r * 0.86, col.g * 0.86, col.b * 0.86); } };
  const box = (x0, z0, x1, z1, y, c) => { q4(x0, z0, x1, z1, y, c); wall(x0, z1, x1, z1, y, c); wall(x1, z0, x0, z0, y, c); wall(x1, z1, x1, z0, y, c); wall(x0, z0, x0, z1, y, c); };
  for (const [x, y, k] of list) {
    const s = ST[k], x0 = cellX(x) - CELL / 2, z0 = cellX(y) - CELL / 2, x1 = x0 + CELL, z1 = z0 + CELL, W = 0.05, H = 0.03;
    const n = at(x, y - 1), S = at(x, y + 1), e = at(x + 1, y), w = at(x - 1, y);
    const i0 = !s.curb && !w ? 0.05 : 0, i1 = !s.curb && !e ? 0.05 : 0, j0 = !s.curb && !n ? 0.05 : 0, j1 = !s.curb && !S ? 0.05 : 0;
    const xa = x0 + i0, xb = x1 - i1, za = z0 + j0, zb = z1 - j1;
    for (let a = 0; a < s.n; a++) for (let b = 0; b < s.n; b++) q4(lerp(xa, xb, a / s.n), lerp(za, zb, b / s.n), lerp(xa, xb, (a + 1) / s.n), lerp(za, zb, (b + 1) / s.n), s.y, s.c[(x * s.n + a + y * s.n + b) % 2], 1 + (hash2(x * 5 + a, y * 5 + b, 12) - 0.5) * 2 * s.j);
    if (k === 'carretera') { const ns = n === k || S === k, ew = e === k || w === k, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2; if (ns && !ew) q4(mx - 0.012, mz - 0.13, mx + 0.012, mz + 0.13, s.y + 0.003, 0xEDE9DF); else if (ew && !ns) q4(mx - 0.13, mz - 0.012, mx + 0.13, mz + 0.012, s.y + 0.003, 0xEDE9DF); }
    if (!s.curb) continue;
    if (!n) box(x0, z0, x1, z0 + W, H, s.curb); if (!S) box(x0, z1 - W, x1, z1, H, s.curb);
    if (!w) box(x0, z0, x0 + W, z1, H, s.curb); if (!e) box(x1 - W, z0, x1, z1, H, s.curb);
    if (n && w && !at(x - 1, y - 1)) box(x0, z0, x0 + W, z0 + W, H, s.curb); if (n && e && !at(x + 1, y - 1)) box(x1 - W, z0, x1, z0 + W, H, s.curb);
    if (S && w && !at(x - 1, y + 1)) box(x0, z1 - W, x0 + W, z1, H, s.curb); if (S && e && !at(x + 1, y + 1)) box(x1 - W, z1 - W, x1, z1, H, s.curb);
  }
  const m = mesh(P, C, landMat); m.receiveShadow = true; return m;
}
// Líneas de la retícula (solo se ven al construir)
function gridMesh() {
  const P = []; const q = (x0, z0, x1, z1) => { for (const v of [[x0, z0], [x0, z1], [x1, z1], [x0, z0], [x1, z1], [x1, z0]]) P.push(v[0], 0, v[1]); };
  for (let i = 0; i <= N; i++) { const p = i * CELL - HALF, t = i % 4 === 0 ? 0.013 : 0.007; q(p - t, -HALF, p + t, HALF); q(-HALF, p - t, HALF, p + t); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0, depthWrite: false, fog: false }));
  m.position.y = 0.022; m.visible = false; m.renderOrder = 1; return m;
}

// ---------------- Materiales compartidos ----------------
// cityMat: el color de los modelos viene como raíz cuadrada (más precisión en 8 bits) y su alfa 0 marca
// lo que brilla: cristales y faroles, que toman el color de la hora del día.
let cityMat, landMat, rimMat, ghostMat, smokeMat;
const uGlow = { value: new THREE.Color(0x3E4A53) }, uTint = { value: new THREE.Color(0xFFFFFF) };
function cityShader(mat, tint) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uGlow = uGlow; if (tint) sh.uniforms.uTint = uTint;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vGlow;').replace('#include <color_vertex>', '#include <color_vertex>\n\tvGlow = 1.0 - color.a; vColor.rgb *= vColor.rgb; vColor.a = 1.0;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uGlow; varying float vGlow;' + (tint ? ' uniform vec3 uTint;' : '')).replace('#include <opaque_fragment>', 'outgoingLight = mix( outgoingLight, uGlow, vGlow );' + (tint ? ' outgoingLight *= uTint;' : '') + '\n\t#include <opaque_fragment>');
  };
  mat.customProgramCacheKey = () => (tint ? 'pueblo-ghost' : 'pueblo');
  return mat;
}
function makeMaterials() {
  cityMat = cityShader(new THREE.MeshLambertMaterial({ vertexColors: true }), false);
  ghostMat = cityShader(new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.85, depthWrite: true }), true);
  landMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  rimMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  smokeMat = new THREE.MeshLambertMaterial({ color: 0xF4F2EE, transparent: true, opacity: 0.6, depthWrite: false });
}

// Figuras pequeñas: vecinos, cigüeñas, nubes, pájaros
function personGeo(shirt, legs, hair) {
  const b = new Builder(3);
  b.box(0.026, 0.05, 0.02, 0, 0, 0, legs, { noao: true });
  b.box(0.036, 0.05, 0.026, 0, 0.05, 0, shirt, { noao: true });
  b.ico(0.017, 0, 0.118, 0, 0xE2B791, { noao: true });
  b.ico(0.017, 0, 0.127, -0.004, hair, { noao: true, sy: 0.6 });
  return b.build().geo;
}
function storkGeo() {
  const b = new Builder(5);
  b.ico(0.035, 0, 0.06, 0, 0xF7F6F2, { sx: 0.8, sz: 1.5, noao: true });
  b.cbox(0.052, 0.012, 0.05, 0, 0.068, -0.02, 0x222222, { noao: true });
  b.cyl(0.007, 0.009, 0.05, 4, 0, 0.07, 0.035, 0xF7F6F2, { rx: -0.5, noao: true });
  b.ico(0.014, 0, 0.11, 0.05, 0xF7F6F2, { noao: true });
  b.cone(0.005, 0.05, 4, 0, 0.1, 0.07, 0xD2512E, { rx: Math.PI / 2 + 0.3, noao: true });
  for (const s of [-1, 1]) b.cyl(0.003, 0.003, 0.04, 3, s * 0.01, 0.0, 0, 0xD2512E, { noao: true });
  return b.build().geo;
}
function wingGeo(color = 0xF7F6F2, tip = 0x222222) {
  const b = new Builder(6);
  b.cbox(0.11, 0.006, 0.05, 0.055, 0, 0, color, { noao: true });
  b.cbox(0.045, 0.007, 0.05, 0.12, 0, -0.002, tip, { noao: true });
  return b.build().geo;
}
function dogGeo() {
  const b = new Builder(8), c = 0x8A5A32;
  b.box(0.022, 0.02, 0.055, 0, 0.022, 0, c, { noao: true }); b.box(0.02, 0.02, 0.024, 0, 0.038, 0.034, c, { noao: true }); b.box(0.006, 0.02, 0.006, 0, 0.038, -0.028, c, { noao: true, rx: -0.5 });
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.box(0.006, 0.024, 0.006, x * 0.008, 0, z * 0.02, 0x5E3C22, { noao: true });
  return b.build().geo;
}
function donkeyGeo() {
  const b = new Builder(9), c = 0x8C8478;
  b.box(0.045, 0.05, 0.12, 0, 0.06, 0, c, { noao: true }); b.box(0.03, 0.06, 0.03, 0, 0.09, 0.06, c, { noao: true, rx: 0.4 }); b.box(0.03, 0.03, 0.06, 0, 0.14, 0.09, 0x756D62, { noao: true });
  for (const x of [-1, 1]) { b.box(0.007, 0.035, 0.01, x * 0.01, 0.165, 0.07, c, { noao: true }); b.box(0.035, 0.045, 0.06, x * 0.036, 0.062, -0.005, 0xB9893F, { noao: true }); for (const z of [-1, 1]) b.box(0.012, 0.065, 0.012, x * 0.014, 0, z * 0.045, 0x5E574D, { noao: true }); }
  return b.build().geo;
}
function carGeo(col) {
  const b = new Builder(10);
  b.box(0.1, 0.04, 0.21, 0, 0.022, 0, col, { noao: true }); b.box(0.088, 0.04, 0.11, 0, 0.062, -0.01, 0x46545E, { noao: true }); b.box(0.084, 0.008, 0.095, 0, 0.1, -0.01, col, { noao: true });
  for (const x of [-1, 1]) { b.cbox(0.02, 0.014, 0.004, x * 0.034, 0.045, 0.106, 0, { glow: true }); for (const z of [-1, 1]) b.cyl(0.02, 0.02, 0.018, 8, x * 0.046, 0.02, z * 0.063, 0x2A2A2C, { rz: Math.PI / 2, center: true, noao: true }); }
  return b.build().geo;
}
function cloudGeo(seed) {
  const b = new Builder(seed);
  const n = 4 + (seed % 3);
  for (let i = 0; i < n; i++) b.ico(0.5 + b.rand() * 0.45, (i - n / 2) * 0.55 + b.rand() * 0.2, b.rand() * 0.25, (b.rand() - 0.5) * 0.6, 0xFFFFFF, { det: 1, sy: 0.55, noao: true });
  return b.build().geo;
}

// =====================================================================
// Vista
// =====================================================================
const thumbCache = new Map(); // miniaturas del catálogo (se guardan entre visitas)
let R3 = null; // renderizador compartido entre visitas (se vuelve a crear si el móvil pierde el contexto)
// Escalones de calidad: resolución máxima, triángulos con detalle por imagen y tamaño del mapa de sombras
const QUALITY = [{ pr: 2, hi: 230000, sm: 2048 }, { pr: 1.6, hi: 130000, sm: 2048 }, { pr: 1.25, hi: 70000, sm: 1024 }, { pr: 1, hi: 25000, sm: 1024 }];

export function webglOK() {
  try { const c = document.createElement('canvas'); return !!c.getContext('webgl2'); } catch (e) { return false; }
}

export function createView(host, opts = {}) {
  if (!cityMat) makeMaterials();
  const reduce = !!opts.reduceMotion;
  if (!R3 || R3.lost) {
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
    renderer.setClearColor(0x000000, 0);
    R3 = { renderer, lost: false, q: clamp(opts.quality | 0, 0, QUALITY.length - 1), tiny: new THREE.WebGLRenderTarget(2, 2) };
    renderer.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); R3.lost = true; }, false);
  }
  const renderer = R3.renderer, canvas = renderer.domElement;
  canvas.className = 'pv-canvas';
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Tu pueblo en 3D. Un dedo mueve el terreno; dos dedos acercan y giran.');
  host.append(canvas);

  // ---------- escena ----------
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xF2EEE3, 30, 80);
  const hemi = new THREE.HemisphereLight(0xFFF8EE, 0xBBA686, 1.6);
  const sun = new THREE.DirectionalLight(0xFFF2DE, 2.5);
  sun.castShadow = true;
  sun.shadow.bias = -0.0004; sun.shadow.radius = 1.6;
  scene.add(hemi, sun, sun.target);
  const land = buildLand(); scene.add(land);
  const gridM = gridMesh(); scene.add(gridM);
  const town = new THREE.Group(); scene.add(town);
  const fx = new THREE.Group(); scene.add(fx);

  // ---------- cámara ----------
  const camera = new THREE.PerspectiveCamera(40, 1, 0.5, 260);
  const HOME = { x: 0, z: 0, az: 0.62, el: 0.72, dist: 0 };
  const cur = { x: 0, z: 0, az: 0.62, el: 0.72, dist: 24 }, goal = { ...cur };
  let size = { w: 1, h: 1 }, inset = 0, insetGoal = 0, baseFov = 40, framed = false, lift = 0;
  const hfov = () => 2 * Math.atan(Math.tan((baseFov * DEG) / 2) * (size.w / size.h));
  const maxDist = () => clamp(21 / Math.tan(hfov() / 2), 42, 100);
  const MIN_DIST = 1.7;
  // Encuadre inicial: lo construido, sin acercarse demasiado
  function frameTown() {
    let x0 = 99, x1 = -99, z0 = 99, z1 = -99;
    for (const r of recs) { x0 = Math.min(x0, r.x - r.w / 2); x1 = Math.max(x1, r.x + r.w / 2); z0 = Math.min(z0, r.z - r.d / 2); z1 = Math.max(z1, r.z + r.d / 2); }
    if (!recs.length) { x0 = z0 = -2; x1 = z1 = 2; }
    const ext = Math.max(x1 - x0, z1 - z0, 3);
    HOME.x = (x0 + x1) / 2; HOME.z = (z0 + z1) / 2 + 0.3;
    HOME.dist = clamp((ext * 0.62 + 1.1) / Math.tan(hfov() / 2), 9, maxDist() * 0.8);
  }
  function applyProjection() {
    const { w, h } = size, s = inset / 2, aspect = w / h;
    baseFov = clamp((2 * Math.atan(Math.tan(19 * DEG) / aspect)) / DEG, 28, 58);
    if (s > 0.5) {
      const H = h + 2 * s;
      camera.aspect = w / H; camera.fov = (2 * Math.atan((Math.tan((baseFov * DEG) / 2) * H) / h)) / DEG;
      camera.setViewOffset(w, H, 0, 2 * s, w, h);
    } else { camera.clearViewOffset(); camera.aspect = aspect; camera.fov = baseFov; }
    camera.updateProjectionMatrix();
  }
  // Suelo o tejado que hay bajo un punto, para que la cámara no se meta dentro
  function floorAt(x, z) {
    let y = height(x, z);
    if (Math.abs(x) < HALF + 0.5 && Math.abs(z) < HALF + 0.5) for (const r of recs) if (Math.abs(x - r.x) < r.w / 2 + 0.12 && Math.abs(z - r.z) < r.d / 2 + 0.12) y = Math.max(y, r.h);
    return y;
  }
  function placeCamera(dt = 0) {
    const ce = Math.cos(cur.el), px = cur.x + cur.dist * ce * Math.sin(cur.az), pz = cur.z + cur.dist * ce * Math.cos(cur.az), py = cur.dist * Math.sin(cur.el);
    const want = Math.max(0, floorAt(px, pz) + 0.22 - py); // sube suavemente para pasar por encima
    lift = dt ? lerp(lift, want, 1 - Math.exp(-dt * 9)) : want;
    camera.position.set(px, py + lift, pz);
    camera.lookAt(cur.x, 0.2, cur.z);
    const near = clamp(cur.dist * 0.06, 0.06, 1.2);
    if (Math.abs(near - camera.near) > near * 0.12) { camera.near = near; camera.updateProjectionMatrix(); }
    camera.updateMatrixWorld();
    scene.fog.near = cur.dist * 1.2 + 6; scene.fog.far = cur.dist * 2.6 + 40;
    return Math.abs(lift - want) > 0.004;
  }
  function clampGoal() {
    goal.dist = clamp(goal.dist, MIN_DIST, maxDist());
    goal.el = clamp(goal.el, lerp(0.14, 0.34, smooth(3, 30, goal.dist)), 1.45);
    const lim = lerp(HALF + 0.6, 3.5, smooth(26, maxDist(), goal.dist));
    goal.x = clamp(goal.x, -lim, lim); goal.z = clamp(goal.z, -lim, lim);
  }
  // Punto del suelo que se ve en (px, py) con la cámara en el estado s (null si apunta al cielo)
  function groundAt(cx, cy, s = goal) {
    const r = rect, H = size.h + inset, tv = Math.tan((camera.fov * DEG) / 2), th = tv * camera.aspect;
    const nx = ((cx - r.left) / r.width) * 2 - 1, ny = 1 - (2 * (((cy - r.top) / r.height) * size.h + inset)) / H;
    const ce = Math.cos(s.el), P = [s.x + s.dist * ce * Math.sin(s.az), s.dist * Math.sin(s.el), s.z + s.dist * ce * Math.cos(s.az)];
    let fx1 = s.x - P[0], fy1 = 0.2 - P[1], fz1 = s.z - P[2]; const l = Math.hypot(fx1, fy1, fz1); fx1 /= l; fy1 /= l; fz1 /= l;
    let rx = -fz1, rz = fx1; const rl = Math.hypot(rx, rz) || 1; rx /= rl; rz /= rl; // derecha = f × arriba
    const ux = -rz * fy1, uy = rz * fx1 - rx * fz1, uz = rx * fy1; // arriba = derecha × f
    const a = nx * th, b = ny * tv, dx = fx1 + rx * a + ux * b, dy = fy1 + uy * b, dz = fz1 + rz * a + uz * b;
    if (dy > -0.04) return null;
    const t = -P[1] / dy; if (t > s.dist * 4 + 10) return null;
    return [P[0] + dx * t, P[2] + dz * t];
  }
  let rect = { left: 0, top: 0, width: 1, height: 1 };
  function resize() {
    const r = host.getBoundingClientRect(); rect = r;
    size = { w: Math.max(1, Math.round(r.width)), h: Math.max(1, Math.round(r.height)) };
    applyQuality(); applyProjection();
    if (!framed && ready) firstFrame();
    dirty = true; binDirty = true;
  }
  function firstFrame() { framed = true; frameTown(); Object.assign(cur, { x: HOME.x, z: HOME.z, dist: HOME.dist }); Object.assign(goal, cur); placeCamera(); }

  // ---------- estado del pueblo ----------
  let T = null, map = new Int16Array(N * N), recs = [], ready = false, pop = 0;
  const anims = [];
  let dirty = true, shadowsDirty = true, binDirty = true;
  const at = (x, y) => { if (x < 0 || y < 0 || x >= N || y >= N) return null; const c = map[y * N + x]; return c < 0 ? STREETS[-c - 1] : c > 0 && T.objs[c - 1].b === 'plaza' ? 'plaza' : null; };
  const recKey = (o) => `${o.b}:${o.x},${o.y}:${o.r}:${o.v || 0}:${o.m || 0}`;
  // Los modelos detallados se construyen poco a poco, cuando hacen falta; mientras, se ve el sencillo
  const fine = new Map(); let want = [];
  const hiOf = (r) => { let m = fine.get(r.id); if (!m) { m = model(r.o.b, r.o.v || 0, !!r.o.m); fine.set(r.id, m); } return m; };
  function refine(ms) {
    if (!want.length) return false;
    const t = performance.now(); do hiOf(want.shift()); while (want.length && performance.now() - t < ms);
    binDirty = dirty = true; if (!want.length) shadowsDirty = true;
    return true;
  }
  function makeRec(o, k) {
    const [w, d] = dims(byId[o.b], o.r, !!o.m), lo = model(o.b, o.v || 0, !!o.m, true), rec = { key: recKey(o), id: modelKey(o.b, o.v || 0, !!o.m), o, k, x: (o.x + w / 2) * CELL - HALF, z: (o.y + d / 2) * CELL - HALF, w: w * CELL, d: d * CELL, h: lo.h + 0.06, lo, rad: Math.max(lo.r, lo.h / 2 + 0.2) + 0.03, a: (o.r * Math.PI) / 2, m: new THREE.Matrix4(), mesh: null, hide: false };
    rec.m.makeRotationY(rec.a).setPosition(rec.x, 0, rec.z);
    return rec;
  }
  const soloMesh = (rec) => { const me = new THREE.Mesh(hiOf(rec).geo, cityMat); me.position.set(rec.x, 0, rec.z); me.rotation.y = rec.a; me.castShadow = me.receiveShadow = true; town.add(me); return me; };
  // t: pueblo guardado · anim: anima lo que cambia · turned: índice del edificio que se acaba de girar
  function setTown(t, { anim = false, turned = -1 } = {}) {
    T = t; map = cells(t); pop = opts.population ? opts.population() : 0;
    const old = new Map(recs.map((r) => [r.key, r])), next = [];
    t.objs.forEach((o, k) => {
      const key = recKey(o), had = old.get(key);
      if (had) { old.delete(key); had.o = o; had.k = k; had.hide = false; next.push(had); return; }
      const rec = makeRec(o, k); next.push(rec);
      if (!anim || reduce) return;
      rec.mesh = soloMesh(rec);
      if (k === turned) { rec.mesh.rotation.y = rec.a - Math.PI / 2; anims.push({ t: 0, d: 0.4, obj: rec.mesh, kind: 'rotate', from: rec.a - Math.PI / 2, to: rec.a, rec }); }
      else { rec.mesh.scale.set(0.9, 0.01, 0.9); anims.push({ t: 0, d: 0.6, obj: rec.mesh, kind: 'build', rec }); dust(rec); }
    });
    for (const r of old.values()) {
      if (r.mesh) { town.remove(r.mesh); for (let i = anims.length - 1; i >= 0; i--) if (anims[i].rec === r) anims.splice(i, 1); r.mesh = null; }
      if (anim && !reduce && turned < 0) anims.push({ t: 0, d: 0.28, obj: soloMesh(r), kind: 'remove' });
    }
    recs = next; ready = true;
    rebuildStreets(); rebuildWild(); rebuildProps(); rebuildWalkers();
    if (!framed && size.w > 1) firstFrame();
    shadowsDirty = dirty = binDirty = true;
  }
  let streetM = null, streetSig = '';
  function rebuildStreets() {
    const list = []; for (const k of STREETS) for (const i of T.st[k] || []) list.push([i % N, Math.floor(i / N), k]);
    const sig = list.map((c) => c.join()).join(';') + '|' + T.objs.filter((o) => o.b === 'plaza').map(recKey).join();
    if (sig === streetSig) return; streetSig = sig;
    if (streetM) { scene.remove(streetM); streetM.geometry.dispose(); streetM = null; }
    if (list.length) { streetM = streetMesh(list, at); scene.add(streetM); }
  }
  const wild = wildSpots(), wildM = {};
  for (const k of Object.keys(wild)) { wildM[k] = scatter(wildGeo[k](), wild[k].map((s) => s.m), k !== 'flor'); wildM[k].computeBoundingSphere(); scene.add(wildM[k]); }
  function rebuildWild(extra = null) {
    const q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3();
    for (const k of Object.keys(wild)) { let n = 0; for (const w of wild[k]) { if (map[w.i] || (extra && extra.has(w.i))) continue; const [x, y, z, sc, ry] = w.m; wildM[k].setMatrixAt(n++, m4.compose(p.set(x, y, z), q.setFromAxisAngle(_up, ry), s.setScalar(sc))); } wildM[k].count = n; wildM[k].instanceMatrix.needsUpdate = true; }
  }
  const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), pv = new THREE.Vector3(), sv = new THREE.Vector3();

  // ---------- Edificios por lotes ----------
  // Un lote por modelo y nivel de detalle. bin() reparte los edificios: descarta los que no se ven,
  // da el modelo detallado a los más cercanos hasta gastar el presupuesto y el sencillo a los demás.
  const batches = new Map();
  function put(rec, lite) {
    const key = rec.id + (lite ? ':l' : ''); let b = batches.get(key);
    if (!b) { b = { m: lite ? rec.lo : hiOf(rec), im: null, cap: 0, n: 0 }; batches.set(key, b); }
    if (b.n >= b.cap) {
      const cap = Math.max(4, b.cap * 2), im = new THREE.InstancedMesh(b.m.geo, cityMat, cap);
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; im.matrixAutoUpdate = false;
      if (b.im) { im.instanceMatrix.array.set(b.im.instanceMatrix.array); town.remove(b.im); b.im.dispose(); }
      b.im = im; b.cap = cap; town.add(im);
    }
    b.im.setMatrixAt(b.n++, rec.m);
  }
  const startBins = () => { for (const b of batches.values()) b.n = 0; };
  const endBins = () => { for (const b of batches.values()) if (b.im) { b.im.count = b.n; b.im.visible = b.n > 0; b.im.instanceMatrix.needsUpdate = true; } };
  const binned = { x: 1e9, z: 0, az: 0, el: 0, dist: 1, inset: 0 };
  let binStats = { hi: 0, lo: 0, hidden: 0 };
  function bin(cam, budget = QUALITY[R3.q].hi, margin = 0.35) {
    const V = cam.matrixWorldInverse.elements, tv = Math.tan((cam.fov * DEG) / 2) * (cam.view && cam.view.enabled ? cam.view.height / cam.view.fullHeight : 1), off = cam.view && cam.view.enabled ? cam.view.offsetY / cam.view.fullHeight : 0;
    const TV = Math.tan((cam.fov * DEG) / 2), th = TV * cam.aspect, kh = Math.hypot(1, th), kv = Math.hypot(1, TV), top = TV * (1 - 2 * off), px = size.h / (2 * tv); // px: píxeles por unidad a distancia 1
    const vis = [];
    startBins();
    for (const r of recs) {
      if (r.hide || r.mesh) continue;
      const cy = r.h / 2, x = V[0] * r.x + V[4] * cy + V[8] * r.z + V[12], y = V[1] * r.x + V[5] * cy + V[9] * r.z + V[13], z = -(V[2] * r.x + V[6] * cy + V[10] * r.z + V[14]);
      const R = r.rad + margin * (1 + z * 0.12);
      if (z < -R || Math.abs(x) - z * th > R * kh || y - z * top > R * kv || -y - z * TV > R * kv) continue;
      if ((r.rad / Math.max(z, 0.1)) * px < 1.3) continue;
      vis.push([Math.max(0.1, z), r]);
    }
    vis.sort((a, b) => a[0] - b[0]);
    let left = budget; const far = clamp(px * 0.02, 12, 30); // más lejos, los detalles miden menos de un píxel
    binStats = { hi: 0, lo: 0, hidden: recs.length - vis.length };
    want = []; const asked = new Set();
    for (const [d, r] of vis) {
      const m = d < far && left > 0 ? fine.get(r.id) : null, hi = m && left > m.tris;
      if (hi) { left -= m.tris; binStats.hi++; } else { binStats.lo++; if (!m && d < far && left > 0) { left -= r.lo.tris * 3; if (!asked.has(r.id)) { asked.add(r.id); want.push(r); } } }
      put(r, !hi);
    }
    endBins();
  }
  function needBin() {
    const b = binned, d = cur.dist;
    return binDirty || Math.hypot(cur.x - b.x, cur.z - b.z) > d * 0.035 || Math.abs(cur.az - b.az) > 0.035 || Math.abs(cur.el - b.el) > 0.05 || Math.abs(d / b.dist - 1) > 0.06 || Math.abs(inset - b.inset) > 24;
  }

  // ---------- sombras ----------
  // El mapa de sombras cubre lo que se mira (más nítido de cerca) y solo se rehace cuando algo cambia
  const sky = new THREE.PerspectiveCamera(10, 1, 0.1, 1); sky.position.set(0, 400, 0); sky.lookAt(0, 800, 1); sky.updateMatrixWorld();
  const sh = { x: 1e9, z: 0, r: 1 };
  function shadowSpot(s, view) { const r = clamp(s.dist * 1.15, 6.5, 24), f = Math.min(r * 0.45, 9) * Math.cos(s.el); return { x: clamp(s.x - Math.sin(s.az) * f, -14, 14) * (r > 23 ? 0 : 1), z: clamp(s.z - Math.cos(s.az) * f, -14, 14) * (r > 23 ? 0 : 1), r }; }
  let sunDir = new THREE.Vector3(0, 1, 0);
  function drawShadows(s = cur) {
    const q = shadowSpot(s); Object.assign(sh, q);
    sun.target.position.set(q.x, 0, q.z); sun.position.copy(sunDir).multiplyScalar(45).add(sun.target.position);
    Object.assign(sun.shadow.camera, { left: -q.r, right: q.r, top: q.r, bottom: -q.r, near: 1, far: 95 }); sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.normalBias = 0.012 + q.r * 0.0011;
    startBins(); for (const r of recs) if (!r.hide && !r.mesh && Math.hypot(r.x - q.x, r.z - q.z) < q.r * 1.5 + r.rad + r.h * 3) { const m = q.r > 9 ? null : fine.get(r.id); put(r, !m || m.tris > 2500); }; endBins();
    renderer.shadowMap.needsUpdate = true;
    const rt = renderer.getRenderTarget();
    renderer.setRenderTarget(R3.tiny); renderer.render(scene, sky); renderer.setRenderTarget(rt);
    shadowsDirty = false; binDirty = true;
  }
  function needShadows() { if (shadowsDirty) return true; const q = shadowSpot(cur); return Math.hypot(q.x - sh.x, q.z - sh.z) > sh.r * 0.22 || q.r / sh.r > 1.22 || q.r / sh.r < 0.75; }
  function applyQuality() {
    const Q = QUALITY[R3.q];
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, Q.pr)); renderer.setSize(size.w, size.h, false);
    const sm = Math.min(Q.sm, renderer.capabilities.maxTextureSize || 2048);
    if (sun.shadow.mapSize.x !== sm) { sun.shadow.mapSize.set(sm, sm); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
    shadowsDirty = binDirty = dirty = true;
  }

  // ---------- adornos animados ----------
  const props = { smoke: [], lamps: [], storks: [], water: [], crops: [], wheels: [] };
  const haloT = haloTex(), coin = coinTex();
  const haloMat = new THREE.MeshBasicMaterial({ map: haloT, color: 0xFFD08A, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, fog: false });
  const haloGeo = new THREE.PlaneGeometry(1, 1); let haloM = null;
  const smokeGeo = new THREE.IcosahedronGeometry(0.035, 0), NS = 12;
  const smokeM = new THREE.InstancedMesh(smokeGeo, smokeMat, NS * 4); smokeM.instanceMatrix.setUsage(THREE.DynamicDrawUsage); smokeM.frustumCulled = false; smokeM.count = 0; fx.add(smokeM);
  let smokeNear = [];
  const storkG = storkGeo(), wingG = wingGeo(), storkMs = [], waterMs = [];
  for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(storkG, cityMat); s.scale.setScalar(1.2); s.visible = false; fx.add(s); storkMs.push(s); }
  for (let i = 0; i < 8; i++) { const r = new THREE.Mesh(new THREE.RingGeometry(0.03, 0.045, 20), new THREE.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0.5, depthWrite: false })); r.rotation.x = -Math.PI / 2; r.visible = false; fx.add(r); waterMs.push(r); }
  const whG = (() => { const b = new Builder(3); wheel(b); return b.build().geo; })(), cabG = [PAL.granate, PAL.toldoV, PAL.oro].map((c) => { const b = new Builder(3); cabin(b, c); return b.build().geo; });
  let wheels = [];
  function rebuildProps() {
    for (const k of Object.keys(props)) props[k] = [];
    const v = new THREE.Vector3();
    recs.forEach((r) => {
      for (const p of r.lo.props) {
        v.set(p.p[0], p.p[1], p.p[2]).applyMatrix4(r.m); const i = r.o.y * N + r.o.x, q = { p: v.clone(), ph: hash2(i, 2, 3) * 10, a: r.a, r: p.r, warm: p.warm };
        if (p.t === 'smoke') { if (r.o.b !== 'casa' || hash2(i, 1, 2) < 0.4) props.smoke.push(q); } else if (p.t === 'lamp') props.lamps.push(q); else if (p.t === 'stork') props.storks.push(q); else if (p.t === 'water') props.water.push(q); else if (p.t === 'crop') props.crops.push(q); else if (p.t === 'wheel') props.wheels.push(q);
      }
    });
    if (haloM) { fx.remove(haloM); haloM.dispose(); haloM = null; }
    if (props.lamps.length) { haloM = new THREE.InstancedMesh(haloGeo, haloMat, props.lamps.length); haloM.frustumCulled = false; haloM.renderOrder = 3; fx.add(haloM); }
    for (const w of wheels) fx.remove(w.g);
    wheels = props.wheels.slice(0, 2).map((w) => { const g = new THREE.Group(), wh = new THREE.Mesh(whG, cityMat), cs = []; g.position.copy(w.p); g.rotation.y = w.a; g.add(wh); for (let i = 0; i < 12; i++) { const c = new THREE.Mesh(cabG[i % 3], cityMat); g.add(c); cs.push(c); } fx.add(g); return { g, wh, cs }; });
    turnWheels();
    storkMs.forEach((m, i) => { const s = props.storks[i]; m.visible = !!s; if (s) { m.position.copy(s.p); m.rotation.y = s.ph; } });
    flyer.visible = props.storks.length > 0;
    haloDirty = true; nearProps();
  }
  let haloDirty = true;
  function placeHalos() { if (!haloM || !haloM.visible) return; camera.getWorldQuaternion(qq); props.lamps.forEach((l, i) => { const s = l.warm ? 0.95 : 0.42; haloM.setMatrixAt(i, m4.compose(l.p, qq, sv.set(s, s, s))); }); haloM.instanceMatrix.needsUpdate = true; haloDirty = false; }
  // humo y ondas de agua: solo los más cercanos a lo que se mira
  const nearest = (list, n) => (list.length <= n ? list : list.map((p) => [Math.hypot(p.p.x - cur.x, p.p.z - cur.z), p]).sort((a, b) => a[0] - b[0]).slice(0, n).map((q) => q[1]));
  function nearProps() {
    smokeNear = cur.dist < 45 ? nearest(props.smoke, NS) : []; smokeM.count = smokeNear.length * 4;
    const w = nearest(props.water, waterMs.length); waterMs.forEach((m, i) => { m.visible = !!w[i]; if (w[i]) { m.position.copy(w[i].p); m.position.y += 0.005; m.userData = w[i]; } });
  }
  function turnWheels() { for (const w of wheels) { const a = time * 0.12; w.wh.rotation.z = a; w.cs.forEach((c, i) => { const b = a + (i / 12) * PI2; c.position.set(Math.cos(b) * 0.74, Math.sin(b) * 0.74, 0); }); } }
  // cigüeña que vuela en círculos
  const flyer = new THREE.Group();
  { const body = new THREE.Mesh(storkG, cityMat), wl = new THREE.Mesh(wingG, cityMat), wr = new THREE.Mesh(wingG, cityMat); wl.position.set(0.012, 0.07, 0); wr.position.set(-0.012, 0.07, 0); wr.rotation.y = Math.PI; flyer.add(body, wl, wr); flyer.userData.w = [wl, wr]; flyer.scale.setScalar(2); flyer.visible = false; }
  fx.add(flyer);
  const cloudMat = new THREE.MeshLambertMaterial({ color: 0xFFFFFF, emissive: 0x000000, transparent: true, opacity: 0.92, depthWrite: false }), clouds = [];
  for (let k = 0; k < 4; k++) { const g = cloudGeo(k + 3); g.deleteAttribute('color'); const c = new THREE.Mesh(g, cloudMat); c.userData = { a: -2.3 + k * 0.85, r: 19 + (k % 3), y: 8 + (k % 2) * 1.2 }; c.scale.setScalar(0.85 + (k % 2) * 0.25); fx.add(c); clouds.push(c); }
  const birds = new THREE.Group(), birdMat = new THREE.MeshBasicMaterial({ color: 0x4A4A4A });
  for (let k = 0; k < 6; k++) { const bd = new THREE.Group(), wl = new THREE.Mesh(wingG, birdMat), wr = wl.clone(); wr.rotation.y = Math.PI; bd.add(wl, wr); bd.userData = { w: [wl, wr], o: [(k % 3) * 0.4 - 0.4, (k % 2) * 0.15, Math.floor(k / 3) * 0.35], ph: k * 0.7 }; bd.scale.setScalar(1.4); birds.add(bd); }
  fx.add(birds);

  // ---------- vecinos, animales y coches ----------
  // Solo pasean por lo construido: calles y plazas que tengan algún edificio cerca (los coches, por la carretera)
  const PEOPLE = [[0x2F5E46, 0x3B3B45, 0x3A2A20], [0xC9A05A, 0x4A4A52, 0x6A4A30], [0x8A3B3B, 0x2F3B55, 0x222222], [0x5E7A99, 0x3B3B45, 0x8A6A40], [0xE7E1D4, 0x4A4035, 0xBDBDBD], [0x6B3A63, 0x2E2E36, 0x3A2A20]].map((a) => personGeo(...a));
  const KINDS = PEOPLE.map((g) => ({ g, sp: 0.2, s: 1.15 })).concat([{ g: dogGeo(), sp: 0.3, s: 1.3 }, { g: donkeyGeo(), sp: 0.16, s: 1.2 }, { g: carGeo(0xB23A2E), sp: 0.75, s: 1, car: 1 }, { g: carGeo(0x4A6C94), sp: 0.75, s: 1, car: 1 }, { g: carGeo(0xDDD9CF), sp: 0.75, s: 1, car: 1 }]);
  for (const k of KINDS) { k.im = new THREE.InstancedMesh(k.g, cityMat, 12); k.im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); k.im.frustumCulled = false; k.im.count = 0; fx.add(k.im); }
  let agents = [], walk = [], road = [], walkSet = new Uint8Array(N * N);
  function rebuildWalkers() {
    walkSet = new Uint8Array(N * N); walk = []; road = [];
    const near = new Uint8Array(N * N);
    for (const o of T.objs) { if (byId[o.b].cat === 'jardin') continue; const [w, d] = dims(byId[o.b], o.r, !!o.m); for (let y = Math.max(0, o.y - 2); y < Math.min(N, o.y + d + 2); y++) for (let x = Math.max(0, o.x - 2); x < Math.min(N, o.x + w + 2); x++) near[y * N + x] = 1; }
    for (let i = 0; i < N * N; i++) {
      const c = map[i]; if (!c || !near[i]) continue;
      if (c < 0) { walkSet[i] = 1; walk.push(i); if (STREETS[-c - 1] === 'carretera') { walkSet[i] = 2; road.push(i); } continue; }
      const o = T.objs[c - 1]; if (o.b !== 'plaza') continue;
      const [w, d] = dims(byId.plaza, o.r, !!o.m), a = (i % N) - o.x, e = Math.floor(i / N) - o.y;
      if (o.m || a === 0 || e === 0 || a === w - 1 || e === d - 1) { walkSet[i] = 1; walk.push(i); }
    }
    const foot = walk.filter((i) => walkSet[i] === 1), kinds = [], ppl = reduce ? 0 : Math.min(44, Math.ceil(pop / 5), Math.ceil(foot.length / 2.2));
    for (let i = 0; i < ppl; i++) kinds.push(i % 9 === 7 ? 6 : i % 19 === 12 ? 7 : i % PEOPLE.length);
    if (!reduce) for (let i = 0; i < Math.min(7, Math.floor(road.length / 9)); i++) kinds.push(8 + (i % 3));
    // unos cuantos se quedan en la puerta de su casa, dentro de su solar
    const homes = reduce ? [] : recs.filter((r) => r.o.b.startsWith('cas') && r.o.b !== 'caseta'), porch = homes.filter((r) => hash2(r.o.x, r.o.y, 77) < 0.3 || homes.length < 4).slice(0, 14);
    const prev = agents; agents = [];
    const cnt = {};
    for (const k of kinds) {
      if ((cnt[k] = (cnt[k] || 0) + 1) > 12) continue;
      const pool = KINDS[k].car ? road : foot, ok = KINDS[k].car ? 2 : 1;
      const j = prev.findIndex((a) => a.k === k && !a.home && walkSet[a.c] === ok); // los que ya paseaban siguen donde estaban
      if (j >= 0) { const [a] = prev.splice(j, 1); if (a.to != null && walkSet[a.to] !== ok) a.to = null; agents.push(a); continue; }
      const c = pool[Math.floor(Math.random() * pool.length)];
      agents.push({ k, c, p: -1, to: null, x: cellX(c % N), z: cellX(Math.floor(c / N)), ry: 0, wait: Math.random() * 2, sp: KINDS[k].sp * (0.85 + Math.random() * 0.4), t: Math.random() * 10, jx: (Math.random() - 0.5) * 0.24, jz: (Math.random() - 0.5) * 0.24 });
    }
    porch.forEach((r, i) => { const k = i % PEOPLE.length; if ((cnt[k] = (cnt[k] || 0) + 1) > 12) return; const [w, d] = dims(byId[r.o.b], 0, !!r.o.m); agents.push({ k, home: r, u: 0, v: (d * CELL) / 2 - 0.05, W: w * CELL * 0.36, dir: 1, x: r.x, z: r.z, ry: r.a, wait: Math.random() * 4, sp: 0.1, t: Math.random() * 10 }); });
    stepWalkers(0);
  }
  function stepWalkers(dt) {
    const n = KINDS.map(() => 0);
    for (const a of agents) {
      a.t += dt; let hop = 0;
      if (a.wait > 0) a.wait -= dt;
      else if (a.home) {
        a.u += a.dir * a.sp * dt; hop = 1;
        if (Math.abs(a.u) > a.W) { a.u = a.W * a.dir; a.dir = -a.dir; a.wait = 2 + Math.random() * 6; }
      } else {
        const car = KINDS[a.k].car, ok = car ? 2 : 1;
        if (a.to == null) {
          const x = a.c % N, y = Math.floor(a.c / N), o = [];
          if (x > 0 && walkSet[a.c - 1] === ok) o.push(a.c - 1); if (x < N - 1 && walkSet[a.c + 1] === ok) o.push(a.c + 1); if (y > 0 && walkSet[a.c - N] === ok) o.push(a.c - N); if (y < N - 1 && walkSet[a.c + N] === ok) o.push(a.c + N);
          const fwd = o.filter((j) => j !== a.p), pool = fwd.length ? fwd : o; // no se dan la vuelta salvo si no hay otra salida
          if (!pool.length) { a.wait = 3; } else {
            const straight = 2 * a.c - a.p; a.to = a.p >= 0 && pool.includes(straight) && Math.random() < 0.7 ? straight : pool[Math.floor(Math.random() * pool.length)];
            if (car) { const dx = (a.to % N) - x, dy = Math.floor(a.to / N) - y; a.jx = -dy * 0.11; a.jz = dx * 0.11; } // circulan por la derecha
            else if (Math.random() < 0.3) { a.jx = (Math.random() - 0.5) * 0.26; a.jz = (Math.random() - 0.5) * 0.26; }
          }
        }
        if (a.to != null) {
          const tx = cellX(a.to % N) + a.jx, tz = cellX(Math.floor(a.to / N)) + a.jz, dx = tx - a.x, dz = tz - a.z, d = Math.hypot(dx, dz);
          if (d < 0.02 + a.sp * dt) { a.p = a.c; a.c = a.to; a.to = null; if (!car && Math.random() < 0.08) a.wait = 1 + Math.random() * 3; }
          else { a.x += (dx / d) * a.sp * dt; a.z += (dz / d) * a.sp * dt; const w = Math.atan2(dx, dz); let e = w - a.ry; while (e > Math.PI) e -= PI2; while (e < -Math.PI) e += PI2; a.ry += e * Math.min(1, dt * 9); hop = car ? 0 : 1; }
        }
      }
      if (a.home) { const c = Math.cos(a.home.a), s = Math.sin(a.home.a); a.x = a.home.x + a.u * c + a.v * s; a.z = a.home.z - a.u * s + a.v * c; a.ry = a.home.a + (a.wait > 0 ? 0 : (a.dir * Math.PI) / 2); }
      const K = KINDS[a.k]; qq.setFromAxisAngle(_up, a.ry);
      K.im.setMatrixAt(n[a.k]++, m4.compose(pv.set(a.x, 0.016 + (hop ? Math.abs(Math.sin(a.t * 9)) * 0.008 : 0), a.z), qq, sv.setScalar(K.s)));
    }
    KINDS.forEach((K, i) => { K.im.count = n[i]; K.im.visible = n[i] > 0; K.im.instanceMatrix.needsUpdate = true; });
  }
  function dust(r) {
    for (let k = 0; k < 12; k++) {
      const m = new THREE.Mesh(smokeGeo, smokeMat), a = (k / 12) * PI2;
      m.position.set(r.x + Math.cos(a) * r.w * 0.45, 0.04, r.z + Math.sin(a) * r.d * 0.45); fx.add(m);
      anims.push({ t: 0, d: 0.8, obj: m, kind: 'dust', dir: [Math.cos(a), Math.sin(a)] });
    }
  }
  function harvestFx() {
    nearest(props.crops, 24).forEach((c, k) => {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: coin, transparent: true, depthWrite: false, fog: false }));
      sp.position.copy(c.p); sp.scale.setScalar(0.32); fx.add(sp);
      anims.push({ t: -k * 0.08, d: 1.3, obj: sp, kind: 'coin', y0: c.p.y });
    });
    dirty = true;
  }

  // ---------- selección, vista previa y casillas marcadas ----------
  const selMat = new THREE.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0.95, depthWrite: false }), selGeo = new THREE.BoxGeometry(1, 0.02, 1);
  const sel = new THREE.Group(); for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(selGeo, selMat); m.renderOrder = 2; sel.add(m); } sel.visible = false; scene.add(sel);
  // select({ x, y, w, d }) en casillas, o null
  function select(q) {
    sel.visible = !!q; dirty = true; if (!q) return;
    const w = q.w * CELL, d = q.d * CELL, t = Math.min(0.05, 0.03 + w * 0.01); sel.position.set(q.x * CELL - HALF + w / 2, 0.04, q.y * CELL - HALF + d / 2);
    [[w, t, 0, -d / 2 + t / 2], [w, t, 0, d / 2 - t / 2], [t, d, -w / 2 + t / 2, 0], [t, d, w / 2 - t / 2, 0]].forEach(([a, b, x, z], i) => { sel.children[i].scale.set(a, 1, b); sel.children[i].position.set(x, 0, z); });
  }
  const markMat = new THREE.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0.55, depthWrite: false, fog: false });
  const markG = new THREE.PlaneGeometry(CELL * 0.92, CELL * 0.92); markG.rotateX(-Math.PI / 2);
  const markM = new THREE.InstancedMesh(markG, markMat, 128); markM.frustumCulled = false; markM.count = 0; markM.renderOrder = 2; scene.add(markM);
  const MC = { ok: new THREE.Color(0x3FA66B), bad: new THREE.Color(0xD2493A), erase: new THREE.Color(0xE0963A) };
  // mark([[casilla, 'ok' | 'bad' | 'erase']])
  function mark(list) { list = (list || []).slice(0, 128); list.forEach(([i, c], k) => { markM.setMatrixAt(k, m4.makeTranslation(cellX(i % N), 0.045, cellX(Math.floor(i / N)))); markM.setColorAt(k, MC[c]); }); markM.count = list.length; markM.visible = list.length > 0; markM.instanceMatrix.needsUpdate = true; if (markM.instanceColor) markM.instanceColor.needsUpdate = true; dirty = true; }
  let ghost = null, ghostKey = '', ghostRec = null, hidden = -1;
  // Flecha y marco que señalan el edificio que se está colocando; se ven aunque haya otros delante
  const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.3, 4).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: 0xFFC52E, depthTest: false, transparent: true, fog: false })); arrow.renderOrder = 6; arrow.visible = false; scene.add(arrow);
  const placeArrow = () => { if (!ghost) return; const k = clamp(cur.dist / 11, 0.7, 3.4); arrow.scale.setScalar(k); arrow.position.set(ghost.position.x, ghostRec.h + (0.24 + (reduce ? 0 : Math.abs(Math.sin(time * 3.2)) * 0.1)) * k, ghost.position.z); };
  function pointAt(q) { select(q); arrow.visible = !!q; selMat.depthTest = !q; for (const m of sel.children) m.renderOrder = q ? 5 : 2; }
  // preview({ b, x, y, r, v, m, ok, hide }) o null. hide: índice del edificio que se está moviendo
  function preview(q) {
    const hide = q && q.hide != null ? q.hide : -1;
    if (hide !== hidden) { hidden = hide; for (const r of recs) r.hide = r.k === hide; binDirty = shadowsDirty = true; }
    dirty = true;
    if (!q) { if (ghost) scene.remove(ghost); if (ghostRec) pointAt(null); ghost = null; ghostRec = null; ghostKey = ''; mark([]); if (T) rebuildWild(); return; }
    const rec = makeRec(q, -1), key = rec.id;
    if (key !== ghostKey) { if (ghost) scene.remove(ghost); ghost = new THREE.Mesh(hiOf(rec).geo, ghostMat); ghost.renderOrder = 2; scene.add(ghost); ghostKey = key; ghost.position.set(rec.x, 0.04, rec.z); ghost.rotation.y = rec.a; }
    ghostRec = rec; if (reduce) { ghost.position.set(rec.x, 0.04, rec.z); ghost.rotation.y = rec.a; }
    uTint.value.set(q.ok ? 0xFFFFFF : 0xFF9A8C); arrow.material.color.set(q.ok ? 0xFFC52E : 0xD2493A);
    const [w, d] = dims(byId[q.b], q.r, !!q.m), list = [], ex = new Set();
    for (let e = 0; e < d; e++) for (let a = 0; a < w; a++) { const x = q.x + a, y = q.y + e; if (x < 0 || y < 0 || x >= N || y >= N) continue; const i = y * N + x, c = map[i]; ex.add(i); list.push([i, (c && c !== hide + 1) || !q.ok ? 'bad' : 'ok']); }
    mark(list); pointAt({ x: q.x, y: q.y, w, d }); placeArrow(); rebuildWild(ex);
  }
  let gridOn = 0; const showGrid = (v) => { gridOn = v ? 1 : 0; dirty = true; };
  // Lleva la cámara a una zona (en casillas); zoom: distancia máxima deseada
  function focus(q, zoom = 0) {
    const x = (q.x + (q.w || 1) / 2) * CELL - HALF, z = (q.y + (q.d || 1) / 2) * CELL - HALF;
    goal.x = lerp(goal.x, x, 0.9); goal.z = lerp(goal.z, z, 0.9);
    if (zoom && goal.dist > zoom) goal.dist = zoom;
    inertia.x = inertia.z = 0; clampGoal(); if (reduce) Object.assign(cur, goal); dirty = true;
  }

  // ---------- luz ----------
  let lightMode = opts.light || 'auto', L = null, lastLightMin = -1;
  function setLightValues(V, toHost = true) {
    hemi.color.set(V.sky); hemi.groundColor.set(V.gnd); hemi.intensity = V.hemi;
    sun.color.set(V.sun); sun.intensity = V.sunI;
    const az = V.az * DEG, el = V.el * DEG;
    sunDir.set(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az));
    scene.fog.color.set(V.fog); uGlow.value.set(V.glow);
    haloMat.opacity = V.lamp; if (haloM) haloM.visible = V.lamp > 0.03; haloDirty = true;
    gridM.material.color.set(V.lamp > 0.8 ? 0xBFD0F5 : 0xFFFFFF);
    if (toHost) { host.style.background = `linear-gradient(180deg, ${V.bg[0]} 0%, ${V.bg[1]} 100%)`; host.classList.toggle('pv-night', V.lamp > 0.8); }
    shadowsDirty = dirty = true;
  }
  function applyLight() { L = lightAt(lightMode); setLightValues(L); if (opts.onLight) opts.onLight(L); }

  // ---------- gestos ----------
  // Un dedo: arrastra el terreno (el punto tocado sigue al dedo), mueve el edificio que se está colocando o traza calles.
  // Dos dedos: pellizcar acerca, girar los dedos gira el pueblo en el mismo sentido y subir o bajar los dos lo inclina.
  const pts = new Map();
  let gest = null, interacting = false, inertia = { x: 0, z: 0, az: 0 }, lastMove = 0;
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const angDiff = (a) => { while (a > Math.PI) a -= PI2; while (a < -Math.PI) a += PI2; return a; };
  const cellAt = (cx, cy, s) => { const g = groundAt(cx, cy, s); if (!g) return null; const x = toCell(g[0]), y = toCell(g[1]); return x >= 0 && y >= 0 && x < N && y < N ? [x, y] : null; };
  const syncCur = () => { if (reduce) { Object.assign(cur, goal); placeCamera(); } };
  function startOne(e, moved = 0) {
    const t = performance.now(); gest = { type: 'pan', x: e.x, y: e.y, t, moved, g: groundAt(e.x, e.y, goal), vx: 0, vz: 0, lt: t };
    if (moved) return;
    if (e.alt) { gest.type = 'rot'; return; }
    if (opts.paint && opts.paint.on()) { const c = cellAt(e.x, e.y, cur); if (c) { gest.type = 'paint'; gest.c0 = gest.c1 = c; opts.paint.move(c, c); } return; }
    if (ghostRec) { const g = groundAt(e.x, e.y, cur), r = ghostRec; if ((g && Math.abs(g[0] - r.x) < r.w / 2 + 0.3 && Math.abs(g[1] - r.z) < r.d / 2 + 0.3) || hitBox(e.x, e.y, [r]).length) { gest.type = 'ghost'; const q = g || [r.x, r.z]; gest.ox = q[0] - r.x; gest.oz = q[1] - r.z; } }
  }
  function onDown(e) {
    if (canvas.setPointerCapture) try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* sin captura */ }
    rect = canvas.getBoundingClientRect();
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    interacting = true; inertia = { x: 0, z: 0, az: 0 }; Object.assign(goal, { x: cur.x, z: cur.z, az: cur.az, el: cur.el, dist: cur.dist });
    if (opts.onInteract) opts.onInteract();
    if (pts.size === 1) startOne({ x: e.clientX, y: e.clientY, alt: e.button === 2 || e.shiftKey });
    else if (pts.size === 2) {
      if (gest && gest.type === 'paint') opts.paint.cancel();
      const [a, b] = [...pts.values()], mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      gest = { type: 'two', a: { ...a }, b: { ...b }, d0: Math.max(24, Math.hypot(a.x - b.x, a.y - b.y)), an: Math.atan2(b.y - a.y, b.x - a.x), sum: 0, spin: 0, my, s: { ...goal }, g: groundAt(mx, my, goal), moved: 99 };
    }
  }
  function onMove(e) {
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (!gest) return;
    const now = performance.now(); dirty = true;
    if (gest.type === 'two' || gest.type === 'tilt') {
      if (pts.size < 2) return;
      const [a, b] = [...pts.values()], d = Math.max(24, Math.hypot(a.x - b.x, a.y - b.y)), an = Math.atan2(b.y - a.y, b.x - a.x), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      if (gest.type === 'two' && !gest.sure) { // ¿los dos dedos suben o bajan a la vez? entonces se inclina
        const ay = a.y - gest.a.y, by = b.y - gest.b.y, ax = Math.abs(a.x - gest.a.x) + Math.abs(b.x - gest.b.x);
        if (Math.abs(ay) + Math.abs(by) + ax < 16) return;
        if (ay * by > 0 && Math.min(Math.abs(ay), Math.abs(by)) > 5 && ax < (Math.abs(ay) + Math.abs(by)) * 0.5 && Math.abs(d / gest.d0 - 1) < 0.12 && Math.abs(a.y - b.y) < 0.8 * Math.abs(a.x - b.x) + 30) gest.type = 'tilt'; else gest.sure = true;
      }
      if (gest.type === 'tilt') { goal.el = gest.s.el + (my - gest.my) * 0.0055; clampGoal(); syncCur(); return; }
      gest.sum += angDiff(an - gest.an); gest.an = an;
      const dead = 0.09; gest.spin = Math.abs(gest.sum) > dead || gest.turning ? ((gest.turning = true), gest.sum - Math.sign(gest.sum) * Math.min(dead, Math.abs(gest.sum))) : 0;
      goal.dist = gest.s.dist * (gest.d0 / d); goal.az = gest.s.az + gest.spin; goal.x = gest.s.x; goal.z = gest.s.z; goal.el = gest.s.el; clampGoal();
      if (gest.g) { goal.x = gest.s.x; goal.z = gest.s.z; const g = groundAt(mx, my, goal); if (g) { goal.x += gest.g[0] - g[0]; goal.z += gest.g[1] - g[1]; } }
      clampGoal(); syncCur(); return;
    }
    const dx = e.clientX - gest.x, dy = e.clientY - gest.y; gest.moved += Math.abs(dx) + Math.abs(dy); gest.x = e.clientX; gest.y = e.clientY;
    if (gest.type === 'paint') { carry(); return; }
    if (gest.moved < 7) return;
    if (gest.type === 'ghost') { carry(); return; }
    if (gest.type === 'rot') { goal.az -= dx * 0.0075; goal.el += dy * 0.0045; clampGoal(); syncCur(); return; }
    const g = gest.g && groundAt(gest.x, gest.y, goal), x0 = goal.x, z0 = goal.z;
    if (g) { goal.x += clamp(gest.g[0] - g[0], -goal.dist, goal.dist); goal.z += clamp(gest.g[1] - g[1], -goal.dist, goal.dist); }
    else { const k = goal.dist * 0.0018, c = Math.cos(goal.az), s = Math.sin(goal.az); goal.x -= (c * dx + s * dy) * k; goal.z -= (-s * dx + c * dy) * k; gest.g = null; }
    clampGoal(); const dtm = Math.max(1, now - gest.lt) / 1000; gest.vx = lerp(gest.vx, (goal.x - x0) / dtm, 0.4); gest.vz = lerp(gest.vz, (goal.z - z0) / dtm, 0.4); gest.lt = now; lastMove = now; syncCur();
  }
  // Lleva la calle o el edificio hasta donde está el dedo
  function carry() {
    if (gest.type === 'paint') { const c = cellAt(gest.x, gest.y, cur); if (c && (c[0] !== gest.c1[0] || c[1] !== gest.c1[1])) { gest.c1 = c; opts.paint.move(gest.c0, c); } return; }
    const g = ghostRec && groundAt(gest.x, gest.y, cur);
    if (g && opts.onGhost) opts.onGhost(Math.round((g[0] - gest.ox - ghostRec.w / 2 + HALF) / CELL), Math.round((g[1] - gest.oz - ghostRec.d / 2 + HALF) / CELL));
  }
  // Al llegar al borde de la pantalla con un edificio o una calle, la vista avanza sola
  function edgePan(dt) {
    if (!gest || (gest.type !== 'ghost' && gest.type !== 'paint') || gest.moved < 12) return;
    const E = 44, x = gest.x - rect.left, y = gest.y - rect.top, R = rect.width, B = rect.height - insetGoal, top = 74, push = (v) => clamp(v / E, 0, 1);
    const vx = push(x - (R - E)) - push(E - x), vy = push(y - (B - E)) - push(top + E - y); if (!vx && !vy) return;
    const k = goal.dist * 0.34 * dt, c = Math.cos(goal.az), s = Math.sin(goal.az);
    goal.x += (c * vx + s * vy) * k; goal.z += (-s * vx + c * vy) * k; clampGoal(); syncCur(); carry(); dirty = true;
  }
  function onUp(e) {
    if (!pts.has(e.pointerId)) return;
    pts.delete(e.pointerId);
    if (gest && pts.size === 0) {
      if (gest.type === 'paint') { if (e.type === 'pointercancel') opts.paint.cancel(); else opts.paint.end(gest.c0, gest.c1); }
      else if (gest.type !== 'two' && gest.type !== 'tilt') {
        if (gest.moved < 9 && performance.now() - gest.t < 600 && e.type !== 'pointercancel') tap(e.clientX, e.clientY);
        else if (gest.type === 'pan' && !reduce && performance.now() - lastMove < 60) inertia = { x: clamp(gest.vx, -40, 40), z: clamp(gest.vz, -40, 40), az: 0 };
      }
    }
    if (pts.size === 1) { const [a] = [...pts.values()]; startOne(a, 99); }
    if (pts.size === 0) { gest = null; interacting = false; }
  }
  function onWheel(e) { e.preventDefault(); rect = canvas.getBoundingClientRect(); const g = groundAt(e.clientX, e.clientY, goal); goal.dist *= Math.exp(e.deltaY * 0.0012); clampGoal(); const q = g && groundAt(e.clientX, e.clientY, goal); if (q) { goal.x += g[0] - q[0]; goal.z += g[1] - q[1]; clampGoal(); } syncCur(); dirty = true; }
  // Edificios que toca el rayo por esa posición de la pantalla, del más cercano al más lejano (cajas)
  function hitBox(cx, cy, list) {
    ndc.set(((cx - rect.left) / rect.width) * 2 - 1, -((cy - rect.top) / rect.height) * 2 + 1); ray.setFromCamera(ndc, camera);
    const o = ray.ray.origin, d = ray.ray.direction, out = [];
    for (const r of list) {
      let t0 = 0, t1 = 1e9;
      for (const [p, v, a, b] of [[o.x, d.x, r.x - r.w / 2, r.x + r.w / 2], [o.y, d.y, 0, r.h], [o.z, d.z, r.z - r.d / 2, r.z + r.d / 2]]) { const i = 1 / (Math.abs(v) < 1e-9 ? 1e-9 : v); let s = (a - p) * i, e = (b - p) * i; if (s > e) [s, e] = [e, s]; t0 = Math.max(t0, s); t1 = Math.min(t1, e); }
      if (t0 <= t1) out.push([t0, r]);
    }
    return out.sort((a, b) => a[0] - b[0]);
  }
  const probe = new THREE.Mesh(selGeo, selMat); probe.matrixAutoUpdate = false;
  function tap(cx, cy) {
    let k = -1, best = 1e9; const hits = hitBox(cx, cy, recs), lift0 = groundAt(cx, cy, cur);
    for (const [t0, r] of hits) { if (t0 > best) break; probe.geometry = model(r.o.b, r.o.v || 0, !!r.o.m, true).geo; probe.matrix.copy(r.m); probe.matrixWorld.copy(r.m); const q = ray.intersectObject(probe, false); if (q.length && q[0].distance < best) { best = q[0].distance; k = r.k; } }
    let c = null; if (lift0) { const x = toCell(lift0[0]), y = toCell(lift0[1]); if (x >= 0 && y >= 0 && x < N && y < N) c = [x, y]; }
    if (k < 0 && c && map[c[1] * N + c[0]] > 0) k = map[c[1] * N + c[0]] - 1;
    if (opts.onTap) opts.onTap({ k, x: c ? c[0] : -1, y: c ? c[1] : -1 });
  }
  const ctxMenu = (e) => e.preventDefault();
  canvas.addEventListener('pointerdown', onDown); canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp); canvas.addEventListener('pointercancel', onUp);
  canvas.addEventListener('wheel', onWheel, { passive: false }); canvas.addEventListener('contextmenu', ctxMenu);

  // ---------- bucle de dibujo ----------
  let wasRefined = false, raf = 0, lastT = performance.now(), lastDraw = 0, time = 0, running = true, lastShadow = 0;
  const easeOutBack = (t) => { const c1 = 1.5, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
  function stepCamera(dt) {
    if (Math.abs(inertia.x) + Math.abs(inertia.z) > 0.02) { goal.x += inertia.x * dt; goal.z += inertia.z * dt; clampGoal(); const k = Math.exp(-dt * 5); inertia.x *= k; inertia.z *= k; }
    const k = reduce ? 1 : 1 - Math.exp(-dt * (interacting ? 24 : 10));
    let moving = false;
    for (const key of ['x', 'z', 'az', 'el', 'dist']) {
      const d = goal[key] - cur[key];
      if (Math.abs(d) > (key === 'dist' ? 0.0004 * cur.dist : 0.0004)) { cur[key] += d * k; moving = true; } else if (d) { cur[key] = goal[key]; moving = true; }
    }
    const di = insetGoal - inset;
    if (Math.abs(di) > 0.5) { inset += di * (reduce ? 1 : 1 - Math.exp(-dt * 12)); applyProjection(); moving = true; } else if (inset !== insetGoal) { inset = insetGoal; applyProjection(); moving = true; }
    if (moving || lifting) lifting = placeCamera(reduce ? 0 : dt);
    return moving || lifting;
  }
  let lifting = false;
  function stepAnims(dt) {
    for (let k = anims.length - 1; k >= 0; k--) {
      const a = anims[k]; a.t += dt;
      const t = clamp(a.t / a.d, 0, 1);
      if (a.t < 0) continue;
      if (a.kind === 'build') { const s = easeOutBack(t); a.obj.scale.set(lerp(0.9, 1, t), Math.max(0.01, s), lerp(0.9, 1, t)); }
      else if (a.kind === 'remove') a.obj.scale.set(1 - t * 0.2, Math.max(0.01, 1 - t), 1 - t * 0.2);
      else if (a.kind === 'rotate') a.obj.rotation.y = lerp(a.from, a.to, 1 - Math.pow(1 - t, 3));
      else if (a.kind === 'dust') { a.obj.position.x += a.dir[0] * dt * 0.35; a.obj.position.z += a.dir[1] * dt * 0.35; a.obj.position.y += dt * 0.15; a.obj.scale.setScalar(1.6 * (1 - t) + 0.2); }
      else if (a.kind === 'coin') { a.obj.position.y = a.y0 + t * 0.9; a.obj.material.opacity = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3; }
      if (a.kind === 'build' || a.kind === 'remove' || a.kind === 'rotate') shadowsDirty = true;
      if (t >= 1) {
        anims.splice(k, 1);
        if (a.rec) { town.remove(a.obj); a.rec.mesh = null; binDirty = true; } // ya quieto, pasa a dibujarse con su lote
        else { (a.obj.parent || scene).remove(a.obj); if (a.kind === 'coin') a.obj.material.dispose(); }
      }
    }
    return anims.length > 0;
  }
  function stepAmbient(dt) {
    time += dt;
    let n = 0;
    for (const s of smokeNear) for (let k = 0; k < 4; k++) {
      const t = (time * 0.16 + s.ph + k / 4) % 1, sc = Math.sin(t * Math.PI) * (0.45 + t * 1.3);
      smokeM.setMatrixAt(n++, m4.compose(pv.set(s.p.x + Math.sin(t * 4 + s.ph) * 0.03 + t * 0.16, s.p.y + t * 0.5, s.p.z + t * 0.06), qq.identity(), sv.set(sc, sc, sc)));
    }
    if (n) smokeM.instanceMatrix.needsUpdate = true;
    storkMs.forEach((m, i) => { if (!m.visible) return; const ph = props.storks[i].ph, b = Math.sin(time * 1.3 + ph); m.rotation.y = ph + Math.sin(time * 0.4 + ph) * 0.6; m.rotation.x = b > 0.85 ? (b - 0.85) * 2.5 : 0; });
    for (const w of waterMs) { if (!w.visible) continue; const t = (time * 0.5 + w.userData.ph) % 1; w.scale.setScalar(1 + t * ((w.userData.r || 0.25) / 0.045)); w.material.opacity = 0.45 * (1 - t); }
    if (wheels.length) turnWheels();
    if (flyer.visible) {
      const a = time * 0.2, r = 4.5, c = props.storks[0].p;
      flyer.position.set(c.x + Math.cos(a) * r, 3.8 + Math.sin(time * 0.5) * 0.3, c.z + Math.sin(a) * r); flyer.rotation.set(0, -a, 0.25);
      const f = Math.sin(time * 5) * 0.5 * (Math.sin(time * 0.7) > 0.3 ? 1 : 0.15); flyer.userData.w[0].rotation.z = f; flyer.userData.w[1].rotation.z = -f;
    }
    for (const c of clouds) { const u = c.userData, a = u.a + Math.sin(time * 0.02 + u.a) * 0.5; c.position.set(Math.sin(a) * u.r, u.y, -Math.cos(a) * u.r); c.rotation.y = -a; }
    {
      const a = -time * 0.08; birds.position.set(Math.cos(a) * 13, 5.4, Math.sin(a) * 13 - 1); birds.rotation.y = -a + Math.PI;
      for (const bd of birds.children) { const [ox, oy, oz] = bd.userData.o; bd.position.set(ox, oy + Math.sin(time * 2 + bd.userData.ph) * 0.05, oz); const f = Math.sin(time * 9 + bd.userData.ph) * 0.6; bd.userData.w[0].rotation.z = f; bd.userData.w[1].rotation.z = -f; }
    }
    stepWalkers(dt);
    if (sel.visible) selMat.opacity = 0.65 + 0.35 * Math.sin(time * 4);
    markMat.opacity = 0.5 + 0.12 * Math.sin(time * 4);
  }
  function stepGhost(dt) { // el edificio que se coloca se desliza hasta su casilla
    if (!ghost || !ghostRec) return false;
    placeArrow(); if (reduce) return false;
    const k = 1 - Math.exp(-dt * 18), p = ghost.position, dx = ghostRec.x - p.x, dz = ghostRec.z - p.z, da = angDiff(ghostRec.a - ghost.rotation.y);
    p.x += dx * k; p.z += dz * k; p.y = 0.05 + Math.sin(time * 3) * 0.02; ghost.rotation.y += da * k;
    return Math.abs(dx) + Math.abs(dz) + Math.abs(da) > 0.004;
  }
  // Si el móvil va justo se baja un escalón de calidad; si no se nota mejora (por ejemplo, porque el móvil limita
  // a 30 imágenes por segundo para ahorrar batería), se vuelve al anterior y no se toca más.
  const fps = { n: 0, sum: 0, last: 0, lock: false };
  function watchSpeed(dt, busy) {
    if (!busy || fps.lock || document.hidden || dt > 0.25) { return; }
    fps.sum += dt; if (++fps.n < 50) return;
    const ms = (fps.sum / fps.n) * 1000; fps.n = fps.sum = 0;
    if (fps.last && ms > fps.last * 0.9) { R3.q--; fps.lock = true; fps.last = 0; applyQuality(); }
    else if (ms > 30 && R3.q < QUALITY.length - 1) { fps.last = ms; R3.q++; applyQuality(); }
    else fps.last = 0;
    if (opts.onQuality) opts.onQuality(R3.q);
  }
  function paint(now) {
    if (needShadows() && (!anims.length || now - lastShadow > 90 || sh.x > 1e8)) { drawShadows(); lastShadow = now; }
    if (needBin()) { bin(camera); Object.assign(binned, cur, { inset }); binDirty = false; nearProps(); }
    if (haloM && haloM.visible) placeHalos();
    renderer.render(scene, camera);
    dirty = false;
  }
  function loop(now) {
    raf = requestAnimationFrame(loop);
    const real = (now - lastT) / 1000, dt = Math.min(0.06, Math.max(0, real)); lastT = now;
    edgePan(dt);
    const refined = refine(interacting ? 2 : 10), camMoving = stepCamera(dt), animating = stepAnims(dt), gm = stepGhost(dt);
    const go = gridOn * 0.5 * clamp(1.35 - cur.dist / 45, 0.35, 1), gd = go - gridM.material.opacity; if (Math.abs(gd) > 0.004) { gridM.material.opacity += reduce ? gd : gd * Math.min(1, dt * 7); gridM.visible = gridM.material.opacity > 0.01; dirty = true; }
    const busy = camMoving || animating || interacting || gm;
    // en reposo basta con 30 imágenes por segundo para los adornos; con «reducir movimiento», solo cuando cambia algo
    if (!busy) { if (reduce && !dirty) return; if (!reduce && now - lastDraw < 31) return; }
    const ddt = Math.min(0.1, (now - (lastDraw || now)) / 1000); lastDraw = now;
    if (!reduce) stepAmbient(ddt); else if (sel.visible) selMat.opacity = 0.9;
    const min = new Date().getMinutes();
    if (lightMode === 'auto' && min !== lastLightMin) { lastLightMin = min; applyLight(); }
    paint(now);
    watchSpeed(real, busy && camMoving && !refined && !wasRefined); wasRefined = refined;
  }
  const ro = new ResizeObserver(() => resize());
  ro.observe(host);
  const onVis = () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else if (running && !raf) { lastT = performance.now(); raf = requestAnimationFrame(loop); } };
  document.addEventListener('visibilitychange', onVis);
  stepAmbient(0); resize(); placeCamera(); applyLight();
  raf = requestAnimationFrame(loop);

  // ---------- fotos (miniaturas del catálogo y foto del pueblo) ----------
  function readTarget(w, h, render) {
    const ss = 2, rt = new THREE.WebGLRenderTarget(w * ss, h * ss);
    rt.texture.colorSpace = THREE.SRGBColorSpace;
    renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear();
    render();
    const buf = new Uint8Array(w * ss * h * ss * 4);
    renderer.readRenderTargetPixels(rt, 0, 0, w * ss, h * ss, buf);
    renderer.setRenderTarget(null); rt.dispose();
    const big = document.createElement('canvas'); big.width = w * ss; big.height = h * ss;
    const bg = big.getContext('2d'), img = bg.createImageData(w * ss, h * ss), row = w * ss * 4;
    for (let y = 0; y < h * ss; y++) img.data.set(buf.subarray((h * ss - 1 - y) * row, (h * ss - y) * row), y * row);
    bg.putImageData(img, 0, 0);
    const out = document.createElement('canvas'); out.width = w; out.height = h;
    return { out, big };
  }
  const thumbScene = new THREE.Scene();
  const tHemi = new THREE.HemisphereLight(0xFFF8EE, 0xBBA686, 1.7), tSun = new THREE.DirectionalLight(0xFFF2DE, 2.5);
  tSun.castShadow = true; tSun.shadow.mapSize.set(512, 512); tSun.shadow.bias = -0.0005; tSun.shadow.normalBias = 0.01;
  thumbScene.add(tHemi, tSun);
  const tCam = new THREE.PerspectiveCamera(28, 1, 0.1, 60);
  const tGround = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshLambertMaterial({ color: 0xB4BE82 }));
  tGround.rotation.x = -Math.PI / 2; tGround.position.y = -0.002; tGround.receiveShadow = true; thumbScene.add(tGround);
  function thumb(id, v = 0, mini = false) {
    const key = id + (mini ? ':m' : ''); if (thumbCache.has(key)) return thumbCache.get(key);
    const b = byId[id]; let g, w, d, hgt;
    if (b.street) { // un trocito de calle en ángulo
      const c = [[0, 1], [1, 1], [2, 1], [1, 2], [1, 0]], has = (x, y) => c.some((q) => q[0] === x - 20 && q[1] === y - 20);
      g = streetMesh(c.map((q) => [q[0] + 20, q[1] + 20, id]), (x, y) => (has(x, y) ? id : null)); g.position.set(-cellX(21), 0, -cellX(21)); w = d = 1.5; hgt = 0.2;
    } else { const m = model(id, v, mini), D = dims(b, 0, mini); g = new THREE.Mesh(m.geo, cityMat); g.castShadow = g.receiveShadow = true; w = D[0] * CELL; d = D[1] * CELL; hgt = m.h; if (id === 'noria') { const wh = new THREE.Mesh(whG, cityMat); wh.position.y = 0.96; g.add(wh); } }
    const s = Math.max((w + d) * 0.62, hgt * 0.95, 0.5) + 0.1;
    thumbScene.add(g); tGround.scale.set(w + 0.08, d + 0.08, 1); uGlow.value.set(0x3E4A53);
    tSun.position.set(2.2 * s, 4 * s, 3 * s); Object.assign(tSun.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 0.2, far: 11 * s }); tSun.shadow.camera.updateProjectionMatrix();
    tCam.position.set(1.62 * s, 1.75 * s + hgt * 0.4, 2.25 * s); tCam.lookAt(0, hgt * 0.4, 0);
    const { out, big } = readTarget(144, 144, () => { renderer.shadowMap.needsUpdate = true; renderer.render(thumbScene, tCam); });
    thumbScene.remove(g); if (b.street) g.geometry.dispose();
    if (L) uGlow.value.set(L.glow);
    out.getContext('2d').drawImage(big, 0, 0, 144, 144);
    const url = out.toDataURL('image/png'); thumbCache.set(key, url);
    return url;
  }
  // Foto del pueblo para la pantalla de inicio: siempre de día y encuadrando lo construido
  function snapshot() {
    const w = 640, h = 380, D = LIGHTS.tarde;
    frameTown();
    const c = new THREE.PerspectiveCamera(30, w / h, 0.5, 200), az = 0.62, el = 0.62, ext = HOME.dist * Math.tan(hfov() / 2), d = clamp(ext * 2.1, 9, 46);
    c.position.set(HOME.x + d * Math.cos(el) * Math.sin(az), d * Math.sin(el), HOME.z + d * Math.cos(el) * Math.cos(az)); c.lookAt(HOME.x, 0.1, HOME.z); c.updateMatrixWorld();
    const off = [sel, markM, gridM, ghost].filter((o) => o && o.visible); off.forEach((o) => { o.visible = false; });
    const fogN = scene.fog.near, fogF = scene.fog.far; scene.fog.near = d * 1.2; scene.fog.far = d * 3 + 22;
    setLightValues(D, false); if (haloM) haloM.visible = false;
    drawShadows({ x: HOME.x, z: HOME.z, az, el, dist: d }); bin(c, 260000);
    const { out, big } = readTarget(w, h, () => renderer.render(scene, c));
    setLightValues(L, false); scene.fog.near = fogN; scene.fog.far = fogF; off.forEach((o) => { o.visible = true; });
    const g = out.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, D.bg[0]); gr.addColorStop(1, D.bg[1]);
    g.fillStyle = gr; g.fillRect(0, 0, w, h); g.drawImage(big, 0, 0, w, h);
    dirty = binDirty = shadowsDirty = true;
    try { return out.toDataURL('image/jpeg', 0.82); } catch (e) { return null; }
  }

  // ---------- API ----------
  return {
    setTown, select, preview, mark, focus, harvestFx, thumb, snapshot, showGrid,
    setInset(px) { insetGoal = Math.max(0, px); if (reduce) { inset = insetGoal; applyProjection(); placeCamera(); } binDirty = dirty = true; },
    zoom(f) { goal.dist *= f; clampGoal(); syncCur(); dirty = true; },
    rotate(dir) { goal.az += (dir * Math.PI) / 4; syncCur(); dirty = true; },
    home() { frameTown(); Object.assign(goal, { x: HOME.x, z: HOME.z, az: Math.round((goal.az - HOME.az) / PI2) * PI2 + HOME.az, el: HOME.el, dist: HOME.dist }); inertia = { x: 0, z: 0, az: 0 }; syncCur(); dirty = true; },
    setLight(m) { lightMode = m; applyLight(); return LIGHT_NAMES[m] || ''; },
    get light() { return lightMode; },
    // casilla que queda en el centro de lo que se ve
    center() { const h = size.h - inset, c = cellAt(rect.left + size.w / 2, rect.top + h * 0.52, goal); return c || [clamp(toCell(goal.x), 0, N - 1), clamp(toCell(goal.z), 0, N - 1)]; },
    // para pruebas automáticas
    stats() { renderer.info.autoReset = true; renderer.render(scene, camera); const i = renderer.info.render; return { tris: i.triangles, calls: i.calls, q: R3.q, objs: recs.length, agents: agents.length, ...binStats }; },
    screenOf(x, y) { camera.updateMatrixWorld(); const v = new THREE.Vector3(cellX(x), 0, cellX(y)).project(camera), r = canvas.getBoundingClientRect(); return [r.left + ((v.x + 1) / 2) * r.width, r.top + ((1 - v.y) / 2) * r.height]; },
    dbg: { cur, goal, get agents() { return agents; }, get walkSet() { return walkSet; }, paint, camera, limits: () => [MIN_DIST, maxDist()], lockQuality() { fps.lock = true; }, step: stepAmbient, edgePan, stop() { cancelAnimationFrame(raf); raf = 0; running = false; }, tick(dt) { refine(1e9); stepCamera(dt); stepAnims(dt); stepGhost(dt); stepAmbient(dt); paint(performance.now()); } },
    destroy() {
      running = false; cancelAnimationFrame(raf); raf = 0; ro.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      canvas.removeEventListener('pointerdown', onDown); canvas.removeEventListener('pointermove', onMove); canvas.removeEventListener('pointerup', onUp); canvas.removeEventListener('pointercancel', onUp);
      canvas.removeEventListener('wheel', onWheel); canvas.removeEventListener('contextmenu', ctxMenu);
      const shared = new Set([cityMat, landMat, rimMat, ghostMat, smokeMat]);
      for (const b of batches.values()) if (b.im) b.im.dispose();
      const seen = new Set([...batches.values()].map((b) => b.m.geo)); // la geometría de los edificios se guarda entre visitas
      for (const b of batches.values()) b.m.geo.dispose(); // se libera la memoria de la gráfica; se vuelve a subir al entrar
      scene.traverse((o) => { if (o.isInstancedMesh) o.dispose(); if (o.geometry && !seen.has(o.geometry)) o.geometry.dispose(); if (o.material && !shared.has(o.material)) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } });
      if (sun.shadow.map) sun.shadow.map.dispose(); if (tSun.shadow.map) tSun.shadow.map.dispose();
      haloT.dispose(); coin.dispose(); renderer.renderLists.dispose(); canvas.remove();
    },
  };
}
