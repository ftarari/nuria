// Cuadrícula lógica: deduce, con unas pistas, qué le corresponde a cada persona. Aquí se inventan los problemas y se resuelven como lo
// haría una persona, tachando lo que no puede ser. Solo se dan por buenos los que salen así, sin tener que probar a ver qué pasa.
//
// Una «cosa» es un número: categoría × n + valor. La categoría 0 son las personas. En la solución, sol[c][v] es la persona que tiene
// el valor v de la categoría c. Pistas:
//   si a b       son la misma persona                 no a b      no lo son               ni a b1 b2   a no es ninguna de las dos
//   o a b1 b2    a es una de las dos, y no las dos    uno a1 a2 b1 b2   de las personas a1 y a2, una es b1 y la otra b2
//   antes a b c  a va antes que b en la categoría c   justo a b c       va justo antes     junto a b c   va justo antes o justo después
import { shuffle, pick, rnd } from '../util.js';

const bits = (m) => { let k = 0; for (; m; m &= m - 1) k++; return k; };
const solo = (m) => 31 - Math.clz32(m);

// ---------------- Lo que se sabe ----------------
// P[a * K + c]: qué valores de la categoría c pueden ir con la cosa a, en bits
export const nuevo = (n, K) => ({ n, K, P: Array.from({ length: n * K * K }, (_, i) => { const a = Math.floor(i / K), c = i % K; return Math.floor(a / n) === c ? 1 << (a % n) : (1 << n) - 1; }), mal: false, cambia: false });
const copia = (S) => ({ ...S, P: S.P.slice() });
const cat = (S, a) => Math.floor(a / S.n);
const puede = (S, a, b) => !!(S.P[a * S.K + cat(S, b)] & (1 << (b % S.n)));
const es = (S, a, b) => S.P[a * S.K + cat(S, b)] === 1 << (b % S.n);
function deja(S, a, c, m) { // de a, en la categoría c, solo pueden quedar los de m
  const i = a * S.K + c, fuera = S.P[i] & ~m; if (!fuera) return;
  S.P[i] &= m; S.cambia = true; if (!S.P[i]) { S.mal = true; return; }
  for (let v = 0; v < S.n; v++) if (fuera & (1 << v)) deja(S, c * S.n + v, cat(S, a), ~(1 << (a % S.n)));
}
const no = (S, a, b) => deja(S, a, cat(S, b), ~(1 << (b % S.n)));
const si = (S, a, b) => { if (cat(S, a) === cat(S, b)) { if (a !== b) S.mal = true; } else deja(S, a, cat(S, b), 1 << (b % S.n)); };
// Lo que se sabe de una cosa vale para la que va con ella, y dos que no pueden coincidir en algo no son la misma
function une(S) {
  const { n, K, P } = S, T = n * K;
  for (let a = 0; a < T && !S.mal; a++) for (let c = 0; c < K; c++) {
    if (c === cat(S, a)) continue;
    const m = P[a * K + c];
    if (bits(m) === 1) { const b = c * n + solo(m); for (let v = 0; v < n; v++) if (v !== a % n) no(S, cat(S, a) * n + v, b); for (let d = 0; d < K; d++) if (d !== cat(S, a)) deja(S, a, d, P[b * K + d]); }
    else for (let v = 0; v < n; v++) if (m & (1 << v)) { const b = c * n + v; for (let d = 0; d < K; d++) if (!(P[a * K + d] & P[b * K + d])) { no(S, a, b); break; } }
  }
}
// Lo que se deduce de una pista con lo que ya se sabe
function aplica(S, [t, a, b, c, d]) {
  const { n, K, P } = S, pos = (x, k) => P[x * K + k];
  if (t === 'si') si(S, a, b);
  else if (t === 'no') no(S, a, b);
  else if (t === 'ni') { no(S, a, b); no(S, a, c); }
  else if (t === 'o') {
    if (cat(S, b) === cat(S, c)) deja(S, a, cat(S, b), (1 << (b % n)) | (1 << (c % n)));
    else { no(S, b, c); if (!puede(S, a, b)) si(S, a, c); if (!puede(S, a, c)) si(S, a, b); if (es(S, a, b)) no(S, a, c); if (es(S, a, c)) no(S, a, b); }
  } else if (t === 'uno') {
    no(S, c, d); for (const x of [c, d]) deja(S, x, cat(S, a), (1 << (a % n)) | (1 << (b % n)));
    if (!puede(S, a, c) || !puede(S, b, d)) { si(S, a, d); si(S, b, c); } else if (!puede(S, a, d) || !puede(S, b, c)) { si(S, a, c); si(S, b, d); }
  } else {
    no(S, a, b); const A = pos(a, c), B = pos(b, c), todo = (1 << n) - 1; if (!A || !B) return;
    if (t === 'antes') { deja(S, a, c, (1 << solo(B)) - 1); const lo = solo(A & -A); deja(S, b, c, todo & ~((2 << lo) - 1)); }
    else if (t === 'justo') { deja(S, a, c, B >> 1); deja(S, b, c, (A << 1) & todo); }
    else { deja(S, a, c, (B >> 1) | ((B << 1) & todo)); deja(S, b, c, (A >> 1) | ((A << 1) & todo)); }
  }
}
export const sabido = (S) => { for (let i = 0; i < S.P.length; i++) if (bits(S.P[i]) !== 1) return false; return true; };
// Aplica las pistas una y otra vez. Devuelve cuántas vueltas han hecho falta (0: no se llega al final)
export function deduce(S, pistas, tope = 40) {
  for (let v = 1; v <= tope; v++) {
    S.cambia = false; for (const p of pistas) { aplica(S, p); if (S.mal) return 0; }
    for (let k = 0; k < 6 && !S.mal; k++) { const antes = S.cambia; S.cambia = false; une(S); if (!S.cambia) { S.cambia = antes; break; } S.cambia = true; }
    if (S.mal) return 0; if (sabido(S)) return v; if (!S.cambia) return 0;
  }
  return 0;
}
// ¿Se cumple una pista con todo puesto? quien(x): la persona de cada cosa
export function cumple([t, a, b, c, d], quien, lugar) {
  const ig = (x, y) => quien(x) === quien(y);
  if (t === 'si') return ig(a, b);
  if (t === 'no') return !ig(a, b);
  if (t === 'ni') return !ig(a, b) && !ig(a, c);
  if (t === 'o') return ig(a, b) !== ig(a, c);
  if (t === 'uno') return (ig(a, c) && ig(b, d)) || (ig(a, d) && ig(b, c));
  const x = lugar(a, c), y = lugar(b, c);
  return t === 'antes' ? x < y : t === 'justo' ? y - x === 1 : Math.abs(x - y) === 1;
}

