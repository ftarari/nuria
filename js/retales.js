// Los retales: lo que dan los juegos de mesa, los de cartas y Ferrocarriles del Sur. No sirven en el pueblo, que se construye con las
// monedas de los demás juegos: son para la ropa y los complementos de los personajes. Son de quien juega, no de cada pueblo.
//   lo que vale una partida = lo larga que es × el rival · de eso se gana una parte según el resultado
import { get, set, enPruebas } from './store.js';
import { LENGTHS, lengthFor, PER_LEVEL, RIVAL_LV, DUO_LV, num, fila } from './monedas.js';

// Pasa a true cuando la ropa se pueda desbloquear en el editor de personajes: solo cambia lo que dicen los textos
export const ARMARIO = false;
export const RETAL = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><g transform="rotate(-9 12 12)"><path d="M3.5 5l1.7-1.6L6.9 5l1.7-1.6L10.3 5 12 3.4 13.7 5l1.7-1.6L17.1 5l1.7-1.6L20.5 5v14l-1.7 1.6L17.1 19l-1.7 1.6L13.7 19 12 20.6 10.3 19l-1.7 1.6L6.9 19l-1.7 1.6L3.5 19z" fill="#CC4B36"/><path d="M8 4.3h3.2v15.4H8zM14 4.3h3.2v15.4H14zM3.5 7.5h17v3.2h-17zM3.5 13.5h17v3.2h-17z" fill="#FFF1DC" fill-opacity=".36"/></g></svg>';
export const retalesTxt = (n) => `${num(n)} ${n === 1 ? 'retal' : 'retales'}`;
export const PARA_QUE = ARMARIO ? 'Con ellos se consiguen ropa y complementos para tus personajes, en el pueblo.' : 'Se guardan para la ropa y los complementos de tus personajes, que llegarán en una versión próxima.';

// ---------------- Los que hay ----------------
const lee = () => { const x = get('retales', {}); return { n: 0, total: 0, ...x }; }; // n: los que quedan · total: los ganados desde el principio
export const retales = () => lee().n;
export function gana(n) { const x = lee(); if (n > 0) { x.n += n; x.total += n; set('retales', x); } return x.n; }
// true si había bastantes, y los descuenta. En el modo de pruebas todo es gratis
export function gasta(n) {
  if (enPruebas) return true;
  const x = lee(); if (!(n >= 0) || x.n < n) return false;
  x.n -= n; set('retales', x); return true;
}

// ---------------- Lo que da una partida ----------------
export const POR_DURACION = [1, 2, 4, 8, 15, 30]; // uno por cada escalón de LENGTHS, en el nivel 1
export const GANAR = 100, EMPATAR = 75, A_DOS = 60, PERDER = 40; // en % de lo que vale; al perder, por lo cerca que se ha quedado
const vale = (secs, rival) => Math.round(POR_DURACION[LENGTHS.indexOf(lengthFor(secs))] * (1 + PER_LEVEL * ((rival ? RIVAL_LV[rival - 1] : DUO_LV) - 1)));
const parte = (n, p) => (p > 0 ? Math.max(1, Math.round((n * p) / 100)) : 0);
// Lo más que se puede ganar. secs: lo que dura · rival: de 1 a 5, o null entre personas
export const hastaRetales = (secs, rival) => parte(vale(secs, rival), rival ? GANAR : A_DOS);
// Una partida terminada: los suma y dice de dónde salen. mine y other: puntos de quien juega y del mejor de sus rivales. Entre
// personas se gana lo mismo quede como quede cada una
export function premioRetales({ secs, rival, name, mine, other }) {
  const value = vale(secs, rival), part = !rival ? A_DOS : mine > other ? GANAR : mine === other ? EMPATAR : Math.round((PERDER * mine) / other), n = parte(value, part);
  return { n, value, part, tiene: gana(n), duel: !rival ? 'Partida jugada' : mine > other ? 'Victoria' : mine === other ? 'Empate' : 'Derrota', what: rival ? `Partida contra ${name}` : 'Partida entre personas' };
}
export function cuadroRetales(r) {
  if (!r.n) return `<div class="reward rw none"><div class="rw-rows">${fila(r.what, `hasta ${num(r.value)}`)}</div><p>Esta vez sin retales: se ganan al vencer o al quedar cerca del rival.</p></div>`;
  return `<div class="reward rw"><div class="rw-top">${RETAL}<b>+${retalesTxt(r.n)}</b></div><div class="rw-rows">${fila(r.what, `hasta ${num(r.value)}`, 'dim')}${fila(`${r.duel} (${r.part} %)`, num(r.n))}${fila('Tienes en total', num(r.tiene))}</div></div>`;
}
