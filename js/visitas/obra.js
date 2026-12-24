// Suelos, paredes, techos y puertas de los edificios que se visitan. Cada sala es una planta convexa con su techo; las paredes dejan los mismos huecos
// que tiene el edificio por fuera (huecos.js) y los que comunican unas salas con otras. En metros, con las coordenadas del modelo.
import * as THREE from '../lib/three.min.js';
import { Taller, mat, madera, M } from '../casa-taller.js';
import { LADO } from '../casa-texturas.js';
import { cotas } from './huecos.js';

const PI = Math.PI, resta = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const CAL = mat(0xFBF7EC, 'cal', 0.95), VIGA = madera(0x6B452C, 0.7), MARMOL = mat(0xE8DCC4, 'marmol', 0.3);

// Polígono plano (convexo) que mira hacia N. uv(p) → [u, v] en metros
export function plano(t, m, Q, N, uv) {
  const L = LADO[m.l]; for (let i = 1; i + 1 < Q.length; i++) { let T = [Q[0], Q[i], Q[i + 1]]; const a = resta(T[1], T[0]), b = resta(T[2], T[0]), c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; if (Math.hypot(...c) < 1e-6) continue; if (c[0] * N[0] + c[1] * N[1] + c[2] * N[2] < 0) T = [T[0], T[2], T[1]]; t.add(m, T.flat(), [...N, ...N, ...N], T.flatMap((p) => { const q = uv(p); return [q[0] / L, q[1] / L]; })); }
}
// Lo mismo con una inclinación por esquina, para lo curvo
export function curvo(t, m, Q, NN, U) { const L = LADO[m.l], a = resta(Q[1], Q[0]), b = resta(Q[2], Q[0]), c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], ok = c[0] * NN[0][0] + c[1] * NN[0][1] + c[2] * NN[0][2] > 0; for (const I of ok ? [[0, 1, 2], [0, 2, 3]] : [[0, 2, 1], [0, 3, 2]]) t.add(m, I.flatMap((i) => Q[i]), I.flatMap((i) => NN[i]), I.flatMap((i) => [U[i][0] / L, U[i][1] / L])); }
export const piso = (t, m, P, y, arriba = true) => plano(t, m, P.map((p) => [p[0], y, p[1]]), [0, arriba ? 1 : -1, 0], (p) => [p[0], p[2]]);
export const rect = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

// Las paredes de una sala: { a, d, n, l } con n hacia dentro
export function paredes(P) { const n = P.length, c = [0, 1].map((k) => P.reduce((s, p) => s + p[k], 0) / n), R = []; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.02) continue; const d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; let q = [-d[1], d[0]]; if ((c[0] - a[0]) * q[0] + (c[1] - a[1]) * q[1] < 0) q = [-q[0], -q[1]]; R.push({ a, d, n: q, l, i }); } return R; }

// Un hueco visto desde una pared de dentro: su contorno en las medidas de esa pared, o null si no es suyo. g: grueso hasta la calle
export function enPared(w, h, tope = 1.3) {
  if (h.n[0] * w.n[0] + h.n[1] * w.n[1] > -0.97) return null; const x = h.o[0] - w.a[0], z = h.o[2] - w.a[1], g = -(x * w.n[0] + z * w.n[1]), u0 = x * w.d[0] + z * w.d[1]; if (g < -0.2 || g > tope || u0 < 0 || u0 > w.l) return null;
  const s = h.d[0] * w.d[0] + h.d[1] * w.d[1] > 0 ? 1 : -1, Q = h.poly.map(([u, v]) => [u0 + u * s, h.o[1] + v]); if (s < 0) Q.reverse(); return { Q, g, h, u: u0, u0: Math.min(...Q.map((q) => q[0])), u1: Math.max(...Q.map((q) => q[0])) };
}
// Alturas de un contorno convexo en un punto de su ancho: [abajo, arriba]
const corte = (Q, u) => { let a = 1e9, b = -1e9; for (let i = 0; i < Q.length; i++) { const p = Q[i], q = Q[(i + 1) % Q.length]; if (Math.abs(p[0] - q[0]) < 1e-6) { if (Math.abs(p[0] - u) < 1e-6) { a = Math.min(a, p[1], q[1]); b = Math.max(b, p[1], q[1]); } continue; } if ((p[0] - u) * (q[0] - u) > 1e-12) continue; const v = p[1] + ((q[1] - p[1]) * (u - p[0])) / (q[0] - p[0]); a = Math.min(a, v); b = Math.max(b, v); } return [a, b]; };

