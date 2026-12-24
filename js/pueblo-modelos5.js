// Quinta tanda de modelos (v7.2): confitería, estanco, mercería, taller de azulejos, peña bética, casa de la música y casino.
// Las medidas son las de pueblo-modelos2.js: una casilla mide 0,5, el edificio va centrado en el origen y la fachada mira a +Z.
// Las puertas y las ventanas van con door() y win(), que es de donde las toma quien hace los interiores.
import { MODELS, PAL, orange, bush } from './pueblo-modelos.js';
import { awning, sign, person, row, sides, flag } from './pueblo-modelos2.js';
import { epoca, DULCES } from './dulces.js';

const PI = Math.PI, NO = { noao: true }, SE = { noao: true, keep: true };
const CREMA = 0xF7EFD8, CLARO = 0xF2EADA, MIMBRE = 0xC9A06A, MARMOL = 0xE9E6DE, AZUL = 0x2C5B8A, VERDE = PAL.toldoV;

// ---------- Piezas ----------
// Una silla que mira a +Z, con el asiento a 45 cm
function silla(b, x, z, ry, col, mimbre = false) {
  if (b.lite > 1) return; b.push(x, 0, z, ry); b.box(0.042, 0.007, 0.04, 0, 0.04, 0, col, SE);
  if (mimbre) { b.box(0.044, 0.045, 0.007, 0, 0.047, -0.018, col, NO); for (const s of [-1, 1]) { b.box(0.006, 0.026, 0.036, s * 0.022, 0.047, -0.001, col, NO); b.box(0.007, 0.04, 0.034, s * 0.017, 0, 0, col, NO); } }
  else { b.box(0.042, 0.018, 0.005, 0, 0.074, -0.018, col, NO); for (const s of [-1, 1]) { b.box(0.005, 0.092, 0.005, s * 0.019, 0, -0.018, col, NO); b.box(0.005, 0.04, 0.005, s * 0.019, 0, 0.017, col, NO); } }
  b.pop();
}
// Velador de mármol con pie de hierro
function velador(b, x, z, r = 0.042, col = MARMOL) { b.cyl(r, r, 0.008, 12, x, 0.07, z, col, SE); b.cyl(0.006, 0.006, 0.07, 5, x, 0, z, PAL.forja, NO); b.cyl(0.012, 0.022, 0.008, 8, x, 0, z, PAL.forja, NO); }
// Pizarra de caballete con dos líneas
function pizarra(b, x, z, ry, [t1, t2]) {
  b.push(x, 0, z, ry); for (const s of [1, -1]) { b.push(0, 0, 0, s < 0 ? PI : 0); b.cbox(0.1, 0.12, 0.006, 0, 0.066, 0.02, PAL.madera2, { rx: -0.2, noao: true, keep: true }); b.cbox(0.084, 0.1, 0.006, 0, 0.068, 0.0225, 0x26302B, { rx: -0.2, noao: true }); b.pop(); }
  if (!b.lite) { b.push(0, 0.068, 0.0262); b.m.multiply(b._tr(0, 0, 0, { rx: -0.2 }).clone()); b.text(t1, 0, 0.02, 0.0004, 0.016, CREMA); b.text(t2, 0, -0.012, 0.0004, Math.min(0.018, 0.375 / (t2.length * 4 - 1)), 0xF7F3EA); b.pop(); } b.pop();
}
// Escaparate: un hueco grande con marco de madera, sin reja
const escaparate = (b, x, y, w, h, col) => b.win(x, y, 0, w, h, { reja: false, frame: col, sill: col });
// Los cristales de una puerta, dos paños estrechos pegados a la hoja (z: el plano en el que está puesta)
const cristales = (b, x, z, w, y0, y1) => { if (b.lite) b.cbox(w * 0.72, y1 - y0, 0.004, x, (y0 + y1) / 2, z + 0.018, 0, { glow: true }); else for (const s of [-1, 1]) b.cbox(w * 0.33, y1 - y0, 0.005, x + s * w * 0.2, (y0 + y1) / 2, z + 0.0185, 0, { glow: true }); };
// Un disco que mira a +Z
const disco = (b, r, x, y, z, g, col, n = 14, o = NO) => b.cyl(r, r, g, n, x, y, z, col, { rx: PI / 2, center: true, ...o });

