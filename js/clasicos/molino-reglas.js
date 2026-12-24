// El molino, sin pantalla: nueve fichas cada uno en un tablero de 24 puntos. La pantalla está en molino.js y la búsqueda, en busca.js.
//   · Primero se ponen las dieciocho, por turno; después se mueven a un punto libre de al lado, siguiendo las líneas.
//   · Quien pone tres suyas en línea hace un molino y quita una del otro: de las que no están en un molino, si hay.
//   · Con tres fichas se puede volar: ir a cualquier punto libre (opts.vuela).
//   · Pierde quien se queda con dos o no puede mover. Son tablas si la posición sale tres veces o tras 50 jugadas de cada uno sin quitar.
import { busca, GANA } from './busca.js';

// Tres cuadrados, uno dentro de otro; en cada uno, ocho puntos desde la esquina de arriba a la izquierda, en el sentido del reloj
export const PUNTO = [0, 1, 2].flatMap((a) => { const r = 3 - a; return [[-r, -r], [0, -r], [r, -r], [r, 0], [r, r], [0, r], [-r, r], [-r, 0]]; });
export const LINEAS = [0, 1, 2].flatMap((a) => [0, 2, 4, 6].map((i) => [a * 8 + i, a * 8 + i + 1, a * 8 + (i + 2) % 8])).concat([1, 3, 5, 7].map((i) => [i, 8 + i, 16 + i]));
const VECINOS = PUNTO.map((_, p) => { const s = new Set(); for (const [a, b, c] of LINEAS) { if (p === a || p === c) s.add(b); if (p === b) { s.add(a); s.add(c); } } return [...s]; });
const DE = PUNTO.map((_, p) => LINEAS.filter((l) => l.includes(p)));
const molino = (b, p, v) => DE[p].some((l) => l.every((q) => b[q] === v));
const cuantas = (b, v) => { let n = 0; for (const x of b) if (x === v) n++; return n; };
export const molinos = (b, v) => LINEAS.filter((l) => l.every((q) => b[q] === v));

// x = { b, s, m: [por poner del sitio 0, del 1], q: hay que quitar una, vuela }
const iS = (s) => (s > 0 ? 0 : 1);
function mueve(x) {
  const { b, s } = x, l = [];
  if (x.q) { const t = [], u = []; for (let p = 0; p < 24; p++) if (b[p] === -s) (molino(b, p, -s) ? u : t).push([-2, p]); return t.length ? t : u; }
  if (x.m[iS(s)]) { for (let p = 0; p < 24; p++) if (!b[p]) l.push([-1, p]); return l; }
  const vuela = x.vuela && cuantas(b, s) === 3;
  for (let p = 0; p < 24; p++) if (b[p] === s) { if (vuela) { for (let q = 0; q < 24; q++) if (!b[q]) l.push([p, q]); } else for (const q of VECINOS[p]) if (!b[q]) l.push([p, q]); }
  return l;
}
function haz(x, [p, q]) {
  const b = x.b.slice(), m = x.m.slice(); let s = x.s, k = false;
  if (p === -2) { b[q] = 0; s = -s; } else { if (p === -1) m[iS(s)]--; else b[p] = 0; b[q] = s; k = molino(b, q, s); if (!k) s = -s; }
  return { b, s, m, q: k, vuela: x.vuela };
}
// Ha perdido quien tiene el turno si le quedan menos de tres o no puede mover
const perdido = (x) => !x.q && ((!x.m[iS(x.s)] && cuantas(x.b, x.s) < 3) || !mueve(x).length);
const J = {
  mueve: (x) => { const l = mueve(x); return x.q || l.length < 5 ? l : l.map((j) => [j, j[0] !== -2 && DE[j[1]].some((r) => r.every((z) => z === j[1] || (x.b[z] === x.s && z !== j[0]))) ? 0 : 1]).sort((a, c) => a[1] - c[1]).map((y) => y[0]); },
  haz, mismo: (a, c) => a.s === c.s,
  fin: (x) => (perdido(x) ? -GANA : null),
  viva: (x) => x.q,
  nota(x) {
    const { b, s } = x, yo = cuantas(b, s) + x.m[iS(s)], tu = cuantas(b, -s) + x.m[iS(-s)]; let n = (yo - tu) * 100;
    for (const l of LINEAS) { let m = 0, o = 0; for (const p of l) if (b[p] === s) m++; else if (b[p] === -s) o++; if (!o) n += m === 3 ? 26 : m === 2 ? 12 : 0; if (!m) n -= o === 3 ? 26 : o === 2 ? 12 : 0; }
    for (let p = 0; p < 24; p++) if (b[p]) { let c = 0; for (const q of VECINOS[p]) if (!b[q]) c++; n += (b[p] === s ? 1 : -1) * (c * 4 + VECINOS[p].length); }
    return n + (x.q ? 60 : 0);
  },
};
const NIVEL = [null, { prof: 1, ruido: 75 }, { prof: 2, ruido: 34 }, { prof: 3, ruido: 14 }, { prof: 4, ruido: 5 }, { prof: 9, ruido: 1, tope: 26000 }];
const signo = (va) => (va ? -1 : 1), de = (e) => ({ b: e.b, s: signo(e.va), m: e.m, q: e.quita, vuela: e.vuela }), clave = (e) => e.b.map((v) => 'n.b'[v + 1]).join('') + e.va;
const sale = ([p, q]) => (p === -2 ? { t: 'quita', p: q } : p === -1 ? { t: 'pon', p: q } : { t: 'mueve', p, q });

