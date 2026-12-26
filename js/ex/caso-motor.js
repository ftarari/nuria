// ¿Quién ha sido?: el motor. Inventa el plano, coloca a cada cual y busca unas pistas con las que todo salga razonando, sin probar a ver qué pasa.
// En cada fila y en cada columna del plano hay una sola ficha: una persona o «la cosa» (lo que ha desaparecido, o la víctima si es una película).
// La cosa es siempre la última ficha, y en su zona hay una persona nada más: quien ha sido.
//
// Un plano: { n, zona: de qué zona es cada casilla, k: cuántas zonas, obj: qué mueble hay en cada casilla (null si ninguno) }. Muebles: { t: cuál, i: con qué dibujo, si: se puede poner alguien encima }
// Pistas (a y b, fichas; z, zonas; t, muebles):
//   zona a z · noz a z [z2] · oz a z z2       está en esa zona, no está en ninguna de esas, está en una de las dos
//   sobre a t · junto a t · nojunto a t · unico a t     encima de un mueble, al lado (en la misma zona), sin ninguno al lado, la única persona que lo tiene al lado
//   borde a k · esq a       en la primera o la última fila (0, 1) o columna (2, 3), en una esquina del plano
//   fila a b k · col a b k  k filas más abajo (o más arriba, si es negativo), k columnas más a la derecha
//   sube a b · izq a b      en alguna fila más arriba, en alguna columna más a la izquierda
//   con a b · sin a b · solo a      en la misma zona, en zonas distintas, sin nadie ni nada más en su zona
//   vacia z · hay z k · nadie t · lejos t       una zona sin nadie, con k personas, nadie encima de un mueble, nadie a su lado
import { shuffle, pick, rnd } from '../util.js';

const bits = (m) => { let k = 0; for (; m; m &= m - 1) k++; return k; };
const uno = (m) => 31 - Math.clz32(m), solo = (m) => m && !(m & (m - 1));

// ---------------- El plano, listo para consultarlo ----------------
export function modelo({ n, zona, k, obj }) {
  const nn = n * n, vec = [], libre = new Uint8Array(nn), sobre = {}, junto = {};
  for (let p = 0; p < nn; p++) {
    const r = Math.floor(p / n), c = p % n; vec.push([[r, p - n], [r < n - 1, p + n], [c, p - 1], [c < n - 1, p + 1]].filter(([s, q]) => s && zona[q] === zona[p]).map((x) => x[1]));
    libre[p] = !obj[p] || obj[p].si ? 1 : 0;
  }
  for (let p = 0; p < nn; p++) if (obj[p]) { const { t, si } = obj[p]; if (si) (sobre[t] = sobre[t] || new Uint8Array(nn))[p] = 1; for (const q of vec[p]) (junto[t] = junto[t] || new Uint8Array(nn))[q] = 1; }
  return { n, nn, zona, k, obj, vec, libre, sobre, junto };
}
const NADA = new Uint8Array(100);

// ---------------- Razonar ----------------
// S.c[f][p]: si la ficha f puede estar en la casilla p. R, C y Z: en qué filas, columnas y zonas puede estar, en bits
const nuevo = (M) => { const S = { M, c: Array.from({ length: M.n }, () => M.libre.slice()), R: [], C: [], Z: [], N: [], mal: false, cambia: false }; for (let f = 0; f < M.n; f++) mide(S, f); return S; };
function mide(S, f) { const { n, nn, zona } = S.M, c = S.c[f]; let R = 0, C = 0, Z = 0, N = 0; for (let p = 0; p < nn; p++) if (c[p]) { R |= 1 << (p / n); C |= 1 << (p % n); Z |= 1 << zona[p]; N++; } S.R[f] = R; S.C[f] = C; S.Z[f] = Z; S.N[f] = N; if (!N) S.mal = true; }
function filtra(S, f, vale) { const c = S.c[f]; let q = false; for (let p = 0; p < S.M.nn; p++) if (c[p] && !vale(p)) { c[p] = 0; q = true; } if (q) { S.cambia = true; mide(S, f); } }
const filas = (S, f, m) => { if (S.R[f] & ~m) filtra(S, f, (p) => m & (1 << (p / S.M.n))); };
const cols = (S, f, m) => { if (S.C[f] & ~m) filtra(S, f, (p) => m & (1 << (p % S.M.n))); };
const zonas = (S, f, m) => { if (S.Z[f] & ~m) filtra(S, f, (p) => m & (1 << S.M.zona[p])); };