// ---------- Confitería (2 × 2): los dulces de la puerta cambian con la época ----------
// Una bandeja con su dulce; k: cuál de los tres de cada época
function bandeja(b, x, y, z, e, k) {
  b.cyl(0.03, 0.03, 0.003, 12, x, y + 0.012, z, MARMOL, SE); b.cyl(0.005, 0.012, 0.012, 6, x, y, z, MARMOL, NO); const Y = y + 0.015; if (b.lite) { b.cyl(0.024, 0.026, 0.014, 6, x, Y, z, [0xF7E3DA, 0xC98A45, 0xD9A05A][k], SE); return; }
  const pila = (n, f) => { for (let i = 0; i < n; i++) { const a = i * 2.4, r = i ? 0.0105 + (i % 3) * 0.0035 : 0; f(x + Math.cos(a) * r, Y + (i > n - 3 ? 0.009 : 0), z + Math.sin(a) * r, i); } };
  if (e === 'semana') {
    if (k === 0) for (let i = 0; i < 6; i++) { b.push(x, Y, z, 0.35); b.cbox(0.017, 0.008, 0.03, ((i % 3) - 1) * 0.0175, 0.004 + (i > 2 ? 0.008 : 0), i > 2 ? 0.003 : 0, i % 2 ? 0xC07A32 : 0xD08C3E, NO); b.cbox(0.012, 0.001, 0.024, ((i % 3) - 1) * 0.0175, 0.0086 + (i > 2 ? 0.008 : 0), i > 2 ? 0.003 : 0, 0x8E5423, NO); b.pop(); } // torrijas
    if (k === 1) pila(9, (X, V, Z, i) => b.cyl(0.003, 0.003, 0.02, 5, X, V + 0.004, Z, i % 2 ? 0xC98A2E : 0xDDA544, { rz: PI / 2, ry: i * 1.1, center: true, noao: true })); // pestiños
    if (k === 2) pila(8, (X, V, Z, i) => b.cbox(0.013, 0.008, 0.013, X, V + 0.004, Z, i % 2 ? 0xEBCB8C : 0xE2B96E, { ry: i, noao: true })); // leche frita
  } else if (e === 'santos') {
    if (k === 0) pila(11, (X, V, Z, i) => b.ico(0.0075, X, V + 0.007, Z, i % 2 ? 0xD79A4C : 0xE3B26A, NO)); // buñuelos
    if (k === 1) pila(9, (X, V, Z, i) => { b.cyl(0.0042, 0.0042, 0.018, 6, X, V + 0.005, Z, 0xF6EEDC, { rz: PI / 2, ry: i * 0.9, center: true, noao: true }); b.cyl(0.0024, 0.0024, 0.0186, 5, X, V + 0.005, Z, 0xE0A93A, { rz: PI / 2, ry: i * 0.9, center: true, noao: true }); }); // huesos de santo
    if (k === 2) for (let i = 0; i < 5; i++) b.ico(0.011, x + Math.cos(i * 1.26) * 0.015, Y + 0.007, z + Math.sin(i * 1.26) * 0.015, i % 2 ? 0x9A4A33 : 0xB4583A, { sz: 1.5, sy: 0.7, ry: i, noao: true }); // batatas
  } else if (e === 'navidad') {
    if (k === 0) { for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI; b.ico(0.0098, x + Math.cos(a) * 0.0195, Y + 0.007, z + Math.sin(a) * 0.0195, i % 2 ? 0xC98440 : 0xD6954E, { sy: 0.85, noao: true }); b.cbox(0.006, 0.003, 0.006, x + Math.cos(a + 0.25) * 0.0195, Y + 0.0155, z + Math.sin(a + 0.25) * 0.0195, [0xC2283A, 0xF4F0E7, 0x3E8F5F, 0xE8902E][i % 4], { ry: a, noao: true }); } } // roscón
    if (k === 1) pila(9, (X, V, Z, i) => { b.cyl(0.0068, 0.0068, 0.007, 8, X, V, Z, [0xF6F1E4, 0xE9C9CF, 0xCFE0D2][i % 3], NO); for (const s of [-1, 1]) b.cbox(0.007, 0.002, 0.005, X + s * 0.0085, V + 0.0045, Z, [0xF6F1E4, 0xE9C9CF, 0xCFE0D2][i % 3], { rz: s * 0.5, noao: true }); }); // polvorones, en su papel
    if (k === 2) pila(10, (X, V, Z, i) => b.cyl(0.0085, 0.0075, 0.006, 8, X, V, Z, i % 2 ? 0xD9B27A : 0xC99E63, NO)); // mantecados
  } else {
    if (k === 0) pila(8, (X, V, Z, i) => b.cone(0.009, 0.018, 8, X, V, Z, i % 3 ? 0xFBF6EC : 0xF3D6D6, NO)); // merengues
    if (k === 1) for (let i = 0; i < 5; i++) { const a = i * 1.26; for (const s of [-1, 1]) disco(b, 0.0085, x + Math.cos(a) * 0.014 + s * 0.006, Y + 0.012, z + Math.sin(a) * 0.012 - 0.002 * i, 0.005, i % 2 ? 0xC48A45 : 0xD79F57, 8); } // palmeras
    if (k === 2) { b.cyl(0.024, 0.024, 0.016, 14, x, Y, z, 0xF7E9D2, NO); b.cyl(0.0245, 0.0245, 0.004, 14, x, Y + 0.006, z, 0xC2465A, NO); for (let i = 0; i < 7; i++) b.ico(0.0052, x + Math.cos(i * 0.9) * 0.0165, Y + 0.019, z + Math.sin(i * 0.9) * 0.0165, 0xC9333C, NO); } // tarta de fresas
  }
}
MODELS.confiteria = (b) => {
  const w = 0.8, d = 0.7, h = 0.73, z = -0.12, M = 0x7DBFB0, M2 = 0x2B655C, O = PAL.oro, e = epoca();
  b.plate(0.98, 0.98, PAL.piedra, { y: 0.01, n: 5, jit: 0.05 }); b.box(w, h, d, 0, 0, z, PAL.cal); b.box(w + 0.03, 0.026, d + 0.03, 0, h - 0.078, z, M, NO); b.hip(w, d, 0.17, 0, h, z);
  sides(b, 0, z, w, d, (W, i) => { b.box(W + 0.006, 0.07, 0.01, 0, 0, 0, M, NO); row(b, W, 2, 0.56, 0.08, 0.12, { frame: M }); if (i === 2) { b.win(0.16, 0.2, 0, 0.1, 0.11, { frame: M }); b.door(-0.18, 0, 0.12, 0.24, M2, { frame: M }); } }, [1, 2, 3]);
  // el frente de madera pintada, con la puerta en medio y un escaparate a cada lado
  b.push(0, 0, z + d / 2); b.box(w - 0.01, 0.4, 0.016, 0, 0, 0, M, SE); b.box(w, 0.05, 0.026, 0, 0, 0, M2, NO); for (const x of [-0.385, -0.095, 0.095, 0.385]) { b.box(0.026, 0.36, 0.03, x, 0, 0, M2, NO); b.box(0.034, 0.014, 0.036, x, 0.33, 0, O, NO); }
  b.push(0, 0, 0.008); b.door(0, 0, 0.13, 0.25, M2, { frame: CLARO }); cristales(b, 0, 0, 0.13, 0.085, 0.225); for (const s of [-1, 1]) { escaparate(b, s * 0.24, 0.185, 0.225, 0.19, CLARO); b.box(0.21, 0.022, 0.006, s * 0.24, 0.056, 0.004, CLARO, NO); }
  awning(b, 0, 0.352, 0.004, 0.8, M, 0xFBF6EA, 0.145, 0.066); sign(b, 'CONFITERÍA', 0, 0.395, 0.002, 0.7, 0.07, M2, CREMA); b.pop();
  for (const x of [-0.26, 0, 0.26]) b.win(x, x ? 0.565 : 0.555, 0, 0.09, x ? 0.13 : 0.15, { reja: false, frame: M, shut: M }); b.balcony(0, 0.462, 0, 0.24); b.pots(0, 0.482, 0.05, 0.18); b.pop();
  // la tarta de la esquina
  b.box(0.012, 0.012, 0.13, 0.41, 0.5, 0.255, PAL.forja, NO); b.push(0.41, 0.385, 0.32);
  b.cyl(0.066, 0.05, 0.008, 14, 0, 0, 0, 0xE9E6DE, SE); for (const [r, y, a, c, c2] of [[0.054, 0.008, 0.036, 0xFBF3E4, 0xE59CA9], [0.038, 0.044, 0.03, 0xF6D4D6, 0xFBF6EC], [0.022, 0.074, 0.024, 0xFBF3E4, 0xE59CA9]]) { b.cyl(r, r, a, 14, 0, y, 0, c, SE); b.cyl(r + 0.002, r + 0.002, a * 0.28, 14, 0, y + a * 0.74, 0, c2, NO); if (!b.lite) for (let i = 0; i < 9; i++) b.ico(r * 0.13, Math.cos(i * 0.698) * r, y + a * 0.72, Math.sin(i * 0.698) * r, c2, NO); } b.ico(0.0095, 0, 0.106, 0, 0xC2283A, SE); b.pop();
  // la mesa de los dulces de la época, con su mantel
  b.push(-0.3, 0.01, 0.37); b.box(0.25, 0.072, 0.085, 0, 0, 0, 0xFBF8F0, SE); b.box(0.26, 0.018, 0.095, 0, 0.056, 0, 0xFBF8F0, NO); if (!b.lite) { for (const [W, x0, zz, ry] of [[0.26, 0, 0.0478, 0], [0.095, 0.1303, 0, PI / 2], [0.095, -0.1303, 0, -PI / 2]]) { b.push(x0, 0.05, zz, ry); const n = Math.round(W / 0.0215); for (let i = 0; i < n; i++) disco(b, 0.0105, -W / 2 + ((i + 0.5) * W) / n, 0.0065, -0.001, 0.0022, 0xF0C9CF, 8); b.pop(); } }
  for (const k of [0, 1, 2]) bandeja(b, (k - 1) * 0.08, 0.074, k % 2 ? -0.008 : 0.008, e, k); b.pop(); person(b, -0.3, 0.285, PAL.blanco); person(b, -0.14, 0.44, 0x8A3B3B, -2.2);
  velador(b, 0.29, 0.4); silla(b, 0.36, 0.4, -PI / 2, M2); silla(b, 0.22, 0.4, PI / 2, M2); pizarra(b, 0.13, 0.45, 0.25, DULCES[e].pizarra); b.pots(0.44, 0.01, 0.29, 0.05);
};

