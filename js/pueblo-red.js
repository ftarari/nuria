// Por dónde se anda en el pueblo: las casillas de calle y de plaza y las calles sin cuadrícula, unidas en una sola red de puntos.
// Un punto es un número: hasta N × N, su casilla; de ahí en adelante, un sitio del eje de una calle libre. No dibuja nada.
// La usan los vecinos (gente.js), los animales y los coches (pueblo3d.js) y los desfiles (pueblo-ruta.js). En unidades del pueblo.
import { N, CELL, LIBRE } from './pueblo-datos.js';
import { cellX, toCell, hash2 } from './pueblo-terreno.js';
import { eje, largo, dist, cercaDe, aContorno, TIPOS } from './libre/trazado.js';
import { cajaDe } from './libre/casillas.js';

const E = 0.1, NN = N * N, PASO = 4; // PASO: metros entre dos puntos seguidos de una calle
const lim = (x, a, b) => (x < a ? a : x > b ? b : x);
// t: pueblo · map: su mapa de casillas · plaza(i): si por esa casilla de plaza se puede pasar · bulto(x, z): metros hasta lo que haya puesto en las plazas libres
export function crearRedPueblo(t, map, plaza = () => false, bulto = () => 9) {
  const C = (t.calles || []).map((c) => ({ c, e: eje(c), T: TIPOS[c.t], de: 0, a: 0 })), P = [], sitios = new Map(), L = [], deCas = new Map(), V = [];
  const vieja = (i) => map[i] < 0 && map[i] !== LIBRE, es = (i) => vieja(i) || (map[i] > 0 && plaza(i)), cas = (x, z) => toCell(z) * N + toCell(x);
  C.forEach((q, k) => { // un punto cada pocos metros, a lo largo del eje
    if (q.T.area) { solares(q, k); return; } const e = q.e, l = largo(e), n = Math.max(2, Math.round(l / PASO) + 1); q.de = P.length; let j = 0, s = 0;
    for (let i = 0; i < n; i++) { const m = (l * i) / (n - 1); while (j < e.length - 2 && s + dist(e[j], e[j + 1]) < m) { s += dist(e[j], e[j + 1]); j++; } const a = e[j], b = e[j + 1], d = dist(a, b) || 1, u = lim((m - s) / d, 0, 1); P.push({ x: (a[0] + (b[0] - a[0]) * u) * E, z: (a[1] + (b[1] - a[1]) * u) * E, k, ux: (b[0] - a[0]) / d, uz: (b[1] - a[1]) / d }); L.push([]); }
    q.a = P.length - 1;
  });
  // Una plaza: puntos repartidos por dentro, sin pisar bancos ni árboles. ancho: caben también los desfiles
  function solares(q, k) {
    q.de = P.length; const [x0, z0, x1, z1] = cajaDe(q.e), S = new Map(), m = 3.6, n = Math.ceil((x1 - x0) / m); const vale = (x, z, r) => aContorno(q.e, x, z) < -0.9 && bulto(x, z) > r;
    for (let j = 0; j * m < z1 - z0; j++) for (let i = 0; i < n; i++) { for (const f of [1, 0.3, -0.6]) { const x = x0 + (i + 0.5 + (hash2(i, j, 3) - 0.5) * 0.5 * f) * m, z = z0 + (j + 0.5 + (hash2(i, j, 4) - 0.5) * 0.5 * f) * m; if (!vale(x, z, 0.55)) continue; S.set(j * n + i, P.length); P.push({ x: x * E, z: z * E, k, ux: 1, uz: 0, ancho: bulto(x, z) > 1.5 }); L.push([]); break; } }
    q.a = P.length - 1; const pasa = (a, b) => [0.25, 0.5, 0.75].every((u) => vale((P[a].x + (P[b].x - P[a].x) * u) / E, (P[a].z + (P[b].z - P[a].z) * u) / E, 0.45)); q.lazos = [];
    for (const [c, a] of S) for (const d of [1, n, n + 1, n - 1]) { const b = S.get(c + d); if (b == null || (d !== n && (c % n) + (d === n - 1 ? -1 : 1) !== (c + d) % n) || !pasa(a, b)) continue; q.lazos.push([a, b]); }
  }
  const une = (a, b) => { if (a === b || L[a].includes(b + NN)) return; L[a].push(b + NN); L[b].push(a + NN); }, cerca = (x, z, r) => { const X = toCell(x), Z = toCell(z), R = []; for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const q = sitios.get((Z + b) * N + X + a); if (q) R.push(...q); } return R; };
  P.forEach((p, i) => { const c = cas(p.x, p.z); if (!sitios.has(c)) sitios.set(c, []); sitios.get(c).push(i); }); for (const q of C) if (q.T.area) for (const [a, b] of q.lazos) une(a, b); else for (let i = q.de; i < q.a; i++) une(i, i + 1);
  P.forEach((p, i) => { // cruces: puntos de otra calle, o casillas, que quedan a un paso
    if (C[p.k].T.area) { deLaPlaza(p, i); return; } const q = C[p.k], punta = i === q.de || i === q.a; let m = -1, mv = 1e9; for (const j of cerca(p.x, p.z, punta ? 2 : 1)) { const o = P[j]; if (o.k === p.k || C[o.k].T.area) continue; const d = Math.hypot(o.x - p.x, o.z - p.z) / E; if (d < 3.4) une(i, j); if (d < mv) { mv = d; m = j; } } if (punta && m >= 0 && mv >= 3.4 && mv < C[P[m].k].T.f + 3) une(i, m);
    const X = toCell(p.x), Z = toCell(p.z); let c = -1, cv = 1e9; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const u = X + a, v = Z + b; if (u < 0 || v < 0 || u >= N || v >= N) continue; const j = v * N + u; if (!es(j)) continue; const d = Math.hypot(cellX(u) - p.x, cellX(v) - p.z) / E; if (d < 4.2) ata(i, j); else if (d < cv) { cv = d; c = j; } } if (punta && c >= 0 && cv < 6.5 && !L[i].some((j) => j < NN)) ata(i, c);
  });
  // De la plaza se sale a las calles que la tocan: a las que acaban en ella, a las que la bordean y a las que la cruzan
  function deLaPlaza(p, i) {
    for (const j of cerca(p.x, p.z, 2)) { const o = P[j]; if (o.k === p.k) continue; const q = C[o.k], d = Math.hypot(o.x - p.x, o.z - p.z) / E; if (d < (q.T.area ? 4.6 : q.T.f + 3.6)) une(i, j); }
    const X = toCell(p.x), Z = toCell(p.z); for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const j = (Z + b) * N + X + a; if (X + a >= 0 && Z + b >= 0 && X + a < N && Z + b < N && es(j) && Math.hypot(cellX(X + a) - p.x, cellX(Z + b) - p.z) / E < 5.6) ata(i, j); }
  }
  function ata(i, j) { L[i].push(j); if (!deCas.has(j)) deCas.set(j, []); deCas.get(j).push(i + NN); }
  const X = (i) => (i < NN ? cellX(i % N) : P[i - NN].x), Z = (i) => (i < NN ? cellX(Math.floor(i / N)) : P[i - NN].z);
  // A dónde se puede pasar desde un punto
  function vec(i) {
    if (V[i]) return V[i]; if (i >= NN) return (V[i] = L[i - NN]); const x = i % N, R = []; if (x < N - 1 && es(i + 1)) R.push(i + 1); if (i + N < NN && es(i + N)) R.push(i + N); if (x && es(i - 1)) R.push(i - 1); if (i >= N && es(i - N)) R.push(i - N); if (deCas.has(i)) R.push(...deCas.get(i)); return (V[i] = R);
  }
  const via = (i) => (i < NN ? null : C[P[i - NN].k]);
  return {
    total: NN + P.length, libres: P.length, X, Z, vec, via, es,
    calle: (i) => i >= NN || vieja(i), // calle de verdad, no plaza
    casilla: (i) => (i < NN ? i : cas(X(i), Z(i))),
    coches: (i) => i >= NN && !!via(i).T.coches,
    // ¿Puede un coche ir de a a b? En las de un solo sentido, solo en el suyo
    sigue: (a, b) => a < NN || b < NN || P[a - NN].k !== P[b - NN].k || !via(a).c.s || b > a,
    // A qué distancia del centro anda la gente, en metros. k: 0, por dentro · 1, por fuera
    ancho: (i) => i < NN || !C[P[i - NN].k].T.area || !!P[i - NN].ancho, // si cabe un desfile: en las plazas libres, solo por lo despejado
    lado(i, k) { if (i < NN) return 1 + 0.95 * k; const T = via(i).T, r = T.acera && T.f - T.r > 0.7 ? T.r + 0.3 : T.coches ? T.f - 0.7 : 0.25; return r + Math.max(0, T.f - 0.45 - r) * k; },
    carril: (i) => (i < NN ? 1.1 : via(i).c.s ? 0 : via(i).T.r * 0.48), // y los coches, por su derecha
    // El punto más cercano a (x, z), a r casillas como mucho, de los que valen
    cercano(x, z, r, vale) {
      const X0 = toCell(x), Z0 = toCell(z); let m = -1, mv = 1e9; for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const u = X0 + a, v = Z0 + b; if (u < 0 || v < 0 || u >= N || v >= N) continue; const i = v * N + u; if (!vale(i)) continue; const d = Math.hypot(cellX(u) - x, cellX(v) - z); if (d < mv) { mv = d; m = i; } }
      if (P.length) for (const j of cerca(x, z, r + 1)) { if (!vale(j + NN)) continue; const p = P[j], d = Math.hypot(p.x - x, p.z - z); if (d < mv && d < r * CELL + (C[p.k].T.f + 1) * E) { mv = d; m = j + NN; } } return m;
    },
    // Los puntos que hay a r casillas o menos
    entorno(x, z, r) { const X0 = toCell(x), Z0 = toCell(z), R = []; for (let b = Math.max(0, Z0 - r); b <= Math.min(N - 1, Z0 + r); b++) for (let a = Math.max(0, X0 - r); a <= Math.min(N - 1, X0 + r); a++) if (es(b * N + a)) R.push(b * N + a); for (const j of cerca(x, z, r)) R.push(j + NN); return R; },
    // El centro de una casilla o, si por ella pasa una calle libre, el punto de su eje más cercano
    centro(i) { const x = cellX(i % N), z = cellX(Math.floor(i / N)); if (map[i] !== LIBRE || C.some((q) => q.T.area && aContorno(q.e, x / E, z / E) < 0)) return [x, z]; let m = null, mv = 1e9; for (const q of C) { const h = cercaDe(q.e, x / E, z / E); if (h.d < mv) { mv = h.d; m = h.q; } } return m && mv < 6 ? [m[0] * E, m[1] * E] : [x, z]; },
    // Tramos de calle libre donde cabe un arco de luces, con lo que miden de fachada a fachada: { x, z, dx, dz, w, k, u }
    tramos() { const R = []; C.forEach((q, k) => { if (q.T.area) return; for (let i = q.de + 1; i < q.a; i++) { const p = P[i]; if (q.T.f > 5 || L[i].length > 2 || L[i - 1].length > 2 || L[i + 1].length > 2 || Math.abs(P[i - 1].ux * P[i + 1].uz - P[i - 1].uz * P[i + 1].ux) > 0.3) continue; R.push({ x: p.x, z: p.z, dx: -p.uz, dz: p.ux, w: q.T.f * 2 * E, k, u: (i - q.de) * PASO * E }); } }); return R; },
  };
}
