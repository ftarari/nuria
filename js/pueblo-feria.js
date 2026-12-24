// Las piezas de la feria: la portada, las casetas, los puestos, la noria, el tiovivo y los farolillos. Se hacen por programa, como los
// edificios. Dónde va cada una y cómo se mueven está en js/pueblo-ferial.js.
import * as THREE from './lib/three.min.js';
import { Builder } from './pueblo-modelos.js';

const PI = Math.PI, NO = { noao: true }, BLANCO = 0xF6F2E8, ALBERO = 0xD9A441, ROJO = 0xB3202A, VERDE = 0x0D6E48, AZUL = 0x2B5C9B, AMARILLO = 0xE0A92F, MADERA = 0x8A5A34, HIERRO = 0x3B3D40;
export const LONAS = [[0xB3202A, 'roja'], [0x0D6E48, 'verde'], [0x2B5C9B, 'azul'], [0xD98A2B, 'albero']];

// ---------------- Letras hechas de palos ----------------
const L = {
  A: [1, [0, 0, 0.5, 1], [0.5, 1, 1, 0], [0.2, 0.38, 0.8, 0.38]], C: [0.95, [1, 0.88, 0.62, 1], [0.62, 1, 0.22, 0.9], [0.22, 0.9, 0, 0.6], [0, 0.6, 0, 0.4], [0, 0.4, 0.22, 0.1], [0.22, 0.1, 0.62, 0], [0.62, 0, 1, 0.12]],
  D: [0.95, [0, 0, 0, 1], [0, 1, 0.55, 1], [0.55, 1, 1, 0.7], [1, 0.7, 1, 0.3], [1, 0.3, 0.55, 0], [0.55, 0, 0, 0]], E: [0.75, [0, 0, 0, 1], [0, 1, 1, 1], [0, 0.52, 0.8, 0.52], [0, 0, 1, 0]], F: [0.75, [0, 0, 0, 1], [0, 1, 1, 1], [0, 0.52, 0.8, 0.52]],
  G: [1, [1, 0.88, 0.62, 1], [0.62, 1, 0.22, 0.9], [0.22, 0.9, 0, 0.6], [0, 0.6, 0, 0.4], [0, 0.4, 0.22, 0.1], [0.22, 0.1, 0.62, 0], [0.62, 0, 1, 0.12], [1, 0.12, 1, 0.46], [1, 0.46, 0.62, 0.46]], I: [0.12, [0.5, 0, 0.5, 1]], L: [0.7, [0, 1, 0, 0], [0, 0, 1, 0]],
  N: [0.95, [0, 0, 0, 1], [0, 1, 1, 0], [1, 0, 1, 1]], R: [0.85, [0, 0, 0, 1], [0, 1, 0.65, 1], [0.65, 1, 1, 0.8], [1, 0.8, 1, 0.68], [1, 0.68, 0.65, 0.48], [0.65, 0.48, 0, 0.48], [0.5, 0.48, 1, 0]],
  U: [0.95, [0, 1, 0, 0.3], [0, 0.3, 0.22, 0.05], [0.22, 0.05, 0.5, 0], [0.5, 0, 0.78, 0.05], [0.78, 0.05, 1, 0.3], [1, 0.3, 1, 1]], H: [0.9, [0, 0, 0, 1], [1, 0, 1, 1], [0, 0.5, 1, 0.5]], O: [1, [0.5, 1, 0.15, 0.85], [0.15, 0.85, 0, 0.5], [0, 0.5, 0.15, 0.15], [0.15, 0.15, 0.5, 0], [0.5, 0, 0.85, 0.15], [0.85, 0.15, 1, 0.5], [1, 0.5, 0.85, 0.85], [0.85, 0.85, 0.5, 1]],
  S: [0.85, [1, 0.86, 0.6, 1], [0.6, 1, 0.15, 0.88], [0.15, 0.88, 0.1, 0.66], [0.1, 0.66, 0.9, 0.36], [0.9, 0.36, 0.88, 0.12], [0.88, 0.12, 0.45, 0], [0.45, 0, 0, 0.14]], T: [0.85, [0.5, 0, 0.5, 1], [0, 1, 1, 1]], M: [1.1, [0, 0, 0, 1], [0, 1, 0.5, 0.35], [0.5, 0.35, 1, 1], [1, 1, 1, 0]],
};
// Centrado en x, mirando a +Z. h: alto de las letras
const A = 0.72, S = 0.3, an = (c) => (c === ' ' ? 0.42 : (L[c] ? L[c][0] : 0.8) * A), largo = (txt) => [...txt].reduce((s, c) => s + an(c) + S, -S); // de un letrero de 1 de alto
export function letrero(b, txt, x, y, z, h, col, gordo = 0.13) {
  let u = x - (largo(txt) * h) / 2;
  for (const c of txt) { const w = an(c) * h; if (L[c]) for (const [x1, y1, x2, y2] of L[c].slice(1)) { const dx = (x2 - x1) * w, dy = (y2 - y1) * h, l = Math.hypot(dx, dy); b.cbox(l + gordo * h * 0.8, gordo * h, 0.008, u + ((x1 + x2) / 2) * w, y + ((y1 + y2) / 2) * h, z, col, { ...NO, rz: Math.atan2(dy, dx), keep: 1 }); } u += w + S * h; }
}

