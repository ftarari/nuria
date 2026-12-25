// Los juegos de siempre que también se juegan entre varios, de dos a cuatro: personas o vecinos del pueblo, en este aparato o cada uno
// en el suyo. Lo común (sitios, turnos, tiempo, partida a medias, a distancia y final) lo lleva js/clasicos/nucleo.js, igual que en los
// juegos de mesa; al principio de ese archivo está lo que da cada uno. Lo que es solo de estos:
//   tema       true si se puede elegir temática
//   prepara    ({ C, opts, juegan, lv, theme, mix, recent, last }) → las palabras, letras o cartas de la partida, o null si no salen. Aquí sí
//              vale Math.random: el resultado va en opts.s, y a distancia viaja con la partida, así que tiene que ser corto (todo lo que
//              se manda al crearla cabe en unos 5.500 caracteres). El azar de después sale de azar(), como en todas las reglas
//   tengo      (opts, C) → true si en este aparato está todo lo que hace falta para esa partida, o una frase con lo que falta
//   alAgotar   ({ opts }) → lo que pasa al acabarse el tiempo, en una o dos frases
// Dan monedas, no carretes, y no cuentan en Progreso.
import { tablero } from './tablero.js';
import { escondida } from './escondida.js';
import { formar } from './formar.js';
import { sopa } from './sopa.js';
import { hilera } from './hilera.js';
import { parejas, parejasSon } from './parejas.js';
import { eco } from './eco.js';

const L = [
  ['tablero', 'Tablero de palabras', 'el tablero de palabras', 'Cada uno con sus fichas', tablero],
  ['escondida', 'Palabra escondida', 'la palabra escondida', 'La misma, o cada uno pone una', escondida],
  ['formar', 'Formar palabras', 'Formar palabras', 'Mismas letras, palabras distintas', formar],
  ['sopa', 'Sopa de letras', 'la sopa de letras', 'Las largas valen más', sopa],
  ['hilera', 'Azulejos en hilera', 'los azulejos en hilera', 'Un tablero para todos', hilera],
  ['parejas', 'Parejas', 'Parejas', 'Quien encuentra pareja, sigue', parejas],
  ['parejas_son', 'Parejas de sonidos', 'Parejas de sonidos', 'Parejas que se escuchan', parejasSon],
  ['eco', 'Eco de campanas', 'el eco de campanas', 'Repite un toque cada vez más largo', eco],
];
export const DUELO = Object.fromEntries(L.map(([id, name, el, desc, juego]) => [id, { id, name, el, desc, juego }]));
export const DUELOS = L.map(([id]) => id);
export const VARIOS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="8.2" r="3.2"/><path d="M2.6 19c.3-3.4 2.4-5.4 5.4-5.4s5.1 2 5.4 5.4"/><path d="M15.2 5.3a3.2 3.2 0 0 1 0 5.8M16.8 13.9c2.5.4 4.2 2.3 4.500 5.1"/></svg>';
