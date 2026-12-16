// Vista 3D del pueblo: una maqueta con la sierra, olivares, dehesa y el pueblo que va creciendo.
// Se gira con un dedo, se acerca pellizcando y se toca un solar para construir.
import * as THREE from './lib/three.min.js';
import { model, Builder, olive, oak, pine, bush, PAL } from './pueblo-modelos.js';

export const N = 10;                       // el pueblo tiene N × N solares
const HALF = N / 2, R = 13.6, BASE = -1.75;
const DEG = Math.PI / 180;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const tileXZ = (i) => [(i % N) - (N - 1) / 2, Math.floor(i / N) - (N - 1) / 2];
const STREETS = new Set(['calle', 'plaza']);
const WALK = new Set(['calle', 'plaza']);

// ---------------- Ruido para el paisaje ----------------
const hash2 = (x, z, s) => { let h = (Math.imul(x, 374761393) + Math.imul(z, 668265263) + Math.imul(s, 1442695041)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function vnoise(x, z, s) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  return lerp(lerp(hash2(xi, zi, s), hash2(xi + 1, zi, s), u), lerp(hash2(xi, zi + 1, s), hash2(xi + 1, zi + 1, s), u), v);
}
const fbm = (x, z, s) => vnoise(x, z, s) * 0.55 + vnoise(x * 2.03, z * 2.03, s + 1) * 0.3 + vnoise(x * 4.1, z * 4.1, s + 2) * 0.15;
const PATH = [[0.2, 5.3], [0.5, 6.8], [1.5, 8.4], [1.2, 10.2], [2.3, 11.9], [3.1, 13.9]];
const PATH2 = [[5.3, -1.2], [6.8, -1.6], [8.4, -0.8], [10.2, -1.5], [12.0, -0.6], [13.9, -0.9]];
const POND = { x: -8.2, z: 3.9, r: 1.2 };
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
function sierraF(x, z) {
  const r = Math.hypot(x, z), ang = Math.atan2(x, -z);
  const sec = Math.exp(-(ang * ang) / (2 * 0.8 * 0.8)) + 0.6 * Math.exp(-((ang + 1.25) ** 2) / (2 * 0.45 * 0.45));
  return smooth(7.0, 11.2, r) * Math.min(1, sec);
}
function height(x, z) {
  const d = Math.max(Math.abs(x), Math.abs(z)) - (HALF + 0.35);
  const f = smooth(0, 3.4, d);
  let h = (fbm(x * 0.3, z * 0.3, 3) - 0.42) * 1.9 * f;
  const sf = sierraF(x, z);
  if (sf > 0) { const rn = 1 - Math.abs(vnoise(x * 0.42, z * 0.42, 9) * 2 - 1); h += sf * (1.5 + 3.1 * rn * rn + 0.9 * fbm(x * 0.9, z * 0.9, 11)); }
  const pd = pathDist(x, z);
  if (pd < 0.7) h = lerp(h * 0.45, h, smooth(0.15, 0.7, pd));
  const dp = Math.hypot(x - POND.x, z - POND.z);
  if (dp < POND.r + 0.7) h = lerp(-0.12, h, smooth(POND.r - 0.1, POND.r + 0.7, dp));
  return h;
}
const inTown = (x, z, m = 0.6) => Math.abs(x) < HALF + m && Math.abs(z) < HALF + m;
const oliveZone = (x, z) => fbm(x * 0.2 + 5, z * 0.2 - 3, 21) > 0.5 && sierraF(x, z) < 0.25 && !inTown(x, z, 1.0) && pathDist(x, z) > 0.45 && Math.hypot(x - POND.x, z - POND.z) > POND.r + 0.5;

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
  const J = 34, K = 132;
  const ring = [];
  for (let j = 0; j <= J; j++) {
    const r = (R * j) / J, row = [];
    for (let k = 0; k < K; k++) {
      const a = (2 * Math.PI * k) / K;
      let x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (j > 0 && j < J && !inTown(x, z, 0.2)) { x += (hash2(j, k, 5) - 0.5) * 0.16; z += (hash2(j, k, 6) - 0.5) * 0.16; }
      row.push([x, height(x, z), z]);
    }
    ring.push(row);
  }
  const P = [], C = [], col = new THREE.Color();
  const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), nn = new THREE.Vector3();
  const tri = (a, b, c) => {
    // orden antihorario visto desde arriba
    e1.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); e2.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]); nn.crossVectors(e1, e2);
    if (nn.y < 0) { const t = b; b = c; c = t; nn.negate(); }
    nn.normalize();
    const cx = (a[0] + b[0] + c[0]) / 3, cy = (a[1] + b[1] + c[1]) / 3, cz = (a[2] + b[2] + c[2]) / 3;
    groundColor(col, cx, cy, cz, nn.y);
    const f = 1 + (hash2(Math.round(cx * 50), Math.round(cz * 50), 77) - 0.5) * 0.07;
    for (const v of [a, b, c]) { P.push(v[0], v[1], v[2]); C.push(col.r * f, col.g * f, col.b * f); }
  };
  for (let j = 0; j < J; j++) for (let k = 0; k < K; k++) {
    const k2 = (k + 1) % K, a = ring[j][k], b = ring[j][k2], c = ring[j + 1][k], d = ring[j + 1][k2];
    if (j === 0) tri(a, c, d); else { tri(a, c, d); tri(a, d, b); }
  }
  const terrain = mesh(P, C, landMat);
  terrain.receiveShadow = true;
  group.add(terrain);
  // canto de la maqueta (estratos de tierra) y base
  const SP = [], SC = [];
  const bands = [[0x6F5844, 0.2], [0xBFA27C, 0.0], [0xA3866A, 0.0]];
  for (let k = 0; k < K; k++) {
    const p = ring[J][k], q = ring[J][(k + 1) % K];
    const ys = (h) => [h, h - 0.2, Math.min(h - 0.25, -0.8), BASE];
    const A = ys(p[1]), B = ys(q[1]);
    for (let s = 0; s < 3; s++) {
      col.set(bands[s][0]); const f = 1 + (hash2(k, s, 3) - 0.5) * 0.06;
      const quad = [[p[0], A[s], p[2]], [q[0], B[s], q[2]], [q[0], B[s + 1], q[2]], [p[0], A[s + 1], p[2]]];
      for (const idx of [0, 2, 1, 0, 3, 2]) { const v = quad[idx]; SP.push(v[0], v[1], v[2]); SC.push(col.r * f, col.g * f, col.b * f); }
    }
    col.set(0x86684F);
    SP.push(0, BASE, 0, q[0], BASE, q[2], p[0], BASE, p[2]); SC.push(col.r, col.g, col.b, col.r, col.g, col.b, col.r, col.g, col.b);
  }
  group.add(mesh(SP, SC, landMat));
  // sombra suave debajo
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(R * 3.2, R * 3.2), new THREE.MeshBasicMaterial({ map: shadowTex(), transparent: true, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2; sh.position.y = BASE - 0.4; sh.renderOrder = -1;
  group.add(sh);
  // agua de la charca
  const pond = new THREE.Mesh(new THREE.CircleGeometry(POND.r + 0.25, 20), new THREE.MeshLambertMaterial({ color: 0x79AFC0, transparent: true, opacity: 0.92 }));
  pond.rotation.x = -Math.PI / 2; pond.position.set(POND.x, -0.06, POND.z); pond.receiveShadow = true;
  group.add(pond);
  group.add(buildTrees());
  return group;
}
function groundColor(col, x, y, z, ny) {
  const dp = Math.hypot(x - POND.x, z - POND.z);
  if (dp < POND.r + 0.35) return col.set(dp < POND.r + 0.1 ? 0x8C9B6E : 0xA6AE7C);
  if (inTown(x, z, 0.35)) return col.set(0xADBB7E);
  const pd = pathDist(x, z);
  if (pd < 0.26) return col.set(0xD9C79F);
  const sf = sierraF(x, z), slope = 1 - ny;
  if (y > 4.4 || (slope > 0.62 && y > 2.2)) return col.set(fbm(x, z, 31) > 0.5 ? 0xA9A08F : 0x9C9483);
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
function treeGeo(fn, s) { const b = new Builder(11); fn(b, 0, 0, s); return b.build().solid; }
function buildTrees() {
  const g = new THREE.Group();
  const lists = { olive: [], oak: [], pine: [], bush: [] };
  const ok = (x, z) => Math.hypot(x, z) < R - 0.45 && !inTown(x, z, 0.9) && pathDist(x, z) > 0.4 && Math.hypot(x - POND.x, z - POND.z) > POND.r + 0.45;
  // olivares en hileras
  const ca = Math.cos(0.35), sa = Math.sin(0.35);
  for (let i = -24; i <= 24; i++) for (let k = -24; k <= 24; k++) {
    const u = i * 0.6, v = k * 0.6, x = u * ca - v * sa, z = u * sa + v * ca;
    if (!ok(x, z) || !oliveZone(x, z)) continue;
    lists.olive.push([x, z, 0.85 + hash2(i, k, 1) * 0.25, hash2(i, k, 2) * 6.28]);
  }
  // dehesa, pinos y monte bajo
  let seed = 1;
  const rnd = () => hash2(seed++, 17, 99);
  for (let n = 0; n < 900 && lists.oak.length < 46; n++) {
    const a = rnd() * 6.28, r = 6.5 + rnd() * (R - 7), x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (!ok(x, z) || oliveZone(x, z) || sierraF(x, z) > 0.3) continue;
    if (fbm(x * 0.25, z * 0.25, 71) < 0.45) continue;
    if (lists.oak.some(([ox, oz]) => Math.hypot(ox - x, oz - z) < 0.8)) continue;
    lists.oak.push([x, z, 1.0 + rnd() * 0.5, rnd() * 6.28]);
  }
  for (let n = 0; n < 1600 && lists.pine.length < 80; n++) {
    const a = rnd() * 6.28, r = 7 + rnd() * (R - 7.3), x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (!ok(x, z) || sierraF(x, z) < 0.35) continue;
    const y = height(x, z); if (y > 3.9 || y < 0.6) continue;
    if (lists.pine.some(([ox, oz]) => Math.hypot(ox - x, oz - z) < 0.55)) continue;
    lists.pine.push([x, z, 1.0 + rnd() * 0.5, rnd() * 6.28]);
  }
  for (let n = 0; n < 2000 && lists.bush.length < 220; n++) {
    const a = rnd() * 6.28, r = 6.2 + rnd() * (R - 6.5), x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (!ok(x, z) || oliveZone(x, z)) continue;
    if (sierraF(x, z) < 0.3 && rnd() > 0.25) continue;
    lists.bush.push([x, z, 1.4 + rnd() * 1.6, rnd() * 6.28]);
  }
  const geos = { olive: treeGeo(olive, 1.1), oak: treeGeo(oak, 1.3), pine: treeGeo(pine, 1.4), bush: treeGeo((b, x, z, s) => bush(b, x, z, s, 0x63804B), 1) };
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3();
  for (const [k, list] of Object.entries(lists)) {
    if (!list.length) continue;
    const im = new THREE.InstancedMesh(geos[k], solidMat, list.length);
    list.forEach(([x, z, sc, ry], i) => { q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry); im.setMatrixAt(i, m4.compose(p.set(x, height(x, z) - 0.02, z), q, s.set(sc, sc, sc))); });
    im.castShadow = k !== 'bush'; im.receiveShadow = true;
    im.computeBoundingSphere();
    g.add(im);
  }
  return g;
}
// Solares del pueblo: cuadros un poco más claros que la hierba
function buildPlots() {
  const P = [], C = [], col = new THREE.Color();
  const inset = 0.045, y = 0.006;
  for (let i = 0; i < N * N; i++) {
    const [x, z] = tileXZ(i);
    col.set(0xBAC48C); const f = 1 + (hash2(i, 3, 9) - 0.5) * 0.05;
    const a = x - 0.5 + inset, b = x + 0.5 - inset, c = z - 0.5 + inset, d = z + 0.5 - inset;
    for (const v of [[a, c], [a, d], [b, d], [a, c], [b, d], [b, c]]) { P.push(v[0], y, v[1]); C.push(col.r * f, col.g * f, col.b * f); }
  }
  const m = mesh(P, C, landMat); m.receiveShadow = true; return m;
}

// ---------------- Materiales compartidos ----------------
let solidMat, landMat, glowMat, ghostMat, ghostGlow, smokeMat;
function makeMaterials() {
  solidMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  landMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  glowMat = new THREE.MeshBasicMaterial({ color: 0x3E4A53 });
  ghostMat = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.6, depthWrite: false });
  ghostGlow = new THREE.MeshBasicMaterial({ color: 0x3E4A53, transparent: true, opacity: 0.6, depthWrite: false });
  smokeMat = new THREE.MeshLambertMaterial({ color: 0xF4F2EE, transparent: true, opacity: 0.6, depthWrite: false });
}