// ---------------- La portada ----------------
// w: ancho. luces: tramos de bombillas [p, q, comba, color] para que se dibuje de noche. Pies en el suelo, mirando a +Z
export function portada(b, w, luces) {
  const h = w * 0.36, t = 0.13, e = w * 0.085, H = h * 1.0; const arco = (x, r, y, col, g, z, n = 16) => { for (let i = 0; i < n; i++) { const a = PI - (i / n) * PI, c = PI - ((i + 1) / n) * PI, X = (Math.cos(a) + Math.cos(c)) / 2, Y = (Math.sin(a) + Math.sin(c)) / 2, l = 2 * Math.sin(PI / n / 2) * (r + g / 2) + 0.004; b.cbox(l, g, z, x + X * r, y + Y * r, 0, col, { ...NO, rz: (a + c) / 2 + PI / 2, keep: 1 }); } };
  const luz = (P, k) => { for (let i = 0; i < P.length - 1; i++) for (const z of [t / 2 + 0.012, -t / 2 - 0.012]) luces.push([[P[i][0], P[i][1], z], [P[i + 1][0], P[i + 1][1], z], 0, k]); }, curva = (x, r, y, n = 12) => Array.from({ length: n + 1 }, (_, i) => [x + Math.cos(PI - (i / n) * PI) * r, y + Math.sin(PI - (i / n) * PI) * r]);
  const R = w * 0.19, r = w * 0.095, X = w / 2 - e / 2, y0 = h * 0.4, y1 = h * 0.42;
  for (const s of [-1, 1]) { // dos torres con su remate y un arco pequeño a cada lado
    b.box(e, H + 0.1, t, s * X, -0.1, 0, BLANCO); b.box(e * 1.16, 0.12, t * 1.2, s * X, -0.07, 0, ALBERO, NO); b.box(e * 1.2, 0.022, t * 1.25, s * X, H, 0, ALBERO, NO); b.box(e * 0.62, 0.07, t * 0.62, s * X, H + 0.02, 0, BLANCO, NO); b.cone(e * 0.5, 0.11, 8, s * X, H + 0.09, 0, VERDE, NO); b.ico(0.017, s * X, H + 0.215, 0, AMARILLO, NO); b.cbox(e * 0.55, H * 0.6, t * 1.04, s * X, H * 0.5, 0, VERDE, NO); b.cbox(e * 0.4, H * 0.55, t * 1.07, s * X, H * 0.5, 0, BLANCO, NO); for (let i = 0; i < 3; i++) b.cbox(e * 0.24, e * 0.24, t * 1.1, s * X, H * (0.32 + i * 0.18), 0, ROJO, { ...NO, rz: PI / 4 });
    const x = s * (R + e * 0.72); b.box(e * 0.7, h * 0.86 + 0.1, t * 0.86, x, -0.1, 0, BLANCO); b.box(e * 0.84, 0.115, t, x, -0.07, 0, ALBERO, NO); b.box(e * 0.86, 0.016, t, x, y0, 0, ALBERO, NO);
    const c = (X + x - s * e * 0.08) / 2 + s * 0.0; arco(c, r * 1.02, y1, ALBERO, 0.022, t * 0.74, 12); b.cbox(Math.abs(X - x), h * 0.2, t * 0.5, c, h * 0.78, 0, BLANCO, NO); b.cbox(Math.abs(X - x) - e * 0.7, 0.016, t * 0.7, c, h * 0.88, 0, VERDE, NO); for (let i = -2; i <= 2; i++) b.cbox(0.02, h * 0.17, t * 0.56, c + i * r * 0.32, h * 0.78, 0, i % 2 ? ROJO : VERDE, NO);
    luz([[s * X - e / 2, 0.06], [s * X - e / 2, H], [s * X + e / 2, H], [s * X + e / 2, 0.06]], 0); luz(curva(c, r * 1.02, y1, 8), 2); luz([[x, 0.06], [x, h * 0.84]], 0);
    b.cyl(0.0055, 0.0055, 0.2, 5, s * X, H + 0.2, 0, HIERRO, NO); b.tri([s * X, H + 0.4, 0], [s * X, H + 0.33, 0], [s * X + 0.13, H + 0.365, 0.01], s < 0 ? VERDE : ROJO, [s * X, H + 0.36, -1], NO); b.tri([s * X, H + 0.4, 0], [s * X, H + 0.33, 0], [s * X + 0.13, H + 0.365, 0.01], s < 0 ? VERDE : ROJO, [s * X, H + 0.36, 1], NO);
  }
  // El arco grande, con otro calado por dentro, y arriba el cartel y el remate en forma de peineta
  arco(0, R, y0, BLANCO, 0.05, t); arco(0, R - 0.034, y0, ROJO, 0.016, t * 0.8); arco(0, R + 0.032, y0, VERDE, 0.014, t * 0.9); for (let i = 1; i < 12; i++) { const a = (i / 12) * PI; b.cbox(0.024, 0.024, t * 1.04, Math.cos(a) * R, y0 + Math.sin(a) * R, 0, AMARILLO, { ...NO, rz: a + PI / 4 }); }
  const a = w * 0.6, yc = y0 + R + 0.075; b.cbox(a, 0.19, t * 0.8, 0, yc + 0.075, 0, BLANCO, NO); b.cbox(a + 0.03, 0.016, t * 0.95, 0, yc - 0.02, 0, ALBERO, NO); b.cbox(a + 0.03, 0.016, t * 0.95, 0, yc + 0.175, 0, ALBERO, NO); const lh = Math.min(0.1, (a * 0.93) / largo('FERIA DE GUADALCANAL')); for (const s of [1, -1]) { b.push(0, 0, 0, s < 0 ? PI : 0); letrero(b, 'FERIA DE GUADALCANAL', 0, yc + 0.078 - lh / 2, t * 0.4 + 0.004, lh, VERDE, 0.17); b.pop(); }
  const q = yc + 0.18; arco(0, a * 0.24, q, ROJO, 0.022, t * 0.6, 14); arco(0, a * 0.17, q, AMARILLO, 0.016, t * 0.55, 12); arco(0, a * 0.1, q, VERDE, 0.016, t * 0.55, 10); for (let i = 1; i < 9; i++) { const g = (i / 9) * PI, c = Math.cos(g), s = Math.sin(g), m = a * 0.2; b.cbox(0.012, a * 0.14, t * 0.4, c * a * 0.17, q + s * a * 0.17, 0, BLANCO, { ...NO, rz: g - PI / 2 }); b.ico(0.017, c * (m + a * 0.062), q + s * (m + a * 0.062), 0, i % 2 ? ROJO : AMARILLO, NO); }
  luz(curva(0, R, y0, 14), 0); luz(curva(0, R + 0.035, y0, 14), 6); luz(curva(0, R - 0.035, y0, 14), 5); luz([[-a / 2, yc - 0.02], [a / 2, yc - 0.02]], 0); luz([[-a / 2, yc + 0.175], [a / 2, yc + 0.175]], 0); luz(curva(0, a * 0.24, q, 12), 4); luz(curva(0, a * 0.1, q, 8), 5); for (let i = 1; i < 9; i++) { const g = (i / 9) * PI; luz([[Math.cos(g) * a * 0.1, q + Math.sin(g) * a * 0.1], [Math.cos(g) * a * 0.24, q + Math.sin(g) * a * 0.24]], i % 2 ? 0 : 6); }
  return { w, t, pilares: [-X, -(R + e * 0.72), R + e * 0.72, X], ancho: e };
}

