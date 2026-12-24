// La ermita de Guaditoca se construye como un edificio más, pero va en medio del campo: fuera del terreno del pueblo y a cierta
// distancia. Por eso no está en objs, sino en t.ermita = { x, y, r, d, c }: casilla de arriba a la izquierda, giros, fecha y lo que costó.
// Aquí se decide dónde cabe. No dibuja nada (eso está en js/pueblo-ermita.js).
import { N, CELL, HALF, NP, PS, terrain, heightAt, hash2 } from './pueblo-terreno.js';

export const ERMITA = 'guaditoca', K_ERMITA = -2; // su nombre en el catálogo · el número con el que se la nombra donde los edificios llevan el suyo
export const EW = 6, ED = 9; // casillas que ocupa, a lo ancho y a lo hondo
const HUECO = 5, LEJOS = 34, CUESTA = 0.5, BUENA = [11, 25]; // casillas de campo que deja hasta el pueblo · lo más lejos que puede estar su centro · desnivel · a cuántas se propone
const lado = (r) => (r % 2 ? [ED, EW] : [EW, ED]), FRENTE = [[0, 1], [1, 0], [0, -1], [-1, 0]];
export const recinto = (e) => { const [w, d] = lado(e.r); return { x: e.x, y: e.y, w, d }; };
export const enErmita = (t, x, y) => { if (!t.ermita) return false; const q = recinto(t.ermita); return x >= q.x && y >= q.y && x < q.x + q.w && y < q.y + q.d; };
// Las parcelas que pisa: no se pueden añadir al pueblo mientras esté ahí
export function susParcelas(t) { const s = new Set(); if (t.ermita) { const q = recinto(t.ermita); for (let y = Math.floor(q.y / PS); y <= Math.floor((q.y + q.d - 1) / PS); y++) for (let x = Math.floor(q.x / PS); x <= Math.floor((q.x + q.w - 1) / PS); x++) s.add(y * NP + x); } return s; }

// Lo que hay que saber del campo: cuánto dista cada casilla del pueblo y del río, y a cuáles se llega sin mojarse
let memo = null;
function campo(t) {
  const T = terrain(t); if (memo && memo.T === T && memo.via === t.via) return memo; const n = N + 1, via = new Set(t.via || []), dist = new Int16Array(N * N).fill(99), rio = new Int16Array(N * N).fill(99), sumas = [0, 1, 2].map(() => new Int32Array(n * n));
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, k = (y + 1) * n + x + 1, m = T.mine(x, y); [m, T.wet[i], via.has(i)].forEach((v, j) => { const S = sumas[j]; S[k] = S[k - 1] + S[k - n] - S[k - n - 1] + (v ? 1 : 0); }); if (m) dist[i] = 0; if (T.wet[i]) rio[i] = 0; }
  for (const M of [dist, rio]) { for (let i = 0; i < N * N; i++) M[i] = Math.min(M[i], i % N ? M[i - 1] + 1 : 99, i >= N ? M[i - N] + 1 : 99); for (let i = N * N - 1; i >= 0; i--) M[i] = Math.min(M[i], i % N < N - 1 ? M[i + 1] + 1 : 99, i < N * (N - 1) ? M[i + N] + 1 : 99); }
  const llega = new Uint8Array(N * N), Q = []; for (let i = 0; i < N * N; i++) if (!dist[i] && !T.wet[i]) { llega[i] = 1; Q.push(i); }
  for (let q = 0; q < Q.length; q++) { const i = Q[q], x = i % N; for (const [j, ok] of [[i + 1, x < N - 1], [i - 1, x > 0], [i + N, i < N * (N - 1)], [i - N, i >= N]]) if (ok && !llega[j] && (!T.wet[j] || via.has(j))) { llega[j] = 1; Q.push(j); } }
  const suma = (j, x, y, w, d) => { const S = sumas[j]; return S[(y + d) * n + x + w] - S[y * n + x + w] - S[(y + d) * n + x] + S[y * n + x]; };
  return (memo = { T, via: t.via, dist, rio, llega, suma });
}
function desnivel(T, x, y, w, d) { let y0 = 1e9, y1 = -1e9; for (let i = 0; i <= 3; i++) for (let j = 0; j <= 3; j++) { const h = heightAt(T.H, (x + (w * i) / 3) * CELL - HALF, (y + (d * j) / 3) * CELL - HALF); y0 = Math.min(y0, h); y1 = Math.max(y1, h); } return y1 - y0; }
const centro = (x, y, w, d) => Math.floor(y + d / 2) * N + Math.floor(x + w / 2);