// Lo que dice una pista de una sola ficha, o de todas, sin mirar dónde están las demás: se mira una vez
function sola(S, [t, a, b, d]) {
  const { M } = S, { n } = M, ult = n - 1, J = (x) => M.junto[x] || NADA, E = (x) => M.sobre[x] || NADA;
  if (t === 'zona') zonas(S, a, 1 << b);
  else if (t === 'noz') zonas(S, a, ~((1 << b) | (d == null ? 0 : 1 << d)));
  else if (t === 'oz') zonas(S, a, (1 << b) | (1 << d));
  else if (t === 'sobre') filtra(S, a, (p) => E(b)[p]);
  else if (t === 'junto') filtra(S, a, (p) => J(b)[p]);
  else if (t === 'nojunto') filtra(S, a, (p) => !J(b)[p]);
  else if (t === 'unico') for (let f = 0; f < ult; f++) filtra(S, f, (p) => !!J(b)[p] === (f === a));
  else if (t === 'borde') { if (b < 2) filas(S, a, b ? 1 << ult : 1); else cols(S, a, b === 3 ? 1 << ult : 1); }
  else if (t === 'esq') { filas(S, a, 1 | (1 << ult)); cols(S, a, 1 | (1 << ult)); }
  else if (t === 'vacia') for (let f = 0; f < n; f++) zonas(S, f, ~(1 << a));
  else if (t === 'nadie') for (let f = 0; f < ult; f++) filtra(S, f, (p) => !E(a)[p]);
  else if (t === 'lejos') for (let f = 0; f < ult; f++) filtra(S, f, (p) => !J(a)[p]);
}
// Lo que se saca de una pista que relaciona a unos con otros, con lo que ya se sabe
function entre(S, [t, a, b, k]) {
  const n = S.M.n, todo = (1 << n) - 1, corre = (m, k) => (k > 0 ? m << k : m >> -k) & todo;
  if (t === 'fila') { filas(S, a, corre(S.R[b], k)); filas(S, b, corre(S.R[a], -k)); }
  else if (t === 'col') { cols(S, a, corre(S.C[b], k)); cols(S, b, corre(S.C[a], -k)); }
  else if (t === 'sube') { filas(S, a, (1 << uno(S.R[b])) - 1); filas(S, b, todo & ~((2 << uno(S.R[a] & -S.R[a])) - 1)); }
  else if (t === 'izq') { cols(S, a, (1 << uno(S.C[b])) - 1); cols(S, b, todo & ~((2 << uno(S.C[a] & -S.C[a])) - 1)); }
  else if (t === 'con') { zonas(S, a, S.Z[b]); zonas(S, b, S.Z[a]); const V = S.Z[n - 1]; if (solo(V)) { zonas(S, a, ~V); zonas(S, b, ~V); } }
  else if (t === 'sin') { if (solo(S.Z[a])) zonas(S, b, ~S.Z[a]); if (solo(S.Z[b])) zonas(S, a, ~S.Z[b]); }
  else if (t === 'solo') for (let f = 0; f < n; f++) { if (f === a) continue; if (solo(S.Z[a])) zonas(S, f, ~S.Z[a]); if (solo(S.Z[f])) zonas(S, a, ~S.Z[f]); }
  else if (t === 'hay') { const z = 1 << a, pu = [], ya = []; for (let f = 0; f < n - 1; f++) { if (S.Z[f] & z) pu.push(f); if (S.Z[f] === z) ya.push(f); } if (pu.length < b || ya.length > b) S.mal = true; else if (pu.length === b) pu.forEach((f) => zonas(S, f, z)); else if (ya.length === b) for (const f of pu) if (S.Z[f] !== z) zonas(S, f, ~z); if (b > 1) zonas(S, n - 1, ~z); }
}
const SOLAS = new Set(['zona', 'noz', 'oz', 'sobre', 'junto', 'nojunto', 'unico', 'borde', 'esq', 'vacia', 'nadie', 'lejos']);
// Con la cosa hay una sola persona
function culpable(S) {
  const n = S.M.n, V = n - 1;
  for (let z = 0; z < S.M.k; z++) {
    const b = 1 << z; if (!(S.Z[V] & b)) continue; let pu = 0, ya = 0, q = -1; for (let f = 0; f < V; f++) if (S.Z[f] & b) { pu++; q = f; if (S.Z[f] === b) ya++; }
    if (!pu || ya > 1) zonas(S, V, ~b); else if (S.Z[V] === b) { if (pu === 1) zonas(S, q, b); else if (ya === 1) for (let f = 0; f < V; f++) if (S.Z[f] !== b) zonas(S, f, ~b); }
    if (S.mal) return;
  }
}
// Una ficha por fila y por columna
function unaPorLinea(S) {
  const { n } = S.M;
  for (let f = 0; f < n; f++) if (S.N[f] === 1) { const r = S.R[f], c = S.C[f]; for (let q = 0; q < n; q++) if (q !== f) { filas(S, q, ~r); cols(S, q, ~c); } if (S.mal) return; }
  for (let i = 0; i < n; i++) { let fr = -1, nr = 0, fc = -1, nc = 0; for (let f = 0; f < n; f++) { if (S.R[f] & (1 << i)) { nr++; fr = f; } if (S.C[f] & (1 << i)) { nc++; fc = f; } } if (!nr || !nc) { S.mal = true; return; } if (nr === 1) filas(S, fr, 1 << i); if (nc === 1) cols(S, fc, 1 << i); if (S.mal) return; }
}
// Varias fichas que se reparten las mismas filas (o columnas): ahí no cabe nadie más. m: cuántas a la vez, como mucho
function reparto(S, m) {
  const { n, nn } = S.M;
  for (const [L, quita] of [[S.R, filas], [S.C, cols]]) for (let s = 1; s < (1 << n); s++) {
    const k = bits(s); if (k > m) continue; let u = 0; for (let f = 0; f < n; f++) if (s & (1 << f)) u |= L[f]; const w = bits(u);
    if (w < k) { S.mal = true; return; } if (w === k) for (let f = 0; f < n; f++) if (!(s & (1 << f))) quita(S, f, ~u); if (S.mal) return;
  }
  // Y al revés: una fila en la que solo queda libre una columna (o dos filas, dos columnas) se queda con ella
  const H = Array(n).fill(0); for (let p = 0; p < nn; p++) for (let f = 0; f < n; f++) if (S.c[f][p]) { H[Math.floor(p / n)] |= 1 << (p % n); break; }
  for (let s = 1; s < (1 << n); s++) {
    const k = bits(s); if (k > m) continue; let u = 0; for (let r = 0; r < n; r++) if (s & (1 << r)) u |= H[r]; const w = bits(u);
    if (w < k) { S.mal = true; return; } if (w === k) for (let f = 0; f < n; f++) filtra(S, f, (p) => s & (1 << (p / n)) || !(u & (1 << (p % n)))); if (S.mal) return;
  }
}
const acabado = (S) => S.N.every((x) => x === 1);
// Todo lo que se deduce de unas pistas. tec 1: lo que se ve de una fila o de una columna; 2: además, parejas; 3: además, tríos.
// ok: se llega al final · v: cuántas vueltas ha hecho falta darle; las difíciles cuentan más
export function razona(M, pistas, tec = 3, puestos = []) {
  const S = nuevo(M); for (const [f, p] of puestos) filtra(S, f, (q) => q === p);
  const una = pistas.filter((x) => SOLAS.has(x[0])), dos = pistas.filter((x) => !SOLAS.has(x[0])); let v = 1;
  for (const x of una) sola(S, x);
  for (let i = 0; i < 90 && !S.mal; i++) {
    do { S.cambia = false; unaPorLinea(S); } while (S.cambia && !S.mal);
    if (S.mal || acabado(S)) break;
    S.cambia = false; for (const x of dos) { entre(S, x); if (S.mal) break; } if (!S.mal) culpable(S); if (S.mal) break; if (S.cambia) { v += 1; continue; }
    for (let m = 1; m <= tec && !S.cambia && !S.mal; m++) { reparto(S, m); if (S.cambia) v += m; }
    if (!S.cambia) break;
  }
  return { ok: !S.mal && acabado(S), v, S };
}
export const lugares = (S) => S.c.map((c) => c.indexOf(1));