// ---------------- Las casetas ----------------
// Una caseta de lona a rayas con su pañoleta, su baranda y lo de dentro. w × d; mira a +Z, y el frente queda en z = d / 2
export function caseta(b, w, d, col, n, luces) {
  const h = 0.29, r = 0.13, ne = Math.max(6, Math.round(w / 0.07)), nl = Math.max(4, Math.round(d / 0.07)), cl = (i) => (i % 2 ? col : BLANCO), f = d / 2, s = n * 7.3;
  b.box(w, 0.09, d, 0, -0.064, 0, MADERA, NO); b.box(w * 0.98, 0.004, d * 0.98, 0, 0.026, 0, 0xA9764A, NO);
  // Paredes y techo de lona, por las dos caras
  const pano = (p, q, y0, y1, k, c) => { b.quad([p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], c, [p[0] * k, y0, p[1] * k], NO); };
  for (let i = 0; i < ne; i++) { const x0 = -w / 2 + (w * i) / ne, x1 = x0 + w / ne; for (const k of [0, 2]) pano([x0, -f], [x1, -f], 0.028, h, k, cl(i)); }
  for (const l of [-1, 1]) for (let i = 0; i < nl; i++) { const z0 = -f + (d * i) / nl, z1 = z0 + d / nl; for (const k of [0, 2]) pano([(l * w) / 2, z0], [(l * w) / 2, z1], 0.028, h, k, cl(i)); const A = [(l * w) / 2 + l * 0.02, h - 0.012, z0], B = [(l * w) / 2 + l * 0.02, h - 0.012, z1], C = [0, h + r, z1], D = [0, h + r, z0]; b.quad(A, B, C, D, cl(i), [0, 0, (z0 + z1) / 2], NO); b.quad(A, B, C, D, i % 2 ? col : 0xE9E2D2, [0, 2, (z0 + z1) / 2], NO); }
  for (const l of [-1, 1]) for (const z of [f - 0.012, -f + 0.012]) b.box(0.014, h, 0.014, l * (w / 2 - 0.008), 0, z, HIERRO, NO); for (const k of [-1, -1.9]) b.tri([-w / 2, h, -f], [w / 2, h, -f], [0, h + r, -f], BLANCO, [0, h, f * k], NO);
  // La pañoleta: un triángulo pintado, con su cenefa de picos y sus dibujos
  const z = f + 0.008, y = h - 0.014, P = (k, o) => [[-w / 2 * k, y + o, z], [w / 2 * k, y + o, z], [0, y + (r + 0.03) * k + o, z]]; for (const [k, c, dz] of [[1.07, col, 0], [0.94, BLANCO, 0.003], [0.82, col, 0.005], [0.76, BLANCO, 0.007]]) { const T = P(k, 0.008 * (1.07 - k) * 4).map(([a, c1, e]) => [a, c1, e + dz]); b.tri(...T, c, [0, y, 0], { ...NO, keep: 1 }); } b.tri(...P(1.07, 0), BLANCO, [0, y, 2], NO);
  const m = ne * 2; for (let i = 0; i < m; i++) { const x0 = -w / 2 + (w * i) / m, x1 = x0 + w / m; b.tri([x0, y + 0.004, z + 0.004], [x1, y + 0.004, z + 0.004], [(x0 + x1) / 2, y - 0.03, z + 0.004], cl(i), [0, y, 0], NO); b.tri([x0, y + 0.004, z + 0.003], [x1, y + 0.004, z + 0.003], [(x0 + x1) / 2, y - 0.03, z + 0.003], cl(i), [0, y, 2], NO); }
  const zz = z + 0.012; b.cbox(0.034, 0.034, 0.004, 0, y + r * 0.42, zz, AMARILLO, { ...NO, rz: PI / 4 }); b.cbox(0.02, 0.02, 0.006, 0, y + r * 0.42, zz, col, { ...NO, rz: PI / 4 }); for (const l of [-1, 1]) for (let i = 1; i < 4; i++) b.cbox(0.016 - i * 0.002, 0.016 - i * 0.002, 0.004, l * (0.018 + i * w * 0.075), y + r * (0.36 - i * 0.045), zz, i % 2 ? col : AMARILLO, { ...NO, rz: PI / 4 });
  const zl = f + 0.026; for (const l of [-1, 1]) luces.push([[(l * w) / 2 * 1.05, y + 0.006, zl], [0, y + (r + 0.03) * 1.06, zl], 0, 0]); luces.push([[-w / 2, y - 0.012, zl], [w / 2, y - 0.012, zl], 0, n % 2 ? 2 : 0]); if (b.lite > 0) { b.box(w * 0.72, 0.1, 0.07, 0, 0.028, -f + 0.15, MADERA, NO); return; }
  // La baranda, abierta por un lado; el mostrador, con sus barriles, y las mesas con sillas pintadas
  const hueco = n % 2 ? 1 : -1; for (const [x0, x1] of [[-w / 2 + 0.01, hueco < 0 ? -w / 2 + 0.1 : w * 0.18], [hueco < 0 ? -w * 0.18 : w / 2 - 0.1, w / 2 - 0.01]]) { const l = x1 - x0, c = (x0 + x1) / 2; if (l < 0.04) continue; b.box(l, 0.008, 0.014, c, 0.105, f - 0.012, col, NO); b.box(l, 0.007, 0.012, c, 0.042, f - 0.012, col, NO); for (let x = x0 + 0.012; x < x1; x += 0.032) b.box(0.006, 0.07, 0.006, x, 0.04, f - 0.012, BLANCO, NO); }
  b.box(w * 0.72, 0.095, 0.07, -hueco * w * 0.1, 0.028, -f + 0.15, MADERA, NO); b.box(w * 0.74, 0.01, 0.09, -hueco * w * 0.1, 0.123, -f + 0.15, 0x5A3420, NO); for (let i = 0; i < 7; i++) b.cyl(0.0022, 0.0038, 0.028, 6, -hueco * w * 0.1 + (i - 3) * 0.052, 0.133, -f + 0.15 - (i % 2) * 0.02, i % 2 ? 0x2F5538 : 0xC9A04A, NO); for (const k of [-1, 1]) b.cyl(0.036, 0.036, 0.08, 9, k * w * 0.27, 0.075, -f + 0.05, 0x7A4A28, { ...NO, center: true, rz: PI / 2 });
  for (const [x, zt, c] of [[-hueco * w * 0.25, f - 0.16, AMARILLO], [hueco * w * 0.18, 0.02, VERDE]]) mesa(b, x, zt, c, s);
  for (let i = 1; i < 6; i++) b.cbox(0.036, 0.022, 0.003, -w / 2 + (w * i) / 6, 0.225, -f + 0.006, i % 2 ? ROJO : AMARILLO, { ...NO, rz: PI / 4 });
}
// Mesa de feria con cuatro sillas de enea
export function mesa(b, x, z, c, g = 0) {
  b.push(x, 0.028, z, (g % 1) * 0.6 - 0.3); b.box(0.1, 0.006, 0.075, 0, 0.068, 0, c, NO); for (const [i, k] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) b.box(0.006, 0.068, 0.006, i * 0.042, 0, k * 0.03, c, NO); b.cyl(0.0058, 0.005, 0.017, 7, -0.016, 0.074, 0.006, 0xD8A93A, NO); b.cyl(0.0022, 0.0038, 0.027, 6, 0.014, 0.074, -0.01, 0x2F5538, NO); b.cyl(0.0105, 0.0075, 0.003, 9, 0.012, 0.074, 0.014, BLANCO, NO); b.cyl(0.0085, 0.0085, 0.0015, 8, 0.012, 0.0765, 0.014, 0xA8552F, NO); for (const [u, v] of [[-0.034, -0.012], [0.034, 0.004], [-0.03, 0.022], [0.032, -0.02]]) b.cyl(0.003, 0.0024, 0.009, 6, u, 0.074, v, 0xD9B45A, NO);
  for (const s of [-1, 1]) silla(b, s * 0.092, 0, -s * PI / 2, c); b.pop();
}
export function silla(b, x, z, ry, c, y = 0) { b.push(x, y, z, ry); b.box(0.042, 0.005, 0.04, 0, 0.044, 0, 0xD9B56A, NO); for (const [i, k] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) b.box(0.005, k < 0 ? 0.094 : 0.046, 0.005, i * 0.019, 0, k * 0.018, c, NO); b.box(0.034, 0.009, 0.004, 0, 0.082, -0.018, c, NO); b.box(0.034, 0.006, 0.004, 0, 0.066, -0.018, c, NO); b.pop(); }