// ---------------- Inventar uno ----------------
// cuanto pesa cada clase de pista: directas primero. orden: categorías que van en orden (planta, día, edad…)
//   max: cuántas pistas de las que dan una respuesta hecha · tope: pistas en total
export function crea({ n, K, orden, pesos, max, tope, vueltas = [1, 40], ms = 260 }) {
  const t0 = Date.now(); let best = null;
  for (let intento = 0; intento < 400 && (Date.now() - t0 < ms || !best) && Date.now() - t0 < ms * 8; intento++) {
    const sol = Array.from({ length: K }, (_, c) => (c ? shuffle([...Array(n).keys()]) : [...Array(n).keys()])), de = sol.map((l) => { const o = []; l.forEach((p, v) => (o[p] = v)); return o; });
    const p = pistasPara({ n, K, orden, pesos, max }, sol, de); if (!p) continue;
    // Se quitan las que sobran, antes las más directas
    let l = p.slice(); const peso = { si: 0, o: 2, ni: 3, no: 3, justo: 2, junto: 4, antes: 4, uno: 4 };
    for (const x of p.slice().sort((a, b) => peso[a[0]] - peso[b[0]] + (Math.random() - 0.5))) { const r = l.filter((y) => y !== x); if (deduce(nuevo(n, K), r)) l = r; }
    const v = deduce(nuevo(n, K), l), fuera = Math.max(0, l.length - tope) * 3 + Math.max(0, vueltas[0] - v) * 2 + Math.max(0, v - vueltas[1]) * 2 + l.length * 0.15;
    if (!best || fuera < best.fuera) best = { fuera, sol, pistas: l, v };
    if (fuera <= l.length * 0.15 && Date.now() - t0 > ms / 3) break;
  }
  return best && { sol: best.sol, pistas: shuffle(best.pistas), v: best.v };
}
function pistasPara({ n, K, orden, pesos, max }, sol, de) {
  const S = nuevo(n, K), out = [], T = n * K, clases = Object.entries(pesos).filter(([t]) => orden.length || !['antes', 'justo', 'junto'].includes(t)); let directas = 0;
  const persona = (a) => sol[Math.floor(a / n)][a % n], cosa = (c, p) => c * n + de[c][p], otra = (c, p) => { let v; do v = rnd(n); while (v === de[c][p]); return c * n + v; };
  const cual = () => { let r = Math.random() * clases.reduce((a, [, w]) => a + w, 0); for (const [t, w] of clases) if ((r -= w) < 0) return t; return clases[0][0]; };
  const cats = (menos) => shuffle([...Array(K).keys()].filter((c) => !menos.includes(c)));
  for (let k = 0; k < 420; k++) {
    // El sujeto es casi siempre una persona en los problemas pequeños y casi nunca en los grandes
    const t = cual(), a = t === 'uno' || Math.random() < (K * n <= 12 ? 0.6 : 0.4) ? rnd(n) : rnd(T), A = Math.floor(a / n), p = persona(a); let x = null;
    if (t === 'si') { if (directas >= max) continue; const [c] = cats([A]); x = ['si', a, cosa(c, p)]; }
    else if (t === 'no') { const [c] = cats([A]); x = ['no', a, otra(c, p)]; }
    else if (t === 'ni') { if (n < 4) continue; const [c] = cats([A, 0]), b = otra(c, p); let d; do d = otra(c, p); while (d === b); x = ['ni', a, b, d]; }
    else if (t === 'o') {
      const [c, d] = cats([A, 0]); if (c == null) continue;
      if (d != null && Math.random() < 0.4) { const par = [cosa(c, p), otra(d, p)]; if (persona(par[0]) === persona(par[1])) continue; x = ['o', a, ...par]; } else if (n > 3 || Math.random() < 0.3) x = ['o', a, cosa(c, p), otra(c, p)]; else continue;
      if (Math.random() < 0.5) [x[2], x[3]] = [x[3], x[2]];
    } else if (t === 'uno') { const q = persona(otra(A, p)), [c, d] = cats([A, 0]); if (d == null) continue; const b = cosa(A, q); x = ['uno', a, b, ...(Math.random() < 0.5 ? [cosa(c, p), cosa(d, q)] : [cosa(c, q), cosa(d, p)])]; }
    else {
      const c = pick(orden), l = cats([c]), A2 = l[0], B2 = Math.random() < 0.5 ? l[0] : l[1] ?? l[0]; let i = rnd(n), j = t === 'antes' ? rnd(n) : i + 1; if (j >= n || i >= j) continue;
      x = [t, cosa(A2, sol[c][i]), cosa(B2, sol[c][j]), c]; if (t === 'junto' && Math.random() < 0.5) [x[1], x[2]] = [x[2], x[1]];
    }
    const antes = S.P.join(); aplica(S, x); for (let v = 0; v < 6; v++) { S.cambia = false; une(S); if (!S.cambia) break; } if (S.mal) return null;
    if (S.P.join() === antes) continue; // no dice nada nuevo
    out.push(x); if (x[0] === 'si') directas++;
    if (deduce(copia(S), out)) return out;
  }
  return null;
}