// ---------- Estanco y mercería (1 × 2): estrechas y entre medianeras, para que se peguen a la casa de al lado ----------
function angosta(b, o) {
  const w = 0.496, d = 0.62, h = o.h ?? 0.7, z = -0.17, C = o.col, D = o.col2;
  b.plate(0.498, 0.36, PAL.piedra, { z: 0.32, y: 0.01, n: 3, m: 2, jit: 0.05 }); b.box(w, h, d, 0, 0, z, PAL.cal); b.gable(w, d, 0.15, 0, h, z, { ovx: 0.002 });
  b.push(0, 0, z - d / 2, PI); b.box(w, 0.07, 0.008, 0, 0, 0, C, NO); b.door(0.12, 0, 0.11, 0.24, D, { frame: PAL.cal2 }); b.win(-0.11, 0.2, 0, 0.1, 0.12); for (const x of [-0.12, 0.12]) b.win(x, h - 0.17, 0, 0.09, 0.13, { reja: false }); b.pop();
  b.push(0, 0, z + d / 2); b.box(w - 0.012, 0.405, 0.016, 0, 0, 0, C, SE); b.box(w - 0.004, 0.05, 0.026, 0, 0, 0, D, NO); for (const x of [-0.228, -0.055, 0.228]) b.box(0.024, 0.325, 0.03, x, 0, 0, D, NO); b.box(w - 0.002, 0.02, 0.05, 0, 0.395, 0.012, D, SE);
  b.push(0, 0, 0.008); b.door(-0.14, 0, 0.115, 0.25, D, { frame: o.marco }); cristales(b, -0.14, 0, 0.115, 0.09, 0.225); escaparate(b, 0.086, 0.19, 0.21, 0.195, o.marco); b.box(0.2, 0.024, 0.006, 0.086, 0.056, 0.004, o.marco, NO); sign(b, o.text, 0, 0.357, 0.006, 0.44, 0.066, o.bg, o.fg); b.pop();
  if (o.balcon) { b.win(0, h - 0.165, 0, 0.11, 0.18, { reja: false, frame: o.marco, shut: o.shut }); b.balcony(0, h - 0.27, 0, 0.27); b.pots(0, h - 0.25, 0.05, 0.2); } else for (const x of [-0.115, 0.115]) b.win(x, h - 0.165, 0, 0.09, 0.14, { reja: false, frame: o.marco, shut: o.shut, pot: 1 });
  b.pop();
}
MODELS.estanco = (b) => {
  const G = PAL.granate; angosta(b, { text: 'ESTANCO', col: G, col2: 0x552620, marco: CLARO, bg: CLARO, fg: G, balcon: true });
  // el sello de la banderola, que se ve por los dos lados
  b.box(0.008, 0.008, 0.13, 0.19, 0.595, 0.2, PAL.forja, NO); b.push(0.19, 0.53, 0.215); b.cbox(0.008, 0.11, 0.09, 0, 0, 0, 0xFBF8F0, SE);
  if (!b.lite) { for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { b.cbox(0.008, 0.0085, 0.006, 0, -0.045 + i * 0.015, s * 0.0465, 0xFBF8F0, NO); if (i < 6) b.cbox(0.008, 0.006, 0.0085, 0, s * 0.0565, -0.0375 + i * 0.015, 0xFBF8F0, NO); }
    for (const s of [-1, 1]) { b.push(s * 0.0045, 0, 0, (s * PI) / 2); const c = [0, 0, -1], q = (x0, x1, y0, y1, k, col) => b.quad([x0, y0, k], [x1, y0, k], [x1, y1, k], [x0, y1, k], col, c, NO); q(-0.034, 0.034, -0.044, 0.044, 0.0006, 0x3F78A8); disco(b, 0.0095, 0.014, 0.022, 0.0009, 0.0006, 0xF0C35A, 12); b.tri([-0.034, -0.02, 0.0014], [0.012, -0.02, 0.0014], [-0.012, 0.016, 0.0014], 0x5C7E9A, c, NO); q(-0.034, 0.034, -0.044, -0.018, 0.0018, 0x7E9A55); q(-0.02, -0.002, -0.026, -0.008, 0.0022, PAL.cal); b.tri([-0.023, -0.008, 0.0024], [0.001, -0.008, 0.0024], [-0.011, 0.001, 0.0024], PAL.teja, c, NO); b.pop(); } } b.pop();
  // postales, periódicos y quien los lee al sol
  b.push(0.16, 0.01, 0.31); b.cyl(0.024, 0.03, 0.006, 10, 0, 0, 0, PAL.forja, NO); b.cyl(0.004, 0.004, 0.16, 5, 0, 0, 0, PAL.forja, NO); const K = [0x3F78A8, 0xE0B24C, 0x9C4A3A, 0x7E9A55, 0xF4F0E7, 0xC97F9A, 0x5B9AA8]; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { b.push(0, 0.034 + j * 0.034, 0, (i * PI) / 2 + 0.4); b.cbox(0.03, 0.022, 0.003, 0, 0, 0.02, 0xFBF8F0, SE); b.cbox(0.026, 0.018, 0.003, 0, 0, 0.0208, K[(i * 3 + j) % 7], NO); b.pop(); } b.pop();
  b.push(0.045, 0.01, 0.17); for (let i = 0; i < 3; i++) { b.cbox(0.1, 0.034, 0.005, 0, 0.022 + i * 0.013, 0.036 - i * 0.012, [0xF1EDE2, 0xE7DDC6, 0xF1EDE2][i], { rx: -0.35, noao: true }); if (!b.lite) { b.cbox(0.034, 0.005, 0.0052, -0.028, 0.034 + i * 0.013, 0.0325 - i * 0.012, 0x3A3A3C, { rx: -0.35, noao: true }); b.cbox(0.034, 0.005, 0.0052, 0.018, 0.034 + i * 0.013, 0.0325 - i * 0.012, 0x7B3A30, { rx: -0.35, noao: true }); } } for (const s of [-1, 1]) b.box(0.006, 0.05, 0.05, s * 0.054, 0, 0.022, PAL.madera2, NO); b.pop();
  silla(b, -0.02, 0.34, 0.2, PAL.madera2); person(b, 0.06, 0.4, 0x5E7A99, 2.6); b.pots(-0.215, 0.01, 0.2, 0.03);
};
MODELS.merceria = (b) => {
  const L = 0xA294C4, D = 0x6B5D92; angosta(b, { text: 'MERCERÍA', col: L, col2: D, marco: CLARO, bg: D, fg: 0xFBF3E0, shut: L, h: 0.66 });
  // el carrete de la banderola, con su aguja enhebrada
  b.box(0.008, 0.008, 0.13, 0.19, 0.575, 0.2, PAL.forja, NO); b.push(0.19, 0.46, 0.225); for (const y of [0, 0.086]) b.cyl(0.04, 0.04, 0.012, 14, 0, y, 0, 0xD9B27A, SE); b.cyl(0.03, 0.03, 0.074, 14, 0, 0.012, 0, 0xC2465A, SE); if (!b.lite) for (let i = 0; i < 6; i++) b.cyl(0.0312, 0.0312, 0.004, 14, 0, 0.017 + i * 0.012, 0, 0xA3354A, NO); b.box(0.004, 0.02, 0.004, 0, 0.098, 0, PAL.forja, NO); b.cyl(0.0028, 0.0008, 0.13, 5, 0.034, -0.03, 0.012, 0xC9CDD2, { rz: -0.32, noao: true }); b.pop();
  // cesto de ovillos, busto de costurera y cintas
  b.push(0.13, 0.01, 0.2); b.cyl(0.05, 0.04, 0.04, 12, 0, 0, 0, MIMBRE, SE); b.cyl(0.052, 0.052, 0.006, 12, 0, 0.036, 0, 0xA9814E, NO); [0xC2465A, 0xE0B24C, 0x5B8FA8, 0xF4F0E7, 0x7E9A6A, 0xD98CA0, 0x8E7CB6].forEach((c, i) => { const a = i * 1.05, r = i < 6 ? 0.029 : 0; b.ico(0.0185, Math.cos(a) * r, i < 6 ? 0.047 : 0.064, Math.sin(a) * r, c, { det: 1, noao: true, keep: i % 2 === 0 }); }); b.pop();
  b.push(-0.005, 0.01, 0.225); b.cyl(0.02, 0.026, 0.006, 10, 0, 0, 0, PAL.madera, NO); b.cyl(0.004, 0.004, 0.07, 5, 0, 0, 0, PAL.madera, NO); b.cyl(0.019, 0.026, 0.034, 12, 0, 0.066, 0, 0xEADBC4, SE); b.cyl(0.025, 0.018, 0.038, 12, 0, 0.1, 0, 0xEADBC4, SE); b.cyl(0.009, 0.023, 0.01, 12, 0, 0.138, 0, 0xEADBC4, NO); b.cyl(0.007, 0.007, 0.01, 8, 0, 0.148, 0, PAL.madera, NO); for (const s of [-1, 1]) b.cbox(0.005, 0.064, 0.003, s * 0.013, 0.112, 0.0245, 0xE0B24C, { rz: s * 0.06, noao: true }); b.pop();
  b.push(0.17, 0.01, 0.37); for (const s of [-1, 1]) b.box(0.006, 0.13, 0.006, s * 0.055, 0, 0, PAL.madera2, NO); b.cbox(0.12, 0.006, 0.006, 0, 0.128, 0, PAL.madera2, NO); [0xC2465A, 0xF4F0E7, 0x5B8FA8, 0xE0B24C, 0x7E9A6A, 0xD98CA0].forEach((c, i) => { b.cbox(0.011, 0.07 + (i % 3) * 0.013, 0.002, -0.04 + i * 0.016, 0.092 - (i % 3) * 0.0065, 0.004, c, SE); disco(b, 0.0085, -0.04 + i * 0.016, 0.128, 0, 0.012, c, 8, { rx: 0, rz: PI / 2 }); }); b.pop();
  person(b, 0.04, 0.4, 0x9C4A63, 2.4); b.pots(-0.215, 0.01, 0.2, 0.03);
};

