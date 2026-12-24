// El ajedrez: las piezas y la pantalla. Las reglas están en ajedrez-reglas.js, el cálculo en ajedrez-motor.js y tocar, mover y animar,
// en tablero.js.
import { h, tap, openSheet, hideSheet } from '../ui.js';
import { esc } from '../util.js';
import { reglas } from './ajedrez-reglas.js';
import { cuadros, casilla, LADO } from './damas.js';
import { tablero, dosBandos } from './tablero.js';

const BANDOS = [{ c: '#E2C78C', t: '#3A2A06' }, { c: '#4A3A34', t: '#fff' }];
const NOMBRE = ['', 'el peón', 'el caballo', 'el alfil', 'la torre', 'la dama', 'el rey'];

// ---------------- Las piezas ----------------
// Torneadas, de frente, en un cuadro de 100. Las simétricas se escriben con su mitad derecha: [comando, …puntos] con x desde el eje
const espejo = (l) => {
  const d = l.map(([c, ...p]) => c + p.map((v, i) => (i % 2 ? v : 50 + v)).join(' ')).join('');
  // La mitad izquierda, recorrida al revés
  const pts = []; let u = null;
  for (const [c, ...p] of l) { if (c === 'M' || c === 'L') { if (u) pts.push({ de: u, c: 'L', p: [] }); u = p; } else { pts.push({ de: u, c, p: p.slice(0, -2) }); u = p.slice(-2); } }
  const iz = pts.reverse().map(({ de, c, p }) => { const q = []; for (let i = p.length - 2; i >= 0; i -= 2) q.push(50 - p[i], p[i + 1]); return c + [...q, 50 - de[0], de[1]].join(' '); }).join('');
  return `${d}L${50 - u[0]} ${u[1]}${iz}Z`;
};
const PIE = 'M25 91q-3 0-3-3v-3q0-4 5-5 5-2 6-6h34q1 4 6 6 5 1 5 5v3q0 3-3 3z';
const CUERPO = (y, a, b) => espejo([['M', 0, y], ['L', a, y], ['C', a + 1, y + 14, b - 3, 66, b, 75], ['L', 0, 75]]);
const aro = (y, r, g = 3.6) => `<rect x="${50 - r}" y="${y - g}" width="${2 * r}" height="${2 * g}" rx="${g}"/>`;
const FORMA = [null,
  // Peón
  `<path d="${CUERPO(46, 7, 16)}"/><circle cx="50" cy="32" r="13"/>${aro(47, 14)}<path d="${PIE}"/>`,
  // Caballo, mirando a la izquierda
  `<path d="M33 75C32 62 45 57 47 46 42 51 37 51 33 53 30 58 25 58 22 55 18 51 19 47 22 43L31 29Q32 22 36 18L35 9 44 15C62 14 75 32 73 56 72.500 64 70 70 69 75Z"/><path d="${PIE}"/>`,
  // Alfil
  `<path d="${CUERPO(46, 7, 16)}"/><path d="${espejo([['M', 0, 15], ['C', 11, 23, 17, 33, 14, 41], ['C', 12, 46, 6, 47, 0, 47]])}"/><circle cx="50" cy="12.500" r="4.500"/>${aro(48, 14)}<path d="${PIE}"/>`,
  // Torre
  `<path d="${CUERPO(40, 12, 18)}"/><path d="${espejo([['M', 0, 21], ['L', 5, 21], ['L', 5, 14], ['L', 11, 14], ['L', 11, 21], ['L', 16, 21], ['L', 16, 14], ['L', 23, 14], ['L', 23, 30], ['L', 16, 39], ['L', 0, 39]])}"/>${aro(41, 17)}<path d="${PIE}"/>`,
  // Dama
  `<path d="${CUERPO(48, 9, 18)}"/><path d="${espejo([['M', 0, 20], ['L', 7, 34], ['L', 15, 15], ['L', 17, 33], ['L', 28, 21], ['L', 17, 48], ['L', 0, 48]])}"/><circle cx="50" cy="17" r="4.300"/><circle cx="35" cy="13" r="4"/><circle cx="65" cy="13" r="4"/><circle cx="22" cy="19" r="4"/><circle cx="78" cy="19" r="4"/>${aro(50, 18)}<path d="${PIE}"/>`,
  // Rey
  `<path d="${CUERPO(49, 9, 18)}"/><path d="M46.500 4h7v6h6v6.500h-6V25h-7v-8.500h-6V10h6z"/><path d="${espejo([['M', 0, 29], ['C', 8, 18, 29, 21, 26, 36], ['C', 25, 42, 19, 46, 17, 50], ['L', 0, 50]])}"/>${aro(51, 18)}<path d="${PIE}"/>`,
];
// Detalles por encima: el ojo y la crin del caballo, la ranura del alfil…
const DETALLE = [null, '', '<circle cx="39" cy="29" r="2.800" class="aj-o"/><path d="M50 21C62 27 67 40 65 58M26 50q2 1 4-1" class="aj-l"/>', '<path d="M53 24 60 36M56.500 30l-6 4" class="aj-l" style="stroke-width:3"/>', '<path d="M34 33H66" class="aj-l"/>', '<path d="M34 42Q50 37 66 42" class="aj-l"/>', '<path d="M50 32V46M31 38C38 31 46 34 50 42 54 34 62 31 69 38" class="aj-l"/>'];
const TONO = [{ a: '#FFFFFB', b: '#F6E7C4', c: '#D3AE6C', d: '#5E4420', l: '#8A6831' }, { a: '#8A807A', b: '#4A413D', c: '#241D1A', d: '#120D0B', l: '#D8C6A8' }];
export function pieza(c, k, sombra = true) {
  const t = TONO[c], id = `aj${c}`;
  return `<svg viewBox="0 0 100 100" aria-hidden="true" style="--al:${t.l}"><defs><linearGradient id="${id}" x1=".1" y1="0" x2=".95" y2=".35"><stop offset="0" stop-color="${t.a}"/><stop offset=".5" stop-color="${t.b}"/><stop offset="1" stop-color="${t.c}"/></linearGradient></defs>${sombra ? '<ellipse cx="54" cy="88" rx="33" ry="8" fill="rgb(20 10 4 / .28)"/>' : ''}<g fill="url(#${id})" stroke="${t.d}" stroke-width="3" stroke-linejoin="round">${FORMA[k]}</g>${DETALLE[k]}<path d="M29 83.500H71" class="aj-l"/></svg>`;
}

