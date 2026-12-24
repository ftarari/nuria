// Enseres del piano bar: el piano de cola, la gramola, el micrófono, las mesas con su vela, las butacas y los carteles. Se añaden a COSAS (js/visitas/cosas.js)
// y a las láminas, con las mismas reglas: metros, el origen en el suelo y el frente hacia +z.
import * as THREE from '../lib/three.min.js';
import { mat, madera, M } from '../casa-taller.js';
import { COSAS, ORO, ORO2 } from './cosas.js';
import { DIBUJOS } from './laminas.js';

const PI = Math.PI, B0 = { b: 0 }, veces = (n, f) => { for (let i = 0; i < n; i++) f(i); }, LISO = (c, r = 0.5, m = 0) => mat(c, 'liso', r, m), BRILLA = (c, g = 0.95) => mat(c, 'liso', 1, 0, g);
export const LACA = LISO(0x111216, 0.1), MARFIL = LISO(0xF6F2E6, 0.25), LLAMA = BRILLA(0xFFD58A), NEON = BRILLA(0xFFC56E), TERCIOPELO = 0x7A2330, PETROLEO = 0x1F4A4C, CROMO = LISO(0xD9DCDF, 0.18, 1);
const FUNDICION = LISO(0xC89A3E, 0.4, 0.7), TAPA_ARM = madera(0xC98F4E, 0.3), CUERDA = LISO(0xE6DFC8, 0.3, 0.8);