// ---------- Taller de azulejos y cerámica (3 × 3): tienda alicatada, patio con cobertizo y horno de leña ----------
// Paño de azulejos de n × m piezas de lado l, con cenefa; (x, y) es el centro. Dos dibujos que se alternan
function alicatado(b, x, y, z, n, m, l, c = [AZUL, 0xD9A233, 0x3E8F6B]) {
  const W = n * l, H = m * l, q = (x0, x1, y0, y1, k, col, o = NO) => b.quad([x + x0, y + y0, z + k], [x + x1, y + y0, z + k], [x + x1, y + y1, z + k], [x + x0, y + y1, z + k], col, [x, y, z - 1], o); const g = l * 0.42;
  b.cbox(W + 2 * g, H + 2 * g, 0.008, x, y, z, c[0], SE); q(-W / 2, W / 2, -H / 2, H / 2, 0.0046, 0xF3EFE2); if (b.lite) { q(-W / 2 + l, W / 2 - l, -H / 2 + l, H / 2 - l, 0.0052, 0x8FAEC4, SE); return; }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const X = -W / 2 + (i + 0.5) * l, Y = -H / 2 + (j + 0.5) * l, r = l * 0.5, p = (u, v, k) => [x + X + u * r, y + Y + v * r, z + k], cc = [x, y, z - 1], par = (i + j) % 2;
    if (par) { b.quad(p(0, -0.92, 0.0054), p(0.92, 0, 0.0054), p(0, 0.92, 0.0054), p(-0.92, 0, 0.0054), c[0], cc, NO); b.quad(p(0, -0.5, 0.006), p(0.5, 0, 0.006), p(0, 0.5, 0.006), p(-0.5, 0, 0.006), c[1], cc, NO); }
    else { for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) b.tri(p(u * 0.96, v * 0.96, 0.0054), p(u * 0.36, v * 0.96, 0.0054), p(u * 0.96, v * 0.36, 0.0054), c[2], cc, NO); q(X - r * 0.3, X + r * 0.3, Y - r * 0.3, Y + r * 0.3, 0.0054, c[0]); }
  }
  const t = Math.round((W + g) / (g * 1.4)); for (let i = 0; i < t; i++) for (const s of [-1, 1]) q(-W / 2 - g / 2 + (i + 0.2) * ((W + g) / t), -W / 2 - g / 2 + (i + 0.8) * ((W + g) / t), s * (H / 2 + g / 2) - g * 0.22, s * (H / 2 + g / 2) + g * 0.22, 0.0046, c[1]);
}
// Un plato pintado colgado en la pared
const plato = (b, r, x, y, z, c) => { disco(b, r, x, y, z + 0.004, 0.008, 0xF3EFE2, 14, SE); if (!b.lite) { disco(b, r * 0.86, x, y, z + 0.0082, 0.002, c, 14); disco(b, r * 0.66, x, y, z + 0.0092, 0.002, 0xF3EFE2, 14); for (let i = 0; i < 5; i++) disco(b, r * 0.17, x + Math.cos(i * 1.257 + 0.3) * r * 0.36, y + Math.sin(i * 1.257 + 0.3) * r * 0.36, z + 0.0102, 0.002, i % 2 ? 0xD9A233 : c, 8); disco(b, r * 0.15, x, y, z + 0.0104, 0.002, 0x9C4A3A, 8); } };
// Vasija de barro: k = 0 cántaro, 1 tinaja, 2 lebrillo, 3 jarrón pintado
function vasija(b, x, y, z, k, s = 1, c = 0xB5673F) {
  const f = (r1, r0, h, Y, col = c, o = SE) => b.cyl(r1 * s, r0 * s, h * s, 12, x, y + Y * s, z, col, o);
  if (k === 0) { f(0.026, 0.015, 0.03, 0); f(0.011, 0.026, 0.02, 0.03); f(0.013, 0.01, 0.012, 0.05, c, NO); if (!b.lite) b.cbox(0.005 * s, 0.026 * s, 0.006 * s, x + 0.02 * s, y + 0.05 * s, z, c, { rz: 0.4, noao: true }); }
  if (k === 1) { f(0.045, 0.02, 0.055, 0); f(0.03, 0.045, 0.028, 0.055); f(0.034, 0.03, 0.008, 0.083, c, NO); f(0.026, 0.026, 0.001, 0.0905, 0x3A2A20, NO); }
  if (k === 2) { f(0.04, 0.026, 0.02, 0); f(0.036, 0.036, 0.001, 0.0195, 0xE9DFC6, NO); }
  if (k === 3) { f(0.021, 0.013, 0.03, 0, 0xF3EFE2); f(0.01, 0.021, 0.018, 0.03, 0xF3EFE2); f(0.014, 0.01, 0.01, 0.048, AZUL, NO); f(0.0215, 0.0195, 0.008, 0.018, AZUL, NO); }
}
MODELS.azulejos = (b) => {
  const w = 0.84, d = 0.66, h = 0.53, x = -0.3, z = -0.32, B = AZUL, A = 0xD9A233;
  b.plate(1.46, 1.46, PAL.piedra, { y: 0.01, n: 7, jit: 0.05 }); b.box(w, h, d, x, 0, z, PAL.cal); b.gable(w, d, 0.17, x, h, z); b.chimney(x - 0.26, z - 0.16, h, 0.24, false);
  // tres lados, con su zócalo azul
  sides(b, x, z, w, d, (W, i) => { b.box(W + 0.006, 0.07, 0.01, 0, 0, 0, B, NO); if (i === 1) { b.door(0.08, 0, 0.13, 0.25, B, { frame: PAL.cal2 }); b.win(-0.16, 0.22, 0, 0.11, 0.12, { reja: false, frame: B }); } else row(b, W, i === 2 ? 3 : 2, 0.23, 0.1, 0.12, { frame: B, reja: true }); }, [1, 2, 3]);
  // la fachada: el nombre en azulejos, un paño grande, la puerta y el escaparate
  b.push(x, 0, z + d / 2); const T = 0.079; 'AZULEJOS'.split('').forEach((c, i) => { const X = (i - 3.5) * T; b.cbox(T - 0.004, T - 0.004, 0.012, X, 0.4, 0.002, 0xF7F4EA, SE); if (!b.lite) { for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) b.tri([X + u * 0.0365, 0.4 + v * 0.0365, 0.0085], [X + u * 0.022, 0.4 + v * 0.0365, 0.0085], [X + u * 0.0365, 0.4 + v * 0.022, 0.0085], A, [X, 0.4, -1], NO); b.text(c, X, 0.4, 0.0092, 0.046, B); } }); b.cbox(8 * T + 0.02, T + 0.016, 0.008, 0, 0.4, 0.001, B, NO);
  b.box(w + 0.006, 0.07, 0.012, 0, 0, 0, B, NO); if (!b.lite) for (let i = 0; i < 21; i++) b.cbox(0.026, 0.026, 0.004, -0.4 + i * 0.04, 0.035, 0.0055, i % 2 ? A : 0xF3EFE2, { rz: PI / 4, noao: true });
  alicatado(b, -0.225, 0.213, 0.002, 8, 5, 0.04); b.door(0.065, 0, 0.13, 0.25, B, { frame: A }); cristales(b, 0.065, 0, 0.13, 0.1, 0.225); escaparate(b, 0.265, 0.19, 0.19, 0.18, B);
  b.pop(); for (const [k, r, c] of [[-0.02, 0.04, AZUL], [0.2, 0.045, 0x3E8F6B]]) { b.push(x + w / 2, 0, z, PI / 2); plato(b, r, -k * 1.2 + 0.18 - (k < 0 ? 0 : 0.18), 0.36, 0.002, c); b.pop(); }
  // el horno de leña, con la boca encendida
  b.push(0.52, 0.01, -0.02); const L = 0xB98468, L2 = 0x93543C; b.cyl(0.15, 0.155, 0.17, 16, 0, 0, 0, L); b.cyl(0.157, 0.157, 0.014, 16, 0, 0.165, 0, L2, NO); for (const [r1, r0, y, a] of [[0.135, 0.148, 0.179, 0.05], [0.1, 0.135, 0.229, 0.05], [0.05, 0.1, 0.279, 0.045]]) b.cyl(r1, r0, a, 16, 0, y, 0, L, NO); b.cyl(0.036, 0.046, 0.16, 10, 0, 0.32, 0, L2, SE); b.cyl(0.044, 0.044, 0.014, 10, 0, 0.475, 0, L, NO); b.prop('smoke', 0, 0.51, 0);
  b.push(0, 0, 0.138); b.box(0.13, 0.13, 0.03, 0, 0, 0, L2, NO); b.cbox(0.075, 0.06, 0.01, 0, 0.055, 0.0125, 0x241C18, NO); b.cyl(0.0375, 0.0375, 0.01, 10, 0, 0.085, 0.0125, 0x241C18, { rx: PI / 2, center: true, t0: PI / 2, tl: PI, noao: true }); b.cbox(0.055, 0.03, 0.006, 0, 0.045, 0.0185, 0, { glow: true }); b.pop();
  if (!b.lite) for (let i = 0; i < 9; i++) b.cyl(0.0115, 0.0115, 0.1, 6, 0.165 + (i % 3) * 0.023 - (i > 5 ? 0 : 0), 0.012 + Math.floor(i / 3) * 0.021, 0.12, i % 2 ? 0x8C6642 : 0x7A5636, { rx: PI / 2, center: true, noao: true }); b.pop();
  // el cobertizo: el torno, la estantería y las tinajas
  b.push(0.47, 0.01, -0.5); for (const s of [-1, 1]) for (const k of [-1, 1]) b.box(0.022, k < 0 ? 0.37 : 0.3, 0.022, s * 0.22, 0, k * 0.17, PAL.madera, SE); b.box(0.48, 0.38, 0.02, 0, 0, -0.19, PAL.cal); b.lean(0.48, 0.36, 0.38, 0.3, 0, 0, { ov: 0.03 });
  for (const y of [0.1, 0.18, 0.26]) { b.box(0.4, 0.008, 0.07, 0, y, -0.143, PAL.madera2, NO); for (let i = 0; i < 7; i += b.lite ? 2 : 1) vasija(b, -0.165 + i * 0.055, y + 0.008, -0.143, y > 0.2 ? 3 : i % 3 ? 0 : 3, y > 0.2 ? 0.8 : 0.86, i % 2 ? 0xB5673F : 0xC47A4E); }
  b.cyl(0.05, 0.05, 0.012, 14, -0.1, 0, 0.05, 0x8E8A83, NO); b.cyl(0.008, 0.008, 0.07, 6, -0.1, 0.01, 0.05, PAL.forja, NO); b.cyl(0.034, 0.034, 0.008, 14, -0.1, 0.078, 0.05, 0x8C6642, SE); vasija(b, -0.1, 0.086, 0.05, 0, 0.72, 0x9C7A5E); person(b, -0.1, -0.035, 0x5E7A99); vasija(b, 0.13, 0, 0.02, 1, 1.15); vasija(b, 0.045, 0, 0.075, 1, 0.9, 0xC47A4E); b.pop();
  // delante: la mesa donde se secan los azulejos, más vasijas y el rótulo de la entrada del patio
  b.push(-0.5, 0.01, 0.2); b.box(0.34, 0.008, 0.17, 0, 0.075, 0, PAL.madera2, SE); for (const s of [-1, 1]) for (const k of [-1, 1]) b.box(0.012, 0.075, 0.012, s * 0.15, 0, k * 0.07, PAL.madera, NO); if (!b.lite) for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) { const X = -0.143 + i * 0.041, Z = -0.06 + j * 0.04, k = (i * 3 + j) % 5; b.box(0.035, 0.005, 0.035, X, 0.083, Z, k === 4 ? 0xC98F66 : 0xF3EFE2, NO); if (k < 4) b.cyl(0.0125, 0.0125, 0.001, 4 + (k % 2) * 4, X, 0.088, Z, [B, A, 0x3E8F6B, B][k], NO); } else b.box(0.3, 0.006, 0.14, 0, 0.083, 0, 0xF3EFE2, SE); b.pop(); person(b, -0.5, 0.085, PAL.blanco); person(b, -0.36, 0.37, 0xC9A05A, PI - 0.5);
  for (const [X, Z, k, s, c] of [[-0.66, 0.42, 1, 1.4, 0xB5673F], [-0.56, 0.5, 0, 1.3, 0xC47A4E], [-0.67, 0.55, 2, 1.2, 0xB5673F], [0.2, 0.16, 1, 1.5, 0xB5673F], [0.28, 0.24, 0, 1.2, 0xC47A4E], [0.19, 0.27, 3, 1.5]]) vasija(b, X, 0.01, Z, k, s, c);
  b.push(0.46, 0.01, 0.56); for (const s of [-1, 1]) { b.box(0.06, 0.3, 0.06, s * 0.23, 0, 0, PAL.cal); b.box(0.066, 0.05, 0.066, s * 0.23, 0, 0, B, NO); b.box(0.072, 0.014, 0.072, s * 0.23, 0.3, 0, B, NO); vasija(b, s * 0.23, 0.314, 0, 0, 1.05); } b.box(0.46, 0.075, 0.018, 0, 0.232, 0, B, SE); b.box(0.48, 0.012, 0.028, 0, 0.307, 0, A, NO); for (const s of [0, PI]) { b.push(0, 0, 0, s); b.text('TALLER', 0, 0.27, 0.0096, 0.048, 0xF7F4EA); b.pop(); } b.pop();
  orange(b, -0.1, 0.52, 1); b.bench(0.02, 0.62, 0); b.lamp(-0.66, 0.66, 0.34);
};

