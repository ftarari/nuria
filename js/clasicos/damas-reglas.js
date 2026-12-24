// Las damas españolas, sin pantalla: reglas y cómo juega el móvil. La pantalla está en damas.js y la búsqueda, en busca.js.
//
// Se juega en las 32 casillas claras de un tablero de 8 × 8, con la diagonal larga a la derecha. b: las 64 casillas, de izquierda a
// derecha y de arriba abajo: 0 vacía, 1 peón y 2 dama de las blancas (sitio 0, abajo), -1 y -2 los de las negras.
//   · El peón anda y come solo hacia delante; la dama, las casillas que quiera en las cuatro diagonales.
//   · Comer es obligatorio, y hay que comer lo más posible; a igual número, lo que más valga (ley de cantidad y ley de calidad).
//   · Lo comido se retira al acabar la jugada, y no se puede saltar dos veces por encima de la misma pieza.
//   · Pierde quien se queda sin piezas o sin poder mover. Son tablas si se repite tres veces la posición, si nadie come ni mueve un peón
//     en 25 jugadas de cada uno, o si con tres damas contra una no se gana en 12.
import { busca, GANA } from './busca.js';

const DIR = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
const dentro = (x, y) => x >= 0 && x < 8 && y >= 0 && y < 8;
// Todas las capturas de la pieza que está en p, como caminos: { p: [origen, parada, …], c: [comidas] }
function come(b, p, s) {
  const v = b[p], dama = Math.abs(v) === 2, res = [], camino = [p], comidas = [];
  b[p] = 0; // no se estorba a sí misma
  const sigue = (q) => {
    const x = q % 8, y = q >> 3; let mas = false;
    for (const [dx, dy] of DIR) {
      if (!dama && dy !== (s > 0 ? -1 : 1)) continue;
      let i = x + dx, j = y + dy;
      if (dama) while (dentro(i, j) && !b[j * 8 + i]) { i += dx; j += dy; }
      if (!dentro(i, j) || b[j * 8 + i] * s >= 0 || comidas.includes(j * 8 + i)) continue;
      const pieza = j * 8 + i; let u = i + dx, w = j + dy;
      while (dentro(u, w) && !b[w * 8 + u]) {
        mas = true; comidas.push(pieza); camino.push(w * 8 + u);
        sigue(w * 8 + u);
        comidas.pop(); camino.pop();
        if (!dama) break;
        u += dx; w += dy;
      }
    }
    if (!mas && comidas.length) res.push({ p: camino.slice(), c: comidas.slice() });
  };
  sigue(p);
  b[p] = v;
  return res;
}
// Las jugadas del bando s (1 blancas, -1 negras) en el tablero b
export function mueve(b, s) {
  const cap = [];
  for (let p = 0; p < 64; p++) if (b[p] * s > 0) cap.push(...come(b, p, s));
  if (cap.length) {
    const valor = (j) => j.c.length * 100 + j.c.filter((q) => Math.abs(b[q]) === 2).length, m = Math.max(...cap.map(valor)), vistas = new Set();
    // Dos caminos que comen lo mismo y acaban igual son la misma jugada
    return cap.filter((j) => { if (valor(j) !== m) return false; const k = `${j.p[0]}-${j.p[j.p.length - 1]}-${j.c.slice().sort()}`; if (vistas.has(k)) return false; vistas.add(k); return true; });
  }
  const l = [];
  for (let p = 0; p < 64; p++) if (b[p] * s > 0) {
    const x = p % 8, y = p >> 3, dama = Math.abs(b[p]) === 2;
    for (const [dx, dy] of DIR) {
      if (!dama && dy !== (s > 0 ? -1 : 1)) continue;
      for (let i = x + dx, j = y + dy; dentro(i, j) && !b[j * 8 + i]; i += dx, j += dy) { l.push({ p: [p, j * 8 + i], c: [] }); if (!dama) break; }
    }
  }
  return l;
}
const signo = (va) => (va ? -1 : 1);
const corona = (v, q) => Math.abs(v) === 1 && (q >> 3) === (v > 0 ? 0 : 7);
function pon(b0, j) {
  const b = b0.slice(), q = j.p[j.p.length - 1], v = b[j.p[0]];
  b[j.p[0]] = 0; for (const c of j.c) b[c] = 0;
  b[q] = corona(v, q) ? v * 2 : v;
  return b;
}
const cuenta = (b, s) => { let p = 0, d = 0; for (const v of b) if (v * s === 1) p++; else if (v * s === 2) d++; return [p, d]; };
const clave = (e) => e.va + e.b.map((v) => '.abcd'[v < 0 ? 2 - v : v]).join('');

