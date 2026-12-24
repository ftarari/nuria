// Cuarta tanda de modelos: tres iglesias más y un convento (v6.7), para que no haya dos iguales, y el cine (v7.0).
// Las medidas son las de pueblo-modelos2.js: una casilla mide 0,5, el edificio va centrado en el origen y la fachada mira a +Z.
import { MODELS, PAL, cypress, bush, orange } from './pueblo-modelos.js';
import { sign, person } from './pueblo-modelos2.js';
import { cruz } from './pueblo-modelos3.js';

const PI = Math.PI, NO = { noao: true }, SE = { noao: true, keep: true };
const HUECO = 0x2E2C2A, LADRILLO = 0xB47A5E, LADRILLO2 = 0x955C42, ALMAGRA = 0x9A4632;

// ---------- Piezas ----------
// Paño de pared con un arco abierto, visto por los dos lados: ocupa w a lo ancho, arranca en y0 y llega hasta y1. punta: apuntado
function arco(b, x, z, w, y0, y1, g, col, punta = false) {
  if (b.lite > 1) { b.box(w, (y1 - y0) * 0.5, g, x, (y0 + y1) / 2, z, col, NO); return; }
  const n = b.lite ? 4 : b.fino ? 14 : 8, r = w / 2, P = [];
  for (let i = 0; i <= n; i++) {
    const u = -1 + (2 * i) / n; if (!punta) { const a = (i / n) * PI; P.push([x - Math.cos(a) * r, y0 + Math.sin(a) * r]); continue; }
    P.push([x + u * r, y0 + Math.sqrt(Math.max(0, 2.25 - (Math.abs(u) + 0.5) ** 2)) * r]); // dos arcos que se cortan arriba
  }
  for (let i = 0; i < n; i++) {
    const [x0, h0] = P[i], [x1, h1] = P[i + 1], c = [x, (y0 + y1) / 2, z];
    for (const s of [-1, 1]) b.quad([x0, h0, z + (s * g) / 2], [x1, h1, z + (s * g) / 2], [x1, y1, z + (s * g) / 2], [x0, y1, z + (s * g) / 2], col, c, NO);
    b.quad([x0, h0, z + g / 2], [x1, h1, z + g / 2], [x1, h1, z - g / 2], [x0, h0, z - g / 2], col, [x, y1 + 1, z], NO);
  }
}
// Vano cegado en un muro que mira a +Z: puerta o ventana con arco apuntado, plano
function ojiva(b, x, y, z, w, h, col, o = NO) {
  const n = b.lite ? 4 : b.fino ? 12 : 8, r = w / 2, c = [x, y + h / 2, z - 1], q = (u) => [x + u * r, y + h + Math.sqrt(Math.max(0, 2.25 - (Math.abs(u) + 0.5) ** 2)) * r, z];
  b.quad([x - r, y, z], [x + r, y, z], [x + r, y + h, z], [x - r, y + h, z], col, c, o); for (let i = 0; i < n; i++) b.tri(q(-1 + (2 * i) / n), q(-1 + (2 * (i + 1)) / n), [x, y + h, z], col, c, o);
}
// Una campana con su yugo de madera, colgada en un hueco de ancho a. chata: pegada al muro
const campana = (b, x, y, z, a, chata = 1) => { b.cyl(a * 0.17, a * 0.33, a * 0.44, 8, x, y, z, PAL.bronce, { sz: chata, noao: true }); b.cbox(a * 0.62, a * 0.16, a * 0.2 * chata, x, y + a * 0.52, z, PAL.madera2, NO); };
// Los huecos de las campanas en las cuatro caras de una torre de lado w
function campanas(b, x, y, z, w, a, h, n = 1, marco = 0, punta = false) {
  for (let i = 0; i < 4; i++) {
    b.push(x, 0, z, (i * PI) / 2);
    for (let k = 0; k < n; k++) {
      const X = (k - (n - 1) / 2) * a * 1.75, f = w / 2; if (marco) b.box(a + 0.036, h + a * 0.75 + 0.02, 0.008, X, y - 0.012, f, marco, NO);
      if (punta) ojiva(b, X, y, f + 0.008, a, h, HUECO); else { b.box(a, h, 0.02, X, y, f - 0.003, HUECO, SE); b.cyl(a / 2, a / 2, 0.02, 10, X, y + h, f - 0.003, HUECO, { rx: PI / 2, center: true, t0: -PI / 2, tl: PI, noao: true, keep: true }); }
      campana(b, X, y + h * 0.5, f + 0.004, a, 0.5);
    }
    b.pop();
  }
}
// Tambor de ocho lados, con una cara mirando a +Z
function ochavo(b, x, y, z, r, h, col, tapa = false) {
  const p = (i, s) => { const a = ((i + 0.5) * PI) / 4; return [x + Math.sin(a) * r, y + s * h, z + Math.cos(a) * r]; }, c = [x, y + h / 2, z];
  for (let i = 0; i < 8; i++) { b.quad(p(i, 0), p(i + 1, 0), p(i + 1, 1), p(i, 1), col, c); if (tapa) b.tri(p(i, 1), p(i + 1, 1), [x, y + h, z], col, c); }
}
// Pedestales con bola en las esquinas de lo alto de una torre
const bolas = (b, x, y, z, m, r, col) => { for (const s of [-1, 1]) for (const k of [-1, 1]) { b.box(r * 1.5, r * 1.6, r * 1.5, x + s * m, y, z + k * m, col, NO); b.ico(r, x + s * m, y + r * 2.4, z + k * m, col, NO); } };
// Cúpula de gajos de dos colores
function cupula(b, x, y, z, r, h, c1, c2, n = 16) {
  const m = b.lite ? 3 : 6; if (b.lite) n = 8; const p = (i, j) => { const a = (i / n) * 2 * PI, k = (j / m) * (PI / 2); return [x + Math.cos(a) * Math.cos(k) * r, y + Math.sin(k) * h, z + Math.sin(a) * Math.cos(k) * r]; };
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) b.quad(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), i % 2 ? c2 : c1, [x, y, z], NO);
}
// Espadaña: un muro con sus campanas a la vista, dos abajo y una arriba, rematado en frontón
function espadana(b, x, y, z, w, col, filo) {
  const g = 0.075, a = w * 0.25, m = (w - 2 * a) / 3, h1 = a * 1.55, h2 = a * 1.3, w2 = w * 0.5, y1 = y + 0.05, t1 = y1 + h1 + a * 0.75, y2 = t1 + 0.03, t2 = y2 + h2 + a * 0.75;
  b.box(w, 0.05, g, x, y, z, col); for (const k of [-1, 0, 1]) b.box(m, h1 + 0.001, g, x + k * (a + m), y1, z, col, NO);
  for (const s of [-1, 1]) { const X = x + (s * (a + m)) / 2; arco(b, X, z, a, y1 + h1 - a / 2, t1, g, col); campana(b, X, y1 + h1 * 0.55, z, a); }
  for (const k of [-1, 0, 1]) b.box(m, t1 - y1 - h1, g, x + k * (a + m), y1 + h1, z, col, NO);
  b.box(w + 0.03, 0.03, g + 0.03, x, t1, z, filo, SE); for (const s of [-1, 1]) { b.box((w2 - a) / 2, t2 - y2, g, x + (s * (w2 + a)) / 4, y2, z, col, NO); b.ico(0.02, x + s * (w / 2 - 0.03), y2 + 0.045, z, filo, NO); b.box(0.028, 0.03, 0.028, x + s * (w / 2 - 0.03), y2, z, filo, NO); }
  arco(b, x, z, a, y2 + h2 - a / 2, t2, g, col); campana(b, x, y2 + h2 * 0.5, z, a);
  b.box(w2 + 0.03, 0.022, g + 0.03, x, t2, z, filo, SE); const f = t2 + 0.022, q = w2 / 2 + 0.01; for (const s of [-1, 1]) { b.tri([x - q, f, z + (s * g) / 2], [x + q, f, z + (s * g) / 2], [x, f + 0.085, z + (s * g) / 2], col, [x, f, z], NO); b.slab([[x + s * (q + 0.012), f, z + g / 2 + 0.012], [x, f + 0.105, z + g / 2 + 0.012], [x, f + 0.105, z - g / 2 - 0.012], [x + s * (q + 0.012), f, z - g / 2 - 0.012]], 0.018, filo, NO); }
  cruz(b, x, f + 0.1, z, 0.12, PAL.forja, 0.012); return f;
}
const oculo = (b, x, y, z, r, col) => { b.cyl(r * 1.3, r * 1.3, 0.012, 14, x, y, z + 0.002, col, { rx: PI / 2, center: true, noao: true }); b.cyl(r, r, 0.014, 14, x, y, z + 0.006, 0, { rx: PI / 2, center: true, glow: true }); };
// Una monja, de hábito y velo negros y toca blanca, con las manos juntas
const monja = (b, x, z, ry = 0) => {
  if (b.lite) return; const N = 0x35302E, V = 0x262324; b.push(x, 0.012, z, ry);
  b.cyl(0.0185, 0.031, 0.108, 10, 0, 0, 0, N, NO); b.ico(0.0215, 0, 0.107, 0, N, { sy: 0.62, sz: 0.72, noao: true }); b.cbox(0.016, 0.085, 0.004, 0, 0.055, 0.0255, 0x4A423E, { rx: -0.11, noao: true });
  for (const s of [-1, 1]) { b.cbox(0.0125, 0.04, 0.014, s * 0.0225, 0.092, 0.003, N, { rx: -0.3, rz: s * 0.16, noao: true }); b.cbox(0.012, 0.012, 0.03, s * 0.0135, 0.074, 0.02, N, { ry: -s * 0.55, noao: true }); } b.ico(0.0065, 0, 0.074, 0.033, 0xE7B98F, NO);
  b.ico(0.0155, 0, 0.137, 0.001, PAL.blanco, { sy: 1.12, noao: true }); b.ico(0.0125, 0, 0.1385, 0.0055, 0xE7B98F, { sy: 1.12, noao: true }); b.cbox(0.03, 0.016, 0.012, 0, 0.116, 0.009, PAL.blanco, { rx: 0.35, noao: true });
  b.ico(0.0178, 0, 0.1425, -0.0045, V, NO); b.cyl(0.0165, 0.0235, 0.046, 10, 0, 0.096, -0.0085, V, { sz: 0.72, noao: true }); b.pop();
};

