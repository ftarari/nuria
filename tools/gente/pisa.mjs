// Afina los andares después de empaquetarlos: clava el pie de apoyo en el suelo y suaviza lo que quedó exagerado.
//
//   node pisa.mjs andares-crudo.bin ../../gente/andares.bin      (lo hace todo.sh; tarda unos diez segundos)
//   node pisa.mjs <entrada> <salida> [--app carpeta de la app] [--solo a,b] [--sin-retoques] [--calla]
//
// Por qué hace falta. Los giros de cada articulación vienen de una persona grabada, y los personajes tienen otras medidas:
// con los mismos giros, el pie ya no cae donde caía, y mientras apoya se desliza unos centímetros. Aquí se recoloca el
// tobillo (y con él rodilla y cadera) para que el punto del pie que toca el suelo no se mueva mientras lo toca, y se
// ajusta la zancada a lo que de verdad avanzan las piernas.
// Solo cambia gente/andares.bin: la app lo lee igual que antes y no hace ninguna cuenta más al dibujar. Los andares pasan
// de 8 a 12 armónicos (js/gente-andares.js saca el número del propio archivo), para que el pie quieto quede quieto.
// La entrada es siempre el archivo crudo, andares-crudo.bin, que deja empaca_andares.py: uno ya afinado se rechaza.
import fs from 'fs'; import zlib from 'zlib'; import path from 'path'; import { fileURLToPath } from 'url';

// ---------------- El archivo ----------------
export function lee(buf) {
  const raw = zlib.gunzipSync(buf), n = raw.readUInt32LE(0), H = JSON.parse(raw.subarray(4, 4 + n).toString('utf8')), D = raw.subarray(4 + n);
  return { H, D };
}
function filas(D, [o, n, c]) { const A = []; for (let k = 0; k < c; k++) { const x = new Int16Array(n), p = o + k * n * 2; let v = 0; for (let i = 0; i < n; i++) { const z = D[p + i] | (D[p + n + i] << 8); v += z & 1 ? -((z + 1) >> 1) : z >> 1; x[i] = v; } A.push(x); } return A; }
// Coeficientes de un andar: C[columna] = [a0, a1…aK, b1…bK], con x(φ) = a0 + Σ a_k cos(2πkφ) − b_k sen(2πkφ)
export function coefs({ H, D }, n) { const h = H.anda[n], F = filas(D, h.c); return h.e.map((e, c) => Float64Array.from(F, (x) => x[c] * e)); }
class Caja { // el mismo empaquetado que empaca_andares.py: diferencias en zigzag, bytes bajos y altos por separado
  constructor() { this.b = []; this.o = 0; }
  pon(cols) { const n = cols[0].length, out = []; for (const col of cols) { const lo = Buffer.alloc(n), hi = Buffer.alloc(n); let ant = 0; for (let i = 0; i < n; i++) { let x = col[i] - ant; ant = col[i]; x = ((x + 32768) & 65535) - 32768; x = (x >= 0 ? x * 2 : -x * 2 - 1) & 65535; lo[i] = x & 255; hi[i] = x >> 8; } out.push(lo, hi); } const d = Buffer.concat(out), o = this.o; this.b.push(d); this.o += d.length; return [o, n, cols.length, 'i16', 1]; }
  copia(D, [o, n, c, ...r]) { const d = Buffer.from(D.subarray(o, o + n * c * 2)), p = this.o; this.b.push(d); this.o += d.length; return [p, n, c, ...r]; }
}
const g4 = (x) => Number(x.toPrecision(4));
// Escribe el archivo: los andares de `nuevos` ({nombre: {C, t, L}}) sustituyen a los que había; lo demás va tal cual
export function escribe({ H, D }, nuevos, marca) {
  const K = new Caja(), S = { ...H, anda: {}, quieta: {} };
  for (const n in H.anda) {
    const q = nuevos[n]; if (!q) { S.anda[n] = { ...H.anda[n], c: K.copia(D, H.anda[n].c) }; continue; }
    const nc = q.C[0].length, e = q.C.map((c) => Math.max(1e-6, Math.max(...c.map(Math.abs))) / 32000), cols = []; for (let k = 0; k < nc; k++) cols.push(q.C.map((c, i) => Math.round(c[k] / e[i])));
    S.anda[n] = { c: K.pon(cols), e: e.map(g4), t: Math.round(q.t * 1000) / 1000, L: Math.round(q.L * 1000) / 1000 };
  }
  for (const n in H.quieta) S.quieta[n] = { ...H.quieta[n], c: K.copia(D, H.quieta[n].c) };
  if (marca) S.pisa = marca;
  const h = Buffer.from(JSON.stringify(S), 'utf8'), cab = Buffer.alloc(4); cab.writeUInt32LE(h.length, 0);
  return zlib.gzipSync(Buffer.concat([cab, h, ...K.b]), { level: 9 });
}