// ---------- Peña bética (2 × 3): todo verde y blanco, sin escudos ----------
// Un balón de los de siempre, visto de frente
function balon(b, x, y, z, r) {
  disco(b, r, x, y, z + 0.008, 0.016, 0xF7F5EE, 20, SE); if (b.lite) { disco(b, r * 0.4, x, y, z + 0.0165, 0.003, 0x24292D, 5, SE); return; }
  const N = 0x24292D, k = z + 0.0168, c = [x, y, z - 1], P = (a, q) => [x + Math.cos(a) * r * q, y + Math.sin(a) * r * q, k], a0 = PI / 2;
  for (let i = 0; i < 5; i++) { const a = a0 + (i * 2 * PI) / 5, a2 = a0 + ((i + 1) * 2 * PI) / 5, m = 0.1; b.tri([x, y, k], P(a, 0.34), P(a2, 0.34), N, c, NO); // el pentágono del centro, los de alrededor y las costuras
    b.tri(P(a - 0.3, 0.97), P(a + 0.3, 0.97), P(a, 0.72), N, c, NO); const n = [-Math.sin(a) * r * 0.018, Math.cos(a) * r * 0.018], u = P(a, 0.33), v = P(a, 0.74); b.quad([u[0] - n[0], u[1] - n[1], k], [u[0] + n[0], u[1] + n[1], k], [v[0] + n[0], v[1] + n[1], k], [v[0] - n[0], v[1] - n[1], k], N, c, NO); void m;
    const am = (a + a2) / 2, V = P(am, 0.62); for (const e of [P(a + 0.02, 0.74), P(a2 - 0.02, 0.74)]) { const dx = e[0] - V[0], dy = e[1] - V[1], l = Math.hypot(dx, dy), g = r * 0.018, ox = (-dy / l) * g, oy = (dx / l) * g; b.quad([V[0] - ox, V[1] - oy, k], [V[0] + ox, V[1] + oy, k], [e[0] + ox, e[1] + oy, k], [e[0] - ox, e[1] - oy, k], N, c, NO); } }
}
// Bufanda a franjas, colgada de una barra
function bufanda(b, x, y, z, a, l, k = 0) { if (b.lite) { b.cbox(a, l, 0.006, x, y - l / 2, z, k % 2 ? 0xF4F0E7 : VERDE, SE); return; } const n = 5; for (let i = 0; i < n; i++) b.cbox(a, l / n + 0.0005, 0.006, x, y - (l * (i + 0.5)) / n, z, (i + k) % 2 ? 0xF7F5EE : VERDE, NO); for (let i = 0; i < 4; i++) b.cbox(a * 0.14, 0.012, 0.004, x - a * 0.36 + i * a * 0.24, y - l - 0.005, z, k % 2 ? VERDE : 0xF7F5EE, NO); }
MODELS.pena = (b) => {
  const w = 0.94, d = 0.82, h = 0.48, z = -0.3, fz = z + d / 2, V = VERDE, W = 0xF7F5EE;
  b.plate(0.98, 1.46, PAL.piedra, { y: 0.01, n: 5, m: 7, jit: 0.05 }); b.box(w, h, d, 0, 0, z, PAL.cal); b.box(w + 0.03, 0.03, d + 0.03, 0, h, z, V, NO); b.box(w + 0.01, 0.05, d + 0.01, 0, h + 0.03, z, PAL.cal, NO); b.box(w - 0.05, 0.004, d - 0.05, 0, h + 0.08, z, 0xC07A55, NO);
  sides(b, 0, z, w, d, (Q, i) => { b.box(Q + 0.008, 0.08, 0.01, 0, 0, 0, V, NO); if (i === 2) { b.door(-0.28, 0, 0.13, 0.25, V, { frame: PAL.cal2 }); for (const x of [0, 0.28]) b.win(x, 0.24, 0, 0.12, 0.12, { frame: V }); } else if (i) for (const x of [-0.24, 0, 0.24]) b.win(x, 0.24, 0, 0.12, 0.13, { frame: V }); }, [1, 2, 3]);
  b.push(0, 0, fz); b.box(w + 0.008, 0.08, 0.012, 0, 0, 0, V, NO);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.box(0.016, h - 0.08, 0.008, s * (0.456 - i * 0.03), 0.08, 0, V, i ? NO : SE); // las franjas de las esquinas
  b.door(-0.24, 0, 0.14, 0.27, V, { frame: W }); cristales(b, -0.24, 0, 0.14, 0.12, 0.245); escaparate(b, 0.14, 0.2, 0.4, 0.18, V);
  awning(b, 0, 0.352, 0.004, 0.88, V, W, 0.2, 0.08); sign(b, 'PEÑA BÉTICA', 0, 0.408, 0.002, 0.78, 0.082, V, W);
  // el remate con el balón y las bufandas a los lados
  b.box(0.3, 0.14, 0.05, 0, h, -0.022, PAL.cal); b.cyl(0.15, 0.15, 0.05, 18, 0, h + 0.14, -0.022, PAL.cal, { rx: PI / 2, center: true, t0: PI / 2, tl: PI }); b.cyl(0.158, 0.158, 0.036, 18, 0, h + 0.14, -0.022, V, { rx: PI / 2, center: true, t0: PI / 2, tl: PI, noao: true }); balon(b, 0, h + 0.15, 0.003, 0.092); b.box(0.34, 0.016, 0.06, 0, h + 0.03, -0.018, V, NO);
  for (const s of [-1, 1]) { b.cbox(0.28, 0.007, 0.007, s * 0.31, h + 0.075, 0.024, PAL.forja, NO); for (let i = 0; i < 5; i++) bufanda(b, s * (0.2 + i * 0.053), h + 0.079, 0.0295, 0.032, 0.075 + ((i * 2) % 3) * 0.009, i); } b.pop();
  for (const s of [-1, 1]) flag(b, s * 0.4, fz - 0.08, h + 0.07, [V, W, V]);
  // el televisor, en su soporte, y las mesas de verlo
  b.push(0.33, 0.01, 0.36, -0.3); b.box(0.05, 0.006, 0.04, 0, 0, 0, PAL.forja, NO); b.box(0.012, 0.13, 0.012, 0, 0, 0, PAL.forja, NO); b.box(0.24, 0.142, 0.014, 0, 0.12, 0.004, 0x1E2022, SE); b.box(0.226, 0.128, 0.004, 0, 0.127, 0.0115, 0x4F9A48, SE);
  if (!b.lite) { const c = [0, 0.19, -1], t = (X, Y, a, e, col, k = 0.0142) => b.quad([X - a / 2, Y - e / 2, k], [X + a / 2, Y - e / 2, k], [X + a / 2, Y + e / 2, k], [X - a / 2, Y + e / 2, k], col, c, NO); for (let i = 0; i < 4; i++) t(-0.085 + i * 0.0565, 0.18, 0.028, 0.106, 0x5BA853, 0.0138); t(0, 0.241, 0.226, 0.026, 0x3A4A52); t(0, 0.18, 0.0025, 0.1, W); t(0, 0.2275, 0.226, 0.0025, W); for (const [r, col, k] of [[0.022, W, 0.0144], [0.0195, 0x55A14D, 0.0148]]) disco(b, r, 0, 0.18, k, 0.0004, col, 14); [[-0.06, 0.16, 1], [-0.03, 0.2, 0], [0.035, 0.165, 1], [0.06, 0.2, 0], [0.085, 0.15, 1], [-0.085, 0.19, 0], [0.01, 0.188, 1]].forEach(([X, Y, q]) => { t(X, Y + 0.004, 0.007, 0.0085, q ? V : 0xC05A3C, 0.0152); t(X, Y - 0.003, 0.006, 0.006, q ? W : 0x2A2A2C, 0.0152); t(X, Y + 0.0105, 0.0045, 0.0045, 0xE2B791, 0.0152); }); disco(b, 0.0022, 0.022, 0.156, 0.0154, 0.0004, W, 8); } b.pop();
  for (const [x, zz, a] of [[0.06, 0.5, 1.4], [-0.27, 0.56, 1.7], [0.33, 0.62, 1.6]]) { velador(b, x, zz, 0.045, W); for (const s of [-1, 1]) silla(b, x - 0.012 + Math.sin(a) * s * 0.075, zz + Math.cos(a) * s * 0.075, a + (s > 0 ? PI : 0), V); if (!b.lite) { b.cyl(0.006, 0.005, 0.018, 7, x + 0.014, 0.078, zz, 0xE3A93A, NO); b.cyl(0.006, 0.006, 0.004, 7, x + 0.014, 0.096, zz, W, NO); b.cyl(0.012, 0.012, 0.003, 8, x - 0.016, 0.078, zz + 0.008, 0x7E8A45, NO); } }
  person(b, 0.18, 0.56, V, 2.7); person(b, -0.07, 0.6, W, 2.2); person(b, -0.1, 0.42, V, 1.7); person(b, 0.42, 0.5, W, -2.7);
  // banderines de la fachada a los dos postes
  for (const s of [-1, 1]) { b.cyl(0.007, 0.009, 0.4, 6, s * 0.45, 0.01, 0.69, W, SE); b.ico(0.012, s * 0.45, 0.417, 0.69, V, NO); }
  if (!b.lite) for (const [p, q] of [[[-0.45, 0.4, 0.69], [-0.44, 0.45, fz + 0.01]], [[0.45, 0.4, 0.69], [0.44, 0.45, fz + 0.01]], [[-0.45, 0.4, 0.69], [0.45, 0.4, 0.69]]]) { const L = Math.hypot(q[0] - p[0], q[2] - p[2]), n = Math.round(L / 0.055), at = (t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t - Math.sin(t * PI) * L * 0.08, p[2] + (q[2] - p[2]) * t]; for (let i = 0; i < n; i++) { const u = at((i + 0.08) / n), v = at((i + 0.92) / n), m = [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2 - 0.042, (u[2] + v[2]) / 2], c = i % 2 ? W : V; b.tri(u, v, m, c, null, NO); b.tri(v, u, m, c, null, NO); } }
  b.pots(0.42, 0.01, 0.66, 0.05); b.pots(-0.42, 0.01, 0.36, 0.05);
};