// ---------- Iglesia mudéjar (4 × 5): de ladrillo, con la torre en la fachada y un pórtico de arcos a un lado ----------
MODELS.mudejar = (b, { v = 0 } = {}) => {
  const L = [LADRILLO, 0xC79A62][v % 2], L2 = [LADRILLO2, 0xA67A48][v % 2], AZ = [0x3F7D74, 0x3E6E9C][v % 2], CAJA = [0xCDB78F, 0xE6DCC6][v % 2], x = -0.2, w = 0.86, h = 0.84, z0 = -0.86, z1 = 0.56, d = z1 - z0, z = (z0 + z1) / 2;
  b.plate(1.96, 2.46, PAL.piedra, { y: 0.015, n: 8, m: 10, jit: 0.05 });
  // la nave, encalada, con las esquinas y el alero de ladrillo
  b.box(w, h, d, x, 0, z, PAL.cal); b.box(w + 0.012, 0.09, d + 0.012, x, 0, z, L, NO); b.box(w + 0.024, 0.05, d + 0.024, x, h - 0.05, z, L, SE); b.box(w + 0.044, 0.018, d + 0.044, x, h - 0.018, z, L2, NO);
  b.gable(d, w, 0.33, x, h, z, { ry: PI / 2 });
  b.cyl(0.34, 0.34, h - 0.06, 8, x, 0, z0, PAL.cal, { sz: 0.8 }); b.cyl(0.35, 0.35, 0.05, 8, x, h - 0.11, z0, L, { sz: 0.8, noao: true }); b.cone(0.4, 0.24, 8, x, h - 0.06, z0, PAL.teja, { sz: 0.8, noao: true });
  for (const zz of [-0.7, -0.3, 0.1]) { b.box(0.075, 0.6, 0.1, x - w / 2 - 0.03, 0, zz, L); b.box(0.09, 0.02, 0.115, x - w / 2 - 0.03, 0.6, zz, L2, NO); }
  b.push(x - w / 2, 0, z, -PI / 2); for (const k of [-0.35, 0.05, 0.45]) { b.box(0.12, 0.27, 0.01, k, 0.4, 0, L, NO); ojiva(b, k, 0.43, 0.012, 0.055, 0.15, 0, { glow: true }); } b.pop();
  // el pórtico, sobre gradas: tres arcos apuntados con su alfiz
  const px = x + w / 2, pw = 0.42, pd = 0.96, pz = 0.02, a = pd / 3;
  b.box(pw + 0.12, 0.022, pd + 0.16, px + pw / 2 + 0.02, 0.015, pz, PAL.piedra2, NO); b.box(pw + 0.05, 0.022, pd + 0.07, px + pw / 2, 0.037, pz, PAL.piedra, NO);
  b.push(px, 0, pz, PI / 2); b.box(0.36, 0.5, 0.02, 0, 0.05, 0.005, PAL.piedra); for (const s of [-1, 1]) { b.box(0.045, 0.4, 0.035, s * 0.135, 0.05, 0.01, PAL.piedra2, NO); b.slab([[s * 0.19, 0.47, 0.04], [s * 0.05, 0.54, 0.04], [s * 0.05, 0.54, 0], [s * 0.19, 0.47, 0]], 0.022, PAL.piedra2, NO); } b.box(0.36, 0.025, 0.04, 0, 0.445, 0.01, PAL.piedra2, NO); b.push(0, 0.055, 0); b.door(0, 0.018, 0.17, 0.26, PAL.madera, { arch: true }); b.pop();
  b.push(0, 0, pw); for (let i = 0; i < 3; i++) { const X = -pd / 2 + a * (i + 0.5); arco(b, X, 0, a - 0.05, 0.31, 0.56, 0.06, L, true); for (const s of [-1, 1]) b.box(0.025, 0.25, 0.06, X + s * (a / 2 - 0.0125), 0.31, 0, L, NO); if (!b.lite) { b.cbox(a - 0.045, 0.014, 0.012, X, 0.535, 0.034, L2, NO); for (const s of [-1, 1]) b.cbox(0.012, 0.22, 0.012, X + s * (a / 2 - 0.028), 0.425, 0.034, L2, NO); } }
  for (let i = 0; i < 4; i++) { const X = -pd / 2 + a * i; b.cyl(0.032, 0.032, 0.25, 8, X, 0.055, 0, L, NO); b.box(0.08, 0.02, 0.08, X, 0.295, 0, L2, NO); b.box(0.08, 0.02, 0.08, X, 0.055, 0, L2, NO); } b.pop();
  for (const s of [-1, 1]) { b.push((s * pd) / 2, 0, pw / 2, PI / 2); arco(b, 0, 0, pw - 0.06, 0.31, 0.62, 0.05, L, true); b.pop(); }
  b.lean(pd + 0.06, pw + 0.03, 0.7, 0.56, 0, pw / 2 + 0.01, { ov: 0.045 }); b.pop();
  // la torre, de tres cuerpos, a los pies
  const T = 0.54, tz = z1 + T / 2 - 0.1, fz = tz + T / 2;
  b.box(T, 1.1, T, x, 0, tz, CAJA); b.box(T + 0.03, 0.12, T + 0.03, x, 0, tz, PAL.piedra2, NO); b.box(T + 0.035, 0.03, T + 0.035, x, 1.09, tz, L2, SE);
  for (const s of [-1, 1]) for (const k of [-1, 1]) b.box(0.1, 0.97, 0.1, x + s * (T / 2 - 0.044), 0.12, tz + k * (T / 2 - 0.044), L, NO); for (const y of [0.3, 0.5, 0.7, 0.9]) b.box(T + 0.01, 0.035, T + 0.01, x, y, tz, L, SE); // cajones de piedra entre hiladas de ladrillo
  b.push(x, 0, fz); for (const [q, c, g] of [[0.35, PAL.piedra2, 0.012], [0.29, PAL.piedra, 0.018], [0.235, PAL.piedra2, 0.024]]) { b.box(q, 0.3, g, 0, 0, 0, c, NO); ojiva(b, 0, 0.01, g + 0.007, q, 0.29, c); } ojiva(b, 0, 0.01, 0.034, 0.18, 0.28, PAL.madera); b.cbox(0.008, 0.36, 0.01, 0, 0.19, 0.034, 0x4A3220, NO);
  b.box(0.42, 0.56, 0.008, 0, 0.1, 0.005, L, NO); for (const [X, Y, W, H] of [[0, 0.655, 0.43, 0.02], [-0.205, 0.36, 0.02, 0.6], [0.205, 0.36, 0.02, 0.6]]) b.cbox(W, H, 0.022, X, Y, 0.008, L2, SE); oculo(b, 0, 0.83, 0.002, 0.062, PAL.piedra); b.pop();
  const T2 = 0.49; b.box(T2, 0.42, T2, x, 1.12, tz, L); b.box(T2 + 0.035, 0.028, T2 + 0.035, x, 1.52, tz, L2, SE);
  for (let i = 0; i < 4; i++) { b.push(x, 0, tz, (i * PI) / 2); b.box(0.27, 0.29, 0.01, 0, 1.17, T2 / 2, L2, NO); b.box(0.235, 0.255, 0.014, 0, 1.18, T2 / 2, PAL.cal, SE); for (const s of [-1, 1]) ojiva(b, s * 0.05, 1.2, T2 / 2 + 0.0085, 0.07, 0.12, HUECO); b.box(0.014, 0.13, 0.014, 0, 1.2, T2 / 2 + 0.006, PAL.piedra, NO); b.pop(); }
  const T3 = 0.44; b.box(T3, 0.36, T3, x, 1.545, tz, L); campanas(b, x, 1.6, tz, T3, 0.092, 0.17, 2, L2); b.box(T3 + 0.012, 0.03, T3 + 0.012, x, 1.86, tz, AZ, SE); b.box(T3 + 0.05, 0.028, T3 + 0.05, x, 1.89, tz, L2, SE); bolas(b, x, 1.918, tz, T3 / 2 - 0.01, 0.022, L);
  b.cyl(0.18, 0.18, 0.07, 8, x, 1.918, tz, L, SE); b.cone(0.215, 0.44, 8, x, 1.985, tz, AZ, { ry: PI / 8, noao: true, keep: true }); b.ico(0.024, x, 2.43, tz, PAL.oro, NO); cruz(b, x, 2.44, tz, 0.13, PAL.forja, 0.012); b.prop('bell', x, 1.68, tz);
  cypress(b, 0.82, -1.02, 1.7); cypress(b, 0.6, -1.08, 1.45); cypress(b, -0.86, -1.02, 1.6); orange(b, 0.76, 1.0, 1.15); orange(b, -0.82, 0.92, 1.1); b.bench(0.82, 0.68, -PI / 2); b.bench(-0.82, 0.5, PI / 2); b.lamp(0.28, 1.06, 0.36); bush(b, 0.38, -0.84, 1.3); person(b, 0.46, 0.86, 0x5E7A99, 0.5);
};

