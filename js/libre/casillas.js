// Lo que va suelto, visto en casillas: qué casillas pisa una casa o una calle libre, y el contorno de las calles de siempre.
// Solo cuentas. Las casas y las calles libres van en metros desde el centro del mundo; una casilla mide 5.
import { N } from '../pueblo-terreno.js';
import { eje, cercaDe, esPlaza, TIPOS, CASILLA as Q } from './trazado.js';
import { dentroDe } from './solares.js';

const M = (N * Q) / 2; // del centro al borde del mundo
export const casillaDe = (v) => Math.floor((v + M) / Q), centroCas = (i) => (i + 0.5) * Q - M;
export const cajaDe = (P) => { const X = P.map((p) => p[0]), Z = P.map((p) => p[1]); return [Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z)]; };
const guarda = new WeakMap();
// Casillas que toca un polígono, con la parte que cubre de cada una: [[i, parte de 0 a 1]]
export function pisadas(P) {
  let r = guarda.get(P); if (r) return r; r = []; const [x0, z0, x1, z1] = cajaDe(P);
  for (let y = Math.max(0, casillaDe(z0)); y <= Math.min(N - 1, casillaDe(z1)); y++) for (let x = Math.max(0, casillaDe(x0)); x <= Math.min(N - 1, casillaDe(x1)); x++) { let n = 0; for (let k = 0; k < 25; k++) if (dentroDe(P, x * Q - M + ((k % 5) + 0.5), y * Q - M + (Math.floor(k / 5) + 0.5))) n++; if (n) r.push([y * N + x, n / 25]); }
  guarda.set(P, r); return r;
}
// Las que cuentan como suyas: las que cubre a medias o más o, si no llega a ninguna, la que más cubra
export function suyas(P) { const L = pisadas(P), a = L.filter((q) => q[1] >= 0.48).map((q) => q[0]); if (a.length || !L.length) return a; return [L.reduce((m, q) => (q[1] > m[1] ? q : m))[0]]; }
// Casillas por las que pasa una calle libre, de seguido
export function deCalle(c) {
  if (esPlaza(c)) return suyas(eje(c)); let r = guarda.get(c.p); if (r) return r; r = []; const e = eje(c), g = Math.max(TIPOS[c.t].f, 2.6), [x0, z0, x1, z1] = cajaDe(e);
  for (let y = Math.max(0, casillaDe(z0 - g)); y <= Math.min(N - 1, casillaDe(z1 + g)); y++) for (let x = Math.max(0, casillaDe(x0 - g)); x <= Math.min(N - 1, casillaDe(x1 + g)); x++) if (cercaDe(e, centroCas(x), centroCas(y)).d < g) r.push(y * N + x);
  guarda.set(c.p, r); return r;
}

// Y todas las que pisa, aunque sea un poco
const rozan = new WeakMap();
export function rozaCalle(c) {
  let r = rozan.get(c.p); if (r) return r; if (esPlaza(c)) { r = pisadas(eje(c)).filter((q) => q[1] > 0.05).map((q) => q[0]); rozan.set(c.p, r); return r; } r = []; const e = eje(c), f = TIPOS[c.t].f, [x0, z0, x1, z1] = cajaDe(e);
  for (let y = Math.max(0, casillaDe(z0 - f)); y <= Math.min(N - 1, casillaDe(z1 + f)); y++) for (let x = Math.max(0, casillaDe(x0 - f)); x <= Math.min(N - 1, casillaDe(x1 + f)); x++) { const d = cercaDe(e, centroCas(x), centroCas(y)).d; if (d > f + 3.6) continue; let n = 0; if (d > f) for (let k = 0; k < 16 && n < 2; k++) if (cercaDe(e, x * Q - M + (k % 4) * 1.4 + 0.4, y * Q - M + (k >> 2) * 1.4 + 0.4).d < f - 0.15) n++; if (d <= f || n > 1) r.push(y * N + x); }
  rozan.set(c.p, r); return r;
}