// Una pared con sus huecos. y: suelo · alto(u): hasta dónde sube · cortes: puntos en los que cambia alto · capas: [[hasta qué altura, material]…]
export function pared(t, w, H, y, alto, cortes, capas) {
  const X = new Set([0, w.l, ...cortes.filter((u) => u > 0 && u < w.l)]); for (const h of H) for (const q of h.Q) if (q[0] > 0 && q[0] < w.l) X.add(q[0]); const U = [...X].sort((a, b) => a - b), N = [w.n[0], 0, w.n[1]], p = (u, v) => [w.a[0] + w.d[0] * u, v, w.a[1] + w.d[1] * u], uv = (q) => [(q[0] - w.a[0]) * w.d[0] + (q[2] - w.a[1]) * w.d[1] + w.i * 0.37, -q[1]];
  for (let i = 0; i + 1 < U.length; i++) {
    const a = U[i], b = U[i + 1]; if (b - a < 1e-4) continue; const e = 1e-5, m = (a + b) / 2, S = H.filter((h) => h.u0 < m && h.u1 > m).map((h) => [corte(h.Q, a + e), corte(h.Q, b - e)]).sort((p1, q1) => p1[0][0] - q1[0][0]); let ya = y, yb = y;
    const pon = (y0a, y0b, y1a, y1b) => { let q = [[a, y0a], [b, y0b], [b, Math.max(y0b, y1b)], [a, Math.max(y0a, y1a)]], de = -1e9; for (const [tope, mt] of capas) { const L = franja(q, de, tope); de = tope; if (L.length > 2) plano(t, mt, L.map((v) => p(v[0], v[1])), N, uv); } };
    for (const [A, B] of S) { if (A[0] > ya + 1e-3 || B[0] > yb + 1e-3) pon(ya, yb, A[0], B[0]); ya = Math.max(ya, A[1]); yb = Math.max(yb, B[1]); } const ta = alto(a), tb = alto(b); if (ta > ya + 1e-3 || tb > yb + 1e-3) pon(ya, yb, ta, tb);
  }
}
const franja = (P, y0, y1) => { let Q = P; for (const [y, s] of [[y0, 1], [y1, -1]]) { const R = []; for (let i = 0; i < Q.length; i++) { const a = Q[i], b = Q[(i + 1) % Q.length], da = (a[1] - y) * s, db = (b[1] - y) * s; if (da >= -1e-9) R.push(a); if (da * db < -1e-14) { const k = da / (da - db); R.push([a[0] + (b[0] - a[0]) * k, y]); } } Q = R; if (Q.length < 3) return []; } return Q; };

// El grueso de la pared en un hueco: jambas, dintel o arco y alféizar. v0 a v1: de la cara de dentro hacia fuera
export function derrame(t, m, w, Q, v0, v1, o = {}) {
  const c = [Q.reduce((s, q) => s + q[0], 0) / Q.length, Q.reduce((s, q) => s + q[1], 0) / Q.length], p = (u, y, v) => [w.a[0] + w.d[0] * u - w.n[0] * v, y, w.a[1] + w.d[1] * u - w.n[1] * v]; let largo = 0;
  for (let i = 0; i < Q.length; i++) {
    const a = Q[i], b = Q[(i + 1) % Q.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 1e-4) continue; let nu = -(b[1] - a[1]) / l, nv = (b[0] - a[0]) / l; if (nu * (c[0] - a[0]) + nv * (c[1] - a[1]) < 0) { nu = -nu; nv = -nv; } largo += l; const abajo = nv > 0.98; if (abajo && o.suelo === null) continue;
    const mt = abajo ? o.suelo || o.alfeizar || m : m, N = [w.d[0] * nu, nv, w.d[1] * nu], L0 = largo - l; plano(t, mt, [p(a[0], a[1], v0), p(b[0], b[1], v0), p(b[0], b[1], v1), p(a[0], a[1], v1)], N, (q) => [(q[0] - w.a[0]) * -w.n[0] + (q[2] - w.a[1]) * -w.n[1], abajo ? (q[0] - w.a[0]) * w.d[0] + (q[2] - w.a[1]) * w.d[1] : L0 + Math.hypot((q[0] - w.a[0]) * w.d[0] + (q[2] - w.a[1]) * w.d[1] - a[0], q[1] - a[1])]);
  }
}
// Caja pegada a una pared: de u0 a u1, de y0 a y1 y de v0 a v1 hacia dentro
export const pega = (t, m, w, u0, u1, y0, y1, v0, v1, o = {}) => { const c = (u0 + u1) / 2, z = (v0 + v1) / 2; t.push(w.a[0] + w.d[0] * c + w.n[0] * z, y0, w.a[1] + w.d[1] * c + w.n[1] * z, Math.atan2(-w.d[1], w.d[0])); t.box(m, u1 - u0, y1 - y0, v1 - v0, 0, 0, 0, { b: 0, ...o }); t.pop(); };