// Figuras pequeñas: vecinos, cigüeñas, nubes, pájaros
function personGeo(shirt, legs, hair) {
  const b = new Builder(3);
  b.box(0.026, 0.05, 0.02, 0, 0, 0, legs, { noao: true });
  b.box(0.036, 0.05, 0.026, 0, 0.05, 0, shirt, { noao: true });
  b.ico(0.017, 0, 0.118, 0, 0xE2B791, { noao: true });
  b.ico(0.017, 0, 0.127, -0.004, hair, { noao: true, sy: 0.6 });
  return b.build().solid;
}
function storkGeo() {
  const b = new Builder(5);
  b.ico(0.035, 0, 0.06, 0, 0xF7F6F2, { sx: 0.8, sz: 1.5, noao: true });
  b.cbox(0.052, 0.012, 0.05, 0, 0.068, -0.02, 0x222222, { noao: true });
  b.cyl(0.007, 0.009, 0.05, 4, 0, 0.07, 0.035, 0xF7F6F2, { rx: -0.5, noao: true });
  b.ico(0.014, 0, 0.11, 0.05, 0xF7F6F2, { noao: true });
  b.cone(0.005, 0.05, 4, 0, 0.1, 0.07, 0xD2512E, { rx: Math.PI / 2 + 0.3, noao: true });
  for (const s of [-1, 1]) b.cyl(0.003, 0.003, 0.04, 3, s * 0.01, 0.0, 0, 0xD2512E, { noao: true });
  return b.build().solid;
}
function wingGeo(color = 0xF7F6F2, tip = 0x222222) {
  const b = new Builder(6);
  b.cbox(0.11, 0.006, 0.05, 0.055, 0, 0, color, { noao: true });
  b.cbox(0.045, 0.007, 0.05, 0.12, 0, -0.002, tip, { noao: true });
  return b.build().solid;
}
function cloudGeo(seed) {
  const b = new Builder(seed);
  const n = 4 + (seed % 3);
  for (let i = 0; i < n; i++) b.ico(0.5 + b.rand() * 0.45, (i - n / 2) * 0.55 + b.rand() * 0.2, b.rand() * 0.25, (b.rand() - 0.5) * 0.6, 0xFFFFFF, { det: 1, sy: 0.55, noao: true });
  return b.build().solid;
}