// ---------------- Los puestos ----------------
// que: 'churros', 'turron', 'globos'
export function puesto(b, que, luces) {
  if (que === 'globos') { b.cyl(0.004, 0.004, 0.2, 5, 0, 0, 0, HIERRO, NO); const C = [ROJO, AMARILLO, AZUL, VERDE, 0xD9788A, 0x7A4FA0, 0xD98A2B]; for (let i = 0; i < 13; i++) { const a = i * 2.4, r = 0.028 + (i % 4) * 0.014, y = 0.235 + (i % 5) * 0.026; b.sph(0.025, 8, 6, Math.cos(a) * r, y, Math.sin(a) * r, C[i % 7], { ...NO, sy: 1.2 }); } return; }
  const c = que === 'churros' ? [AZUL, BLANCO] : [ROJO, 0xF0D9A8], w = 0.46, d = 0.24; b.box(w, 0.16, d, 0, -0.06, 0, c[0]); b.box(w * 1.04, 0.012, d * 1.1, 0, 0.1, 0.01, BLANCO, NO); b.box(w, 0.13, 0.012, 0, 0.11, -d / 2 + 0.006, c[1], NO); for (const s of [-1, 1]) { b.box(0.012, 0.13, d, s * (w / 2 - 0.006), 0.11, 0, c[1], NO); b.box(0.01, 0.15, 0.01, s * (w / 2 - 0.006), 0.1, d / 2 - 0.004, HIERRO, NO); }
  b.slab([[-w / 2 - 0.02, 0.275, -d / 2], [w / 2 + 0.02, 0.275, -d / 2], [w / 2 + 0.02, 0.235, d / 2 + 0.07], [-w / 2 - 0.02, 0.235, d / 2 + 0.07]], 0.01, c[0], { stripes: 9, col2: BLANCO, noao: true }); b.cbox(w * 0.86, 0.066, 0.01, 0, 0.305, 0.02, BLANCO, NO); b.cbox(w * 0.9, 0.076, 0.006, 0, 0.305, 0.015, c[0], NO); letrero(b, que === 'churros' ? 'CHURROS' : 'TURRON', 0, 0.285, 0.027, 0.04, c[0], 0.19);
  luces.push([[-w / 2, 0.232, d / 2 + 0.075], [w / 2, 0.232, d / 2 + 0.075], 0.004, que === 'churros' ? 3 : 1], [[-w * 0.44, 0.345, 0.03], [w * 0.44, 0.345, 0.03], 0, 0]);
  if (que === 'churros') { b.cyl(0.05, 0.044, 0.03, 12, -0.12, 0.112, -0.01, 0x9AA0A3, NO); b.cyl(0.044, 0.044, 0.004, 12, -0.12, 0.138, -0.01, 0xD9A441, NO); for (let i = 0; i < 6; i++) b.cyl(0.0055, 0.0055, 0.085, 5, 0.06 + (i % 3) * 0.022, 0.118 + (i > 2) * 0.011, 0.05, 0xD29345, { ...NO, center: true, rz: PI / 2, ry: 1.2 + i * 0.12 }); b.prop('smoke', -0.12, 0.17, -0.01, {}); } else for (let i = 0; i < 12; i++) b.box(0.034, 0.012 + (i % 3) * 0.006, 0.026, -0.18 + (i % 6) * 0.072, 0.112, 0.02 + (i > 5) * 0.045, [0xE9D9B0, 0xB98346, 0x6E3B1E, BLANCO][i % 4], NO);
}

