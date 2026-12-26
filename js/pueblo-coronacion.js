// La coronación de la Virgen de Guaditoca: el altar en la plaza, la misa, el momento en que el arzobispo sube a ponerle la corona y, después, la
// procesión por las calles, que acaba volviendo a la plaza. La monta js/pueblo-fiestas.js. Quién sale está en js/gente-coronacion.js; el paso, en
// js/pueblo-pasos.js; el altar, en js/pueblo-altar.js, y lo que llevan en la mano, en js/pueblo-utiles.js.
import * as THREE from './lib/three.min.js';
import { N, CELL, terrain } from './pueblo-datos.js';
import { HALF, toCell, hash2 } from './pueblo-terreno.js';
import { camino, traza, aparca } from './pueblo-ruta.js';
import { Builder } from './pueblo-modelos.js';
import { crearLlamas, crearCharco } from './pueblo-luces.js';
import { crearManchas } from './gente-lejos.js';
import { hazPaso, hazImagenes, GLORIA } from './pueblo-pasos.js';
import { hazAltar, hazSilla, reparto, TARIMA, PASO, GRADAS, ESCALON } from './pueblo-altar.js';
import { crearUtiles } from './pueblo-utiles.js';
import { CABEZA, PECHO, MANO, pieza } from './pueblo-galas.js';
import { elenco, BRAZOS, entre } from './gente-coronacion.js';
import { LLEVA, PALMA, devoto } from './gente-fiestas.js';
import { paraLaCoronacion } from './pueblo-plazas.js';

const PI = Math.PI, U = 10, NO = { noao: true }, A = GLORIA.A / U, L = GLORIA.L / U; // las personas y el altar van en metros · medio ancho y medio largo del paso
const VEL = 0.052, EJE = 0.17, FILA = 0.15, ALZA = 0.013, GIRO = 9, SOBRA = 0.28; // unidades por segundo · del centro del paso a donde gira · entre fila y fila · cuánto lo levantan · segundos que tarda en dar la vuelta, y a qué distancia de la plaza
const lim = (x, a, b) => (x < a ? a : x > b ? b : x), suave = (x) => x * x * (3 - 2 * x), corto = (a) => Math.atan2(Math.sin(a), Math.cos(a)), hacia = (x, y, v, dt) => x + lim(y - x, -v * dt, v * dt);
const TALLAS = [[13, 14, 9.6], [10, 11, 7.5], [7.6, 8.5, 5.9]]; // ancho y fondo de lo que se monta, y lo que tiene que haber libre alrededor del centro de una plaza dibujada

// Un camino hecho de puntos, en metros. en(d): [x, z, hacia dónde se va] a esa distancia del principio
function senda(P) {
  P = P.filter((p, i) => !i || Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) > 0.02); const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  return { largo: S[S.length - 1], en(d) { if (P.length < 2) return [...P[0], 0]; let i = 1; while (i < P.length - 1 && S[i] < d) i++; const p = P[i - 1], q = P[i], t = lim((d - S[i - 1]) / (S[i] - S[i - 1]), 0, 1); return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, Math.atan2(q[0] - p[0], q[1] - p[1])]; } };
}
// Una línea de puntos del pueblo, con uno cada PUNTO unidades
const PUNTO = 0.025;
function linea(Q, alto) {
  const S = [0]; for (let i = 1; i < Q.length; i++) S.push(S[i - 1] + Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1])); const largo = S[S.length - 1], m = Math.max(1, Math.round(largo / PUNTO)), X = new Float32Array(m + 1), Y = new Float32Array(m + 1), Z = new Float32Array(m + 1); let j = 0;
  for (let i = 0; i <= m; i++) { const s = (i / m) * largo; while (j < Q.length - 2 && S[j + 1] < s) j++; const t = (s - S[j]) / (S[j + 1] - S[j] || 1); X[i] = Q[j][0] + (Q[j + 1][0] - Q[j][0]) * t; Z[i] = Q[j][1] + (Q[j + 1][1] - Q[j][1]) * t; } const H = [...X].map((x, i) => alto(x, Z[i])); for (let i = 0; i <= m; i++) { let y = 0; for (let k = -4; k <= 4; k++) y += H[lim(i + k, 0, m)]; Y[i] = y / 9; }
  return { largo, punto(s, r) { const f = (lim(s, 0, largo) / largo) * m, i = Math.min(m - 1, Math.floor(f)), t = f - i; r.x = X[i] + (X[i + 1] - X[i]) * t; r.y = Y[i] + (Y[i + 1] - Y[i]) * t; r.z = Z[i] + (Z[i + 1] - Z[i]) * t; return r; } };
}

// ---------------- Dónde se monta ----------------
// Lo más cerca que se pueda de la iglesia: en una plaza del catálogo, en una dibujada o en un sitio llano junto a una calle. Devuelve { x, y, z, a, W, D,
// propio: si hay que ponerle suelo } con el frente hacia la calle, o null
function busca(W, cx, cz) {
  const { map, red } = W, calle = (i) => red.calle(i) && !(red.via(i) && red.via(i).T.area), dentro = (S, x, z, m) => { const c = Math.cos(S.a), n = Math.sin(S.a), dx = (x - S.x) * U, dz = (z - S.z) * U; return Math.abs(dx * c - dz * n) < S.W / 2 + m && Math.abs(dx * n + dz * c) < S.D / 2 + m; };
  // Lo que queda desde la salida hasta la calle más cercana, sin casas por medio
  const salida = (S) => { const P = reparto(S.W, S.D), c = Math.cos(S.a), n = Math.sin(S.a), X = S.x + (P.xp * c + P.sale * n) / U, Z = S.z + (P.sale * c - P.xp * n) / U; let m = 9; for (const i of red.entorno(X, Z, 5)) { if (!calle(i) || dentro(S, red.X(i), red.Z(i), 0.5)) continue; const dx = red.X(i) - X, dz = red.Z(i) - Z, f = dx * n + dz * c, l = Math.abs(dx * c - dz * n), d = Math.hypot(dx, dz) + l * 0.6; if (f < 0.02 || d >= m) continue; let casa = false; for (let k = 1; k < 8 && !casa; k++) { const j = toCell(Z + (dz * k) / 8) * N + toCell(X + (dx * k) / 8), r = map[j] > 0 && W.recs.find((q) => q.k === map[j] - 1); casa = map[j] > 0 && !(r ? r.o.b === 'plaza' : W.t.objs[map[j] - 1] && W.t.objs[map[j] - 1].b === 'plaza'); } if (!casa) m = d; } return m; };
  let mejor = null; const prueba = (S, cuesta) => { const s = salida(S); if (s > 2.4) return; const d = cuesta + s * 1.5; if (!mejor || d < mejor.d) mejor = { ...S, d }; }, lejos = (x, z) => Math.hypot(x - cx, z - cz) * 0.5;
  for (const r of W.recs) if (r.o.b === 'plaza' && !r.o.m) for (let k = 0; k < 4; k++) prueba({ x: r.x, y: r.y + 0.06, z: r.z, a: r.a + (k * PI) / 2, W: 13, D: 14, plaza: 1 }, lejos(r.x, r.z)); if (mejor) return mejor;
  const L = paraLaCoronacion(W.t); if (L) { const [w, d] = TALLAS.find((q) => L.h >= q[2]) || TALLAS[2], x = L.x / U, z = L.z / U; for (let k = 0; k < 8; k++) prueba({ x, y: W.suelo(x, z) + 0.016, z, a: L.a + (k * PI) / 4, W: w, D: d, plaza: 1 }, (k % 2) * 0.3); if (mejor) return mejor; }
  const T = terrain(W.t), libre = (x, y) => x >= 0 && y >= 0 && x < N && y < N && !map[y * N + x] && !W.roza(y * N + x) && T.mine(x, y) && !T.wet[y * N + x], X0 = toCell(cx), Y0 = toCell(cz);
  for (const [n, w, d] of [[3, 13, 14], [2, 7.6, 8.5]]) { for (let y = Math.max(1, Y0 - 26); y < Math.min(N - n - 1, Y0 + 26); y++) for (let x = Math.max(1, X0 - 26); x < Math.min(N - n - 1, X0 + 26); x++) {
    let si = true; for (let j = 0; j < n && si; j++) for (let i = 0; i < n && si; i++) si = libre(x + i, y + j); if (!si) continue; let hi = -1e9, lo = 1e9; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const h = W.suelo((x + i) * CELL - HALF, (y + j) * CELL - HALF); hi = Math.max(hi, h); lo = Math.min(lo, h); } if (hi - lo > 0.09) continue;
    const X = (x + n / 2) * CELL - HALF, Z = (y + n / 2) * CELL - HALF; for (let k = 0; k < 4; k++) { const q = (o) => (k % 2 ? (y + o) * N + x + (k === 1 ? n : -1) : (y + (k ? -1 : n)) * N + x + o); let hay = 0; for (let o = 0; o < n; o++) if (map[q(o)] < 0) hay++; if (hay) prueba({ x: X, y: hi + 0.004, z: Z, a: (k * PI) / 2, W: w, D: d, propio: 1 }, lejos(X, Z) + (hi - lo) * 14); }
  } if (mejor) return mejor; } return null;
}