// ---------------- Pistas para quien juega ----------------
// Con lo que ya hay puesto, la casilla que menos cuesta deducir y las pistas que hacen falta para verla: { a: persona, b: cosa, con: [números] }
export function siguiente(n, K, pistas, puesto) {
  const base = nuevo(n, K); for (const [a, b] of puesto) si(base, a, b); for (let k = 0; k < 6; k++) une(base);
  const hecho = new Set(puesto.map(([a, b]) => a + ',' + Math.floor(b / n)));
  const halla = (S) => { for (let a = 0; a < n; a++) for (let c = 1; c < K; c++) if (!hecho.has(a + ',' + c) && bits(S.P[a * K + c]) === 1) return { a, b: c * n + solo(S.P[a * K + c]) }; return null; };
  const con = (l) => { const S = copia(base); deduce(S, l.map((i) => pistas[i])); return S.mal ? null : halla(S); };
  const I = [...pistas.keys()]; let r = halla(base); if (r) return { ...r, con: [] };
  for (const i of I) if ((r = con([i]))) return { ...r, con: [i] };
  for (const i of I) for (const j of I) if (i < j && (r = con([i, j]))) return { ...r, con: [i, j] };
  for (const i of I) for (const j of I) for (const k of I) if (i < j && j < k && (r = con([i, j, k]))) return { ...r, con: [i, j, k] };
  let l = I.slice(); if (!con(l)) return null;
  for (const i of I) { const q = l.filter((x) => x !== i); if (con(q)) l = q; }
  return { ...con(l), con: l };
}