// ---------- El piano ----------
// La silueta de la caja, desde el teclado (y = 0) a la cola (y = L); los graves, a la izquierda. m: cuánto se mete hacia dentro · y0: desde dónde
const LADO = [[0.5, 0.4], [0.48, 0.46], [0.42, 0.52], [0.33, 0.57], [0.22, 0.64], [0.12, 0.74], [0.02, 0.86], [-0.1, 0.95], [-0.24, 0.995], [-0.37, 0.975], [-0.46, 0.91], [-0.5, 0.82]];
export function silueta(w, L, m = 0, y0 = 0) {
  const cx = -0.12 * w, cy = 0.5 * L, C = new THREE.CatmullRomCurve3(LADO.map(([a, b]) => new THREE.Vector3(a * w, b * L, 0)), false, 'catmullrom', 0.5).getPoints(30).map((v) => { const d = Math.hypot(v.x - cx, v.y - cy) || 1; return [v.x - ((v.x - cx) / d) * m, v.y - ((v.y - cy) / d) * m]; });
  return [[-w / 2 + m, y0], [w / 2 - m, y0], ...C];
}
Object.assign(COSAS, {
  // Piano de cola. Quien toca se sienta en +z; la tapa se abre hacia los agudos (+x). a.w: ancho · a.l: largo
  piano_cola(c, a) {
    const w = a.w || 1.5, l = a.l || 2.0, L = l - 0.24, zf = l / 2 - 0.24, plano = (m, P, g, y, o = {}) => { c.push(0, y + g / 2, zf, 0, 1, -PI / 2); c.tabla(m, P, g, 0, 0, 0, { b: 0.006, ...o }); c.pop(); };
    plano(LACA, silueta(w, L), 0.33, 0.66, { huecos: [silueta(w, L, 0.035, 0.3).reverse()], b: 0.004 }); plano(LACA, silueta(w, L, 0.01), 0.03, 0.655, B0);
    // por dentro: la tabla armónica, el arpa de hierro y las cuerdas
    plano(TAPA_ARM, silueta(w, L, 0.04, 0.3), 0.02, 0.8, B0); plano(FUNDICION, silueta(w, L, 0.04, 0.3), 0.02, 0.84, { huecos: [silueta(w, L, 0.12, 0.42).reverse()], b: 0.004 });
    for (const [x, y, r] of [[-0.42, 1.0, 0.05], [-0.16, 1.02, -0.02], [0.14, 0.76, -0.1], [0.4, 0.52, -0.14]]) { const g = y * L * 0.9 - 0.42; c.push(x * w, 0.858, zf - 0.42 - g / 2, r); c.box(FUNDICION, 0.03, 0.018, g, 0, 0, 0, { b: 0.004 }); c.pop(); }
    veces(26, (i) => { const f = i / 25, x = -0.44 * w + f * 0.88 * w, fin = f < 0.45 ? 0.94 - f * 0.18 : 0.86 - (f - 0.45) * 0.86, g = Math.max(0.12, fin * L - 0.5); c.box(CUERDA, 0.004, 0.003, g, x, 0.852, zf - 0.44 - g / 2, B0); });
    c.box(LACA, w - 0.08, 0.03, 0.2, 0, 0.9, zf - 0.42, B0); veces(30, (i) => c.box(i % 2 ? M.negro : LISO(0x5A1E26, 0.9), 0.034, 0.035, 0.1, -w * 0.43 + (i * w * 0.86) / 29, 0.862, zf - 0.6, B0)); // los apagadores
    // la tapa, abierta: gira por el lado de los graves; el faldón va doblado encima
    const al = a.abre ?? 0.66, y1 = 0.995; c.push(-w / 2, y1, zf, 0, 1, 0, al); c.push(w / 2, 0.014, 0, 0, 1, -PI / 2); c.tabla(LACA, silueta(w + 0.03, L + 0.015, 0, 0.3), 0.026, 0, 0, 0, { b: 0.008 }); c.pop(); c.box(LACA, w + 0.02, 0.022, 0.42, w / 2, 0.028, -0.53, { b: 0.008 }); for (const z of [-0.5, -1.2]) c.box(ORO, 0.05, 0.012, 0.07, 0.03, -0.004, z, B0); c.pop();
    { const d = w * 0.86, X = -w / 2 + Math.cos(al) * d, Y = y1 + Math.sin(al) * d; c.tubo(LACA, [[w / 2 - 0.05, 0.98, zf - 0.62], [X, Y, zf - 0.74]], 0.012, { n: 1, seg: 7 }); }
    // el teclado
    c.box(LACA, w, 0.11, 0.42, 0, 0.6, zf + 0.03, { b: 0.012 }); for (const s of [-1, 1]) { c.box(LACA, 0.1, 0.2, 0.4, s * (w / 2 - 0.05), 0.7, zf + 0.02, { b: 0.02 }); } c.box(LACA, w, 0.04, 0.04, 0, 0.69, zf + 0.225, { b: 0.01 }); c.box(LACA, w - 0.16, 0.2, 0.03, 0, 0.72, zf + 0.03, { b: 0.006 }); c.box(LACA, w, 0.32, 0.3, 0, 0.67, zf - 0.13, { b: 0.01 });
    const T = w - 0.22, n = 52, t = T / n; c.box(MARFIL, T, 0.022, 0.155, 0, 0.715, zf + 0.125, B0); c.box(LISO(0x8E1F2C, 0.9), T, 0.012, 0.01, 0, 0.735, zf + 0.048, B0); veces(n - 1, (i) => { const x = -T / 2 + (i + 1) * t; c.box(M.negro, 0.0016, 0.001, 0.152, x, 0.7368, zf + 0.126, B0); if ([0, 2, 3, 5, 6].includes(i % 7)) c.box(LACA, t * 0.56, 0.014, 0.095, x, 0.737, zf + 0.097, { b: 0.003 }); });
    // el atril, con su partitura
    c.push(0, 0.99, zf - 0.22, 0, 1, -0.3); c.box(LACA, 0.78, 0.25, 0.014, 0, 0, 0, { b: 0.006 }); for (const s of [-1, 1]) { c.box(M.papel, 0.2, 0.27, 0.004, s * 0.105, 0.012, 0.012, B0); veces(5, (i) => c.box(M.negro, 0.16, 0.012, 0.001, s * 0.105, 0.05 + i * 0.045, 0.0165, B0)); } c.pop();
    // las patas, con sus ruedas, y la lira de los pedales
    for (const [x, z] of [[-w / 2 + 0.16, zf - 0.02], [w / 2 - 0.16, zf - 0.02], [-w * 0.2, zf - L * 0.82]]) { c.torno(LACA, [[0.045, 0.07], [0.05, 0.1], [0.04, 0.16], [0.062, 0.42], [0.075, 0.52], [0.06, 0.56], [0.08, 0.62], [0.08, 0.66]], x, 0, z, { seg: 12 }); c.cil(ORO, 0.034, 0.034, 0.03, x - 0.015, 0.035, z, { rz: -PI / 2, seg: 12, b: 0.004 }); c.cil(ORO, 0.03, 0.045, 0.03, x, 0.055, z, { seg: 12, b: 0.004 }); }
    for (const s of [-1, 1]) c.tubo(LACA, [[s * 0.07, 0.62, zf - 0.12], [s * 0.1, 0.4, zf - 0.12], [s * 0.05, 0.16, zf - 0.12]], 0.014, { n: 8, seg: 7 }); c.box(LACA, 0.24, 0.05, 0.12, 0, 0.11, zf - 0.11, { b: 0.012 }); veces(3, (i) => c.box(ORO, 0.026, 0.012, 0.12, (i - 1) * 0.065, 0.115, zf - 0.01, { b: 0.004 }));
  },
  // Un pentagrama ondulado con sus notas, de latón, para la pared. a.w: ancho
  pentagrama(c, a) {
    const w = a.w || 2.6, onda = (x) => Math.sin((x / w) * PI * 2.1 + 0.4) * 0.16; veces(5, (i) => c.tubo(ORO, Array.from({ length: 11 }, (_, j) => { const x = -w / 2 + (j * w) / 10; return [x, onda(x) + (i - 2) * 0.105 * (1.25 - (x / w + 0.5) * 0.5), 0.03]; }), 0.0075, { n: 26, seg: 4 }));
    for (const [f, q, pareja] of [[0.16, -1, 0.1], [0.4, 1, 0], [0.56, -0.5, 0.1], [0.82, 0.8, 0]]) { const n = (g, k) => { const x = -w / 2 + g * w, y = onda(x) + k * 0.1; c.push(x, y, 0.045, 0, 1, 0, 0.5); c.blando(ORO2, 0.13, 0.09, 0.03, 0, -0.045, 0, { e: 0.95, nu: 12, nv: 6 }); c.pop(); c.box(ORO2, 0.012, 0.36, 0.012, x + 0.055, y + 0.01, 0.045, B0); return [x + 0.055, y + 0.36]; }, A = n(f, q); if (pareja) { const Z = n(f + pareja, q + 0.4), d = Math.hypot(Z[0] - A[0], Z[1] - A[1]); c.push((A[0] + Z[0]) / 2, (A[1] + Z[1]) / 2, 0.045, 0, 1, 0, Math.atan2(Z[1] - A[1], Z[0] - A[0])); c.box(ORO2, d + 0.012, 0.045, 0.014, 0, -0.022, 0, B0); c.pop(); } else c.tubo(ORO2, [[A[0], A[1], 0.045], [A[0] + 0.07, A[1] - 0.08, 0.045], [A[0] + 0.06, A[1] - 0.18, 0.045]], 0.009, { n: 6, seg: 4 }); }
  },
  // Banqueta acolchada
  banqueta_piano(c) { for (const x of [-1, 1]) for (const z of [-1, 1]) c.torno(LACA, [[0.018, 0], [0.026, 0.1], [0.03, 0.4], [0.03, 0.42]], x * 0.3, 0, z * 0.13, { seg: 8 }); c.box(LACA, 0.72, 0.06, 0.36, 0, 0.38, 0, { b: 0.01 }); c.blando(mat(TERCIOPELO, 'tela', 0.9), 0.72, 0.1, 0.36, 0, 0.42, 0, { e: 0.3 }); veces(8, (i) => c.esf(ORO, 0.007, -0.25 + (i % 4) * 0.166, 0.515, i < 4 ? -0.07 : 0.07, { n: 3, seg: 6 })); },

  // ---------- La sala ----------
  // Mesita baja con su vela. a.puesta: cuántas copas
  mesita_vela(c, a) {
    const r = a.r || 0.34; c.torno(ORO2, [[0, 0], [0.2, 0], [0.19, 0.02], [0.05, 0.045], [0.026, 0.1], [0.024, 0.5], [0.08, 0.53], [0, 0.53]], 0, 0, 0, { seg: 16 }); c.cil(LACA, r, r, 0.028, 0, 0.53, 0, { seg: 28, b: 0.008 }); c.torno(ORO, [[r + 0.001, 0.536], [r + 0.005, 0.54], [r + 0.005, 0.55], [r + 0.001, 0.554]], 0, 0, 0, { seg: 28 });
    c.torno(BRILLA(0xE9793A, 0.62), [[0.03, 0], [0.036, 0.01], [0.042, 0.06], [0.038, 0.085], [0.036, 0.085], [0.038, 0.06], [0.03, 0.012]], 0, 0.558, 0, { seg: 12 }); c.cil(MARFIL, 0.026, 0.026, 0.035, 0, 0.562, 0, { seg: 10, b: 0.003 }); c.esf(LLAMA, 0.012, 0, 0.617, 0, { n: 5, seg: 7, ay: 1.9 });
    veces(a.puesta ?? 2, (i) => { const g = (a.k || 0) + i * 2.4; copa(c, Math.cos(g) * r * 0.6, 0.558, Math.sin(g) * r * 0.6, (a.k || 0) + i); });
  },
  // Butaca baja de terciopelo, con el respaldo en media luna. a.c: color
  butaca_club(c, a) {
    const t = mat(a.c || TERCIOPELO, 'tela', 0.88), n = 9; for (const x of [-1, 1]) for (const z of [-1, 1]) c.torno(ORO, [[0.011, 0], [0.02, 0.15], [0.02, 0.16]], x * 0.23, 0, z * 0.2, { seg: 8 }); c.box(t, 0.6, 0.14, 0.54, 0, 0.15, 0.02, { b: 0.05 }); c.blando(t, 0.54, 0.16, 0.52, 0, 0.27, 0.04, { e: 0.32 });
    veces(n, (i) => { const g = -PI * 0.08 + (i / (n - 1)) * PI * 1.16, x = Math.cos(g) * 0.31, z = -Math.sin(g) * 0.28 + 0.02, h = 0.34 + 0.12 * Math.max(0, Math.sin(g)); c.push(x, 0.24, z, g - PI / 2 + PI); c.blando(t, 0.15, h, 0.09, 0, 0, 0, { e: 0.55, nu: 8, nv: 6 }); c.pop(); });
  },
  // Taburete alto con respaldo
  taburete_club(c, a) { const t = mat(a.c || TERCIOPELO, 'tela', 0.88); c.torno(ORO2, [[0, 0], [0.21, 0], [0.2, 0.02], [0.05, 0.05], [0.024, 0.1], [0.024, 0.7], [0.07, 0.72], [0, 0.72]], 0, 0, 0, { seg: 18 }); c.aro(ORO, 0.16, 0.011, 0, 0.27, 0, { rx: PI / 2, n: 20 }); for (const s of [-1, 1]) c.box(ORO, 0.32, 0.012, 0.012, 0, 0.264, 0, { b: 0, ry: s * PI / 4 }); c.blando(t, 0.38, 0.12, 0.38, 0, 0.71, 0, { e: 0.7, nu: 16, nv: 6 }); veces(5, (i) => { const g = PI * 0.22 + (i / 4) * PI * 0.56; c.push(Math.cos(g) * 0.18, 0.79, -Math.sin(g) * 0.18, g + PI / 2); c.blando(t, 0.12, 0.2, 0.05, 0, 0, 0, { e: 0.5, nu: 10, nv: 5 }); c.pop(); }); },
  // La barra del bar. a.w: largo · a.c: color del frente, de cuarterones acolchados
  barra_club(c, a) {
    const w = a.w || 4, h = 1.1, t = mat(a.c || PETROLEO, 'tela', 0.85), n = Math.round(w / 0.42), p = (w - 0.16) / n; c.box(LACA, w, 0.12, 0.4, 0, 0, -0.06, B0); c.box(LACA, w, h - 0.17, 0.42, 0, 0.12, -0.06, { b: 0.008 }); veces(n, (i) => { c.blando(t, p - 0.02, 0.72, 0.07, -w / 2 + 0.08 + p * (i + 0.5), 0.2, 0.155, { e: 0.22, nu: 12, nv: 6 }); if (i) c.box(ORO, 0.012, 0.72, 0.02, -w / 2 + 0.08 + p * i, 0.2, 0.17, B0); });
    c.box(ORO, w, 0.014, 0.02, 0, 0.935, 0.16, B0); c.box(NEON, w - 0.06, 0.014, 0.012, 0, h - 0.085, 0.2, B0); c.box(LACA, w + 0.1, 0.05, 0.64, 0, h - 0.05, 0, { b: 0.014 }); c.box(ORO, w + 0.1, 0.01, 0.006, 0, h - 0.03, 0.32, B0); c.tubo(ORO, [[-w / 2 + 0.04, 0.2, 0.34], [0, 0.2, 0.34], [w / 2 - 0.04, 0.2, 0.34]], 0.02, { n: 1, seg: 9 }); const m = Math.max(2, Math.round(w / 1.1)); veces(m + 1, (i) => c.box(ORO, 0.026, 0.026, 0.2, -w / 2 + 0.1 + ((w - 0.2) * i) / m, 0.187, 0.25, B0));
  },
  // Gramola de las de antes, con sus tubos de colores
  gramola(c) {
    const arco = (w, h, m = 0) => [[-w / 2 + m, m], [w / 2 - m, m], ...Array.from({ length: 13 }, (_, i) => { const g = (i / 12) * PI; return [Math.cos(g) * (w / 2 - m), h - w / 2 + Math.sin(g) * (w / 2 - m)]; })], W = 0.84, H = 1.46, tubo = (r, col, z) => c.tubo(BRILLA(col), [[-r, 0.16, z], [-r, 0.6, z], ...Array.from({ length: 9 }, (_, i) => { const g = PI - (i / 8) * PI; return [Math.cos(g) * r, H - W / 2 + Math.sin(g) * r, z]; }), [r, 0.6, z], [r, 0.16, z]], 0.024, { n: 40, seg: 7 });
    c.tabla(M.caoba, arco(W, H), 0.5, 0, 0, -0.02, { b: 0.02 }); c.tabla(ORO2, arco(W, H, 0.1), 0.05, 0, 0, 0.235, { b: 0.01 }); tubo(W / 2 - 0.035, 0xFF9A4A, 0.235); tubo(W / 2 - 0.085, 0x58D2B0, 0.25); c.box(LACA, W + 0.04, 0.14, 0.56, 0, 0, 0, { b: 0.02 });
    c.tabla(BRILLA(0xFFE9BE, 0.6), arco(0.56, 0.5), 0.02, 0, 0.86, 0.262, B0); veces(3, (i) => { c.cil(LACA, 0.1, 0.1, 0.008, -0.13 + i * 0.13, 1.06 + (i % 2) * 0.07, 0.275, { rx: PI / 2, seg: 22, b: 0 }); c.cil(LISO([0xC23A2C, 0xE0B03C, 0x2F7A66][i], 0.6), 0.034, 0.034, 0.01, -0.13 + i * 0.13, 1.06 + (i % 2) * 0.07, 0.276, { rx: PI / 2, seg: 14, b: 0 }); });
    c.box(BRILLA(0xF6EBCB, 0.55), 0.52, 0.14, 0.02, 0, 0.68, 0.27, { b: 0.004 }); veces(12, (i) => { c.box(M.negro, 0.062, 0.006, 0.002, -0.21 + (i % 6) * 0.084, 0.775 - Math.floor(i / 6) * 0.04, 0.281, B0); }); veces(8, (i) => c.box(i % 2 ? MARFIL : LISO(0xB8332A, 0.3), 0.05, 0.026, 0.03, -0.21 + i * 0.06, 0.635, 0.272, { b: 0.006 }));
    veces(9, (i) => c.box(ORO, 0.02, 0.4, 0.016, -0.24 + i * 0.06, 0.18, 0.264, { b: 0.004 })); c.box(mat(TERCIOPELO, 'tela', 0.95), 0.54, 0.4, 0.01, 0, 0.18, 0.255, B0); c.box(ORO, 0.56, 0.03, 0.03, 0, 0.59, 0.265, { b: 0.008 });
  },
  // Micrófono de los antiguos, en su pie
  microfono(c, a) {
    const h = a.h || 1.42; c.torno(LACA, [[0, 0], [0.17, 0], [0.17, 0.014], [0.04, 0.034], [0, 0.036]], 0, 0, 0, { seg: 24 }); c.torno(ORO, [[0.171, 0.002], [0.175, 0.006], [0.171, 0.012]], 0, 0, 0, { seg: 24 }); c.cil(CROMO, 0.013, 0.013, h * 0.6, 0, 0.03, 0, { seg: 10, b: 0 }); c.cil(CROMO, 0.02, 0.02, 0.05, 0, h * 0.58, 0, { seg: 10 }); c.cil(CROMO, 0.009, 0.009, h * 0.4, 0, h * 0.6, 0, { seg: 8, b: 0 });
    c.push(0, h + 0.05, 0.01, 0, 1, -0.22); c.blando(CROMO, 0.068, 0.12, 0.06, 0, -0.06, 0, { e: 0.55, nu: 18, nv: 10 }); c.blando(M.negro, 0.058, 0.1, 0.064, 0, -0.05, 0, { e: 0.55, nu: 16, nv: 8 }); veces(5, (i) => c.box(CROMO, 0.005, 0.1, 0.07, -0.022 + i * 0.011, -0.05, 0, { b: 0.002 })); c.box(CROMO, 0.07, 0.01, 0.068, 0, -0.005, 0, { b: 0.003 }); c.pop(); c.tubo(M.negro, [[0.014, h * 0.7, 0], [0.05, h * 0.3, 0.03], [0.09, 0.02, 0.05], [0.35, 0.01, -0.1], [0.6, 0.01, -0.5]], 0.005, { n: 24, seg: 5 });
  },
  // Altavoz de cuña, en el suelo del escenario
  monitor_suelo(c) { c.push(0, 0, 0, 0, 1, 0); c.tabla(M.negro, [[-0.2, 0], [0.2, 0], [0.06, 0.3], [-0.2, 0.34]], 0.5, 0, 0, 0, { ry: PI / 2 * -1, b: 0.01 }); c.pop(); },
  // Escenario pequeño, redondeado por delante y con su hilera de bombillas. a.w: ancho · a.d: fondo · a.h: alto
  escenario(c, a) {
    const w = a.w || 3.2, d = a.d || 1.8, h = a.h || 0.2, P = [[-w / 2, 0], ...Array.from({ length: 17 }, (_, i) => { const u = -1 + i / 8; return [(u * w) / 2, d - 0.55 * Math.abs(u) ** 2.4]; }), [w / 2, 0]].reverse(), plano = (m, L, g, y, o = {}) => { c.push(0, y + g / 2, -d / 2, 0, 1, PI / 2); c.tabla(m, L, g, 0, 0, 0, { b: 0, ...o }); c.pop(); };
    plano(LACA, P, h - 0.03, 0); plano(madera(0x8E5A34, 0.3), P, 0.03, h - 0.03, { b: 0.008 }); veces(17, (i) => { const u = -1 + i / 8, x = (u * w * 0.985) / 2, z = -d / 2 + d - 0.55 * Math.abs(u) ** 2.4; c.esf(NEON, 0.02, x, h * 0.52, z + 0.008, { n: 5, seg: 8 }); }); c.tubo(ORO, Array.from({ length: 17 }, (_, i) => { const u = -1 + i / 8; return [(u * w) / 2, h - 0.034, -d / 2 + d - 0.55 * Math.abs(u) ** 2.4 + 0.004]; }), 0.008, { n: 40, seg: 5 });
  },
  // Coctelera, cubitera con su botella y un frutero: lo de encima de la barra
  cocteles(c) { c.torno(CROMO, [[0, 0], [0.04, 0], [0.048, 0.14], [0.044, 0.16], [0.03, 0.2], [0.022, 0.21], [0.022, 0.24], [0, 0.245]], -0.2, 0, 0, { seg: 16 }); c.torno(CROMO, [[0, 0], [0.07, 0], [0.095, 0.17], [0.1, 0.17], [0.09, 0.165], [0.066, 0.01]], 0.02, 0, 0, { seg: 18 }); c.push(0.02, 0.06, 0, 0, 1, 0.2, 0.18); c.torno(LISO(0x1F4028, 0.12), [[0, 0], [0.04, 0], [0.04, 0.17], [0.014, 0.23], [0.014, 0.28], [0, 0.28]], 0, 0, 0, { seg: 12 }); c.cil(ORO, 0.016, 0.017, 0.06, 0, 0.23, 0, { seg: 10 }); c.pop(); veces(3, (i) => copa(c, 0.2 + i * 0.1, 0, (i % 2) * 0.06, i + 1)); },
  // Lámpara de pie con pantalla
  lampara_club(c) { c.torno(ORO2, [[0, 0], [0.15, 0], [0.15, 0.02], [0.03, 0.05], [0.014, 0.1], [0.014, 1.5], [0, 1.5]], 0, 0, 0, { seg: 18 }); c.torno(mat(0xE9B86A, 'tela', 0.9, 0, 0.75), [[0.24, 1.28], [0.16, 1.62]], 0, 0, 0, { seg: 24 }); c.torno(mat(0xFFE3AE, 'tela', 0.9, 0, 0.85), [[0.156, 1.62], [0.236, 1.28]], 0, 0, 0, { seg: 24 }); c.torno(ORO, [[0.242, 1.275], [0.246, 1.29], [0.24, 1.3]], 0, 0, 0, { seg: 24 }); },
});
// Copa de tallo, de vino, de cava o de martini
const LICOR = [0x6E1A2A, 0xE8C15A, 0xF3E3B0, 0xD9663A];
function copa(c, x, y, z, k) { const v = LISO(0xB4C4C8, 0.04, 0.25), q = LISO(LICOR[k % 4], 0.1); if (k % 3 === 2) { c.torno(v, [[0, 0], [0.034, 0], [0.004, 0.008], [0.004, 0.09], [0.052, 0.14]], x, y, z, { seg: 12 }); c.torno(q, [[0, 0.094], [0.036, 0.126], [0, 0.126]], x, y, z, { seg: 12 }); } else { const r = k % 3 ? 0.021 : 0.034, h = k % 3 ? 0.13 : 0.09; c.torno(v, [[0, 0], [0.034, 0], [0.004, 0.008], [0.004, 0.08], [r * 0.7, 0.09], [r, 0.12], [r * 0.86, 0.08 + h]], x, y, z, { seg: 12 }); c.torno(q, [[0, 0.086], [r * 0.68, 0.092], [r * 0.95, 0.12], [r * 0.93, 0.08 + h * 0.55], [0, 0.08 + h * 0.55]], x, y, z, { seg: 12 }); } }