// ---------------- Dónde se pone cada cual y en qué orden sale ----------------
// P: lo que da reparto(), o null si no hay dónde montar el altar. A cada uno le pone sx, sz, sy, sa: su sitio, en metros · silla: 1, si se sienta · d: a qué
// distancia va de quien abre la procesión, en unidades · x: a qué lado · va: por dónde llega a la salida. Los que no van, sin d
function coloca(E, P, nivel) {
  const G = [], va = (q, d, x, x0, z0, a, mas) => G.push({ ...q, d, x, sx: x0, sz: z0, sy: 0, sa: a, ...mas }), D0 = P || reparto(13, 14), { W, D, zt, xp, zp, ex, xr, xl, xa, za, zf, xe } = D0; let d = 0; const O = { largo: 0, dV: 0, sillas: 0 };
  const pie = [xp - 0.55, zp + 3.5], delTablado = [[xr - 1.02, zt + 2.35], [xe, zf - 0.25], [xe, zf + 0.75], pie]; // del altar a la alfombra
  // Las sillas, por filas; primero las que se levantan para ir en la procesión
  const x1 = xp - 2.45, x0 = -W / 2 + 0.5, cols = Math.max(1, Math.floor((x1 - x0) / 0.62) + 1), S = []; for (let f = 0; zf + 1.75 + f * 0.95 < D / 2 - 0.35; f++) { const F = []; for (let i = 0; i < cols; i++) F.push([x1 - i * 0.62, zf + 1.75 + f * 0.95]); F.sort((a, b) => Math.abs(a[0] - xa) - Math.abs(b[0] - xa)); S.push(...F); }
  const silla = (q, d1, x) => { const s = S.shift(); if (!s && P) return; const [u, v] = s || [0, 0]; O.sillas++; va(q, d1, x, u, v, PI + (xa - u) * -0.03, { silla: 1, va: [[u, v - 0.34], [xp - 1.95, v - 0.34], [xp - 0.6, Math.max(v + 0.9, zp + 4.4)]] }); };
  // La cruz y los hermanos, a los lados de la alfombra
  va(E.cruz[0], d, 0, xp, D / 2 - 1.1, PI, { va: [] }); const C = E.cirial; for (const [i, l] of [-1, 1].entries()) va(C[i], 0.05, l * 0.06, xp + l * 0.62, D / 2 - 1.1, PI, { va: [] }); d = 0.2;
  { const R = [-1, 1].map((l) => { const z0 = zp + (l < 0 ? 3.95 : 2.95), z1 = D / 2 - 0.75; return { z0, z1, n: Math.floor((z1 - z0) / 0.58) + 1 }; }), n = Math.min(E.hermano.length / 2, P ? Math.min(R[0].n, R[1].n) : 99); for (let j = 0; j < n; j++) { for (const [i, l] of [-1, 1].entries()) { const { z0, z1 } = R[i], z = z1 - (n > 1 ? j / (n - 1) : 0) * (z1 - z0), x = xp + l * 1.45; va(E.hermano[j * 2 + i], d, l * 0.1, x, z, Math.atan2(-l * 1.45, zp - z), { va: [] }); } d += FILA; } }
  va(E.estandarte[0], d + 0.02, 0, xl + 0.3, zf + 0.55, 0.15, { va: [[xl + 0.6, zf + 0.95], [xe, zf + 0.95], pie] }); d += 0.13; silla(E.hermanomayor[0], d, 0); d += 0.1; E.autoridad.forEach((q, i) => silla(q, d, i ? 0.055 : -0.055)); d += 0.12;
  E.mantilla.forEach((q, i) => silla(q, d + (i >> 1) * 0.1, i % 2 ? 0.05 : -0.05)); d += Math.ceil(E.mantilla.length / 2) * 0.1 + 0.04;
  E.nina.forEach((q, i) => { const l = i % 2 ? 1 : -1; va(q, d + (i >> 1) * 0.1, l * 0.04, xp + l * 0.32, zp + 4.4 + (i >> 1) * 0.75, PI, { va: [] }); }); d += Math.ceil(E.nina.length / 2) * 0.1 + 0.03;
  C.slice(2).forEach((q, i) => { const l = i % 2 ? 1 : -1; va(q, d + (i >> 1) * 0.1, l * 0.06, xp + l * 0.72, zp + 2.35 + (i >> 1) * 0.8, (-l * PI) / 2, { va: [] }); }); d += Math.ceil((C.length - 2) / 2) * 0.1 + 0.02; E.incienso.forEach((q, i) => { const l = i ? 1 : -1; va(q, d, l * 0.032, xp + l * 0.34, zp + 3.35, PI, { va: [] }); }); d += 0.09;
  va(E.capataz[0], d, 0.112, xp + 1.32, zp + 1.0, -PI / 2, { va: [[xp + 1.32, zp + 2.6]] }); d += 0.06 + L; O.dV = d; d += L + 0.26;
  // El clero, desde el altar
  va(E.arzobispo[0], d, 0, xa, za - 0.75, 0, { va: delTablado }); E.diacono.forEach((q, i) => { const l = i ? 1 : -1; va(q, d + 0.015, l * 0.06, xa + l * 0.8, za - 0.85, 0, { va: delTablado }); }); d += 0.11; E.cura.forEach((q, i) => { const l = i % 2 ? 1 : -1; va(q, d + (i >> 1) * 0.09, l * 0.045, xa + l * (0.72 + (i >> 1) * 0.72), zt + 1.5, 0, { va: delTablado }); }); d += Math.ceil(E.cura.length / 2) * 0.09 + 0.08;
  // La banda, a la derecha del paso, o detrás del público si no cabe
  { const Q = [], k = P && P.banda ? Math.max(2, Math.floor((W / 2 - 0.35 - xp - 1.95) / 0.62) + 1) : 0; if (k) for (let f = 0; f < 8; f++) for (let i = 0; i < k; i++) Q.push([xp + 1.95 + i * 0.62, zt + 1.5 + f * 0.82]); else if (P) for (let i = S.length - 1; i >= 0 && Q.length < E.banda.length; i--) Q.push(S.splice(i, 1)[0]); const B = P ? E.banda.slice(0, Q.length) : E.banda; B.forEach((q, i) => { const [x, z] = Q[i] || [0, 0]; va(q, d + (i >> 2) * 0.105, ((i % 4) - 1.5) * 0.066, x, z, k ? -0.45 : PI, { va: k ? [[x, zp + 3.2], [xp + 0.7, zp + 4.2]] : [[xp - 1.95, z], [xp - 0.7, Math.min(z + 0.9, D / 2 - 0.4)]] }); }); d += Math.ceil(B.length / 4) * 0.105; }
  O.largo = d; if (!P) return { G, ...O };
  // El coro en sus gradas y el pueblo en las sillas que queden
  if (P.coro) { const w = xl - 0.55 - (-W / 2 + 0.35), k = Math.max(3, Math.floor(w / 0.52) + 1); E.coro.forEach((q, i) => { const f = Math.floor(i / k); if (f < GRADAS) va(q, null, 0, -W / 2 + 0.35 + ((i % k) / (k - 1)) * w + (f % 2 ? 0.1 : -0.05), zf - 0.55 - f * 0.74, 0.28, { sy: f * ESCALON, va: [] }); }); }
  for (const q of E.pueblo) silla(q, null, 0); return { G, ...O };
}

// ---------------- Los pétalos y las palomas ----------------
const petaloG = () => { const g = new THREE.BufferGeometry(), w = 0.0034, l = 0.0052, k = 0.0014; g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -l, w, k, 0, 0, 0, l, -w, k, 0], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 2, 1, 0, 3, 2]); return g; };
const palomaG = () => { const b = new Builder(173, 0), c = 0xFBFAF5; b.liso = true; b.sph(0.0085, 10, 7, 0, 0, 0, c, { noao: true, sx: 0.8, sy: 0.75, sz: 1.75 }); b.sph(0.0048, 8, 6, 0, 0.0045, 0.0152, c, NO); b.cone(0.0014, 0.005, 5, 0, 0.0043, 0.0195, 0xE0A070, { noao: true, rx: PI / 2 }); b.tri([-0.004, 0, -0.011], [0.004, 0, -0.011], [0.009, 0.001, -0.026], 0xEFECE2, [0, -1, 0], NO); b.tri([-0.004, 0, -0.011], [0.009, 0.001, -0.026], [-0.009, 0.001, -0.026], 0xEFECE2, [0, -1, 0], NO); return b.build().geo; };
const alaG = () => { const b = new Builder(174, 0), P = [[0, 0, 0.007], [0.016, 0.001, 0.009], [0.036, 0, 0.001], [0.03, 0, -0.005], [0.015, 0, -0.008], [0, 0, -0.007]]; b.liso = true; for (let i = 1; i < P.length - 1; i++) for (const y of [-1, 1]) b.tri(P[0], P[i], P[i + 1], i > 2 ? 0xE6E3DA : 0xFBFAF5, [0.01, y, 0], NO); return b.build().geo; };

