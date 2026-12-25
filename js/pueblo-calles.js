// Los nombres de las calles: dónde empieza y acaba cada una, cómo se llama y dónde van sus rótulos. Solo cuentas; no dibuja nada.
// Las trazadas a mano llevan el nombre en la propia calle (n y tr, js/libre/trazado.js), por tramos: de esquina a esquina.
// Las de casillas no son un objeto, así que el nombre lo llevan sus casillas: t.rotulos = [{ n, h: [casillas], v: [casillas] }], en h si la
// calle va de lado a lado y en v si va de arriba abajo. Así, la casilla de un cruce es a la vez de las dos y cada una conserva el suyo.
//   pieza: un tramo recto o en curva, sin esquinas y con un solo nombre: { k: clave, n, e: por dónde va, en metros, f: del centro a las fachadas, t: tipo,
//          id, a, b (de una calle a mano: entre qué vértices) o ax, u0, u1, w0, w1, c (de una de casillas: por dónde va y cuáles son) }
import { N } from './pueblo-terreno.js';
import { eje, esPlaza, cercaDe, aContorno, dist, largo, TIPOS, nombresDe, conNombres, quiebra } from './libre/trazado.js';
import { centroCas, casillaDe } from './libre/casillas.js';

const OTRO = { h: 'v', v: 'h' }, RECTO = 0.64; // coseno de 50°: hasta ahí, una calle que sigue a otra es la misma
const idx = (ax, u, w) => (u < 0 || w < 0 || u >= N || w >= N ? -1 : ax === 'h' ? w * N + u : u * N + w), uw = (ax, i) => (ax === 'h' ? [i % N, Math.floor(i / N)] : [Math.floor(i / N), i % N]);
const en = (ax, u, w) => (ax === 'h' ? [u, w] : [w, u]); // de lo que avanza y lo que se aparta, a [x, z]

// ---------------- Los datos ----------------
// Repasa los nombres al leer el pueblo. limpia(texto): el nombre como se guarda, o vacío
export function repasaNombres(t, limpia) {
  for (const c of t.calles || []) if (c.tr) { const L = esPlaza(c) || !Array.isArray(c.tr) ? [] : c.tr.filter((q) => Array.isArray(q) && Number.isInteger(q[0]) && q[0] > 0 && q[0] < c.p.length - 1).sort((a, b) => a[0] - b[0]).map(([i, n]) => [i, limpia(n)]); if (L.length) c.tr = L; else delete c.tr; }
  if (t.rotulos === undefined) return; const hay = new Set(Object.values(t.st).flat()), R = new Map(), de = { h: new Set(), v: new Set() };
  for (const r of Array.isArray(t.rotulos) ? t.rotulos : []) { const n = r && limpia(r.n); if (!n) continue; const q = R.get(n) || { n, h: [], v: [] }; for (const ax of ['h', 'v']) for (const i of Array.isArray(r[ax]) ? r[ax] : []) if (hay.has(i) && !de[ax].has(i)) { de[ax].add(i); q[ax].push(i); } if (q.h.length || q.v.length) R.set(n, q); }
  if (R.size) t.rotulos = [...R.values()]; else delete t.rotulos;
}
// Las casillas de calle del pueblo: de qué tipo son y cómo se llama la calle que pasa por ellas en cada dirección
function mapaDe(t) { const M = { k: new Map(), h: new Map(), v: new Map() }; for (const k in t.st) for (const i of t.st[k]) M.k.set(i, k); for (const r of t.rotulos || []) for (const ax of ['h', 'v']) for (const i of r[ax]) if (M.k.has(i)) M[ax].set(i, r.n); return M; }
// Al añadir casillas, las que alargan una calle con nombre son de esa calle. antes: las que había
export function heredaNombres(t, antes) {
  if (!t.rotulos) return; const M = mapaDe(t), nuevas = [...M.k.keys()].filter((i) => !antes.has(i)), mas = [];
  for (const ax of ['h', 'v']) for (const i of nuevas) { if (M[ax].has(i)) continue; const [u, w] = uw(ax, i), k = M.k.get(i); let m = null; for (const s of [-1, 1]) for (let j = 1; j < N && (!m || j < m.j); j++) { const o = idx(ax, u + s * j, w); if (M.k.get(o) !== k) break; const n = M[ax].get(o); if (n) { m = { j, n }; break; } } if (m) mas.push([ax, i, m.n]); }
  if (mas.length) { t.rotulos = t.rotulos.map((r) => ({ ...r, h: r.h.slice(), v: r.v.slice() })); for (const [ax, i, n] of mas) t.rotulos.find((r) => r.n === n)[ax].push(i); }
}