export const reglas = {
  id: 'molino', sv: 1,
  // m: fichas por poner · quita: quien tiene el turno acaba de hacer un molino · quietas: jugadas sin quitar ni poner
  crea: ({ opts }) => ({ b: Array(24).fill(0), m: [9, 9], va: 0, quita: false, vuela: opts.vuela !== 0, quietas: 0, vistas: [], gana: null, por: '', pasos: [] }),
  turno: (e) => (e.gana === null ? e.va : -1),
  jugadas: (e) => (e.gana === null ? mueve(de(e)).map(sale) : []),
  aplica(e0, j) {
    if (e0.gana !== null || !j) return null;
    const x = de(e0), k = JSON.stringify(j), m = mueve(x).find((y) => JSON.stringify(sale(y)) === k); if (!m) return null;
    const y = haz(x, m), e = { ...e0, b: y.b, m: y.m, quita: y.q, va: y.s > 0 ? 0 : 1, vistas: e0.vistas.slice(), pasos: [m[0] === -2 ? ['come', m[1]] : m[0] === -1 ? ['pon', m[1], e0.va, 1] : ['va', m[0], [m[1]]]] };
    if (y.q) { e.pasos.push(['raya', DE[m[1]].filter((l) => l.every((p) => e.b[p] === x.s)).flat(), e0.va]); return e; }
    if (m[0] < 0) { e.quietas = 0; e.vistas = []; } else e.quietas++;
    const c = clave(e); e.vistas.push(c);
    if (perdido(de(e))) { e.gana = 1 - e.va; e.por = cuantas(e.b, signo(e.va)) < 3 && !e.m[e.va] ? 'dos' : 'bloqueo'; }
    else if (e.vistas.filter((v) => v === c).length >= 3) { e.gana = -1; e.por = 'repite'; }
    else if (e.quietas >= 100) { e.gana = -1; e.por = 'quietas'; }
    return e;
  },
  quedan: (e, i) => cuantas(e.b, signo(i)) + e.m[i],
  fin(e) {
    if (e.gana === null) return null;
    const v = [reglas.quedan(e, 0), reglas.quedan(e, 1)], det = (i) => `${v[i]} fichas`, pt = (i) => (e.gana === i ? 1 : .5 * Math.max(0, v[i] - 2) / 7);
    const texto = { dos: '', bloqueo: 'No quedaba ningún sitio al que mover.', repite: 'La misma posición ha salido tres veces.', quietas: 'Cincuenta jugadas de cada uno sin quitar ninguna.' }[e.por];
    return { orden: e.gana < 0 ? [[0, 1]] : [[e.gana], [1 - e.gana]], puntos: { 0: pt(0), 1: pt(1) }, detalle: { 0: det(0), 1: det(1) }, texto };
  },
  piensa(e, lv) {
    const n = NIVEL[lv];
    // Con el tablero casi vacío da igual casi todo: basta con mirar cerca
    return sale(busca(J, de(e), e.m[0] + e.m[1] > 13 && n.prof > 3 ? { ...n, prof: 3, ruido: Math.max(4, n.ruido) } : n));
  },
};