// Un tablao de madera con flecos de lunares, para bailar
export function tablao(b, w, d) { b.box(w, 0.095, d, 0, -0.06, 0, 0x7A4A28, NO); b.box(w * 0.985, 0.004, d * 0.985, 0, 0.035, 0, 0xB98350, NO); for (let i = 0; i < 9; i++) b.box(0.003, 0.0045, d * 0.985, -w / 2 + ((i + 0.5) * w) / 9, 0.0352, 0, 0x8A5A34, NO); const n = Math.round(w / 0.05); for (let i = 0; i < n; i++) { const x0 = -w / 2 + (w * i) / n, x1 = x0 + w / n; b.tri([x0, 0.034, d / 2 + 0.003], [x1, 0.034, d / 2 + 0.003], [(x0 + x1) / 2, 0.006, d / 2 + 0.003], i % 2 ? ROJO : BLANCO, [0, 0, 0], NO); } }
// La guitarra, en el regazo de quien la toca: la caja, a su derecha, y el mástil hacia arriba
export function guitarra(b, x, y, z) { const g = 0.42, en = (u, v = 0) => [x + u * Math.cos(g) - v * Math.sin(g), y + u * Math.sin(g) + v * Math.cos(g)], o = { ...NO, rz: g }; b.sph(0.021, 10, 6, ...en(-0.014), z, 0xC07A35, { ...o, sz: 0.28 }); b.sph(0.0165, 10, 6, ...en(0.012), z, 0xC07A35, { ...o, sz: 0.3 }); b.cyl(0.0068, 0.0068, 0.001, 8, ...en(0), z + 0.0056, 0x2A1B14, { ...NO, center: true, rx: PI / 2 }); b.cbox(0.042, 0.0055, 0.004, ...en(0.046), z + 0.003, 0x2A1B14, o); b.cbox(0.013, 0.0085, 0.004, ...en(0.073), z + 0.001, 0x5A3420, o); }

