// La ermita: sola, en medio del campo, con su explanada y el camino que la une al pueblo. Se construye como un edificio
// más, pero fuera del terreno del pueblo (dónde cabe, en js/pueblo-campo.js), y sin ella no hay romería (js/pueblo-romeria.js): la
// Virgen sale de aquí o vuelve aquí. El camino se hace solo. Del santuario de verdad son el pórtico, la nave única, la cúpula con linterna, el
// camarín, la plazuela con portales y el pilar con la cruz; la cal y la espadaña son suposiciones. La usa js/pueblo3d.js.
import * as THREE from './lib/three.min.js';
import { N, CELL, ERMITA, K_ERMITA, recinto, terrain } from './pueblo-datos.js';
import { HALF, cellX, toCell, hash2 } from './pueblo-terreno.js';
import { Builder, MODELS, PAL, cypress, oak } from './pueblo-modelos.js';
import { traza } from './pueblo-ruta.js';

const PI = Math.PI, NO = { noao: true }, lim = (x, a, b) => (x < a ? a : x > b ? b : x);
export const EXPLANADA = 1.15; // del centro del recinto al de la explanada, hacia delante

// ---------------- El edificio ----------------
// En unidades del pueblo, con el frente hacia +Z y el centro del recinto en el origen
const TEJA = [PAL.teja, PAL.teja2], CAL = PAL.cal, SOL = PAL.cal2, ZOCALO = PAL.ocre;
// Un paño de pared con arcos, en el plano z = 0. V: [centro, medio ancho, alto del arranque]
function arcada(b, x0, x1, h, V, fondo, c = CAL) {
  const n = b.lite ? 5 : 10, z = [fondo / 2, -fondo / 2], T = [x0, ...V.flatMap(([x, r]) => [x - r, x + r]), x1]; for (let i = 0; i < T.length; i += 2) if (T[i + 1] - T[i] > 0.002) b.box(T[i + 1] - T[i], h, fondo, (T[i] + T[i + 1]) / 2, 0, 0, c);
  for (const [x, r, y] of V) for (let i = 0; i < n; i++) { const p = [i, i + 1].map((k) => { const a = PI - (k / n) * PI; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; }), [[a, ya], [d, yd]] = p; for (const [k, w] of [[0, 1], [1, -1]]) b.quad([a, ya, z[k]], [d, yd, z[k]], [d, h, z[k]], [a, h, z[k]], c, [x, y, -w * 9], NO); b.quad([a, ya, z[0]], [d, yd, z[0]], [d, yd, z[1]], [a, ya, z[1]], SOL, [x, 9, 0], NO); }
}
export function ermita(b) {
  const w = 0.92, h = 0.6, z0 = -0.72, z1 = 0.34, zm = (z0 + z1) / 2, d = z1 - z0; // la nave
  b.box(w, h, d, 0, 0, zm, CAL); b.box(w + 0.012, 0.075, d + 0.012, 0, -0.03, zm, ZOCALO, NO); b.gable(d + 0.03, w + 0.07, 0.24, 0, h, zm, { ry: PI / 2 });
  for (const s of [-1, 1]) for (const z of [-0.5, -0.12, 0.22]) { b.box(0.075, 0.42, 0.09, s * (w / 2 + 0.03), 0, z, CAL); b.slab([[s * (w / 2 - 0.005), 0.5, z - 0.05], [s * (w / 2 - 0.005), 0.5, z + 0.05], [s * (w / 2 + 0.078), 0.41, z + 0.05], [s * (w / 2 + 0.078), 0.41, z - 0.05]], 0.012, TEJA[1], NO); }
  for (const s of [-1, 1]) for (const z of [-0.31, 0.05]) b.win(s * (w / 2), 0.36, z, 0.075, 0.12, { ry: (s * PI) / 2, reja: false });
  // La fachada: hastial, óculo y espadaña de un solo hueco, con su campana
  b.push(0, 0, z1 + 0.005); b.box(w + 0.03, h, 0.05, 0, 0, 0, CAL); for (const s of [-1, 1]) b.quad([s * (w / 2 + 0.015), h, s * 0], [0, h, 0], [0, h + 0.27, 0], [s * (w / 2 + 0.015), h + 0.02, 0], CAL, [0, h, -1], NO);
  b.tri([-w / 2 - 0.015, h, 0.025], [w / 2 + 0.015, h, 0.025], [0, h + 0.27, 0.025], CAL, [0, h, -1], NO); b.tri([-w / 2 - 0.015, h, -0.025], [w / 2 + 0.015, h, -0.025], [0, h + 0.27, -0.025], CAL, [0, h, 1], NO);
  for (const s of [-1, 1]) { const x = s * (w / 4 + 0.0075), l = Math.hypot(w / 2 + 0.015, 0.27); b.cbox(l, 0.022, 0.07, x, h + 0.142, 0, ZOCALO, { noao: true, rz: s * -Math.atan2(0.27, w / 2 + 0.015) }); }
  b.cyl(0.036, 0.036, 0.012, 12, 0, h + 0.03, 0.022, 0x3B3A38, { noao: true, rx: PI / 2, center: true }); if (!b.lite) b.cyl(0.05, 0.05, 0.008, 14, 0, h + 0.03, 0.022, ZOCALO, { noao: true, rx: PI / 2, center: true });
  b.push(0, h + 0.235, 0); arcada(b, -0.13, 0.13, 0.25, [[0, 0.055, 0.13]], 0.065); b.box(0.29, 0.02, 0.09, 0, 0.25, 0, ZOCALO, NO); b.box(0.29, 0.018, 0.085, 0, -0.005, 0, ZOCALO, NO); for (const q of [1, -1]) b.tri([-0.13, 0.27, q * 0.03], [0.13, 0.27, q * 0.03], [0, 0.35, q * 0.03], CAL, [0, 0.3, -q], NO); for (const s of [-1, 1]) b.quad([s * 0.14, 0.268, 0.045], [s * 0.14, 0.268, -0.045], [0, 0.362, -0.045], [0, 0.362, 0.045], TEJA[0], [0, 0, 0], NO);
  b.cone(0.036, 0.062, 10, 0, 0.09, 0, PAL.bronce, NO); b.cbox(0.075, 0.014, 0.02, 0, 0.158, 0, PAL.madera, NO); b.cbox(0.011, 0.085, 0.011, 0, 0.395, 0, PAL.forja, NO); b.cbox(0.046, 0.011, 0.011, 0, 0.405, 0, PAL.forja, NO); b.pop(); b.pop();
  // El pórtico, de tres arcos, con la puerta al fondo y la lápida de 1647
  const pz = z1 + 0.03, pf = 0.36, ph = 0.35; b.push(0, 0, pz + pf); arcada(b, -w / 2, w / 2, ph, [[-0.3, 0.105, 0.17], [0, 0.125, 0.18], [0.3, 0.105, 0.17]], 0.06); b.pop(); for (const s of [-1, 1]) { b.push(s * (w / 2 - 0.03), 0, pz + pf / 2, PI / 2); arcada(b, -pf / 2, pf / 2, ph, [[0, 0.1, 0.17]], 0.06); b.pop(); }
  b.slab([[-w / 2 - 0.05, ph - 0.012, pz + pf + 0.075], [w / 2 + 0.05, ph - 0.012, pz + pf + 0.075], [w / 2 + 0.05, ph + 0.13, pz - 0.01], [-w / 2 - 0.05, ph + 0.13, pz - 0.01]], 0.02, TEJA[0], NO); if (!b.lite) for (let i = 0; i <= 16; i++) { const x = -w / 2 - 0.04 + (i / 16) * (w + 0.08); b.cbox(0.02, 0.012, 0.47, x, ph + 0.071, pz + pf / 2 + 0.032, TEJA[i % 2], { noao: true, rx: Math.atan2(0.142, 0.445) }); } // las canales
  for (const s of [-1, 1]) b.tri([s * (w / 2), ph, pz], [s * (w / 2), ph, pz + pf], [s * (w / 2), ph + 0.12, pz], CAL, [0, ph, pz], NO);
  b.door(0, pz, 0.17, 0.25, PAL.madera, { arch: true, frame: PAL.piedra }); b.cbox(0.09, 0.055, 0.008, 0.2, 0.22, pz + 0.004, 0xE9E3D4, NO); b.box(w + 0.1, 0.03, pf + 0.12, 0, -0.012, pz + pf / 2 + 0.02, PAL.piedra2, NO);
  if (!b.lite) for (const s of [-1, 1]) b.box(0.16, 0.034, 0.05, s * 0.3, 0.018, pz + 0.035, PAL.ladrillo, NO); // los poyos
  // La capilla mayor, más alta, con su cúpula de teja y la linterna
  const cz = z0 - 0.37, cw = 1, cd = 0.76, ch = 0.74; b.box(cw, ch, cd, 0, 0, cz, CAL); b.box(cw + 0.012, 0.075, cd + 0.012, 0, -0.03, cz, ZOCALO, NO); b.box(cw + 0.05, 0.03, cd + 0.05, 0, ch - 0.01, cz, ZOCALO, NO); b.hip(cw + 0.08, cd + 0.08, 0.13, 0, ch + 0.015, cz);
  b.cyl(0.3, 0.3, 0.17, 8, 0, ch + 0.05, cz, CAL, { noao: true, ry: PI / 8 }); b.cyl(0.325, 0.325, 0.022, 8, 0, ch + 0.215, cz, ZOCALO, { noao: true, ry: PI / 8 }); if (!b.lite) for (let k = 0; k < 8; k++) { const a = (k / 8) * PI * 2; b.cbox(0.05, 0.075, 0.01, Math.sin(a) * 0.279, ch + 0.15, cz + Math.cos(a) * 0.279, 0x57534C, { noao: true, ry: a }); }
  const R = b.lite ? 4 : 7, L = b.lite ? 8 : 16, P = (i, j) => { const t = (i / R) * PI * 0.46, a = (j / L) * PI * 2; return [Math.sin(a) * Math.cos(t) * 0.305, ch + 0.235 + Math.sin(t) * 0.25, cz + Math.cos(a) * Math.cos(t) * 0.305]; }; for (let i = 0; i < R; i++) for (let j = 0; j < L; j++) b.quad(P(i, j), P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), L > 8 && j % 2 ? TEJA[1] : TEJA[0], [0, ch, cz], NO);
  const ly = ch + 0.475; b.cyl(0.062, 0.07, 0.1, 8, 0, ly, cz, CAL, NO); if (!b.lite) for (let k = 0; k < 4; k++) { const a = (k / 4) * PI * 2 + PI / 4; b.cbox(0.026, 0.06, 0.006, Math.sin(a) * 0.063, ly + 0.05, cz + Math.cos(a) * 0.063, 0x4A5560, { noao: true, ry: a }); } b.cyl(0.076, 0.076, 0.014, 8, 0, ly + 0.1, cz, ZOCALO, NO); b.cone(0.072, 0.075, 8, 0, ly + 0.112, cz, TEJA[0], NO); b.ico(0.014, 0, ly + 0.2, cz, PAL.bronce, NO); b.cbox(0.009, 0.08, 0.009, 0, ly + 0.245, cz, PAL.forja, NO); b.cbox(0.04, 0.009, 0.009, 0, ly + 0.255, cz, PAL.forja, NO);
  for (const s of [-1, 1]) b.win(s * (cw / 2), 0.46, cz, 0.085, 0.13, { ry: (s * PI) / 2, reja: false });
  const kz = cz - cd / 2 - 0.22; b.box(0.56, 0.6, 0.46, 0, 0, kz, CAL); b.box(0.572, 0.075, 0.472, 0, -0.03, kz, ZOCALO, NO); b.hip(0.63, 0.53, 0.15, 0, 0.6, kz); b.win(0, 0.4, kz - 0.23, 0.08, 0.12, { ry: PI, reja: false }); // el camarín
  // La casa del santero, pegada a la nave
  const sx = -w / 2 - 0.3, sw = 0.5, sd = 0.86, sz = -0.2; b.box(sw, 0.33, sd, sx, 0, sz, CAL); b.box(sw + 0.012, 0.06, sd + 0.012, sx, -0.02, sz, ZOCALO, NO); b.gable(sd + 0.03, sw + 0.09, 0.13, sx, 0.33, sz, { ry: PI / 2 }); b.door(sx + 0.07, sz + sd / 2, 0.095, 0.2, PAL.verde, { frame: SOL }); b.win(sx - 0.12, 0.18, sz + sd / 2, 0.075, 0.1, {}); b.win(sx - sw / 2, 0.18, sz + 0.2, 0.07, 0.095, { ry: -PI / 2 }); b.win(sx - sw / 2, 0.18, sz - 0.2, 0.07, 0.095, { ry: -PI / 2 }); b.chimney(sx - 0.1, sz - 0.18, 0.4, 0.17, true); if (!b.lite) b.pots(sx - 0.12, 0.02, sz + sd / 2 + 0.03, 0.16, PAL.geranio);
}
// Tal como se pone en el campo: sobre un zócalo de piedra que salva la cuesta. La usa también js/visitas/sitios6.js
export function conZocalo(b) { b.box(1.12, 0.5, 2.62, 0, -0.5, -0.42, PAL.piedra3, NO); b.box(0.56, 0.4, 0.92, -0.78, -0.4, -0.2, PAL.piedra3, NO); ermita(b); }
// La plazuela: el portal de los feriantes a un lado, el pilar con la cruz, la fuente, los poyos y unos árboles
const MACIZOS = [[0, -0.6, 0.5, 1.02], [0, 0.72, 0.46, 0.03, 1], [-0.79, -0.2, 0.27, 0.45], [-1.2, 1.12, 0.13, 0.5], [0.72, 1.5, 0.09, 0.09], [1.12, 0.9, 0.12, 0.16]]; // lo que no se atraviesa: centro y medio tamaño; con un 1, solo los pilares del pórtico
export function plazuela(b) {
  b.push(-1.2, 0, 1.12, PI / 2); const V = [-0.33, -0.11, 0.11, 0.33].map((x) => [x, 0.08, 0.13]); b.push(0, 0, 0.12); arcada(b, -0.5, 0.5, 0.26, V, 0.045); b.pop(); b.box(1, 0.33, 0.04, 0, 0, -0.12, CAL); for (const s of [-1, 1]) { b.box(0.04, 0.27, 0.24, s * 0.48, 0, 0, CAL); b.tri([s * 0.5, 0.27, 0.12], [s * 0.5, 0.27, -0.12], [s * 0.5, 0.35, -0.12], CAL, [0, 0.3, 0], NO); }
  b.slab([[-0.53, 0.24, 0.175], [0.53, 0.24, 0.175], [0.53, 0.37, -0.15], [-0.53, 0.37, -0.15]], 0.018, TEJA[1], NO); if (!b.lite) for (let i = 0; i <= 17; i++) b.cbox(0.02, 0.011, 0.345, -0.52 + (i / 17) * 1.04, 0.323, 0.012, TEJA[(i + 1) % 2], { noao: true, rx: Math.atan2(0.13, 0.325) }); b.box(0.9, 0.034, 0.05, 0, 0, -0.075, PAL.ladrillo, NO); b.pop();
  b.push(0.72, 0, 1.5); b.box(0.18, 0.03, 0.18, 0, -0.02, 0, PAL.piedra2, NO); b.box(0.13, 0.03, 0.13, 0, 0.01, 0, PAL.piedra, NO); b.box(0.062, 0.27, 0.062, 0, 0.04, 0, CAL, NO); b.box(0.085, 0.018, 0.085, 0, 0.31, 0, PAL.piedra2, NO); b.cbox(0.012, 0.115, 0.012, 0, 0.385, 0, PAL.forja, NO); b.cbox(0.064, 0.012, 0.012, 0, 0.4, 0, PAL.forja, NO); b.pop(); // el pilar con la cruz
  b.push(1.12, 0, 0.9, -PI / 2); b.box(0.3, 0.09, 0.15, 0, -0.01, 0, PAL.piedra2, NO); b.box(0.25, 0.012, 0.1, 0, 0.073, 0.004, PAL.agua, NO); b.box(0.12, 0.19, 0.04, 0, 0, -0.085, CAL, NO); b.box(0.14, 0.016, 0.055, 0, 0.19, -0.085, ZOCALO, NO); b.cbox(0.012, 0.012, 0.05, 0, 0.13, -0.05, PAL.bronce, NO); b.pop(); // el pilón
  for (const [x, z, g] of [[0.95, 0.35, -PI / 2], [-0.62, 1.8, PI], [0.35, 1.86, PI]]) b.bench(x, z, g);
  cypress(b, 0.68, 0.18, 1.15); cypress(b, 0.7, -0.2, 1); oak(b, 1.12, -0.85, 1.25); oak(b, -1.2, -0.95, 1.35); oak(b, 1.15, 1.9, 1.15);
}

