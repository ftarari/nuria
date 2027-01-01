// Lo que se dice, en «Practicar» y en los juegos de música, cuando piden más de lo que se ha visto en las lecciones. El nivel se pone solo y no
// pasa nunca de ellas, así que esto sale cuando todavía no llegan ni al primero. Solo avisa: se puede hacer igual.
// Qué pide cada nivel está en alcance.js
import { h, tap } from '../ui.js';
import { LECCIONES } from './lecciones.js';
import { faltan, lecciones } from './alcance.js';
import { toca, ruta, numero } from './camino.js';

const pendientes = (clave, nivel) => { const l = faltan(clave, nivel); return LECCIONES.filter((x) => l.includes(x.id)); };
// Hasta qué lección hay que llegar para ese nivel, por su número; 0 si ya se llega
export const pide = (clave, nivel = 1) => { const l = pendientes(clave, nivel); return l.length ? numero(l[l.length - 1]) : 0; };
const LIBRO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 6.5C10 5 7 4.5 3.5 4.8v13.4c3.5-.3 6.5.2 8.5 1.7 2-1.5 5-2 8.5-1.7V4.8C17 4.5 14 5 12 6.5zM12 6.5v13.4"/></svg>';
// La etiqueta de una fila o de una tarjeta: nada, si ya se llega. corta: donde hay poco sitio
export function marca(clave, nivel = 1, corta = false) {
  const n = pide(clave, nivel); return n ? h('span', { class: 'sol-mar' }, h('i', { html: LIBRO, 'aria-hidden': 'true' }), `${corta ? 'Lección' : 'Pide la lección'} ${n}`) : null;
}
// «antes hay que dominar la lección 13, «El puntillo»»
export function antesDe(clave, nivel) {
  const l = pendientes(clave, nivel), u = l[l.length - 1]; if (!u) return ''; const cual = (x) => `${numero(x)}, «${x.n}»`;
  return `antes hay que dominar ${l.length === 1 ? `la lección ${cual(u)}` : l.length === 2 ? `las lecciones ${cual(l[0])}, y ${cual(u)}` : `${l.length} lecciones${Object.keys(lecciones()).length ? ' más' : ''}, hasta la ${cual(u)}`}`;
}
// El aviso entero, o nada si ya se llega. go: para seguir por la lección que toca
export function aviso(clave, nivel = 1, go = null) {
  const n = pide(clave, nivel); if (!n) return null; const x = toca(), u = LECCIONES[n - 1];
  return h('div', { class: 'sol-med' }, h('i', { html: LIBRO, 'aria-hidden': 'true' }), h('p', {}, h('b', {}, `Pide hasta la lección ${n}, «${u.n}». `), 'Se puede hacer igual, pero saldrán cosas que aún no has visto.'),
    go && x ? tap(h('button', { class: 'sol-enlace', type: 'button' }, x.repaso ? 'Ir al repaso que toca' : x === u ? `Ir a la lección ${n}` : `Seguir por la lección ${numero(x)}`), () => go(ruta(x)), 300) : null);
}