// ---------------- Cuentas ----------------
const PI2 = Math.PI * 2;
const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const qinv = (a) => [-a[0], -a[1], -a[2], a[3]];
const qrot = (q, v) => { const [x, y, z, w] = q, tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]); return [v[0] + w * tx + (y * tz - z * ty), v[1] + w * ty + (z * tx - x * tz), v[2] + w * tz + (x * ty - y * tx)]; };
const qexp = (v) => { const a = Math.hypot(v[0], v[1], v[2]), s = a > 1e-6 ? Math.sin(a / 2) / a : 0.5; return [v[0] * s, v[1] * s, v[2] * s, Math.cos(a / 2)]; };
const qeje = (e, a) => { const s = Math.sin(a / 2); return [e[0] * s, e[1] * s, e[2] * s, Math.cos(a / 2)]; };
// Vector de giro de q; si se da `cerca`, el que queda más próximo a él (un giro tiene infinitos: ±2π sobre el mismo eje)
function qlog(q, cerca) {
  let [x, y, z, w] = q; if (w < 0) { x = -x; y = -y; z = -z; w = -w; } const s = Math.hypot(x, y, z); if (s < 1e-9) return [2 * x, 2 * y, 2 * z];
  const a = 2 * Math.atan2(s, w), u = [x / s, y / s, z / s]; let v = [u[0] * a, u[1] * a, u[2] * a];
  if (cerca) { const w2 = [u[0] * (a - PI2), u[1] * (a - PI2), u[2] * (a - PI2)], d = (p) => Math.hypot(p[0] - cerca[0], p[1] - cerca[1], p[2] - cerca[2]); if (d(w2) < d(v)) v = w2; }
  return v;
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mulk = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], largo = (a) => Math.hypot(a[0], a[1], a[2]), uni = (a) => mulk(a, 1 / (largo(a) || 1));
// El giro más corto que lleva la dirección a sobre la b
function arco(a, b) { a = uni(a); b = uni(b); const c = cruz(a, b), w = 1 + dot(a, b); if (w < 1e-9) { const p = uni(cruz(a, Math.abs(a[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0])); return [p[0], p[1], p[2], 0]; } const l = Math.hypot(c[0], c[1], c[2], w); return [c[0] / l, c[1] / l, c[2] / l, w / l]; }
const lim = (x, a, b) => (x < a ? a : x > b ? b : x), suave = (x) => { x = lim(x, 0, 1); return x * x * (3 - 2 * x); };

// Serie de Fourier <-> muestras
export function muestras(c, M) { const K = (c.length - 1) / 2, x = new Float64Array(M); for (let i = 0; i < M; i++) { const q = (i / M) * PI2; let v = c[0]; for (let a = 1; a <= K; a++) v += c[a] * Math.cos(a * q) - c[K + a] * Math.sin(a * q); x[i] = v; } return x; }
export function serie(x, K) { const M = x.length, c = new Float64Array(2 * K + 1); for (let i = 0; i < M; i++) { c[0] += x[i] / M; const q = (i / M) * PI2; for (let a = 1; a <= K; a++) { c[a] += (2 / M) * x[i] * Math.cos(a * q); c[K + a] -= (2 / M) * x[i] * Math.sin(a * q); } } return c; }
const filtra = (x, K) => muestras(serie(x, K), x.length);

// ---------------- El esqueleto, como en js/gente-andares.js ----------------
// S: { J (articulaciones en reposo), pad (padre de cada hueso), I (índice por nombre), apoyos [[hueso, x, y, z]…], pierna, esc }
export function directa(S, L, r) { // de los giros de cada hueso a su orientación y posición
  const { J, pad } = S, n = pad.length, W = new Array(n), P = new Array(n);
  for (let i = 0; i < n; i++) { const p = pad[i]; if (p < 0) { W[i] = L[i]; P[i] = [J[0] + r[0], J[1], J[2] + r[1]]; } else { W[i] = qmul(W[p], L[i]); P[i] = add(P[p], qrot(W[p], [J[i * 3] - J[p * 3], J[i * 3 + 1] - J[p * 3 + 1], J[i * 3 + 2] - J[p * 3 + 2]])); } }
  return { W, P };
}
const apoyo = (S, { W, P }, [b, x, y, z]) => add(P[b], qrot(W[b], [x - S.J[b * 3], y - S.J[b * 3 + 1], z - S.J[b * 3 + 2]]));

// Un andar, muestra a muestra: R[hueso][i] vector de giro, raiz[i] = [lado, altura, avance] (en piernas de la grabación)
export function abre(H, C, M) {
  const nu = H.usa.length, X = C.map((c) => muestras(c, M)), R = H.huesos.map(() => null);
  H.usa.forEach((b, j) => { R[b] = Array.from({ length: M }, (_, i) => [X[j * 3][i], X[j * 3 + 1][i], X[j * 3 + 2][i]]); });
  return { R, raiz: Array.from({ length: M }, (_, i) => [X[nu * 3][i], X[nu * 3 + 1][i], X[nu * 3 + 2][i]]), M };
}
export function cierra(H, G, K) {
  const C = []; for (const b of H.usa) for (let k = 0; k < 3; k++) C.push(serie(Float64Array.from(G.R[b], (v) => v[k]), K));
  for (let k = 0; k < 3; k++) C.push(serie(Float64Array.from(G.raiz, (v) => v[k]), K)); return C;
}
const giros = (H, G, i) => H.huesos.map((_, b) => (G.R[b] ? qexp(G.R[b][i]) : [0, 0, 0, 1]));
export const postura = (S, H, G, i) => directa(S, giros(H, G, i), [G.raiz[i][0] * S.esc, G.raiz[i][2] * S.esc]);

// ---------------- El pie de apoyo ----------------
// Mira un ciclo y dice, para cada pie, cuándo apoya. z: zancada en metros. Apoya mientras su punto más bajo (talón, planta
// o punta) está a menos de `toca` del suelo y casi no se mueve respecto a él; el suelo lo marca el punto más bajo de los dos pies
export function pisadas(S, H, G, z, toca = 0.006) {
  const M = G.M, F = Array.from({ length: M }, (_, i) => postura(S, H, G, i)), pies = [];
  const ap = S.apoyos.map((a) => F.map((f) => apoyo(S, f, a))), suelo = new Float64Array(M);
  for (let i = 0; i < M; i++) suelo[i] = Math.min(...ap.map((a) => a[i][1]));
  for (let s = 0; s < 2; s++) {
    const A = ap.slice(s * 3, s * 3 + 3), bajo = new Int8Array(M), alto = new Float64Array(M), vel = new Float64Array(M), vz = new Float64Array(M), ap0 = new Uint8Array(M);
    for (let i = 0; i < M; i++) { let k = 0; for (let j = 1; j < 3; j++) if (A[j][i][1] < A[k][i][1]) k = j; bajo[i] = k; alto[i] = A[k][i][1] - suelo[i]; const a = A[k][(i + M - 1) % M], b = A[k][(i + 1) % M]; vz[i] = (b[2] - a[2]) * M / 2; vel[i] = Math.hypot((b[0] - a[0]) * M / 2, vz[i] + z); }
    for (let i = 0; i < M; i++) ap0[i] = alto[i] < toca && vel[i] < 0.5 * z ? 1 : 0;
    // el tramo más largo (el ciclo da la vuelta), tapando huecos de menos del 4 %
    const hueco = Math.round(M * 0.04); for (let i = 0; i < M; i++) if (!ap0[i]) { let a = 1; while (a <= hueco && !ap0[(i + M - a) % M]) a++; let b = 1; while (b <= hueco && !ap0[(i + b) % M]) b++; if (a + b - 1 <= hueco) ap0[i] = 2; }
    let mejor = [0, 0]; for (let i = 0; i < M; i++) if (ap0[i] && !ap0[(i + M - 1) % M]) { let n = 0; while (n < M && ap0[(i + n) % M]) n++; if (n > mejor[1]) mejor = [i, n]; }
    if (ap0.every((x) => x)) mejor = [0, M];
    pies.push({ A, bajo, alto, vel, vz, ini: mejor[0], n: mejor[1] });
  }
  return { F, ap, suelo, pies };
}
// La zancada que mejor cuadra con lo que hacen las piernas: lo que retrocede el pie, de media, mientras apoya
export function zancadaJusta(S, H, G, z) { const V = pisadas(S, H, G, z); let s = 0, n = 0; for (const p of V.pies) for (let j = 0; j < p.n; j++) { s -= p.vz[(p.ini + j) % G.M]; n++; } return n ? s / n : z; }
// Cuánto resbala cada pie: camino que recorre por el suelo, mientras apoya, el punto del pie que lo toca (cm); `centro` deja fuera
// el primer y el último 12 % del apoyo, que es cuando el pie llega y se va
export function resbalon(S, H, G, z) {
  const V = pisadas(S, H, G, z), M = G.M, out = [];
  for (const p of V.pies) { let cam = 0, cen = 0, vmax = 0; const q = Math.round(p.n * 0.12); for (let j = 0; j < p.n; j++) { const i = (p.ini + j) % M; cam += p.vel[i] / M; if (j >= q && j < p.n - q) { cen += p.vel[i] / M; if (p.vel[i] > vmax) vmax = p.vel[i]; } } out.push({ camino: cam * 100, centro: cen * 100, vmax, apoyo: p.n / M }); }
  return out;
}

// Pierna de dos huesos: mueve muslo y pantorrilla para que el tobillo quede en T, sin cambiar hacia dónde mira la rodilla más de lo necesario
function pierna(S, f, L, lado, T, tope) {
  const I = S.I, m = I['thigh_' + lado], c = I['calf_' + lado], p = I['foot_' + lado], h = f.P[m], A = sub(f.P[c], h), B = sub(f.P[p], f.P[c]), l1 = largo(A), l2 = largo(B);
  let uT = sub(T, h), dT = Math.min(largo(uT), (l1 + l2) * tope); dT = Math.max(dT, Math.abs(l1 - l2) + 1e-4);
  const ejeX = qrot(f.W[m], [1, 0, 0]); let n = cruz(A, B); const s = largo(n); let g0 = Math.atan2(s, dot(A, B)); // ángulo entre muslo y pantorrilla: 0 = pierna recta
  if (s < 1e-5 * l1 * l2) { n = ejeX; g0 = 0; } else { n = mulk(n, 1 / s); if (dot(n, ejeX) < 0) { n = mulk(n, -1); g0 = -g0; } } // la rodilla solo dobla hacia atrás
  const gT = Math.acos(lim((dT * dT - l1 * l1 - l2 * l2) / (2 * l1 * l2), -1, 1)), dob = qeje(n, gT - g0);
  const a1 = add(f.P[c], qrot(dob, B)), Q = arco(sub(a1, h), uT), Wm = qmul(Q, f.W[m]), Wc = qmul(Q, qmul(dob, f.W[c]));
  L[m] = qmul(qinv(f.W[S.pad[m]]), Wm); L[c] = qmul(qinv(Wm), Wc); L[p] = qmul(qinv(Wc), f.W[p]); // el pie sigue mirando a donde miraba
  return largo(uT) - dT; // lo que no alcanza
}
const alcance = (S, f, lado, T, tope) => { const I = S.I, h = f.P[I['thigh_' + lado]], c = f.P[I['calf_' + lado]], p = f.P[I['foot_' + lado]]; return largo(sub(T, h)) - (largo(sub(c, h)) + largo(sub(p, c))) * tope; };

// Clava los pies: mientras un pie apoya, el punto que toca el suelo se queda donde está. Solo mueve el tobillo en horizontal:
// la altura de cada pie, y con ella la de la cadera, queda como estaba. Devuelve el andar corregido (mismas muestras)
export function clava(S, H, G, z, { tope = 0.9990 } = {}) {
  const M = G.M, V = pisadas(S, H, G, z), I = S.I, D = [];
  for (let s = 0; s < 2; s++) {
    const p = V.pies[s], l = 'lr'[s], tob = I['foot_' + l], o = p.A.map((a) => a.map((x, i) => sub(x, V.F[i].P[tob]))), d = Array.from({ length: M }, () => [0, 0, 0]);
    // dentro del apoyo: el punto que toca el suelo no se mueve; si tocan dos, se reparte
    const sig = 0.004, w = (i) => { const hm = Math.min(o[0][i][1], o[1][i][1], o[2][i][1]), e = o.map((q) => Math.exp(-(q[i][1] - hm) / sig)), t = e[0] + e[1] + e[2]; return e.map((x) => x / t); };
    let x = 0, zz = 0, mx = 0, mz = 0; const tr = [];
    for (let j = 0; j < p.n; j++) {
      const i = (p.ini + j) % M; if (j) { const a = (i + M - 1) % M, wa = w(a), wb = w(i); zz -= z / M; for (let k = 0; k < 3; k++) { const q = (wa[k] + wb[k]) / 2; x -= q * (o[k][i][0] - o[k][a][0]); zz -= q * (o[k][i][2] - o[k][a][2]); } }
      const t0 = V.F[i].P[tob], dx = x - t0[0], dz = zz - t0[2]; tr.push([i, dx, dz]); mx += dx / p.n; mz += dz / p.n;
    }
    // dónde se clava: lo más cerca de donde pisaba, pero sin pedirle a la pierna más de lo que da de sí
    let mejor = null; for (let c = -0.06; c <= 0.0601; c += 0.002) { let falta = 0; for (const [i, dx, dz] of tr) falta = Math.max(falta, alcance(S, V.F[i], l, add(V.F[i].P[tob], [dx - mx, 0, dz - mz + c]), tope)); const nota = Math.max(0, falta) * 4 + Math.abs(c); if (!mejor || nota < mejor[0]) mejor = [nota, c, falta]; }
    for (const [i, dx, dz] of tr) d[i] = [dx - mx, 0, dz - mz + mejor[1]];
    // en el aire: de lo que hacía falta al final de un apoyo a lo que hace falta al principio del siguiente. El pie arranca
    // parado y llega parado (sin salto de velocidad), y esa inercia se apaga en un 3 % del ciclo
    const nv = M - p.n; if (nv > 0 && p.n > 3) {
      const fin = (p.ini + p.n - 1) % M, ini = p.ini, d1 = d[fin], d0 = d[ini], k = Math.min(Math.max(3, Math.round(M * 0.03)), p.n - 1), tp = 0.5 * z / M, tau = 0.03 * M;
      const m1 = sub(d1, d[(fin + M - k) % M]).map((v) => lim(v / k, -tp, tp)), m0 = sub(d[(ini + k) % M], d0).map((v) => lim(v / k, -tp, tp)); // pendientes por muestra
      for (let j = 1; j <= nv; j++) { const i = (fin + j) % M, u = suave(j / (nv + 1)), ea = tau * (1 - Math.exp(-j / tau)), eb = tau * (1 - Math.exp(-(nv + 1 - j) / tau)); d[i] = [0, 1, 2].map((c) => (1 - u) * (d1[c] + m1[c] * ea) + u * (d0[c] - m0[c] * eb)); }
    }
    D.push(d);
  }
  // Si aun así una pierna no llega (pasa con los dos pies en el suelo, uno delante y otro detrás), la cadera baja lo justo:
  // una loma suave alrededor de ese momento. Los dos pies suben lo mismo respecto a la cadera, así que el suelo sigue siendo uno
  const baja = new Float64Array(M), an = Math.round(M * 0.09); let bajada = 0;
  for (let s = 0; s < 2; s++) { const l = 'lr'[s]; for (let i = 0; i < M; i++) { const f = V.F[i], h = f.P[I['thigh_' + l]], c = f.P[I['calf_' + l]], q = f.P[I['foot_' + l]], T = add(q, D[s][i]), lm = (largo(sub(c, h)) + largo(sub(q, c))) * tope, ro = Math.hypot(T[0] - h[0], T[2] - h[2]), v = (h[1] - T[1]) - Math.sqrt(Math.max(0, lm * lm - ro * ro)); if (v > 1e-5) { bajada = Math.max(bajada, v); for (let a = -an; a <= an; a++) { const k = (i + a + M) % M, e = v * Math.cos((a / an) * Math.PI / 2) ** 2; if (e > baja[k]) baja[k] = e; } } } }
  if (bajada > 0) for (let s = 0; s < 2; s++) for (let i = 0; i < M; i++) D[s][i][1] += baja[i];
  const N = { R: G.R.map((r) => r && r.map((v) => v.slice())), raiz: G.raiz.map((v) => v.slice()), M }; let corto = 0, mov = 0, rod = 0;
  const ang = (f, l) => { const a = sub(f.P[I['calf_' + l]], f.P[I['thigh_' + l]]), b = sub(f.P[I['foot_' + l]], f.P[I['calf_' + l]]); return Math.acos(lim(dot(a, b) / largo(a) / largo(b), -1, 1)) * 57.2958; };
  for (let i = 0; i < M; i++) {
    const f = V.F[i], L = giros(H, G, i);
    for (let s = 0; s < 2; s++) { const l = 'lr'[s], T = add(f.P[I['foot_' + l]], D[s][i]); corto = Math.max(corto, pierna(S, f, L, l, T, tope)); mov = Math.max(mov, largo(D[s][i])); for (const b of ['thigh_', 'calf_', 'foot_']) { const k = I[b + l]; N.R[k][i] = qlog(L[k], i ? N.R[k][i - 1] : G.R[k][i]); } }
    const f2 = directa(S, L, [G.raiz[i][0] * S.esc, G.raiz[i][2] * S.esc]); for (const l of 'lr') rod = Math.max(rod, Math.abs(ang(f2, l) - ang(f, l)));
  }
  return { G: N, corto, mov, rod, bajada, V };
}

// ---------------- Retoques ----------------
// Las grabaciones son de un actor que exagera cada estilo. Aquí se rebaja lo que, visto en un vecino del pueblo, resulta forzado.
// Todo se hace sobre los giros de las articulaciones, muestra a muestra; después se clavan los pies, así que nada de esto hace resbalar.
const BRAZOS = /^(clavicle|upperarm|lowerarm|hand)_/, TRONCO = /^(spine_0\d|neck_01|head)$/, PIERNAS = /^(pelvis|thigh_|calf_|foot_|ball_)/, CODOS = /^lowerarm_/, HOMBROS = /^upperarm_/;
const copiaG = (G) => ({ R: G.R.map((r) => r && r.map((v) => v.slice())), raiz: G.raiz.map((v) => v.slice()), M: G.M });
const cada = (H, G, re, f) => H.huesos.forEach((h, b) => { if (G.R[b] && re.test(h)) f(G.R[b], b, h); });
const media = (r) => [0, 1, 2].map((k) => r.reduce((s, v) => s + v[k], 0) / r.length);
// Acerca los huesos de `re` a los de otro andar: w = 0 no cambia nada, w = 1 los copia
function mezcla(H, G, O, re, w) { cada(H, G, re, (r, b) => r.forEach((v, i) => { for (let k = 0; k < 3; k++) v[k] += (O.R[b][i][k] - v[k]) * w; })); }
function mezclaRaiz(G, O, w) { G.raiz.forEach((v, i) => { for (let k = 0; k < 3; k++) v[k] += (O.raiz[i][k] - v[k]) * w; }); }
// Hace más amplio (k > 1) o más corto (k < 1) el vaivén de los huesos de `re`, alrededor de su postura media
function vaiven(H, G, re, k) { cada(H, G, re, (r) => { const m = media(r); r.forEach((v) => { for (let c = 0; c < 3; c++) v[c] = m[c] + (v[c] - m[c]) * k; }); }); }
// El mismo paso con las dos piernas y los dos brazos: la media del ciclo y su espejo, medio ciclo después
function igual(H, G) {
  const M = G.M, N = copiaG(G), par = (h) => (/_[lr]$/.test(h) ? H.huesos.indexOf(h.slice(0, -1) + (h.endsWith('l') ? 'r' : 'l')) : H.huesos.indexOf(h));
  H.huesos.forEach((h, b) => { if (!G.R[b]) return; const o = G.R[par(h)]; for (let i = 0; i < M; i++) { const e = o[(i + M / 2) % M]; N.R[b][i] = [(G.R[b][i][0] + e[0]) / 2, (G.R[b][i][1] - e[1]) / 2, (G.R[b][i][2] - e[2]) / 2]; } });
  for (let i = 0; i < M; i++) { const e = G.raiz[(i + M / 2) % M]; N.raiz[i] = [(G.raiz[i][0] - e[0]) / 2, (G.raiz[i][1] + e[1]) / 2, (G.raiz[i][2] + e[2]) / 2]; }
  return N;
}
// Dobla (grados > 0) o estira el codo, todo el ciclo, y además `mas` grados cuando el brazo va hacia delante
function codo(S, H, G, grados, mas = 0) {
  for (const l of 'lr') { const b = S.I['lowerarm_' + l], a = S.I['upperarm_' + l], eje = EJE_CODO[l], r = G.R[b], br = G.R[a]; if (!r) continue;
    // cuándo va el brazo delante: la mano respecto al hombro, de 0 (atrás) a 1 (delante)
    const zs = Array.from({ length: G.M }, (_, i) => { const f = postura(S, H, G, i); return f.P[S.I['hand_' + l]][2] - f.P[a][2]; }), mn = Math.min(...zs), mx = Math.max(...zs);
    r.forEach((v, i) => { const g = (grados + mas * suave((zs[i] - mn) / (mx - mn || 1))) / 57.2958; for (let k = 0; k < 3; k++) v[k] += eje[k] * g; }); }
}
let EJE_CODO = null; // en torno a qué eje dobla cada codo: se saca del andar que más los mueve
function ejesCodo(S, H, G) {
  EJE_CODO = {};
  for (const l of 'lr') { const r = G.R[S.I['lowerarm_' + l]], m = media(r); let e = [1, 0, 0];
    for (let v = 0; v < 30; v++) { const n = [0, 0, 0]; for (const q of r) { const d = [q[0] - m[0], q[1] - m[1], q[2] - m[2]], p = dot(d, e); for (let k = 0; k < 3; k++) n[k] += d[k] * p; } e = uni(n); }
    // signo: que doblar sea acercar la mano al hombro. Se mira en el momento en que el codo va más doblado, donde no hay duda
    const b = S.I['lowerarm_' + l], dist = (i, g) => { const L2 = giros(H, G, i); L2[b] = qexp(add(G.R[b][i], mulk(e, g))); const f = directa(S, L2, [0, 0]); return largo(sub(f.P[S.I['hand_' + l]], f.P[S.I['upperarm_' + l]])); };
    let im = 0, dm = 9; for (let i = 0; i < G.M; i += 4) { const d = dist(i, 0); if (d < dm) { dm = d; im = i; } }
    EJE_CODO[l] = dist(im, 0.2) < dist(im, -0.2) ? e : mulk(e, -1); }
}
// Qué se le hace a cada uno. A: los andares tal como vienen (para mezclar con el natural)
export const RETOQUES = {
  // El natural llevaba los brazos casi rectos y quietos: un poco más de braceo y el codo algo doblado, más al ir delante
  normal(S, H, A) { const G = copiaG(A.normal.G); vaiven(H, G, HOMBROS, 1.3); codo(S, H, G, 7, 12); return { G }; },
  // Con prisa: las dos piernas iguales (una rodilla doblaba 8 grados más), un punto menos de carrera y los codos doblados
  // todo el paso, en vez de pasar de rectos a 90 grados
  prisa(S, H, A) { let G = igual(H, A.prisa.G); const w = 0.22; mezcla(H, G, A.normal.G, /./, w); mezclaRaiz(G, A.normal.G, w); vaiven(H, G, CODOS, 0.5); codo(S, H, G, 8); return { G, t: A.prisa.t + (A.normal.t - A.prisa.t) * w, L: A.prisa.L + (A.normal.L - A.prisa.L) * w }; },
  // Orgulloso: el codo se doblaba y estiraba 50 grados en cada paso
  orgullosa(S, H, A) { const G = copiaG(A.orgullosa.G); vaiven(H, G, CODOS, 0.45); codo(S, H, G, 4); return { G }; },
  // Garboso: llevaba un brazo recogido delante y el otro abierto, como en un paso de baile. Ahora bracea, con el porte de antes
  garbosa(S, H, A) { const G = copiaG(A.garbosa.G), O = RETOQUES.orgullosa(S, H, A).G; mezcla(H, G, O, BRAZOS, 1); vaiven(H, G, HOMBROS, 1.15); return { G }; },
  // A zancadas: la cadera subía y bajaba 9 cm y la cabeza iba de lado a lado. Zancada algo menos larga y el tronco más quieto
  zancadas(S, H, A) { const G = copiaG(A.zancadas.G), w = 0.3; mezcla(H, G, A.normal.G, PIERNAS, w); mezclaRaiz(G, A.normal.G, w); mezcla(H, G, A.normal.G, TRONCO, 0.45); G.raiz.forEach((v) => { v[0] *= 0.75; }); return { G, t: A.zancadas.t + (A.normal.t - A.zancadas.t) * w, L: A.zancadas.L + (A.normal.L - A.zancadas.L) * w }; },
  // Despreocupado: la cabeza se balanceaba 16 cm
  suelta(S, H, A) { const G = copiaG(A.suelta.G); mezcla(H, G, A.normal.G, TRONCO, 0.35); G.raiz.forEach((v) => { v[0] *= 0.7; }); return { G }; },
};

// ---------------- Todo junto ----------------
// Los cuerpos con los que se hace la cuenta: [tipo, medidas, peso]. Cada uno pediría un ajuste algo distinto (no tienen las mismas
// proporciones), y el archivo es uno para todos: se clava para cada cuerpo y se guarda la media. Los niños llevan todos «ligera»
export const CUERPOS = [['mujer', {}, 2], ['hombre', {}, 2], ['mujer', { alto: 0.6 }, 1], ['mujer', { alto: -0.6 }, 1], ['hombre', { alto: 0.6 }, 1], ['hombre', { alto: -0.6 }, 1], ['nina', {}, 1], ['nino', {}, 1]];
const PESOS = { ligera: (c) => (/^nin/.test(c[0]) ? 4 : 1) };
// bin: lo leído con lee(); K: la app cargada con taller(). Devuelve { nuevos: {andar: {C, t, L}}, informe }
export function afina(bin, K, { arm = 12, pasadas = 3, M = 256, retoques = true, solo = null, cuerpos = CUERPOS } = {}) {
  const H = bin.H, SS = cuerpos.map((c) => cuerpoDe(K, H, c[0], c[1])), S = SS[0], A = {}, nuevos = {}, informe = {};
  for (const n in H.anda) A[n] = { G: abre(H, coefs(bin, n), M), t: H.anda[n].t, L: H.anda[n].L };
  ejesCodo(S, H, A.prisa.G);
  for (const n in H.anda) {
    if (solo && !solo.includes(n)) continue;
    const q = retoques && RETOQUES[n] ? RETOQUES[n](S, H, A) : { G: A[n].G }, t = q.t || A[n].t, L0 = q.L || A[n].L, W = cuerpos.map((c) => c[2] * (PESOS[n] ? PESOS[n](c) : 1)), wt = W.reduce((s, x) => s + x, 0); let G = q.G;
    const L = SS.reduce((s, B, j) => s + (W[j] / wt) * zancadaJusta(B, H, G, L0 * B.pierna) / B.pierna, 0), inf = { antes: resbalon(S, H, G, L0 * S.pierna), zancada: L / L0, mueve: 0, rodilla: 0, cadera: 0 };
    for (let v = 0; v < pasadas; v++) {
      const N = copiaG(G), piernas = []; H.huesos.forEach((h, b) => { if (/^(thigh|calf|foot)_/.test(h)) { piernas.push(b); N.R[b].forEach((x) => x.fill(0)); } });
      SS.forEach((B, j) => { const r = clava(B, H, G, L * B.pierna), w = W[j] / wt; if (!v) { inf.mueve = Math.max(inf.mueve, r.mov); inf.rodilla = Math.max(inf.rodilla, r.rod); inf.cadera = Math.max(inf.cadera, r.bajada); } for (const b of piernas) for (let i = 0; i < M; i++) for (let k = 0; k < 3; k++) N.R[b][i][k] += r.G.R[b][i][k] * w; });
      G = abre(H, cierra(H, N, arm), M);
    }
    inf.despues = resbalon(S, H, G, L * S.pierna); informe[n] = inf; nuevos[n] = { C: cierra(H, G, arm), t, L };
  }
  return { nuevos, informe };
}

// ---------------- El cuerpo de referencia ----------------
// Las medidas salen de la propia app (gente/cuerpos.bin), para que la cuenta sea la misma que al dibujar
export async function taller(raiz) {
  globalThis.fetch = async (u) => { try { return new Response(fs.readFileSync(new URL(u))); } catch (e) { return new Response('', { status: 404 }); } };
  globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem() {}, removeItem() {} };
  const B = 'file://' + path.resolve(raiz) + '/', A = await import(B + 'js/gente-andares.js'), C = await import(B + 'js/gente-cuerpo.js'), F = await import(B + 'js/gente-fichas.js'), D = await import(B + 'js/personajes-datos.js');
  await C.cargaCuerpos(B + 'gente/cuerpos.bin'); return { A, C, F, D, B };
}
export function cuerpoDe(K, H, tipo = 'mujer', f = {}) {
  const p = K.D.nuevo(tipo); Object.assign(p.f, f); const g = K.F.arma(K.D.ficha(p)), J = Array.from(g.J), I = {}; H.huesos.forEach((h, i) => { I[h] = i; });
  const d = (a, b) => Math.hypot(J[a * 3] - J[b * 3], J[a * 3 + 1] - J[b * 3 + 1], J[a * 3 + 2] - J[b * 3 + 2]), pierna = d(I.thigh_l, I.calf_l) + d(I.calf_l, I.foot_l), apoyos = [];
  for (const l of ['l', 'r']) { const f = I['foot_' + l] * 3, b = I['ball_' + l] * 3, ux = J[b] - J[f], uz = J[b + 2] - J[f + 2]; apoyos.push([f / 3, J[f] - ux * 0.35, 0, J[f + 2] - uz * 0.35], [f / 3, J[b], 0, J[b + 2]], [b / 3, J[b] + ux * 0.55, 0, J[b + 2] + uz * 0.55]); } // talón, planta y punta: los mismos puntos que usa la app
  return { J, pad: H.padre, I, apoyos, pierna, esc: pierna / H.pierna };
}