// La moldura que rodea por dentro una puerta (de madera) o una ventana (de yeso). Q: contorno en la pared · y: suelo
export function cerco(t, m, w, Q, y, puerta, curvo) {
  const a = puerta ? 0.1 : 0.07, g = puerta ? 0.024 : 0.018, U = Q.map((q) => q[0]), V = Q.map((q) => q[1]), u0 = Math.min(...U), u1 = Math.max(...U), y0 = puerta ? y : Math.min(...V), y1 = Math.max(...V), B = { b: 0.006 };
  if (!curvo && Q.length < 7) { for (const [b, c, d, e] of [[u0 - a, u0, y0, y1], [u1, u1 + a, y0, y1], [u0 - a, u1 + a, y1, y1 + a]]) pega(t, m, w, b, c, d, e, 0, g, B); if (puerta) pega(t, m, w, u0 - a - 0.025, u1 + a + 0.025, y1 + a, y1 + a + 0.03, 0, g + 0.02, B); else pega(t, m, w, u0 - a - 0.02, u1 + a + 0.02, y0 - 0.05, y0, 0, g + 0.035, B); return; }
  const cu = (u0 + u1) / 2, cv = puerta ? Math.min(y1, Math.max(...Q.filter((q) => Math.abs(q[0] - u0) < 0.02 || Math.abs(q[0] - u1) < 0.02).map((q) => q[1]))) : (y0 + y1) / 2;
  for (let i = 0; i < Q.length; i++) { let p = Q[i], q = Q[(i + 1) % Q.length]; if (puerta && p[1] < y + 0.05 && q[1] < y + 0.05) continue; p = [p[0], Math.max(p[1], y0)]; q = [q[0], Math.max(q[1], y0)]; const l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 0.02) continue; let nx = (q[1] - p[1]) / l, ny = -(q[0] - p[0]) / l; const mu = (p[0] + q[0]) / 2, mv = (p[1] + q[1]) / 2; if (nx * (mu - cu) + ny * (mv - Math.min(cv, mv)) < 0) { nx = -nx; ny = -ny; }
    const x = mu + nx * a * 0.5, v = mv + ny * a * 0.5; t.push(w.a[0] + w.d[0] * x + w.n[0] * g * 0.5, v, w.a[1] + w.d[1] * x + w.n[1] * g * 0.5, Math.atan2(-w.d[1], w.d[0]), 1, 0, Math.atan2(q[1] - p[1], q[0] - p[0])); t.box(m, l + (Q.length > 7 && l < 0.6 ? 0.035 : 0), a, g, 0, -a / 2, 0, { b: 0 }); t.pop(); }
}