const quien = (g, i) => `<b>${esc(g.nombre(i))}</b>`;
// En qué se convierte el peón que llega al final
const corona = (g) => (l) => new Promise((ok) => {
  const c = g.R.turno(g.est), b = l.slice().sort((x, y) => y.c - x.c).map((j) => { const x = h('button', { class: 'aj-op', type: 'button', html: pieza(c, j.c, false) + `<span>${NOMBRE[j.c].replace(/^(el|la) /, '').replace(/^./, (y) => y.toUpperCase())}</span>` }); tap(x, () => { hideSheet(); ok(j); }); return x; });
  const no = h('button', { class: 'btn ghost', type: 'button', 'data-back': true }, 'Mover otra cosa'); tap(no, () => { hideSheet(); ok(null); });
  openSheet(h('div', { class: 'in', role: 'dialog', 'aria-label': 'Coronar' }, h('h3', {}, 'El peón se convierte en…'), h('div', { class: 'aj-ops' }, ...b), no));
});
// Lo que se ha comido: las piezas que le faltan al otro
function comidas(e, i) {
  const q = [0, 8, 2, 2, 2, 1, 0]; for (const x of reglas.fichas(e)) if (x.c !== i) q[x.k]--;
  const l = [5, 4, 3, 2, 1].flatMap((k) => Array(Math.max(0, q[k])).fill(k)), dif = reglas.puntos(e, i) - reglas.puntos(e, 1 - i);
  return l.length ? `<span class="aj-com">${l.map((k) => pieza(1 - i, k, false)).join('')}${dif > 0 ? `<b>+${dif}</b>` : ''}</span>` : i ? 'Negras' : 'Blancas';
}

export const ajedrez = {
  reglas, aparte: true, cambiaColor: true,
  sitios: dosBandos(['Blancas', 'Negras'], BANDOS),
  rival: [
    'Juega de cabeza y se deja piezas. Buen rival para aprender.',
    'Ve lo que puede comer, pero no lo que preparas.',
    'Mira tu respuesta antes de mover.',
    'Calcula varias jugadas y casi no regala nada.',
    'Piensa a fondo cada jugada. Muy difícil de ganar.',
  ],
  tiempo: [30, 60, 180],
  segundos: ({ personas }) => (personas === 2 ? 1500 : 900),
  como: () => [
    'Gana quien ataca al <b>rey</b> contrario de forma que no pueda escapar: es el <b>jaque mate</b>. Empiezan las blancas.',
    'Al tocar una pieza se marcan las casillas a las que puede ir. Se come cayendo encima de una pieza contraria.',
    'La <b>torre</b> va en línea recta y el <b>alfil</b>, en diagonal. La <b>dama</b>, de las dos maneras. El <b>rey</b>, igual, pero de casilla en casilla.',
    'El <b>caballo</b> salta en L: dos casillas y una de lado, por encima de lo que haya.',
    'El <b>peón</b> avanza una casilla, o dos la primera vez, y come en diagonal. Si llega al final se convierte en la pieza que quieras.',
    'Si tu rey está en <b>jaque</b>, tienes que ponerlo a salvo: solo se marcan las jugadas que valen.',
    'Una vez por partida, el rey puede <b>enrocarse</b>: se mueve dos casillas hacia una torre y la torre salta a su otro lado.',
    'Si quien juega no puede mover y no está en jaque, son <b>tablas</b>.',
  ],
  monta: (escena, est, g) => tablero(escena, est, g, {
    w: LADO, h: LADO, tam: 98, gira: true, derecho: true, svg: (e, v) => cuadros({ claro: '#F3E7CB', oscuro: '#7C9A76', letras: !g.mesa && +v }), punto: casilla, pieza,
    fichas: reglas.fichas, de: (j) => j.p[0], a: (j) => j.p[1],
    pide: (e, i) => (e.jaque ? `${quien(g, i)}: tu rey está en <b>jaque</b>.` : `${quien(g, i)}: te toca mover.`),
    nota: comidas, halo: (e) => e.jaque,
    marca: (e) => (e.jaque ? reglas.fichas(e).filter((x) => x.k === 6 && x.c === (e.f.split(' ')[1] === 'w' ? 0 : 1)).map((x) => x.p) : []),
    cuenta: (e) => (e.por === 'mate' ? 'Jaque mate.' : e.jaque ? 'Jaque.' : ''),
    pregunta: corona(g),
  }),
};