// ---------------- La noria ----------------
// R: radio. fija: las patas · rueda: lo que gira, con sus luces en tramos · barcas: sus góndolas, que cuelgan siempre derechas
export function noria(R, n = 10) {
  const pie = new Builder(151, 0), ru = new Builder(152, 0), luces = [], y = R + 0.165; pie.liso = ru.liso = true; const palo = (b, p, q, g, c) => { const d = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]), l = d.length(), m = new THREE.Matrix4().compose(new THREE.Vector3((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1)); b.geo(new THREE.CylinderGeometry(g, g, l, 6), c, m, NO); };
  pie.box(R * 1.25, 0.08, 0.5, 0, -0.06, 0, 0x6E7276); for (const z of [-1, 1]) { for (const s of [-1, 1]) palo(pie, [s * R * 0.5, 0, z * 0.19], [0, y, z * 0.13], 0.016, BLANCO); palo(pie, [-R * 0.28, y * 0.45, z * 0.165], [R * 0.28, y * 0.45, z * 0.165], 0.01, ROJO); } palo(pie, [0, y, -0.15], [0, y, 0.15], 0.022, HIERRO); pie.box(0.12, 0.13, 0.1, R * 0.52, 0.02, 0.3, ROJO); pie.box(0.14, 0.012, 0.12, R * 0.52, 0.15, 0.3, BLANCO, NO);
  const S = n * 2, P = (i, r) => [Math.cos((i / S) * 2 * PI) * r, Math.sin((i / S) * 2 * PI) * r]; for (const z of [-0.09, 0.09]) for (let i = 0; i < S; i++) { const a = P(i, R), b = P(i + 1, R), c = P(i, R * 0.62), d = P(i + 1, R * 0.62); palo(ru, [...a, z], [...b, z], 0.0085, BLANCO); palo(ru, [...c, z], [...d, z], 0.006, AMARILLO); if (i % 2 === 0) palo(ru, [0, 0, z], [...a, z], 0.007, i % 4 ? ROJO : VERDE); else palo(ru, [...c, z], [...a, z], 0.005, BLANCO); const zz = z * 1.18; luces.push([[...a, zz], [...b, zz], 0, 0], [[...c, zz], [...d, zz], 0, 4]); if (i % 2 === 0) luces.push([[...P(i, R * 0.08), zz], [...a, zz], 0, i % 4 ? 5 : 6]); }
  for (let i = 0; i < n; i++) palo(ru, [...P(i * 2, R), -0.09], [...P(i * 2, R), 0.09], 0.006, HIERRO); ru.cyl(0.06, 0.06, 0.2, 12, 0, 0, 0, ROJO, { ...NO, center: true, rx: PI / 2 });
  // La góndola, que cuelga del borde, con dos que van montados
  const barca = (c, k) => { const ba = new Builder(153 + k, 0); ba.liso = true; ba.box(0.13, 0.052, 0.11, 0, -0.135, 0, c, NO); ba.box(0.142, 0.01, 0.122, 0, -0.088, 0, BLANCO, NO); for (const s of [-1, 1]) ba.box(0.005, 0.1, 0.005, s * 0.06, -0.085, 0, HIERRO, NO); ba.cone(0.092, 0.036, 8, 0, 0.008, 0, c, NO); for (const [s, r, p] of k ? [[-1, 0x3E5C86, 0x221A18], [1, 0xE0A92F, 0x6A4428]] : [[-1, 0xD9788A, 0x4A2E20], [1, 0x2F5E46, 0x221A18]]) { ba.cyl(0.014, 0.018, 0.045, 6, s * 0.028, -0.092, 0, r, NO); ba.ico(0.0115, s * 0.028, -0.034, 0, 0xE0B898, { ...NO, det: 1 }); ba.ico(0.0122, s * 0.028, -0.031, -0.003, p, { ...NO, det: 1 }); } return ba.build().geo; };
  return { pie: pie.build().geo, rueda: ru.build().geo, barcas: [barca(ROJO, 0), barca(VERDE, 1)], luces, y, n };
}