// ¿Se cumple una pista con todos puestos? pos: la casilla de cada ficha
export function cumple(M, [t, a, b, d], pos) {
  const { n, zona } = M, F = (f) => Math.floor(pos[f] / n), C = (f) => pos[f] % n, Z = (f) => zona[pos[f]], J = (x, p) => !!(M.junto[x] || NADA)[p], E = (x, p) => !!(M.sobre[x] || NADA)[p], gente = [...Array(n - 1).keys()];
  switch (t) {
    case 'zona': return Z(a) === b; case 'noz': return Z(a) !== b && Z(a) !== d; case 'oz': return Z(a) === b || Z(a) === d;
    case 'sobre': return E(b, pos[a]); case 'junto': return J(b, pos[a]); case 'nojunto': return !J(b, pos[a]); case 'unico': return gente.every((f) => J(b, pos[f]) === (f === a));
    case 'borde': return b < 2 ? F(a) === (b ? n - 1 : 0) : C(a) === (b === 3 ? n - 1 : 0); case 'esq': return F(a) % (n - 1) === 0 && C(a) % (n - 1) === 0;
    case 'fila': return F(a) - F(b) === d; case 'col': return C(a) - C(b) === d; case 'sube': return F(a) < F(b); case 'izq': return C(a) < C(b);
    case 'con': return Z(a) === Z(b); case 'sin': return Z(a) !== Z(b); case 'solo': return pos.every((_, f) => f === a || Z(f) !== Z(a));
    case 'vacia': return pos.every((_, f) => Z(f) !== a); case 'hay': return gente.filter((f) => Z(f) === a).length === b;
    case 'nadie': return gente.every((f) => !E(a, pos[f])); case 'lejos': return gente.every((f) => !J(a, pos[f]));
  }
  return true;
}
// De quién habla cada pista (la primera) y a quién nombra. Las de zonas y muebles no son de nadie (-1)
const DE_NADIE = new Set(['vacia', 'hay', 'nadie', 'lejos']), CON_OTRO = new Set(['fila', 'col', 'sube', 'izq', 'con', 'sin']);
export const deQuien = ([t, a]) => (DE_NADIE.has(t) ? -1 : a);
export const nombra = ([t, a, b]) => (DE_NADIE.has(t) ? [] : CON_OTRO.has(t) ? [a, b] : [a]);

