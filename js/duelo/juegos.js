// Juegos que se pueden jugar entre dos o contra el rival automático, en el orden en que se enseñan. Cada uno define:
//   desc      una línea para la pantalla «Juegos»
//   opts      lo que se elige antes de empezar: [{ key, title, def, values: [[valor, nombre, detalle]], only: 'dos'|'bot', off }]
//   rival     qué hace el rival en cada uno de sus cinco niveles
//   rules     las reglas, en pocas frases
//   secs      lo que suele durar, en segundos, según lo elegido: decide cuántas monedas vale (son estimaciones, no medidas)
//   tiempo    tres duraciones del turno, en segundos (rápida, normal y con calma). Sin ellas, el juego no admite tiempo por turno
//   fin       lo que pasa al agotarse, en una o dos frases. La norma: se envía lo que haya si vale y, si no, pasa el turno
//   gen       prepara la partida (datos sueltos, que se puedan guardar)
//   mount     dibuja el tablero y devuelve { turn(i), state() }: turn da el turno al jugador i; state es lo que se guarda
//             Con tiempo, además, espera() (si la persona puede jugar ahora: solo entonces corre) y agotado(i)
//   sv        versión de los datos guardados: se sube si cambian, para no recuperar partidas viejas que ya no encajan
import { tablero } from './tablero.js';
import { escondida } from './escondida.js';
import { atril, vecinas } from './letras.js';
import { sopa } from './sopa.js';
import { grupos } from './grupos.js';
import { hilera } from './hilera.js';
import { parejas, parejasSon } from './parejas.js';
import { eco } from './eco.js';

export const DUELS = { tablero, escondida, atril, vecinas, sopa, grupos, hilera, parejas, parejas_son: parejasSon, eco };