// ---------------- Las piezas ----------------
// Los tramos de una calle a mano
export function tramosDe(c) {
  const L = nombresDe(c), p = c.p, corte = [0]; for (let i = 1; i < p.length - 1; i++) if (L[i] !== L[i - 1] || quiebra(p[i - 1], p[i], p[i + 1])) corte.push(i); corte.push(p.length - 1);
  const e = eje(c), R = []; let k0 = 0; for (let j = 0; j < corte.length - 1; j++) { const a = corte[j], b = corte[j + 1]; let k1 = e.length - 1; if (b < p.length - 1) { let m = 1e9; for (let k = k0 + 1; k < e.length; k++) { const d = dist(e[k], p[b]); if (d < m) { m = d; k1 = k; } } } R.push({ k: `${c.id}:${a}`, id: c.id, a, b, n: L[a], e: e.slice(k0, k1 + 1), f: TIPOS[c.t].f, t: c.t, p }); k0 = k1; }
  return R;
}
const libresDe = (t) => (t.calles || []).filter((c) => !esPlaza(c)).flatMap(tramosDe);
// La calle de casillas que pasa por una, en una dirección: todo lo seguido del mismo tipo y nombre, saltando los cruces con otras. Puede tener dos casillas de ancho, como las de los pueblos más antiguos
function tira(M, i, ax, ya = false) {
  const t = M.k.get(i), n = M[ax].get(i) || '', [u, w] = uw(ax, i), suya = (j) => M.k.get(j) === t && (M[ax].get(j) || '') === n, pasa = (j) => M.k.has(j) && [n, ''].includes(M[ax].get(j) || '');
  const punta = (w1, u1, s) => { for (;;) { if (suya(idx(ax, u1 + s, w1))) { u1 += s; continue; } let j = 1; while (j < 4 && pasa(idx(ax, u1 + s * j, w1)) && !suya(idx(ax, u1 + s * j, w1))) j++; if (j > 1 && j < 5 && suya(idx(ax, u1 + s * j, w1))) { u1 += s * j; continue; } return u1; } };
  const u0 = punta(w, u, -1), u1 = punta(w, u, 1), l = u1 - u0 + 1; let w0 = w, w1 = w;
  const fila = (q, vale) => { let c = 0; for (let k = u0; k <= u1; k++) if (vale(idx(ax, k, q))) c++; return c >= Math.max(1, l * 0.7); };
  if (!n && !ya && l > 2) for (const s of [-1, 1]) { const de = M[ax].get(idx(ax, u, w + s)); if (de && fila(w + s, (j) => M.k.get(j) === t && M[ax].get(j) === de)) return tira(M, idx(ax, u, w + s), ax, true); } // la segunda fila de una que ya tiene nombre
  if (l > 1) for (const s of [-1, 1]) if (fila(w + s, (j) => M.k.get(j) === t && [n, ''].includes(M[ax].get(j) || ''))) { if (s < 0) w0--; else w1++; }
  const c = []; for (let q = w0; q <= w1; q++) for (let k = u0; k <= u1; k++) { const j = idx(ax, k, q); if (M.k.has(j) && [n, ''].includes(M[ax].get(j) || '')) c.push(j); }
  return { k: `${ax}${idx(ax, u0, w0)}`, ax, u0, u1, w0, w1, c, n, t, f: (w1 - w0 + 1) * 2.5 };
}
// La que se toca es la más larga de las dos que pasan por la casilla
const elige = (M, i) => { const h = tira(M, i, 'h'), v = tira(M, i, 'v'); return v.u1 - v.u0 > h.u1 - h.u0 || (v.u1 - v.u0 === h.u1 - h.u0 && v.n && !h.n) ? v : h; };
// En la punta s de una calle de casillas, la que sigue: { P, s: por qué punta se entra, dobla }: recta, de otro tipo o nombre; o a la vuelta de la esquina, si no hay otra salida
function sigueCas(M, P, s) {
  const { ax, w0, w1 } = P, u = s > 0 ? P.u1 : P.u0; for (let w = w0; w <= w1; w++) { const i = idx(ax, u + s, w); if (!M.k.has(i)) continue; const Q = tira(M, i, ax); return elige(M, i).ax === ax && (s > 0 ? Q.u0 : Q.u1) === u + s ? { P: Q } : null; }
  const an = w1 - w0, lado = (w) => { for (let k = 0; k <= an; k++) { const i = idx(ax, u - s * k, w); if (M.k.has(i)) return i; } return -1; }, a = lado(w0 - 1), b = lado(w1 + 1); if (a >= 0 === b >= 0) return null;
  const i = a >= 0 ? a : b; if (M.k.get(i) !== P.t) return null; const Q = tira(M, i, OTRO[ax]); return Q.u1 - Q.u0 > Q.w1 - Q.w0 && (a >= 0 ? Q.u1 <= w1 : Q.u0 >= w0) ? { P: Q, s: a >= 0 ? 1 : -1, dobla: true } : null;
}
// Por dónde va, en metros. Donde dobla, hasta el centro de la esquina
function ejeCas(M, P) { if (P.e) return P; const m = (centroCas(P.w0) + centroCas(P.w1)) / 2, g = (s) => { const q = sigueCas(M, P, s); return q && q.dobla ? 2.5 - P.f : 2.5; }; P.e = [en(P.ax, centroCas(P.u0) - g(-1), m), en(P.ax, centroCas(P.u1) + g(1), m)]; return P; }

