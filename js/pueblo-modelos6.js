// Sexta tanda de modelos: el piano bar, con un teclado por marquesina.
// Las medidas son las de pueblo-modelos2.js: una casilla mide 0,5, el edificio va centrado en el origen y la fachada mira a +Z.
// Las puertas y las ventanas van con door() y win(), que es de donde las toma quien hace los interiores.
import { MODELS, PAL, bush } from './pueblo-modelos.js';
import { sides, person } from './pueblo-modelos2.js';

const PI = Math.PI, NO = { noao: true }, SE = { noao: true, keep: true }, LUZ = { glow: true, keep: true };
const LACA = 0x232A33, LACA2 = 0x2F3843, NEGRO = 0x17191C, ORO = PAL.oro, MARFIL = 0xF6F3EC, GRANA = 0x7A2B33, CLARO = 0xF2EADA;

// El teclado de la marquesina: octavas enteras, de z0 (pegado a la pared, a la altura y0) a z1 (el vuelo, a y1)
const NEGRAS = [0, 1, 3, 4, 5]; // detrás de qué blancas hay una negra: do, re, fa, sol y la
function teclado(b, W, octavas, y0, z0, y1, z1) {
  const n = octavas * 7, a = W / n, m = 0.045, y = (t) => y0 + (y1 - y0) * t, z = (t) => z0 + (z1 - z0) * t;
  b.slab([[-W / 2 - m, y0, z0], [W / 2 + m, y0, z0], [W / 2 + m, y1, z1], [-W / 2 - m, y1, z1]], 0.022, LACA, SE);
  const tapa = (x0, x1, t0, t1, alto, col, o) => b.quad([x0, y(t0) + alto, z(t0)], [x1, y(t0) + alto, z(t0)], [x1, y(t1) + alto, z(t1)], [x0, y(t1) + alto, z(t1)], col, [(x0 + x1) / 2, -1, z(0.5)], o);
  tapa(-W / 2, W / 2, 0.12, 0.97, 0.004, MARFIL, SE); if (b.lite > 1) return;
  if (!b.lite) for (let i = 1; i < n; i++) tapa(-W / 2 + i * a - 0.0012, -W / 2 + i * a + 0.0012, 0.12, 0.97, 0.0052, 0xB9B4A8, NO);
  for (let o = 0; o < octavas; o++) for (const k of NEGRAS) {
    const x = -W / 2 + (o * 7 + k + 1) * a, h = a * 0.29; if (b.lite) { tapa(x - h, x + h, 0.12, 0.64, 0.012, NEGRO, SE); continue; }
    b.slab([[x - h, y(0.12) + 0.014, z(0.12)], [x + h, y(0.12) + 0.014, z(0.12)], [x + h, y(0.64) + 0.014, z(0.64)], [x - h, y(0.64) + 0.014, z(0.64)]], 0.012, NEGRO, SE);
  }
  tapa(-W / 2 - m, W / 2 + m, 0, 0.1, 0.006, LACA, NO); tapa(-W / 2, W / 2, 0.1, 0.13, 0.007, GRANA, NO); // la tira de fieltro
  b.cbox(W + 2 * m, 0.03, 0.012, 0, y1 - 0.004, z1 + 0.004, LACA, SE); b.cbox(W + 2 * m, 0.005, 0.014, 0, y1 + 0.012, z1 + 0.004, ORO, SE);
  for (const s of [-1, 1]) { b.slab([[s * (W / 2 + m * 0.5) - m * 0.5, y0 + 0.016, z0], [s * (W / 2 + m * 0.5) + m * 0.5, y0 + 0.016, z0], [s * (W / 2 + m * 0.5) + m * 0.5, y1 + 0.016, z1], [s * (W / 2 + m * 0.5) - m * 0.5, y1 + 0.016, z1]], 0.016, LACA, SE); }
}
// La tapa de un piano de cola, de canto: x de 0 a 1, de la parte de los graves a la de los agudos
const COLA = [[0, 0], [1, 0], [1, 0.36], [0.93, 0.46], [0.82, 0.5], [0.72, 0.55], [0.62, 0.68], [0.5, 0.86], [0.36, 0.97], [0.2, 1], [0.07, 0.95], [0, 0.82]];
function tapaCola(b, x, y, z, w, h, g, col, o = SE) {
  const P = COLA.map(([a, c]) => [x + (a - 0.5) * w, y + c * h]), C = [x - w * 0.12, y + h * 0.36], n = P.length;
  for (let i = 0; i < n; i++) { const p = P[i], q = P[(i + 1) % n]; b.tri([C[0], C[1], z + g], [p[0], p[1], z + g], [q[0], q[1], z + g], col, [C[0], C[1], z - 1], o); if (b.lite || !g) continue; b.quad([p[0], p[1], z], [q[0], q[1], z], [q[0], q[1], z + g], [p[0], p[1], z + g], col, [C[0], C[1], z + g / 2], o); b.tri([C[0], C[1], z], [p[0], p[1], z], [q[0], q[1], z], col, [C[0], C[1], z + 1], o); }
}
// El mismo piano, tumbado y visto desde arriba: una claraboya en la azotea, con su teclado a la izquierda. l: del teclado a la cola · w: de graves a agudos
function claraboya(b, x, y, z, l, w) {
  const P = COLA.map(([a, c]) => [x - l / 2 + c * l, z + (a - 0.5) * w]), C = [x - l * 0.14, z - w * 0.12], n = P.length, cara = (e, alto, col, o) => { for (let i = 0; i < n; i++) { const p = P[i], q = P[(i + 1) % n], m = (v) => [C[0] + (v[0] - C[0]) * e, y + alto, C[1] + (v[1] - C[1]) * e]; b.tri([C[0], y + alto, C[1]], m(p), m(q), col, [C[0], y - 1, C[1]], o); } };
  for (let i = 0; i < n; i++) { const p = P[i], q = P[(i + 1) % n]; b.quad([p[0], y, p[1]], [q[0], y, q[1]], [q[0], y + 0.045, q[1]], [p[0], y + 0.045, p[1]], NEGRO, [C[0], y, C[1]], SE); }
  cara(1, 0.045, NEGRO, SE); if (b.lite > 1) return; cara(0.93, 0.0465, ORO, NO); cara(0.905, 0.048, 0, LUZ);
  for (const k of [-0.24, 0.02, 0.28]) b.cbox(0.007, 0.006, w * (k > 0.2 ? 0.42 : k > 0 ? 0.68 : 0.86), x + k * l, y + 0.05, z - w * (k > 0.2 ? 0.22 : k > 0 ? 0.13 : 0.04), NEGRO, NO); b.cbox(l * 0.9, 0.006, 0.007, x - l * 0.03, y + 0.05, z - w * 0.18, NEGRO, NO);
  b.box(0.05, 0.03, w * 0.96, x - l / 2 - 0.024, y, z, NEGRO, SE); b.box(0.042, 0.004, w * 0.88, x - l / 2 - 0.026, y + 0.03, z, MARFIL, SE); if (b.lite) return; const N = 14, a = (w * 0.88) / N;
  for (let i = 1; i < N; i++) { b.box(0.042, 0.0008, 0.0015, x - l / 2 - 0.026, y + 0.034, z - w * 0.44 + i * a, 0xB9B4A8, NO); if (NEGRAS.includes((i - 1) % 7)) b.box(0.025, 0.005, a * 0.55, x - l / 2 - 0.017, y + 0.034, z - w * 0.44 + i * a, NEGRO, NO); }
}
// Una corchea doble de forja, encendida por dentro
function corcheas(b, x, y, z, s) {
  const c = b.lite ? 6 : 12; if (!b.lite) { for (const k of [-1, 1]) { b.cyl(0.0232 * s, 0.0232 * s, 0.008, c, x + k * 0.03 * s, y + (k > 0 ? 0.006 : 0) * s, z - 0.0005, ORO, { rx: PI / 2, center: true, ...NO }); b.cbox(0.0135 * s, 0.094 * s, 0.008, x + k * 0.03 * s + 0.0155 * s, y + (0.045 + (k > 0 ? 0.006 : 0)) * s, z - 0.0005, ORO, NO); } b.cbox(0.0745 * s, 0.026 * s, 0.008, x + 0.0155 * s, y + 0.091 * s, z - 0.0005, ORO, { rz: 0.1, ...NO }); }
  for (const k of [-1, 1]) { b.cyl(0.02 * s, 0.02 * s, 0.01, c, x + k * 0.03 * s, y + (k > 0 ? 0.006 : 0) * s, z, 0, { rx: PI / 2, center: true, ...LUZ }); b.cbox(0.008 * s, 0.09 * s, 0.01, x + k * 0.03 * s + 0.0155 * s, y + (0.045 + (k > 0 ? 0.006 : 0)) * s, z, 0, LUZ); }
  b.cbox(0.068 * s, 0.02 * s, 0.01, x + 0.0155 * s, y + 0.091 * s, z, 0, { rz: 0.1, ...LUZ });
}
// Butaca baja de terciopelo, que mira a +Z
function butaca(b, x, z, ry, col) {
  if (b.lite > 1) return; b.push(x, 0, z, ry); b.box(0.056, 0.026, 0.05, 0, 0.014, 0.002, col, SE); b.box(0.062, 0.062, 0.014, 0, 0.014, -0.026, col, SE); for (const s of [-1, 1]) b.box(0.012, 0.044, 0.05, s * 0.031, 0.014, 0, col, NO);
  if (!b.lite) for (const s of [-1, 1]) for (const k of [-1, 1]) b.box(0.005, 0.014, 0.005, s * 0.028, 0, k * 0.02, ORO, NO); b.pop();
}
// Mesita redonda con su vela
function mesita(b, x, z, copas = 0) {
  b.cyl(0.036, 0.036, 0.006, 14, x, 0.05, z, LACA, SE); b.cyl(0.037, 0.037, 0.0025, 14, x, 0.0485, z, ORO, NO); b.cyl(0.005, 0.005, 0.05, 5, x, 0, z, ORO, NO); b.cyl(0.02, 0.022, 0.005, 10, x, 0, z, ORO, NO);
  if (b.lite) return; b.cyl(0.006, 0.005, 0.012, 7, x, 0.056, z, 0, LUZ); b.cyl(0.007, 0.007, 0.002, 7, x, 0.056, z, ORO, NO);
  for (let i = 0; i < copas; i++) { const a = 0.6 + i * PI, X = x + Math.cos(a) * 0.022, Z = z + Math.sin(a) * 0.022; b.cyl(0.0008, 0.0008, 0.008, 4, X, 0.056, Z, 0xDCE6E6, NO); b.cyl(0.0045, 0.0015, 0.006, 6, X, 0.064, Z, i % 2 ? 0xE9C46A : 0x8E2F3A, NO); }
}
// Jardinera lacada con su seto y un ciprés pequeño
function jardinera(b, x, z, w, pie = false) {
  b.box(w, 0.05, 0.06, x, 0.01, z, LACA2, SE); b.box(w + 0.006, 0.006, 0.066, x, 0.054, z, ORO, NO); if (pie) { b.cyl(0.006, 0.006, 0.05, 5, x, 0.06, z, PAL.tronco, NO); b.ico(0.036, x, 0.13, z, PAL.hoja2, SE); return; }
  const n = Math.max(2, Math.round(w / 0.055)); for (let i = 0; i < n; i++) b.ico(0.032, x - w / 2 + ((i + 0.5) * w) / n, 0.074, z, i % 2 ? PAL.hoja : PAL.hoja2, NO);
}