// Las calles de siempre, para el trazado libre: es(i) dice si una casilla es calle. borde: metros hasta ellas, negativos si se está encima
// anillos: su contorno, con las casas al mismo lado que en el de las calles libres
export function callesViejas(es) {
  const S = new Uint8Array(N * N); let hay = false; for (let i = 0; i < N * N; i++) if (es(i)) { S[i] = 1; hay = true; } if (!hay) return null;
  const cerca = new Uint8Array(N * N), at = (x, y) => (x < 0 || y < 0 || x >= N || y >= N ? 0 : S[y * N + x]);
  for (let i = 0; i < N * N; i++) if (S[i]) { const x = i % N, y = Math.floor(i / N); for (let b = Math.max(0, y - 3); b <= Math.min(N - 1, y + 3); b++) for (let a = Math.max(0, x - 3); a <= Math.min(N - 1, x + 3); a++) cerca[b * N + a] = 1; }
  function borde(px, pz) {
    const x = casillaDe(px), y = casillaDe(pz); if (x < 0 || y < 0 || x >= N || y >= N || !cerca[y * N + x]) return 13; const den = at(x, y); let m = 13;
    for (let b = y - 3; b <= y + 3; b++) for (let a = x - 3; a <= x + 3; a++) { if (at(a, b) === den) continue; const dx = Math.max(a * Q - M - px, 0, px - (a + 1) * Q + M), dz = Math.max(b * Q - M - pz, 0, pz - (b + 1) * Q + M), d = Math.hypot(dx, dz); if (d < m) m = d; } return den ? -m : m;
  }
  const sig = new Map(), key = (x, y) => y * (N + 1) + x, A = []; // aristas dirigidas, con la calle siempre al mismo lado
  const pon = (x, y, u, w, i) => { const a = { x, y, u, w, i }; A.push(a); const k = key(x, y); if (sig.has(k)) sig.get(k).push(a); else sig.set(k, [a]); };
  for (let i = 0; i < N * N; i++) if (S[i]) { const x = i % N, y = Math.floor(i / N); if (!at(x, y - 1)) pon(x, y, x + 1, y, i); if (!at(x + 1, y)) pon(x + 1, y, x + 1, y + 1, i); if (!at(x, y + 1)) pon(x + 1, y + 1, x, y + 1, i); if (!at(x - 1, y)) pon(x, y + 1, x, y, i); }
  const anillos = [], vista = new Set();
  for (const a0 of A) { if (vista.has(a0)) continue; const R = []; let a = a0; while (a && !vista.has(a)) { vista.add(a); for (let k = 0; k < 4; k++) R.push([(a.x + ((a.u - a.x) * k) / 4) * Q - M, (a.y + ((a.w - a.y) * k) / 4) * Q - M]); const L = sig.get(key(a.u, a.w)).filter((q) => !vista.has(q)); a = L.find((q) => q.i === a.i) || L[0]; } anillos.push(R); }
  // El centro de la casilla de calle más cercana, para enganchar ahí una calle nueva
  const iman = (px, pz, tope) => { let m = null; const x = casillaDe(px), y = casillaDe(pz); for (let b = y - 2; b <= y + 2; b++) for (let a = x - 2; a <= x + 2; a++) if (at(a, b)) { const q = [centroCas(a), centroCas(b)], u = [Math.max(0, Math.abs(px - q[0]) - 2.5), Math.max(0, Math.abs(pz - q[1]) - 2.5)], d = Math.hypot(...u); if (d < tope && (!m || d + Math.hypot(px - q[0], pz - q[1]) * 0.01 < m.v)) m = { q: [at(a - 1, b) || at(a + 1, b) ? Math.max(q[0] - 2.5, Math.min(q[0] + 2.5, px)) : q[0], at(a, b - 1) || at(a, b + 1) ? Math.max(q[1] - 2.5, Math.min(q[1] + 2.5, pz)) : q[1]], d, v: d + Math.hypot(px - q[0], pz - q[1]) * 0.01 }; } return m; };
  return { es: (x, y) => !!at(x, y), borde, anillos, iman };
}

// Corta un polígono de puntos [x, y, z] y se queda con lo que cumple a·x + b·z <= c
export function corta(P, a, b, c) { const R = []; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], u = a * p[0] + b * p[2] - c, v = a * q[0] + b * q[2] - c; if (u <= 1e-7) R.push(p); if ((u < -1e-7 && v > 1e-7) || (u > 1e-7 && v < -1e-7)) { const t = u / (u - v); R.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]); } } return R; }
// Lo que queda de un polígono al quitarle otro convexo (en planta): varios trozos
export function menos(P, Q, giro) { const R = []; let r = P; for (let i = 0; i < Q.length && r.length > 2; i++) { const a = Q[i], b = Q[(i + 1) % Q.length], nx = (b[1] - a[1]) * giro, nz = (a[0] - b[0]) * giro, c = nx * a[0] + nz * a[1], f = corta(r, -nx, -nz, -c); if (f.length > 2) R.push(f); r = corta(r, nx, nz, c); } return R; }
