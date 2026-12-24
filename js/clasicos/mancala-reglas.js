// El mancala, en su versión kalah, sin pantalla: seis hoyos por lado y un granero para cada uno. La pantalla está en mancala.js y la
// búsqueda, en busca.js. b: los 14 huecos en el orden en que se siembra: del 0 al 5, los hoyos del sitio 0; el 6, su granero; del 7 al 12,
// los del sitio 1; y el 13, el suyo.
//   · Se cogen todas las semillas de un hoyo propio y se van dejando de una en una, a la derecha y dando la vuelta, sin contar el granero ajeno.
//   · Si la última cae en el granero propio, se repite turno. Si cae en un hoyo propio vacío y enfrente hay semillas, se llevan todas al granero.
//   · Se acaba cuando un lado se queda sin semillas: el otro se queda con las suyas. Gana quien tenga más.
import { busca, GANA } from './busca.js';

const casa = (i) => (i ? 13 : 6), mio = (p, i) => p >= i * 7 && p < i * 7 + 6;
export const enfrente = (p) => 12 - p;
// Devuelve { b, s: quién sigue, via: por dónde se siembra, come: hoyo donde se come o -1, fin }
function siembra({ b: b0, s }, p) {
  const b = b0.slice(), via = [], g = casa(s), no = casa(1 - s); let n = b[p], q = p, come = -1, otra = 1 - s;
  b[p] = 0;
  while (n) { q = (q + 1) % 14; if (q === no) continue; b[q]++; via.push(q); n--; }
  if (q === g) otra = s;
  else if (mio(q, s) && b[q] === 1 && b[enfrente(q)]) { come = q; b[g] += 1 + b[enfrente(q)]; b[q] = 0; b[enfrente(q)] = 0; }
  const suma = (i) => { let k = 0; for (let z = i * 7; z < i * 7 + 6; z++) k += b[z]; return k; };
  const fin = !suma(0) || !suma(1);
  if (fin) for (const i of [0, 1]) for (let z = i * 7; z < i * 7 + 6; z++) { b[casa(i)] += b[z]; b[z] = 0; }
  return { b, s: otra, via, come, fin };
}
const hoyos = ({ b, s }) => { const l = []; for (let p = s * 7 + 5; p >= s * 7; p--) if (b[p]) l.push(p); return l; };
const J = {
  mueve: hoyos, haz: siembra, mismo: (a, c) => a.s === c.s,
  fin(x) { if (!x.fin) return null; const d = x.b[casa(x.s)] - x.b[casa(1 - x.s)]; return d > 0 ? GANA + d : d < 0 ? d - GANA : 0; },
  nota(x) { const { b, s } = x; let n = 100 * (b[casa(s)] - b[casa(1 - s)]); for (let i = 0; i < 6; i++) n += 14 * (b[s * 7 + i] - b[(1 - s) * 7 + i]); for (const p of hoyos(x)) if ((p + b[p]) % 13 === casa(s) % 13 && b[p] === casa(s) - p) n += 40; return n; },
};
const NIVEL = [null, { prof: 1, ruido: 330 }, { prof: 1, ruido: 120 }, { prof: 3, ruido: 90 }, { prof: 6, ruido: 40 }, { prof: 12, ruido: 3, tope: 60000 }];

export const reglas = {
  id: 'mancala', sv: 1,
  crea: ({ opts }) => ({ b: Array.from({ length: 14 }, (_, p) => (p % 7 === 6 ? 0 : opts.sem || 4)), va: opts.primero || 0, gana: null, pasos: [] }),
  turno: (e) => (e.gana === null ? e.va : -1),
  jugadas: (e) => (e.gana === null ? hoyos({ b: e.b, s: e.va }).map((p) => ({ t: 'siembra', p })) : []),
  aplica(e0, j) {
    if (e0.gana !== null || !j || j.t !== 'siembra' || !mio(j.p, e0.va) || !e0.b[j.p]) return null;
    const y = siembra({ b: e0.b, s: e0.va }, j.p), e = { b: y.b, va: y.s, gana: null, pasos: [['siembra', j.p, y.via]] };
    if (y.come >= 0) e.pasos.push(['caza', y.come, enfrente(y.come), casa(e0.va)]);
    if (y.fin) { e.pasos.push(['barre']); const d = y.b[6] - y.b[13]; e.gana = d > 0 ? 0 : d < 0 ? 1 : -1; } else if (y.s === e0.va) e.pasos.push(['repite', y.s]);
    return e;
  },
  tiene: (e, i) => e.b[casa(i)],
  fin(e) {
    if (e.gana === null) return null;
    const v = [e.b[6], e.b[13]], t = v[0] + v[1], pt = (i) => (e.gana === i ? 1 : Math.min(.9, 2 * v[i] / t * .9));
    return { orden: e.gana < 0 ? [[0, 1]] : [[e.gana], [1 - e.gana]], puntos: { 0: pt(0), 1: pt(1) }, detalle: { 0: `${v[0]} semillas`, 1: `${v[1]} semillas` } };
  },
  piensa: (e, lv) => ({ t: 'siembra', p: busca(J, { b: e.b, s: e.va }, NIVEL[lv]) }),
};