// ---------------- Inventar el plano ----------------
const seguida = (zona, z, n) => { const l = []; zona.forEach((x, p) => x === z && l.push(p)); if (!l.length) return false; const v = new Set([l[0]]), q = [l[0]]; while (q.length) { const p = q.pop(), c = p % n; for (const w of [p - n, p + n, c ? p - 1 : -1, c < n - 1 ? p + 1 : -1]) if (w >= 0 && w < n * n && zona[w] === z && !v.has(w)) { v.add(w); q.push(w); } } return v.size === l.length; };
// Se parte el cuadrado en k habitaciones, primero las más grandes, y luego algunas se comen un trozo de la de al lado para que no sean todas rectángulos
function parte(n, k) {
  let R = [[0, 0, n, n]]; // fila, columna, alto, ancho
  while (R.length < k) {
    R.sort((a, b) => b[2] * b[3] - a[2] * a[3] + (Math.random() - 0.5) * 2); const i = R.findIndex((r) => Math.max(r[2], r[3]) >= 4 || (R.length >= 3 && Math.max(r[2], r[3]) === 3 && Math.min(r[2], r[3]) >= 2)); if (i < 0) break;
    const [r, c, a, b] = R[i], alto = a > b || (a === b && Math.random() < 0.5), L = alto ? a : b, m = L >= 4 ? 2 : 1, s = m + rnd(L - 2 * m + 1); R.splice(i, 1, ...(alto ? [[r, c, s, b], [r + s, c, a - s, b]] : [[r, c, a, s], [r, c + s, a, b - s]]));
  }
  const zona = Array(n * n); R.forEach(([r, c, a, b], z) => { for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) zona[(r + i) * n + c + j] = z; });
  for (let v = 0, q = n < 5 ? rnd(2) : 1 + rnd(n - 3); v < 40 && q; v++) {
    const p = rnd(n * n), h = Math.random() < 0.5, o = h ? p + 1 : p + n; if (h ? p % n === n - 1 : p >= n * (n - 1)) continue;
    const z = zona[p], w = [-n, n, -1, 1].map((d) => p + d).find((x) => x >= 0 && x < n * n && (Math.abs(x - p) > 1 || Math.floor(x / n) === Math.floor(p / n)) && zona[x] !== z); if (zona[o] !== z || w == null) continue;
    const y = zona[w], d = w - p; if (zona[o + d] !== y || (h ? Math.floor((o + d) / n) !== Math.floor((p + d) / n) : 0)) continue; if (zona.filter((x) => x === z).length < 6) continue; // el trozo son dos casillas, y las dos tocan la otra habitación
    const Q = zona.slice(); Q[p] = Q[o] = y; if (seguida(Q, z, n) && seguida(Q, y, n)) { zona.splice(0, zona.length, ...Q); q--; }
  }
  return { zona, k: R.length };
}
// Muebles: a cada habitación, los suyos. Los que no se pueden ocupar, mejor contra la pared
function amuebla(n, zona, k, ajuar, lleno) {
  const obj = Array(n * n).fill(null), usado = {};
  for (let z = 0; z < k; z++) {
    const l = shuffle([...zona.keys()].filter((p) => zona[p] === z)), tiene = Math.min(l.length - 2, Math.max(1, Math.round(l.length * (lleno + (Math.random() - 0.5) * 0.14)))), suyos = shuffle(ajuar[z].slice()); let fijos = 0;
    const pared = (p) => { const c = p % n; return [[p - n, p < n], [p + n, p >= n * (n - 1)], [p - 1, !c], [p + 1, c === n - 1]].filter(([q, b]) => b || zona[q] !== z).length; };
    for (let i = 0; i < tiene; i++) {
      let t = suyos[i % suyos.length]; if (!t.si && fijos >= Math.ceil(l.length * 0.45)) { t = suyos.find((x) => x.si); if (!t) break; }
      if (t.uno && usado[t.t]) { const o = suyos.find((x) => !(x.uno && usado[x.t]) && x !== t); if (!o) continue; t = o; if (!t.si && fijos >= Math.ceil(l.length * 0.45)) continue; }
      const q = l.filter((p) => !obj[p]).sort((a, b) => (t.si ? 0 : pared(b) - pared(a)) + (Math.random() - 0.5) * 1.6)[0]; if (q == null) break; obj[q] = { t: t.t, i: t.i, si: !!t.si }; usado[t.t] = 1; if (!t.si) fijos++;
    }
  }
  return obj;
}
// Coloca a todos: una ficha por fila y por columna, y la cosa en una zona donde haya una persona nada más
function coloca(M) {
  const { n, libre, zona } = M;
  for (let v = 0; v < 60; v++) {
    const de = Array(n).fill(-1); let us = 0; const go = (r) => { if (r === n) return true; for (const c of shuffle([...Array(n).keys()])) if (!(us & (1 << c)) && libre[r * n + c]) { us |= 1 << c; de[r] = c; if (go(r + 1)) return true; us &= ~(1 << c); } return false; };
    if (!go(0)) return null; const l = de.map((c, r) => r * n + c), hay = {}; l.forEach((p) => (hay[zona[p]] = (hay[zona[p]] || 0) + 1));
    const dos = l.filter((p) => hay[zona[p]] === 2); if (!dos.length) continue; const cosa = pick(dos); return [...shuffle(l.filter((p) => p !== cosa)), cosa];
  }
  return null;
}

