// Los juegos de mesa clásicos, para el orden y el grupo en que salen en Juegos, js/catalogo.js. Uno nuevo necesita su línea aquí y allí, su icono en js/iconos.js y su
// archivo en la lista de sw.js. Qué tiene que dar cada juego se explica al principio de nucleo.js.
// el: el nombre con su artículo, para las frases. name y desc: como en los demás juegos de la app. No están en EXERCISES (js/engine.js): no salen en la misión ni en Juegos al azar,
// porque una partida es larga, ni tienen nivel ni estadísticas propias.
import { parchis } from './parchis.js';
import { ocaJuego } from './oca.js';
import { domino } from './domino.js';
import { damas } from './damas.js';
import { ajedrez } from './ajedrez.js';
import { tresraya } from './tresraya.js';
import { molino } from './molino.js';
import { zorro } from './zorro.js';
import { mancala } from './mancala.js';
import { damaschinas } from './damaschinas.js';
import { backgammon } from './backgammon.js';
import { go } from './go.js';
import { reversi } from './reversi.js';
import { cuatro } from './cuatro.js';
import { cinquillo } from './cinquillo.js';
import { escoba } from './escoba.js';
import { brisca } from './brisca.js';
import { trenes } from '../vias/vias.js';

const L = [
  ['parchis', 'Parchís', 'el parchís', 'El de siempre, de dos a cuatro', parchis],
  ['oca', 'La oca', 'la oca', 'De oca a oca, de dos a cuatro', ocaJuego],
  ['domino', 'Dominó', 'el dominó', 'Casa los números y cierra', domino],
  ['damas', 'Damas', 'las damas', 'Salta, come y corona', damas],
  ['ajedrez', 'Ajedrez', 'el ajedrez', 'Dale jaque mate al rey', ajedrez],
  ['tresraya', 'Tres en raya', 'el tres en raya', 'Pon tres en línea y no pares', tresraya],
  ['cuatro', 'Cuatro en raya', 'el cuatro en raya', 'Deja caer y junta cuatro', cuatro],
  ['molino', 'Molino', 'el molino', 'Haz molinos y quita fichas', molino],
  ['zorro', 'Zorro y gallinas', 'el zorro y las gallinas', 'Encierra al zorro o cómetelas', zorro],
  ['reversi', 'Reversi', 'el reversi', 'Encierra y dales la vuelta', reversi],
  ['mancala', 'Mancala', 'el mancala', 'Siembra y llena tu granero', mancala],
  ['damaschinas', 'Damas chinas', 'las damas chinas', 'Cruza la estrella a saltos', damaschinas],
  ['backgammon', 'Backgammon', 'el backgammon', 'Carrera de fichas con dos dados', backgammon],
  ['go', 'Go', 'el go', 'Rodea más terreno que el otro', go],
  ['vias', 'Ferrocarriles del Sur', 'Ferrocarriles del Sur', 'Tiende vías y une ciudades', trenes],
  ['cinquillo', 'Cinquillo', 'el cinquillo', 'Del cinco hacia arriba y hacia abajo', cinquillo],
  ['escoba', 'Escoba', 'la escoba', 'Suma 15 y barre la mesa', escoba],
  ['brisca', 'Brisca', 'la brisca', 'Gana bazas con el triunfo', brisca],
];
export const CLASICO = Object.fromEntries(L.map(([id, name, el, desc, juego]) => [id, { id, name, el, desc, juego, fam: 'razon', clasico: true }]));
export const CLASICOS = L.map(([id]) => id);
// Los de cartas van en su propio grupo
export const DE_CARTAS = ['cinquillo', 'escoba', 'brisca'];
