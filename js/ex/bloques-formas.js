// Tableros de «Bloques que encajan» que no son rectángulos: figuras y tableros con agujeros.
// Cada figura, por filas: «#» es una casilla y «.», nada. Con «!» delante se queda derecha (una casa, un corazón); las demás salen
// también giradas o del revés.
import { pick, rnd } from '../util.js';
import { escalera, peldano } from '../niveles.js';

const FIGURAS = `
..##../..##../######/######/..##../..##..
##.../##.../##.../#####/#####
##.##/##.##/##.##/#####/#####
######/######/..##../..##../..##..
!..#../.###./#####/#####/##.##
####../####../..##../..####/..####
#...../##..../###.../####../#####./######
!...#.../..##.../.###.../...#.../#######/.#####.
..####./.###.../###..../###..../###..../.###.../..####.
...#.../..###../.#####./#######/.#####./..###../...#...
!.##.##./#######/#######/.#####./..###../...#...
##..##/##..##/######/######/##..##/##..##
!...#.../..###../.#####./..###../.#####./#######/...#...
!#####../#######/#####.#/#######/.###...
##...##/###.###/#######/###.###/##...##
!...#.../..###../.#####./.#####./.#####./#######/...#...
!#.#.#.#/#######/.#####./.#####./.##.##./.##.##.
######/#.##.#/######/######/#.##.#/######
!#######/#######/.#####./..###../...#.../..###../.#####.
.####./######/##..##/##..##/######/.####.
#####../#####../##.####/##.####/#######/..####.
..###../.#####./###.###/##...##/###.###/.#####./..###..
##...##/###.###/#######/.#####./#######/###.###/##...##
#######/#######/##...##/##...##/##...##/#######/#######
#######/#.###.#/#######/###.###/#######/#.###.#/#######
...##.../.######./.######./########/########/.######./.######./...##...
!...####.../.#######.#/##.#######/##########/.#######.#/...####...
#######/##.#.##/#######/##.#.##/#######/##.#.##/#######
....#..../...###.../..#####../.#######./####.####/.#######./..#####../...###.../....#....
...###.../...###.../...###.../#########/#########/#########/...###.../...###.../...###...
!....#..../...###.../..#####../...###.../..#####../.#######./..#####../.#######./#########/....#....
########/########/##....##/##....##/########/########/...##.../...##...
!...##.../..####../.######./########/########/##.##.##/########/###..###
!.###.###./#########/#########/#########/.#######./..#####../...###.../....#....
..####../.######./###..###/##....##/##....##/###..###/.######./..####..
..####../.######./########/###..###/###..###/########/.######./..####..
.##..##./########/########/.######./.######./########/########/.##..##.
########/#.####.#/########/###..###/###..###/########/#.####.#/########
##########/##########/###....###/###....###/##########/##########
....##..../....##..../.########./.########./##########/##########/.########./.########./....##..../....##....
########/##.##.##/########/########/########/########/##.##.##/########
`.trim().split('\n').map((f) => { const fija = f[0] === '!', filas = (fija ? f.slice(1) : f).split('/'); return { filas, fija, n: f.split('#').length - 1 }; });

// c: casillas del tablero · g: piezas que vienen giradas (9: todas) · h: con agujeros (2: con más) · x: casillas de la pieza mayor
export const NIVELES = escalera({ c: 16, g: 0, h: 0, x: 4 }, `
  c+2 g c+2 g g=9      x=5 c h=1 c c       c h=2 c c c         c c c c c         c c c c c
  c c c c c            c c c c c           c c c c c           c c c c+2 c+2     c+2 c+2 c+2 c+2`);
// Lados de los tableros rectangulares
const RECTO = [[4, 4], [5, 4], [5, 5], [6, 5], [6, 6], [7, 6], [7, 7], [8, 7], [8, 8], [9, 8]];

const gira = (F) => Array.from({ length: F[0].length }, (_, c) => F.map((f) => f[c]).reverse().join(''));
const espejo = (F) => F.map((f) => [...f].reverse().join(''));
const seguidas = (F) => { // ¿es de una sola pieza?
  const on = new Set(F.flatMap((f, r) => [...f].map((x, c) => (x === '#' ? r + ',' + c : '')).filter(Boolean))), cola = [[...on][0]], vistas = new Set(cola);
  while (cola.length) { const [r, c] = cola.pop().split(',').map(Number); for (const q of [`${r - 1},${c}`, `${r + 1},${c}`, `${r},${c - 1}`, `${r},${c + 1}`]) if (on.has(q) && !vistas.has(q)) { vistas.add(q); cola.push(q); } }
  return vistas.size === on.size;
};
// Un rectángulo con unos cuantos agujeros, repartidos con simetría, en el que quedan c casillas
function agujereado(c0, grupos) {
  const caben = RECTO.filter(([a, b]) => a * b - c0 >= 1 && a * b - c0 <= 8 && b >= 4); if (!caben.length) return null;
  for (let t = 0; t < 160; t++) {
    const [w, hg] = pick(caben), F = Array.from({ length: hg }, () => Array(w).fill('#')), modo = rnd(3), cuantos = 1 + rnd(grupos);
    for (let k = 0; k < cuantos; k++) {
      const r = 1 + rnd(hg - 2), c = 1 + rnd(w - 2);
      for (const [a, b] of modo === 0 ? [[r, c], [hg - 1 - r, w - 1 - c]] : modo === 1 ? [[r, c], [r, w - 1 - c]] : [[r, c], [hg - 1 - r, w - 1 - c], [r, w - 1 - c], [hg - 1 - r, c]]) F[a][b] = '.';
    }
    const filas = F.map((f) => f.join('')), quedan = filas.join('').split('#').length - 1;
    if (Math.abs(quedan - c0) <= (t < 80 ? 0 : 1) && seguidas(filas)) return filas;
  }
  return null;
}
// Un tablero para el nivel, por filas
export function tablero(lv) {
  const { c, h } = peldano(lv, NIVELES), dif = ([a, b]) => Math.abs(a * b - c), [w, hg] = RECTO.slice().sort((a, b) => dif(a) - dif(b))[0], recto = Array(hg).fill('#'.repeat(w)), azar = Math.random(), justo = dif([w, hg]) <= 1;
  if (lv <= 1 || (justo && azar < 0.2)) return recto;
  const l = FIGURAS.filter((f) => Math.abs(f.n - c) <= (c < 30 ? 1 : 2)); // las figuras de ese tamaño
  if (h && (!l.length || azar < (l.length > 2 ? 0.45 : 0.75))) { const F = agujereado(c, h); if (F) return F; }
  if (!l.length) return recto;
  const f = pick(l); let F = f.filas;
  if (!f.fija) for (let k = rnd(4); k > 0; k--) F = gira(F);
  if (Math.random() < 0.5) F = espejo(F);
  return F.length > F[0].length + 1 && !f.fija ? gira(F) : F;
}
export { FIGURAS, seguidas };