// Las dos puntas de una pieza: dónde y hacia dónde sale
function punta(P, s) {
  if (P.ax) return { q: en(P.ax, centroCas(s > 0 ? P.u1 : P.u0), (centroCas(P.w0) + centroCas(P.w1)) / 2), d: en(P.ax, s, 0) };
  const p = P.p, q = p[s > 0 ? P.b : P.a], o = p[s > 0 ? P.b - 1 : P.a + 1], l = dist(q, o) || 1; return { q, d: [(q[0] - o[0]) / l, (q[1] - o[1]) / l] };
}
const lados = [-1, 1], cosen = (A, B) => -(A.d[0] * B.d[0] + A.d[1] * B.d[1]);
// Quién sigue a una pieza por una punta: { P, s: por qué punta se entra, dobla }. K: { M, L: los tramos a mano }
function mejor(K, P, s) {
  const A = punta(P, s); let m = null; const prueba = (Q, r, cos) => { if (cos > RECTO && (!m || cos > m.cos)) m = { P: Q, s: r, cos }; }; const juntas = [];
  for (const Q of K.L) for (const r of lados) { if (Q.k === P.k) continue; const B = punta(Q, r), d = dist(A.q, B.q); if (d > (P.ax ? P.f + 2.8 : 0.6)) continue; juntas.push({ P: Q, s: r }); prueba(Q, r, cosen(A, B)); }
  if (P.ax) { const q = sigueCas(K.M, P, s); if (q && !q.dobla) prueba(q.P, -s, 1); if (m) return m; return q && q.dobla ? q : null; }
  for (const i of cercanas(K.M, A.q)) for (const ax of ['h', 'v']) { const Q = tira(K.M, i, ax); if (Q.u1 - Q.u0 < 1) continue; const [u] = uw(ax, i); for (const r of lados) if (u === (r > 0 ? Q.u1 : Q.u0)) prueba(Q, r, cosen(A, punta(Q, r))); }
  if (m) return m; if (juntas.length === 1 && juntas[0].P.t === P.t && !pasaOtra(K, A.q, [P, juntas[0].P])) return { ...juntas[0], dobla: true }; return null; // dos del mismo tipo que se juntan en una esquina, y nada más
}
const cercanas = (M, q) => { const x = casillaDe(q[0]), y = casillaDe(q[1]), R = []; for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const i = idx('h', x + a, y + b); if (M.k.has(i)) { R.push(i); if (!a && !b) break; } } return R; };
const pasaOtra = (K, q, menos) => K.L.some((o) => !menos.includes(o) && !menos.some((m) => m.k === o.k) && cercaDe(o.e, q[0], q[1]).d < 0.6) || cercanas(K.M, q).length > 0;
// Solo si se eligen la una a la otra: donde se juntan tres, siguen las dos que van más rectas
function sigue(K, P, s) { const m = mejor(K, P, s); if (!m) return null; const v = mejor(K, m.P, m.s); return v && v.P.k === P.k && v.s === s ? m : null; }
const todo = (t) => ({ M: mapaDe(t), L: libresDe(t) });
// Las piezas que forman una misma calle, en orden: [{ P, s: 1 si se recorre de su principio a su final }]. vale(Q): si esa entra
function cadena(K, P, vale) {
  const R = [{ P, s: 1 }], ya = new Set([P.k]); for (const lado of lados) { let q = { P, s: lado }; for (let g = 0; g < 400; g++) { const m = sigue(K, q.P, q.s); if (!m || ya.has(m.P.k) || !vale(m.P)) break; ya.add(m.P.k); q = { P: m.P, s: -m.s }; const x = { P: m.P, s: lado > 0 ? -m.s : m.s }; if (lado > 0) R.push(x); else R.unshift(x); } }
  for (const x of R) if (x.P.ax) ejeCas(K.M, x.P); return R;
}