// ---------------- La coronación ----------------
// raiz: de dónde cuelga · mat: el material de los edificios · quieto: «Reducir animaciones»: entonces se ve parada, en la plaza o en la calle
export function crearCoronacion({ raiz, mat, quieto }) {
  const grupo = new THREE.Group(), GM = new THREE.Group(), sombras = crearManchas(1), { g: charcoG, m: charcoM } = crearCharco(), charcos = new THREE.InstancedMesh(charcoG, charcoM, 2), utiles = crearUtiles({ grupo, mat }); raiz.add(grupo); GM.scale.setScalar(1 / U); GM.add(sombras.malla); grupo.add(GM, charcos); charcos.frustumCulled = false; charcos.renderOrder = 1; charcoM.uniforms.uF.value = 0; grupo.visible = false;
  const a = {}, b = {}, M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), Q = new THREE.Quaternion(), P3 = new THREE.Vector3(), E3 = new THREE.Vector3(1, 1, 1), UNO = new THREE.Vector3(1, 1, 1), Y = new THREE.Vector3(0, 1, 0), eu = new THREE.Euler(0, 0, 0, 'YXZ');
  let S = null, P = null, ruta = null, vuelta = null, nivel = 3, gente = [], mirones = [], obispo = null, orden = { G: [], largo: 0, dV: 0 }, T = 0, fin = 0, aprV = 0, mapa = null, vivo = true, sastre = null, tareas = 0;
  let fase = 'misa', t = 0, s = 0, gira = 0, espera = 0, prisa = 1, marcha = 0, alza = 0, anda = true, reloj = 40, fi = 0, tiempo = 0, aplauso = 0, vivas = 0, mirada = false, veces = 0, coronada = 0, caeran = 0, sig = 12;
  let K = null, c1 = null, c2 = null, c3 = null; // los tiempos del acto y los tres caminos del arzobispo

  // De un punto de la plaza, en metros, al pueblo
  const alli = (x, z, y = 0) => { const c = Math.cos(S.a), n = Math.sin(S.a); return [S.x + (x * c + z * n) / U, S.y + y / U, S.z + (z * c - x * n) / U]; }, aqui = (X, Z) => { const c = Math.cos(S.a), n = Math.sin(S.a), dx = (X - S.x) * U, dz = (Z - S.z) * U; return [dx * c - dz * n, dx * n + dz * c]; };
  const pieEscalera = () => P.zv + 0.5 + 2.76, piso = (x, z) => { if (Math.abs(x - P.ex) < 0.48 && z < pieEscalera() && z > P.zv - 0.7) return PASO * lim((pieEscalera() - z) / 2.76, 0, 1); if (x > P.xl && x < P.xr && z > P.zt + 0.5 && z < P.zf) return TARIMA; if (z >= P.zf && z < P.zf + 0.5 && (Math.abs(x - P.xa) < 0.95 || Math.abs(x - P.xe) < 0.45)) return TARIMA / 2; return 0.025; };

  // ---- El paso de la Virgen ----
  const V = (() => { const { geo, llamas } = hazPaso('gloria', 1), malla = new THREE.Mesh(geo, mat), fuego = crearLlamas(90); malla.rotation.order = 'YXZ'; malla.receiveShadow = malla.castShadow = true; const prende = (F) => { fuego.empieza(); for (const f of F) fuego.pon(...f); fuego.acaba(); }; prende(llamas); malla.add(fuego.malla); grupo.add(malla); return { malla, fuego, prende, geo: [geo], llamas: [llamas], ve: 0, a: 0, fuera: false, lejos: 9, im: null, de: null, pide: false, corona: null, u: 0 }; })();
  const HASTA = [0, 5, 2.1], hazte = (k) => { if (V.geo[k]) return; const { geo, llamas } = hazPaso('gloria', 1 - k); V.geo[k] = geo; V.llamas[k] = llamas; };
  // El altar, también con tres modelos, y las sillas
  const altar = new THREE.Mesh(new THREE.BufferGeometry(), mat), velas = crearLlamas(24), MOLDES = {}; altar.receiveShadow = altar.castShadow = true; altar.add(velas.malla); altar.visible = false; grupo.add(altar); let molde = null, veA = -1, sillas = null; const sillaG = hazSilla();
  function detalla(cam) {
    const d = V.fuera ? 99 : V.malla.position.distanceTo(cam.position); V.lejos = d; let hecho = false, k = nivel > 2 ? 2 : nivel ? 1 : d < 1.6 ? 1 : 0; while (k && d > HASTA[k] + (V.ve >= k ? 0.3 : 0)) k--; if (!V.geo[k]) { hecho = true; hazte(k); } if (k !== V.ve) { V.ve = k; V.malla.geometry = V.geo[k]; V.prende(V.llamas[k]); } if (V.im) { V.im.g.visible = d < 45; V.im.nivel(d < 0.75 && nivel > 3 ? 0 : d < 2.4 ? 1 : 2); }
    if (!S) return; const e = altar.position.distanceTo(cam.position); let j = nivel > 2 ? 2 : nivel ? 1 : 0; while (j && e > HASTA[j] + (veA >= j ? 0.4 : 0)) j--; if (!molde[j]) { if (hecho) return; const F = []; molde[j] = { geo: hazAltar(P, F, 1 - j, !!S.propio), F }; } if (j !== veA) { veA = j; altar.visible = true; altar.geometry = molde[j].geo; velas.empieza(); for (const f of molde[j].F) velas.pon(...f); velas.acaba(); }
  }
  function prepara() { clearTimeout(tareas); const L = [1, ...(nivel > 2 ? [2] : [])].filter((k) => !V.geo[k]), sg = () => { if (!vivo || !L.length) return; hazte(L.shift()); tareas = setTimeout(sg, 350); }; tareas = setTimeout(sg, 1500); }
  // La Virgen y los ángeles se visten con lo mismo que los vecinos; si cambia la calidad, se vuelven a vestir
  function viste(vecinos) {
    const o = vecinos.sastre(); if (sastre && sastre.mat !== o.mat && sastre.taller === o.taller && V.im) for (const f of V.im.figs) f.malla.material = o.mat; sastre = o; if (V.de === o.taller || V.pide) return;
    V.pide = true; hazImagenes('gloria', o.taller, o.mat, mat, nivel > 1).then((im) => { V.pide = false; if (!vivo || vecinos.sastre().taller !== o.taller) { im.suelta(); return; } if (V.im) { V.malla.remove(V.im.g); V.im.suelta(); } V.im = im; V.de = o.taller; V.corona = im.corona && im.corona.matrix.clone(); for (const f of im.figs) f.malla.material = vecinos.sastre().mat; V.malla.add(im.g); }, () => { setTimeout(() => { V.pide = false; }, 5000); });
  }
  // Los costaleros: por debajo de los faldones solo se les ven los pies
  const COLS = 6, BANCOS = 6, pieG = (() => { const q = new Builder(141, 0); q.liso = true; q.cyl(0.0052, 0.0044, 0.021, 6, 0, 0.004, 0, 0xEDE9DF, NO); q.sph(0.0052, 7, 5, 0, 0.0025, 0.004, 0x1D1B1F, { noao: true, sx: 0.85, sy: 0.75, sz: 2.1 }); return q.build().geo; })(), pies = new THREE.InstancedMesh(pieG, mat, COLS * BANCOS * 2); pies.frustumCulled = false; pies.visible = false; grupo.add(pies);
  function calza() { let k = 0; if (alza > 0.02 && !V.fuera && V.lejos < 3.2) for (let z = 0; z < BANCOS; z++) for (let x = 0; x < COLS; x++) for (const l of [-1, 1]) { const f = fi * 2 + (l > 0 ? PI : 0), v = Math.max(marcha, gira > 0 && gira < 1 ? 0.5 : 0), p = Math.sin(f) * 0.0085 * v, up = Math.max(0, Math.cos(f)) * 0.0035 * v; P3.set((x - (COLS - 1) / 2) * 0.036 + l * 0.008, up, (z - (BANCOS - 1) / 2) * 0.066 + p); M.compose(P3, Q.identity(), UNO); pies.setMatrixAt(k++, M.premultiply(V.suelo)); } pies.count = k; pies.visible = k > 0; if (k) pies.instanceMatrix.needsUpdate = true; }

  // ---- El recorrido: de la plaza a la calle, la vuelta y otra vez a la plaza. u: lo andado desde la salida ----
  function recorre(W) {
    const [X, , Z] = S ? alli(P.xp, P.sale) : [W.cx, 0, W.cz], n = S ? Math.sin(S.a) : 0, c = S ? Math.cos(S.a) : 0, red = Object.create(W.red); if (S) red.calle = (i) => { if (!W.red.calle(i)) return false; const [x, z] = aqui(W.red.X(i), W.red.Z(i)); return Math.abs(x) > S.W / 2 + 1.2 || Math.abs(z) > S.D / 2 + 1.2; };
    const C = camino(red, X + n * 0.2, Z + c * 0.2); ruta = C && traza(C, W.suelo, W.red); vuelta = null; if (!ruta || !S) return; const R = ruta, p = R.punto(R.en, {}), J = lim(Math.hypot(p.x - X, p.z - Z) * 0.95 + 0.25, 0.45, 1.5), alto = (x, z) => { const [u, v] = aqui(x, z); return Math.abs(u) < S.W / 2 + (S.propio ? 0.1 : 1) && Math.abs(v) < S.D / 2 + (S.propio ? 0.1 : 1) ? S.y - 0.002 : W.suelo(x, z) + 0.016; };
    // De la salida a la calle, en curva. l: hacia qué lado del recorrido · al revés, para volver
    const curva = (q, l) => { R.punto(q, a); R.punto(q + 0.03, b); R.punto(q - 0.03, P3); const m = Math.hypot(b.x - P3.x, b.z - P3.z) || 1, tx = ((b.x - P3.x) / m) * l, tz = ((b.z - P3.z) / m) * l, h = Math.hypot(a.x - X, a.z - Z) * 0.5, B = [[X, Z], [X + n * h, Z + c * h], [a.x - tx * h, a.z - tz * h], [a.x, a.z]], L = []; for (let i = 0; i <= 22; i++) { const k = i / 22, r = 1 - k, w = [r * r * r, 3 * r * r * k, 3 * r * k * k, k * k * k]; L.push([0, 1].map((e) => B.reduce((v, x, j) => v + x[e] * w[j], 0))); } return L; };
    const tramo = (q0, q1) => { const L = [], m = Math.max(2, Math.ceil(Math.abs(q1 - q0) / 0.05)); for (let i = 1; i < m; i++) { R.punto(q0 + ((q1 - q0) * i) / m, a); L.push([a.x, a.z]); } return L; }, vuelve = (L) => L.reverse();
    if (R.cerrado) { const x = linea([...curva(R.en + J, 1), ...tramo(R.en + J, R.en + R.largo - J), ...vuelve(curva(R.en - J, -1))], alto); vuelta = { A: x, B: null, G: 0 }; T = x.largo; return; }
    const sale = R.largo - R.en > J + 0.9, entra = R.en > J + 0.9, ida = sale ? [R.en + J, R.largo, 1] : [R.en - J, 0, -1], v = entra && sale ? [R.en - J, 0, -1] : ida, x = linea([...curva(ida[0], ida[2]), ...tramo(ida[0], ida[1])], alto), y = linea([...tramo(v[1], v[0]), ...vuelve(curva(v[0], v[2]))], alto); vuelta = { A: x, B: y, G: v === ida ? orden.largo + 0.6 : Math.max(0.6, orden.largo + 1.5 - x.largo - y.largo) }; T = x.largo + vuelta.G + y.largo;
  }
  // El punto a u de la salida; antes y después, por la alfombra. Devuelve cuánto le falta para dejar de verse, donde la calle se acaba
  const ciclo = () => ruta.largo + orden.largo + 1;
  function punto(u, r) {
    if (!S) { if (!ruta.cerrado) u = ((u % ciclo()) + ciclo()) % ciclo(); ruta.punto(u, r); r.y += 0.017; return ruta.cerrado ? 9 : Math.min(u, ruta.largo - u); }
    if (u < 0 || u > T) { const [x, y, z] = alli(P.xp, P.sale + (u < 0 ? u : T - u) * U, 0.02); r.x = x; r.y = y; r.z = z; return 9; } const { A: p, B: q, G } = vuelta; if (!q) { p.punto(u, r); return 9; } if (u < p.largo + G / 2) { p.punto(u, r); return p.largo - u; } u -= p.largo + G; q.punto(u, r); return u;
  }
  const rumbo = (u, e) => { punto(u + e, a); punto(u - e, b); return Math.atan2(a.x - b.x, a.z - b.z); };

  // Dónde está el paso: en su sitio, por la calle o entrando de espaldas, después de dar la vuelta
  function lleva() {
    const m = V.malla, u = fase === 'calle' || !S ? s - orden.dV : -99, mece = Math.sin(fi) * marcha; V.u = u; let X, y, Z, inc = 0, borde = 1; V.fuera = false;
    if (S && (u <= -aprV || u >= T + aprV)) { [X, y, Z] = alli(P.xp, P.zp); V.a = S.a; } else if (S && u > T - SOBRA - 1e-6) { const h = gira < 1 ? rumbo(T - SOBRA, EJE) : S.a; punto(u, a); X = a.x; y = a.y; Z = a.z; V.a = gira < 1 ? h + (corto(S.a - h - 0.01) + 0.01) * suave(gira) : S.a; } else { const f = punto(u, b) - 0.3; punto(u + EJE, a); punto(u - EJE, b); X = (a.x + b.x) / 2; y = (a.y + b.y) / 2; Z = (a.z + b.z) / 2; V.a = Math.atan2(a.x - b.x, a.z - b.z); inc = -Math.atan2(a.y - b.y, Math.hypot(a.x - b.x, a.z - b.z) || 1); borde = lim(f / 0.16, 0, 1); V.fuera = borde <= 0; }
    m.visible = !V.fuera; m.rotation.set(inc, V.a, 0); m.position.set(X, y, Z); m.scale.setScalar(Math.max(0.01, borde)); V.suelo = (V.suelo || new THREE.Matrix4()).compose(m.position, Q.setFromEuler(m.rotation), m.scale); sombras.empieza(); if (!V.fuera) sombras.pon(X * U, y * U, Z * U, 1.9 * borde, 2.9 * borde, V.a); sombras.acaba(); charcos.setMatrixAt(0, M.compose(P3.set(X, y + 0.012, Z), Q.setFromEuler(m.rotation), E3.set(0.9 * borde, 1, 1.15 * borde))); E3.set(1, 1, 1);
    m.rotation.z = mece * 0.012; m.position.set(X + Math.cos(V.a) * mece * 0.0028, y + ALZA * suave(alza) + Math.abs(Math.cos(fi)) * 0.0012 * marcha, Z - Math.sin(V.a) * mece * 0.0028); m.updateMatrixWorld(); charcos.instanceMatrix.needsUpdate = true;
  }

  // Dónde está cada uno: [x, y, z, hacia dónde mira, si no se ve, si va andando]
  const enSitio = (q) => { const k = q.silla ? 0.34 * suave(q.pie || 0) : 0, x = q.sx + Math.sin(q.sa) * k, z = q.sz + Math.cos(q.sa) * k; return [...alli(x, z, q.silla ? 0.02 : q.sy + piso(x, z)), S.a + q.sa, false, 0]; };
  const porDentro = (C, d) => { const [x, z, g] = C.en(d); return [...alli(x, z, piso(x, z)), S.a + g, false, 1]; };
  function lugar(q) {
    if (q.d == null || (S && fase !== 'calle')) return q.papel === 'arzobispo' && K ? delActo(q) : enSitio(q); const u = s - q.d;
    if (S) { if (u <= -q.apr) return enSitio(q); if (u < 0) return porDentro(q.sale, (u + q.apr) * U); if (u >= T + q.ret) return enSitio(q); if (u >= T) return porDentro(q.entra, (u - T) * U); }
    const f = punto(u, P3), y = P3.y, x = P3.x, z = P3.z, g = rumbo(u, 0.05); return [x + q.x * Math.cos(g), y + 0.001, z - q.x * Math.sin(g), g, f < 0.25, 1];
  }
  // El arzobispo, mientras la corona
  function delActo(q) {
    if (t < K.va || t >= K.fin) return enSitio(q); const en = (C, k, y) => [...alli(...C.en(k * C.largo).slice(0, 2), y == null ? piso(...C.en(k * C.largo)) : y), S.a + C.en(k * C.largo)[2], false, 1], r = (d, e) => (t - d) / (e - d);
    if (t < K.mesa) return en(c1, r(K.va, K.mesa)); if (t < K.sube) { const L = en(c1, 1); L[3] = S.a + PI / 2; L[5] = 0; return L; } if (t < K.arriba) return en(c2, r(K.sube, K.arriba)); if (t < K.baja) { const L = en(c2, 1); L[3] = S.a + (t < K.vuelto ? PI / 2 : 0.35); L[5] = 0; return L; } return en(c3, r(K.baja, K.fin));
  }
  // Cómo lleva los brazos: { F, cruz: si coge algo con las dos manos, y a qué altura y distancia }
  function brazosDe() {
    const mez = (A1, B1, d, l) => entre(A1, B1, suave(lim((t - d) / l, 0, 1))); if (fase !== 'misa' || !K) return { F: BRAZOS.bendice, bac: 1 };
    if (t < K.va - 1.2) return { F: Math.sin(t * 0.32) > -0.2 ? mez(BRAZOS.ora, BRAZOS.ora, 0, 1) : BRAZOS.junta }; if (t < K.coge - 0.8) return { F: BRAZOS.junta }; if (t < K.alza) return { F: BRAZOS.lleva, toma: [1.2, 0.4, lim((t - K.coge + 0.8) / 0.8, 0, 1)] };
    if (t < K.suelta) { const k = suave(lim((t - K.alza) / 1.8, 0, 1)); return { F: entre(BRAZOS.lleva, BRAZOS.alza, k), toma: [1.2 + 0.72 * k, 0.4 + 0.16 * k, 1], echa: 0.16 * k }; } if (t < K.vuelto) return { F: BRAZOS.alza }; if (t < K.baja - 1) return { F: BRAZOS.ora }; if (t < K.fin) return { F: BRAZOS.junta }; return { F: BRAZOS.bendice, bac: 1 };
  }
  // La corona: en su mesa, en las manos del arzobispo o ya puesta. Devuelve por dónde va
  const Mc = new THREE.Vector3(), Qc = new THREE.Quaternion(), Mm = new THREE.Vector3();
  function pon(L) {
    const im = V.im; if (!im || !im.corona) return; const c = im.corona; if (!S || !K || fase !== 'misa' || t >= K.puesta) { if (coronada !== 1) { c.matrix.copy(V.corona); c.matrixWorldNeedsUpdate = true; coronada = 1; } return; } coronada = 0;
    im.g.updateMatrixWorld(); M.multiplyMatrices(im.g.matrixWorld, V.corona).decompose(Mc, Qc, E3); const casa = Mc.clone(), escala = E3.x, mesa = P3.set(...alli(P.xr - 0.42, P.zt + 2.0, TARIMA + 0.965)).clone(), B = brazosDe(), g = L[3], m = B.toma || [1.92, 0.56, 1], h = (altura(obispo) / 1.7) / U, enMano = Mm.set(L[0] + Math.sin(g) * m[1] * h, L[1] + (m[0] + 0.01) * h, L[2] + Math.cos(g) * m[1] * h);
    let p = mesa; if (t > K.coge) p = mesa.lerp(enMano, suave(lim((t - K.coge) / 0.9, 0, 1))); if (t > K.suelta) { const k = suave(lim((t - K.suelta) / (K.puesta - K.suelta), 0, 1)); p = enMano.clone().lerp(casa, k); p.y += Math.sin(k * PI) * 0.012; }
    M.compose(p, Qc.slerp(Q.setFromAxisAngle(Y, S.a), t < K.suelta ? 1 : 1 - suave(lim((t - K.suelta) / (K.puesta - K.suelta), 0, 1))), E3.setScalar(escala)); E3.set(1, 1, 1); c.matrix.copy(M2.copy(im.g.matrixWorld).invert().multiply(M)); c.matrixWorldNeedsUpdate = true;
  }
  // La mitra, el palio, las medallas y el báculo: cada clase se hace una vez, y cada persona tiene la suya
  const GEO = {}, SUYO = new Map(), hecho = (donde, [k, ...c]) => (GEO[[k, ...c].join('|')] ||= pieza((b) => donde[k](b, ...c)));
  let vecinosDe = null; const altura = (q) => { const p = q && vecinosDe && vecinosDe.fijo(q.k); return p ? p.alto : 1.7; };

  // ---- Pétalos y palomas ----
  const PETALOS = 420, CUPO = [90, 140, 200, 280, 340, 420, 420], petG = petaloG(), petM = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, emissive: 0x3A3234 }), petalos = new THREE.InstancedMesh(petG, petM, PETALOS), H = []; petalos.frustumCulled = false; petalos.count = 0; grupo.add(petalos); { const c = new THREE.Color(); [0xF6C9D2, 0xFFFDF6, 0xEE9FB2, 0xFFF3C8, 0xFFFFFF, 0xE87F98].forEach((h, i, L) => { for (let k = i; k < PETALOS; k += L.length) petalos.setColorAt(k, c.set(h)); }); } let turno = 0, vuelan = 0;
  const suelta = (x, y, z, r, n, y0) => { for (let i = 0; i < n; i++) { const g = Math.random() * PI * 2, d = Math.sqrt(Math.random()) * r; H[(turno = (turno + 1) % CUPO[nivel])] = { x: x + Math.cos(g) * d, y: y + Math.random() * 0.12, z: z + Math.sin(g) * d, y0: y0 + Math.random() * 0.002, t: 0, f: Math.random() * 6, v: 0.075 + Math.random() * 0.045, g }; } vuelan = 1; };
  function caen(dt) { if (!vuelan) return; let n = 0; for (let i = 0; i < CUPO[nivel]; i++) { const d = H[i]; let e = 0; if (d) { d.t += dt; if (d.y > d.y0) { d.y = Math.max(d.y0, d.y - d.v * dt); d.x += Math.sin(d.t * 1.7 + d.f) * 0.022 * dt; d.z += Math.cos(d.t * 1.4 + d.f * 2) * 0.022 * dt; } else d.k = (d.k || 0) + dt; e = lim((16 - (d.k || 0)) * 0.8, 0, 1); if (e) n++; else H[i] = null; } const cae = d && d.y > d.y0; petalos.setMatrixAt(i, M.compose(P3.set(d ? d.x : 0, d ? d.y : -9, d ? d.z : 0), Q.setFromEuler(eu.set(cae ? Math.sin(d.t * 2.3 + d.f) * 0.9 : 0, d ? d.g + d.t * (cae ? 0.8 : 0) : 0, cae ? Math.cos(d.t * 1.9 + d.f) * 0.9 : 0)), E3.setScalar(e || 0.0001))); } E3.set(1, 1, 1); petalos.count = n ? CUPO[nivel] : 0; petalos.instanceMatrix.needsUpdate = true; if (!n) { H.length = 0; vuelan = 0; } }
  const AVES = 14, aveG = palomaG(), alaGeo = alaG(), aves = new THREE.InstancedMesh(aveG, mat, AVES), alas = new THREE.InstancedMesh(alaGeo, mat, AVES * 2); for (const m of [aves, alas]) { m.frustumCulled = false; m.visible = false; grupo.add(m); } let vuelo = -1;
  function vuelanAves(dt) {
    if (vuelo < 0) return; vuelo += dt; const D = 11; if (vuelo > D + 1.5 || !S) { vuelo = -1; aves.visible = alas.visible = false; return; } aves.visible = alas.visible = true; const donde = (i, k, r) => { const h = hash2(i, 3, 5), g = h * 6 + k * (1.5 + h) * (i % 2 ? 1 : -1), d = 0.12 + k * 0.42 + k * k * 0.9, [x, , z] = alli(P.xa + 0.6, P.zf + 0.4); r.x = x + Math.cos(g) * d * (0.7 + h * 0.6); r.z = z + Math.sin(g) * d * (0.7 + h * 0.6); r.y = S.y + 0.1 + k * 0.55 + k * k * 0.75 * (0.8 + h * 0.4); return r; };
    for (let i = 0; i < AVES; i++) { const k = (vuelo - i * 0.09) / D * 2.4, e = k > 0 ? lim(k * 9, 0, 1) * lim((2.3 - k) * 3, 0, 1) : 0; donde(i, Math.max(0, k), a); donde(i, Math.max(0, k) + 0.04, b); const g = Math.atan2(b.x - a.x, b.z - a.z), f = Math.sin(tiempo * (15 + (i % 4)) + i * 2); M2.compose(P3.set(a.x, a.y + f * -0.004, a.z), Q.setFromEuler(eu.set(-0.35, g, 0)), E3.setScalar(e || 0.0001)); aves.setMatrixAt(i, M2); for (const l of [0, 1]) alas.setMatrixAt(i * 2 + l, M.makeRotationZ((l ? PI : 0) + (l ? -1 : 1) * (0.25 + f * 0.85)).premultiply(M2)); } E3.set(1, 1, 1); aves.instanceMatrix.needsUpdate = alas.instanceMatrix.needsUpdate = true;
  }

  // ---- Lo que va pasando ----
  function acto(de = 0) { fase = 'misa'; t = de; s = 0; gira = 0; marcha = 0; alza = 0; aplauso = 0; espera = 0; anda = true; reloj = 40; caeran = 0; vuelo = -1; aves.visible = alas.visible = false; prisa = 1; }
  function alaCalle() { fase = 'calle'; s = Math.min(...gente.filter((q) => q.q && q.q.d != null).map((q) => q.q.d - q.q.apr)) - 0.01; gira = 0; anda = true; reloj = 60; prisa = 1; t = K ? K.sale : 0; }
  const repite = () => { if (!S || !K) return; if (quieto) { fase === 'calle' ? parada('misa') : parada('calle'); return; } veces++; acto(Math.max(0, K.va - 9)); }, viva = () => { vivas = 7; caeran = Math.max(caeran, 3.5); for (const q of gente) q.sal = Math.random() * 1.6; };
  // Con «Reducir animaciones»: parada en el momento de la corona o ya en la calle
  function parada(cual) { fase = cual; if (cual === 'misa') { t = K.puesta + 0.5; s = 0; } else s = orden.dV + (S ? Math.min(vuelta.A.largo - 0.5, 1.5) : 0); }
  function avanza(dt, yo) {
    if (fase === 'misa') { if (V.im || t < K.va - 2 || (espera += dt) > 20) t += dt; if (t > K.puesta && t - dt <= K.puesta) { caeran = 13; vuelo = 0; vivas = 15; } if (t > K.sale) { if (vuelta) alaCalle(); else acto(); } return; }
    if (fase === 'descanso') { if ((espera += dt) > 24) acto(); return; }
    const u = s - orden.dV, para = S && u >= T - SOBRA && gira < 1, tapa = yo && !V.fuera && (() => { const dx = yo.x - V.malla.position.x, dz = yo.z - V.malla.position.z, k = Math.cos(V.a), m = Math.sin(V.a), f = (dx * m + dz * k) * (S && u > T ? -1 : 1); return f > 0 && f < L + 0.32 && Math.abs(dx * k - dz * m) < A + 0.05; })(); prisa += lim((tapa ? 0 : 1) - prisa, -dt * 1.6, dt * 0.6);
    const suyo = !S || (u > -aprV - 0.09 && u < T + aprV + 0.01), cerca = S && u > T - 1.2; if ((reloj -= dt) < 0) { anda = !anda || cerca; reloj = anda ? 30 + Math.random() * 18 : 8 + Math.random() * 4; } const va = (anda || cerca || !suyo) && !para;
    alza = hacia(alza, suyo && (va || para || marcha > 0.05 || reloj < 1.6) ? 1 : 0, suyo ? 1.4 : 0.6, dt); marcha += lim((va && (alza > 0.95 || !suyo) ? 1 : 0) - marcha, -dt * 0.7, dt * 0.5); if (para && marcha < 0.05) gira = Math.min(1, gira + (dt / GIRO) * prisa); const v = marcha * prisa; fi = (fi + dt * 2.7 * Math.max(v, para ? 0.5 : 0)) % (PI * 2); s += VEL * v * dt; if (para) s = Math.min(s, orden.dV + T - SOBRA + 1e-4);
    if (!S) { if (ruta.cerrado) s %= ruta.largo; } else if (s > fin) { fase = 'descanso'; espera = 0; marcha = 0; alza = 0; vivas = 6; }
    if (marcha > 0.5 && (sig -= dt) < 0) { sig = 26 + Math.random() * 20; if (!V.fuera && u > 0) caeran = 5; } // desde los balcones
  }

  const mira = (p, x, y, z) => { p.ve = [x * U, y * U, z * U]; p.atento = Math.max(p.atento, 0.3); };
  // ---- Los planos de cerca (js/pueblo-tribuna.js) ----
  let balcones = null;
  function balcon() { // delante del paso, cada vez en una casa: cuando ha pasado, en la siguiente
    const A1 = S ? vuelta.A.largo : 0, tope = !S ? 1e9 : vuelta.B ? (V.u < A1 + vuelta.G / 2 ? A1 - 1.1 : T - 0.6) : T - 0.6, u = lim(V.u, S ? 0.4 : 0, tope), i = Math.floor((u + 0.4) / 2.6); if (balcones && balcones.i === i) return balcones; const L = [], ve = [], q0 = Math.min(i * 2.6 + 1.2, tope), r = {}; for (const y of [0.5, 0.42, 0.6, 0.34]) for (const g of [0.3, 0, 0.7, -0.4, 1.1]) for (const l of [0.24, -0.24, 0.18, -0.18]) { const h = rumbo(q0 + g, 0.05); if (punto(q0 + g, r) < 0.5) continue; L.push([r.x + Math.cos(h) * l, r.y + y, r.z - Math.sin(h) * l]); } for (const g of [-1.2, -0.8, -0.4, 0, 0.4, 0.8]) { punto(q0 + g, r); ve.push([r.x, r.y + 0.2, r.z]); } if (!L.length) { punto(q0, r); L.push([r.x, r.y + 0.5, r.z]); } return (balcones = { i, L, ve });
  }
  const dondeEsta = (k) => { const q = gente.find((o) => o.q && o.q.k === k); if (!q) return null; const [x, y, z, g, f] = lugar(q.q); return f ? null : { x, y, z, a: g }; };
  // Con qué se puede tropezar la cámara: el paso, sin contar el que se mira, y el dosel
  const estorba = (x, y, z, id) => { const dx = x - V.malla.position.x, dz = z - V.malla.position.z, k = Math.cos(V.a), m = Math.sin(V.a); if (S && id === 'plaza') { const [u, v] = aqui(x, z); if (Math.abs(v - S.D / 2) < 0.6 && Math.abs(u - P.xp) < 2.3 && y < S.y + 0.66) return true; } /* el arco de la salida */ if (id !== 'virgen' && id !== 'corona' && !V.fuera && y < V.malla.position.y + 0.43 && Math.abs(dx * k - dz * m) < A + 0.03 && Math.abs(dx * m + dz * k) < L + 0.03) return true; if (!S) return false; const [u, v] = aqui(x, z); return v < P.zt + 0.7 && v > P.zt - 0.6 && Math.abs(u) < S.W / 2 && y < S.y + 0.58; };

  return {
    get hay() { return !!(S || ruta); }, get ruta() { return ruta; }, get sitio() { return S; }, get paso3d() { return V; }, get fase() { return fase; }, get t() { return t; }, get tiempos() { return K; }, get largo() { return orden.largo; }, get T() { return T; }, get s() { return s; }, pasa: (i) => !!ruta && ruta.celdas.has(i),
    dbg: { calle(d = 0) { alaCalle(); s = orden.dV + d; if (S && d > T - SOBRA) gira = 1; }, acto, alli, get K() { return K; }, set mas(v) { t += v; }, get gira() { return gira; } }, // para las pruebas
    get celdas() { return mapa; }, 
    // Lo que se celebra: las campanas a vuelo y los aplausos, para js/ambiente.js. x, z: dónde aplauden · fuerza: de 0 a 1
    fervor() { return quieto || !(vivas > 0 || aplauso > 0.1) || V.fuera ? null : { x: V.malla.position.x, z: V.malla.position.z, repica: vivas > 0, fuerza: Math.max(aplauso, vivas > 0 ? 0.6 : 0) }; },
    // Dónde va la banda y qué toca, para js/ambiente.js
    banda() { if (quieto) return null; const q = gente.find((o) => o.q && o.q.papel === 'banda'); if (!q) return null; const [x, , z, , f, va] = lugar(q.q); if (f) return null; return { x, z, toque: fase === 'misa' ? (t > K.puesta && t < K.puesta + 17 ? 'gloria' : null) : va && marcha * prisa > 0.25 ? 'gloria' : null }; },
    // Lo que se mira al ir a verla desde arriba
    foco(atras) { if (!this.hay) return null; if (S && (fase !== 'calle' || V.u < 0.1)) { const [x, y, z] = alli(P.xp * 0.35, P.zf + 1.2); return { x, y, z, a: S.a }; } if (!V.fuera) return { x: V.malla.position.x - Math.sin(V.a) * atras * 0.3, y: V.malla.position.y, z: V.malla.position.z - Math.cos(V.a) * atras * 0.3, a: V.a }; const p = ruta.punto(ruta.en, {}); return { x: p.x, y: p.y, z: p.z, a: 0 }; },
    // Lo que se puede mirar de cerca. ahora: lo que está pasando y no hay que perderse
    planos() {
      const F = [], de = (id, nombre, texto, foco, mas) => { if (foco()) F.push({ id, nombre, texto, foco, tapa: (x, y, z) => estorba(x, y, z, id), ancho: 0.3, alto: 0.3, sube: 0.12, el: 0.1, ...mas }); }, misa = S && fase !== 'calle', otra = { texto: quieto ? 'Ver la procesión' : 'Ver la coronación otra vez', haz: repite }, grita = { texto: '¡Viva la Virgen de Guaditoca!', haz: viva }, laVirgen = () => (V.fuera ? null : { x: V.malla.position.x, y: V.malla.position.y, z: V.malla.position.z, a: V.a }), enPlaza = (x, z, y, g = 0) => () => { const [X, Y1, Z] = alli(x, z, y); return { x: X, y: Y1, z: Z, a: S.a + g }; };
      const virgen = (mas) => de('virgen', 'La Virgen de Guaditoca', misa ? (K && t < K.puesta && fase === 'misa' ? 'En su paso, con su manto azul, espera la corona.' : 'Ya coronada, en su paso de flores blancas.') : 'Recorre las calles con su corona.', laVirgen, { frente: 1, ancho: 0.42, alto: 0.5, sube: 0.27, el: 0.06, az: 0.16, corto: 'La Virgen', accion: grita, ...mas });
      if (misa) {
        de('plaza', 'La plaza', fase === 'descanso' ? 'La Virgen ha vuelto a la plaza.' : 'El altar, el coro y el pueblo, en la misa de la coronación.', enPlaza((P.xl + P.xp) / 2, P.zf + 0.6, 0), { frente: 1, ancho: P.W * 0.1, alto: 0.72, sube: 0.2, el: 0.3, az: -0.24, accion: otra });
        const en = K && fase === 'misa' && t > K.arriba - 3 && t < K.baja; if (K) de('corona', 'La coronación', t < K.puesta ? 'El arzobispo sube a ponerle la corona.' : '¡Viva la Virgen de Guaditoca!', enPlaza((P.ex + P.xp) / 2 + 0.15, P.zv, PASO), { frente: 1, ancho: 0.42, alto: 0.36, sube: 0.165, el: 0.05, az: -0.12, ahora: en ? `c${veces}` : null, rato: en ? 40 : 12, accion: otra });
        virgen(); const va = K && fase === 'misa' && t > K.va && t < K.fin; de('arzobispo', 'El arzobispo de Sevilla', va ? 'Lleva la corona a la Virgen.' : 'Preside la misa, con los sacerdotes y los diáconos.', () => { const p = dondeEsta('arzobispo0'); return p && { ...p, a: S.a }; }, { frente: 1, ancho: 0.24, alto: 0.24, sube: 0.12, az: -0.1, corto: 'El arzobispo' });
        if (gente.some((q) => q.q && q.q.papel === 'coro')) de('coro', 'El coro', 'Canta en la misa, en sus gradas.', enPlaza(-P.W / 2 + 1.25, P.zf - 1.7, 0.4, 0.28), { frente: 1, ancho: 0.32, alto: 0.32, sube: 0.12, az: -0.5, el: 0.3 }); de('pueblo', 'El pueblo de Guadalcanal', 'Nadie ha querido perdérselo.', enPlaza(P.xa, P.zf + 2.4, 0, PI), { frente: 1, ancho: 0.44, alto: 0.26, sube: 0.1, el: 0.2, corto: 'El pueblo', accion: grita });
      } else {
        const uno = (k) => () => dondeEsta(k), hay = (k) => gente.find((q) => q.q && q.q.papel === k), H2 = gente.filter((q) => q.q && q.q.papel === 'hermano'), m = H2.length ? H2[(H2.length >> 2) * 2] : null; virgen({ ahora: S && V.u > -aprV && V.u < 1 ? `s${veces}` : null });
        F.push({ id: 'balcon', aparte: 1, nombre: 'Desde los balcones', corto: 'Un balcón', texto: 'Para verla pasar entera por la calle.', foco: () => { const p = laVirgen(); if (p) return p; const r = {}; punto(lim(V.u, 0.5, T || 9), r); return { ...r, a: 0 }; }, fija: balcon, ancho: 0.6, alto: 0.4, sube: 0.22, accion: grita }); de('cruz', 'La cruz y los ciriales', 'Abren la procesión.', uno('cruz0'), { corto: 'La cruz' }); if (m) de('hermanos', 'La hermandad', 'La acompañan con sus cirios y sus medallas.', () => { const p = dondeEsta(m.q.k); if (!p) return null; const k = m.q.x; return { ...p, x: p.x - Math.cos(p.a) * k, z: p.z + Math.sin(p.a) * k }; }, { ancho: 0.34 }); de('estandarte', 'El estandarte', 'Con el hermano mayor, las autoridades y las mujeres de mantilla.', uno('estandarte0'), { alto: 0.34, sube: 0.15 });
        de('arzobispo', 'El arzobispo de Sevilla', 'Va detrás de la Virgen, con los sacerdotes.', uno('arzobispo0'), { frente: 1, ancho: 0.26, alto: 0.25, corto: 'El arzobispo' }); if (hay('banda')) de('banda', 'La banda de música', 'Cierra la procesión con sus marchas.', uno('banda1'), { ancho: 0.4, az: 0.7, el: 0.3, accion: S ? { texto: 'Ver la coronación otra vez', haz: repite } : null });
      } return F;
    },
    // Al abrirlos por primera vez, que no se pierda el momento
    alMirar() { if (mirada || quieto || !S || !K) return; mirada = true; if (fase !== 'misa' || t > K.va) { veces++; acto(Math.max(0, K.va - 12)); } },
    choca(x, z, r) {
      if (!V.fuera && (S || ruta)) { const dx = x - V.malla.position.x, dz = z - V.malla.position.z, k = Math.cos(V.a), m = Math.sin(V.a); if (Math.abs(dx * k - dz * m) < A + r && Math.abs(dx * m + dz * k) < L + r) return true; } if (!S) return false; const [u, v] = aqui(x, z), e = r * U; if (Math.abs(u) > S.W / 2 + e || Math.abs(v) > S.D / 2 + e) return false;
      return (v < P.zf + 0.15 + e && u < P.xr + 0.05 + e) || (Math.abs(u - P.ex) < 0.45 + e && v < pieEscalera() + e) || v < P.zt + 0.6 + e || (Math.abs(v - (S.D / 2 - 0.15)) < 0.28 + e && [-1, 1].some((l) => Math.abs(u - P.xp - l * 1.75) < 0.28 + e)) || orden.G.some((q) => q.silla && Math.abs(u - q.sx) < 0.24 + e && Math.abs(v - q.sz) < 0.24 + e);
    },
    // W: como en monta() de js/pueblo-fiestas.js · x, z: la puerta de la iglesia. Devuelve quién sale en ella
    monta(W, x, z, postes, calidad) {
      const era = S ? `${S.x},${S.z},${S.a}` : ruta ? 'ruta' : ''; nivel = calidad; S = busca(W, x, z); P = S && reparto(S.W, S.D); gente = []; mirones = []; mapa = null; balcones = null; K = null; if (sillas) { grupo.remove(sillas); sillas.dispose(); sillas = null; } altar.visible = false; veA = -1;
      orden = coloca(elenco(nivel), P, nivel); recorre({ ...W, cx: x, cz: z }); grupo.visible = !!(S || ruta); if (!S && !ruta) return []; if (S && !vuelta) for (const q of orden.G) if (q.d != null && !ruta) q.d = null;
      if (S) {
        const id = `${S.W}${S.propio || ''}`; molde = MOLDES[id] || (MOLDES[id] = []); altar.position.set(S.x, S.y, S.z); altar.rotation.y = S.a; altar.geometry = new THREE.BufferGeometry(); aprV = (P.sale - P.zp) / U; mapa = new Set(); for (let i = 0; i <= 14; i++) for (let j = 0; j <= 14; j++) { const [X, , Z] = alli((i / 14 - 0.5) * S.W, (j / 14 - 0.5) * S.D); mapa.add(toCell(Z) * N + toCell(X)); }
        for (const q of orden.G) if (q.d != null) { const L0 = [[q.sx, q.sz], ...q.va]; if (q.silla) L0.shift(); const w = q.x * U; q.sale = senda([...L0, [P.xp + w, P.sale]]); q.entra = senda([[P.xp - w, P.sale], ...L0.reverse()]); q.apr = q.sale.largo / U; q.ret = q.entra.largo / U; }
        fin = Math.max(orden.dV + T + aprV, ...orden.G.filter((q) => q.d != null).map((q) => q.d + T + q.ret)) + 0.02; const mesa = [P.xr - 1.0, P.zt + 2.2]; c1 = senda([[P.xa, P.za - 0.75], [P.xa + 0.5, P.zt + 2.0], mesa]); c2 = senda([mesa, [P.xe, P.zf - 0.2], [P.xe, P.zf + 0.75], [P.ex, pieEscalera() + 0.25], [P.ex, P.zv + 0.35], [P.ex + 0.32, P.zv]]); c3 = senda([[P.ex + 0.32, P.zv], [P.ex, P.zv + 0.35], [P.ex, pieEscalera() + 0.25], [P.xe, P.zf + 0.75], [P.xe, P.zf - 0.2], mesa, [P.xa + 0.5, P.zt + 2.0], [P.xa, P.za - 0.75]]);
        { const k = { va: 22 }; k.mesa = k.va + c1.largo / 0.7; k.coge = k.mesa + 0.9; k.sube = k.coge + 1.6; k.arriba = k.sube + c2.largo / 0.72; k.alza = k.arriba + 0.9; k.suelta = k.alza + 2.6; k.puesta = k.suelta + 2.4; k.vuelto = k.puesta + 2.2; k.baja = k.puesta + 10; k.fin = k.baja + c3.largo / 0.8; k.sale = k.fin + 7; K = k; }
        const Si = orden.G.filter((q) => q.silla); sillas = new THREE.InstancedMesh(sillaG, mat, Math.max(1, Si.length)); sillas.castShadow = sillas.receiveShadow = true; sillas.frustumCulled = false; Si.forEach((q, i) => sillas.setMatrixAt(i, M.compose(P3.set(...alli(q.sx, q.sz)), Q.setFromAxisAngle(Y, S.a + q.sa), UNO))); grupo.add(sillas); charcos.setMatrixAt(1, M.compose(P3.set(...alli(P.xa, P.zf + 0.6, 0.12)), Q.identity(), E3.set(1.3, 1, 1.3))); E3.set(1, 1, 1);
      } else { fase = 'calle'; charcos.setMatrixAt(1, M.makeScale(0, 0, 0)); if (quieto) s = aparca(ruta, orden.largo, 0.05); else if (era !== 'ruta') s = ruta.en + orden.dV - 0.5; s = ruta.cerrado ? ((s % ruta.largo) + ruta.largo) % ruta.largo : s; }
      const ahora = S ? `${S.x},${S.z},${S.a}` : 'ruta'; if (S && quieto) parada(fase === 'calle' && era === ahora ? 'calle' : 'misa'); else if (S && (era !== ahora || fase === 'calle' && !vuelta)) acto(8); else if (S && fase === 'calle') s = Math.min(s, fin); coronada = -1; lleva();
      const prenda = (donde, que, hueso, mas = {}) => { const m = new THREE.Mesh(hecho(donde, que), mat); m.castShadow = true; return { malla: m, hueso, ...mas }; };
      for (const q of orden.G) {
        if (!S && q.d == null) continue; const e = SUYO.get(q.k) || {}; if (!SUYO.has(q.k)) { if (q.tocado) { e.corona = new THREE.Mesh(hecho(CABEZA, q.tocado), mat); e.corona.userData.gorro = 1; } if (q.pecho && nivel > 1) e.pecho = prenda(PECHO, q.pecho, 'spine_03'); if (q.mano) e.mano = prenda(MANO, q.mano, 'hand_l', { recto: 1 }); SUYO.set(q.k, e); }
        q.pie = q.silla ? 0 : 1; const [X, Y1, Z, g] = lugar(q), F = q.util === 'cirio' ? LLEVA[q.x > 0 ? 'zurdo' : 'cirio'] : q.fuerza, G = { ...q, q, k: `co${q.k}`, x: X, y: Y1, z: Z, a: g, fuerza: F, anda: F, corona: e.corona || null, prendas: e.pecho || e.mano ? [e.pecho, e.mano].filter(Boolean) : null, mano: e.mano, brazo: q.util ? q.brazo || 0.5 : 0, sienta: q.silla && S ? 1 : 0, sube: 0 }; if (q.papel === 'arzobispo') obispo = G; gente.push(G);
      } utiles.reparte(gente);
      // Los que la ven pasar
      let m = 0; const cuantos = ruta ? (nivel > 1 ? 14 : 9) : 0; for (let k = 0; k < 26 && m < cuantos; k++) for (const lado of [-1, 1]) {
        const h = hash2(k, lado, 63), q = (S ? 1.5 : ruta.en) + (S ? k : (k % 2 ? 1 : -1) * Math.ceil(k / 2)) * 0.24 + (h - 0.5) * 0.07; if (m >= cuantos || h > 0.86 || (S ? q > T - 1.4 : false)) continue; const f = punto(q, P3), X0 = P3.x, Z0 = P3.z; if (f < 0.6) continue; const g1 = rumbo(q + 0.06, 0.06), g2 = rumbo(q - 0.06, 0.06); if (Math.abs(corto(g1 - g2)) > 0.15) continue;
        const X = X0 + Math.cos(g1) * lado * 0.215, Z = Z0 - Math.sin(g1) * lado * 0.215; if (W.map[toCell(Z) * N + toCell(X)] >= 0 || postes.some((e) => Math.hypot(e[0] - X, e[1] - Z) < 0.07)) continue; const o = devoto(m++), p = { k: `com${k}${lado}`, x: X, y: null, z: Z, a: g1 - (lado * PI) / 2, v: o.v, n: o.n, s: q, publico: 1 }; mirones.push(p); gente.push(p);
      }
      prepara(); return gente;
    },
    // dt, segundos · vecinos: js/gente.js · yo: quien pasea, o null
    paso(dt, vecinos, cam, yo) {
      if (!S && !ruta) return; vecinosDe = vecinos; detalla(cam); viste(vecinos); if (!quieto) { tiempo += dt; vivas = Math.max(0, vivas - dt); avanza(dt, yo); } lleva(); calza(); utiles.empieza();
      const enActo = S && fase === 'misa' && K, celebra = enActo ? t > K.puesta && t < K.puesta + 13 : vivas > 0, aPie = S && (enActo ? t > K.coge - 1 : fase === 'descanso' ? espera < 10 : V.u < 0.6 || V.u > T - 0.9); if (quieto) aplauso = celebra ? 1 : 0; else aplauso = hacia(aplauso, celebra ? 1 : 0, 1.4, dt); const Vp = V.malla.position, cara = Vp.y + 0.37, palmas = Math.pow(Math.abs(Math.sin(tiempo * PI * 2.2)), 0.6), Lo = obispo ? lugar(obispo.q) : null, B = brazosDe(); pon(Lo);
      if (caeran > 0 && dt) { caeran -= dt; const n = (caeran > 5 ? 34 : 22) * (nivel > 2 ? 1 : 0.6) * dt, k = Math.floor(n + Math.random()); if (k) suelta(Vp.x + Math.sin(V.a) * 0.08, Vp.y + 0.62, Vp.z + Math.cos(V.a) * 0.08, 0.26, k, Vp.y - ALZA * suave(alza) + 0.004); } caen(dt); vuelanAves(dt);
      for (const G of gente) {
        const p = vecinos.fijo(G.k); if (!G.q) { if (p && !quieto && !V.fuera && Math.hypot(Vp.x - G.x, Vp.z - G.z) < 1.6) { mira(p, Vp.x, cara, Vp.z); if (vivas > 0 && G.sal != null && (G.sal -= dt) < 0) { G.sal = null; p.saluda(); } } continue; }
        const q = G.q; if (q.silla && S) { const quiere = aPie && q.d == null ? 1 : aPie || (fase === 'calle' && s - q.d > -q.apr - 0.12 && s - q.d < T + q.ret) ? 1 : 0; q.pie = quieto ? quiere : hacia(q.pie, quiere, 1.1, dt); }
        const J = q === (obispo && obispo.q) ? Lo : lugar(q), [x, y, z, g, fuera, va] = J, w = p ? p.rumbo : g; utiles.empuna(G, x, y, z, va || quieto ? g : w, p ? p.alto : 1.7, fuera, q.util === 'incensario' ? Math.sin(tiempo * 2.4 + q.x * 60) * (quieto ? 0 : 0.42) : 0); if (!p) continue;
        p.fuera = fuera; p.x = x * U; p.y = y * U; p.z = z * U; const R = p.puesto; if (q.prima) R.prima = p.dist < 14 ? 1 : 0; R.giro = g; const v = !va || quieto ? 0 : enActo ? 0.72 : VEL * U * marcha * prisa; R.vel = v; if (quieto || (va && Math.abs(corto(p.rumbo - g)) > 2.4)) p.rumbo = p.quiere = g;
        if (q.silla && S) { const n = q.pie < 0.5 ? 1 : 0; if (R.sienta !== n) { R.sienta = n; p.postura(n ? G.pose || (G.pose = ['sentada_a', 'sentada_b', 'sentada_c'][Math.floor(hash2(Math.round(q.sx * 9), Math.round(q.sz * 9), 4) * 3)]) : p.propia); } }
        const parado = !va, palmea = aplauso > 0.3 && parado && /pueblo|mantilla|autoridad|hermanomayor/.test(q.papel) && !(q.util && q.papel !== 'hermanomayor') && q.pie > 0.6; let F = parado && fase !== 'calle' && q.reza ? q.reza : G.anda;
        if (palmea) { F = G.palma || (G.palma = PALMA()); for (const i of [0, 3]) F[i + 1][1] = (i ? 1 : -1) * (0.62 - palmas * 0.3 * (hash2(q.n, 1, 2) < 0.5 ? 1 : 0.8)); } if (vivas > 0 && G.sal != null && parado && !palmea && !q.util && (G.sal -= dt) < 0) { G.sal = null; p.saluda(); }
        if (G === obispo) { F = B.F; const con = B.bac && G.prendas.length > 1 ? null : B.bac; if (con || (!B.bac && G.prendas.includes(G.mano))) { G.prendas = R.prendas = B.bac ? [...G.prendas, G.mano] : G.prendas.filter((o) => o !== G.mano); if (!B.bac) G.mano.malla.removeFromParent(); } const k = B.toma ? B.toma[2] : 0, e = p.alto / 1.7; p.toca = k ? { l: { p: [0.115 * e, B.toma[0] * e, B.toma[1] * e], w: k }, r: { p: [-0.115 * e, B.toma[0] * e, B.toma[1] * e], w: k } } : null; p.tronco = B.echa ? { cad: 0, inc: B.echa, gir: 0, lad: 0, cuello: -0.1 } : null; }
        R.fuerza = p.fuerza = F; R.brazo = palmea ? 0.5 + 2.5 * suave(lim(Math.sin(tiempo * 1.1 + q.n) * 4 - 1.8, 0, 1)) : F === G.anda && q.util ? G.brazo : 0; if (va || quieto) continue;
        if (enActo && t > K.coge && t < K.sale) { if (q !== obispo.q || t < K.vuelto) { const [X, Y1, Z] = q === obispo.q || t > K.arriba ? [Vp.x, cara, Vp.z] : [Lo[0], Lo[1] + 0.15, Lo[2]]; if (t > K.sube || q !== obispo.q) mira(p, X, Y1, Z); } } else if (enActo && /pueblo|mantilla|autoridad|hermano|nina/.test(q.papel)) mira(p, Lo[0], Lo[1] + 0.15, Lo[2]); else if (S && !V.fuera && V.u > -90 && Math.hypot(Vp.x - x, Vp.z - z) < 1.8 && /pueblo|coro/.test(q.papel)) mira(p, Vp.x, cara, Vp.z);
      }
      utiles.acaba();
    },
    luz(u, V1) { utiles.luz(u); for (const f of [V.fuego, velas]) { f.u.uE.value = u.uE.value; f.u.uLejos.value.copy(u.uLejos.value); } charcoM.uniforms.uF.value = V1.lamp * 0.3; charcos.visible = V1.lamp > 0.03; },
    brilla(u) { utiles.brilla(u); for (const f of [V.fuego, velas]) { f.u.uT.value = u.uT.value; f.u.uPx.value = u.uPx.value; } },
    suelta() { vivo = false; clearTimeout(tareas); raiz.remove(grupo); for (const g of V.geo) if (g) g.dispose(); V.fuego.suelta(); velas.suelta(); if (V.im) V.im.suelta(); for (const k in MOLDES) for (const m of MOLDES[k]) if (m) m.geo.dispose(); sillaG.dispose(); if (sillas) sillas.dispose(); sombras.suelta(); charcos.dispose(); charcoG.dispose(); charcoM.dispose(); pies.dispose(); pieG.dispose(); petalos.dispose(); petG.dispose(); petM.dispose(); aves.dispose(); alas.dispose(); aveG.dispose(); alaGeo.dispose(); utiles.suelta(); for (const e of SUYO.values()) { if (e.corona) e.corona.removeFromParent(); for (const q of [e.pecho, e.mano]) if (q) q.malla.removeFromParent(); } for (const k in GEO) GEO[k].dispose(); },
  };
}