// ---------------- El tiovivo ----------------
export function tiovivo(R, n = 8) {
  const pie = new Builder(154, 0), ru = new Builder(155, 0), luces = []; pie.liso = ru.liso = true; pie.cyl(R * 1.08, R * 1.12, 0.085, 20, 0, -0.06, 0, 0x8A5A34, NO); pie.cyl(R * 1.09, R * 1.09, 0.006, 20, 0, 0.024, 0, ALBERO, NO);
  ru.cyl(R, R, 0.02, 20, 0, 0.032, 0, 0xB98350, NO); ru.cyl(R * 0.2, R * 0.24, 0.4, 12, 0, 0.05, 0, BLANCO, NO); for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * PI; ru.cbox(0.05, 0.12, 0.008, Math.sin(a) * R * 0.225, 0.25, Math.cos(a) * R * 0.225, i % 2 ? AZUL : ROJO, { ...NO, ry: a }); }
  const S = 20, y0 = 0.4, y1 = 0.6, p = (i, r, y) => [Math.sin((i / S) * 2 * PI) * r, y, Math.cos((i / S) * 2 * PI) * r]; for (let i = 0; i < S; i++) { const c = i % 2 ? ROJO : BLANCO, a = p(i, R * 1.08, y0), b = p(i + 1, R * 1.08, y0); ru.tri(a, b, [0, y1, 0], c, [0, y0 - 1, 0], NO); ru.tri(a, b, [0, y1 - 0.01, 0], 0xEBDDBB, [0, y1 + 1, 0], NO); const d = p(i, R * 1.09, y0 - 0.055), e = p(i + 1, R * 1.09, y0 - 0.055); ru.quad(d, e, b, a, i % 2 ? AMARILLO : BLANCO, [0, y0, 0], NO); ru.quad(d, e, b, a, 0xEBDDBB, [(a[0] + b[0]), y0, (a[2] + b[2])], NO); const m = p(i + 0.5, R * 1.1, y0 - 0.027); ru.cbox(0.022, 0.022, 0.006, m[0], m[1], m[2], i % 2 ? ROJO : AZUL, { ...NO, ry: ((i + 0.5) / S) * 2 * PI, rz: 0.78 }); luces.push([p(i, R * 1.11, y0 + 0.004), p(i + 1, R * 1.11, y0 + 0.004), 0, 0]); if (i % 2 === 0) luces.push([a, [0, y1 + 0.006, 0], 0, i % 4 ? 4 : 5]); }
  ru.ico(0.025, 0, y1 + 0.02, 0, AMARILLO, NO); ru.cyl(0.004, 0.004, 0.12, 5, 0, y1 + 0.03, 0, HIERRO, NO); for (const l of [0, 2]) ru.tri([0, y1 + 0.15, 0], [0, y1 + 0.09, 0], [0.1, y1 + 0.12, 0], VERDE, [0.03, y1 + 0.12, l - 1], NO);
  const sitios = []; for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI, r = R * 0.73; ru.cyl(0.0045, 0.0045, y0 - 0.03, 5, Math.sin(a) * r, 0.05, Math.cos(a) * r, 0xC9A227, NO); sitios.push([a, r]); }
  return { pie: pie.build().geo, rueda: ru.build().geo, luces, sitios };
}