// ---------- Iglesia de piedra (4 × 6): tres naves, contrafuertes, rosetón y torre almenada ----------
MODELS.gotica = (b, { v = 0 } = {}) => {
  const P = [0xD6C7A6, 0xCDB694][v % 2], P2 = [0xBCA985, 0xB09873][v % 2], P3 = PAL.piedra3, lado = v % 2 ? -1 : 1, x = -0.13 * lado, w = 0.72, h = 1.12, z0 = -1.0, z1 = 0.92, d = z1 - z0, z = (z0 + z1) / 2, wl = 0.3, hl = 0.58;
  b.plate(1.96, 2.96, PAL.piedra, { y: 0.015, n: 8, m: 12, jit: 0.05, col2: 0xC9B893 });
  b.box(w, h, d, x, 0, z, P); b.gable(d, w, 0.3, x, h, z, { ry: PI / 2, wall: P }); b.box(w + 0.03, 0.03, d + 0.01, x, h - 0.03, z, P2, SE);
  // naves de los lados, con sus contrafuertes, y ventanas arriba y abajo
  for (const s of [-1, 1]) {
    const X = x + s * (w / 2 + wl / 2), D = d - 0.12, Z = z - 0.02; b.box(wl, hl, D, X, 0, Z, P); b.box(wl + 0.012, 0.09, D + 0.012, X, 0, Z, P2, NO); b.lean(D, wl, 0.76, hl, X, Z, { ry: (s * PI) / 2, wall: P });
    b.push(x + s * (w / 2 + wl), 0, Z, (s * PI) / 2); for (let i = 0; i < 6; i++) { const k = -D / 2 + 0.06 + ((D - 0.12) * i) / 5; b.box(0.08, 0.56, 0.1, k, 0, 0.045, P2); b.slab([[k - 0.042, 0.66, -0.01], [k + 0.042, 0.66, -0.01], [k + 0.042, 0.56, 0.098], [k - 0.042, 0.56, 0.098]], 0.02, P3, NO); if (i < 5) { const q = k + (D - 0.12) / 10; b.box(0.105, 0.3, 0.008, q, 0.18, 0, P2, NO); ojiva(b, q, 0.2, 0.01, 0.065, 0.16, 0, { glow: true }); } } b.pop();
    b.push(x + (s * w) / 2, 0, Z, (s * PI) / 2); for (let i = 0; i < 5; i++) { const q = -D / 2 + 0.06 + ((D - 0.12) * (i + 0.5)) / 5; ojiva(b, q, 0.82, 0.006, 0.07, 0.12, 0, { glow: true }); b.box(0.06, h - 0.76, 0.03, q + (D - 0.12) / 10, 0.76, 0.01, P2, NO); } b.pop();
  }
  // cabecera
  ochavo(b, x, 0, z0, 0.35, 0.96, P); ochavo(b, x, 0.93, z0, 0.365, 0.03, P2); b.cone(0.41, 0.26, 8, x, 0.96, z0, PAL.teja, { ry: PI / 8, noao: true });
  for (const g of [-1, 0, 1]) { b.push(x, 0, z0, PI + (g * PI) / 4); ojiva(b, 0, 0.42, 0.327, 0.075, 0.28, 0, { glow: true }); b.pop(); b.push(x, 0, z0, PI + ((g - 0.5) * PI) / 4); b.box(0.07, 0.7, 0.1, 0, 0, 0.37, P2); b.pop(); }
  // fachada: portada con arquivoltas, rosetón y piñón
  b.push(x, 0, z1);
  for (const s of [-1, 1]) { b.box(0.1, 1.14, 0.09, s * (w / 2 - 0.03), 0, 0.03, P2); b.box(0.08, 0.05, 0.075, s * (w / 2 - 0.03), 1.14, 0.03, P2, NO); b.cone(0.05, 0.19, 4, s * (w / 2 - 0.03), 1.19, 0.03, P3, { ry: PI / 4, noao: true, keep: true }); }
  b.box(0.5, 0.48, 0.05, 0, 0, 0.015, P); for (const [q, c, g] of [[0.4, P2, 0.042], [0.34, P, 0.05], [0.28, P3, 0.058], [0.225, P, 0.066]]) { b.box(q, 0.24, 0.012, 0, 0, g - 0.006, c, NO); ojiva(b, 0, 0.02, g + 0.0015, q, 0.22, c); } ojiva(b, 0, 0, 0.069, 0.17, 0.235, PAL.madera); b.cbox(0.008, 0.3, 0.008, 0, 0.17, 0.071, 0x4A3220, NO);
  b.slab([[-0.27, 0.48, 0.05], [0, 0.63, 0.05], [0, 0.63, 0], [-0.27, 0.48, 0]], 0.028, P2, NO); b.slab([[0.27, 0.48, 0.05], [0, 0.63, 0.05], [0, 0.63, 0], [0.27, 0.48, 0]], 0.028, P2, NO); for (const s of [1]) b.tri([-0.25, 0.47, 0.04], [0.25, 0.47, 0.04], [0, 0.61, 0.04], P, [0, 0.5, 0], NO);
  b.cyl(0.17, 0.17, 0.02, 20, 0, 0.87, 0.002, P2, { rx: PI / 2, center: true, noao: true, keep: true }); b.cyl(0.14, 0.14, 0.02, 20, 0, 0.87, 0.006, 0, { rx: PI / 2, center: true, glow: true }); if (!b.lite) { for (let i = 0; i < 6; i++) b.cbox(0.012, 0.28, 0.01, 0, 0.87, 0.017, P, { rz: (i * PI) / 6, noao: true }); for (let i = 0; i < 12; i++) { const a = ((i + 0.5) * PI) / 6; b.cyl(0.021, 0.021, 0.008, 10, Math.cos(a) * 0.112, 0.87 + Math.sin(a) * 0.112, 0.016, P2, { rx: PI / 2, center: true, noao: true }); } } b.cyl(0.042, 0.042, 0.022, 12, 0, 0.87, 0.012, P2, { rx: PI / 2, center: true, noao: true });
  cruz(b, 0, 1.42, -0.03, 0.15, P3, 0.022); b.pop();
  // la torre, al lado de la fachada
  const T = 0.5, tx = x + lado * (w / 2 + T / 2 + 0.03), tz = z1 - T / 2 + 0.06, H = 1.72;
  b.box(T, H, T, tx, 0, tz, P); b.box(T + 0.03, 0.12, T + 0.03, tx, 0, tz, P2, NO); for (const y of [0.62, 1.2]) b.box(T + 0.024, 0.026, T + 0.024, tx, y, tz, P2, SE); for (const s of [-1, 1]) for (const k of [-1, 1]) b.box(0.075, H, 0.075, tx + s * (T / 2 - 0.022), 0, tz + k * (T / 2 - 0.022), P2);
  campanas(b, tx, 1.32, tz, T, 0.1, 0.16, 2, P2, true); for (let i = 0; i < 4; i++) { b.push(tx, 0, tz, (i * PI) / 2); ojiva(b, 0, 0.78, T / 2 + 0.003, 0.05, 0.14, 0, { glow: true }); b.pop(); }
  b.box(T + 0.07, 0.035, T + 0.07, tx, H, tz, P2, SE); b.box(T + 0.05, 0.06, T + 0.05, tx, H + 0.035, tz, P, SE); for (let i = 0; i < 4; i++) { b.push(tx, 0, tz, (i * PI) / 2); for (let k = 0; k < 4; k++) { const X = -T / 2 + 0.01 + k * 0.144; if (k < 3 || b.lite < 2) { b.box(0.07, 0.075, 0.045, X, H + 0.095, T / 2, P, SE); b.cone(0.045, 0.035, 4, X, H + 0.17, T / 2, P2, { ry: PI / 4, noao: true }); } } b.pop(); }
  b.box(T - 0.06, 0.012, T - 0.06, tx, H + 0.09, tz, P3, NO); b.cyl(0.085, 0.065, 0.04, 8, tx - 0.06, H + 0.1, tz - 0.06, 0x8A7254, { wob: 0.012, noao: true }); b.prop('stork', tx - 0.06, H + 0.14, tz - 0.06); b.prop('bell', tx, 1.4, tz);
  for (const s of [-1, 1]) cypress(b, s * 0.84, -1.24, 1.8); cypress(b, -lado * 0.84, 1.02, 1.5); orange(b, -lado * 0.8, 1.3, 1.1); b.bench(-lado * 0.42, 1.36, PI); b.lamp(lado * 0.86, 1.32, 0.38); b.lamp(-lado * 0.62, 1.34, 0.38); person(b, x + 0.2, 1.2, 0x8A3B3B, 0.4); person(b, x + 0.27, 1.23, 0x3A4454, -1.2);
};