// ---------------- Inventar las pistas ----------------
// Todas las que son verdad. pesos: cuáles salen y con qué frecuencia
function verdades(M, pos, pesos) {
  const { n, k, zona } = M, out = [], ok = (x) => { if (pesos[x[0]] && cumple(M, x, pos)) out.push(x); }, V = n - 1, tipos = [...new Set(M.obj.filter(Boolean).map((o) => o.t))];
  for (let a = 0; a < n; a++) {
    const z = zona[pos[a]]; ok(['zona', a, z]); for (let y = 0; y < k; y++) if (y !== z) { ok(['noz', a, y]); ok(['oz', a, ...(Math.random() < 0.5 ? [y, z] : [z, y])]); for (let w = y + 1; w < k; w++) ok(['noz', a, y, w]); }
    for (const t of tipos) { if (M.sobre[t]) ok(['sobre', a, t]); ok(['junto', a, t]); if (a < V) { if (!M.junto[t][pos[V]]) ok(['unico', a, t]); ok(['nojunto', a, t]); } }
    for (let b = 0; b < 4; b++) ok(['borde', a, b]); ok(['esq', a]); if (a === V) break;
    for (let b = 0; b < n; b++) if (b !== a) { for (const d of [-2, -1, 1, 2]) { ok(['fila', a, b, d]); ok(['col', a, b, d]); } ok(['sube', a, b]); ok(['izq', a, b]); if (b < V) { ok(['con', a, b]); ok(['sin', a, b]); } }
    ok(['solo', a]);
  }
  for (let z = 0; z < k; z++) { ok(['vacia', z]); for (const c of [2, 3]) ok(['hay', z, c]); }
  for (const t of tipos) { if (M.sobre[t] && !M.sobre[t][pos[V]]) ok(['nadie', t]); if (!M.junto[t][pos[V]]) ok(['lejos', t]); }
  return out;
}
// N: { n, k: [de, a] zonas, pesos, tec, v: [de, a] vueltas, sueltas: cuántas pistas que no son de nadie, dos: cuántas personas pueden tener dos, cosa: si la cosa puede tener pista, lleno }
// ajuar(k): qué muebles puede haber en cada una de las k zonas; con uno, no hay más que uno en todo el plano. El que valga vuelve en el resultado
export function crea(N, ajuar, ms = 320) {
  const t0 = Date.now(), { n, pesos, tec } = N, V = n - 1; let best = null;
  for (let i = 0; i < 4000 && (Date.now() - t0 < ms || !best) && Date.now() - t0 < ms * 10; i++) {
    const { zona, k } = parte(n, N.k[0] + rnd(N.k[1] - N.k[0] + 1)); if (k < N.k[0]) continue;
    const suyo = ajuar(k), M = modelo({ n, zona, k, obj: amuebla(n, zona, k, suyo, N.lleno) }), pos = coloca(M); if (!pos) continue;
    const todas = verdades(M, pos, pesos), l = pistasPara(M, todas, N); if (!l) continue;
    const { ok, v } = razona(M, l, tec); if (!ok) continue;
    const de = Array(n).fill(0); let sueltas = 0; l.forEach((x) => { const q = deQuien(x); if (q < 0) sueltas++; else de[q]++; });
    const dobles = de.filter((x, f) => f < V && x > 1).length, rep = l.length - new Set(l.map((x) => x[0] + (x[0] === 'junto' || x[0] === 'sobre' ? x[2] : ''))).size;
    const fuera = Math.max(0, N.v[0] - v) * 2 + Math.max(0, v - N.v[1]) * 2 + Math.max(0, dobles - N.dos) * 1.5 + de.filter((x) => x > 2).length * 6 + Math.max(0, sueltas - N.sueltas) * 3 + rep * 0.35;
    if (!best || fuera < best.fuera) best = { fuera, M, pos, pistas: l, v, ajuar: suyo };
    if (fuera < 0.8) break;
  }
  return best;
}
function pistasPara(M, todas, N) {
  const { n } = M, V = n - 1, { pesos, tec } = N, por = Array.from({ length: n + 1 }, () => []); for (const x of todas) { const q = deQuien(x); if (q === V && !N.cosa) continue; por[q < 0 ? n : q].push(x); }
  const saca = (l) => { if (!l.length) return null; const clase = {}; l.forEach((x) => (clase[x[0]] = clase[x[0]] || []).push(x)); let r = Math.random() * Object.keys(clase).reduce((a, t) => a + pesos[t], 0); for (const t in clase) if ((r -= pesos[t]) < 0) return pick(clase[t]); return l[0]; };
  let l = []; const pon = (x) => { l.push(x); const q = deQuien(x), L = por[q < 0 ? n : q]; por[q < 0 ? n : q] = L.filter((y) => y !== x && !(y[0] === x[0] && (q >= 0 || y[1] === x[1])) && !(q >= 0 && choca(x, y))); };
  for (let f = 0; f < V; f++) { const x = saca(por[f]); if (!x) return null; pon(x); }
  // Se añaden pistas que digan algo nuevo hasta que salga
  const cuantas = (S) => S.N.reduce((a, x) => a + x, 0); let r = razona(M, l, tec), sueltas = 0;
  for (let v = 0; v < 60 && !r.ok; v++) {
    const f = Math.random() < 0.22 && sueltas < N.sueltas + 1 ? n : N.cosa && Math.random() < 0.12 ? V : rnd(V); if (f < V && l.filter((x) => deQuien(x) === f).length >= 2) continue;
    const x = saca(por[f]); if (!x) continue; const q = razona(M, [...l, x], tec); if (cuantas(q.S) >= cuantas(r.S)) continue; pon(x); if (f === n) sueltas++; r = q;
  }
  if (!r.ok) return null;
  // Y se quitan las que sobran, dejando al menos una a cada persona
  for (const x of shuffle(l.slice()).sort((a, b) => (deQuien(a) < 0 ? 0 : 1) - (deQuien(b) < 0 ? 0 : 1) || (a[0] === 'zona' ? 0 : 1) - (b[0] === 'zona' ? 0 : 1))) { const q = deQuien(x); if (q >= 0 && q < V && l.filter((y) => deQuien(y) === q).length < 2) continue; const m = l.filter((y) => y !== x); if (razona(M, m, tec).ok) l = m; }
  return l;
}
// Dos pistas de la misma persona que dirían casi lo mismo
const MISMO = [['zona', 'noz', 'oz'], ['fila', 'sube', 'borde', 'esq'], ['col', 'izq', 'borde', 'esq'], ['con', 'solo', 'zona', 'sin'], ['junto', 'unico'], ['nojunto', 'unico', 'junto']];
const choca = (x, y) => MISMO.some((g) => g.includes(x[0]) && g.includes(y[0]) && !(x[0] === 'junto' && y[0] === 'nojunto'));

// ---------------- Pistas para quien juega ----------------
// Con lo que ya hay puesto, la ficha que menos cuesta colocar y las pistas que hacen falta: { f, p, con: [números] }
export function siguiente(M, pistas, puestos) {
  const ya = new Set(puestos.map(([f]) => f)), I = [...pistas.keys()];
  const con = (l) => { const { S } = razona(M, l.map((i) => pistas[i]), 3, puestos); if (S.mal) return null; for (let f = 0; f < M.n; f++) if (!ya.has(f) && S.N[f] === 1) return { f, p: S.c[f].indexOf(1) }; return null; };
  let r = con([]); if (r) return { ...r, con: [] };
  for (const i of I) if ((r = con([i]))) return { ...r, con: [i] };
  for (const i of I) for (const j of I) if (i < j && (r = con([i, j]))) return { ...r, con: [i, j] };
  if (I.length < 14) for (const i of I) for (const j of I) for (const k of I) if (i < j && j < k && (r = con([i, j, k]))) return { ...r, con: [i, j, k] };
  let l = I.slice(); if (!con(l)) return null;
  for (const i of I) { const q = l.filter((x) => x !== i); if (con(q)) l = q; }
  return { ...con(l), con: l };
}