// ---------------- Los farolillos ----------------
// Uno, de papel, con pliegues; se dibujan todos juntos y de noche tienen luz dentro. fino: 2, con más lados; 0, el más ligero
export function farolillo(fino) {
  const S = [6, 7, 14][fino], F = [[0.0155, 0.007], ...(fino ? [[0.0135, 0.016], [0.006, 0.0225], [-0.006, 0.0225], [-0.0135, 0.016]] : [[0.008, 0.0215], [-0.008, 0.0215]]), [-0.0155, 0.007]], P = [], N = [], C = [], I = [], pon = (x, y, z, l) => { P.push(x, y - 0.024, z); const q = Math.hypot(x, y, z) || 1; N.push(x / q, y / q, z / q); C.push(l); return P.length / 3 - 1; };
  for (const [y, r] of F) for (let i = 0; i < S; i++) { const a = (i / S) * PI * 2, k = r * (i % 2 ? 0.88 : 1); pon(Math.cos(a) * k, y, Math.sin(a) * k, 1); } for (let j = 0; j < F.length - 1; j++) for (let i = 0; i < S; i++) { const a = j * S + i, b = j * S + ((i + 1) % S); I.push(a, b, a + S, b, b + S, a + S); }
  for (const y of [0.0165, -0.0165]) { const c = pon(0, y, 0, 0), v = Array.from({ length: S }, (_, i) => { const a = (i / S) * PI * 2; return pon(Math.cos(a) * 0.0072, y, Math.sin(a) * 0.0072, 0); }); for (let i = 0; i < S; i++) I.push(...(y > 0 ? [c, v[(i + 1) % S], v[i]] : [c, v[i], v[(i + 1) % S]])); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('papel', new THREE.Float32BufferAttribute(C, 1)); g.setIndex(I); return g;
}
export const PAPELES = [ROJO, BLANCO, VERDE, AMARILLO];
export function papel() { // su material: uE, cuánto lucen
  const u = { uE: { value: 0 } }, m = new THREE.MeshLambertMaterial(); m.onBeforeCompile = (s) => { s.uniforms.uE = u.uE; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float papel; varying float vPa;').replace('#include <begin_vertex>', '#include <begin_vertex>\n	vPa = papel;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uE; varying float vPa;').replace('#include <color_fragment>', '#include <color_fragment>\n	diffuseColor.rgb *= 0.25 + 0.75 * vPa;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n	totalEmissiveRadiance += diffuseColor.rgb * vPa * uE * 1.15;'); }; m.customProgramCacheKey = () => 'papel'; return { m, u };
}
// La cuerda de la carrera de cintas: dos postes, el cable y las cintas de colores
export function cintas(b, w) { for (const s of [-1, 1]) { b.box(0.022, 0.36, 0.022, (s * w) / 2, 0, 0, MADERA, NO); b.box(0.04, 0.03, 0.04, (s * w) / 2, 0, 0, BLANCO, NO); b.ico(0.017, (s * w) / 2, 0.37, 0, AMARILLO, NO); } b.cbox(w, 0.004, 0.004, 0, 0.33, 0, HIERRO, NO); const n = Math.round(w / 0.045), C = [ROJO, VERDE, AMARILLO, AZUL, 0xD9788A, BLANCO, 0x7A4FA0]; for (let i = 1; i < n; i++) { const x = -w / 2 + (w * i) / n; b.cyl(0.009, 0.009, 0.016, 6, x, 0.32, 0, C[i % 7], { ...NO, center: true, rz: PI / 2 }); b.cbox(0.008, 0.066, 0.002, x, 0.29, 0.004, C[i % 7], { ...NO, rz: ((i % 3) - 1) * 0.06 }); } }