// ---------------- Techos ----------------
// Todos valen para salas rectangulares; la sala dice en qué dirección va el caballete o el eje de la bóveda (eje: 'z' o 'x')
export const cajaDe = (P) => { const X = P.map((p) => p[0]), Z = P.map((p) => p[1]); return [Math.min(...X), Math.max(...X), Math.min(...Z), Math.max(...Z)]; };
const punta = (t) => Math.sqrt(Math.max(0, 2.25 - (Math.abs(t) + 0.5) ** 2)) * Math.SQRT1_2; // arco apuntado, de 0 en los lados a 1 en el centro
// Perfil del techo: a qué altura está en cada punto de la sala
export function perfil(s) {
  const [x0, x1, z0, z1] = cajaDe(s.P), y = s.y + s.h, sube = (s.sube || 0), c = s.eje === 'x' ? 2 : 0, m = c ? (z0 + z1) / 2 : (x0 + x1) / 2, R = c ? (z1 - z0) / 2 : (x1 - x0) / 2, de = (x, z) => ((c ? z : x) - m) / R;
  if (s.techo === 'canon') return { f: (x, z) => y + sube * Math.sqrt(Math.max(0, 1 - de(x, z) ** 2)), c, m, R, cortes: Array.from({ length: 17 }, (_, i) => m - Math.cos((i / 16) * PI) * R) };
  if (s.techo === 'ojival') return { f: (x, z) => y + sube * punta(de(x, z)), c, m, R, cortes: Array.from({ length: 17 }, (_, i) => m - Math.cos((i / 16) * PI) * R) };
  if (s.techo === 'cupula') { const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, r = (x1 - x0) / 2, K = Array.from({ length: 17 }, (_, i) => -Math.cos((i / 16) * PI) * r); return { f: (x, z) => y + Math.sqrt(Math.max(0, 2 * r * r - (x - cx) ** 2 - (z - cz) ** 2)), c: 0, m: cx, R: r, cx, cz, cortes: K.map((k) => cx + k), cortesZ: K.map((k) => cz + k) }; }
  if (s.techo === 'par') return { f: (x, z) => y + sube * (1 - Math.abs(de(x, z))), c, m, R, cortes: [m] };
  if (s.techo === 'agua') return { f: (x, z) => y + sube * (1 + de(x, z) * (s.hacia || 1)) / 2, c, m, R, cortes: [] };
  if (s.techo === 'concha') { const [A, B] = s.P, cx = (A[0] + B[0]) / 2, cz = (A[1] + B[1]) / 2, r = (x, z) => { const a = x - cx, b = z - cz; if (Math.abs(a) + Math.abs(b) < 1e-6) return 0; for (let i = 1; i < s.P.length; i++) { const p = s.P[i], q = s.P[(i + 1) % s.P.length], ex = q[0] - p[0], ez = q[1] - p[1], d = a * ez - b * ex; if (Math.abs(d) < 1e-9) continue; const t = ((p[0] - cx) * ez - (p[1] - cz) * ex) / d, u = Math.abs(ex) > Math.abs(ez) ? (cx + a * t - p[0]) / ex : (cz + b * t - p[1]) / ez; if (t > 0 && u >= -1e-6 && u <= 1 + 1e-6) return Math.min(1, 1 / t); } return 1; }; return { f: (x, z) => y + sube * Math.sqrt(Math.max(0, 1 - r(x, z) ** 2)), c: 0, m: cx, R: (x1 - x0) / 2, cx, cz, cortes: Array.from({ length: 17 }, (_, i) => cx - Math.cos((i / 16) * PI) * (x1 - x0) / 2) }; }
  return { f: () => y, c, m, R, cortes: [] };
}
export function techo(t, s, q = 1) {
  const [x0, x1, z0, z1] = cajaDe(s.P), p = perfil(s), m = s.mTecho || CAL, y = s.y + s.h, ex = p.c ? [x0, x1] : [z0, z1], pt = (a, b) => (p.c ? [b, 0, a] : [a, 0, b]), W = p.R, larg = ex[1] - ex[0], viga = s.mViga || VIGA; // a: a lo ancho · b: a lo largo
  if (s.techo === 'canon') {
    const n = 16; for (let i = 0; i < n; i++) { const A = PI - (i / n) * PI, B = PI - ((i + 1) / n) * PI, P = (g) => { const a = p.m + Math.cos(g) * W; return { a, y: y + Math.sin(g) * s.sube, n: [-Math.cos(g) * s.sube, -Math.sin(g) * W] }; }, u = P(A), v = P(B), N = (k) => { const l = Math.hypot(...k.n), r = pt(k.n[0] / l, 0); return [r[0], k.n[1] / l, r[2]]; }, V = (k, b) => { const r = pt(k.a, b); return [r[0], k.y, r[2]]; }; curvo(t, m, [V(u, ex[0]), V(v, ex[0]), V(v, ex[1]), V(u, ex[1])], [N(u), N(v), N(v), N(u)], [[i * W * 0.19, 0], [(i + 1) * W * 0.19, 0], [(i + 1) * W * 0.19, larg], [i * W * 0.19, larg]]); }
    if (s.arcos) for (const b of s.arcos) arcoFajon(t, s.mArco || CAL, (g) => { const a = p.m + Math.cos(g) * W; return [a, y + Math.sin(g) * s.sube]; }, b, s.anchoArco || 0.5, 0.14, pt, p.m, y);
    return;
  }
  if (s.techo === 'ojival') { // bóveda apuntada, con sus nervios: un arco entre tramo y tramo, los cruceros y el espinazo
    const n = 16, A = Array.from({ length: n + 1 }, (_, i) => -Math.cos((i / n) * PI)), V = (u, e, k = 0) => { const r = pt(p.m + u * W, e); return [r[0], y + s.sube * punta(u) - k, r[2]]; }, N = (u) => { const g = Math.min(8, ((Math.abs(u) + 0.5) / Math.sqrt(Math.max(0.02, 2.25 - (Math.abs(u) + 0.5) ** 2))) * Math.SQRT1_2 * (s.sube / W)) * (Math.sign(u) || 1), l = Math.hypot(1, g), r = pt(-g / l, 0); return [r[0], -1 / l, r[2]]; };
    for (let i = 0; i < n; i++) { const a = A[i], b = A[i + 1], na = N(i === n / 2 ? 1e-6 : a), nb = N(i === n / 2 - 1 ? -1e-6 : b); curvo(t, m, [V(a, ex[0]), V(b, ex[0]), V(b, ex[1]), V(a, ex[1])], [na, nb, nb, na], [[i * 0.4, 0], [i * 0.4 + 0.4, 0], [i * 0.4 + 0.4, larg], [i * 0.4, larg]]); }
    const mn = s.mArco || CAL, g = s.gNervio || 0.09, T = s.arcos || [], nervio = (F, r) => { const P = []; for (let i = 0; i <= 14; i++) { const u = -Math.cos((i / 14) * PI); P.push(V(u, F(u), r * 0.55)); } t.tubo(mn, P, r, { n: q > 1 ? 24 : 14, seg: 6 }); }; for (const e of T) nervio(() => e, g * 1.35); if (s.cruceros !== false) for (let i = 0; i + 1 < T.length; i++) for (const k of [-1, 1]) nervio((u) => (T[i] + T[i + 1]) / 2 + (u * k * (T[i + 1] - T[i])) / 2, g * 0.8);
    const c = pt(p.m, (ex[0] + ex[1]) / 2); t.push(c[0], y + s.sube - 0.11, c[2], p.c ? PI / 2 : 0); t.box(mn, g * 1.5, g * 1.3, larg, 0, 0, 0, { b: 0, g: 2 }); t.pop(); return;
  }
  if (s.techo === 'cupula') { // pechinas, anillo, tambor y media naranja con sus costillas
    const k = cotas(s), n = 32, P = (a, r, h) => [p.cx + Math.cos(a) * r, h, p.cz + Math.sin(a) * r], NE = (a, r, h) => { const l = Math.hypot(r, h) || 1; return [(-Math.cos(a) * r) / l, -h / l, (-Math.sin(a) * r) / l]; }, mc = s.mArco || CAL, md = s.mDomo || m, al = (r) => k.y + Math.sqrt(Math.max(0, 2 * k.R * k.R - r * r)), borde = (a) => k.R / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
    for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI + PI / 4, b = ((i + 1) / n) * 2 * PI + PI / 4, M4 = 5; for (let j = 0; j < M4; j++) { const f = (g, e) => k.r + (borde(g) - k.r) * e, r = [f(a, j / M4), f(b, j / M4), f(b, (j + 1) / M4), f(a, (j + 1) / M4)], g = [a, b, b, a]; curvo(t, m, r.map((v, h) => P(g[h], v, al(v))), r.map((v, h) => NE(g[h], v, al(v) - k.y)), r.map((v, h) => [g[h] * k.r, v])); }
      if (s.tambor) curvo(t, m, [P(a, k.r, k.anillo), P(b, k.r, k.anillo), P(b, k.r, k.tambor), P(a, k.r, k.tambor)], [NE(a, 1, 0), NE(b, 1, 0), NE(b, 1, 0), NE(a, 1, 0)], [[a * k.r, 0], [b * k.r, 0], [b * k.r, s.tambor], [a * k.r, s.tambor]]);
      const D = 7, h = k.alto - k.tambor; for (let j = 0; j < D; j++) { const A = (j / D) * PI / 2, B = ((j + 1) / D) * PI / 2, v = (g, e) => P(g, Math.cos(e) * k.r, k.tambor + Math.sin(e) * h), w = (g, e) => NE(g, Math.cos(e) * h, Math.sin(e) * k.r); curvo(t, md, [v(a, A), v(b, A), v(b, B), v(a, B)], [w(a, A), w(b, A), w(b, B), w(a, B)], [[a * k.r, j * 0.6], [b * k.r, j * 0.6], [b * k.r, j * 0.6 + 0.6], [a * k.r, j * 0.6 + 0.6]]); } }
    for (const [h, r, g] of [[k.anillo, k.r, 0.13], [k.anillo + 0.2, k.r, 0.07], ...(s.tambor ? [[k.tambor, k.r, 0.12]] : [])]) t.aro(mc, r, g, p.cx, h, p.cz, { rx: PI / 2, n: 32, seg: 6 });
    const nc = s.costillas ?? 8; for (let i = 0; i < nc; i++) { const a = ((i + 0.5) / nc) * 2 * PI, h = k.alto - k.tambor; t.tubo(mc, Array.from({ length: 8 }, (_, j) => { const e = (j / 7) * 1.44; return P(a, Math.cos(e) * (k.r - 0.02), k.tambor + Math.sin(e) * (h - 0.02)); }), 0.07, { n: 14, seg: 5 }); if (s.tambor) t.cil(mc, 0.09, 0.09, s.tambor, p.cx + Math.cos(a) * (k.r - 0.03), k.anillo, p.cz + Math.sin(a) * (k.r - 0.03), { seg: 8, b: 0 }); } t.aro(mc, k.r * 0.16, 0.08, p.cx, k.alto - 0.1, p.cz, { rx: PI / 2, n: 18 }); return;
  }
  if (s.techo === 'concha') { // cuarto de esfera: la planta empieza por el lado abierto (sus dos primeras esquinas) y sigue por la curva
    const Q = [...s.P.slice(1), s.P[0]], n = 7, V = (q, g) => [p.cx + (q[0] - p.cx) * Math.cos(g), y + s.sube * Math.sin(g), p.cz + (q[1] - p.cz) * Math.cos(g)], N = (q, g) => { const a = (p.cx - q[0]) * Math.cos(g) / W, b = -Math.sin(g) * W / s.sube, d = (p.cz - q[1]) * Math.cos(g) / W, l = Math.hypot(a, b, d) || 1; return [a / l, b / l, d / l]; };
    for (let i = 0; i + 1 < Q.length; i++) for (let k = 0; k < n; k++) { const A = (k / n) * PI / 2, B = ((k + 1) / n) * PI / 2, a = Q[i], b = Q[i + 1]; curvo(t, m, [V(a, A), V(b, A), V(b, B), V(a, B)], [N(a, A), N(b, A), N(b, B), N(a, B)], [[i, k], [i + 1, k], [i + 1, k + 1], [i, k + 1]]); }
    return;
  }
  if (s.techo === 'par' || s.techo === 'agua') {
    const L = s.techo === 'par' ? [[p.m - W, p.m], [p.m, p.m + W]] : [[p.m - W, p.m + W]], h = (a) => { const r = pt(a, 0); return p.f(r[0], r[2]); };
    for (const [a, b] of L) { const ya = h(a + 1e-6), yb = h(b - 1e-6), l = Math.hypot(b - a, yb - ya), r = pt((yb - ya) / l, 0), N = [r[0], -(b - a) / l, r[2]], V = (k, yy, e) => { const c = pt(k, e); return [c[0], yy, c[2]]; }; plano(t, m, [V(a, ya, ex[0]), V(b, yb, ex[0]), V(b, yb, ex[1]), V(a, ya, ex[1])], N, (k) => [p.c ? k[0] : k[2], Math.hypot((p.c ? k[2] : k[0]) - a, k[1] - ya)]); }
    const n = Math.max(1, Math.round(larg / (s.cada || 2.4))), g = s.gViga || 0.16; if (s.vigas !== false) for (let i = 0; i <= n; i++) { // cerchas: par, tirante y pendolón
      const e = Math.min(ex[1] - 0.09, Math.max(ex[0] + 0.09, ex[0] + (larg * i) / n)); for (const [a, b] of L) { const ya = h(a + 1e-6), yb = h(b - 1e-6), l = Math.hypot(b - a, yb - ya), c = pt((a + b) / 2, e), an = Math.atan2(yb - ya, b - a); t.push(c[0], (ya + yb) / 2 - g * 0.55, c[2], p.c ? -PI / 2 : 0, 1, 0, an); t.box(viga, l, g, g * 0.75, 0, -g / 2, 0, { b: 0.008, g: 0 }); t.pop(); }
      if (s.techo === 'par' && s.tirante !== false) { const c = pt(p.m, e); t.push(c[0], y - 0.02, c[2], p.c ? PI / 2 : 0); t.box(viga, W * 2, g, g * 0.8, 0, 0, 0, { b: 0.008, g: 0 }); t.box(viga, g * 0.7, s.sube * 0.88, g * 0.7, 0, g, 0, { b: 0.006 }); if (s.sube > 1.4) for (const k of [-1, 1]) { t.push(k * W * 0.27, g + s.sube * 0.3, 0, 0, 1, 0, k * -0.75); t.box(viga, g * 0.6, s.sube * 0.62, g * 0.6, 0, -s.sube * 0.31, 0, { b: 0.006 }); t.pop(); } t.pop(); }
    }
    if (s.vigas !== false) for (let k = 1, c = Math.max(1, Math.round(W / 1.2)); k < c + 1; k++) for (const lado of s.techo === 'par' ? [-1, 1] : [1]) { const a = s.techo === 'par' ? p.m + lado * W * (1 - k / (c + 0.35)) : p.m - W + (2 * W * k) / (c + 1), r = pt(a, (ex[0] + ex[1]) / 2); t.push(r[0], h(a) - 0.09, r[2], p.c ? PI / 2 : 0); t.box(viga, 0.07, 0.08, larg, 0, 0, 0, { b: 0, g: 2 }); t.pop(); } // correas
    return;
  }
  piso(t, m, s.P, y, false);
  if (s.techo === 'vigas') { const aLoX = s.eje !== 'x', L = aLoX ? [x0, x1, z0, z1] : [z0, z1, x0, x1], n = Math.max(2, Math.round((L[1] - L[0]) / (s.cada || 0.75))), g = s.gViga || 0.15; for (let i = 1; i < n; i++) { const a = L[0] + ((L[1] - L[0]) * i) / n, c = (L[2] + L[3]) / 2; t.push(aLoX ? a : c, y - g + 0.01, aLoX ? c : a, aLoX ? 0 : PI / 2); t.box(viga, g * 0.85, g, L[3] - L[2], 0, 0, 0, { b: 0, g: 2 }); t.pop(); } }
  if (s.techo === 'moldura') for (const w of paredes(s.P)) { pega(t, m, w, 0, w.l, y - 0.09, y, 0, 0.1); pega(t, m, w, 0, w.l, y - 0.16, y - 0.12, 0, 0.05); }
  void q;
}
function arcoFajon(t, m, f, b, an, gr, pt, med, y) { // arco que refuerza la bóveda, y sus pilastras aparte (sitios.js)
  const n = 16; for (let i = 0; i < n; i++) { const A = (i / n) * PI, B = ((i + 1) / n) * PI, P = (g, dentro) => { const [a, h] = f(g), k = dentro ? 1 - gr / Math.max(0.5, Math.abs(f(0)[0] - med)) : 1.001; return [med + (a - med) * k, y + (h - y) * (dentro ? 1 - gr / Math.max(0.5, f(PI / 2)[1] - y) : 1.001)]; }, V = (q, e) => { const r = pt(q[0], e); return [r[0], q[1], r[2]]; }, a0 = P(A, 1), b0 = P(B, 1), a1 = P(A, 0), b1 = P(B, 0), e0 = b - an / 2, e1 = b + an / 2, nn = (g) => { const r = pt(-Math.cos(g), 0); return [r[0], -Math.sin(g), r[2]]; };
    curvo(t, m, [V(a0, e0), V(b0, e0), V(b0, e1), V(a0, e1)], [nn(A), nn(B), nn(B), nn(A)], [[0, i * 0.4], [0, i * 0.4 + 0.4], [an, i * 0.4 + 0.4], [an, i * 0.4]]);
    for (const [e, s] of [[e0, -1], [e1, 1]]) { const r = pt(0, s); plano(t, m, [V(a0, e), V(b0, e), V(b1, e), V(a1, e)], [r[0], 0, r[2]], (q) => [q[0] + q[2], q[1]]); } }
}