// ---------------- Lo que se pregunta ----------------
// La pieza que se ha tocado. q: { id, p: dónde, en metros } o { i: casilla }
function busca(K, q) { if (q.i != null) return K.M.k.has(q.i) ? elige(K.M, q.i) : null; const L = K.L.filter((P) => P.id === q.id); return !q.p ? L[0] || null : L.reduce((m, P) => { const d = cercaDe(P.e, q.p[0], q.p[1]).d; return !m || d < m.d - 1e-6 ? { P, d } : m; }, null)?.P || null; }
export const nombreDeCalle = (t, q) => { const P = busca(todo(t), q); return P ? P.n : ''; };
// { P, toda: las piezas de la calle entera, seguidas y con el mismo nombre (o sin él), otra: cómo se llama la que sigue recta, si esta no tiene nombre }
export function calleDe(t, q) {
  const K = todo(t), P = busca(K, q); if (!P) return null; if (P.ax) ejeCas(K.M, P); const C = cadena(K, P, (Q) => Q.n === P.n); let otra = ''; if (!P.n) for (const [x, s] of [[C[0], -1], [C[C.length - 1], 1]]) { const m = sigue(K, x.P, x.s * s); if (m && !m.dobla && m.P.n) otra = otra || m.P.n; } return { P, toda: C.map((x) => x.P), otra };
}
// Todas las piezas de un tipo de calle, las de casillas en una sola
export function todasDe(t, tipo) { const c = (t.st[tipo] || []).slice(); return [...libresDe(t).filter((P) => P.t === tipo), ...(c.length ? [{ ax: 'h', t: tipo, c }] : [])]; }
// Pone nombre a unas piezas, o se lo quita si va vacío. No guarda
export function nombraPiezas(t, L, n) {
  const id = new Map(); for (const P of L) if (!P.ax) { if (!id.has(P.id)) id.set(P.id, []); id.get(P.id).push(P); }
  if (id.size) t.calles = t.calles.map((c) => { if (!id.has(c.id)) return c; const N = nombresDe(c); for (const P of id.get(c.id)) N.fill(n, P.a, P.b); return conNombres(c, N); });
  const T = L.filter((P) => P.ax); if (!T.length) return; const R = (t.rotulos || []).map((r) => ({ n: r.n, h: r.h.slice(), v: r.v.slice() }));
  for (const P of T) for (const ax of P.u1 - P.u0 < 2 ? ['h', 'v'] : [P.ax]) { const S = new Set(P.c); for (const r of R) r[ax] = r[ax].filter((i) => !S.has(i)); if (!n) continue; let r = R.find((o) => o.n === n); if (!r) R.push((r = { n, h: [], v: [] })); r[ax].push(...P.c); } // una de una o dos casillas no se sabe hacia dónde va: vale para las dos
  const Q = R.filter((r) => r.h.length || r.v.length); if (Q.length) t.rotulos = Q; else delete t.rotulos;
}
export const hayNombres = (t) => !!(t.rotulos && t.rotulos.length) || (t.calles || []).some((c) => !esPlaza(c) && (c.n || c.tr));