// ---------- Iglesia barroca (5 × 5): encalada, con dos torres y una cúpula de azulejos ----------
MODELS.barroca = (b, { v = 0 } = {}) => {
  const C = [PAL.albero, ALMAGRA][v % 2], C2 = [0xC08E34, 0x7E3626][v % 2], Z1 = [0x3E6E9C, 0x3F7D5E][v % 2], Z2 = [0xE9E4D6, 0xE3D9BE][v % 2], w = 0.92, h = 0.98, z0 = -1.02, z1 = 0.7, d = z1 - z0, z = (z0 + z1) / 2, cz = -0.38;
  b.plate(2.46, 2.46, PAL.piedra, { y: 0.015, n: 10, jit: 0.05 }); b.box(1.5, 0.022, 0.3, 0, 0.015, 0.93, PAL.piedra2, NO); b.box(1.42, 0.022, 0.2, 0, 0.037, 0.9, PAL.piedra, NO);
  const muro = (W, H, D, X, Z) => { b.box(W, H, D, X, 0, Z, PAL.cal); b.box(W + 0.012, 0.1, D + 0.012, X, 0, Z, C, NO); b.box(W + 0.03, 0.045, D + 0.03, X, H - 0.045, Z, C, SE); };
  muro(w, h, d, 0, z); b.gable(d, w, 0.27, 0, h, z, { ry: PI / 2 }); muro(1.62, h - 0.02, 0.74, 0, cz); b.gable(1.62, 0.74, 0.25, 0, h - 0.02, cz);
  for (const s of [-1, 1]) { // capillas de los lados y ventanas
    b.box(0.26, 0.46, 0.44, s * (w / 2 + 0.13), 0, 0.19, PAL.cal); b.box(0.27, 0.1, 0.45, s * (w / 2 + 0.13), 0, 0.19, C, NO); b.lean(0.44, 0.26, 0.6, 0.46, s * (w / 2 + 0.13), 0.19, { ry: (s * PI) / 2, ov: 0.028 });
    b.push((s * w) / 2, 0, 0.3, (s * PI) / 2); for (const k of [-0.14, 0.14]) b.win(k, 0.76, 0, 0.085, 0.13, { reja: false, frame: C }); b.pop(); b.push(s * 0.81, 0, cz, (s * PI) / 2); b.win(0, 0.62, 0, 0.13, 0.22, { reja: false, frame: C }); oculo(b, 0, 1.03, 0, 0.045, C); for (const k of [-0.34, 0.34]) b.box(0.05, h - 0.06, 0.018, k, 0, 0, C, NO); b.pop();
    b.push(s * (w / 2 + 0.26), 0, 0.19, (s * PI) / 2); b.win(0, 0.27, 0, 0.1, 0.14, { frame: C }); b.pop();
  }
  b.push(0, 0, z0, PI); b.win(0, 0.66, 0, 0.12, 0.2, { reja: false, frame: C }); for (const k of [-0.43, 0.43]) b.box(0.05, h - 0.06, 0.018, k, 0, 0, C, NO); b.pop();
  // la cúpula sobre el crucero, con su linterna
  b.box(0.72, 0.36, 0.72, 0, h, cz, PAL.cal, NO); b.box(0.76, 0.03, 0.76, 0, h + 0.35, cz, C, SE); ochavo(b, 0, h + 0.38, cz, 0.345, 0.2, PAL.cal); ochavo(b, 0, h + 0.57, cz, 0.38, 0.03, C, true);
  for (let i = 0; i < 8; i++) { b.push(0, 0, cz, (i * PI) / 4); if (!(i % 2)) b.win(0, h + 0.475, 0.319, 0.08, 0.11, { reja: false, frame: C }); else b.box(0.03, 0.19, 0.012, 0, h + 0.38, 0.321, C, NO); b.pop(); }
  cupula(b, 0, h + 0.6, cz, 0.35, 0.34, Z1, Z2); b.cyl(0.075, 0.08, 0.12, 8, 0, h + 0.92, cz, PAL.cal, SE); if (!b.lite) for (let i = 0; i < 8; i += 2) { b.push(0, 0, cz, (i * PI) / 4 + PI / 8); b.box(0.026, 0.07, 0.012, 0, h + 0.945, 0.073, HUECO, NO); b.pop(); } b.cone(0.1, 0.12, 8, 0, h + 1.04, cz, Z1, SE); cruz(b, 0, h + 1.15, cz, 0.13, PAL.forja, 0.012);
  // la fachada, como un retablo de dos cuerpos, entre las dos torres
  b.push(0, 0, z1); b.box(0.8, 1.02, 0.1, 0, 0, 0, PAL.cal);
  for (const s of [-1, 1]) for (const k of [0.17, 0.335]) { b.box(0.052, 0.56, 0.04, s * k, 0.06, 0.06, C, NO); b.box(0.07, 0.07, 0.055, s * k, 0, 0.06, PAL.piedra2, NO); b.box(0.068, 0.025, 0.05, s * k, 0.6, 0.06, C2, NO); if (k < 0.3) { b.box(0.045, 0.32, 0.03, s * k, 0.69, 0.055, C, NO); } }
  b.box(0.78, 0.035, 0.075, 0, 0.625, 0.055, C2, SE); b.box(0.8, 0.02, 0.09, 0, 0.66, 0.055, C, NO); b.door(0, 0.052, 0.2, 0.32, PAL.madera, { arch: true, frame: PAL.piedra }); b.cbox(0.007, 0.36, 0.012, 0, 0.19, 0.066, 0x4A3220, NO);
  b.box(0.13, 0.2, 0.012, 0, 0.71, 0.05, C2, NO); b.box(0.1, 0.13, 0.016, 0, 0.72, 0.052, HUECO, NO); b.cyl(0.05, 0.05, 0.016, 10, 0, 0.85, 0.052, HUECO, { rx: PI / 2, center: true, t0: -PI / 2, tl: PI, noao: true }); if (!b.lite) { b.cone(0.03, 0.11, 8, 0, 0.72, 0.064, 0x5E7A99, NO); b.ico(0.014, 0, 0.838, 0.064, 0xE7B98F, NO); }
  b.box(0.8, 0.03, 0.13, 0, 1.01, 0.01, C2, SE); // y el remate curvo
  { const n = b.lite ? 6 : 14, q = (i) => { const u = -1 + (2 * i) / n, a = Math.abs(u); return [u * 0.36, 1.04 + (a < 0.5 ? 0.17 + 0.13 * Math.sqrt(1 - (a / 0.5) ** 2) : 0.17 * (1 - ((a - 0.5) / 0.5)) ** 1.6)]; }; for (let i = 0; i < n; i++) { const [x0, y0] = q(i), [x1, y1] = q(i + 1); for (const s of [-1, 1]) b.quad([x0, 1.03, s * 0.045], [x1, 1.03, s * 0.045], [x1, y1, s * 0.045], [x0, y0, s * 0.045], PAL.cal, [0, 1.1, 0], NO); b.quad([x0, y0, 0.06], [x1, y1, 0.06], [x1, y1, -0.06], [x0, y0, -0.06], C, [0, 0.6, 0], NO); b.quad([x0, y0, 0.06], [x1, y1, 0.06], [x1, y1 - 0.024, 0.06], [x0, y0 - 0.024, 0.06], C, [0, 1, 0], NO); } }
  oculo(b, 0, 1.18, 0.046, 0.05, C); cruz(b, 0, 1.33, 0, 0.13, PAL.forja, 0.012); b.pop();
  for (const s of [-1, 1]) {
    const T = 0.36, X = s * (0.4 + T / 2), Z = z1 - T / 2 + 0.08, H = 1.06; muro(T, H, T, X, Z); b.push(X, 0, Z + T / 2); b.win(0, 0.3, 0, 0.09, 0.13, { frame: C }); b.win(0, 0.72, 0, 0.09, 0.13, { reja: false, frame: C }); b.pop(); for (const k of [-1, 1]) b.box(0.045, H - 0.06, 0.045, X + k * (T / 2 - 0.018), 0, Z + T / 2 - 0.018, C, NO);
    const t = 0.31; b.box(t, 0.36, t, X, H, Z, PAL.cal, NO); campanas(b, X, H + 0.06, Z, t, 0.105, 0.15, 1, C); for (const k of [-1, 1]) for (const q of [-1, 1]) b.box(0.04, 0.33, 0.04, X + k * (t / 2 - 0.012), H, Z + q * (t / 2 - 0.012), C, NO); b.box(t + 0.05, 0.035, t + 0.05, X, H + 0.33, Z, C2, SE); bolas(b, X, H + 0.365, Z, t / 2 - 0.005, 0.018, PAL.cal);
    b.cyl(0.115, 0.125, 0.07, 8, X, H + 0.365, Z, PAL.cal, { ry: PI / 8, noao: true, keep: true }); cupula(b, X, H + 0.435, Z, 0.125, 0.15, Z1, Z2, 8); b.ico(0.02, X, H + 0.6, Z, PAL.oro, NO); cruz(b, X, H + 0.6, Z, 0.11, PAL.forja, 0.011);
  }
  b.prop('bell', 0.58, 1.18, 0.6);
  for (const s of [-1, 1]) { orange(b, s * 1.05, 0.98, 1.15); cypress(b, s * 1.08, -1.05, 1.8); cypress(b, s * 0.72, -1.05, 1.5); b.bench(s * 1.05, 0.4, (-s * PI) / 2); b.lamp(s * 0.82, 1.12, 0.38); } person(b, -0.24, 1.12, 0x2F5E46, 0.7); person(b, -0.16, 1.15, 0xC9A05A, -0.9);
};

