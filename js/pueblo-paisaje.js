// Paisaje del pueblo en 3D: suelo con sus cuestas y muros, río, puentes, calles, linde, campo de alrededor hasta el horizonte,
// arboleda y cielo. Las alturas y las reglas están en pueblo-terreno.js; la cámara, los edificios y los gestos, en pueblo3d.js.
// El mundo se dibuja por trozos de 24 × 24 casillas: al construir solo se rehace el trozo que cambia.
import * as THREE from './lib/three.min.js';
import { Builder, olive, oak, pine, bush, model } from './pueblo-modelos.js';
import { firmesDe } from './libre/firmes.js';
import { cerca, cieloDeCerca, sombraDeHojas, CERCA_SUELO, CAPA, girada, REFLEJO, uCielo, uSol, uSolCol } from './pueblo-cerca.js';
import { menos } from './libre/casillas.js';
import { N, CELL, HALF, PS, NP, K, WATER_Y, BED_Y, heightAt, cornerH, cellX, parcelOf, parcelXY, hash2, vnoise, fbm, smooth, terrain } from './pueblo-terreno.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const CH = 24, NC = N / CH;             // casillas por trozo y trozos por lado
const TILE = 6, FAR_TREES = 57;         // lado de una tesela de arboleda y hasta dónde hay árboles, en unidades
const NT = Math.ceil((FAR_TREES * 2) / TILE);

// ---------------- Material del suelo ----------------
// Un solo material para todo el suelo: el alfa del color dice si es terreno del pueblo (1) o campo de fuera (0).
// La retícula se pinta aquí, así que sigue las cuestas; lo de fuera se apaga un poco más mientras se construye.
export const uGrid = { value: 0 }, uGridCol = { value: new THREE.Color(0xFFFFFF) }, uDim = { value: 0 }, uTime = { value: 0 };
export function makeLandMat() {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: 0 });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uGrid, uGridCol, uDim });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vOwn, vCapa; varying vec2 vLand;')
      .replace('#include <color_vertex>', '#include <color_vertex>\n\tvOwn = mod(color.a, 2.0); vCapa = floor(color.a * 0.5 + 0.01); vColor.a = 1.0;').replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvLand = (modelMatrix * vec4(position, 1.0)).xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vOwn, vCapa; varying vec2 vLand; uniform float uGrid; uniform vec3 uGridCol; uniform float uDim;')
      .replace('#include <color_fragment>', `#include <color_fragment>
	float lum = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
	diffuseColor.rgb = mix(mix(diffuseColor.rgb, vec3(lum) * vec3(0.80, 0.86, 0.92), 0.55) * 0.66, diffuseColor.rgb, clamp(vOwn + 1.0 - uDim, 0.0, 1.0));
	if (uGrid > 0.003 && vOwn > 0.5) {
		vec2 w = fwidth(vLand) + 1e-4, a = abs(fract(vLand / ${CELL.toFixed(1)} + 0.5) - 0.5) * ${CELL.toFixed(1)}, b = abs(fract(vLand / 3.0 + 0.5) - 0.5) * 3.0;
		vec2 la = (1.0 - smoothstep(vec2(0.006), vec2(0.006) + w * 1.1, a)) * clamp(0.11 / w, 0.0, 1.0), lb = (1.0 - smoothstep(vec2(0.012), vec2(0.012) + w * 1.2, b)) * clamp(0.6 / w, 0.0, 1.0);
		diffuseColor.rgb = mix(diffuseColor.rgb, uGridCol, uGrid * max(max(la.x, la.y) * 0.75, max(lb.x, lb.y)));
	}`);
    cerca(sh, CERCA_SUELO);
  };
  mat.customProgramCacheKey = () => 'pueblo-suelo';
  return mat;
}
function makeWaterMat() {
  const mat = new THREE.MeshLambertMaterial({ color: 0x6CA3B8 });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uTime, uDim, uCielo, uSol, uSolCol });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vLand; varying vec3 vPw;').replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvPw = (modelMatrix * vec4(position, 1.0)).xyz; vLand = vPw.xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vLand; varying vec3 vPw; uniform float uTime;
#ifdef FINO
${REFLEJO}
#endif
float h21(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
	float w = fwidth(vLand.x) + fwidth(vLand.y), k = clamp(0.35 / (w + 0.01), 0.0, 1.0);
	float a = vn(vec2(vLand.x * 2.6 + vn(vLand * 1.3) * 1.5, vLand.y * 1.15 - uTime * 0.55)), b = vn(vec2(vLand.x * 7.0, vLand.y * 2.6 - uTime * 0.9));
	diffuseColor.rgb *= 0.86 + 0.26 * a;
	diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.82, 0.92, 0.95), smoothstep(0.66, 0.86, a * 0.55 + b * 0.5) * 0.55 * k);`)
      // en los niveles altos, el agua refleja el cielo y brilla al sol
      .replace('#include <opaque_fragment>', `#ifdef FINO
	{ float luz = dot(outgoingLight, vec3(0.333)) / max(dot(diffuseColor.rgb, vec3(0.333)), 0.01), q = clamp(0.05 / (w + 0.0001), 0.0, 1.0); vec2 p = vec2(vLand.x * 4.2 + vn(vLand * 2.1) * 1.2, vLand.y * 3.1 - uTime * 0.6), p2 = vec2(vLand.x * 13.0 + uTime * 0.25, vLand.y * 11.0 - uTime * 1.1), e = vec2(0.14, 0.0);
	vec2 g = vec2(vn(p + e.xy) - vn(p - e.xy), vn(p + e.yx) - vn(p - e.yx)) * 0.42 + vec2(vn(p2 + e.xy) - vn(p2 - e.xy), vn(p2 + e.yx) - vn(p2 - e.yx)) * 0.3 * q;
	vec3 n = normalize(vec3(-g.x, 1.0, -g.y)), ve = normalize(cameraPosition - vPw), r = reflect(-ve, n); r.y = abs(r.y); float f = 0.05 + 0.95 * pow(1.0 - max(dot(ve, n), 0.0), 4.0);
	vec3 fondo = mix(vec3(0.035, 0.115, 0.12), vec3(0.09, 0.24, 0.235), a) * luz, espuma = diffuseColor.rgb * luz * smoothstep(0.7, 0.92, a * 0.55 + b * 0.5) * 0.35 * k;
	outgoingLight = mix(fondo, reflejo(r), min(1.0, f + 0.1)) + espuma + uSolCol * pow(max(dot(r, uSol), 0.0), 180.0) * 2.2 * min(1.0, luz); }
	#endif
	#include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => 'pueblo-agua';
  return mat;
}

// ---------------- Mallas de color plano ----------------
const _c = new THREE.Color();
export class Soup { // triángulos sueltos con color
  constructor(suave = false) { this.P = []; this.C = []; this.N = suave ? [] : null; this.capa = 0; } // capa: detalle con el que se ve de cerca (pueblo-cerca.js)
  v(p, c, f, own) { this.P.push(p[0], p[1], p[2]); this.C.push(c.r * f, c.g * f, c.b * f, own + 2 * this.capa); }
  tri(a, b, c, col, f = 1, own = 1) {
    this.v(a, col, f, own); this.v(b, col, f, own); this.v(c, col, f, own); if (!this.N) return;
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z) || 1; for (let i = 0; i < 3; i++) this.N.push(x / l, y / l, z / l);
  }
  // Triángulo suave: cada esquina con su color y su inclinación, [r, g, b, nx, ny, nz]
  suave(p, q, own) { for (let i = 0; i < 3; i++) { this.P.push(...p[i]); this.C.push(q[i][0], q[i][1], q[i][2], own + 2 * this.capa); this.N.push(q[i][3], q[i][4], q[i][5]); } }
  quad(a, b, c, d, col, f = 1, own = 1) { this.tri(a, b, c, col, f, own); this.tri(a, c, d, col, f, own); }
  mesh(mat) {
    if (!this.P.length) return null;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 4));
    if (this.N) g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3)); else g.computeVertexNormals(); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.matrixAutoUpdate = false; return m;
  }
}

