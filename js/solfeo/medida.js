// Lo que se dice, en «Practicar» y en los juegos de música, de si un nivel está a la medida de las lecciones hechas o va por delante de ellas.
// Solo avisa: se puede hacer igual. Qué pide cada nivel está en alcance.js
import { h, tap, ICON } from '../ui.js';
import { LECCIONES } from './lecciones.js';
import { alcance, faltan, lecciones } from './alcance.js';

const numero = (l) => LECCIONES.indexOf(l) + 1; // el que lleva en «Aprender»
const pendientes = (clave, nivel) => { const l = faltan(clave, nivel); return LECCIONES.filter((x) => l.includes(x.id)); };
// Hasta qué lección hay que llegar para ese nivel, por su número; 0 si ya se llega
export const pide = (clave, nivel) => { const l = pendientes(clave, nivel); return l.length ? numero(l[l.length - 1]) : 0; };
const LIBRO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 6.5C10 5 7 4.5 3.5 4.800v13.4c3.5-.3 6.5.2 8.5 1.7 2-1.5 5-2 8.5-1.7V4.800C17 4.5 14 5 12 6.5zM12 6.5v13.4"/></svg>';
// La etiqueta de una fila o de una tarjeta. corta: donde hay poco sitio
export function marca(clave, nivel, corta = false) {
  const n = pide(clave, nivel); return h('span', { class: 'sol-mar' + (n ? '' : ' ok') }, h('i', { html: n ? LIBRO : ICON.check, 'aria-hidden': 'true' }), n ? `${corta ? 'Lección' : 'Pide la lección'} ${n}` : 'A tu medida');
}
const dichas = (l) => (l.length === 1 ? `la lección ${numero(l[0])}, «${l[0].n}»` : l.length === 2 ? `las lecciones ${numero(l[0])}, «${l[0].n}», y ${numero(l[1])}, «${l[1].n}»` : `${l.length} lecciones${Object.keys(lecciones()).length ? ' más' : ''}, hasta la ${numero(l[l.length - 1])}, «${l[l.length - 1].n}»`);
// «antes conviene la lección 13, «El puntillo»»
export const antesDe = (clave, nivel, l = pendientes(clave, nivel)) => `antes ${l.length === 1 ? 'conviene' : 'convienen'} ${dichas(l)}`;
// El aviso entero, donde se elige el nivel. go: para ir a la primera que falta
export function aviso(clave, nivel, go = null) {
  const l = pendientes(clave, nivel), a = alcance(clave);
  if (!l.length) return h('div', { class: 'sol-med ok' }, h('i', { html: ICON.check, 'aria-hidden': 'true' }), h('p', {}, h('b', {}, 'A tu medida'), ', según tus lecciones.'));
  return h('div', { class: 'sol-med' }, h('i', { html: LIBRO, 'aria-hidden': 'true' }), h('p', {}, h('b', {}, 'Va por delante de tus lecciones. '), `${antesDe(clave, nivel, l).replace('a', 'A')}.${a ? ` Con las que llevas, hasta el nivel ${a}.` : ''}`),
    go ? tap(h('button', { class: 'sol-enlace', type: 'button' }, `Ir a la lección ${numero(l[0])}`), () => go('solfeo/leccion/' + l[0].id), 300) : null);
}
