// Los carretes: lo que dan los juegos de mesa, los de cartas y Ferrocarriles del Sur. No sirven en el pueblo, que se construye con las
// monedas de los demás juegos: son para la ropa y los complementos de los personajes. Son de quien juega, no de cada pueblo.
// Hasta la 9.1 se llamaban «retales»: así siguen en el código y en lo guardado, para que no se pierda lo ganado; en pantalla, siempre «carretes».
//   lo que vale una partida = lo larga que es × el rival · de eso se gana una parte según el resultado
import { get, set } from './store.js';
import { LENGTHS, lengthFor, PER_LEVEL, RIVAL_LV, DUO_LV, num, fila } from './monedas.js';

// La ropa se consigue en el editor de personajes (js/personajes.js; los precios, en js/personajes-datos.js)
export const ARMARIO = true;
export const RETAL = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><g transform="rotate(-14 12 12)"><path d="M17 14.800c3.600.2 5 2.400 3.600 5.400" fill="none" stroke="#CC4B36" stroke-width="1.500" stroke-linecap="round"/><path d="M6.300 5.500h11.400v13H6.300z" fill="#CC4B36"/><path d="M6.300 9.700l11.400-1.900M6.300 12.900l11.400-1.900M6.300 16.100l11.400-1.900" stroke="#FFF1DC" stroke-opacity=".55" stroke-width="1.300"/><rect x="4" y="2" width="16" height="4.300" rx="1.700" fill="#B67B42"/><rect x="4" y="17.700" width="16" height="4.300" rx="1.700" fill="#B67B42"/></g></svg>';
export const retalesTxt = (n) => `${num(n)} ${n === 1 ? 'carrete' : 'carretes'}`;
export const PARA_QUE = ARMARIO ? 'Con ellos se consiguen ropa y complementos para tus personajes, en el pueblo.' : 'Se guardan para la ropa y los complementos de tus personajes, que llegarán en una versión próxima.';

// ---------------- Los que hay ----------------
const lee = () => { const x = get('retales', {}); return { n: 0, total: 0, ...x }; }; // n: los que quedan · total: los ganados desde el principio
export const retales = () => lee().n;
export function gana(n) { const x = lee(); if (n > 0) { x.n += n; x.total += n; set('retales', x); } return x.n; }
// true si había bastantes, y los descuenta
export function gasta(n) {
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
  if (!r.n) return `<div class="reward rw none"><div class="rw-rows">${fila(r.what, `hasta ${num(r.value)}`)}</div><p>Esta vez sin carretes: se ganan al vencer o al quedar cerca del rival.</p></div>`;
  return `<div class="reward rw"><div class="rw-top">${RETAL}<b>+${retalesTxt(r.n)}</b></div><div class="rw-rows">${fila(r.what, `hasta ${num(r.value)}`, 'dim')}${fila(`${r.duel} (${r.part}\u00a0%)`, num(r.n))}${fila('Tienes en total', num(r.tiene))}</div></div>`;
}
