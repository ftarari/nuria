// El altar que se monta en la plaza para la coronación de la Virgen (js/pueblo-coronacion.js): la tarima, el dosel, la escalera por la que se sube a
// ponerle la corona, las flores, el arco de la salida y las sillas. Todo va en metros, con el frente hacia +Z y el origen en el centro del sitio.
import { Builder } from './pueblo-modelos.js';
import { tubo, esf, gota, palo, vela, coronaReal } from './pueblo-pasos.js';

const PI = Math.PI, NO = { noao: true }, ORO = 0xC79A35, ORO2 = 0xE6C25E, SOMBRA = 0x8E6220, AZUL = 0x2B55A0, AZUL2 = 0x234888, BLANCO = 0xF4F0E6, CREMA = 0xE9E0CC, GRANA = 0x8E1F28, HOJA = 0x4A6B40;
const suerte = (a, b = 0) => { const s = Math.sin(a * 91.3 + b * 217.9) * 43758.5453; return s - Math.floor(s); };
export const TARIMA = 0.34, PASO = 1.92, GRADAS = 5, ESCALON = 0.2; // a qué altura quedan la tarima y lo alto del paso · las del coro, y lo que sube cada una

// Dónde va cada cosa en un sitio de W por D. coro, banda: si caben a los lados
export function reparto(W, D) {
  const zt = -D / 2, xp = W / 2 - (W > 12 ? 3.6 : W > 9 ? 2.6 : 1.7), zp = zt + 2.75, ex = xp - 1.5, xr = ex - 0.5, coro = W > 11, xl = Math.max(-W / 2 + (coro ? 2.5 : 0.2), xr - 5.8);
  return { W, D, zt, xp, zp, zv: zp - 0.2, ex, xr, xl, xa: (xl + xr) / 2, za: zt + 2.95, zf: zt + 4.05, xe: xr - 0.62, coro, banda: W / 2 - xp > 2.2, sale: D / 2 + 0.2 }; // xp, zp: el paso · ex: la escalera · xl, xr: la tarima · xa, za: el altar · xe: el escalón por donde se baja hacia la escalera
}

// Un centro de flores blancas sobre un pie. h: lo que levanta el pie
function ramo(b, x, z, h, e = 1, y = 0) {
  if (h) { tubo(b, 0.1 * e, 0.16 * e, 0.06, 8, x, y, z, ORO, NO); tubo(b, 0.05 * e, 0.07 * e, h - 0.1, 8, x, y + 0.05, z, BLANCO, NO); tubo(b, 0.13 * e, 0.05 * e, 0.1, 10, x, y + h - 0.07, z, ORO2, NO); }
  esf(b, 0.26 * e, x, y + h + 0.14 * e, z, HOJA, { noao: true, sy: 0.85, keep: true }); const n = b.lite ? 9 : 30; for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, a = i * 2.4 + x, u = 1 - 1.35 * k, q = Math.sqrt(Math.max(0, 1 - u * u)) * 0.27 * e; esf(b, (b.lite ? 0.1 : 0.062) * e, x + Math.cos(a) * q, y + h + (0.15 + u * 0.25) * e, z + Math.sin(a) * q, [0xFBF8F0, 0xF6F2E8, 0xF7E1DE, 0xFBF8F0, 0xEAF0F8][i % 5], { noao: true, jit: 0.05 }); }
}
// Una cortina de x0 a x1, con sus pliegues
function cortina(b, x0, x1, y0, y1, z, c, c2, ancho = 0.17) { const n = Math.max(2, Math.round((x1 - x0) / (b.lite ? ancho * 2 : ancho))), w = (x1 - x0) / n; for (let i = 0; i < n; i++) for (const [f, g] of [[0, 0.05], [0.5, -0.05]]) { const a = x0 + (i + f) * w, d = a + w / 2, za = z + g, zd = z - g; b.quad([a, y0, za], [d, y0, zd], [d, y1, zd], [a, y1, za], f ? c2 : c, [(a + d) / 2, (y0 + y1) / 2, z - 3], NO); } }