// ---------- Casa de la música (3 × 3): un pentagrama de hierro en la fachada ----------
// El principio de la «Oda a la alegría», de Beethoven. Cada nota: [altura en medios espacios desde la primera línea, cuánto dura]
const ODA = [[[0, 1], [0, 1], [1, 1], [2, 1], [2, 1], [1, 1], [0, 1], [-1, 1]], [[-2, 1], [-2, 1], [-1, 1], [0, 1], [0, 1.5], [-1, 0.5], [-1, 2]]];
function pentagrama(b, x, y, w, l, notas, clave) {
  const F = PAL.forja, z = 0.006, g = l * 0.16; for (let i = 0; i < 5; i++) b.cbox(w, g, 0.006, x, y + i * l, z, F, SE); for (const s of clave ? [1] : [-1, 1]) b.cbox(g * 1.4, 4 * l + g, 0.006, x + s * (w / 2 - g * 0.7), y + 2 * l, z, F, NO); if (b.lite) return;
  const trazo = (P, k) => { for (let i = 1; i < P.length; i++) { const [a, c] = [P[i - 1], P[i]], L = Math.hypot(c[0] - a[0], c[1] - a[1]); b.cbox(L + k * 0.7, k, 0.007, (a[0] + c[0]) / 2, (a[1] + c[1]) / 2, z + 0.004, PAL.oro, { rz: Math.atan2(c[1] - a[1], c[0] - a[0]), noao: true }); } };
  let X = x - w / 2 + l * 0.8; if (clave) { const c = X + l * 0.75, q = (u, v) => [c + u * l, y + v * l]; trazo([[0.05, 0.75], [0.5, 1], [0.35, 1.7], [-0.4, 1.75], [-0.85, 1], [-0.45, 0.1], [0.35, 0.05], [0.95, 0.75], [0.7, 1.7], [-0.1, 2.7], [-0.35, 3.7], [0, 4.7], [0.4, 4.5], [0.35, 3.6], [0.05, 2], [0.35, -0.6], [0.1, -1.15], [-0.4, -0.95]].map((p) => q(...p)), l * 0.2); X += l * 2.3; }
  const paso = (x + w / 2 - l * 0.7 - X) / notas.length; notas.forEach(([n, dur], i) => {
    const cx = X + (i + 0.5) * paso, cy = y + (n * l) / 2, r = l * 0.62; b.push(cx, cy, z + 0.005); b.m.multiply(b._tr(0, 0, 0, { rz: 0.35 }).clone()); b.cyl(r, r, 0.009, 12, 0, 0, 0, F, { rx: PI / 2, center: true, sz: 0.76, noao: true }); if (dur === 2) b.cyl(r * 0.66, r * 0.66, 0.0096, 12, 0, 0, 0, PAL.cal, { rx: PI / 2, center: true, sz: 0.5, noao: true }); b.pop();
    b.cbox(g * 1.1, l * 3.1, 0.006, cx + r * 0.86, cy + l * 1.6, z + 0.004, F, NO); if (dur === 1.5) disco(b, l * 0.17, cx + r * 1.75, cy + l * 0.25, z + 0.004, 0.006, F, 8); if (dur === 0.5) b.cbox(g * 1.3, l * 1.3, 0.006, cx + r * 1.4, cy + l * 2.65, z + 0.004, F, { rz: 0.6, noao: true }); if (n === -2) b.cbox(r * 3, g, 0.006, cx, cy, z, F, NO); // el do lleva su línea
  });
}
const atril = (b, x, z, ry) => { if (b.lite) return; b.push(x, 0.01, z, ry); b.cyl(0.003, 0.003, 0.1, 5, 0, 0, 0, PAL.forja, NO); for (let i = 0; i < 3; i++) b.cbox(0.004, 0.004, 0.034, Math.sin(i * 2.09) * 0.014, 0.008, Math.cos(i * 2.09) * 0.014, PAL.forja, { ry: i * 2.09, noao: true }); b.cbox(0.056, 0.04, 0.004, 0, 0.112, 0, PAL.forja, { rx: -0.45, noao: true }); b.cbox(0.05, 0.036, 0.003, 0, 0.114, 0.0025, 0xFBF8F0, { rx: -0.45, noao: true }); for (let i = 0; i < 3; i++) b.cbox(0.042, 0.0016, 0.0032, 0, 0.1245 - i * 0.0105, 0.0027 + (i - 1) * 0.005, 0x3A3A3C, { rx: -0.45, noao: true }); b.pop(); };
MODELS.musica = (b) => {
  const w = 1.24, d = 0.82, h = 0.68, z = -0.3, fz = z + d / 2, A = 0xD9A845, N = 0x2F4A6B, CP = 0.42, sal = 0.06;
  b.plate(1.46, 1.46, PAL.piedra, { y: 0.01, n: 7, jit: 0.05 }); b.box(w, h, d, 0, 0, z, PAL.cal); b.box(w + 0.03, 0.026, d + 0.03, 0, h - 0.08, z, A, NO); b.hip(w, d, 0.22, 0, h, z);
  sides(b, 0, z, w, d, (W, i) => { b.box(W + 0.008, 0.07, 0.01, 0, 0, 0, A, NO); if (i === 2) { b.door(0, 0, 0.16, 0.26, N, { frame: A }); for (const x of [-0.42, -0.21, 0.21, 0.42]) b.win(x, 0.32, 0, 0.12, 0.2, { reja: false, frame: A }); } else if (i) for (const x of [-0.24, 0, 0.24]) b.win(x, 0.32, 0, 0.12, 0.24, { reja: false, frame: A }); }, [1, 2, 3]);
  b.push(0, 0, fz); b.box(w + 0.008, 0.07, 0.012, 0, 0, 0, A, NO); for (const s of [-1, 1]) { b.box(0.05, h - 0.08, 0.02, s * (w / 2 - 0.025), 0, 0, A, NO); for (const k of [0.33, 0.5]) { b.win(s * k, 0.25, 0, 0.12, 0.26, { reja: false, frame: A }); b.box(0.165, 0.016, 0.026, s * k, 0.404, 0, A, NO); } pentagrama(b, s * 0.4, 0.46, 0.355, 0.0225, ODA[s < 0 ? 0 : 1], s < 0); }
  // la portada, con su lira en lo alto
  b.push(0, 0, sal); b.box(CP, 0.78, sal + 0.03, 0, 0, -(sal + 0.03) / 2, PAL.cal); b.box(CP + 0.012, 0.07, sal + 0.012, 0, 0, -sal / 2, A, NO); for (const s of [-1, 1]) { b.box(0.04, 0.76, 0.022, s * (CP / 2 - 0.02), 0, 0, A, NO); b.ico(0.022, s * (CP / 2 - 0.01), 0.815, -0.03, A, SE); }
  b.box(CP + 0.04, 0.026, sal + 0.06, 0, 0.765, -0.03, A, SE); b.cyl(0.17, 0.17, 0.05, 20, 0, 0.79, -0.03, PAL.cal, { rx: PI / 2, center: true, t0: PI / 2, tl: PI, noao: true, keep: true }); b.cyl(0.18, 0.18, 0.036, 20, 0, 0.79, -0.03, A, { rx: PI / 2, center: true, t0: PI / 2, tl: PI, noao: true });
  b.push(0, 0.795, 0); const O = PAL.oro, pz = 0; b.box(0.05, 0.014, 0.012, 0, 0.006, pz, O, NO); if (!b.lite) { for (const s of [-1, 1]) { const P = [[0.018, 0.02], [0.044, 0.042], [0.048, 0.07], [0.032, 0.096], [0.036, 0.118], [0.052, 0.126]]; for (let i = 1; i < P.length; i++) { const [a, c] = [P[i - 1], P[i]], L = Math.hypot(c[0] - a[0], c[1] - a[1]); b.cbox(L + 0.007, 0.0095, 0.011, (s * (a[0] + c[0])) / 2, (a[1] + c[1]) / 2, pz, O, { rz: s * Math.atan2(c[1] - a[1], c[0] - a[0]), noao: true }); } } b.cbox(0.074, 0.007, 0.01, 0, 0.106, pz, O, NO); for (let i = 0; i < 5; i++) b.cbox(0.0022, 0.09, 0.006, (i - 2) * 0.0095, 0.062, pz, O, NO); } else b.cbox(0.09, 0.09, 0.012, 0, 0.065, pz, O, SE); b.pop();
  b.door(0, 0, 0.2, 0.27, N, { arch: true, frame: A }); b.cbox(0.006, 0.26, 0.006, 0, 0.14, 0.0175, 0x1F3450, NO); for (const s of [-1, 1]) if (!b.lite) b.cbox(0.04, 0.12, 0.004, s * 0.048, 0.19, 0.0185, 0, { glow: true }); b.text('CASA DE LA', 0, 0.585, 0.0015, 0.034, N); b.text('MÚSICA', 0, 0.515, 0.0015, 0.058, N); b.cbox(0.27, 0.005, 0.003, 0, 0.465, 0.001, A, NO); b.cbox(0.27, 0.005, 0.003, 0, 0.622, 0.001, A, NO); b.box(0.36, 0.014, 0.13, 0, 0.01, 0.075, PAL.piedra2, NO); b.pop(); b.pop();
  // el ensayo en la calle: sillas en corro, atriles y el bombo
  for (const [x, zz, a] of [[-0.5, 0.42, 0.75], [-0.4, 0.34, 0.45], [-0.29, 0.3, 0.1]]) { silla(b, x, zz, a, PAL.madera2); atril(b, x + Math.sin(a) * 0.075, zz + Math.cos(a) * 0.075, a + PI); }
  person(b, -0.28, 0.52, 0x24292D, PI + 0.15); person(b, 0.24, 0.44, 0x8A3B3B, 0.3); person(b, 0.34, 0.42, 0x5E7A99, -0.2); person(b, 0.44, 0.46, 0xC9A05A, -0.5);
  b.push(-0.57, 0.01, 0.57, 0.6); b.cyl(0.062, 0.062, 0.05, 18, 0, 0.076, 0, 0x8E2F2A, { rx: PI / 2, center: true, noao: true, keep: true }); for (const s of [-1, 1]) { disco(b, 0.057, 0, 0.076, s * 0.0255, 0.003, 0xF4EDDC, 18, SE); for (const k of [0.022]) { b.cyl(0.065, 0.065, 0.008, 18, 0, 0.076, s * k, 0xD9B27A, { rx: PI / 2, center: true, noao: true }); } b.cbox(0.006, 0.12, 0.006, s * 0.045, 0.045, 0, PAL.madera, { rz: s * 0.55, noao: true }); } b.cyl(0.003, 0.003, 0.07, 5, 0.02, 0.14, 0, PAL.madera2, { rz: PI / 2, center: true, noao: true }); b.ico(0.012, 0.055, 0.14, 0, 0xF4EDDC, NO); b.pop();
  orange(b, -0.62, 0.24, 1.05); orange(b, 0.62, 0.24, 1.05); b.bench(0.56, 0.6, -PI / 2); b.lamp(0.3, 0.68, 0.36); b.lamp(-0.3, 0.68, 0.36); b.pots(0.3, 0.01, 0.17, 0.1); b.pots(-0.42, 0.01, 0.15, 0.1);
};