// Todas las calles con nombre: [{ n, e: por dónde va entera, f, piezas }]. Las que se llaman igual pero no se tocan salen aparte
export function callejero(t) {
  if (!hayNombres(t)) return []; const K = todo(t), ya = new Set(), R = [];
  const cas = (t.rotulos || []).flatMap((r) => ['h', 'v'].flatMap((ax) => { const L = [], S = new Set(); for (const i of r[ax]) if (!S.has(i) && K.M.k.has(i)) { const P = tira(K.M, i, ax); for (const j of P.c) S.add(j); S.add(i); if (P.u1 - P.u0 >= 2 || ax === elige(K.M, i).ax) L.push(P); } return L; }));
  for (const P of [...K.L.filter((q) => q.n), ...cas]) {
    if (ya.has(P.k)) continue; const C = cadena(K, P, (Q) => Q.n === P.n); for (const x of C) ya.add(x.P.k); const e = []; for (const { P: q, s } of C) for (const p of s > 0 ? q.e : q.e.slice().reverse()) if (!e.length || dist(p, e[e.length - 1]) > 0.05) e.push(p);
    const X = e.map((p) => p[0]), Z = e.map((p) => p[1]), f = Math.max(...C.map((x) => x.P.f)); R.push({ n: P.n, e, f, L: largo(e), piezas: C.map((x) => x.P), caja: [Math.min(...X) - f - 1, Math.min(...Z) - f - 1, Math.max(...X) + f + 1, Math.max(...Z) + f + 1] });
  } return R;
}
// En qué calle se está. antes: en la que se estaba, que en un cruce manda
export function enQueCalle(C, x, z, antes = null) { let m = null, d = 0.6; for (const c of C) { const [a, b, u, v] = c.caja; if (x < a || x > u || z < b || z > v) continue; const o = cercaDe(c.e, x, z).d - c.f - (c === antes ? 1.5 : 0); if (o < d) { d = o; m = c; } } return m; }
// Punto a s metros del principio, y hacia dónde va la calle ahí: [x, z, dx, dz]
export function aMetros(e, s) { let i = 0, l = 0; for (; i < e.length - 1; i++) { l = dist(e[i], e[i + 1]); if (s <= l || i === e.length - 2) break; s -= l; } const a = e[i], b = e[i + 1], u = l || 1; return [a[0] + ((b[0] - a[0]) * s) / u, a[1] + ((b[1] - a[1]) * s) / u, (b[0] - a[0]) / u, (b[1] - a[1]) / u]; }