// ---------------- Calles ----------------
// list: [[x, y, tipo]]; at(x, y) dice qué hay en una casilla (o null); h(x, z), la altura del suelo. lite: de lejos, un cuadro por casilla
const ST = { camino: { de: 'tierra', y: 0.011, n: 2, c: [0xD9C79F, 0xD0BC90], j: 0.05 }, calle: { de: 'empedrado', y: 0.015, n: 3, c: [0xC9BB9C, 0xBDAC8A], j: 0.08, curb: 0xE4DDCF }, paseo: { de: 'paseo', y: 0.017, n: 2, c: [0xEADFC8, 0xDCCBA8], j: 0.03, curb: 0xBDA983 }, carretera: { de: 'asfalto', y: 0.015, n: 1, c: [0x66676A, 0x66676A], j: 0.05, curb: 0xBDB8AC } };
// Lo mismo, con otro suelo (js/libre/firmes.js). gira: los adoquines van atravesados a la calle
const ST2 = { tierra: { de: 'tierra', c: [0xD9C79F, 0xD0BC90], j: 0.05 }, empedrado: { de: 'empedrado', c: [0xC9BB9C, 0xBDAC8A], j: 0.08, n: 3 }, losas: { de: 'paseo', c: [0xEADFC8, 0xDCCBA8], j: 0.03 }, adoquin: { de: 'adoquin', c: [0xA3A29E, 0xA3A29E], j: 0.02, gira: 1 }, tostado: { de: 'adoquin', c: [0xB9A083, 0xB9A083], j: 0.02, gira: 1 }, espiga: { de: 'espiga', c: [0xB07F69, 0xB07F69], j: 0.02, gira: 1 }, alquitran: { de: 'asfalto', c: [0x66676A, 0x66676A], j: 0.05, raya: 1 }, gastado: { de: 'remiendos', c: [0x92908B, 0x92908B], j: 0.04, raya: 1 } };
const zero = () => 0;
export function streetMesh(list, at, mat, h = zero, lite = false, firme = null) { // firme(x, y): qué suelo lleva la casilla, si no es el de siempre
  const S = new Soup(), col = new THREE.Color();
  const q4 = (x0, z0, x1, z1, y, c, f = 1) => { col.set(c); const a = [x0, h(x0, z0) + y, z0], b = [x0, h(x0, z1) + y, z1], d = [x1, h(x1, z1) + y, z1], e = [x1, h(x1, z0) + y, z0]; S.tri(a, b, d, col, f); S.tri(a, d, e, col, f); };
  const wall = (ax, az, bx, bz, y, c) => { col.set(c); const p = h(ax, az), q = h(bx, bz); S.quad([ax, p + y, az], [ax, p, az], [bx, q, bz], [bx, q + y, bz], col, 0.86); };
  const box = (x0, z0, x1, z1, y, c) => { q4(x0, z0, x1, z1, y, c); wall(x0, z1, x1, z1, y, c); wall(x1, z0, x0, z0, y, c); wall(x1, z1, x1, z0, y, c); wall(x0, z0, x0, z1, y, c); };
  for (const [x, y, k] of list) {
    const f2 = firme && ST2[firme(x, y)], s = f2 ? { ...ST[k], n: 1, ...f2 } : ST[k], x0 = cellX(x) - CELL / 2, z0 = cellX(y) - CELL / 2, x1 = x0 + CELL, z1 = z0 + CELL, W = 0.05, H = 0.032;
    if (lite) { q4(x0, z0, x1, z1, s.y + 0.012, s.c[(x + y) % 2], 1 + (hash2(x, y, 12) - 0.5) * s.j); continue; }
    const n = at(x, y - 1), b = at(x, y + 1), e = at(x + 1, y), w = at(x - 1, y);
    const i0 = !s.curb && !w ? 0.05 : 0, i1 = !s.curb && !e ? 0.05 : 0, j0 = !s.curb && !n ? 0.05 : 0, j1 = !s.curb && !b ? 0.05 : 0;
    S.capa = CAPA[s.de]; if (s.gira) { const va = (a, b) => { let m = 0; for (const g of [-1, 1]) for (let q = 1; q < 6 && at(x + a * g * q, y + b * g * q); q++) m++; return m; }, ew = va(1, 0) > va(0, 1); S.capa = girada(S.capa, ew ? 1 : 0, ew ? 0 : 1); } const xa = x0 + i0, xb = x1 - i1, za = z0 + j0, zb = z1 - j1, nn = Math.max(s.n, h === zero ? 1 : 1);
    for (let a = 0; a < nn; a++) for (let c = 0; c < nn; c++) q4(lerp(xa, xb, a / nn), lerp(za, zb, c / nn), lerp(xa, xb, (a + 1) / nn), lerp(za, zb, (c + 1) / nn), s.y, s.c[(x * nn + a + y * nn + c) % 2], 1 + (hash2(x * 5 + a, y * 5 + c, 12) - 0.5) * 2 * s.j);
    if (k === 'carretera' && (!f2 || f2.raya)) { S.capa = CAPA.asfalto; const ns = n === k || b === k, ew = e === k || w === k, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2; if (ns && !ew) q4(mx - 0.012, mz - 0.13, mx + 0.012, mz + 0.13, s.y + 0.004, 0xEDE9DF); else if (ew && !ns) q4(mx - 0.13, mz - 0.012, mx + 0.13, mz + 0.012, s.y + 0.004, 0xEDE9DF); }
    if (!s.curb) continue; S.capa = CAPA.losa;
    if (!n) box(x0, z0, x1, z0 + W, H, s.curb); if (!b) box(x0, z1 - W, x1, z1, H, s.curb);
    if (!w) box(x0, z0, x0 + W, z1, H, s.curb); if (!e) box(x1 - W, z0, x1, z1, H, s.curb);
    if (n && w && !at(x - 1, y - 1)) box(x0, z0, x0 + W, z0 + W, H, s.curb); if (n && e && !at(x + 1, y - 1)) box(x1 - W, z0, x1, z0 + W, H, s.curb);
    if (b && w && !at(x - 1, y + 1)) box(x0, z1 - W, x0 + W, z1, H, s.curb); if (b && e && !at(x + 1, y + 1)) box(x1 - W, z1 - W, x1, z1, H, s.curb);
  }
  return S.mesh(mat);
}

// ---------------- Campo de alrededor ----------------
// Un mosaico de hazas: cada una con su cultivo. Sale de la semilla del pueblo
const CROPS = [ // color claro, color oscuro
  { id: 'olivar', c: [0xBDA27C, 0xB49973] }, { id: 'dehesa', c: [0xA7AA70, 0x9BA267] }, { id: 'pasto', c: [0x98A768, 0x8E9E60] }, { id: 'trigo', c: [0xC9B680, 0xBFAC76] }, { id: 'olivar', c: [0xBDA27C, 0xB49973] }, { id: 'barbecho', c: [0xA98C6C, 0xA08363] }, { id: 'dehesa', c: [0xA7AA70, 0x9BA267] },
];
function cropAt(x, z, s) {
  const Q = 8.5, gx = Math.floor(x / Q), gz = Math.floor(z / Q); let best = 1e9, id = 0;
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
    const i = gx + a, k = gz + b, px = (i + 0.15 + 0.7 * hash2(i, k, s + 11)) * Q, pz = (k + 0.15 + 0.7 * hash2(i, k, s + 12)) * Q, d = Math.abs(px - x) + Math.abs(pz - z) * 0.9 + 0.35 * Math.hypot(px - x, pz - z);
    if (d < best) { best = d; id = Math.floor(hash2(i, k, s + 13) * CROPS.length); }
  }
  return CROPS[id];
}
// Lejanía: lomas suaves y la sierra, más alta hacia el norte
function farRaw(x, z, s) {
  const d = Math.max(Math.abs(x), Math.abs(z)) - HALF, ang = Math.atan2(x, -z), up = Math.exp(-(ang * ang) / 1.1) + 0.45 * Math.exp(-((Math.abs(ang) - 2.2) ** 2) / 0.35);
  let h = (fbm(x * 0.05, z * 0.05, s + 60) - 0.36) * 5.5 * smooth(0, 16, d) + 0.25;
  const rn = 1 - Math.abs(vnoise(x * 0.045, z * 0.045, s + 71) * 2 - 1), rm = 1 - Math.abs(vnoise(x * 0.012, z * 0.012, s + 72) * 2 - 1);
  h += up * smooth(3, 46, d) * (2.5 + 11 * rn * rn) + (0.3 + up) * smooth(50, 170, d) * (6 + 38 * rm * rm);
  return Math.max(0, h);
}

const treeGeo = (fn, s, seed = 11, l = true) => { const b = new Builder(seed, l); fn(b, 0, 0, s); return b.build().geo; };
const blob = (parts, l = true) => { const b = new Builder(3, l); for (const [r, x, y, z, c, sy] of parts) b.ico(r, x, y, z, c, { sy, wob: r * 0.25, jit: 0.05, noao: true, keep: true }); return b.build().geo; };
// Cada árbol, de cerca y de lejos. near(-1): el fino, con hojas (js/pueblo-modelos.js)
const TREES = {
  olive: { near: (l) => treeGeo(olive, 1.25, 11, l), far: (l) => blob([[0.15, 0, 0.23, 0, 0x7F8D66, 0.8]], l) },
  oak: { near: (l) => treeGeo(oak, 1.35, 11, l), far: (l) => blob([[0.29, 0, 0.36, 0, 0x55743F, 0.72]], l) },
  pine: { near: (l) => treeGeo(pine, 1.5, 11, l), far: (l) => blob([[0.21, 0, 0.5, 0, 0x4D6B3E, 0.5]], l) },
  alamo: { near: (l = true) => { const b = new Builder(7, l); b.cyl(0.018, 0.026, 0.16, 5, 0, 0, 0, 0x8B7A62, { noao: true, keep: true }); b.ico(0.13, 0, 0.32, 0, 0x7E9A55, { sy: 1.7, wob: 0.03, jit: 0.07, noao: true }); b.ico(0.1, 0.01, 0.55, 0, 0x8AA65E, { sy: 1.9, wob: 0.03, jit: 0.07, noao: true }); return b.build().geo; }, far: (l) => blob([[0.14, 0, 0.42, 0, 0x84A05A, 2.4]], l) },
  bush: { near: (l) => treeGeo((b, x, z, s) => bush(b, x, z, s * 2, 0x63804B), 1, 11, l), far: null },
  adelfa: { near: (l = true) => { const b = new Builder(5, l); b.ico(0.085, 0, 0.05, 0, 0x5F7F4A, { sy: 0.8, wob: 0.02, jit: 0.08, noao: true, keep: true }); for (const [x, y, z] of [[0.05, 0.1, 0.03], [-0.04, 0.11, 0.02], [0.01, 0.12, -0.05]]) b.ico(0.02, x, y, z, 0xD98AA0, { noao: true, keep: true }); return b.build().geo; }, far: null },
  rock: { near: (l = true) => { const b = new Builder(4, l); b.ico(0.07, 0, 0.03, 0, 0xA9A08F, { sy: 0.6, jit: 0.1, keep: true }); b.ico(0.045, 0.08, 0.02, 0.04, 0x9C9483, { sy: 0.7, keep: true }); return b.build().geo; }, far: null },
  flor: { near: (l = true) => { const b = new Builder(4, l); [[0, 0, 0xE0B03C], [0.09, 0.04, 0xF4EFE6], [-0.05, 0.09, 0xC9333C], [0.03, -0.09, 0xE0B03C]].forEach(([x, z, c]) => { b.cone(0.035, 0.05, 4, x, 0, z, 0x7F9A52, { noao: true, keep: true }); b.ico(0.017, x, 0.06, z, c, { noao: true, keep: true }); }); return b.build().geo; }, far: null },
};
const KIND = Object.keys(TREES);