// ---------------- Por dónde se llega ----------------
const coste = new Float64Array(N * N), viene = new Int32Array(N * N), D8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
// De la casilla de a la calle más cercana a (cx, cz): por el campo hasta un camino, y por él hasta el centro. eje: si ya
// hay camino, sus casillas; se va por él y solo se entra en el pueblo por donde la tapia está abierta. Devuelve las casillas
function llega(W, T, via, a, X0, Y0, veta, eje = null) {
  const { map } = W, calle = (i) => map[i] < 0, H = [], sube = (c, i) => { let k = H.length; H.push([c, i]); while (k) { const p = (k - 1) >> 1; if (H[p][0] <= H[k][0]) break; [H[p], H[k]] = [H[k], H[p]]; k = p; } }, saca = () => { const r = H[0], u = H.pop(); if (H.length) { H[0] = u; let k = 0; for (;;) { let m = k; for (const h of [2 * k + 1, 2 * k + 2]) if (h < H.length && H[h][0] < H[m][0]) m = h; if (m === k) break; [H[m], H[k]] = [H[k], H[m]]; k = m; } } return r; };
  const alto = new Float32Array(N * N).fill(NaN), al = (i) => (alto[i] === alto[i] ? alto[i] : (alto[i] = W.suelo(cellX(i % N), cellX((i / N) | 0)))); coste.fill(1e9); coste[a] = 0; viene[a] = a; sube(0, a); let fin = -1, mejor = 1e9, campo = a, cerca = 1e9;
  while (H.length) {
    const [c, i] = saca(); if (c > coste[i] || c > 260) continue; const x = i % N, y = (i / N) | 0; const e = Math.hypot(x - X0, y - Y0); if (e < cerca) { cerca = e; campo = i; } if (calle(i) && e * 2.5 + c * 0.05 < mejor) { mejor = e * 2.5 + c * 0.05; fin = i; }
    for (const [u, w] of D8) { const p = x + u, q = y + w; if (p < 1 || q < 1 || p > N - 2 || q > N - 2) continue; const j = q * N + p, firme = calle(j) || via.has(j); if (!firme && (map[j] || T.wet[j] || veta(j))) continue; if (u && w && (calle(j) || calle(i) || [y * N + p, q * N + x].some((k) => map[k] > 0 || T.wet[k]))) continue; // en el campo se ataja; en las calles, no
      const n = c + Math.hypot(u, w) * (eje && eje.has(j) ? 0.25 : firme ? 0.4 : 1 + hash2(p >> 1, q >> 1, 91) * 0.9) + Math.abs(al(j) - al(i)) * 9 + (eje && T.mine(x, y) !== T.mine(p, q) && !(firme && (calle(i) || via.has(i))) ? 60 : 0); if (n < coste[j]) { coste[j] = n; viene[j] = i; sube(n, j); } }
  }
  if (fin < 0) fin = campo; const L = [fin]; // si no hay calles, hasta el centro del pueblo
  while (L[L.length - 1] !== a) L.push(viene[L[L.length - 1]]); return L.reverse();
}
// ---------------- Montaje ----------------
const cuenta = (s) => { let h = 7; s = typeof s === 'string' ? s : JSON.stringify(s || 0); for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; };
// raiz: dónde se cuelga · mat: el material de los edificios · hojas: cómo dan sombra las copas de cerca
// En el catálogo y mientras se elige el sitio (js/pueblo-modelos.js)
MODELS[ERMITA] = (b) => { ermita(b); plazuela(b); };
const puestaEn = (e) => { const q = recinto(e); return { X: q.x, Y: q.y, A: q.w, B: q.d, k: e.r, a: (e.r * PI) / 2, x: (q.x + q.w / 2) * CELL - HALF, z: (q.y + q.d / 2) * CELL - HALF }; };