const PEGAS = {
  dentro: 'La ermita va en medio del campo, fuera de tu terreno.', cerca: 'Un poco más lejos del pueblo: va en medio del campo.', lejos: 'Tan lejos no llegarían los romeros: acércala un poco.',
  wet: 'Ahí hay agua.', via: 'Por ahí pasa un camino.', isla: 'Hasta ahí no se puede llegar andando: el río queda por medio.', steep: 'Hay demasiada cuesta. Busca un sitio más llano.',
};
// ¿Cabe con la esquina en (x, y) y esos giros? Contesta como canPlace (js/pueblo-datos.js)
export function cabeErmita(t, x, y, r) {
  const [w, d] = lado(r), no = (code) => ({ ok: false, code, why: PEGAS[code] }); if (x < 3 || y < 3 || x + w > N - 3 || y + d > N - 3) return no('lejos');
  const C = campo(t); if (C.suma(0, x, y, w, d)) return no('dentro'); if (C.suma(1, x, y, w, d)) return no('wet'); if (C.suma(2, x, y, w, d)) return no('via'); const i = centro(x, y, w, d); if (C.dist[i] > LEJOS) return no('lejos');
  for (let a = 0; a < w; a++) for (const b of [0, d - 1]) if (C.dist[(y + b) * N + x + a] <= HUECO) return no('cerca'); for (let b = 0; b < d; b++) for (const a of [0, w - 1]) if (C.dist[(y + b) * N + x + a] <= HUECO) return no('cerca');
  return !C.llega[i] ? no('isla') : desnivel(C.T, x, y, w, d) > CUESTA ? no('steep') : { ok: true };
}
// El mejor sitio, para proponerlo: no muy lejos, llano, cerca del río si lo hay y mirando hacia el pueblo. O null
export function sitioErmita(t) {
  const C = campo(t), L = [], s = ((t.campo && t.campo.s) || 1) % 1000; let cx = 0, cy = 0, n = 0; for (const p in t.land) { cx += (p % NP) * PS + PS / 2; cy += Math.floor(p / NP) * PS + PS / 2; n++; } cx /= n || 1; cy /= n || 1;
  for (const [min, max] of [BUENA, [0, LEJOS]]) {
    for (let r = 0; r < 4; r++) { const [w, d] = lado(r); for (let y = 3; y + d <= N - 3; y++) for (let x = 3; x + w <= N - 3; x++) {
      const i = centro(x, y, w, d), q = C.dist[i]; if (q < min || q > max || !C.llega[i] || C.suma(0, x, y, w, d) || C.suma(1, x, y, w, d) || C.suma(2, x, y, w, d)) continue; const dx = cx - x - w / 2, dy = cy - y - d / 2, mira = (dx * FRENTE[r][0] + dy * FRENTE[r][1]) / (Math.hypot(dx, dy) || 1); if (mira < -0.35) continue;
      L.push([Math.abs(q - 17) * 0.2 + (C.rio[i] < 14 ? 0 : 1.2) - mira * 1.2 + hash2(x >> 2, y >> 2, s + 7) * 2.4 - (r === 0 ? 0.6 : 0), x, y, r]);
    } }
    L.sort((p, q) => p[0] - q[0]); let m = null; for (const [v, x, y, r] of L) { if (m && v > m.p) break; if (!cabeErmita(t, x, y, r).ok) continue; const p = v + desnivel(C.T, x, y, ...lado(r)) * 9; if (!m || p < m.p) m = { p, x, y, r }; } if (m) return { x: m.x, y: m.y, r: m.r }; L.length = 0;
  }
  return null;
}