// ---------------- Puertas ----------------
// Una hoja de madera con cuarterones, de ancho w, hacia +x desde el gozne y mirando a ±z. poly: por si acaba en arco
export function hoja(t, m, w, h, o = {}) {
  const g = o.g || 0.05, claro = mat(new THREE.Color(m.c).multiplyScalar(1.22).getHex(), 'veta', 0.5), osc = mat(new THREE.Color(m.c).multiplyScalar(0.72).getHex(), 'veta', 0.6);
  if (o.arco) { // media hoja de una puerta de medio punto: llega hasta el centro del arco
    const R = o.arco, P = [[0, 0], [w, 0], [w, h + R]]; for (let i = 9; i >= 0; i--) { const a = (i / 9) * (PI / 2); P.push([R - Math.cos(a) * R, h + Math.sin(a) * R]); } t.tabla(m, P.map(([a, b]) => [Math.min(a, w), b]), g, 0, 0, 0, { b: 0.004 });
  } else if (o.punta) { const P = [[0, 0], [w, 0]]; for (let i = 0; i <= 9; i++) { const u = i / 9; P.push([w * (1 - u), h + Math.sqrt(Math.max(0, 2.25 - (u + 0.5) ** 2)) * w]); } t.tabla(m, P, g, 0, 0, 0, { b: 0.004 }); // y la de una ojiva
  } else t.box(m, w, h, g, w / 2, 0, 0, { b: 0.004 });
  if (o.cristal) { const c = mat(0xCFE0E4, 'liso', 0.08); for (const s of [-1, 1]) t.box(c, w - 0.2, h * (1 - o.cristal) - 0.14, 0.008, w / 2, h * o.cristal + 0.02, s * (g / 2 + 0.001), { b: 0 }); }
  const F = o.cristal ? 1 : o.filas || 3, C = w > 0.9 ? 2 : 1, H = o.cristal ? h * o.cristal : h; for (let i = 0; i < F; i++) for (let k = 0; k < C; k++) { const pw = (w - 0.1) / C - 0.07, ph = (H - 0.12) / F - 0.08, x = 0.05 + ((w - 0.1) / C) * (k + 0.5), y = 0.08 + ((H - 0.12) / F) * i + 0.03; for (const s of [-1, 1]) { t.box(osc, pw, ph, 0.012, x, y, s * (g / 2 + 0.002), { b: 0 }); t.box(claro, pw - 0.06, ph - 0.06, 0.02, x, y + 0.03, s * (g / 2 + 0.006), { b: 0.006 }); } }
  for (const s of [-1, 1]) { t.box(M.laton, 0.03, 0.14, 0.014, w - 0.06, 0.96, s * (g / 2 + 0.008), { b: 0.003 }); t.box(M.laton, 0.09, 0.018, 0.02, w - 0.09, 1.06, s * (g / 2 + 0.035), { b: 0.004 }); }
}
// Una hoja de cristal con marco de aluminio
export function hojaVidrio(t, w, h) { const m = mat(0xD3D7DB, 'liso', 0.35, 0.5), g = 0.045; for (const x of [0.03, w - 0.03]) t.box(m, 0.06, h, g, x, 0, 0, { b: 0 }); for (const y of [0, h - 0.07]) t.box(m, w - 0.12, 0.07, g, w / 2, y, 0, { b: 0 }); for (const s of [-1, 1]) t.box(M.hierro, 0.025, 0.5, 0.025, w - 0.11, 0.85, s * 0.05, { b: 0 }); t.box(mat(0x2F6FA8, 'liso', 0.6), w - 0.12, 0.03, 0.006, w / 2, 1.35, 0, { b: 0 }); }