// =====================================================================
// scene: escena de three.js · cityMat, landMat: materiales de los edificios y del suelo
const GORDO = { olive: 0.035, oak: 0.03, pine: 0.025, alamo: 0.02, rock: 0.06, adelfa: 0.05 }; // radio con el que se tropieza a pie
export function createLandscape(scene, { cityMat, landMat }) {
  const group = new THREE.Group(); scene.add(group);
  const waterMat = makeWaterMat(), stoneMat = landMat, sombraHojas = sombraDeHojas(); let fino = 0; // fino: suelo suave (niveles altos de calidad)
  let g = null, map = null, base = [], T = null, seed = 1, H = null, via = new Set(), firmes = new Map(); // firmes: las casillas de calle con otro suelo
  let exits = []; // por dónde siguen, fuera del mundo, el río y los caminos: { x, z, dx, dz, w, water }

  const inWorld = (x, z) => Math.abs(x) <= HALF && Math.abs(z) <= HALF;
  const exitAt = (e, d) => { const s = Math.sin(d * 0.055 + e.ph) * 7 * smooth(4, 40, d) - Math.sin(e.ph) * 0; return [e.x + e.dx * d + (e.dz ? s : 0), e.z + e.dz * d + (e.dx ? s : 0)]; };
  function farH(x, z) {
    const ex = clamp(x, -HALF, HALF), ez = clamp(z, -HALF, HALF), d = Math.max(Math.abs(x), Math.abs(z)) - HALF;
    let h = lerp(heightAt(H, ex, ez), farRaw(x, z, seed), smooth(0, 11, d));
    for (const e of exits) { const a = (x - e.x) * e.dx + (z - e.z) * e.dz; if (a < -1) continue; const [cx, cz] = exitAt(e, Math.max(0, a)), off = e.dx ? Math.abs(z - cz) : Math.abs(x - cx), w = e.w + 0.6 + a * 0.16; h *= smooth(w, w * 2.6 + 3, off); }
    return h;
  }
  const height = (x, z) => (inWorld(x, z) ? heightAt(H, x, z) : farH(x, z)); // terreno sin construir, también fuera del mundo

  // ---------- color del suelo ----------
  function ownColor(col, x, z, slope, wetNear) {
    const n = fbm(x * 0.45, z * 0.45, 61);
    if (wetNear) return col.set(n > 0.5 ? 0x94A968 : 0x8BA262);
    if (slope > 0.3) return col.set(n > 0.55 ? 0xA0A86F : n > 0.42 ? 0x98A268 : 0x8D9A60);
    return col.set(n > 0.62 ? 0xB8C082 : n > 0.5 ? 0xAFBD7E : n > 0.38 ? 0xA7B776 : 0x9FB26F);
  }
  function outColor(col, x, y, z, slope, wetNear) {
    if (wetNear) return col.set(fbm(x, z, 33) > 0.5 ? 0x83975A : 0x7A8F54);
    // la roca asoma a manchas en lo alto y en lo más empinado; lo demás es monte
    if (y > 5 && y * 0.03 + slope * 0.5 + (fbm(x * 0.09, z * 0.09, seed + 83) - 0.5) * 2.4 > 1.05) return col.set(fbm(x * 0.3, z * 0.3, 31) > 0.5 ? 0x9A937F : 0x878170);
    const d = Math.max(Math.abs(x), Math.abs(z)) - HALF; if (d > 9) { const k = 9 / d; const n = fbm(x * 0.6 * k, z * 0.6 * k, 41); if (y * 0.2 + slope + (fbm(x * 0.06, z * 0.06, seed + 81) - 0.5) * 2.2 > 0.55) return col.set(n > 0.58 ? 0x7D9160 : n > 0.44 ? 0x708555 : 0x64794B); }
    const wildness = y * 0.32 + slope * 1.5 + (fbm(x * 0.2, z * 0.2, seed + 81) - 0.5) * 0.9;
    if (wildness > 0.75) { const n = fbm(x * 0.6, z * 0.6, 41); return col.set(n > 0.58 ? 0x7D9160 : n > 0.44 ? 0x708555 : 0x64794B); }
    const c = cropAt(x, z, seed); return col.set(c.c[fbm(x * 1.1, z * 1.1, 51) > 0.5 ? 0 : 1]);
  }
  const wildAt = (x, z, y, slope) => y * 0.32 + slope * 1.5 + (fbm(x * 0.2, z * 0.2, seed + 81) - 0.5) * 0.9 > 0.75;

  // ---------- trozos ----------
  const chunks = Array.from({ length: NC * NC }, (_, i) => ({ cx: i % NC, cy: Math.floor(i / NC), sig: '', ground: null, water: null, st: null, stLite: null }));
  const isWet = (x, y) => x >= 0 && y >= 0 && x < N && y < N && g.wet[y * N + x];
  const cellOf = (x, y) => (x < 0 || y < 0 || x >= N || y >= N ? 0 : map[y * N + x]);
  let libre = null; // lo que va sin cuadrícula (js/pueblo-suelto.js): tapa, casillas en las que no crece nada; corte, casas bajo las que se quita la cuesta
  const quieta = (x, y) => cellOf(x, y) || (libre && libre.tapa && x >= 0 && y >= 0 && x < N && y < N && libre.tapa[y * N + x]);
  const fineBlock = (bx, by) => { // ¿hace falta dibujar este cuadro de 2 × 2 casilla a casilla?
    if (g.mine(bx * 2, by * 2)) return true;
    for (let y = by * 2 - 1; y <= by * 2 + 2; y++) for (let x = bx * 2 - 1; x <= bx * 2 + 2; x++) if (isWet(x, y)) return true;
    return false;
  };
  const bankOf = (x, y) => { for (let b = y - 1; b <= y + 1; b++) for (let a = x - 1; a <= x + 1; a++) if (isWet(a, b)) return true; return false; };
  // Orilla suave: la esquina se arrima a la media de las que la siguen por el borde del agua, hasta dos a cada lado
  const enBorde = (x, y, dx, dy) => (dx ? isWet(dx > 0 ? x : x - 1, y - 1) !== isWet(dx > 0 ? x : x - 1, y) : isWet(x - 1, dy > 0 ? y : y - 1) !== isWet(x, dy > 0 ? y : y - 1));
  function bordea(x, y) {
    const D = [[1, 0], [-1, 0], [0, 1], [0, -1]], ini = D.filter(([a, b]) => enBorde(x, y, a, b)); if (ini.length !== 2) return null; let sx = x * 3, sy = y * 3, w = 3;
    for (let [a, b] of ini) { let cx = x + a, cy = y + b; for (let n = 2; n > 0; n--) { sx += cx * n; sy += cy * n; w += n; const q = D.filter(([c, d]) => !(c === -a && d === -b) && enBorde(cx, cy, c, d)); if (n < 2 || q.length !== 1) break; [a, b] = q[0]; cx += a; cy += b; } }
    return [(sx / w) * CELL - HALF, (sy / w) * CELL - HALF];
  }
  // Vértice de la esquina (x, y) de la retícula
  const vcache = new Map();
  function vert(x, y) {
    const key = y * (N + 1) + x; let v = vcache.get(key); if (v) return v;
    const X = x * CELL - HALF, Z = y * CELL - HALF, four = [[x - 1, y - 1], [x, y - 1], [x - 1, y], [x, y]];
    const wet = four.filter(([a, b]) => isWet(a, b)), free = four.every(([a, b]) => !quieta(a, b)), edge = x === 0 || y === 0 || x === N || y === N;
    const orilla = fino && wet.length && wet.length < 4 && free && !edge ? bordea(x, y) : null;
    if (orilla) v = [orilla[0], 0, orilla[1]];
    else if (wet.length === 4) v = [X, BED_Y + (hash2(x, y, 7) - 0.5) * 0.04, Z];
    else if (wet.length) {
      let dx = 0, dz = 0; if (free && !edge) {
        if (wet.length === 1) { dx = (wet[0][0] < x ? -1 : 1) * 0.17; dz = (wet[0][1] < y ? -1 : 1) * 0.17; }
        else if (wet.length === 3) { const d = four.find(([a, b]) => !isWet(a, b)); dx = (d[0] < x ? -1 : 1) * 0.17; dz = (d[1] < y ? -1 : 1) * 0.17; }
        else if (four.every(([a, b]) => g.mine(a, b)) || four.every(([a, b]) => !g.mine(a, b))) { dx = (hash2(x, y, 5) - 0.5) * 0.2; dz = (hash2(x, y, 6) - 0.5) * 0.2; }
      }
      v = [X + dx, 0, Z + dz];
    } else {
      let j = 0;
      if (free && !edge) {
        if (four.every(([a, b]) => g.mine(a, b))) j = 0.2;
        else if (!(x % 2) && !(y % 2) && [[-1, -1], [0, -1], [-1, 0], [0, 0]].every(([a, b]) => { const bx = x / 2 + a, by = y / 2 + b; return !fineBlock(bx, by); })) j = 0.5;
      }
      const dx = (hash2(x, y, 5) - 0.5) * j, dz = (hash2(x, y, 6) - 0.5) * j; v = [X + dx, heightAt(H, X + dx, Z + dz), Z + dz];
    }
    vcache.set(key, v); return v;
  }
  const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), nn = new THREE.Vector3();
  // Color e inclinación del suelo en un punto, para el suelo suave. Se guarda, porque cada esquina la comparten seis triángulos
  const esq = new Map(), _o = new THREE.Color();
  const humedo = (x, z) => { const a = Math.floor((x + HALF) / CELL), b = Math.floor((z + HALF) / CELL); if (a < -2 || b < -2 || a > N + 1 || b > N + 1) return 0; let m = 9; for (let j = b - 2; j <= b + 2; j++) for (let i = a - 2; i <= a + 2; i++) if (isWet(i, j)) m = Math.min(m, Math.hypot(cellX(i) - x, cellX(j) - z)); return 1 - smooth(0.45, 1.05, m); };
  function esquina(p, own) {
    const key = (Math.round((p[0] + 700) * 40) * 65536 + Math.round((p[2] + 700) * 40)) * 2 + (own ? 1 : 0); let v = esq.get(key); if (v) return v;
    const e = Math.max(0.28, (Math.max(Math.abs(p[0]), Math.abs(p[2])) - HALF) * 0.05), dx = (height(p[0] + e, p[2]) - height(p[0] - e, p[2])) / (2 * e), dz = (height(p[0], p[2] + e) - height(p[0], p[2] - e)) / (2 * e), l = Math.hypot(dx, 1, dz);
    const hu = humedo(p[0], p[2]), pinta = (c, w) => (own ? ownColor(c, p[0], p[2], Math.hypot(dx, dz), w) : outColor(c, p[0], p[1], p[2], Math.hypot(dx, dz), w)); pinta(_c, false); if (hu > 0) _c.lerp(pinta(_o, true), hu); const k = 1 + (fbm(p[0] * 0.9, p[2] * 0.9, 77) - 0.5) * 0.14;
    v = [_c.r * k, _c.g * k, _c.b * k, -dx / l, 1 / l, -dz / l]; esq.set(key, v); return v;
  }
  function groundTri(S, a, b, c, own, bank) {
    if (fino && Math.min(a[1], b[1], c[1]) > -0.03) { S.suave([a, b, c], [esquina(a, own), esquina(b, own), esquina(c, own)], own ? 1 : 0); return; }
    e1.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); e2.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]); nn.crossVectors(e1, e2).normalize();
    const x = (a[0] + b[0] + c[0]) / 3, y = (a[1] + b[1] + c[1]) / 3, z = (a[2] + b[2] + c[2]) / 3, slope = Math.sqrt(Math.max(0, 1 - nn.y * nn.y)) / Math.max(0.05, nn.y);
    if (y < -0.03) _c.set(0x8C8A62); else if (own) ownColor(_c, x, z, slope, bank); else outColor(_c, x, y, z, slope, bank);
    S.tri(a, b, c, _c, 1 + (hash2(Math.round(x * 50), Math.round(z * 50), 77) - 0.5) * 0.06, own ? 1 : 0);
  }
  // Muro de contención entre dos casillas a distinta altura, en la arista p-q: a cada lado, su altura en cada extremo
  const WALL = [0xD8CDB6, 0xCDBFA4, 0xC4B598];
  function wallQuad(S, p, q, a0, a1, b0, b1, seedK) {
    if (Math.abs(a0 - b0) < 0.006 && Math.abs(a1 - b1) < 0.006) return;
    const up = a0 + a1 > b0 + b1, h0 = up ? a0 : b0, h1 = up ? a1 : b1, l0 = up ? b0 : a0, l1 = up ? b1 : a1; // mira hacia el lado más bajo
    _c.set(WALL[Math.floor(hash2(seedK, 3, 3) * 3)]); S.capa = CAPA.mamposteria;
    const A = [p[0], h0, p[1]], B = [q[0], h1, q[1]], C = [q[0], Math.min(l1, h1), q[1]], D = [p[0], Math.min(l0, h0), p[1]];
    if (up) S.quad(A, B, C, D, _c, 0.92); else S.quad(D, C, B, A, _c, 0.92);
    if (l0 > h0 || l1 > h1) S.quad([p[0], Math.max(l0, h0), p[1]], [q[0], Math.max(l1, h1), q[1]], [q[0], h1, q[1]], [p[0], h0, p[1]], _c, 0.92); S.capa = 0;
  }
  // Altura del suelo de una casilla en una esquina (la de un edificio es llana)
  const surf = (x, y, cx, cy) => { const c = cellOf(x, y); return c > 0 ? base[c - 1] : vert(cx, cy)[1]; };
  let abierto = null; // casillas de una fiesta por las que se cruza la tapia
  // Linde: una tapia baja de piedra alrededor de lo que es del pueblo, con hueco donde pasa un camino
  function fence(S, p, q, yp, yq, nx, nz) {
    const t = 0.035, h = 0.1, L = (a, b, c) => _c.set(hash2(Math.round(a * 9), Math.round(b * 9), c) > 0.5 ? 0xE2DACA : 0xD6CCB8);
    const P = [[p[0] - nx * t, p[1] - nz * t, yp], [p[0] + nx * t, p[1] + nz * t, yp], [q[0] + nx * t, q[1] + nz * t, yq], [q[0] - nx * t, q[1] - nz * t, yq]];
    const v = (k, u) => [P[k][0], P[k][2] + u, P[k][1]];
    L(p[0], p[1], 2); S.capa = CAPA.mamposteria;
    const f = (a, b, c, d, k) => { S.quad(a, b, c, d, _c, k); }, turn = nx > 0 || nz < 0; // el orden de los vértices depende de hacia dónde mira
    const face = (a, b, c, d, k) => (turn ? f(a, b, c, d, k) : f(d, c, b, a, k));
    face(v(0, h), v(3, h), v(2, h), v(1, h), 1.04); face(v(1, h), v(2, h), v(2, -0.05), v(1, -0.05), 0.9); face(v(3, h), v(0, h), v(0, -0.05), v(3, -0.05), 0.9); S.capa = 0;
  }
  const hueco = (i) => map[i] < 0 || via.has(i) || (!!abierto && abierto(i));
  function buildGround(ch) {
    const S = new Soup(fino), x0 = ch.cx * CH, y0 = ch.cy * CH;
    for (let by = y0 / 2; by < (y0 + CH) / 2; by++) for (let bx = x0 / 2; bx < (x0 + CH) / 2; bx++) {
      const x = bx * 2, y = by * 2, own = g.mine(x, y);
      if (!fineBlock(bx, by)) { const a = vert(x, y), b = vert(x + 2, y), c = vert(x, y + 2), d = vert(x + 2, y + 2); groundTri(S, a, c, d, false, false); groundTri(S, a, d, b, false, false); continue; }
      for (let j = y; j < y + 2; j++) for (let i = x; i < x + 2; i++) {
        const k = map[j * N + i];
        if (k > 0) { const h = base[k - 1], f = (a, b) => [a * CELL - HALF, h, b * CELL - HALF], A = f(i, j), B = f(i + 1, j), C = f(i, j + 1), D = f(i + 1, j + 1); ownColor(_c, A[0], A[2], 0, false); S.quad(A, C, D, B, _c, 0.99); continue; }
        const bank = bankOf(i, j), a = vert(i, j), b = vert(i + 1, j), c = vert(i, j + 1), d = vert(i + 1, j + 1), bajo = libre && libre.corte && libre.corte.get(j * N + i); if (bajo) { hundida(S, [a, c, d], own, bajo); hundida(S, [a, d, b], own, bajo); continue; } groundTri(S, a, c, d, own, bank); groundTri(S, a, d, b, own, bank);
      }
    }
    if (libre) for (const q of libre.girados) { const cx = Math.floor((q.o.X / 10 + HALF) / CELL / CH), cy = Math.floor((q.o.Z / 10 + HALF) / CELL / CH); if (cx === ch.cx && cy === ch.cy) explanada(S, q); }
    // muros y linde: aristas de arriba y de la izquierda de cada casilla
    for (let y = y0; y < y0 + CH; y++) for (let x = x0; x < x0 + CH; x++) {
      const i = y * N + x, me = map[i], own = g.mine(x, y), X = x * CELL - HALF, Z = y * CELL - HALF;
      if (x > 0) {
        const o = map[i - 1]; if ((me > 0 || o > 0) && me !== o) wallQuad(S, [X, Z], [X, Z + CELL], surf(x - 1, y, x, y), surf(x - 1, y, x, y + 1), surf(x, y, x, y), surf(x, y, x, y + 1), i);
        const ow = g.mine(x - 1, y); if (own !== ow && !g.wet[i] && !g.wet[i - 1] && !(hueco(i) && hueco(i - 1))) { const a = vert(x, y), b = vert(x, y + 1); fence(S, [a[0], a[2]], [b[0], b[2]], a[1], b[1], 1, 0); }
      }
      if (y > 0) {
        const o = map[i - N]; if ((me > 0 || o > 0) && me !== o) wallQuad(S, [X + CELL, Z], [X, Z], surf(x, y - 1, x + 1, y), surf(x, y - 1, x, y), surf(x, y, x + 1, y), surf(x, y, x, y), i + 7);
        const ow = g.mine(x, y - 1); if (own !== ow && !g.wet[i] && !g.wet[i - N] && !(hueco(i) && hueco(i - N))) { const a = vert(x, y), b = vert(x + 1, y); fence(S, [a[0], a[2]], [b[0], b[2]], a[1], b[1], 0, 1); }
      }
    }
    return S.mesh(landMat);
  }
  // La explanada de un edificio girado, a su altura, y el muro que salva la cuesta a su alrededor
  function explanada(S, q) {
    const P = q.poly.map((p) => [p[0] / 10, p[1] / 10]), v = (p) => [p[0], q.y, p[1]]; ownColor(_c, P[0][0], P[0][1], 0, false); S.quad(v(P[0]), v(P[1]), v(P[2]), v(P[3]), _c, 0.99);
    for (let i = 0; i < 4; i++) { const a = P[i], b = P[(i + 1) % 4], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.25); for (let k = 0; k < n; k++) { const m = (t) => [a[0] + ((b[0] - a[0]) * t) / n, a[1] + ((b[1] - a[1]) * t) / n], p = m(k), r = m(k + 1); wallQuad(S, p, r, height(p[0], p[1]), height(r[0], r[1]), q.y, q.y, i + q.k); } }
  }
  // Suelo en cuesta con casas encima: se quita lo que cae dentro de ellas, para que no asome por el patio
  function hundida(S, P, own, casas) { let L = [P]; for (const c of casas) { const Q = c.poly.map((q) => [q[0] / 10, q[1] / 10]), giro = libre.giro(c.poly), R = []; for (const p of L) R.push(...menos(p, Q, giro)); L = R; } for (const p of L) for (let i = 1; i < p.length - 1; i++) groundTri(S, p[0], p[i], p[i + 1], own, false); }
  function buildWater(ch) {
    const P = []; const x0 = ch.cx * CH, y0 = ch.cy * CH, m = fino ? 0.3 : 0.16;
    for (let y = y0; y < y0 + CH; y++) for (let x = x0; x < x0 + CH; x++) {
      if (!g.wet[y * N + x]) continue; const X = x * CELL - HALF, Z = y * CELL - HALF;
      const a = X - (isWet(x - 1, y) || x === 0 ? 0 : m), b = X + CELL + (isWet(x + 1, y) || x === N - 1 ? 0 : m), c = Z - (isWet(x, y - 1) || y === 0 ? 0 : m), d = Z + CELL + (isWet(x, y + 1) || y === N - 1 ? 0 : m);
      for (const v of [[a, c], [a, d], [b, d], [a, c], [b, d], [b, c]]) P.push(v[0], WATER_Y, v[1]);
    }
    return waterMesh(P);
  }
  function waterMesh(P) {
    if (!P.length) return null; const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.computeVertexNormals(); q.computeBoundingSphere();
    const w = new THREE.Mesh(q, waterMat); w.receiveShadow = true; w.matrixAutoUpdate = false; return w;
  }
  // Puentes: pretil, arcos y tablero en las casillas de calle que pisan el río
  function bridge(S, x, y, kind) {
    const X = x * CELL - HALF, Z = y * CELL - HALF, stone = kind === 'carretera' ? 0xC9C6BC : 0xD6C9AE, road = (a, b) => cellOf(a, b) < 0;
    const sides = [[x, y - 1, [X, Z], [X + CELL, Z], 0, -1], [x, y + 1, [X, Z + CELL], [X + CELL, Z + CELL], 0, 1], [x - 1, y, [X, Z], [X, Z + CELL], -1, 0], [x + 1, y, [X + CELL, Z], [X + CELL, Z + CELL], 1, 0]];
    for (const [a, b, p, q, nx, nz] of sides) {
      if (road(a, b) || cellOf(a, b) > 0) continue; const turn = nx < 0 || nz > 0, F = (A, B, C, D, k) => (turn ? S.quad(A, D, C, B, _c, k) : S.quad(A, B, C, D, _c, k));
      const pt = (u, h, o = 0) => [lerp(p[0], q[0], u) + nx * o, h, lerp(p[1], q[1], u) + nz * o], n = 6, o = 0.03;
      _c.set(stone); S.capa = CAPA.sillar;
      F(pt(0, 0.1, o), pt(1, 0.1, o), pt(1, -0.03, o), pt(0, -0.03, o), 0.95); F(pt(1, 0.1, -o), pt(0, 0.1, -o), pt(0, 0, -o), pt(1, 0, -o), 0.9); F(pt(0, 0.1, -o), pt(1, 0.1, -o), pt(1, 0.1, o), pt(0, 0.1, o), 1.05); // pretil
      if (!isWet(a, b)) continue;
      const arch = (u) => -0.33 + 0.26 * Math.sqrt(Math.max(0, 1 - ((2 * u - 1) / 0.86) ** 2));
      for (let k = 0; k < n; k++) { const u = k / n, w = (k + 1) / n; F(pt(u, -0.03, o), pt(w, -0.03, o), pt(w, arch(w), o), pt(u, arch(u), o), 0.88); F(pt(u, arch(u), o), pt(w, arch(w), o), pt(w, arch(w), -0.25), pt(u, arch(u), -0.25), 0.55); }
    }
  }
  const KINDS = ['camino', 'calle', 'paseo', 'carretera'];
  const stAt = (x, y) => { const c = cellOf(x, y); return c < 0 ? KINDS[-c - 1] || 'libre' : c > 0 && T.objs[c - 1].b === 'plaza' ? 'plaza' : via.has(y * N + x) && x >= 0 && x < N ? 'camino' : null; };
  function buildStreets(ch) {
    const list = [], x0 = ch.cx * CH, y0 = ch.cy * CH, S = new Soup();
    for (let y = y0; y < y0 + CH; y++) for (let x = x0; x < x0 + CH; x++) { const i = y * N + x, c = map[i], out = !c && via.has(i), k = c < 0 ? KINDS[-c - 1] : null; if (!k && !out) continue; if (k) list.push([x, y, k]); if (g.wet[i]) bridge(S, x, y, k || 'camino'); }
    if (!list.length) return [null, null, S.mesh(stoneMat)];
    const h = (x, z) => heightAt(H, x, z);
    const f = firmes.size ? (x, y) => firmes.get(y * N + x) : null; return [streetMesh(list, stAt, landMat, h, false, f), streetMesh(list, stAt, landMat, h, true, f), S.mesh(stoneMat)];
  }
  // Firma de lo que se ve en un trozo (con una casilla de margen): si no cambia, no se rehace
  function signature(ch) {
    let a = 7, b = 11; const mix = (v) => { a = (Math.imul(a, 31) + v) | 0; b = (Math.imul(b ^ v, 16777619) + 3) | 0; };
    for (let y = Math.max(0, ch.cy * CH - 2); y < Math.min(N, ch.cy * CH + CH + 2); y++) for (let x = Math.max(0, ch.cx * CH - 2); x < Math.min(N, ch.cx * CH + CH + 2); x++) {
      const i = y * N + x, c = map[i]; if (firmes.has(i)) for (const v of firmes.get(i)) mix(v.charCodeAt(0)); mix(c > 0 ? 1000 + Math.round(base[c - 1] * 1000) + (T.objs[c - 1].b === 'plaza' ? 7e5 : 0) + (T.objs[c - 1].x * 13 + T.objs[c - 1].y) * 1e4 : c); mix((g.wet[i] ? 1 : 0) + (g.mine(x, y) ? 2 : 0) + (via.has(i) ? 4 : 0) + (libre && libre.tapa && libre.tapa[i] ? 16 : 0) + (abierto && abierto(i) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([p, q]) => g.mine(x + p, y + q) !== g.mine(x, y)) ? 8 : 0));
      if (libre && libre.corte && libre.corte.has(i)) for (const q of libre.corte.get(i)) { if (q.o) mix(Math.round(q.y * 1000)); for (const p of q.poly) mix(Math.round(p[0] * 9 + p[1] * 131)); }
      if (!(x % 2) && !(y % 2)) mix(H[(y / 2) * K + x / 2] + 9);
    }
    for (let i = ch.cx * CH / 2; i <= (ch.cx * CH + CH) / 2; i++) { mix(H[((ch.cy * CH + CH) / 2) * K + i]); mix(H[i - ch.cx * CH / 2 + ch.cy * CH / 2 < K ? (i - ch.cx * CH / 2 + ch.cy * CH / 2) * K + (ch.cx * CH + CH) / 2 : 0]); }
    return `${a},${b},${seed}`;
  }
  const drop = (m) => { if (m) { group.remove(m); m.geometry.dispose(); } };
  function updateChunks() {
    let n = 0; vcache.clear();
    for (const ch of chunks) {
      const s = signature(ch); if (s === ch.sig) continue; ch.sig = s; n++;
      for (const k of ['ground', 'water', 'st', 'stLite', 'bridge']) drop(ch[k]);
      ch.ground = buildGround(ch); ch.water = buildWater(ch); [ch.st, ch.stLite, ch.bridge] = buildStreets(ch);
      for (const k of ['ground', 'water', 'st', 'stLite', 'bridge']) if (ch[k]) group.add(ch[k]);
      if (ch.bridge) ch.bridge.castShadow = true;
    }
    vcache.clear(); esq.clear(); return n;
  }

  // ---------- lejanía ----------
  let farM = null, farW = null, farSig = '';
  const RINGS = [0, 1.2, 2.8, 4.8, 7.4, 10.6, 14.6, 20, 27, 36, 48, 64, 86, 116, 160, 225, 330, 520], RINGS2 = RINGS.flatMap((d, i) => (i > 3 && i < 17 ? [d, (d + RINGS[i + 1]) / 2] : [d]));
  function findExits() {
    exits = []; const scan = (get, put) => { let a = -1; for (let i = 0; i <= N; i++) { const on = i < N && get(i); if (on && a < 0) a = i; if (!on && a >= 0) { put((a + i) / 2 * CELL - HALF, (i - a) * CELL / 2); a = -1; } } };
    for (const water of [true, false]) {
      const has = (x, y) => (water ? g.wet[y * N + x] : via.has(y * N + x) || map[y * N + x] < 0), add = (x, z, dx, dz, w) => exits.push({ x, z, dx, dz, w: water ? w : 0.25, water, ph: 0 });
      scan((i) => has(i, 0), (p, w) => add(p, -HALF, 0, -1, w)); scan((i) => has(i, N - 1), (p, w) => add(p, HALF, 0, 1, w)); scan((i) => has(0, i), (p, w) => add(-HALF, p, -1, 0, w)); scan((i) => has(N - 1, i), (p, w) => add(HALF, p, 1, 0, w));
    }
  }
  function updateFar() {
    findExits(); let sig = `${seed}|${exits.map((e) => [e.x, e.z, e.w, e.water].join()).join(';')}|`; for (let i = 0; i < K; i++) sig += H[i] + ',' + H[(K - 1) * K + i] + ',' + H[i * K] + ',' + H[i * K + K - 1] + ' ';
    if (sig === farSig) return; farSig = sig; drop(farM); drop(farW);
    const S = new Soup(fino), M = K - 1, per = [], AN = fino ? RINGS2 : RINGS; // perímetro del mundo, punto a punto
    for (let i = 0; i < M; i++) per.push([i - HALF, -HALF]); for (let i = 0; i < M; i++) per.push([HALF, i - HALF]); for (let i = 0; i < M; i++) per.push([HALF - i, HALF]); for (let i = 0; i < M; i++) per.push([-HALF, HALF - i]);
    // cada cierto trecho se deja un punto de cada dos, para que los triángulos no salgan alargados
    const gap = (r) => (fino ? (AN[r] < 15 ? 1 : AN[r] < 70 ? 2 : 4) : r < 5 ? 1 : r < 8 ? 2 : r < 11 ? 4 : 8), rows = AN.map((d, r) => per.filter((_, k) => k % gap(r) === 0).map(([x, z], k) => { const s = 1 + d / HALF, j = r > 1 ? 0.25 * (AN[r] - AN[r - 1]) : 0, X = x * s + (hash2(r, k, 5) - 0.5) * j, Z = z * s + (hash2(r, k, 6) - 0.5) * j; return [X, r ? farH(X, Z) : heightAt(H, x, z), Z]; }));
    for (let r = 0; r < rows.length - 1; r++) {
      const A = rows[r], B = rows[r + 1], t3 = (a, b, c) => groundTri(S, a, b, c, false, false);
      if (A.length === B.length) for (let k = 0; k < A.length; k++) { const q = (k + 1) % A.length; if ((r + k) % 2) { t3(A[k], B[q], B[k]); t3(A[k], A[q], B[q]); } else { t3(A[k], A[q], B[k]); t3(A[q], B[q], B[k]); } }
      else for (let k = 0; k < B.length; k++) { const a = A[2 * k], m = A[2 * k + 1], b = A[(2 * k + 2) % A.length], c = B[k], d = B[(k + 1) % B.length]; t3(a, m, c); t3(m, d, c); t3(m, b, d); }
    }
    // el río y los caminos siguen hasta perderse de vista
    const W = [];
    for (const e of exits) {
      const L = e.water ? 330 : 90, step = (d) => (d < 20 ? 1 : d < 60 ? 3 : 8); let prev = null;
      for (let d = 0; d <= L; d += step(d)) {
        const [x, z] = exitAt(e, d), w = e.w + d * 0.012, y = e.water ? lerp(WATER_Y, 0.03, smooth(0, 3, d)) + d * 0.0012 : farH(x, z) + 0.05 + d * 0.0015, A = e.dx ? [x, y, z - w] : [x - w, y, z], B = e.dx ? [x, y, z + w] : [x + w, y, z];
        if (prev) { const [p, q] = prev, up = e.dx > 0 || e.dz < 0, Q = up ? [p, q, B, A] : [q, p, A, B]; if (e.water) for (const i of [0, 1, 2, 0, 2, 3]) W.push(...Q[i]); else { _c.set(0xCDBB93); S.quad(Q[0], Q[1], Q[2], Q[3], _c, 1, 0); } }
        prev = [A, B];
      }
    }
    farM = S.mesh(landMat); farW = waterMesh(W); group.add(farM); if (farW) group.add(farW);
    hamlets();
  }
  // Unas casas blancas a lo lejos: cortijos sueltos y un pueblo vecino
  let far3 = [];
  function hamlets() {
    for (const m of far3) { group.remove(m); m.dispose(); } far3 = [];
    const L = new Map(), put = (b, v, x, z, a) => { const md = model(b, v, false, true), k = b + v; if (!L.has(k)) L.set(k, [md, []]); L.get(k)[1].push([x, farH(x, z) - 0.03, z, a]); };
    for (let n = 0, c = 0; n < 60 && c < 9; n++) { const a = hash2(n, 1, seed + 5) * 6.283, d = HALF + 8 + hash2(n, 2, seed + 5) * 26, x = Math.sin(a) * d * 1.15, z = Math.cos(a) * d * 1.15; if (inWorld(x, z) || Math.max(Math.abs(x), Math.abs(z)) < HALF + 4 || exits.some((e) => nearExit(e, x, z) < e.w + 2.5) || farH(x, z) > 4) continue; put('cortijo', c % 3, x, z, hash2(n, 3, 5) * 6.28); c++; }
    const a0 = 2.35 + hash2(seed, 4, 4) * 0.7, vx = Math.sin(a0) * 74, vz = Math.cos(a0) * 74; let c = 0;
    put('iglesia', 0, vx, vz, 0.4);
    for (let n = 0; n < 90 && c < 34; n++) { const x = vx + (hash2(n, 1, 8) - 0.5) * 13, z = vz + (hash2(n, 2, 8) - 0.5) * 9; if (Math.hypot(x - vx, z - vz) < 1.6) continue; put(n % 3 ? 'casa' : 'casa2', n % 2, x, z, Math.floor(hash2(n, 3, 8) * 4) * 1.57 + 0.2); c++; }
    const m4 = new THREE.Matrix4();
    for (const [md, list] of L.values()) { const im = new THREE.InstancedMesh(md.geo, cityMat, list.length); list.forEach(([x, y, z, a], i) => im.setMatrixAt(i, m4.makeRotationY(a).setPosition(x, y, z))); im.computeBoundingSphere(); im.matrixAutoUpdate = false; far3.push(im); group.add(im); }
  }
  // El camino que sigue por fuera, hasta el borde del mundo: una cinta que suaviza el recorrido de casillas
  let viaM = null, viaSig = '';
  function updateVia() {
    const sig = [...via].join() + T.rel.length + H.reduce((a, v) => (Math.imul(a, 31) + v) | 0, 7); if (sig === viaSig) return; viaSig = sig; drop(viaM); viaM = null;
    const S = new Soup(), runs = []; let run = [];
    for (const i of via) { const p = [cellX(i % N), cellX(Math.floor(i / N))], q = run[run.length - 1]; if (q && Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) > CELL * 1.5) { runs.push(run); run = []; } run.push(p); }
    if (run.length) runs.push(run);
    for (const r of runs) {
      const ends = [r[0], r[r.length - 1]].map(([x, z], k) => { // se alarga media casilla para tocar la calle o el borde
        const o = r[k ? r.length - 2 : 1] || [x, z + (z > 0 ? -1 : 1) * CELL], d = Math.hypot(x - o[0], z - o[1]) || 1; return [x + ((x - o[0]) / d) * CELL * 0.55, z + ((z - o[1]) / d) * CELL * 0.55]; });
      const path = [ends[0], ...r.map(([x, z], k) => { const m = Math.min(4, k, r.length - 1 - k); let a = 0, b = 0; for (let j = -m; j <= m; j++) { a += r[k + j][0]; b += r[k + j][1]; } return [a / (2 * m + 1), b / (2 * m + 1)]; }), ends[1]]; let prev = null;
      path.forEach(([x, z], k) => {
        const a = path[Math.max(0, k - 1)], b = path[Math.min(path.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, w = 0.2 + 0.04 * hash2(k, 1, 4), y = (X, Z) => Math.max(height(X, Z), height(x, z) - 0.02) + 0.035;
        const L = [x + nx * w, z + nz * w], Q = [x - nx * w, z - nz * w], now = [[L[0], y(L[0], L[1]), L[1]], [Q[0], y(Q[0], Q[1]), Q[1]]];
        if (prev) { _c.set(k % 3 ? 0xCDBB93 : 0xC5B28A); S.quad(prev[1], prev[0], now[0], now[1], _c, 1, 0); } prev = now;
      });
    }
    viaM = S.mesh(landMat); if (viaM) group.add(viaM);
  }
  const nearExit = (e, x, z) => { const a = (x - e.x) * e.dx + (z - e.z) * e.dz; if (a < 0) return 99; const [cx, cz] = exitAt(e, a); return e.dx ? Math.abs(z - cz) : Math.abs(x - cx); };

  // ---------- arboleda ----------
  // Por teselas: cada una guarda las matrices de sus árboles. plant() elige las que se ven, con el modelo sencillo de lejos
  const tiles = Array.from({ length: NT * NT }, (_, i) => ({ x: (i % NT) * TILE - FAR_TREES, z: Math.floor(i / NT) * TILE - FAR_TREES, sig: '', L: null, y: 0 }));
  const sets = {}; for (const k of KIND) for (const lod of ['fina', 'media', 'lejana', 'near', 'far']) if (TREES[k][lod === 'lejana' ? 'far' : lod] || (['fina', 'media'].includes(lod) && k !== 'flor')) sets[k + lod] = { geo: null, k, lod, im: null, n: 0, cap: 0 };
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), p3 = new THREE.Vector3(), s3 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  let extra = null, tapado = null; // casillas que ocupará lo que se está colocando, y las de las fiestas
  function tileSig(tl) {
    const x0 = Math.max(0, Math.round((tl.x + HALF) / CELL) - 1), y0 = Math.max(0, Math.round((tl.z + HALF) / CELL) - 1), x1 = Math.min(N, x0 + 14), y1 = Math.min(N, y0 + 14); let a = seed;
    if (x1 > 0 && y1 > 0 && x0 < N && y0 < N) for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = y * N + x; a = (Math.imul(a, 31) + (quieta(x, y) || (tapado && tapado(i)) ? 1 : 0) + (g.wet[i] ? 2 : 0) + (g.mine(x, y) ? 4 : 0) + (via.has(i) ? 8 : 0) + (extra && extra.has(i) ? 16 : 0) + (x % 2 || y % 2 ? 0 : H[(y / 2) * K + x / 2] * 32)) | 0; }
    return a + farSig.length;
  }
  function fillTile(tl) {
    const L = Object.fromEntries(KIND.map((k) => [k, []])), add = (k, x, z, sc, ry, y = height(x, z)) => { m4.compose(p3.set(x, y - 0.02, z), q4.setFromAxisAngle(UP, ry), s3.setScalar(sc)); L[k].push(...m4.elements); };
    const inside = (x, z) => x >= tl.x && z >= tl.z && x < tl.x + TILE && z < tl.z + TILE;
    const cellFree = (x, z) => { const a = Math.floor((x + HALF) / CELL), b = Math.floor((z + HALF) / CELL); if (a < 0 || b < 0 || a >= N || b >= N) return exits.every((e) => nearExit(e, x, z) > e.w + 0.5) ? 1 : 0; const i = b * N + a; if (quieta(a, b) || g.wet[i] || via.has(i) || g.mine(a, b) || (tapado && tapado(i))) return 0; for (let y = b - 1; y <= b + 1; y++) for (let c = a - 1; c <= a + 1; c++) { if (isWet(c, y)) return 2; if (c >= 0 && y >= 0 && c < N && y < N && (g.mine(c, y) || via.has(y * N + c))) return 0; } return 1; };
    const slopeAt = (x, z) => Math.hypot(height(x + 0.5, z) - height(x - 0.5, z), height(x, z + 0.5) - height(x, z - 0.5));
    const lattice = (Q, jit, sd, fn) => { for (let i = Math.floor(tl.x / Q) - 1; i <= (tl.x + TILE) / Q + 1; i++) for (let k = Math.floor(tl.z / Q) - 1; k <= (tl.z + TILE) / Q + 1; k++) { const x = (i + 0.5 + (hash2(i, k, sd) - 0.5) * jit) * Q, z = (k + 0.5 + (hash2(i, k, sd + 1) - 0.5) * jit) * Q; if (inside(x, z)) fn(x, z, hash2(i, k, sd + 2), hash2(i, k, sd + 3)); } };
    // fuera: cada cultivo con sus árboles
    lattice(1.12, 0.12, 201, (x, z, r, a) => { if (cellFree(x, z) !== 1) return; const y = height(x, z), sl = slopeAt(x, z); if (y < 5 && !wildAt(x, z, y, sl) && cropAt(x, z, seed).id === 'olivar') add('olive', x, z, 0.85 + r * 0.35, a * 6.28); });
    lattice(1.75, 0.8, 211, (x, z, r, a) => { if (cellFree(x, z) !== 1) return; const y = height(x, z), w = wildAt(x, z, y, slopeAt(x, z)), c = cropAt(x, z, seed).id; if (r < (w ? 0.25 : c === 'dehesa' ? 0.62 : c === 'pasto' ? 0.14 : 0.03)) add('oak', x, z, 0.85 + a * 0.55, a * 6.28); });
    lattice(1.2, 0.8, 221, (x, z, r, a) => { if (cellFree(x, z) !== 1) return; const y = height(x, z); if (y < 12 && wildAt(x, z, y, slopeAt(x, z)) && r < 0.62) add('pine', x, z, 0.8 + a * 0.6, a * 6.28); });
    lattice(1.0, 0.9, 231, (x, z, r, a) => { const c = cellFree(x, z); if (!c) return; if (c === 2) { if (r < 0.42) add('alamo', x, z, 0.8 + a * 0.55, a * 6.28); else if (r < 0.75) add('adelfa', x, z, 0.9 + a * 0.6, a * 6.28); return; } if (r < (wildAt(x, z, height(x, z), 0) ? 0.45 : 0.1)) add('bush', x, z, 0.9 + a * 0.9, a * 6.28); });
    // dentro: monte bajo en lo que está sin construir. Solo adorna
    const x0 = Math.round((tl.x + HALF) / CELL), y0 = Math.round((tl.z + HALF) / CELL);
    for (let y = Math.max(0, y0); y < Math.min(N, y0 + TILE / CELL); y++) for (let x = Math.max(0, x0); x < Math.min(N, x0 + TILE / CELL); x++) {
      const i = y * N + x; if (!g.mine(x, y) || quieta(x, y) || g.wet[i] || (extra && extra.has(i)) || (tapado && tapado(i)) || hash2(x, y, 501) > 0.21) continue;
      const q = fbm(x * 0.13, y * 0.13, 505), k = hash2(x, y, 503); if (q < 0.4 && k < 0.75) continue;
      const X = cellX(x) + (hash2(x, y, 4) - 0.5) * 0.2, Z = cellX(y) + (hash2(x, y, 5) - 0.5) * 0.2, a = hash2(x, y, 7) * 6.28, s = 0.85 + hash2(x, y, 6) * 0.5;
      add(bankOf(x, y) && k < 0.5 ? 'adelfa' : k < 0.12 ? 'oak' : k < 0.5 ? 'bush' : k < 0.62 ? 'rock' : 'flor', X, Z, k < 0.12 ? s * 0.72 : s, a);
    }
    tl.y = height(tl.x + TILE / 2, tl.z + TILE / 2); tl.L = Object.fromEntries(KIND.filter((k) => L[k].length).map((k) => [k, new Float32Array(L[k])]));
  }
  function updateTiles() { let n = 0; for (const tl of tiles) { const s = tileSig(tl); if (s === tl.sig && tl.L) continue; tl.sig = s; fillTile(tl); n++; } return n; }
  function putSet(key, arr, step) {
    const s = sets[key], cnt = arr.length / 16, need = s.n + cnt;
    if (need > s.cap) {
      const cap = Math.max(64, need, s.cap * 2); if (!s.geo) s.geo = s.lod === 'fina' ? TREES[s.k].near(-1) : s.lod === 'media' ? TREES[s.k].near(-2) : s.lod === 'lejana' ? TREES[s.k].far(-2) : TREES[s.k][s.lod]();
      const im = new THREE.InstancedMesh(s.geo, cityMat, cap); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false; im.matrixAutoUpdate = false; im.receiveShadow = !['far', 'lejana'].includes(s.lod); im.castShadow = s.geo.attributes.hoja || !['bush', 'rock', 'flor', 'adelfa'].includes(s.k); if (s.geo.attributes.hoja) im.customDepthMaterial = sombraHojas;
      if (s.im) { im.instanceMatrix.array.set(s.im.instanceMatrix.array.subarray(0, s.n * 16)); group.remove(s.im); s.im.dispose(); } s.im = im; s.cap = cap; group.add(im);
    }
    const dst = s.im.instanceMatrix.array;
    if (step === 1) { dst.set(arr, s.n * 16); s.n += cnt; } else for (let i = 0; i < cnt; i += step) { dst.set(arr.subarray(i * 16, i * 16 + 16), s.n * 16); s.n++; }
  }
  // test(x, y, z, r): distancia a la cámara si se ve, o -1 · near: hasta dónde va el modelo bueno · step: de cada cuántos se pone uno
  let treeStats = {};
  // fina: hasta dónde van los que llevan hojas (0: ninguno)
  function plant(test, near, step = 1, small = 1e9, fina = 0) {
    for (const k in sets) sets[k].n = 0; const cerca = (k) => (fino && sets[k + 'media'] ? k + 'media' : k + 'near');
    for (const tl of tiles) {
      if (!tl.L) continue; const d = test(tl.x + TILE / 2, tl.y + 0.3, tl.z + TILE / 2, TILE * 0.75); if (d < 0) continue;
      for (const k in tl.L) { if (d < fina && sets[k + 'fina']) putSet(k + 'fina', tl.L[k], 1); else if (d < near) putSet(cerca(k), tl.L[k], 1); else if (sets[k + 'far']) putSet(k + (fino ? 'lejana' : 'far'), tl.L[k], step); else if (d < small && k !== 'flor') putSet(cerca(k), tl.L[k], step); }
    }
    treeStats = {}; for (const k in sets) { const s = sets[k]; if (!s.im) continue; s.im.count = s.n; s.im.visible = s.n > 0; if (s.n) { s.im.instanceMatrix.clearUpdateRanges?.(); s.im.instanceMatrix.addUpdateRange?.(0, s.n * 16); s.im.instanceMatrix.needsUpdate = true; treeStats[k] = s.n; } }
  }
  // Calles: de cerca, con sus losas y bordillos; de lejos, lisas
  function streetsLod(x, z, d) { for (const ch of chunks) if (ch.st) { const cx = (ch.cx + 0.5) * CH * CELL - HALF, cz = (ch.cy + 0.5) * CH * CELL - HALF, hi = Math.max(0, Math.hypot(cx - x, cz - z) - 8.5) + d < 46; ch.st.visible = hi; ch.stLite.visible = !hi; } }

  // ---------- parcelas para elegir ----------
  const plotMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.62, depthWrite: false, fog: false }); let plotM = null;
  const PLOT = { free: [0xFFFFFF, 0.42], sel: [0x4FB97C, 0.95], edge: [0xFFFFFF, 1] };
  // list: [[parcela, 'free' | 'sel']]
  function plots(list) {
    if (plotM) { group.remove(plotM); plotM.geometry.dispose(); plotM = null; } if (!list || !list.length) return;
    const P = [], C = [], put = (x, z, c, a, up) => { P.push(x, height(x, z) + up, z); _c.set(c); C.push(_c.r, _c.g, _c.b, a); };
    const quad = (x0, z0, x1, z1, c, a, up) => { for (const [x, z] of [[x0, z0], [x0, z1], [x1, z1], [x0, z0], [x1, z1], [x1, z0]]) put(x, z, c, a, up); };
    for (const [p, k] of list) {
      const [cx, cy] = parcelXY(p), x = cx * CELL - HALF, z = cy * CELL - HALF, S = PS * CELL, m = 0.09, [c, a] = PLOT[k];
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) quad(x + Math.max(m, i), z + Math.max(m, j), x + Math.min(S - m, i + 1), z + Math.min(S - m, j + 1), c, a, 0.05);
      const t = 0.07, e = k === 'sel' ? 0x2F8F5B : 0xFFFFFF; for (let i = 0; i < 3; i++) { const u0 = Math.max(m, i), u1 = Math.min(S - m, i + 1); quad(x + u0, z + m, x + u1, z + m + t, e, 1, 0.06); quad(x + u0, z + S - m - t, x + u1, z + S - m, e, 1, 0.06); quad(x + m, z + u0, x + m + t, z + u1, e, 1, 0.06); quad(x + S - m - t, z + u0, x + S - m, z + u1, e, 1, 0.06); }
      const mx = x + S / 2, mz = z + S / 2; if (k === 'free') { quad(mx - 0.42, mz - 0.075, mx + 0.42, mz + 0.075, 0xFFFFFF, 1, 0.09); quad(mx - 0.075, mz - 0.42, mx + 0.075, mz + 0.42, 0xFFFFFF, 1, 0.09); }
    }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); q.computeBoundingSphere();
    plotM = new THREE.Mesh(q, plotMat); plotM.renderOrder = 2; group.add(plotM);
  }

  // ---------- cielo ----------
  const skyG = new THREE.SphereGeometry(1, 24, 24, 0, Math.PI * 2, 0, Math.PI * 0.62), skyM = new THREE.Mesh(skyG, cieloDeCerca(new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, depthWrite: false, side: THREE.DoubleSide }))); skyM.renderOrder = -10; skyM.frustumCulled = false; group.add(skyM);
  skyG.setAttribute('color', new THREE.BufferAttribute(new Float32Array(skyG.attributes.position.count * 3), 3));
  function paintSky(low, mid, top) {
    const a = new THREE.Color(low), b = new THREE.Color(mid), c = new THREE.Color(top), P = skyG.attributes.position, C = skyG.attributes.color;
    for (let i = 0; i < P.count; i++) { const y = P.getY(i), t = smooth(0.0, 0.2, y), u = smooth(0.12, 0.8, y); _c.copy(a).lerp(b, t).lerp(c, u); C.setXYZ(i, _c.r, _c.g, _c.b); } C.needsUpdate = true;
  }

  return {
    height, plant, plots, paintSky, streetsLod, sky: skyM, group, skyMat: skyM.material, waterMat,
    // Suelo suave o de caras planas. Devuelve si hay que rehacerlo (con update)
    fino(f) { if (f === fino) return false; fino = f; farSig = ''; for (const ch of chunks) ch.sig = ''; return true; },
    get stats() { return treeStats; },
    // Color de la hierba que hay en (x, z), o null si ahí no crece (para pueblo-cerca.js)
    verde(x, z) { const a = Math.floor((x + HALF) / CELL), b = Math.floor((z + HALF) / CELL), i = b * N + a; if (a < 0 || b < 0 || a >= N || b >= N || g.wet[i] || via.has(i) || (map[i] < 0 && KINDS[-map[i] - 1]) || (libre && libre.pisa(x, z))) return null; if (g.mine(a, b)) ownColor(_c, x, z, 0, false); else outColor(_c, x, height(x, z), z, Math.hypot(height(x + 0.4, z) - height(x - 0.4, z), height(x, z + 0.4) - height(x, z - 0.4)) / 0.8, false); return _c.g > _c.r * 0.97 ? [_c.r, _c.g, _c.b] : null; },
    // ¿Hay un tronco o una piedra a menos de r de (x, z)? Para no atravesarlos paseando
    tronco(x, z, r) { const a = Math.floor((x + FAR_TREES) / TILE), b = Math.floor((z + FAR_TREES) / TILE), tl = a >= 0 && b >= 0 && a < NT ? tiles[b * NT + a] : null; if (!tl || !tl.L) return false; for (const k in GORDO) { const L = tl.L[k]; if (L) for (let i = 0; i < L.length; i += 16) if (Math.abs(L[i + 12] - x) < 0.12 && Math.abs(L[i + 14] - z) < 0.12 && Math.hypot(L[i + 12] - x, L[i + 14] - z) < r + GORDO[k]) return true; } return false; },
    // t: pueblo · m: mapa de casillas · b: altura de cada edificio. Rehace solo lo que cambia; true si ha cambiado algo
    update(t, m, b, l = null) { T = t; libre = l; map = m; base = b; g = terrain(t); H = g.H; seed = (t.campo && t.campo.s) | 0; via = new Set(t.via || []); firmes = firmesDe(t); updateFar(); updateVia(); const n = updateChunks(); extra = null; return updateTiles() + n > 0; },
    // Alturas y agua de prueba mientras se da forma al terreno (sin guardar)
    // f(i): casillas en las que hay algo de una fiesta · abre(i): aquellas en las que, además, se abre la tapia
    tapa(f, abre = null) { tapado = f; const era = abierto; abierto = abre; return updateTiles() + (abre || era ? updateChunks() : 0) > 0; },
    clear(ex) { extra = ex && ex.size ? ex : null; return updateTiles() > 0; },
    place(x, y, z, r) { skyM.position.set(x, y, z); skyM.scale.setScalar(r); skyM.updateMatrix(); },
    destroy() { waterMat.dispose(); sombraHojas.dispose(); plotMat.dispose(); for (const k in sets) if (sets[k].im) sets[k].im.dispose(); },
  };
}
