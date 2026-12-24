// El zorro y las gallinas (de la familia del asalto), sin pantalla: uno lleva el zorro y otro, trece gallinas, en un tablero en cruz de 33
// puntos. La pantalla está en zorro.js y la búsqueda, en busca.js.
//   · No hay diagonales: con ellas las gallinas pierden casi siempre, y sin ellas depende de quién juegue mejor.
//   · Las gallinas empiezan arriba y van de punto en punto, siguiendo las líneas, hacia delante o de lado, nunca hacia atrás.
//   · El zorro va en cualquier dirección y come saltando por encima de una gallina si detrás hay sitio; puede encadenar saltos.
//   · Ganan las gallinas si lo dejan sin poder moverse. Gana el zorro si quedan menos de MINIMO o si ellas ya no pueden mover o avanzar.
import { busca, GANA } from './busca.js';

export const MINIMO = 7, GALLINAS = 13, RODEOS = 10;
const N = []; // punto → [x, y]; se numeran de arriba abajo y de izquierda a derecha
for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) if ((x > 1 && x < 5) || (y > 1 && y < 5)) N.push([x, y]);
export const PUNTO = N;
const EN = (x, y) => N.findIndex(([a, b]) => a === x && b === y);
// De cada punto: hacia dónde se puede ir, y a qué punto se llega saltando el de al lado
export const LINEAS = [];
const VEC = N.map(([x, y], p) => [[0, -1], [-1, 0], [1, 0], [0, 1]].flatMap(([dx, dy]) => {
  const q = EN(x + dx, y + dy); if (q < 0) return []; if (q > p) LINEAS.push([p, q]);
  return [{ q, r: EN(x + 2 * dx, y + 2 * dy), dy }];
}));

// x = { b: 0 vacío, 1 gallina, z: dónde está el zorro, s: 1 si les toca a las gallinas, -1 al zorro }
function saltos(b, z) {
  const l = [], via = [z], com = [];
  const sigue = (p) => { for (const { q, r } of VEC[p]) if (r >= 0 && b[q] && !com.includes(q) && (!b[r] || com.includes(r)) && !via.includes(r)) { com.push(q); via.push(r); l.push({ p: via.slice(), c: com.slice() }); sigue(r); com.pop(); via.pop(); } };
  sigue(z);
  // Si se llega al mismo sitio por varios caminos, vale el que más come
  const m = new Map(); for (const j of l) { const f = j.p[j.p.length - 1]; if (!m.has(f) || m.get(f).c.length < j.c.length) m.set(f, j); }
  return [...m.values()].sort((a, c) => c.c.length - a.c.length);
}
const andar = (b, z) => VEC[z].filter(({ q }) => !b[q]).map(({ q }) => ({ p: [z, q], c: [] }));
function mueve({ b, z, s }) {
  if (s < 0) return [...saltos(b, z), ...andar(b, z)];
  const l = []; for (let p = 0; p < 33; p++) if (b[p]) for (const { q, dy } of VEC[p]) if (dy >= 0 && !b[q] && q !== z) l.push({ p: [p, q], c: [] });
  return l;
}
function haz(x, j) { const b = x.b.slice(), f = j.p[j.p.length - 1]; let z = x.z; if (x.s < 0) { for (const c of j.c) b[c] = 0; z = f; } else { b[j.p[0]] = 0; b[f] = 1; } return { b, z, s: -x.s, l: x.s < 0 ? (j.c.length ? 0 : x.l) : N[f][1] > N[j.p[0]][1] ? 0 : x.l + 1 }; }
const cuantas = (b) => b.reduce((n, v) => n + v, 0);
const J = {
  mueve, haz,
  fin: (x) => (cuantas(x.b) < MINIMO || x.l >= RODEOS ? (x.s < 0 ? GANA : -GANA) : mueve(x).length ? null : -GANA),
  viva: (x) => x.s < 0 && saltos(x.b, x.z).length > 0,
  nota(x) { // desde las gallinas, y al final se le da la vuelta si toca al zorro
    const { b, z } = x; let n = 100 * (cuantas(b) - 10);
    // Sitios a los que el zorro puede llegar andando: cuantos menos, más encerrado
    const visto = new Set([z]), cola = [z]; for (const p of cola) for (const { q } of VEC[p]) if (!b[q] && !visto.has(q)) { visto.add(q); cola.push(q); }
    n -= 9 * visto.size + 4 * andar(b, z).length; if (z < 13) n -= 60 - 4 * N[z][1]; // si se cuela detrás, no hay quien lo pille
    for (let p = 0; p < 33; p++) if (b[p]) { const [px, y] = N[p]; n += 3 * y - (y > 4 && px === 3 ? 0 : 1); let solo = 1; for (const { q, r } of VEC[p]) { if (b[q]) solo = 0; if (r >= 0 && !b[q] && !b[r]) n -= 1; } n -= 9 * solo; }
    return x.s * (n - x.l * x.l);
  },
};
const NIVEL = [null, { prof: 1, ruido: 90 }, { prof: 2, ruido: 40 }, { prof: 3, ruido: 16 }, { prof: 5, ruido: 6, tope: 14000 }, { prof: 10, ruido: 1, tope: 26000 }];
const de = (e) => ({ b: e.b, z: e.z, s: e.va ? -1 : 1, l: e.lado });
const igual = (a, b) => a[0] === b[0] && a[a.length - 1] === b[b.length - 1];

export const reglas = {
  id: 'zorro', sv: 1,
  // El sitio 0 lleva las gallinas y empieza; el 1, el zorro · lado: jugadas de las gallinas sin avanzar
  crea: () => ({ b: N.map((_, p) => (p < GALLINAS ? 1 : 0)), z: EN(3, 4), va: 0, lado: 0, gana: null, por: '', pasos: [] }),
  turno: (e) => (e.gana === null ? e.va : -1),
  jugadas: (e) => (e.gana === null ? mueve(de(e)).map((j) => ({ t: 'mueve', p: j.p })) : []),
  aplica(e0, j) {
    if (e0.gana !== null || !j || j.t !== 'mueve') return null;
    const x = de(e0), m = mueve(x).find((k) => igual(k.p, j.p)); if (!m) return null;
    const y = haz(x, m), e = { ...e0, b: y.b, z: y.z, lado: y.l, va: 1 - e0.va, pasos: [['va', m.p[0], m.p.slice(1)], ...m.c.map((q) => ['come', q])] };
    const n = cuantas(e.b);
    if (n < MINIMO) { e.gana = 1; e.por = 'pocas'; }
    else if (!mueve(de(e)).length) { e.gana = 1 - e.va; e.por = e.va ? 'encerrado' : 'quietas'; }
    else if (e.lado >= RODEOS) { e.gana = 1; e.por = 'rodeos'; }
    return e;
  },
  quedan: (e) => cuantas(e.b),
  fin(e) {
    if (e.gana === null) return null;
    const n = cuantas(e.b), texto = { pocas: 'Ya no quedan gallinas bastantes para encerrarlo.', encerrado: 'El zorro no puede moverse.', quietas: 'Las gallinas ya no pueden avanzar.', rodeos: 'Diez jugadas de las gallinas sin avanzar.' }[e.por];
    return { orden: [[e.gana], [1 - e.gana]], puntos: { 0: e.gana === 0 ? 1 : .5 * (n - 5) / 8, 1: e.gana ? 1 : .5 * (GALLINAS - n) / 6 }, detalle: { 0: `${n} gallinas`, 1: `${GALLINAS - n} comidas` }, texto };
  },
  piensa(e, lv) { return { t: 'mueve', p: busca(J, de(e), NIVEL[lv]).p }; },
};
