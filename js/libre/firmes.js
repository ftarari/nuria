// De qué es el suelo de cada calle: empedrado, adoquines, alquitrán… Solo los datos; lo dibujan suelos.js y, en las de casillas, pueblo-paisaje.js.
// Cada tipo de calle tiene el suyo de siempre y no se guarda nada mientras no se cambie. Si se cambia:
//   en las trazadas a mano, va en la propia calle, por trozos, como el nombre: k y kr (trazado.js)
//   en las de casillas, en el pueblo: t.suelos = { suelo: [casillas] }. La casilla de un cruce lleva el último que se le puso
import { suelosDe, conSuelos, porSuelos, cercaDe, esPlaza } from './trazado.js';

// n: cómo se llama · en: para decirlo de una calle · plano: su color en el plano sin 3D · raya: se le pinta la raya del centro si es ancha
export const FIRMES = { __proto__: null,
  empedrado: { n: 'Empedrado', en: 'de empedrado', plano: '#C1B191' },
  adoquin: { n: 'Adoquín gris', en: 'de adoquín gris', plano: '#A5A39D' },
  tostado: { n: 'Adoquín tostado', en: 'de adoquín tostado', plano: '#BC9F7E' },
  espiga: { n: 'Adoquín en espiga', en: 'de adoquín en espiga', plano: '#B07C66' },
  alquitran: { n: 'Alquitrán', en: 'de alquitrán', plano: '#6B6C70', raya: 1 },
  gastado: { n: 'Alquitrán viejo', en: 'de alquitrán viejo', plano: '#96948E', raya: 1 },
  losas: { n: 'Losas', en: 'de losas', plano: '#E3D8C2' },
  tierra: { n: 'Tierra', en: 'de tierra', plano: '#D9C79F' },
};
export const SUYO = { camino: 'tierra', callejon: 'empedrado', calle: 'empedrado', ancha: 'empedrado', avenida: 'empedrado', paseo: 'losas', carretera: 'alquitran' };
const vale = (t, k) => (FIRMES[k] && k !== SUYO[t] ? k : ''); // lo que se guarda: vacío si es el de siempre

// Repasa los suelos al leer el pueblo: fuera los que no existen y los de casillas que ya no son calle
export function repasaFirmes(t) {
  for (const c of t.calles || []) { if (esPlaza(c) || (c.k === undefined && c.kr === undefined)) continue; const kr = (Array.isArray(c.kr) ? c.kr : []).filter((q) => Array.isArray(q) && Number.isInteger(q[0]) && q[0] > 0 && q[0] < c.p.length - 1).sort((a, b) => a[0] - b[0]), r = conSuelos(c, suelosDe({ p: c.p, k: c.k, kr }).map((k) => vale(c.t, k))); delete c.k; delete c.kr; Object.assign(c, r); }
  if (t.suelos === undefined) return; const tipo = tipos(t), ya = new Set(), R = {};
  for (const k of Object.keys(FIRMES)) { const L = (t.suelos && Array.isArray(t.suelos[k]) ? t.suelos[k] : []).filter((i) => tipo.has(i) && vale(tipo.get(i), k) && !ya.has(i) && ya.add(i)); if (L.length) R[k] = L; }
  if (Object.keys(R).length) t.suelos = R; else delete t.suelos;
}
const tipos = (t) => { const M = new Map(); for (const k in t.st) for (const i of t.st[k]) M.set(i, k); return M; };
// Al cambiar las casillas: las que ya no son calle, o son de otro tipo, pierden su suelo, y las nuevas llevan k. antes: las que había, con su tipo
export function sigueFirmes(t, antes, k = '') {
  const ahora = tipos(t), nuevas = [...ahora].filter(([i, q]) => antes.get(i) !== q), fuera = new Set([...antes].filter(([i, q]) => ahora.get(i) !== q).map((q) => q[0])); if (!t.suelos && !k) return;
  const R = Object.fromEntries(Object.entries(t.suelos || {}).map(([s, L]) => [s, L.filter((i) => !fuera.has(i))])); for (const [i, q] of nuevas) if (vale(q, k)) (R[k] = R[k] || []).push(i); t.suelos = R; repasaFirmes(t);
}
export const tiposDe = tipos;
// El de una casilla y todos los que hay puestos, por casillas
export const firmesDe = (t) => { const M = new Map(); for (const k in t.suelos || {}) for (const i of t.suelos[k]) M.set(i, k); return M; };

// El suelo que tiene una calle donde se toca. P: la pieza (js/pueblo-calles.js) · q: { p: dónde, en metros } o { i: casilla }
export function firmeEn(t, P, q = {}) {
  if (P.ax) { const i = q.i != null ? q.i : P.c[P.c.length >> 1]; return Object.keys(t.suelos || {}).find((k) => t.suelos[k].includes(i)) || SUYO[P.t]; }
  const c = t.calles.find((o) => o.id === P.id), L = porSuelos(c), w = q.p || P.e[P.e.length >> 1]; let m = null; for (const o of L) { const d = cercaDe(o.e, w[0], w[1]).d; if (!m || d < m.d - 1e-6) m = { d, k: o.k }; } return (m && m.k) || SUYO[c.t];
}
// Pone un suelo a unas piezas. No guarda
export function enfirma(t, L, k) {
  const id = new Map(), cas = new Map(); for (const P of L) { if (P.ax) for (const i of P.c) cas.set(i, 1); else { if (!id.has(P.id)) id.set(P.id, []); id.get(P.id).push(P); } }
  if (id.size) t.calles = t.calles.map((c) => { if (!id.has(c.id)) return c; const S = suelosDe(c); for (const P of id.get(c.id)) S.fill(vale(c.t, k), P.a, P.b); return conSuelos(c, S); });
  if (cas.size) { const R = Object.fromEntries(Object.entries(t.suelos || {}).map(([s, C]) => [s, C.filter((i) => !cas.has(i))])); R[k] = [...(R[k] || []), ...cas.keys()]; t.suelos = R; repasaFirmes(t); }
}