// ---------------- Desde la consola ----------------
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2), op = (n) => { const i = a.indexOf('--' + n); if (i < 0) return null; const v = a[i + 1] && !a[i + 1].startsWith('--') ? a.splice(i, 2)[1] : (a.splice(i, 1), true); return v; };
  const solo = op('solo'), sin = op('sin-retoques'), calla = op('calla'), app = op('app') || path.join(path.dirname(fileURLToPath(import.meta.url)), '../..'), [ent, sal] = a;
  if (!ent || !sal) { console.error('Uso: node pisa.mjs andares-crudo.bin <salida> [--app carpeta de la app] [--solo a,b] [--sin-retoques] [--calla]'); process.exit(2); }
  const bin = lee(fs.readFileSync(ent)); if (bin.H.pisa) { console.error('Ese archivo ya está afinado (marca pisa ' + bin.H.pisa + '): hay que partir del crudo, tools/gente/andares-crudo.bin'); process.exit(1); }
  const K = await taller(app), r = afina(bin, K, { retoques: !sin, solo: typeof solo === 'string' ? solo.split(',') : null }), buf = escribe(bin, r.nuevos, 1); fs.writeFileSync(sal, buf);
  if (!calla) { const f = (x) => x.map((p) => p.camino.toFixed(1)).join('/'); for (const [n, i] of Object.entries(r.informe)) console.log(n.padEnd(11), `resbalaba ${f(i.antes)} cm y ahora ${f(i.despues)} · zancada ×${i.zancada.toFixed(3)} · tobillo hasta ${(i.mueve * 100).toFixed(1)} cm, rodilla ±${i.rodilla.toFixed(0)}°, cadera −${(i.cadera * 1000).toFixed(0)} mm${RETOQUES[n] && !sin ? ' · retocado' : ''}`); console.log(sal, buf.length, 'bytes'); }
}