// ---------- Láminas ----------
const css = (n) => '#' + n.toString(16).padStart(6, '0'), FUENTE = 'Fraunces,Georgia,serif';
function letra(g, s, x, y, h, col, { ancho = 1e9, peso = 600, cursiva = false, luz = 0 } = {}) { g.save(); g.font = `${cursiva ? 'italic ' : ''}${peso} ${h}px ${FUENTE}`; const w = g.measureText(s).width; if (w > ancho) g.font = `${cursiva ? 'italic ' : ''}${peso} ${(h * ancho) / w}px ${FUENTE}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; if (luz) { g.shadowColor = luz; for (const b of [h * 0.5, h * 0.2]) { g.shadowBlur = b; g.fillText(s, x, y); } g.shadowBlur = 0; } g.fillText(s, x, y); g.restore(); }
const nota = (g, x, y, s, col) => { g.save(); g.translate(x, y); g.fillStyle = col; for (const [a, b] of [[-0.3, 0.06], [0.3, 0]]) { g.beginPath(); g.ellipse(a * s, b * s, 0.17 * s, 0.125 * s, -0.35, 0, 7); g.fill(); g.fillRect((a + 0.12) * s, (b - 0.82) * s, 0.055 * s, 0.82 * s); } g.beginPath(); g.moveTo(-0.18 * s, -0.76 * s); g.lineTo(0.475 * s, -0.82 * s); g.lineTo(0.475 * s, -0.66 * s); g.lineTo(-0.18 * s, -0.6 * s); g.fill(); g.restore(); };
const cola = (g, x, y, w, h, col) => { g.save(); g.translate(x, y); g.fillStyle = col; const P = silueta(1, 1); g.beginPath(); P.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo']((b - 0.5) * w, a * h)); g.fill(); g.restore(); };
Object.assign(DIBUJOS, {
  // El nombre del local, de neón sobre laca. o.txt
  neon(g, w, h, o) { g.fillStyle = '#0E1013'; g.fillRect(0, 0, w, h); const q = g.createRadialGradient(w / 2, h * 0.5, 0, w / 2, h * 0.5, w * 0.5); q.addColorStop(0, 'rgba(255,170,90,.2)'); q.addColorStop(1, 'rgba(255,170,90,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); letra(g, o.txt, w * 0.5, h * 0.44, h * 0.5, '#FFE9C4', { ancho: w * 0.8, cursiva: true, luz: '#FF9A3C' }); g.save(); g.strokeStyle = '#7FF0DA'; g.shadowColor = '#2FD0B8'; g.shadowBlur = h * 0.09; g.lineWidth = Math.max(2, h * 0.018); g.beginPath(); g.moveTo(w * 0.2, h * 0.8); g.bezierCurveTo(w * 0.4, h * 0.7, w * 0.6, h * 0.9, w * 0.8, h * 0.78); g.stroke(); g.stroke(); g.restore(); },
  // Carteles de la casa. o.k: cuál
  cartel_club(g, w, h, o) {
    const k = (o.k || 0) % 4, [f, a, b] = [[0x16323A, 0xE9B45A, 0xF4EAD2], [0x7A2330, 0xF2C879, 0xF8EFDC], [0xE9D9B2, 0x1D2A3A, 0xB23A34], [0x1C1F33, 0xF0D9A0, 0xD9663A]][k].map(css), r = w / 100; g.fillStyle = f; g.fillRect(0, 0, w, h); g.strokeStyle = a; g.lineWidth = r * 1.1; g.strokeRect(r * 5, r * 5, w - r * 10, h - r * 10);
    if (k === 0) { g.fillStyle = b; g.beginPath(); g.arc(w * 0.62, h * 0.32, r * 21, 0, 7); g.fill(); cola(g, w * 0.5, h * 0.52, w * 0.66, h * 0.2, a); g.fillStyle = f; for (let i = 0; i < 9; i++) g.fillRect(w * 0.17, h * 0.425 + i * h * 0.0215, r * 7, h * 0.006); nota(g, w * 0.3, h * 0.27, r * 17, a); letra(g, 'PIANO', w / 2, h * 0.74, r * 19, b, { ancho: w * 0.8, peso: 700 }); letra(g, 'todas las noches', w / 2, h * 0.86, r * 9.5, a, { ancho: w * 0.76, cursiva: true }); }
    if (k === 1) { g.save(); g.translate(w / 2, h * 0.4); for (let i = 0; i < 24; i++) { g.rotate(PI / 12); g.fillStyle = i % 2 ? a : css(0x8E2F3C); g.beginPath(); g.moveTo(0, 0); g.lineTo(-r * 5, -r * 62); g.lineTo(r * 5, -r * 62); g.fill(); } g.restore(); g.fillStyle = f; g.fillRect(0, h * 0.66, w, h * 0.34); g.strokeRect(r * 5, r * 5, w - r * 10, h - r * 10); g.fillStyle = b; g.beginPath(); g.ellipse(w / 2, h * 0.34, r * 11, r * 15, 0, 0, 7); g.fill(); g.fillStyle = f; for (let i = -2; i < 3; i++) g.fillRect(w / 2 + i * r * 4 - r * 0.7, h * 0.34 - r * 13, r * 1.4, r * 26); g.fillStyle = b; g.fillRect(w / 2 - r * 12, h * 0.34 - r * 1.5, r * 24, r * 3); g.fillRect(w / 2 - r * 1.4, h * 0.34 + r * 14, r * 2.8, h * 0.24); letra(g, 'BOLEROS', w / 2, h * 0.76, r * 17, b, { ancho: w * 0.8, peso: 700 }); letra(g, 'y lo que usted pida', w / 2, h * 0.87, r * 9, a, { ancho: w * 0.76, cursiva: true }); }
    if (k === 2) { g.strokeStyle = a; g.lineWidth = r * 0.8; for (let i = 0; i < 5; i++) { g.beginPath(); for (let x = 0; x <= 30; x++) g[x ? 'lineTo' : 'moveTo'](w * (0.1 + x * 0.0267), h * (0.26 + i * 0.045) + Math.sin(x * 0.32) * h * 0.035); g.stroke(); } [[0.24, 0.42, b], [0.46, 0.33, a], [0.68, 0.45, b], [0.84, 0.3, a]].forEach(([x, y, q], i) => nota(g, w * x, h * y, r * (15 + (i % 2) * 5), q)); letra(g, 'NOCTURNOS', w / 2, h * 0.68, r * 15, a, { ancho: w * 0.8, peso: 700 }); letra(g, 'de Chopin a esta parte', w / 2, h * 0.79, r * 8.6, b, { ancho: w * 0.76, cursiva: true }); }
    if (k === 3) { g.fillStyle = a; g.beginPath(); g.moveTo(w * 0.27, h * 0.2); g.lineTo(w * 0.73, h * 0.2); g.lineTo(w * 0.52, h * 0.42); g.lineTo(w * 0.52, h * 0.58); g.lineTo(w * 0.64, h * 0.61); g.lineTo(w * 0.36, h * 0.61); g.lineTo(w * 0.48, h * 0.58); g.lineTo(w * 0.48, h * 0.42); g.fill(); g.fillStyle = f; g.beginPath(); g.moveTo(w * 0.33, h * 0.22); g.lineTo(w * 0.67, h * 0.22); g.lineTo(w * 0.62, h * 0.275); g.lineTo(w * 0.38, h * 0.275); g.fill(); nota(g, w * 0.5, h * 0.29, r * 13, b); letra(g, 'LA PENÚLTIMA', w / 2, h * 0.72, r * 13, a, { ancho: w * 0.8, peso: 700 }); letra(g, 'invita la casa', w / 2, h * 0.83, r * 9, b, { ancho: w * 0.76, cursiva: true }); }
  },
});