// =====================================================================
// Vista
// =====================================================================
const thumbCache = new Map(); // miniaturas del catálogo (se guardan entre visitas)
let R3 = null; // renderizador compartido entre visitas (se vuelve a crear si el móvil pierde el contexto)

export function webglOK() {
  try { const c = document.createElement('canvas'); return !!c.getContext('webgl2'); } catch (e) { return false; }
}

export function createView(host, opts = {}) {
  if (!solidMat) makeMaterials();
  const reduce = !!opts.reduceMotion;
  if (!R3 || R3.lost) {
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.setClearColor(0x000000, 0);
    R3 = { renderer, lost: false, pr: Math.min(window.devicePixelRatio || 1, 2) };
    renderer.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); R3.lost = true; }, false);
  }
  const renderer = R3.renderer, canvas = renderer.domElement;
  canvas.className = 'pv-canvas';
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Tu pueblo en 3D. Arrastra para girar y pellizca para acercar.');
  host.append(canvas);

  // ---------- escena ----------
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xF2EEE3, 30, 80);
  const hemi = new THREE.HemisphereLight(0xFFF8EE, 0xBBA686, 1.6);
  const sun = new THREE.DirectionalLight(0xFFF2DE, 2.5);
  sun.castShadow = true;
  const sm = Math.min(2048, renderer.capabilities.maxTextureSize || 2048);
  sun.shadow.mapSize.set(sm, sm);
  Object.assign(sun.shadow.camera, { left: -R - 1, right: R + 1, top: R + 1, bottom: -R - 1, near: 1, far: 80 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.025; sun.shadow.radius = 1.6;
  scene.add(hemi, sun, sun.target);
  const land = buildLand();
  scene.add(land);
  scene.add(buildPlots());
  const town = new THREE.Group(); scene.add(town);
  const fx = new THREE.Group(); scene.add(fx);

  // ---------- cámara ----------
  const camera = new THREE.PerspectiveCamera(40, 1, 0.5, 200);
  const HOME = { x: 0, z: 0.4, az: 0.62, el: 0.66, dist: 0 };
  const cur = { x: 0, z: 0.4, az: 0.62, el: 0.66, dist: 24 }, goal = { ...cur };
  let size = { w: 1, h: 1 }, inset = 0, insetGoal = 0, baseFov = 40, framed = false;
  // Encuadre inicial: lo construido, sin acercarse demasiado
  function frameTown() {
    let x0 = 99, x1 = -99, z0 = 99, z1 = -99, n = 0;
    grid.forEach((c, i) => { if (!c) return; const [x, z] = tileXZ(i); x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); n++; });
    const full = fitDist();
    if (!n) { Object.assign(HOME, { x: 0, z: 0.4, dist: full }); return; }
    const ext = Math.max(x1 - x0, z1 - z0) + 1;
    HOME.x = clamp((x0 + x1) / 2, -3, 3) * (ext > 6 ? 0.3 : 0.8); HOME.z = clamp((z0 + z1) / 2, -3, 3) * (ext > 6 ? 0.3 : 0.8) + 0.3;
    HOME.dist = clamp(6.5 + ext * 1.7, 9.5, full);
  }
  function fitDist() {
    const aspect = size.w / Math.max(1, size.h - insetGoal * 0.6);
    const hf = 2 * Math.atan(Math.tan((baseFov * DEG) / 2) * aspect);
    return clamp(7.6 / Math.tan(hf / 2), 14, 40);
  }
  function applyProjection() {
    const { w, h } = size, s = inset / 2;
    const aspect = w / h;
    baseFov = clamp(2 * Math.atan(Math.tan((38 * DEG) / 2) / aspect) / DEG, 28, 58);
    if (s > 0.5) {
      const H = h + 2 * s;
      camera.aspect = w / H;
      camera.fov = 2 * Math.atan((Math.tan((baseFov * DEG) / 2) * H) / h) / DEG;
      camera.setViewOffset(w, H, 0, 2 * s, w, h);
    } else { camera.clearViewOffset(); camera.aspect = aspect; camera.fov = baseFov; }
    camera.updateProjectionMatrix();
  }
  function placeCamera() {
    const ce = Math.cos(cur.el);
    camera.position.set(cur.x + cur.dist * ce * Math.sin(cur.az), cur.dist * Math.sin(cur.el), cur.z + cur.dist * ce * Math.cos(cur.az));
    camera.lookAt(cur.x, 0.25, cur.z);
    scene.fog.near = cur.dist * 1.15; scene.fog.far = cur.dist * 2.8 + 22;
  }
  function clampGoal() {
    goal.el = clamp(goal.el, 0.3, 1.36);
    goal.dist = clamp(goal.dist, 4.5, 44);
    const lim = goal.dist > 26 ? 2 : 6.5;
    goal.x = clamp(goal.x, -lim, lim); goal.z = clamp(goal.z, -lim, lim);
  }
  function resize() {
    const r = host.getBoundingClientRect();
    size = { w: Math.max(1, Math.round(r.width)), h: Math.max(1, Math.round(r.height)) };
    renderer.setPixelRatio(R3.pr);
    renderer.setSize(size.w, size.h, false);
    applyProjection();
    if (!HOME.dist) { HOME.dist = fitDist(); cur.dist = goal.dist = HOME.dist; }
    if (!framed && grid.some(Boolean)) { framed = true; frameTown(); Object.assign(cur, { x: HOME.x, z: HOME.z, dist: HOME.dist }); Object.assign(goal, cur); placeCamera(); }
    dirty = true;
  }

  // ---------- estado del pueblo ----------
  const slots = new Array(N * N).fill(null);
  let grid = new Array(N * N).fill(null);
  const anims = [];
  let dirty = true, shadowsDirty = true;
  const props = { smoke: [], lamps: [], storks: [], water: [], crops: [] };

  function neighbors(i, g = grid) {
    const x = i % N, y = Math.floor(i / N), is = (j) => !!(g[j] && STREETS.has(g[j].b));
    return { N: y > 0 && is(i - N), S: y < N - 1 && is(i + N), E: x < N - 1 && is(i + 1), W: x > 0 && is(i - 1) };
  }
  function slotKey(c, i) { if (!c) return ''; return c.b === 'calle' ? 'calle:' + JSON.stringify(neighbors(i)) : `${c.b}:${c.v || 0}:${c.r || 0}`; }
  function makeBuilding(c, i, ghost = false) {
    const m = model(c.b, c.v != null ? c.v : i * 7 + 3, c.b === 'calle' ? neighbors(i) : null);
    const g = new THREE.Group();
    const [x, z] = tileXZ(i);
    g.position.set(x, 0, z);
    g.rotation.y = c.b === 'calle' ? 0 : ((c.r || 0) * Math.PI) / 2;
    if (m.solid) { const me = new THREE.Mesh(m.solid, ghost ? ghostMat : solidMat); me.castShadow = !ghost; me.receiveShadow = !ghost; me.userData.i = i; g.add(me); }
    if (m.glow) { const me = new THREE.Mesh(m.glow, ghost ? ghostGlow : glowMat); me.userData.i = i; g.add(me); }
    g.userData = { i, props: m.props, b: c.b };
    return g;
  }
  function setTown(newGrid, ev = {}) {
    grid = newGrid.slice();
    for (let i = 0; i < N * N; i++) {
      const c = grid[i], k = slotKey(c, i);
      const s = slots[i];
      if (s && s.key === k) continue;
      const has = (k) => Array.isArray(ev[k]) && ev[k].includes(i);
      const animKind = has('build') ? 'build' : has('rotate') ? 'rotate' : null;
      if (s) {
        if ((has('remove') || (has('build') && !c)) && !reduce) { const og = s.group; anims.push({ t: 0, d: 0.28, obj: og, kind: 'remove' }); }
        else if (has('build') && !reduce) { const og = s.group; anims.push({ t: 0, d: 0.22, obj: og, kind: 'remove' }); }
        else if (animKind === 'rotate' && !reduce) { s.group.userData.dead = true; }
        else town.remove(s.group);
      }
      if (!c) { slots[i] = null; continue; }
      const g = makeBuilding(c, i);
      town.add(g);
      if (animKind === 'build' && !reduce) { g.scale.set(0.9, 0.01, 0.9); anims.push({ t: s ? -0.15 : 0, d: 0.6, obj: g, kind: 'build' }); dust(i); }
      if (animKind === 'rotate' && !reduce && s) { const from = s.group.rotation.y; town.remove(s.group); const to = g.rotation.y; let d = to - from; while (d < -0.01) d += Math.PI * 2; g.rotation.y = from; anims.push({ t: 0, d: 0.4, obj: g, kind: 'rotate', from, to: from + d }); }
      slots[i] = { key: k, group: g };
    }
    if (!framed && size.w > 1) { framed = true; frameTown(); Object.assign(cur, { x: HOME.x, z: HOME.z, dist: HOME.dist }); Object.assign(goal, cur); placeCamera(); }
    rebuildProps();
    rebuildWalkers();
    shadowsDirty = true; dirty = true;
  }

  // ---------- adornos animados ----------
  const halo = haloTex(), coin = coinTex();
  const smokeGeo = new THREE.IcosahedronGeometry(0.035, 0);
  let smokeMesh = null;
  const storkG = storkGeo(), wingG = wingGeo();
  function rebuildProps() {
    for (const o of [...fx.children]) if (!o.userData.keep) fx.remove(o);
    for (const k of Object.keys(props)) props[k] = [];
    const v = new THREE.Vector3();
    for (const s of slots) {
      if (!s) continue;
      s.group.updateMatrixWorld(true);
      for (const p of s.group.userData.props || []) {
        v.set(p.p[0], p.p[1], p.p[2]).applyMatrix4(s.group.matrixWorld);
        const i = s.group.userData.i;
        if (p.t === 'smoke') { if (s.group.userData.b !== 'casa' || hash2(i, 1, 2) < 0.4) props.smoke.push({ p: v.clone(), ph: hash2(i, 2, 3) * 10 }); }
        else if (p.t === 'lamp') { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, color: 0xFFD08A, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); sp.position.copy(v); sp.scale.setScalar(p.warm ? 0.9 : 0.42); fx.add(sp); props.lamps.push(sp); }
        else if (p.t === 'stork') { const st = new THREE.Mesh(storkG, solidMat); st.position.copy(v); st.rotation.y = hash2(i, 5, 5) * 6.28; st.scale.setScalar(1.2); st.castShadow = false; fx.add(st); props.storks.push({ m: st, ph: hash2(i, 6, 6) * 10, ry: st.rotation.y }); }
        else if (p.t === 'water') { const rg = new THREE.Mesh(new THREE.RingGeometry(0.03, 0.045, 20), new THREE.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0.5, depthWrite: false })); rg.rotation.x = -Math.PI / 2; rg.position.copy(v).y += 0.005; fx.add(rg); props.water.push({ m: rg, r: p.r || 0.25, ph: hash2(i, 7, 7) }); }
        else if (p.t === 'crop') props.crops.push(v.clone());
      }
    }
    const nSmoke = Math.min(props.smoke.length, 12) * 4;
    if (smokeMesh) { fx.remove(smokeMesh); smokeMesh.dispose(); smokeMesh = null; }
    if (nSmoke) { smokeMesh = new THREE.InstancedMesh(smokeGeo, smokeMat, nSmoke); smokeMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); smokeMesh.frustumCulled = false; fx.add(smokeMesh); }
    flyer.visible = props.storks.length > 0;
    applyLight();
  }
  // cigüeña que vuela en círculos
  const flyer = new THREE.Group(); flyer.userData.keep = true;
  { const body = new THREE.Mesh(storkG, solidMat); body.rotation.x = 0.0; flyer.add(body); const wl = new THREE.Mesh(wingG, solidMat), wr = new THREE.Mesh(wingG, solidMat); wl.position.set(0.012, 0.07, 0); wr.position.set(-0.012, 0.07, 0); wr.rotation.y = Math.PI; flyer.add(wl, wr); flyer.userData.w = [wl, wr]; flyer.scale.setScalar(2.2); flyer.visible = false; }
  fx.add(flyer);
  // nubes
  const clouds = [];
  for (let k = 0; k < 3; k++) { const c = new THREE.Mesh(cloudGeo(k + 3), new THREE.MeshLambertMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0.92, depthWrite: false })); c.userData = { keep: true, a: -2.2 + k * 0.9, r: 12.5 + k * 0.8, y: 5.6 + (k % 2) * 0.9 }; c.scale.setScalar(0.55 + (k % 2) * 0.15); fx.add(c); clouds.push(c); }
  // pájaros
  const birds = new THREE.Group(); birds.userData.keep = true;
  for (let k = 0; k < 6; k++) { const bd = new THREE.Group(); const wl = new THREE.Mesh(wingG, new THREE.MeshBasicMaterial({ color: 0x4A4A4A })), wr = wl.clone(); wr.rotation.y = Math.PI; bd.add(wl, wr); bd.userData = { w: [wl, wr], o: [(k % 3) * 0.4 - 0.4, (k % 2) * 0.15, Math.floor(k / 3) * 0.35], ph: k * 0.7 }; bd.scale.setScalar(1.4); birds.add(bd); }
  fx.add(birds);
  // vecinos paseando
  const PEOPLE = [[0x2F5E46, 0x3B3B45, 0x3A2A20], [0xC9A05A, 0x4A4A52, 0x6A4A30], [0x8A3B3B, 0x2F3B55, 0x222222], [0x5E7A99, 0x3B3B45, 0x8A6A40], [0xE7E1D4, 0x4A4035, 0xBDBDBD], [0x6B3A63, 0x2E2E36, 0x3A2A20]].map(([a, b, c]) => personGeo(a, b, c));
  const walkers = [];
  function walkable(i) { const c = grid[i]; return !c || WALK.has(c.b); }
  function rebuildWalkers() {
    const pop = opts.population ? opts.population() : 0;
    const want = reduce ? 0 : Math.min(12, Math.floor(pop / 4));
    const tiles = []; for (let i = 0; i < N * N; i++) if (walkable(i)) tiles.push(i);
    while (walkers.length > want) fx.remove(walkers.pop().m);
    for (const w of walkers) if (!walkable(w.tile)) { w.tile = tiles[Math.floor(Math.random() * tiles.length)]; const [x, z] = tileXZ(w.tile); w.m.position.set(x, 0.02, z); w.to = null; }
    let tries = 0;
    while (walkers.length < want && tiles.length && tries++ < 50) {
      // empiezan cerca de las casas
      const tile = tiles[Math.floor(Math.random() * tiles.length)];
      const m = new THREE.Mesh(PEOPLE[walkers.length % PEOPLE.length], solidMat);
      m.userData.keep = true;
      const [x, z] = tileXZ(tile);
      m.position.set(x + (Math.random() - 0.5) * 0.5, 0.02, z + (Math.random() - 0.5) * 0.5);
      m.scale.setScalar(1.15);
      fx.add(m);
      walkers.push({ m, tile, to: null, wait: Math.random() * 3, sp: 0.18 + Math.random() * 0.08, t: Math.random() * 10 });
    }
  }
  function stepWalkers(dt) {
    for (const w of walkers) {
      w.t += dt;
      if (w.wait > 0) { w.wait -= dt; w.m.position.y = 0.02; continue; }
      if (!w.to) {
        const x = w.tile % N, y = Math.floor(w.tile / N), opt = [];
        if (x > 0) opt.push(w.tile - 1); if (x < N - 1) opt.push(w.tile + 1); if (y > 0) opt.push(w.tile - N); if (y < N - 1) opt.push(w.tile + N);
        const ok = opt.filter(walkable);
        // prefieren calles y plaza
        const streets = ok.filter((j) => grid[j]);
        const pool = streets.length && Math.random() < 0.8 ? streets : ok;
        if (!pool.length) { w.wait = 2; continue; }
        const nt = pool[Math.floor(Math.random() * pool.length)];
        const [tx, tz] = tileXZ(nt);
        w.to = new THREE.Vector3(tx + (Math.random() - 0.5) * 0.45, 0.02, tz + (Math.random() - 0.5) * 0.45); w.next = nt;
      }
      const p = w.m.position, dx = w.to.x - p.x, dz = w.to.z - p.z, d = Math.hypot(dx, dz);
      if (d < 0.02) { w.tile = w.next; w.to = null; if (Math.random() < 0.3) w.wait = 1 + Math.random() * 3; continue; }
      const st = Math.min(d, w.sp * dt);
      p.x += (dx / d) * st; p.z += (dz / d) * st;
      p.y = 0.02 + Math.abs(Math.sin(w.t * 9)) * 0.008;
      w.m.rotation.y = Math.atan2(dx, dz);
    }
  }
  function dust(i) {
    const [x, z] = tileXZ(i);
    for (let k = 0; k < 10; k++) {
      const m = new THREE.Mesh(smokeGeo, smokeMat);
      const a = (k / 10) * Math.PI * 2;
      m.position.set(x + Math.cos(a) * 0.4, 0.04, z + Math.sin(a) * 0.4);
      fx.add(m);
      anims.push({ t: 0, d: 0.8, obj: m, kind: 'dust', dir: [Math.cos(a), Math.sin(a)] });
    }
  }
  function harvestFx() {
    const pts = props.crops.slice(0, 24);
    pts.forEach((p, k) => {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: coin, transparent: true, depthWrite: false, fog: false }));
      sp.position.copy(p); sp.scale.setScalar(0.32);
      fx.add(sp);
      anims.push({ t: -k * 0.08, d: 1.3, obj: sp, kind: 'coin', y0: p.y });
    });
    dirty = true;
  }

  // ---------- selección y vista previa ----------
  const selMat = new THREE.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0.95, depthWrite: false });
  const selFillMat = new THREE.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0.22, depthWrite: false });
  function frame(mat, fillMat) {
    const g = new THREE.Group();
    const t = 0.05, L = 0.98, y = 0.035;
    for (const [w, d, x, z] of [[L, t, 0, -L / 2 + t / 2], [L, t, 0, L / 2 - t / 2], [t, L, -L / 2 + t / 2, 0], [t, L, L / 2 - t / 2, 0]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.02, d), mat); m.position.set(x, y, z); m.renderOrder = 2; g.add(m); }
    if (fillMat) { const f = new THREE.Mesh(new THREE.PlaneGeometry(L, L), fillMat); f.rotation.x = -Math.PI / 2; f.position.y = 0.03; f.renderOrder = 1; g.add(f); }
    g.visible = false; scene.add(g); return g;
  }
  const sel = frame(selMat, selFillMat);
  const srcMat = new THREE.MeshBasicMaterial({ color: 0xE0B84A, transparent: true, opacity: 0.95, depthWrite: false });
  const src = frame(srcMat, null);
  let ghost = null, selIndex = -1;
  function select(i, kind = 'sel') {
    const fr = kind === 'src' ? src : sel;
    if (i < 0) { fr.visible = false; if (kind !== 'src') selIndex = -1; dirty = true; return; }
    const [x, z] = tileXZ(i);
    fr.position.set(x, 0, z); fr.visible = true;
    if (kind !== 'src') selIndex = i;
    dirty = true;
  }
  function preview(i, c) {
    if (ghost) { scene.remove(ghost); ghost = null; }
    if (i >= 0 && c) { ghost = makeBuilding(c, i, true); scene.add(ghost); }
    dirty = true;
  }
  function focus(i, zoomIn = true) {
    const [x, z] = tileXZ(i);
    goal.x = lerp(goal.x, x, 0.85); goal.z = lerp(goal.z, z, 0.85);
    if (zoomIn && goal.dist > 15) goal.dist = 15;
    clampGoal(); if (reduce) Object.assign(cur, goal);
  }

  // ---------- luz ----------
  let lightMode = opts.light || 'auto', L = null, lastLightMin = -1;
  function setLightValues(V, toHost = true) {
    hemi.color.set(V.sky); hemi.groundColor.set(V.gnd); hemi.intensity = V.hemi;
    sun.color.set(V.sun); sun.intensity = V.sunI;
    const az = V.az * DEG, el = V.el * DEG;
    sun.position.set(Math.cos(el) * Math.sin(az) * 30, Math.sin(el) * 30, Math.cos(el) * Math.cos(az) * 30);
    sun.target.position.set(0, 0, 0);
    scene.fog.color.set(V.fog);
    glowMat.color.set(V.glow); ghostGlow.color.set(V.glow);
    for (const sp of props.lamps) sp.material.opacity = V.lamp;
    if (toHost) {
      host.style.background = `linear-gradient(180deg, ${V.bg[0]} 0%, ${V.bg[1]} 100%)`;
      host.classList.toggle('pv-night', V.lamp > 0.8);
    }
    shadowsDirty = true; dirty = true;
  }
  function applyLight() {
    L = lightAt(lightMode);
    setLightValues(L);
    if (opts.onLight) opts.onLight(L);
  }

  // ---------- gestos ----------
  const pts = new Map();
  let gest = null, interacting = false, inertia = { az: 0, el: 0 }, lastMove = 0;
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
  function onDown(e) {
    canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    interacting = true; inertia = { az: 0, el: 0 };
    if (opts.onInteract) opts.onInteract();
    if (pts.size === 1) gest = { type: e.button === 2 || e.shiftKey ? 'pan' : 'rot', x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), moved: 0, vx: 0, vy: 0, lt: performance.now() };
    else if (pts.size === 2) {
      const [a, b] = [...pts.values()];
      gest = { type: 'pinch', d0: Math.hypot(a.x - b.x, a.y - b.y), a0: Math.atan2(b.y - a.y, b.x - a.x), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, dist0: goal.dist, az0: goal.az, x0: goal.x, z0: goal.z, moved: 99 };
    }
  }
  function onMove(e) {
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (!gest) return;
    if (gest.type === 'pinch' && pts.size >= 2) {
      const [a, b] = [...pts.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y), an = Math.atan2(b.y - a.y, b.x - a.x);
      goal.dist = gest.dist0 * (gest.d0 / Math.max(20, d));
      let da = an - gest.a0; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
      goal.az = gest.az0 - da;
      const k = goal.dist * 0.0016, mx = (a.x + b.x) / 2 - gest.mx, my = (a.y + b.y) / 2 - gest.my;
      const rx = Math.cos(goal.az), rz = -Math.sin(goal.az), fx2 = -Math.sin(goal.az), fz = -Math.cos(goal.az);
      goal.x = gest.x0 - rx * mx * k - fx2 * my * k; goal.z = gest.z0 - rz * mx * k - fz * my * k;
      clampGoal(); if (reduce) Object.assign(cur, goal);
      dirty = true; return;
    }
    const dx = e.clientX - gest.x, dy = e.clientY - gest.y, now = performance.now();
    gest.x = e.clientX; gest.y = e.clientY; gest.moved += Math.abs(dx) + Math.abs(dy);
    if (gest.moved < 6) return;
    if (gest.type === 'pan') {
      const k = goal.dist * 0.0016;
      const rx = Math.cos(goal.az), rz = -Math.sin(goal.az), fx2 = -Math.sin(goal.az), fz = -Math.cos(goal.az);
      goal.x -= rx * dx * k + fx2 * dy * k; goal.z -= rz * dx * k + fz * dy * k;
    } else {
      goal.az -= dx * 0.0075; goal.el += dy * 0.0045;
      const dtm = Math.max(1, now - gest.lt); gest.vx = lerp(gest.vx, dx / dtm, 0.5); gest.vy = lerp(gest.vy, dy / dtm, 0.5); gest.lt = now;
    }
    clampGoal(); if (reduce) Object.assign(cur, goal);
    lastMove = now; dirty = true;
  }
  function onUp(e) {
    if (!pts.has(e.pointerId)) return;
    pts.delete(e.pointerId);
    if (gest && gest.type !== 'pinch' && pts.size === 0) {
      const el = performance.now() - gest.t;
      if (gest.moved < 9 && el < 600) tap(e.clientX, e.clientY);
      else if (!reduce && performance.now() - lastMove < 60) inertia = { az: -gest.vx * 0.0075 * 16, el: gest.vy * 0.0045 * 16 };
    }
    if (pts.size === 1) { const [a] = [...pts.values()]; gest = { type: 'rot', x: a.x, y: a.y, sx: a.x, sy: a.y, t: performance.now(), moved: 99, vx: 0, vy: 0, lt: performance.now() }; }
    if (pts.size === 0) { gest = null; interacting = false; }
  }
  function onWheel(e) { e.preventDefault(); goal.dist *= Math.exp(e.deltaY * 0.0012); clampGoal(); if (reduce) Object.assign(cur, goal); dirty = true; }
  function tap(cx, cy) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    let idx = -1;
    const hits = ray.intersectObjects(town.children, true);
    for (const h of hits) { if (h.object.userData.i != null) { idx = h.object.userData.i; break; } }
    if (idx < 0 && ray.ray.intersectPlane(plane, hit)) {
      const x = Math.round(hit.x + (N - 1) / 2), z = Math.round(hit.z + (N - 1) / 2);
      if (x >= 0 && x < N && z >= 0 && z < N && Math.abs(hit.x - (x - (N - 1) / 2)) <= 0.5 && Math.abs(hit.z - (z - (N - 1) / 2)) <= 0.5) idx = z * N + x;
    }
    if (opts.onTap) opts.onTap(idx);
  }
  const ctxMenu = (e) => e.preventDefault();
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);
  canvas.addEventListener('wheel', onWheel, { passive: false });
  canvas.addEventListener('contextmenu', ctxMenu);

  // ---------- bucle de dibujo ----------
  let raf = 0, lastT = performance.now(), lastDraw = 0, time = 0, running = true, slowFrames = 0, sampleN = 0, sampleSum = 0;
  const easeOutBack = (t) => { const c1 = 1.5, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
  function stepCamera(dt) {
    if (Math.abs(inertia.az) > 1e-4 || Math.abs(inertia.el) > 1e-4) {
      goal.az += inertia.az * dt * 60 / 16; goal.el += inertia.el * dt * 60 / 16; clampGoal();
      const k = Math.exp(-dt * 4); inertia.az *= k; inertia.el *= k;
    }
    const k = reduce ? 1 : 1 - Math.exp(-dt * 11);
    let moving = false;
    for (const key of ['x', 'z', 'az', 'el', 'dist']) {
      const d = goal[key] - cur[key];
      if (Math.abs(d) > (key === 'dist' ? 0.003 : 0.0004)) { cur[key] += d * k; moving = true; } else cur[key] = goal[key];
    }
    const di = insetGoal - inset;
    if (Math.abs(di) > 0.5) { inset += di * (reduce ? 1 : 1 - Math.exp(-dt * 12)); applyProjection(); moving = true; } else if (inset !== insetGoal) { inset = insetGoal; applyProjection(); moving = true; }
    if (moving) placeCamera();
    return moving;
  }
  function stepAnims(dt) {
    for (let k = anims.length - 1; k >= 0; k--) {
      const a = anims[k]; a.t += dt;
      const t = clamp(a.t / a.d, 0, 1);
      if (a.t < 0) continue;
      if (a.kind === 'build') { const s = easeOutBack(t); a.obj.scale.set(lerp(0.9, 1, t), Math.max(0.01, s), lerp(0.9, 1, t)); }
      else if (a.kind === 'remove') { a.obj.scale.set(1 - t * 0.2, Math.max(0.01, 1 - t), 1 - t * 0.2); }
      else if (a.kind === 'rotate') { a.obj.rotation.y = lerp(a.from, a.to, 1 - Math.pow(1 - t, 3)); }
      else if (a.kind === 'dust') { a.obj.position.x += a.dir[0] * dt * 0.35; a.obj.position.z += a.dir[1] * dt * 0.35; a.obj.position.y += dt * 0.15; a.obj.scale.setScalar(1.6 * (1 - t) + 0.2); }
      else if (a.kind === 'coin') { a.obj.position.y = a.y0 + t * 0.9; a.obj.material.opacity = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3; }
      if (t >= 1) {
        anims.splice(k, 1);
        if (a.kind === 'remove' || a.kind === 'dust' || a.kind === 'coin') { (a.obj.parent || scene).remove(a.obj); if (a.kind === 'coin') a.obj.material.dispose(); }
        if (a.kind === 'build') a.obj.scale.set(1, 1, 1);
      }
      if (a.kind === 'build' || a.kind === 'remove' || a.kind === 'rotate') shadowsDirty = true;
    }
    return anims.length > 0;
  }
  const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), pv = new THREE.Vector3(), sv = new THREE.Vector3();
  function stepAmbient(dt) {
    time += dt;
    // humo
    if (smokeMesh) {
      let n = 0;
      for (const s of props.smoke.slice(0, 12)) for (let k = 0; k < 4; k++) {
        const t = ((time * 0.16 + s.ph + k / 4) % 1);
        pv.set(s.p.x + Math.sin(t * 4 + s.ph) * 0.03 + t * 0.16, s.p.y + t * 0.5, s.p.z + t * 0.06);
        const sc = Math.sin(t * Math.PI) * (0.45 + t * 1.3);
        smokeMesh.setMatrixAt(n++, m4.compose(pv, qq.identity(), sv.set(sc, sc, sc)));
      }
      smokeMesh.instanceMatrix.needsUpdate = true;
    }
    for (const s of props.storks) { const b = Math.sin(time * 1.3 + s.ph); s.m.rotation.y = s.ry + Math.sin(time * 0.4 + s.ph) * 0.6; s.m.rotation.x = b > 0.85 ? (b - 0.85) * 2.5 : 0; }
    for (const w of props.water) { const t = (time * 0.5 + w.ph) % 1; w.m.scale.setScalar(1 + t * (w.r / 0.045)); w.m.material.opacity = 0.45 * (1 - t); }
    if (flyer.visible) {
      const a = time * 0.16, r = 7.5;
      flyer.position.set(Math.cos(a) * r, 3.4 + Math.sin(time * 0.5) * 0.3, Math.sin(a) * r);
      flyer.rotation.set(0, -a, 0.25);
      const f = Math.sin(time * 5) * 0.5 * (Math.sin(time * 0.7) > 0.3 ? 1 : 0.15);
      flyer.userData.w[0].rotation.z = f; flyer.userData.w[1].rotation.z = -f;
    }
    for (const c of clouds) { const u = c.userData, a = u.a + Math.sin(time * 0.02 + u.a) * 0.5; c.position.set(Math.sin(a) * u.r, u.y, -Math.cos(a) * u.r); c.rotation.y = -a; }
    {
      const a = -time * 0.1;
      birds.position.set(Math.cos(a) * 10, 4.3, Math.sin(a) * 10 - 1);
      birds.rotation.y = -a + Math.PI;
      for (const bd of birds.children) { const [ox, oy, oz] = bd.userData.o; bd.position.set(ox, oy + Math.sin(time * 2 + bd.userData.ph) * 0.05, oz); const f = Math.sin(time * 9 + bd.userData.ph) * 0.6; bd.userData.w[0].rotation.z = f; bd.userData.w[1].rotation.z = -f; }
    }
    stepWalkers(dt);
    // marco de selección que late suavemente
    if (sel.visible) selMat.opacity = 0.65 + 0.35 * Math.sin(time * 4);
    if (ghost) ghost.position.y = 0.04 + Math.sin(time * 3) * 0.02;
  }
  function loop(now) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.06, (now - lastT) / 1000); lastT = now;
    const camMoving = stepCamera(dt);
    const animating = stepAnims(dt);
    const busy = camMoving || animating || interacting;
    // en reposo basta con 30 imágenes por segundo para los adornos; con «reducir movimiento», solo cuando cambia algo
    if (!busy) {
      if (reduce && !dirty) return;
      if (!reduce && now - lastDraw < 31) return;
    }
    const ddt = Math.min(0.1, (now - (lastDraw || now)) / 1000);
    lastDraw = now;
    if (!reduce) stepAmbient(ddt); else { if (sel.visible) selMat.opacity = 0.9; }
    const min = new Date().getMinutes();
    if (lightMode === 'auto' && min !== lastLightMin) { lastLightMin = min; applyLight(); }
    if (shadowsDirty) { renderer.shadowMap.needsUpdate = true; shadowsDirty = false; }
    const t0 = performance.now();
    renderer.render(scene, camera);
    dirty = false;
    // si el móvil va justo, se baja un poco la resolución
    if (busy) {
      sampleSum += performance.now() - t0 + (dt * 1000 > 40 ? 20 : 0); sampleN++;
      if (sampleN >= 40) { if (sampleSum / sampleN > 24 && R3.pr > 1) { R3.pr = Math.max(1, R3.pr - 0.25); renderer.setPixelRatio(R3.pr); renderer.setSize(size.w, size.h, false); } sampleN = 0; sampleSum = 0; }
    }
  }
  const ro = new ResizeObserver(() => resize());
  ro.observe(host);
  const onVis = () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else if (running && !raf) { lastT = performance.now(); raf = requestAnimationFrame(loop); } };
  document.addEventListener('visibilitychange', onVis);
  resize(); placeCamera(); applyLight();
  raf = requestAnimationFrame(loop);

  // ---------- fotos (miniaturas del catálogo y foto del pueblo) ----------
  function readTarget(w, h, render) {
    const ss = 2, rt = new THREE.WebGLRenderTarget(w * ss, h * ss);
    rt.texture.colorSpace = THREE.SRGBColorSpace;
    renderer.setRenderTarget(rt);
    renderer.setClearColor(0x000000, 0); renderer.clear();
    render();
    const buf = new Uint8Array(w * ss * h * ss * 4);
    renderer.readRenderTargetPixels(rt, 0, 0, w * ss, h * ss, buf);
    renderer.setRenderTarget(null);
    rt.dispose();
    const big = document.createElement('canvas'); big.width = w * ss; big.height = h * ss;
    const bg = big.getContext('2d'), img = bg.createImageData(w * ss, h * ss);
    const row = w * ss * 4;
    for (let y = 0; y < h * ss; y++) img.data.set(buf.subarray((h * ss - 1 - y) * row, (h * ss - y) * row), y * row);
    bg.putImageData(img, 0, 0);
    const out = document.createElement('canvas'); out.width = w; out.height = h;
    return { out, big };
  }
  const thumbScene = new THREE.Scene();
  const tHemi = new THREE.HemisphereLight(0xFFF8EE, 0xBBA686, 1.7), tSun = new THREE.DirectionalLight(0xFFF2DE, 2.5);
  tSun.position.set(2.2, 4, 3); tSun.castShadow = true; tSun.shadow.mapSize.set(512, 512);
  Object.assign(tSun.shadow.camera, { left: -0.9, right: 0.9, top: 0.9, bottom: -0.9, near: 0.5, far: 12 }); tSun.shadow.bias = -0.0005; tSun.shadow.normalBias = 0.01;
  thumbScene.add(tHemi, tSun);
  const tCam = new THREE.PerspectiveCamera(28, 1, 0.1, 30);
  const tGround = new THREE.Mesh(new THREE.PlaneGeometry(1.04, 1.04), new THREE.MeshLambertMaterial({ color: 0xBAC48C }));
  tGround.rotation.x = -Math.PI / 2; tGround.position.y = -0.002; tGround.receiveShadow = true; thumbScene.add(tGround);
  function thumb(id) {
    if (thumbCache.has(id)) return thumbCache.get(id);
    const g = makeBuilding({ b: id, v: 0, r: 0 }, 0);
    g.position.set(0, 0, 0); thumbScene.add(g);
    const box = new THREE.Box3().setFromObject(g); const hgt = box.max.y;
    tCam.position.set(1.75, 1.35 + hgt * 0.55, 2.2); tCam.lookAt(0, hgt * 0.36, 0);
    const z = 1 + Math.max(0, hgt - 0.8) * 0.45; tCam.position.multiplyScalar(z); tCam.lookAt(0, hgt * 0.38, 0);
    const { out, big } = readTarget(144, 144, () => { renderer.shadowMap.needsUpdate = true; renderer.render(thumbScene, tCam); });
    thumbScene.remove(g);
    out.getContext('2d').drawImage(big, 0, 0, 144, 144);
    const url = out.toDataURL('image/png');
    thumbCache.set(id, url);
    shadowsDirty = true;
    return url;
  }
  // Foto del pueblo para la pantalla de inicio: siempre de día y encuadrando lo construido
  function snapshot() {
    const w = 640, h = 380, D = LIGHTS.tarde;
    frameTown();
    const c = new THREE.PerspectiveCamera(30, w / h, 0.5, 200);
    const az = 0.62, el = 0.6, d = clamp(HOME.dist * 1.05, 10, 30);
    c.position.set(HOME.x + d * Math.cos(el) * Math.sin(az), d * Math.sin(el), HOME.z + d * Math.cos(el) * Math.cos(az)); c.lookAt(HOME.x, 0.1, HOME.z);
    const vis = [sel.visible, src.visible, ghost ? ghost.visible : false];
    sel.visible = src.visible = false; if (ghost) ghost.visible = false;
    const fogN = scene.fog.near, fogF = scene.fog.far; scene.fog.near = d * 1.2; scene.fog.far = d * 3 + 22;
    setLightValues(D, false);
    const { out, big } = readTarget(w, h, () => { renderer.shadowMap.needsUpdate = true; renderer.render(scene, c); });
    setLightValues(L, false);
    scene.fog.near = fogN; scene.fog.far = fogF;
    sel.visible = vis[0]; src.visible = vis[1]; if (ghost) ghost.visible = vis[2];
    const g = out.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, D.bg[0]); gr.addColorStop(1, D.bg[1]);
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.drawImage(big, 0, 0, w, h);
    dirty = true;
    try { return out.toDataURL('image/jpeg', 0.82); } catch (e) { return null; }
  }

  // ---------- API ----------
  return {
    setTown, select, preview, focus, harvestFx, thumb, snapshot,
    setInset(px) { insetGoal = Math.max(0, px); if (reduce) { inset = insetGoal; applyProjection(); placeCamera(); } dirty = true; },
    zoom(f) { goal.dist *= f; clampGoal(); if (reduce) Object.assign(cur, goal); dirty = true; },
    rotate(dir) { goal.az += dir * Math.PI / 4; if (reduce) Object.assign(cur, goal); dirty = true; },
    home() { frameTown(); Object.assign(goal, { x: HOME.x, z: HOME.z, az: Math.round((goal.az - HOME.az) / (2 * Math.PI)) * 2 * Math.PI + HOME.az, el: HOME.el, dist: HOME.dist }); inertia = { az: 0, el: 0 }; if (reduce) Object.assign(cur, goal); dirty = true; },
    setLight(m) { lightMode = m; applyLight(); return LIGHT_NAMES[m] || ''; },
    get light() { return lightMode; },
    stats() { const i = renderer.info.render; return { tris: i.triangles, calls: i.calls, pr: R3.pr }; },
    refreshWalkers() { rebuildWalkers(); },
    // posición en pantalla del centro de un solar (para pruebas automáticas)
    screenOf(i) { const [x, z] = tileXZ(i); const v = new THREE.Vector3(x, 0.05, z).project(camera); const r = canvas.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; },
    destroy() {
      running = false; cancelAnimationFrame(raf); raf = 0; ro.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      canvas.removeEventListener('pointerdown', onDown); canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp); canvas.removeEventListener('pointercancel', onUp);
      canvas.removeEventListener('wheel', onWheel); canvas.removeEventListener('contextmenu', ctxMenu);
      scene.traverse((o) => { if (o.isInstancedMesh) o.dispose(); if (o.material && o.material !== solidMat && o.material !== landMat && o.material !== glowMat && o.material !== ghostMat && o.material !== ghostGlow && o.material !== smokeMat) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } });
      land.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
      halo.dispose(); coin.dispose();
      renderer.renderLists.dispose();
      canvas.remove();
    },
  };
}