// P: lo que da reparto() · F: donde se apuntan las llamas · propio: si hay que ponerle suelo. Devuelve la geometría
export function hazAltar(P, F, lite, propio) {
  const b = new Builder(171, lite), { W, D, zt, xp, zp, zv, ex, xr, xl, xa, za, zf } = P, w = xr - xl, ce = (x0, x1) => (x0 + x1) / 2; b.liso = true; b.push(0, 0, 0, 0, 0.1);
  if (propio) { b.box(W, 0.6, D, 0, -0.588, 0, 0xD6C39C, NO); b.box(W + 0.2, 0.58, D + 0.2, 0, -0.59, 0, 0xB9A783, NO); }
  // La alfombra por donde sale la Virgen y la del altar
  { const z0 = zp + 1.7, z1 = D / 2; b.box(2.5, 0.022, z1 - z0, xp, 0, ce(z0, z1), AZUL, NO); for (const s of [-1, 1]) b.box(0.1, 0.028, z1 - z0, xp + s * 1.12, 0, ce(z0, z1), ORO2, NO); if (!b.lite) for (let i = 0; i < 90; i++) { const x = xp + (suerte(i, 1) - 0.5) * 2.1, z = z0 + suerte(i, 2) * (z1 - z0); b.cbox(0.055, 0.012, 0.04, x, 0.03, z, [0xF7D9DC, 0xFBF8F0, 0xF2B8C0][i % 3], { noao: true, ry: i }); } }
  // La tarima, con su faldón
  b.box(w, TARIMA - 0.02, zf - zt - 0.5, ce(xl, xr), 0, ce(zt + 0.5, zf), CREMA, NO); b.box(w + 0.06, 0.03, zf - zt - 0.46, ce(xl, xr), TARIMA - 0.03, ce(zt + 0.5, zf), 0xD8C7A2, NO); cortina(b, xl, xr, 0, TARIMA - 0.04, zf + 0.04, AZUL, AZUL2, 0.22); b.box(w, 0.035, 0.03, ce(xl, xr), TARIMA - 0.07, zf + 0.08, ORO2, NO);
  b.box(1.9, TARIMA / 2, 0.42, xa, 0, zf + 0.3, CREMA, NO); b.box(1.5, 0.018, 0.44, xa, TARIMA / 2, zf + 0.3, GRANA, NO); b.box(1.5, 0.018, 0.05, xa, TARIMA, zf, GRANA, NO); b.box(2.9, 0.016, 2.3, xa, TARIMA, za - 0.35, GRANA, NO); b.box(3.0, 0.012, 2.4, xa, TARIMA, za - 0.35, ORO, NO);
  b.box(0.9, TARIMA / 2, 0.42, P.xe, 0, zf + 0.3, CREMA, NO); b.box(0.7, 0.018, 0.44, P.xe, TARIMA / 2, zf + 0.3, AZUL, NO); b.box(0.7, 0.018, 0.05, P.xe, TARIMA, zf, AZUL, NO);
  if (P.coro) for (let k = 1; k < GRADAS; k++) { const h = k * ESCALON, z = zf - 0.55 - k * 0.74, q = xl - 0.32 + W / 2; b.box(q - 0.1, h - 0.02, 0.74, ce(-W / 2, xl - 0.22), 0, z, k % 2 ? CREMA : 0xE0D6BF, NO); b.box(q - 0.06, 0.025, 0.76, ce(-W / 2, xl - 0.22), h - 0.025, z, 0x8A5A34, NO); }
  // El dosel: columnas, cortinas azules y, detrás de la Virgen y del altar, un paño claro
  const x0 = xl - 0.1, x1 = Math.min(W / 2 - 0.05, xp + 1.55), H = 5.3, zc = zt + 0.32, cam = [[x0, xa - 1.15, 0], [xa - 1.15, xa + 1.15, 1], [xa + 1.15, xp - 1.3, 0], [xp - 1.3, x1, 1]];
  for (const [p, q, claro] of cam) { if (q - p < 0.1) continue; cortina(b, p, q, 0.05, H - 0.2, zc, claro ? BLANCO : AZUL, claro ? 0xE2DBC8 : AZUL2); b.quad([p, 0.05, zc - 0.08], [q, 0.05, zc - 0.08], [q, H - 0.2, zc - 0.08], [p, H - 0.2, zc - 0.08], 0xE6DFCE, [ce(p, q), 2, zc + 3], NO); if (!claro && !b.lite) for (let y = 1; y < 5; y++) for (let i = 0, n = Math.max(1, Math.floor((q - p) / 0.8)); i < n; i++) { const x = p + ((i + 0.5 + (y % 2) * 0.2) / n) * (q - p); if (x > p + 0.15 && x < q - 0.15) { gota(b, 0.075, x, y * 0.95 + 0.2, zc + 0.05, ORO2, { noao: true, sy: 1.5, sx: 0.6, sz: 0.25 }); for (const s of [-1, 1]) gota(b, 0.05, x + s * 0.075, y * 0.95 + 0.16, zc + 0.05, ORO, { noao: true, sy: 1.4, sx: 0.5, sz: 0.25, rz: s * -0.7 }); } } }
  for (const x of [x0, xa - 1.15, xa + 1.15, xp - 1.3, x1]) { tubo(b, 0.085, 0.1, H, 12, x, 0, zc + 0.06, 0xF1E9D6, { noao: true, keep: true }); tubo(b, 0.15, 0.17, 0.22, 10, x, 0, zc + 0.06, ORO, NO); tubo(b, 0.17, 0.1, 0.2, 10, x, H - 0.2, zc + 0.06, ORO2, NO); esf(b, 0.15, x, H + 0.2, zc + 0.06, ORO2, { noao: true, sy: 1.1 }); }
  b.box(x1 - x0 + 0.5, 0.22, 0.34, ce(x0, x1), H - 0.06, zc + 0.02, ORO, NO); b.box(x1 - x0 + 0.62, 0.06, 0.44, ce(x0, x1), H + 0.16, zc + 0.02, ORO2, NO);
  for (let i = 0, n = Math.round((x1 - x0) / 0.62); i < n; i++) { const a = x0 + ((i + 0.5) / n) * (x1 - x0), r = (x1 - x0) / n / 2; gota(b, r, a, H - 0.1, zc + 0.16, i % 2 ? AZUL : BLANCO, { noao: true, sy: 1.5, sz: 0.2 }); gota(b, 0.045, a, H - 0.1 - r * 1.5, zc + 0.2, ORO2, NO); } // la caída, en ondas
  // La ráfaga, detrás de la Virgen, y la M coronada, encima del altar
  if (!b.lite) for (let i = 0; i < 28; i++) { const a = (i / 28) * PI * 2, l = i % 2 ? 1.0 : 0.78; palo(b, [xp + Math.sin(a) * 0.62, 3.45 + Math.cos(a) * 0.62, zc + 0.12], [xp + Math.sin(a) * l * 1.1, 3.45 + Math.cos(a) * l * 1.1, zc + 0.12], 0.02, i % 2 ? ORO2 : ORO, NO, 0.008, 5); }
  { const y = 3.86, z = zc + 0.14; for (const [x, rz, l] of [[-0.34, 0, 0.66], [0.34, 0, 0.66], [-0.17, 0.48, 0.74], [0.17, -0.48, 0.74]]) b.cbox(0.085, l, 0.05, xa + x, y, z, ORO2, { noao: true, rz }); for (const s of [-1, 1]) for (const v of [-1, 1]) b.cbox(0.2, 0.05, 0.05, xa + s * 0.34, y + v * 0.33, z, ORO, NO); b.push(xa, y + 0.62, z, 0, 2.6); coronaReal(b, [ORO, SOMBRA, ORO2]); b.pop(); }
  // El altar, con su mantel, seis velas y una cruz detrás
  { const y = TARIMA; b.box(1.9, 0.9, 0.72, xa, y, za, BLANCO, NO); b.box(2.04, 0.05, 0.86, xa, y + 0.9, za, 0xFBF8F0, NO); b.box(2.06, 0.26, 0.012, xa, y + 0.66, za + 0.43, 0xFBF8F0, NO); b.box(2.06, 0.02, 0.016, xa, y + 0.66, za + 0.432, ORO2, NO); for (let i = 0; i < 3; i++) { gota(b, 0.15, xa + (i - 1) * 0.6, y + 0.36, za + 0.36, ORO2, { noao: true, sy: 1.3, sz: 0.12 }); b.cbox(0.03, 0.22, 0.02, xa + (i - 1) * 0.6, y + 0.36, za + 0.385, SOMBRA, NO); b.cbox(0.13, 0.03, 0.02, xa + (i - 1) * 0.6, y + 0.4, za + 0.385, SOMBRA, NO); }
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const x = xa + s * (0.52 + k * 0.17); tubo(b, 0.02, 0.06, 0.12, 8, x, y + 0.95, za + 0.2, ORO2, NO); vela(b, F, x, y + 1.07, za + 0.2, 0.3 + k * 0.04, 0.02); } tubo(b, 0.045, 0.02, 0.1, 10, xa, y + 1.02, za, ORO2, NO); tubo(b, 0.012, 0.045, 0.08, 10, xa, y + 0.95, za, ORO, NO); b.cbox(0.34, 0.025, 0.24, xa - 0.34, y + 0.975, za, 0x7A2430, NO); /* el cáliz y el misal */
    tubo(b, 0.05, 0.2, 0.1, 10, xa, y, zt + 0.75, ORO, NO); tubo(b, 0.035, 0.035, 1.55, 8, xa, y, zt + 0.75, ORO, NO); b.cbox(0.06, 0.86, 0.05, xa, y + 1.95, zt + 0.75, ORO2, NO); b.cbox(0.52, 0.06, 0.05, xa, y + 2.1, zt + 0.75, ORO2, NO);
    for (let i = 0; i < 5; i++) ramo(b, xa + (i - 2) * 0.46, za + 0.62, 0, 0.62, y - 0.04); }
  // El ambón, las sillas del clero y la mesa donde espera la corona
  { const x = xl + 0.62, z = zf - 0.6, y = TARIMA; b.box(0.5, 0.95, 0.4, x, y, z, BLANCO, NO); b.box(0.56, 0.05, 0.46, x, y + 0.95, z, ORO, NO); b.cbox(0.6, 0.03, 0.42, x, y + 1.1, z - 0.02, 0xE8DDC2, { noao: true, rx: -0.45 }); gota(b, 0.13, x, y + 0.55, z + 0.2, ORO2, { noao: true, sy: 1.3, sz: 0.15 }); }
  for (let i = 0; i < 5; i++) { const x = xa + (i - 2) * 0.72, z = zt + 0.98, y = TARIMA, m = i === 2; b.box(0.5, 0.42, 0.46, x, y, z, m ? ORO : 0x6B3A24, NO); b.box(0.46, 0.06, 0.42, x, y + 0.42, z + 0.02, GRANA, NO); b.box(0.5, m ? 0.95 : 0.7, 0.06, x, y + 0.42, z - 0.22, m ? ORO : 0x6B3A24, NO); b.box(0.36, m ? 0.62 : 0.42, 0.03, x, y + 0.56, z - 0.18, GRANA, NO); }
  { const x = xr - 0.42, z = zt + 2.0, y = TARIMA; b.box(0.56, 0.82, 0.5, x, y, z, 0xFBF8F0, NO); b.box(0.6, 0.04, 0.54, x, y + 0.82, z, ORO2, NO); b.box(0.4, 0.09, 0.36, x, y + 0.86, z, AZUL, NO); for (const s of [-1, 1]) for (const k of [-1, 1]) esf(b, 0.028, x + s * 0.2, y + 0.9, z + k * 0.18, ORO2, NO); }
  // La escalera, hasta lo alto del paso
  { const n = 12, z0 = zv + 0.5, l = 2.76 / n; b.box(0.86, PASO, 1.15, ex, 0, zv - 0.075, CREMA, NO); b.box(0.9, 0.05, 1.19, ex, PASO - 0.05, zv - 0.075, ORO, NO); b.box(0.7, 0.014, 1.12, ex, PASO, zv - 0.075, AZUL, NO); for (let i = 0; i < n; i++) { const h = PASO * (1 - (i + 1) / (n + 1)), z = z0 + (i + 0.5) * l; b.box(0.86, h, l + 0.004, ex, 0, z, CREMA, NO); b.box(0.62, 0.012, l + 0.006, ex, h, z, AZUL, NO); b.box(0.86, 0.02, 0.02, ex, h - 0.02, z + l / 2, ORO, NO); }
    const x = ex - 0.4, a = [x, PASO + 0.9, z0], q = [x, 1.05, z0 + 2.76]; palo(b, a, q, 0.028, ORO2); palo(b, [x, PASO + 0.9, zv - 0.62], a, 0.028, ORO2); for (let i = 0; i <= 6; i++) { const t = i / 6, z = z0 + t * 2.76, y = PASO * (1 - t); palo(b, [x, y, z], [x, y + 0.95, z], 0.018, ORO); } for (const z of [zv - 0.62, zv - 0.1]) palo(b, [x, PASO, z], [x, PASO + 0.9, z], 0.018, ORO); }
  // Flores en las esquinas de la tarima y a los lados de la alfombra
  ramo(b, xl + 0.25, zf - 0.05, 0.75, 1, TARIMA); ramo(b, xa - 1.35, zf - 0.05, 0.6, 0.9, TARIMA); ramo(b, xa + 1.35, zf - 0.05, 0.6, 0.9, TARIMA); if (xp + 1.55 < W / 2) ramo(b, xp + 1.45, zp + 2.1, 0.9, 1.05);
  // El arco de la salida, de follaje y flores
  { const z = D / 2 - 0.15, r = 1.75, h = 3.5; for (const s of [-1, 1]) { b.box(0.5, 0.28, 0.5, xp + s * r, 0, z, BLANCO, NO); b.box(0.56, 0.05, 0.56, xp + s * r, 0.28, z, ORO, NO); } const n = b.lite ? 16 : 34, p = (t) => { const L = h * 2 + PI * r, d = t * L; if (d < h) return [xp - r, 0.3 + d, z]; if (d > h + PI * r) return [xp + r, 0.3 + (L - d), z]; const a = PI - (d - h) / r; return [xp + Math.cos(a) * r, 0.3 + h + Math.sin(a) * r, z]; };
    const N = b.lite ? 14 : 40; for (let i = 0; i < N; i++) palo(b, p(i / N), p((i + 1) / N), 0.13, i % 2 ? HOJA : 0x3E5C37, { noao: true, keep: true }, 0.13, b.lite ? 5 : 8);
    if (!b.lite) for (let i = 0; i < 460; i++) { const [x, y, zz] = p((i + suerte(i, 3)) / 460), a = i * 2.4, q = 0.13 + suerte(i, 5) * 0.07; gota(b, 0.05 + suerte(i, 7) * 0.025, x + Math.cos(a) * q * (y > 3.8 || Math.abs(x - xp) > r - 0.05 ? 1 : 0.9), y + Math.sin(a * 1.7) * q * 0.8, zz + Math.sin(a) * q, [HOJA, 0x5F8450, 0x3E5C37, 0x6E9159][i % 4], { noao: true, sy: 1.5, sx: 0.7, sz: 0.4, rz: a, ry: a * 1.3 }); }
    const m = b.lite ? 34 : 230; for (let i = 0; i < m; i++) { const [x, y, zz] = p((i + 0.5) / m), a = i * 2.4, q = 0.19, R = b.lite ? 0.1 : [0.075, 0.05, 0.04][i % 3]; esf(b, R, x + Math.cos(a) * q, y + Math.sin(a * 1.7) * q * 0.85, zz + Math.abs(Math.sin(a)) * q * (i % 4 ? 1 : -1), [0xFBF8F0, 0xF2B8C0, 0xFBF8F0, 0x9FC0E6, 0xF6E7B8, 0xFBF8F0, 0xEFA3B4][i % 7], { noao: true, jit: 0.05, sy: 0.85 }); if (!b.lite && !(i % 3)) esf(b, R * 0.4, x + Math.cos(a) * (q + R * 0.8), y + Math.sin(a * 1.7) * q * 0.85, zz + (Math.abs(Math.sin(a)) * q + R * 0.6) * (i % 4 ? 1 : -1), 0xE9C94A, NO); }
    b.push(xp, 0.3 + h + r + 0.42, z, 0, 2.2); coronaReal(b, [ORO, SOMBRA, ORO2]); b.pop(); }
  b.pop(); return b.build().geo;
}
// Una silla, para el público. Se dibujan todas de una vez
export function hazSilla() { const b = new Builder(172, 0), c = 0xF1ECE0, o = 0xC79A35; b.liso = true; b.push(0, 0, 0, 0, 0.1); b.box(0.42, 0.035, 0.4, 0, 0.44, 0, c, NO); for (const s of [-1, 1]) { for (const k of [-1, 1]) b.box(0.03, 0.44, 0.03, s * 0.18, 0, k * 0.17, c, NO); b.box(0.03, 0.46, 0.03, s * 0.18, 0.46, -0.18, c, NO); } b.box(0.4, 0.14, 0.025, 0, 0.74, -0.18, c, NO); b.box(0.4, 0.02, 0.03, 0, 0.88, -0.18, o, NO); b.pop(); return b.build().geo; }