// Para la búsqueda: x = { b, s }
const J = {
  mueve: (x) => mueve(x.b, x.s),
  haz: (x, j) => ({ b: pon(x.b, j), s: -x.s }),
  fin: (x) => (x.b.some((v) => v * x.s > 0) && mueve(x.b, x.s).length ? null : -GANA),
  viva: (x) => x.b.some((v, p) => v * x.s > 0 && come(x.b, p, x.s).length),
  nota(x) {
    let n = 0;
    for (let p = 0; p < 64; p++) {
      const v = x.b[p]; if (!v) continue;
      const s = v > 0 ? 1 : -1, y = p >> 3, cx = p % 8, av = v > 0 ? 7 - y : y;
      n += s * (Math.abs(v) === 2 ? 340 + (cx > 1 && cx < 6 && y > 1 && y < 6 ? 8 : 0) : 100 + av * 3 + (av > 4 ? (av - 4) * 9 : 0) + (av === 0 ? 11 : 0) + (cx > 1 && cx < 6 ? 4 : 0));
    }
    // Con ventaja conviene cambiar piezas
    const [a, c] = cuenta(x.b, 1), [q, r] = cuenta(x.b, -1), tot = a + q + 3 * (c + r);
    n += (a + 3 * c - q - 3 * r) * Math.max(0, 20 - tot) * 1.5;
    return n * x.s;
  },
};
const NIVEL = [null, { prof: 1, ruido: 70 }, { prof: 2, ruido: 28 }, { prof: 4, ruido: 9 }, { prof: 6, ruido: 2 }, { prof: 11, ruido: 1, tope: 45000 }];

const ini = () => Array.from({ length: 64 }, (_, p) => { const x = p % 8, y = p >> 3; return (x + y) % 2 ? 0 : y < 3 ? -1 : y > 4 ? 1 : 0; });
const igual = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

export const reglas = {
  id: 'damas', sv: 1,
  // quietas: jugadas seguidas sin comer ni mover un peón · vistas: posiciones desde entonces, para ver si se repiten · tres: las que se
  // llevan con tres damas contra una
  crea: () => ({ b: ini(), va: 0, quietas: 0, vistas: [], tres: 0, gana: null, por: '', pasos: [] }),
  turno: (e) => (e.gana === null ? e.va : -1),
  jugadas: (e) => (e.gana === null ? mueve(e.b, signo(e.va)).map((j) => ({ t: 'mueve', p: j.p })) : []),
  come: (e) => e.gana === null && mueve(e.b, signo(e.va))[0]?.c.length > 0,
  aplica(e0, j) {
    if (e0.gana !== null || !j || j.t !== 'mueve') return null;
    const m = mueve(e0.b, signo(e0.va)).find((x) => igual(x.p, j.p)); if (!m) return null;
    const e = { ...e0, b: pon(e0.b, m), va: 1 - e0.va, vistas: e0.vistas.slice(), pasos: [['va', m.p[0], m.p.slice(1)], ...m.c.map((q) => ['come', q])] };
    const fin = m.p[m.p.length - 1], peon = Math.abs(e0.b[m.p[0]]) === 1;
    if (corona(e0.b[m.p[0]], fin)) e.pasos.push(['cambia', fin, 2, e0.va]);
    if (m.c.length || peon) { e.quietas = 0; e.vistas = []; } else e.quietas++;
    const k = clave(e); e.vistas.push(k);
    const B = cuenta(e.b, 1), N = cuenta(e.b, -1), tres = (a, b) => a[0] === 0 && a[1] === 3 && b[0] === 0 && b[1] === 1;
    e.tres = tres(B, N) || tres(N, B) ? e.tres + 1 : 0;
    const otras = mueve(e.b, signo(e.va));
    if (!otras.length) { e.gana = e0.va; e.por = (e.va ? N : B).some((x) => x) ? 'bloqueo' : 'piezas'; }
    else if (e.vistas.filter((x) => x === k).length >= 3) { e.gana = -1; e.por = 'repite'; }
    else if (e.quietas >= 50) { e.gana = -1; e.por = 'quietas'; }
    else if (e.tres > 24) { e.gana = -1; e.por = 'tres'; }
    return e;
  },
  fin(e) {
    if (e.gana === null) return null;
    const v = [1, -1].map((s) => { const [p, d] = cuenta(e.b, s); return p + d; }), det = (i) => `${v[i]} ${v[i] === 1 ? 'pieza' : 'piezas'}`;
    const texto = { bloqueo: 'No quedaba ninguna jugada posible.', piezas: '', repite: 'La misma posición ha salido tres veces.', quietas: 'Demasiadas jugadas sin comer ni avanzar.', tres: 'Con tres damas contra una había doce jugadas para ganar.' }[e.por];
    return { orden: e.gana < 0 ? [[0, 1]] : [[e.gana], [1 - e.gana]], puntos: { 0: e.gana === 0 ? 1 : .5 * v[0] / 12, 1: e.gana === 1 ? 1 : .5 * v[1] / 12 }, detalle: { 0: det(0), 1: det(1) }, texto };
  },
  piensa(e, lv) { const j = busca(J, { b: e.b, s: signo(e.va) }, NIVEL[lv]); return { t: 'mueve', p: j.p }; },
};
