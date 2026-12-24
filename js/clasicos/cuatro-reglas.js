// El cuatro en raya, sin pantalla. La pantalla está en cuatro.js.
//   · Siete columnas de seis huecos. Por turnos se deja caer una ficha en una columna, hasta el primer hueco libre.
//   · Gana la ronda quien pone cuatro seguidas en horizontal, en vertical o en diagonal; la partida, quien gana antes las rondas acordadas.
import { busca, GANA } from './busca.js';
const A = 7, F = 6, N = A * F, LINEAS = []; // el hueco p: columna p % 7 y fila (p / 7), con la 0 arriba
for (let y = 0; y < F; y++) for (let x = 0; x < A; x++) for (const [a, b] of [[1, 0], [0, 1], [1, 1], [1, -1]]) if (x + 3 * a < A && y + 3 * b < F && y + 3 * b >= 0) LINEAS.push([0, 1, 2, 3].map((k) => (y + k * b) * A + x + k * a));
const DE = Array.from({ length: N }, (_, p) => LINEAS.filter((l) => l.includes(p))), ORDEN = [3, 2, 4, 1, 5, 0, 6];
const cae = (b, x) => { for (let y = F - 1; y >= 0; y--) if (!b[y * A + x]) return y * A + x; return -1; };
const raya = (b, p) => { const s = b[p], r = DE[p].filter((l) => l.every((q) => b[q] === s)); return r.length ? [...new Set(r.flat())] : null; };
const J = {
  mueve: ({ b }) => { const r = []; for (const x of ORDEN) { const p = cae(b, x); if (p >= 0) r.push(p); } return r; },
  haz(x, p) { const b = x.b.slice(); b[p] = x.s; return { b, s: -x.s, u: p, n: x.n + 1 }; },
  fin: ({ b, u, n }) => { if (u != null) for (const l of DE[u]) if (b[l[0]] === b[u] && b[l[1]] === b[u] && b[l[2]] === b[u] && b[l[3]] === b[u]) return -GANA; return n >= N ? 0 : null; },
  nota({ b, s }) { let n = 0; for (const l of LINEAS) { let m = 0, o = 0; for (let k = 0; k < 4; k++) { const v = b[l[k]]; if (v === s) m++; else if (v) o++; } if (!o) n += m === 3 ? 40 : m === 2 ? 10 : m; else if (!m) n -= o === 3 ? 40 : o === 2 ? 10 : o; } return n; },
};
const NIVEL = [null, { prof: 1, ruido: 45 }, { prof: 2, ruido: 30 }, { prof: 4, ruido: 16 }, { prof: 6, ruido: 6 }, { prof: 14, ruido: 0, tope: 160000 }];
const signo = (va) => (va ? -1 : 1);

export const reglas = {
  id: 'cuatro', sv: 1,
  // tantos: rondas ganadas · abre: quien empezó esta ronda
  crea: ({ opts }) => ({ b: Array(N).fill(0), n: 0, va: opts.primero || 0, abre: opts.primero || 0, tantos: [0, 0], rondas: 1, meta: opts.meta || 2, gana: null, pasos: [] }),
  turno: (e) => (e.gana === null ? e.va : -1),
  jugadas: (e) => (e.gana === null ? J.mueve(e).map((p) => ({ t: 'pon', p })) : []),
  aplica(e0, j) {
    if (e0.gana !== null || !j || j.t !== 'pon' || !(j.p >= 0 && j.p < N) || cae(e0.b, j.p % A) !== j.p) return null;
    const e = { ...e0, b: e0.b.slice(), n: e0.n + 1, va: 1 - e0.va, tantos: e0.tantos.slice(), pasos: [['pon', j.p, e0.va, 1]] }; e.b[j.p] = signo(e0.va);
    const l = raya(e.b, j.p); if (!l && e.n < N) return e;
    if (l) { e.pasos.push(['raya', l]); e.tantos[e0.va]++; } else e.pasos.push(['tablas']);
    if (l && e.tantos[e0.va] >= e.meta) e.gana = e0.va;
    else if (++e.rondas > 3 * e.meta) e.gana = e.tantos[0] === e.tantos[1] ? -1 : e.tantos[0] > e.tantos[1] ? 0 : 1;
    else { e.b = Array(N).fill(0); e.n = 0; e.abre = 1 - e.abre; e.va = e.abre; e.pasos.push(['espera', 900], ['vacia'], ['otra', e.abre]); }
    return e;
  },
  fin(e) {
    if (e.gana === null) return null; const d = (i) => `${e.tantos[i]} ${e.tantos[i] === 1 ? 'ronda' : 'rondas'}`, pt = (i) => (e.gana === i ? 1 : .8 * e.tantos[i] / e.meta);
    return { orden: e.gana < 0 ? [[0, 1]] : [[e.gana], [1 - e.gana]], puntos: { 0: pt(0), 1: pt(1) }, detalle: { 0: d(0), 1: d(1) } };
  },
  piensa: (e, lv) => ({ t: 'pon', p: busca(J, { b: e.b, s: signo(e.va), n: e.n }, NIVEL[lv]) }),
};
