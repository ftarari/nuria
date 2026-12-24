// Por dónde pasan los desfiles del pueblo (la cabalgata de Reyes, las procesiones de Semana Santa). El recorrido sale de las
// calles que haya: si se puede, da la vuelta a unas manzanas y no para.
import { N, CELL } from './pueblo-datos.js';
import { cellX, toCell } from './pueblo-terreno.js';

const PASO = 0.025, lim = (x, a, b) => (x < a ? a : x > b ? b : x); // PASO: unidades entre puntos del recorrido
const viene = new Int32Array(N * N), lejos = new Int32Array(N * N), rama = new Int32Array(N * N), cola = new Int32Array(N * N);
// Desde una casilla, las demás por orden de cercanía. rama: por cuál de sus vecinas se llega
function extiende(map, a) {
  viene.fill(-1); let q = 0, n = 0; cola[n++] = a; viene[a] = a; lejos[a] = 0; rama[a] = -1;
  while (q < n) { const c = cola[q++], X = c % N; for (const d of [1, N, -1, -N]) { if ((d === 1 && X === N - 1) || (d === -1 && !X)) continue; const j = c + d; if (j < 0 || j >= N * N || viene[j] >= 0 || map[j] >= 0) continue; viene[j] = c; lejos[j] = lejos[c] + 1; rama[j] = c === a ? j : rama[c]; cola[n++] = j; } }
  return n;
}
const vuelve = (i, a) => { const L = [i]; while (i !== a) L.push((i = viene[i])); return L; }; // de i hasta a
// Las casillas por las que pasa y si da la vuelta entera. Prefiere una vuelta de unas 56 que pase por delante del belén
export function camino(map, x0, z0) {
  const X0 = toCell(x0), Z0 = toCell(z0), cerca = []; for (let y = Math.max(0, Z0 - 7); y <= Math.min(N - 1, Z0 + 7); y++) for (let x = Math.max(0, X0 - 7); x <= Math.min(N - 1, X0 + 7); x++) if (map[y * N + x] < 0) cerca.push([Math.hypot(cellX(x) - x0, cellX(y) - z0) / CELL, y * N + x]);
  cerca.sort((a, b) => a[0] - b[0]); let m = null, linea = null;
  for (const [d, a] of cerca.slice(0, 14)) {
    const n = extiende(map, a);
    for (let k = 0; k < n; k++) { const i = cola[k]; for (const e of [1, N]) { // las dos ramas que se juntan en i cierran una vuelta
      const j = i + e; if (j >= N * N || (e === 1 && j % N === 0) || map[j] >= 0 || viene[j] < 0 || viene[i] === j || viene[j] === i || rama[i] === rama[j] || i === a || j === a) continue;
      const largo = lejos[i] + lejos[j] + 1; if (largo < 26 || largo > 100) continue; const pega = Math.abs(largo - 56) * 0.5 + d * 2.2; if (m && pega >= m.pega) continue;
      const L = [...vuelve(i, a).reverse(), ...vuelve(j, a)]; L.pop(); let area = 0, giros = 0; for (let q = 0; q < L.length; q++) { const p = L[q], s = L[(q + 1) % L.length], t = L[(q + 2) % L.length]; area += (p % N) * Math.floor(s / N) - (s % N) * Math.floor(p / N); if (s - p !== t - s) giros++; }
      if (Math.abs(area) / 2 < L.length * 1.1) continue; const v = pega + giros * 1.2; if (!m || v < m.pega) m = { pega: v, L, cerrado: true, en: 0 }; // la que vuelve por la calle de al lado no vale
    } }
    if (!m) { let p = -1, s = -1; for (let k = n - 1; k > 0; k--) { const i = cola[k]; if (p < 0) p = i; else if (rama[i] !== rama[p]) { s = i; break; } } if (p < 0) continue; const A = vuelve(p, a), B = s < 0 ? [] : vuelve(s, a).reverse().slice(1), v = -Math.min(90, A.length + B.length) + d * 2; if (!linea || v < linea.pega) linea = { pega: v, L: [...A, ...B], cerrado: false, en: A.length - 1 }; }
  }
  if (m) return m; if (!linea || linea.L.length < 9) return null; if (linea.L.length > 90) { const de = lim(linea.en - 45, 0, linea.L.length - 90); linea.L = linea.L.slice(de, de + 90); linea.en -= de; } return linea;
}
// De casillas a una línea suave, con un punto cada PASO
export function traza(C, suelo) {
  const { L, cerrado } = C, n = L.length, P = L.map((i) => [cellX(i % N), cellX(Math.floor(i / N))]), Q = [], medio = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; let en = 0;
  for (let i = 0; i < n; i++) { const c = P[i], a = cerrado || i ? medio(P[(i + n - 1) % n], c) : c, b = cerrado || i < n - 1 ? medio(c, P[(i + 1) % n]) : c; for (let k = 0; k < 10; k++) { const t = k / 10, u = 1 - t; if (i === C.en && k === 5) en = Q.length; Q.push([a[0] * u * u + c[0] * 2 * u * t + b[0] * t * t, a[1] * u * u + c[1] * 2 * u * t + b[1] * t * t]); } }
  Q.push(cerrado ? Q[0] : P[n - 1]); const S = [0]; for (let i = 1; i < Q.length; i++) S.push(S[i - 1] + Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]));
  const largo = S[S.length - 1], m = Math.round(largo / PASO), X = new Float32Array(m + 1), Y = new Float32Array(m + 1), Z = new Float32Array(m + 1); let j = 0; for (let i = 0; i <= m; i++) { const s = (i / m) * largo; while (j < Q.length - 2 && S[j + 1] < s) j++; const t = (s - S[j]) / (S[j + 1] - S[j] || 1); X[i] = Q[j][0] + (Q[j + 1][0] - Q[j][0]) * t; Z[i] = Q[j][1] + (Q[j + 1][1] - Q[j][1]) * t; }
  const alto = [...X].map((x, i) => suelo(x, Z[i])); for (let i = 0; i <= m; i++) { let y = 0; for (let k = -3; k <= 3; k++) y += alto[cerrado ? (i + k + m) % m : lim(i + k, 0, m)]; Y[i] = y / 7; }
  const en1 = (s, r) => { s = cerrado ? ((s % largo) + largo) % largo : lim(s, 0, largo); const f = (s / largo) * m, i = Math.min(m - 1, Math.floor(f)), t = f - i; r.x = X[i] + (X[i + 1] - X[i]) * t; r.y = Y[i] + (Y[i + 1] - Y[i]) * t; r.z = Z[i] + (Z[i + 1] - Z[i]) * t; return r; };
  return { largo, cerrado, en: S[en], punto: en1, celdas: new Set(L) };
}
// Dónde se para un desfile de detras unidades de largo, con «Reducir animaciones»: delante de lo que hay que ver y, si se puede, en un tramo recto
export function aparca(ruta, detras, eje = 0.16) {
  const a = {}, b = {};
  let m = 0, mv = 1e9; for (let k = -16; k <= 16; k++) { const q = ruta.en + detras / 2 + k * 0.22; if (!ruta.cerrado && (q < detras + 0.5 || q > ruta.largo - 0.5)) continue; let g = null, v = Math.abs(k) * 0.12; for (let i = 0; i < 9; i++) { const u = q + eje - ((detras + eje * 2) * i) / 8; ruta.punto(u + 0.05, a); ruta.punto(u - 0.05, b); const h = Math.atan2(a.x - b.x, a.z - b.z); if (g != null) v += (1 - Math.cos(h - g)) * 2; g = h; } if (v < mv) { mv = v; m = q; } }
  return mv < 1e9 ? m : Math.max(0.5, ruta.largo - 0.5);
}