export function crearErmita({ raiz, mat, hojas }) {
  const g = new THREE.Group(), tierraM = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), c = new THREE.Color(); raiz.add(g);
  let sitio = null, casa = null, plaza = null, tierra = null, celdas = new Set(), senda = new Set(), bultos = [], nivel = -1, W = null, T = null, via = null, puesta = '', andada = '', hecha = '', humo = [];
  const alli = (x, z) => { const k = Math.cos(sitio.a), n = Math.sin(sitio.a); return [sitio.x + x * k + z * n, sitio.z - x * n + z * k]; }, quita = (m) => { if (m) { g.remove(m); m.geometry.dispose(); } return null; };
  // Las casillas del recinto por las que se puede salir: las de la explanada
  const veta = (i) => { const x = i % N, y = (i / N) | 0; if (x < sitio.X || x >= sitio.X + sitio.A || y < sitio.Y || y >= sitio.Y + sitio.B) return false; const X = cellX(x) - sitio.x, Z = cellX(y) - sitio.z, k = Math.cos(sitio.a), n = Math.sin(sitio.a), v = X * n + Z * k; return v < 1.1 || Math.abs(X * k - Z * n) > 1; };
  const puerta = () => { const [x, z] = alli(0, 1.62); return toCell(z) * N + toCell(x); };

  // La tierra pisada: la explanada y el camino, con los bordes deshechos
  function pisa() {
    const G = [], C = [], I = [], pon = (x, z, k) => { const h = hash2(Math.round(x * 9), Math.round(z * 9), 5); G.push(x, W.suelo(x, z) + 0.016, z); c.set(0xC9AE7C).multiplyScalar(0.9 + h * 0.14); C.push(c.r, c.g, c.b, k); return G.length / 3 - 1; };
    const x0 = -1.45, z0 = -0.15, nx = 21, nz = 17, u = 2.9 / nx, w = 2.35 / nz; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = x0 + i * u, z = z0 + j * w, e = 1 - Math.hypot(x / 1.42, (z - 1) / 1.14) + (hash2(i, j, 77) - 0.5) * 0.12; pon(...alli(x, z), lim(e / 0.16, 0, 0.92)); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const q = j * (nx + 1) + i; I.push(q, q + nx + 1, q + 1, q + 1, q + nx + 1, q + nx + 2); }
    const R = sitio.ruta, p = {}, q = {}, fin = sitio.campo; let antes = -1; for (let s = 0; s <= fin; s += 0.12) {
      R.punto(s + 0.05, p); R.punto(Math.max(0, s - 0.05), q); const l = Math.hypot(p.x - q.x, p.z - q.z) || 1, nX = (p.z - q.z) / l, nZ = -(p.x - q.x) / l, X = (p.x + q.x) / 2, Z = (p.z + q.z) / 2, k = 0.36 + 0.54 * lim((fin - s) / 0.3, 0, 1);
      const v = [-0.3, -0.19, 0, 0.19, 0.3].map((o, i) => { const b = o + (hash2(Math.round(s * 9), i, 3) - 0.5) * 0.04; return pon(X + nX * b, Z + nZ * b, i % 4 ? k : 0); }); if (antes >= 0) for (let i = 0; i < 4; i++) I.push(antes + i, v[i], antes + i + 1, antes + i + 1, v[i], v[i + 1]); antes = v[0];
    }
    const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute(G, 3)); m.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); m.setIndex(I); m.computeVertexNormals(); const n = m.attributes.normal; for (let i = 0; i < n.count; i++) if (n.getY(i) < 0) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
    tierra = quita(tierra); tierra = new THREE.Mesh(m, tierraM); tierra.receiveShadow = true; g.add(tierra);
  }
  // La ficha para poder entrar (js/visitas): la misma que tienen los edificios del pueblo. Con hide, su dibujo de siempre se quita, porque está el que se ve por dentro
  let rec = null, oculta = false;
  function apunta() {
    if (!rec) rec = { k: K_ERMITA, key: 'guaditoca', fuera: 1, m: new THREE.Matrix4(), w: 2.9, d: 4, ld: 3, h: 1.6, rad: 2.1, get hide() { return oculta; }, set hide(v) { oculta = !!v; if (casa) casa.visible = !oculta; } };
    Object.assign(rec, { o: { b: ERMITA, n: W.t.ermita.n, v: 0 }, x: sitio.x, y: sitio.y, z: sitio.z, a: sitio.a, w: sitio.k % 2 ? 4 : 2.9, d: sitio.k % 2 ? 2.9 : 4, frente: alli(0, 1.06), lo: { geo: casa.geometry } }); casa.visible = !oculta;
  }
  function levanta() {
    casa = quita(casa); plaza = quita(plaza); let y = -1e9; for (const [x, z] of [[0, 0], [-0.55, 0.75], [0.5, 0.75], [-1.05, -0.65], [0.5, -1.7], [-0.5, -1.7]]) y = Math.max(y, W.suelo(...alli(x, z))); sitio.y = y + 0.02;
    const b = new Builder(190, nivel < 2 ? 1 : 0); b.liso = true; b.push(sitio.x, sitio.y, sitio.z, sitio.a); conZocalo(b); b.pop();
    const m = b.build(); humo = m.props.filter((o) => o.t === 'smoke').map((o) => ({ p: new THREE.Vector3(...o.p), ph: 4 })); casa = new THREE.Mesh(m.geo, mat);
    // Lo de la plazuela, cada cosa a la altura del suelo que pisa
    const p = new Builder(191, nivel < 2 ? 1 : nivel > 4 ? -1 : 0); p.liso = true; plazuela(p); const q = p.build().geo, v = q.attributes.position, n = q.attributes.normal, k = Math.cos(sitio.a), s = Math.sin(sitio.a); for (let i = 0; i < v.count; i++) { const [X, Z] = alli(v.getX(i), v.getZ(i)), a = n.getX(i), d = n.getZ(i); v.setXYZ(i, X, v.getY(i) + W.suelo(X, Z), Z); n.setXYZ(i, a * k + d * s, n.getY(i), d * k - a * s); }
    q.computeBoundingSphere(); q.computeBoundingBox(); plaza = new THREE.Mesh(q, mat); if (q.attributes.hoja) plaza.customDepthMaterial = hojas; for (const o of [casa, plaza]) { o.castShadow = o.receiveShadow = true; g.add(o); } apunta();
  }

  return {
    get sitio() { return sitio; }, get rec() { return sitio && rec; }, tiene: (i) => celdas.has(i), pisa: (i) => senda.has(i), alli, get humo() { return humo; },
    get faroles() { return sitio ? [{ p: new THREE.Vector3(sitio.x + Math.sin(sitio.a) * 0.55, sitio.y + 0.27, sitio.z + Math.cos(sitio.a) * 0.55), s: 0.42, ph: 2 }] : []; }, // el del pórtico
    choca: (x, z, r) => bultos.some((q) => { const dx = x - q.x, dz = z - q.z; return Math.abs(dx * q.c - dz * q.n) < q.a + r && Math.abs(dx * q.n + dz * q.c) < q.b + r; }),
    // Por dónde se va de la explanada a la calle más cercana a (x, z): las casillas, en orden
    hasta: (x, z) => sitio && llega(W, T, new Set([...via, ...senda]), puerta(), toCell(x), toCell(z), veta, new Set(sitio.senda)),
    // w: { t, map, suelo } · centro: el del terreno del pueblo · n: calidad de los edificios. Solo rehace lo que cambia; devuelve si ha cambiado algo
    monta(w, centro, n) {
      W = w; const { t, map } = w, campo = [t.land, t.rel, t.agua, t.via, t.campo, t.ermita].map(cuenta).join(); let h = 7, algo = false; for (let i = 0; i < N * N; i++) if (map[i] < 0) h = (Math.imul(h, 31) + i) | 0;
      if (campo !== puesta) { puesta = campo; andada = hecha = ''; algo = true; T = terrain(t); via = new Set(t.via || []); sitio = t.ermita ? puestaEn(t.ermita) : null; bultos = []; if (sitio) for (const [x, z, u, v, solo] of MACIZOS) for (const [a, b, c1, d] of solo ? [-0.44, -0.16, 0.16, 0.44].map((q) => [q, z, 0.033, 0.04]) : [[x, z, u, v]]) { const [X, Z] = alli(a, b); bultos.push({ x: X, z: Z, c: Math.cos(sitio.a), n: Math.sin(sitio.a), a: c1, b: d }); } }
      if (sitio && (andada !== `${h}` || [...senda].some((i) => map[i] > 0))) { // el camino, hasta otro camino o hasta la primera calle
        andada = `${h}`; algo = true; const L = llega(w, T, via, puerta(), toCell(centro[0]), toCell(centro[1]), veta); let k = L.findIndex((i) => map[i] < 0 || via.has(i)); if (k < 0) k = L.length - 1; const C = L.slice(0, Math.max(2, k + 1)); sitio.ruta = traza({ L: C, cerrado: false, en: 0 }, w.suelo, null, w.red.centro); sitio.campo = sitio.ruta.largo; sitio.senda = C;
        celdas = new Set(); senda = new Set(C); for (let y = 0; y < sitio.B; y++) for (let x = 0; x < sitio.A; x++) celdas.add((sitio.Y + y) * N + sitio.X + x); C.forEach((i, j) => { const o = C[j + 1]; if (o != null && i % N !== o % N && ((i / N) | 0) !== ((o / N) | 0)) { senda.add(((i / N) | 0) * N + (o % N)); senda.add(((o / N) | 0) * N + (i % N)); } }); for (const i of senda) { if (map[i]) continue; celdas.add(i); for (const d of [1, -1, N, -N]) if (!map[i + d] && hash2(i, d, 8) > 0.4) celdas.add(i + d); } pisa();
      }
      if (!sitio) { celdas = new Set(); senda = new Set(); casa = quita(casa); plaza = quita(plaza); tierra = quita(tierra); humo = []; rec = null; oculta = false; return algo; }
      const q = n < 2 ? 0 : n > 4 ? 2 : 1; if (hecha !== `${q}`) { hecha = `${q}`; nivel = n; algo = true; levanta(); } return algo;
    },
    // Para saber si se ha tocado: la caja de la nave y su capilla
    get caja() { if (!sitio) return null; const [x, z] = alli(-0.15, -0.7), l = sitio.k % 2; return { k: K_ERMITA, x, z, w: l ? 2.7 : 1.4, d: l ? 1.4 : 2.7, y: sitio.y, h: 1.15 }; },
    esconde(si) { g.visible = !si; }, // mientras se cambia de sitio
    suelta() { for (const m of [casa, plaza, tierra]) quita(m); raiz.remove(g); tierraM.dispose(); },
  };
}