// ---------- Casino (3 × 3): el de toda la vida, con salón, balcón corrido y montera de cristal ----------
MODELS.casino = (b) => {
  const w = 1.28, d = 0.9, h1 = 0.43, h = 0.86, z = -0.27, fz = z + d / 2, R = 0xE3B79C, W = PAL.cal, V = 0x3A5A4A, O = PAL.oro;
  b.plate(1.46, 1.46, PAL.piedra, { y: 0.01, n: 7, jit: 0.05 }); b.box(w, h, d, 0, 0, z, R); b.box(w + 0.014, 0.08, d + 0.014, 0, 0, z, PAL.piedra2, NO); b.box(w + 0.022, 0.026, d + 0.022, 0, h1 - 0.013, z, W, SE); b.box(w + 0.05, 0.034, d + 0.05, 0, h - 0.076, z, W, SE);
  b.hip(w, d, 0.16, 0, h, z, { ov: 0.045 });
  // la montera de cristal, que da luz al salón
  b.push(0, h + 0.1, z); b.box(0.44, 0.07, 0.24, 0, 0, 0, W, NO); b.box(0.42, 0.05, 0.22, 0, 0.07, 0, 0, { glow: true, keep: true }); const F = 0x8FA39A, e = [0.225, 0.125], y0 = 0.12, y1 = 0.19, r = 0.1; b.quad([-e[0], y0, e[1]], [e[0], y0, e[1]], [r, y1, 0], [-r, y1, 0], 0, [0, 0, 0], { glow: true }); b.quad([-e[0], y0, -e[1]], [e[0], y0, -e[1]], [r, y1, 0], [-r, y1, 0], 0, [0, 0, 0], { glow: true }); for (const s of [-1, 1]) b.tri([s * e[0], y0, e[1]], [s * e[0], y0, -e[1]], [s * r, y1, 0], 0, [0, 0, 0], { glow: true });
  b.box(0.46, 0.01, 0.26, 0, 0.115, 0, F, SE); b.cbox(0.22, 0.012, 0.012, 0, y1 + 0.004, 0, F, NO); if (!b.lite) { for (let i = 0; i < 6; i++) for (const k of [-1, 1]) { const x0 = -e[0] + (i * 2 * e[0]) / 5, x1 = -r + (i * 2 * r) / 5, L = Math.hypot(x1 - x0, y1 - y0, e[1]); b.slab([[x0 - 0.004, y0 + 0.004, k * e[1]], [x0 + 0.004, y0 + 0.004, k * e[1]], [x1 + 0.004, y1 + 0.004, 0], [x1 - 0.004, y1 + 0.004, 0]], 0.006, F, NO); void L; } for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) b.box(0.008, 0.05, 0.006, -0.205 + i * 0.082, 0.07, s * 0.112, F, NO); for (let i = 0; i < 3; i++) b.box(0.006, 0.05, 0.008, s * 0.212, 0.07, -0.1 + i * 0.1, F, NO); b.ico(0.012, s * r, y1 + 0.016, 0, F, NO); } } b.pop();
  // costados y trasera
  sides(b, 0, z, w, d, (Q, i) => { const X = i === 2 ? [-0.45, -0.225, 0, 0.225, 0.45] : [-0.27, 0, 0.27]; for (const x of X) { if (i === 2 && !x) b.door(0, 0, 0.14, 0.26, V, { frame: W }); else b.win(x, 0.225, 0, 0.11, 0.2, { frame: W }); b.win(x, 0.625, 0, 0.1, 0.18, { reja: false, frame: W, shut: V }); } for (const s of [-1, 1]) b.box(0.05, h - 0.07, 0.02, s * (Q / 2 - 0.025), 0, 0, W, NO); }, [1, 2, 3]);
  // la fachada: la puerta y cuatro ventanales, y arriba cinco balcones
  b.push(0, 0, fz); const K = [-0.5, -0.27, 0, 0.27, 0.5]; for (const x of [-0.615, -0.385, -0.145, 0.145, 0.385, 0.615]) { b.box(0.046, h - 0.07, 0.02, x, 0, 0, W, NO); b.box(0.058, 0.02, 0.028, x, h1 - 0.045, 0, W, NO); }
  for (const x of K) { if (x) { b.win(x, 0.215, 0, 0.14, 0.23, { reja: false, frame: W, shut: 0 }); b.box(0.2, 0.014, 0.034, x, 0.352, 0, W, NO); } b.win(x, 0.62, 0, 0.11, 0.21, { reja: false, frame: W, shut: V }); b.box(0.17, 0.014, 0.036, x, 0.746, 0, W, NO); if (!b.lite) b.tri([x - 0.08, 0.76, 0.012], [x + 0.08, 0.76, 0.012], [x, 0.795, 0.012], W, [x, 0.77, -1], NO); if (Math.abs(x) > 0.4) { b.balcony(x, 0.485, 0, 0.21); b.pots(x, 0.505, 0.05, 0.12); } } b.balcony(0, 0.485, 0, 0.76); b.pots(-0.27, 0.505, 0.055, 0.14); b.pots(0.27, 0.505, 0.055, 0.14);
  b.door(0, 0, 0.18, 0.27, V, { arch: true, frame: W }); b.cbox(0.006, 0.26, 0.006, 0, 0.14, 0.0175, 0x253C31, NO); if (!b.lite) for (const s of [-1, 1]) b.cbox(0.042, 0.14, 0.004, s * 0.043, 0.195, 0.0185, 0, { glow: true });
  // la marquesina de hierro y cristal, y el nombre en lo alto
  b.slab([[-0.14, 0.425, 0.012], [0.14, 0.425, 0.012], [0.15, 0.405, 0.16], [-0.15, 0.405, 0.16]], 0.008, 0x9FB4AC, SE); b.cbox(0.31, 0.022, 0.008, 0, 0.4, 0.163, V, NO); for (const s of [-1, 1]) { b.cbox(0.008, 0.02, 0.15, s * 0.147, 0.408, 0.086, V, { rx: 0.13, noao: true }); if (!b.lite) b.cbox(0.005, 0.005, 0.155, s * 0.13, 0.455, 0.075, PAL.forja, { rx: 0.62, noao: true }); }
  b.box(0.6, 0.15, 0.07, 0, h, -0.03, W); b.box(0.63, 0.016, 0.09, 0, h + 0.15, -0.03, W, SE); for (const s of [-1, 1]) { b.box(0.06, 0.18, 0.08, s * 0.31, h, -0.03, W, NO); b.ico(0.024, s * 0.31, h + 0.2, -0.03, W, SE); b.quad([s * 0.34, h, 0.004], [s * 0.42, h, 0.004], [s * 0.42, h + 0.012, 0.004], [s * 0.34, h + 0.1, 0.004], W, [s * 0.37, h, -1], NO); }
  b.cyl(0.1, 0.1, 0.05, 18, 0, h + 0.166, -0.03, W, { rx: PI / 2, center: true, t0: PI / 2, tl: PI, noao: true, keep: true }); disco(b, 0.036, 0, h + 0.206, -0.003, 0.004, O, 14); if (!b.lite) for (let i = 0; i < 4; i++) b.push(0, h + 0.206, 0.0012, 0).geo(trebol(i), 0x7B3A30, b._tr(0, 0, 0, {}), NO).pop();
  b.text('CASINO', 0, h + 0.077, 0.0062, 0.086, 0x7B3A30); b.pop();
  flag(b, -0.31, fz - 0.03, h + 0.2, [VERDE, 0xF7F5EE, VERDE]);
  // la terraza: veladores con el dominó y las cartas, y sillones de mimbre
  b.box(1.3, 0.008, 0.4, 0, 0.01, 0.42, 0xB9714F, NO); if (!b.lite) for (let i = 0; i < 13; i++) for (let j = i % 2; j < 4; j += 2) b.box(0.098, 0.002, 0.098, -0.6 + i * 0.1, 0.018, 0.27 + j * 0.1, 0xE9DFC8, NO);
  [[-0.45, 0.34, 0], [-0.42, 0.55, 1], [0.38, 0.34, 1], [0.46, 0.55, 0]].forEach(([x, zz, k], i) => { b.push(x, 0.016, zz, 0.3 + i); velador(b, 0, 0, 0.048); for (let j = 0; j < (i % 2 ? 3 : 4); j++) { const a = (j * 2 * PI) / (i % 2 ? 3 : 4); silla(b, Math.sin(a) * 0.082, Math.cos(a) * 0.082, a + PI, MIMBRE, true); }
    if (!b.lite) { if (k) for (let j = 0; j < 7; j++) b.cbox(0.009, 0.0008, 0.0135, Math.cos(j * 0.9) * 0.026 * (j % 3 ? 1 : 0.35), 0.0785 + j * 0.0002, Math.sin(j * 0.9) * 0.026 * (j % 3 ? 1 : 0.35), j % 3 === 1 ? 0x9C3B3B : 0xFBF8F0, { ry: j * 0.7, noao: true }); else for (const [X, Z, a] of [[-0.024, 0, 0], [-0.012, 0, 0], [0, 0, 0], [0.0095, 0.0035, 1], [0.0095, 0.0155, 1], [0.0095, 0.0275, 1], [-0.034, -0.0035, 1], [-0.034, -0.0155, 1]]) { b.cbox(a ? 0.0055 : 0.011, 0.003, a ? 0.011 : 0.0055, X, 0.0795, Z, 0xFBF8F0, NO); b.cbox(a ? 0.0056 : 0.0008, 0.0031, a ? 0.0008 : 0.0056, X, 0.0796, Z, 0x24292D, NO); } } b.pop(); });
  person(b, -0.31, 0.47, 0x3A4454, -1.9); person(b, 0.24, 0.55, 0x7B3A30, 1.7); person(b, 0.17, 0.42, PAL.blanco, 0.9);
  for (const s of [-1, 1]) { b.lamp(s * 0.62, 0.68, 0.36); for (const [x, zz, k, c] of [[0.145, 0.235, 0.62], [0.2, 0.67, 0.85, 0x7C9050]]) { b.cyl(0.036, 0.028, 0.05, 10, s * x, 0.01, zz, PAL.ladrillo, NO); b.push(s * x, 0.05, zz); bush(b, 0, 0, k, c); b.pop(); } }
};
// Las hojas de un trébol de la baraja: tres redondas y el pie
const HOJA = new Map(); function trebol(i) { let p = HOJA.get(i); if (p) return p; p = []; const [cx, cy, r] = [[-0.0095, -0.002, 0.0088], [0.0095, -0.002, 0.0088], [0, 0.0125, 0.0088], [0, 0, 0]][i]; if (i === 3) p.push(-0.007, -0.019, 0, 0.007, -0.019, 0, 0, 0.004, 0); else for (let k = 0; k < 12; k++) { const a = (k / 12) * 2 * PI, c = ((k + 1) / 12) * 2 * PI; p.push(cx, cy, 0, cx + Math.cos(a) * r, cy + Math.sin(a) * r, 0, cx + Math.cos(c) * r, cy + Math.sin(c) * r, 0); } HOJA.set(i, p); return p; }