// ---------- Piano bar (3 × 3): bajo lacado con ventanales, un teclado por marquesina y azotea con farolillos ----------
MODELS.pianobar = (b) => {
  const w = 1.24, d = 0.92, h1 = 0.44, h = 0.8, z = -0.25, fz = z + d / 2;
  b.plate(1.46, 1.46, PAL.piedra, { y: 0.01, n: 7, jit: 0.05 }); b.box(w, h, d, 0, 0, z, PAL.cal); b.box(w + 0.014, 0.07, d + 0.014, 0, 0, z, LACA2, NO); b.box(w + 0.02, 0.022, d + 0.02, 0, h1 - 0.011, z, CLARO, SE);
  // la azotea: pretil, solería y una pérgola con farolillos
  b.box(w + 0.05, 0.03, d + 0.05, 0, h, z, CLARO, SE); b.box(w - 0.05, 0.004, d - 0.05, 0, h + 0.03, z, 0xB9714F, SE);
  for (const s of [-1, 1]) { b.box(0.04, 0.07, d + 0.02, s * (w / 2 - 0.01), h + 0.03, z, PAL.cal, NO); b.box(w + 0.02, 0.07, 0.04, 0, h + 0.03, z + s * (d / 2 - 0.01), PAL.cal, NO); b.box(0.052, 0.01, d + 0.032, s * (w / 2 - 0.01), h + 0.1, z, CLARO, NO); b.box(w + 0.032, 0.01, 0.052, 0, h + 0.1, z + s * (d / 2 - 0.01), CLARO, NO); }
  b.push(0, h + 0.034, z - 0.16); for (const x of [-0.42, 0, 0.42]) for (const k of [-0.17, 0.17]) b.box(0.016, 0.22, 0.016, x, 0, k, PAL.madera2, NO); for (const k of [-0.17, 0.17]) b.box(0.94, 0.016, 0.016, 0, 0.22, k, PAL.madera2, SE); const V = b.lite ? 5 : 11; for (let i = 0; i < V; i++) b.box(0.012, 0.012, 0.42, -0.42 + (i * 0.84) / (V - 1), 0.236, 0, PAL.madera2, NO);
  if (!b.lite) { for (let i = 0; i < 9; i++) for (const k of [-0.17, 0.17]) b.ico(0.0085, -0.38 + i * 0.095, 0.196 - (i % 3 === 1 ? 0.012 : 0), k, 0, LUZ); for (const x of [-0.24, 0.2]) { mesita(b, x, 0, 0); butaca(b, x - 0.07, 0, PI / 2, GRANA); butaca(b, x + 0.07, 0, -PI / 2, GRANA); } for (const s of [-1, 1]) for (const k of [-0.17, 0.17]) { b.cyl(0.026, 0.02, 0.04, 8, s * 0.42, 0, k, PAL.ladrillo, NO); for (let i = 0; i < 4; i++) b.ico(0.024, s * (0.42 - (i % 2) * 0.012), 0.05 + i * 0.055, k, i % 2 ? PAL.hoja : PAL.hoja2, NO); b.ico(0.016, s * 0.41, 0.2, k, PAL.rosa, NO); } } b.pop();
  claraboya(b, 0.03, h + 0.034, z + 0.215, 0.62, 0.32);
  // costados y trasera
  sides(b, 0, z, w, d, (Q, i) => {
    const X = i === 2 ? [-0.42, -0.14, 0.14, 0.42] : [-0.27, 0, 0.27]; for (const x of X) { if (i === 2 && x === 0.14) b.door(x, 0, 0.12, 0.25, LACA, { frame: CLARO }); else b.win(x, 0.23, 0, 0.12, 0.18, { frame: CLARO }); b.win(x, 0.62, 0, 0.1, 0.17, { reja: false, frame: CLARO, shut: LACA2 }); }
    for (const s of [-1, 1]) b.box(0.04, h - 0.07, 0.016, s * (Q / 2 - 0.02), 0, 0, CLARO, NO);
  }, [1, 2, 3]);
  // el bajo, forrado de madera lacada con filetes dorados
  b.push(0, 0, fz); b.box(w + 0.016, h1 - 0.02, 0.014, 0, 0, 0.004, LACA, SE); b.box(w + 0.022, 0.07, 0.018, 0, 0, 0.006, NEGRO, NO); b.box(w + 0.022, 0.005, 0.02, 0, 0.07, 0.006, ORO, NO);
  if (!b.lite) for (const x of [-0.6, -0.145, 0.145, 0.6]) { b.box(0.034, 0.33, 0.012, x, 0.075, 0.014, LACA2, NO); for (const s of [-1, 1]) b.box(0.0028, 0.29, 0.003, x + s * 0.011, 0.095, 0.0205, ORO, NO); }
  for (const x of [-0.37, 0.37]) { b.win(x, 0.225, 0.011, 0.36, 0.25, { reja: false, frame: ORO, sill: LACA2, shut: 0 }); if (b.lite) continue; for (const k of [-0.06, 0.06]) b.cbox(0.006, 0.25, 0.006, x + k, 0.225, 0.027, NEGRO, NO); b.cbox(0.36, 0.006, 0.006, x, 0.3, 0.027, NEGRO, NO); for (const s of [-1, 1]) b.cbox(0.05, 0.25, 0.003, x + s * 0.153, 0.225, 0.0262, GRANA, NO); b.cbox(0.36, 0.028, 0.004, x, 0.336, 0.0268, GRANA, NO); b.cbox(0.36, 0.004, 0.005, x, 0.321, 0.0272, ORO, NO); }
  b.push(0, 0, 0.011); b.door(0, 0, 0.19, 0.27, GRANA, { frame: ORO }); b.cbox(0.005, 0.26, 0.006, 0, 0.14, 0.0175, 0x4A1A20, NO); for (const s of [-1, 1]) { b.cbox(0.056, 0.15, 0.005, s * 0.046, 0.175, 0.0185, 0, { glow: true }); if (!b.lite) { b.cbox(0.004, 0.08, 0.008, s * 0.011, 0.14, 0.0215, ORO, NO); b.cbox(0.06, 0.05, 0.003, s * 0.046, 0.055, 0.0175, 0x642229, NO); } } b.win(0, 0.335, 0, 0.19, 0.055, { reja: false, frame: ORO, sill: ORO, shut: 0 }); b.pop();
  // la marquesina
  teclado(b, w - 0.09, b.lite ? 3 : 4, 0.47, 0.004, 0.415, 0.17); if (!b.lite) for (let i = 0; i < 7; i++) b.cyl(0.011, 0.011, 0.005, 8, -0.51 + i * 0.17, 0.4, 0.13, 0, LUZ);
  // la planta alta: dos balcones y, en medio, la tapa de un piano de cola con el nombre
  for (const s of [-1, 1]) { b.win(s * 0.485, 0.61, 0, 0.11, 0.2, { reja: false, frame: CLARO, shut: LACA2 }); b.balcony(s * 0.485, 0.488, 0, 0.23); b.pots(s * 0.485, 0.508, 0.05, 0.13); }
  b.box(0.036, h - h1, 0.016, 0.6, h1, 0, CLARO, NO); b.box(0.036, h - h1, 0.016, -0.6, h1, 0, CLARO, NO);
  tapaCola(b, 0, 0.485, 0.004, 0.68, 0.46, 0.022, ORO); tapaCola(b, 0, 0.495, 0.008, 0.656, 0.438, 0.024, NEGRO); b.text('PIANO', -0.055, 0.67, 0.0335, 0.098, ORO); b.text('BAR', 0, 0.556, 0.0335, 0.086, ORO); corcheas(b, -0.2, 0.775, 0.036, 0.9); b.cbox(0.56, 0.007, 0.006, 0, 0.504, 0.035, 0, LUZ);
  // el banderín de la esquina, para verlo desde la calle
  b.push(0.632, 0.7, 0.05); b.cbox(0.006, 0.006, 0.13, 0, 0.075, 0, PAL.forja, NO); if (!b.lite) for (const k of [-0.03, 0.03]) b.cbox(0.003, 0.02, 0.003, 0, 0.062, k + 0.012, PAL.forja, NO); b.push(0, 0, 0.012, PI / 2); b.cyl(0.056, 0.056, 0.014, 18, 0, 0, 0, NEGRO, { rx: PI / 2, center: true, ...SE }); b.cyl(0.0585, 0.0585, 0.008, 18, 0, 0, 0, ORO, { rx: PI / 2, center: true, ...NO }); for (const s of [0, 1]) { b.push(0, 0, 0, s * PI); corcheas(b, -0.008, -0.034, 0.007, 0.72); b.pop(); } b.pop(); b.pop(); b.pop();
  // la terraza: mesas bajas con su vela, butacas de terciopelo y jardineras
  b.box(1.28, 0.008, 0.4, 0, 0.01, 0.46, 0x8C6642, NO); if (!b.lite) for (let i = 0; i < 9; i++) b.box(1.28, 0.0015, 0.003, 0, 0.018, 0.285 + i * 0.044, 0x5F4128, NO); b.box(0.24, 0.0025, 0.42, 0, 0.0182, 0.46, 0x7A2450, SE); for (const s of [-1, 1]) b.box(0.006, 0.003, 0.42, s * 0.11, 0.0184, 0.46, ORO, NO);
  b.push(0, 0.018, 0); [[-0.44, 0.4, 0.5, 2], [-0.27, 0.57, 2.1, 1], [0.3, 0.4, -0.4, 2], [0.47, 0.56, 1.2, 2]].forEach(([x, zz, r, n], i) => { mesita(b, x, zz, n); for (let j = 0; j < 2; j++) { const a = r + j * 2.6; butaca(b, x + Math.sin(a) * 0.082, zz + Math.cos(a) * 0.082, a + PI, i % 2 ? 0x2F5E57 : GRANA); } }); b.pop();
  person(b, -0.13, 0.33, 0x24292D, 0.4); person(b, 0.17, 0.62, 0x8A3B3B, -2.4); person(b, 0.24, 0.69, 0x3A4454, 2.6);
  for (const s of [-1, 1]) { jardinera(b, s * 0.38, 0.68, 0.4); jardinera(b, s * 0.155, 0.27, 0.06, true); b.lamp(s * 0.64, 0.7, 0.36); }
};