// ---------- Convento (5 × 6): la iglesia con su espadaña, el claustro con el pozo y el compás de la entrada, al que se puede pasar ----------
MODELS.convento = (b, { v = 0 } = {}) => {
  const C = [PAL.albero, ALMAGRA][v % 2], C2 = [0xC08E34, 0x7E3626][v % 2], hs = 0.24, G = 0.05; b.plate(2.46, 2.96, PAL.albero2, { y: 0.01, n: 6, m: 7, jit: 0.04 });
  // la iglesia, a un lado
  const x = -0.8, w = 0.76, z0 = -1.4, z1 = 0.86, d = z1 - z0, z = (z0 + z1) / 2, h = 0.86; b.box(w, h, d, x, 0, z, PAL.cal); b.box(w + 0.012, 0.1, d + 0.012, x, 0, z, C, NO); b.box(w + 0.03, 0.03, d + 0.03, x, h - 0.03, z, C, SE); b.gable(d, w, 0.27, x, h, z, { ry: PI / 2 });
  b.box(0.66, 0.32, 0.6, x, h, z0 + 0.36, PAL.cal, NO); b.box(0.69, 0.03, 0.63, x, h + 0.235, z0 + 0.36, C, SE); b.hip(0.66, 0.6, 0.22, x, h + 0.32, z0 + 0.36); b.ico(0.025, x, h + 0.55, z0 + 0.36, PAL.ladrillo, NO); // el cimborrio
  b.push(x - w / 2, 0, z, -PI / 2); for (const k of [-0.75, -0.25, 0.25, 0.75]) { b.win(k, 0.58, 0, 0.09, 0.15, { reja: false, frame: C }); b.box(0.08, 0.62, 0.06, k + 0.25, 0, 0.02, PAL.cal); } b.pop();
  b.push(x, 0, z1); for (const s of [-1, 1]) b.box(0.055, h - 0.03, 0.03, s * (w / 2 - 0.027), 0, 0.004, C, NO); b.box(0.36, 0.46, 0.035, 0, 0, 0.005, PAL.piedra); for (const s of [-1, 1]) b.box(0.045, 0.42, 0.03, s * 0.145, 0, 0.03, PAL.piedra2, NO); b.box(0.4, 0.035, 0.06, 0, 0.45, 0.02, PAL.piedra2, SE); b.door(0, 0.024, 0.17, 0.27, PAL.madera, { arch: true });
  b.box(0.17, 0.17, 0.012, 0, 0.52, 0.002, C2, NO); b.box(0.14, 0.14, 0.016, 0, 0.535, 0.004, 0xE9E4D6, NO); if (!b.lite) { b.box(0.05, 0.085, 0.018, 0, 0.55, 0.005, 0x3E6E9C, NO); b.cyl(0.02, 0.02, 0.019, 10, 0, 0.645, 0.005, 0xE0B03C, { rx: PI / 2, center: true, noao: true }); } b.pop(); // el azulejo sobre la puerta
  espadana(b, x, h + 0.09, z1 - 0.03, 0.5, PAL.cal, C); b.prop('bell', x, h + 0.3, z1 - 0.03);
  // el claustro: cuatro alas de dos plantas alrededor del patio
  const cx = 0.39, W = 1.62, T = 0.34, zc = z0 + W / 2, y1 = 0.31, H = 0.56, V = 0.1, o = W / 2 - T / 2, li = W - 2 * T, lp = li - 2 * V;
  b.push(cx, 0, zc); b.box(lp, 0.006, lp, 0, 0.01, 0, 0xCFA783, NO); for (let i = 0; i < 4; i++) {
    b.push(0, 0, 0, (i * PI) / 2); const A = i % 2 ? li : W; b.box(A, H, T, 0, 0, o, PAL.cal); b.box(A + 0.008, 0.08, T + 0.008, 0, 0, o, C, NO); b.gable(A, T + 0.04, 0.14, 0, H, o, { ov: 0.03 });
    b.push(0, 0, o - T / 2, PI); const n = 4, a = lp / n; b.box(li, H - y1 - 0.01, V, 0, y1, V / 2, PAL.cal, NO); b.box(lp + 0.01, 0.018, V + 0.012, 0, y1 - 0.004, V / 2, C, SE); b.slab([[-li / 2, H + 0.055, 0], [li / 2, H + 0.055, 0], [lp / 2 - 0.02, H, V + 0.03], [-lp / 2 + 0.02, H, V + 0.03]], 0.022, PAL.teja, { stripes: 9, col2: PAL.teja2 });
    for (let k = 0; k < n; k++) { const X = -lp / 2 + a * (k + 0.5); if (b.lite) b.box(a, 0.05, 0.036, X, y1 - 0.05, V - 0.018, PAL.cal, NO); else arco(b, X, V - 0.018, a - 0.022, 0.2, y1, 0.036, PAL.cal); b.box(0.011, 0.12, 0.036, X - a / 2 + 0.0055, 0.2, V - 0.018, PAL.cal, NO); b.box(0.011, 0.12, 0.036, X + a / 2 - 0.0055, 0.2, V - 0.018, PAL.cal, NO); b.win(X, 0.435, V, 0.06, 0.1, { reja: false, frame: C }); if (k) { b.cyl(0.0115, 0.013, 0.175, 8, X - a / 2, 0.02, V - 0.018, PAL.piedra, SE); b.box(0.034, 0.012, 0.036, X - a / 2, 0.193, V - 0.018, PAL.piedra2, NO); } } b.box(0.04, 0.3, 0.04, -lp / 2, 0, V - 0.018, PAL.cal, NO); if (i === 0) b.door(0, 0, 0.13, 0.2, PAL.madera2, {}); b.pop();
    b.push(0, 0, o + T / 2); if (i !== 3) for (const X of i === 1 ? [-0.45, -0.15, 0.15, 0.45] : [-0.6, -0.36, 0.36, 0.6]) { b.win(X, 0.19, 0, 0.075, 0.1, {}); b.win(X, 0.43, 0, 0.075, 0.11, { frame: C }); } b.pop(); b.pop();
  }
  b.cyl(0.062, 0.07, 0.09, 8, 0, 0.012, 0, PAL.piedra, NO); b.cyl(0.05, 0.05, 0.004, 8, 0, 0.1, 0, 0x2E3A40, NO); for (const s of [-1, 1]) b.box(0.01, 0.15, 0.01, s * 0.062, 0.1, 0, PAL.forja, NO); b.cbox(0.135, 0.01, 0.01, 0, 0.25, 0, PAL.forja, NO); for (const [p, q] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { b.box(0.17, 0.02, 0.17, p * 0.17, 0.012, q * 0.17, PAL.hoja, NO); orange(b, p * 0.18, q * 0.18, 0.95); } b.pop();
  b.prop('smoke', 1.02, H + 0.26, z0 + 0.2); b.box(0.07, 0.17, 0.07, 1.02, H + 0.05, z0 + 0.2, PAL.cal); b.box(0.09, 0.02, 0.09, 1.02, H + 0.22, z0 + 0.2, PAL.teja2, NO);
  // el compás: tapia, portón abierto, la puerta con el torno, un crucero y el huerto
  const f = z0 + W, R = 1.43, tapia = (A, D, X, Z) => { b.box(A, hs, D, X, 0, Z, PAL.cal); b.box(A + (A > D ? 0 : 0.035), 0.022, D + (A > D ? 0.035 : 0), X, hs, Z, PAL.teja, SE); }; const pl = -0.42, pr = 1.2, px = 0.2;
  tapia(px - 0.17 - pl, G, (px - 0.17 + pl) / 2, R); tapia(pr - px - 0.17, G, (px + 0.17 + pr) / 2, R); tapia(G, R - f, pr - G / 2, (R + f) / 2); tapia(G, R - z1, pl, (R + z1) / 2);
  b.push(px, 0, R); for (const s of [-1, 1]) { b.box(0.1, 0.42, 0.1, s * 0.18, 0, 0, PAL.cal); b.box(0.11, 0.06, 0.11, s * 0.18, 0, 0, C, NO); } arco(b, 0, 0, 0.26, 0.26, 0.44, 0.09, PAL.cal); b.box(0.48, 0.025, 0.125, 0, 0.43, 0, C, SE); for (const s of [-1, 1]) { b.slab([[s * 0.24, 0.455, 0.06], [0, 0.56, 0.06], [0, 0.56, -0.06], [s * 0.24, 0.455, -0.06]], 0.02, PAL.teja, NO); b.tri([-0.21, 0.455, s * 0.045], [0.21, 0.455, s * 0.045], [0, 0.545, s * 0.045], PAL.cal, [0, 0.48, 0], NO); b.push(s * 0.13, 0, -0.045, s * 0.2); b.box(0.012, 0.24, 0.11, 0, 0.012, -0.055, PAL.madera, NO); b.pop(); } cruz(b, 0, 0.55, 0, 0.11, PAL.forja, 0.011); b.pop();
  b.push(cx, 0, f); b.box(0.26, 0.36, 0.02, px - cx, 0, 0.004, PAL.piedra, NO); b.door(px - cx, 0.018, 0.13, 0.23, PAL.madera, { arch: true }); b.box(0.12, 0.15, 0.014, px - cx + 0.24, 0.1, 0.002, PAL.piedra2, NO); b.box(0.09, 0.115, 0.018, px - cx + 0.24, 0.118, 0.003, PAL.madera2, NO); sign(b, 'DULCES', px - cx + 0.24, 0.29, 0, 0.17, 0.045, 0x2C5B8A, PAL.blanco); b.pop();
  b.box(0.16, 0.022, 0.16, 0.5, 0.01, 0.98, PAL.piedra2, NO); b.box(0.1, 0.03, 0.1, 0.5, 0.032, 0.98, PAL.piedra, NO); b.cyl(0.014, 0.018, 0.2, 8, 0.5, 0.06, 0.98, PAL.piedra, SE); cruz(b, 0.5, 0.25, 0.98, 0.12, PAL.piedra2, 0.018);
  b.box(0.36, 0.014, 0.92, 0.96, 0.01, 0.8, PAL.huerta, NO); for (let i = 0; i < 7; i++) { b.box(0.3, 0.018, 0.05, 0.96, 0.016, 0.42 + i * 0.125, PAL.tierra2, NO); if (!b.lite) for (let k = 0; k < 5; k++) b.ico(0.021, 0.84 + k * 0.06, 0.045, 0.42 + i * 0.125, [0x7E9A55, 0x5C7E44, 0x8AA65E][i % 3], { sy: i % 3 ? 0.8 : 1.3, noao: true }); }
  cypress(b, -0.3, 0.4, 1.7); cypress(b, -0.3, 1.22, 1.5); orange(b, -0.14, 0.7, 1.15); orange(b, 0.6, 1.24, 1.05); b.bench(-0.28, 0.95, PI / 2); b.lamp(0.02, 0.33, 0.32); b.lamp(-0.62, 1.22, 0.36); cypress(b, -1.12, 1.2, 1.5); b.bench(-1.0, 1.06, 0); monja(b, 0.68, 0.7, -PI / 2); monja(b, 0.32, 0.5, 0.4); person(b, 0.08, 0.86, 0x8A3B3B, 2.4);
};

// ---------- Cine de sala (3 × 4), de los de sesión continua: fachada curva, marquesina con bombillas y carteles ----------
// Letra de rótulo de w × h hecha de tubos: el tubo se enciende de noche y va sobre una letra pintada, que es la que se ve de día
function neon(b, ch, x, y, z, w, h, col) {
  const g = w * 0.26, L = (cx, cy, lx, ly, rz = 0) => { b.cbox(lx, ly, 0.012, x + cx * w, y + cy * h, z + 0.006, col, { rz, noao: true, keep: true }); b.cbox(lx - g * 0.55, ly - g * 0.55, 0.006, x + cx * w, y + cy * h, z + 0.014, 0, { rz, glow: true }); };
  const V = (cx) => L(cx, 0, g, h), H = (cy, k = 1) => L((k - 1) / 2, cy, w * k, g), t = 0.5 - g / h / 2;
  if (ch === 'I') V(0); else V(-0.5 + g / w / 2);
  if (ch === 'C') { H(t); H(-t); } if (ch === 'E') { H(t); H(0, 0.82); H(-t); }
  if (ch === 'N') { V(0.5 - g / w / 2); L(0, 0, g * 0.9, Math.hypot(w - g, h - g * 0.6), Math.atan2(w - g, h - g * 0.6)); }
}
// Un cartel de película en su vitrina: tres dibujos inventados (la pareja y la luna, el barco, el sombrero y el bastón)
function cartel(b, x, y, z, w, h, k) {
  b.box(w + 0.03, h + 0.03, 0.014, x, y - 0.015, z, PAL.oro, NO); b.box(w, h, 0.012, x, y, z + 0.004, [0x27405C, 0xD9A05A, 0xE9DFC6][k], { noao: true, keep: true }); if (b.lite) return;
  let Z = z + 0.011; // cada pieza, un poco por delante de la anterior
  const D = (r, X, Y, c, o) => b.cyl(r, r, 0.004, 14, x + X * w, y + Y * h, (Z += 0.0006), c, { rx: PI / 2, center: true, noao: true, ...o }), R = (W, H, X, Y, c, o) => b.cbox(W * w, H * h, 0.004, x + X * w, y + Y * h, (Z += 0.0006), c, { noao: true, ...o });
  if (k === 0) { D(w * 0.3, 0.1, 0.68, 0xF1DDA0); for (const [s, c] of [[-1, 0x15181E], [1, 0xA8323A]]) { D(w * 0.125, s * 0.13, 0.625, s < 0 ? 0x2A1E18 : 0x7A3B22); D(w * 0.09, s * 0.1, 0.6, 0xE2B791); R(0.26, 0.3, s * 0.15, 0.36, c); } R(0.8, 0.07, 0, 0.1, 0xF1DDA0); }
  if (k === 1) { D(w * 0.24, -0.16, 0.72, 0xF6E7B8); R(0.6, 0.12, 0.04, 0.4, 0x7B3A30); R(0.34, 0.12, 0.02, 0.51, 0xF4F0E7); for (const X of [-0.06, 0.12]) R(0.08, 0.14, X, 0.63, 0x2B2C2E); R(1, 0.14, 0, 0.27, 0x2F6E86); R(0.8, 0.07, 0, 0.1, 0x7B3A30); }
  if (k === 2) { R(0.56, 0.05, -0.02, 0.62, 0x1E1D1E); D(w * 0.18, -0.02, 0.63, 0x1E1D1E, { t0: -PI / 2, tl: PI }); R(0.2, 0.06, -0.02, 0.47, 0x1E1D1E); R(0.05, 0.4, 0.3, 0.42, 0x6E4B2F, { rz: -0.16 }); R(0.8, 0.08, 0, 0.1, 0xA8323A); }
}
// Dónde van los carteles y el letrero de la marquesina, para quien quiera poner otros encima. (x, y, z) es el centro de su cara, ry hacia
// dónde mira y w × h lo que mide; todo en unidades del pueblo y desde el centro del solar, a ras de suelo
export const CINE = {
  carteles: [{ x: -0.405, y: 0.21, z: 0.544, ry: 0, w: 0.15, h: 0.22 }, { x: -0.654, y: 0.265, z: 0.3, ry: -PI / 2, w: 0.17, h: 0.25 }, { x: 0.654, y: 0.265, z: 0.3, ry: PI / 2, w: 0.17, h: 0.25 }],
  letrero: { x: 0, y: 0.458, z: 0.813, ry: 0, w: 0.88, h: 0.07 },
};
MODELS.cine = (b) => {
  const M = 0xBFD0C4, F2 = PAL.cal, G = PAL.granate, w = 1.16, h = 0.84, z0 = -0.93, zf = 0.54, W = 1.3, H = 0.98, R = 0.13;
  b.plate(1.46, 1.96, PAL.piedra, { y: 0.015, n: 6, m: 8, jit: 0.04 });
  // la sala, casi sin ventanas, con su cabina de proyección
  const d = 0.2 - z0, z = (0.2 + z0) / 2; b.box(w, h, d, 0, 0, z, F2); b.box(w + 0.012, 0.1, d + 0.012, 0, 0, z, G, NO); b.gable(d, w, 0.17, 0, h, z, { ry: PI / 2 });
  for (const s of [-1, 1]) { b.push((s * w) / 2, 0, z, (s * PI) / 2); for (let i = 0; i < 5; i++) b.box(0.05, h - 0.03, 0.022, -0.5 + i * 0.25, 0, 0, M, NO); for (const k of [-0.375, -0.125, 0.125, 0.375]) b.win(k, 0.66, 0, 0.1, 0.06, { reja: false, frame: M }); b.door(-s * 0.375, 0, 0.13, 0.25, G, { frame: M }); b.pop(); }
  b.push(0, 0, z0, PI); b.door(0.3, 0, 0.15, 0.26, G, { frame: M }); for (const k of [-0.2, 0.2]) b.box(0.05, h - 0.03, 0.022, k * 2.6, 0, 0, M, NO); b.box(0.62, 0.3, 0.012, -0.12, 0.42, 0, M, NO); b.text('CINE', -0.12, 0.57, 0.014, 0.17, F2); b.pop();
  // el vestíbulo: un bloque de esquinas redondas. pieza(): una capa suya, g más ancha que él
  const pieza = (y, a, g, col, o = NO) => { const r = R + g; b.box(W + 2 * g, a, 0.36 - R, 0, y, 0.18 + (0.36 - R) / 2, col, o); b.box(W - 2 * R, a, R + g, 0, y, zf - R + (R + g) / 2, col, o); for (const s of [-1, 1]) b.cyl(r, r, a, 14, s * (W / 2 - R), y, zf - R, col, o); };
  pieza(0, H, 0, M, {}); pieza(0, 0.1, 0.006, G); for (const y of [0.56, 0.86, 0.9]) pieza(y, 0.018, 0.012, F2, SE); pieza(H - 0.02, 0.035, 0.016, F2, SE);
  b.push(0, 0, zf);
  // el cuerpo del centro, escalonado, con tres vidrieras altas y el nombre arriba
  b.box(0.64, 1.1, 0.2, 0, 0, -0.08, F2); b.box(0.5, 1.26, 0.21, 0, 0, -0.075, F2); b.box(0.54, 0.028, 0.24, 0, 1.25, -0.075, G, SE); for (const s of [-1, 1]) b.box(0.09, 0.024, 0.23, s * 0.285, 1.095, -0.078, G, NO);
  b.push(0, 0, 0.03); for (const x of [-0.15, 0, 0.15]) b.win(x, 0.755, 0, 0.09, 0.34, { reja: false, frame: M }); for (const x of [-0.225, -0.075, 0.075, 0.225]) b.box(0.02, 0.46, 0.026, x, 0.53, 0, G, NO);
  'CINE'.split('').forEach((c, i) => neon(b, c, [-0.165, -0.065, 0.032, 0.155][i], 1.115, 0, 0.09, 0.145, G)); b.pop();
  for (const s of [-1, 1]) oculo(b, s * 0.41, 0.72, 0, 0.045, F2);
  // la entrada: tres puertas de cristal, la taquilla y un cartel
  b.box(0.94, 0.02, 0.3, 0, 0.015, 0.15, PAL.piedra2, NO);
  for (const x of [-0.19, 0, 0.19]) { b.door(x, 0.03, 0.165, 0.29, PAL.madera, { frame: F2 }); if (!b.lite) for (const s of [-1, 1]) b.cbox(0.058, 0.19, 0.006, x + s * 0.038, 0.175, 0.049, 0, { glow: true }); else b.cbox(0.13, 0.19, 0.008, x, 0.175, 0.052, 0, { glow: true }); }
  b.box(0.19, 0.36, 0.02, 0.405, 0.02, 0, F2, NO); b.win(0.405, 0.215, 0.012, 0.11, 0.1, { reja: false, frame: G }); b.box(0.15, 0.014, 0.05, 0.405, 0.145, 0.03, PAL.madera, NO); sign(b, 'TAQUILLA', 0.405, 0.315, 0.012, 0.16, 0.04, G, 0xF4E3B4);
  // la marquesina, con su letrero y sus bombillas
  const m = 0.27, y = 0.41, r = 0.09, A = 1.06; const losa = (Y, a, g, col, o) => { b.box(A + 2 * g, a, m - r, 0, Y, (m - r) / 2, col, o); b.box(A - 2 * r, a, r + g, 0, Y, m - r + (r + g) / 2, col, o); for (const s of [-1, 1]) b.cyl(r + g, r + g, a, 12, s * (A / 2 - r), Y, m - r, col, o); };
  losa(y, 0.1, 0, F2, SE); losa(y - 0.003, 0.014, 0.008, G, NO); losa(y + 0.09, 0.012, 0.008, G, NO);  b.box(A - 0.2, 0.005, m - 0.08, 0, y - 0.006, m / 2, 0, { glow: true, keep: true });
  if (!b.lite) { for (let i = 0; i < 15; i++) b.cbox(0.014, 0.014, 0.014, -0.42 + i * 0.06, y + 0.112, m - 0.005, 0, { glow: true }); for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) b.cbox(0.014, 0.014, 0.014, s * (A / 2 - 0.005), y + 0.112, 0.03 + i * 0.06, 0, { glow: true }); b.cbox(0.008, 0.008, 0.3, s * 0.2, y + 0.19, m * 0.5, PAL.forja, { rx: 0.68, noao: true }); } }
  { const l = CINE.letrero; b.text('SESIÓN CONTINUA', l.x, l.y, l.z - zf, 0.058, G); }
  // la banderola del rótulo, que se lee desde la calle por los dos lados
  b.push(0.53, 0, 0); b.box(0.036, 0.68, 0.17, 0, 0.545, 0.1, F2, SE); b.box(0.044, 0.7, 0.016, 0, 0.535, 0.187, G, NO); b.box(0.044, 0.016, 0.18, 0, 0.535, 0.1, G, NO); b.box(0.044, 0.016, 0.18, 0, 1.22, 0.1, G, NO); if (!b.lite) for (let i = 0; i < 10; i++) b.cbox(0.012, 0.014, 0.012, 0, 0.58 + i * 0.068, 0.2, 0, { glow: true });
  for (const s of [-1, 1]) { b.push(s * 0.018, 0, 0.1, (s * PI) / 2); 'CINE'.split('').forEach((c, i) => neon(b, c, 0, 1.135 - i * 0.165, 0, 0.085, 0.12, G)); b.pop(); } b.pop();
  b.prop('lamp', 0, y + 0.03, m + 0.04, { warm: 1 }); b.pop();
  CINE.carteles.forEach((c, i) => { b.push(c.x, c.y - c.h / 2, c.z, c.ry); cartel(b, 0, 0, 0, c.w, c.h, i); b.pop(); });
  for (const s of [-1, 1]) { b.lamp(s * 0.62, 0.86, 0.34); bush(b, s * 0.62, 0.7, 0.9); }
  person(b, 0.405, 0.7, 0x5E7A99, PI); person(b, 0.4, 0.82, 0x8A3B3B, PI);
};
