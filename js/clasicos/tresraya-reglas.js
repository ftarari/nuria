// El tres en raya de siempre, sin pantalla: tres fichas cada uno que, una vez puestas, se mueven por las líneas. La pantalla está en
// tresraya.js y la búsqueda, en busca.js. Los puntos van de 0 a 8, de izquierda a derecha y de arriba abajo.
//   · Se ponen por turno las seis fichas y después se mueve una a un punto libre de al lado, siguiendo una línea.
//   · La primera ficha de cada mano no puede ir al centro: si va, quien empieza gana siempre.
//   · Si no se puede mover ninguna, se pasa. Si la misma posición sale tres veces, la mano queda en tablas.
//   · Gana la partida quien hace antes las rayas acordadas (opts.meta). Cada mano la empieza uno.
import { busca, GANA } from './busca.js';

export const RAYAS = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const VECINOS = Array.from({ length: 9 }, (_, p) => { const x = p % 3, y = (p / 3) | 0, s = new Set(); for (const l of RAYAS) { const i = l.indexOf(p); if (i > 0) s.add(l[i - 1]); if (i >= 0 && i < 2) s.add(l[i + 1]); } return [...s]; });
const raya = (b, v) => RAYAS.find((l) => l.every((p) => b[p] === v));
// b: 0 vacío, 1 el sitio 0 y -1 el sitio 1 · n: fichas puestas en total
function mueve({ b, s, n }) {
  const l = [];
  if (n < 6) { for (let p = 0; p < 9; p++) if (!b[p] && !(n === 0 && p === 4)) l.push([-1, p]); return l; }
  for (let p = 0; p < 9; p++) if (b[p] === s) for (const q of VECINOS[p]) if (!b[q]) l.push([p, q]);
  return l;
}
const haz = (x, [p, q]) => { const b = x.b.slice(); if (p >= 0) b[p] = 0; b[q] = x.s; return { b, s: -x.s, n: Math.min(6, x.n + 1) }; };
const J = {
  mueve: (x) => { const l = mueve(x); return l.length ? l : [[-1, -1]]; },
  haz: (x, j) => (j[1] < 0 ? { ...x, s: -x.s } : haz(x, j)),
  fin: (x) => (raya(x.b, -x.s) ? -GANA : null),
  nota: (x) => { let n = 0; for (const l of RAYAS) { const m = l.filter((p) => x.b[p] === x.s).length, o = l.filter((p) => x.b[p] === -x.s).length; if (!o) n += m * m * 4; if (!m) n -= o * o * 4; } return n + (x.b[4] === x.s ? 10 : x.b[4] ? -10 : 0); },
};
const NIVEL = [null, { prof: 1, ruido: 60 }, { prof: 1, ruido: 26 }, { prof: 2, ruido: 32 }, { prof: 4, ruido: 10 }, { prof: 9, ruido: 1, tope: 9000 }];
const signo = (va) => (va ? -1 : 1), clave = (e) => e.b.join('') + e.va;
const limpia = (e) => { e.b = Array(9).fill(0); e.n = 0; e.vistas = []; };

export const reglas = {
  id: 'tresraya', sv: 1,
  // tantos: rayas hechas · abre: quien empezó esta mano · quien: el ganador, o null
  crea: ({ opts }) => ({ b: Array(9).fill(0), n: 0, va: opts.primero || 0, abre: opts.primero || 0, tantos: [0, 0], manos: 1, meta: opts.meta || 3, vistas: [], gana: null, pasos: [] }),
  turno: (e) => (e.gana === null ? e.va : -1),
  jugadas: (e) => (e.gana === null ? mueve({ b: e.b, s: signo(e.va), n: e.n }).map(([p, q]) => (p < 0 ? { t: 'pon', p: q } : { t: 'mueve', p, q })) : []),
  aplica(e0, j) {
    if (e0.gana !== null || !j) return null;
    const x = { b: e0.b, s: signo(e0.va), n: e0.n }, m = mueve(x).find(([p, q]) => (j.t === 'pon' ? p < 0 && q === j.p : j.t === 'mueve' && p === j.p && q === j.q)); if (!m) return null;
    const y = haz(x, m), e = { ...e0, b: y.b, n: y.n, va: 1 - e0.va, tantos: e0.tantos.slice(), vistas: e0.vistas.slice(), pasos: [m[0] < 0 ? ['pon', m[1], e0.va, 1] : ['va', m[0], [m[1]]]] };
    const l = raya(e.b, x.s); let otra = false;
    if (l) { e.tantos[e0.va]++; e.pasos.push(['raya', l, e0.va]); if (e.tantos[e0.va] >= e.meta) e.gana = e0.va; else otra = true; }
    else if (e.n >= 6) {
      const k = clave(e); e.vistas.push(k);
      if (e.vistas.filter((v) => v === k).length >= 3) { e.pasos.push(['tablas']); otra = true; }
      else if (!mueve({ b: e.b, s: signo(e.va), n: e.n }).length) { e.pasos.push(['pasa', e.va]); e.va = e0.va; }
    }
    // Una mano que no acaba nunca tampoco divierte: a la undécima sin que nadie llegue, gana quien vaya por delante
    if (otra) { e.manos++; if (e.manos > 4 * e.meta) { e.gana = e.tantos[0] === e.tantos[1] ? -1 : e.tantos[0] > e.tantos[1] ? 0 : 1; } else { limpia(e); e.abre = 1 - e.abre; e.va = e.abre; e.pasos.push(['espera', 700], ['vacia'], ['otra', e.abre]); } }
    return e;
  },
  fin(e) {
    if (e.gana === null) return null;
    const det = (i) => `${e.tantos[i]} ${e.tantos[i] === 1 ? 'raya' : 'rayas'}`, pt = (i) => (e.gana === i ? 1 : .8 * e.tantos[i] / e.meta);
    return { orden: e.gana < 0 ? [[0, 1]] : [[e.gana], [1 - e.gana]], puntos: { 0: pt(0), 1: pt(1) }, detalle: { 0: det(0), 1: det(1) } };
  },
  piensa(e, lv) { const [p, q] = busca(J, { b: e.b, s: signo(e.va), n: e.n }, NIVEL[lv]); return p < 0 ? { t: 'pon', p: q } : { t: 'mueve', p, q }; },
};