// Dónde le tocan rótulos a una calle: a cada lado de cada cruce y en sus dos puntas. Devuelve [{ s0, s1: el cruce, de dónde a dónde, cruce, brazos: [{ s, d: ±1 }] }]
export function esquinas(t, g) {
  const M = mapaDe(t), suyas = new Set(g.piezas.map((P) => P.k)), cas = new Set(g.piezas.flatMap((P) => P.c || [])), e = g.e, S = [], pon = (s, w) => S.push([Math.max(0, s - w), Math.min(g.L, s + w)]);
  for (const Q of libresDe(t)) {
    if (suyas.has(Q.k)) continue; for (const q of [Q.e[0], Q.e[Q.e.length - 1]]) { const c = cercaDe(e, q[0], q[1]); if (c.d < (g.piezas.some((P) => P.ax) ? g.f + 0.6 : 0.6)) pon(c.s, Q.f); } for (const s of [0, g.L]) { const q = s ? e[e.length - 1] : e[0]; if (cercaDe(Q.e, q[0], q[1]).d < 0.6) pon(s, Q.f); }
    let s = 0; for (let i = 0; i < e.length - 1; i++) { const a = e[i], b = e[i + 1], l = dist(a, b); for (let j = 0; j < Q.e.length - 1; j++) { const c = Q.e[j], d = Q.e[j + 1], x = b[0] - a[0], z = b[1] - a[1], u = d[0] - c[0], v = d[1] - c[1], D = x * v - z * u; if (Math.abs(D) < 1e-6) continue; const k = ((c[0] - a[0]) * v - (c[1] - a[1]) * u) / D, r = ((c[0] - a[0]) * z - (c[1] - a[1]) * x) / D; if (k > 0 && k < 1 && r > 0 && r < 1) pon(s + k * l, Math.min(Q.f * 2.5, Q.f / Math.max(0.1, Math.abs(D) / (l * Math.hypot(u, v))))); } s += l; }
  }
  if (M.k.size) { // con las de casillas: por dónde las pisa, y por dónde salen otras de las suyas
    let a = -1; const n = Math.ceil(g.L), es = (x, z) => { const i = idx('h', casillaDe(x), casillaDe(z)); return M.k.has(i) && !cas.has(i); }; for (let s = 0; s <= n; s++) { const q = aMetros(e, Math.min(s, g.L)), hay = s < n && es(q[0], q[1]); if (hay && a < 0) a = s; if (!hay && a >= 0) { pon((a + s) / 2, Math.max(1.5, (s - a) / 2)); a = -1; } }
    for (const P of g.piezas) if (P.ax) for (let u = P.u0; u <= P.u1; u++) if ([P.w0 - 1, P.w1 + 1].some((w) => { const i = idx(P.ax, u, w); return M.k.has(i) && !cas.has(i); })) pon(cercaDe(e, ...en(P.ax, centroCas(u), (centroCas(P.w0) + centroCas(P.w1)) / 2)).s, 2.5);
  }
  const plaza = (t.calles || []).filter(esPlaza).map(eje); for (const s of [0, g.L]) { const q = s ? e[e.length - 1] : e[0]; if (plaza.some((c) => aContorno(c, q[0], q[1]) < 1)) pon(s, 1); }
  S.sort((a, b) => a[0] - b[0]); const R = []; for (const [a, b] of S) { const u = R[R.length - 1]; if (u && a < u.s1 + 3) u.s1 = Math.max(u.s1, b); else R.push({ s0: a, s1: b, cruce: true }); }
  if (!R.length || R[0].s0 > 5) R.unshift({ s0: 0, s1: 0.4, cruce: false }); if (R[R.length - 1].s1 < g.L - 5) R.push({ s0: g.L - 0.4, s1: g.L, cruce: false });
  R.forEach((r, i) => { r.brazos = []; if ((i ? r.s0 - R[i - 1].s1 : r.s0) > 6) r.brazos.push({ s: r.s0, d: -1 }); if ((i < R.length - 1 ? R[i + 1].s0 : g.L) - r.s1 > 6) r.brazos.push({ s: r.s1, d: 1 }); }); return R.filter((r) => r.brazos.length);
}
