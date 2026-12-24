// Lo que comparten los juegos de cartas: los sitios, la opción de partida guiada, cómo se nombran las cartas y el resumen de cada mano.
import { h, tap, openSheet, hideSheet } from '../ui.js';
import { esc, listaY } from '../util.js';
import { palo, orden, PALOS, conEl } from './baraja.js';

export const SITIOS = {
  nombres: ['Azul', 'Rojo', 'Celeste', 'Naranja'], colores: [{ c: '#2A62AE', t: '#fff' }, { c: '#C43B33', t: '#fff' }, { c: '#3FA3CE', t: '#07303F' }, { c: '#E08A2B', t: '#3A2204' }],
  min: 2, inicio: [0, 2], lado: ['abajo', 'arriba', 'arriba', 'abajo'], orden: [2, 1, 3, 0],
};
export const GUIA = { key: 'guia', titulo: 'Partida guiada', def: 1, valores: [[1, 'Sí', 'Te aconseja en cada jugada y te dice por qué'], [0, 'No', 'Para cuando ya le has cogido el aire']] };
export const quien = (g, i) => `<b>${esc(g.nombre(i))}</b>`;
export const V = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
export const Y = (t) => t[0].toUpperCase() + t.slice(1);
// «el seis y la sota de copas», «el seis de copas y el dos de oros»
export function lista(l) {
  const por = PALOS.map((_, p) => l.filter((c) => palo(c) === p).sort((a, b) => orden(a) - orden(b))).filter((x) => x.length);
  return listaY(por.map((x) => (x.length === 1 ? conEl(x[0]) : `${listaY(x.map((c) => conEl(c).split(' de ')[0]))} de ${PALOS[palo(x[0])]}`)));
}
// Hoja con lo que ha pasado en una mano. filas: [{ i, uno (destaca), html (debajo del nombre), n, sub }]
export const hojaMano = (g, { titulo, html = '', filas = null, extra = null, boton }) => new Promise((ok) => {
  const b = h('button', { class: 'btn', type: 'button', 'data-back': true }, boton); tap(b, () => { hideSheet(); ok(); });
  openSheet(h('div', { class: 'in do-resumen', role: 'dialog', 'aria-label': 'Resultado de la mano' }, h('h3', {}, titulo), html ? h('p', { class: 'ex', html }) : null,
    filas && h('ul', { class: 'do-restos ca-restos' }, ...filas.map((x) => { const li = h('li', { class: x.uno ? 'uno' : '' }, g.cara(x.i), h('span', { class: 'lt' }, h('b', {}, x.nombre || g.nombre(x.i)), h('span', { class: 'do-minis', html: x.html })), h('span', { class: 'do-pt', html: `<b>${x.n}</b><small>${x.sub}</small>` })); li.style.setProperty('--pc', g.color(x.i).c); li.style.setProperty('--pt', g.color(x.i).t); return li; })), extra, b));
});
// Cuántas cartas por fila caben más grandes en un hueco de W × H. Devuelve { w, l: [[x, y], …] }, con el centro de cada una
export function reparto(n, W, H, tope, sep = 8, alto = 1.55) {
  let m = { w: 0, k: 1 };
  for (let k = 1; k <= Math.max(1, n); k++) { const f = Math.ceil(n / k), w = Math.min(tope, (W - (k - 1) * sep) / k, (H - (f - 1) * sep) / f / alto); if (w >= m.w - .5) m = { w, k }; }
  const w = m.w, f = Math.ceil(n / m.k), k = Math.ceil(n / f), l = []; // las filas, igualadas
  for (let i = 0; i < n; i++) { const y = Math.floor(i / k), en = y < f - 1 ? k : n - k * (f - 1); l.push([W / 2 + (i % k - (en - 1) / 2) * (w + sep), H / 2 + (y - (f - 1) / 2) * (w * alto + sep)]); }
  return { w, l };
}
