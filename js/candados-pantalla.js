// Un juego cerrado, en pantalla: su tarjeta en Juegos, con el candado y la cara de quien lo guarda, y la hoja que enseña de qué va y cómo se
// abre. Las reglas están en candados.js. La imagen de cada uno, icons/juegos/<juego>.webp, es una captura de la propia app con la partida a
// medias, de 640 × 400.
import { h, tap, toast, openSheet, hideSheet, ICON } from './ui.js';
import { get } from './store.js';
import { howTo } from './ayuda.js';
import { exercise } from './engine.js';
import { CLASICO } from './clasicos/fichas.js';
import { comoMesa } from './clasicos/nucleo.js';
import { population } from './pueblo-datos.js';
import { VECINOS } from './encargos-datos.js';
import { GAME_ICONS } from './iconos.js';
import { foto, citaCon } from './encargos-pantalla.js';
import { guardian, paraLuego } from './candados.js';
import * as E from './encargos.js';

export const CANDADO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.500 10.500V8a4.500 4.500 0 0 1 9 0v2.500" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"/><rect x="4.500" y="10" width="15" height="10.500" rx="3" fill="currentColor"/></svg>';
const quien = (id) => VECINOS[guardian(id).q];
const cara = (id) => foto(guardian(id).q, '', h('i', { class: 'can-c', html: CANDADO }));

// La tarjeta, en el mismo sitio que tendrá al abrirse
export function tarjetaCerrada(id, desc, abre) {
  const b = h('button', { class: 'gcard cerrado', type: 'button', 'aria-label': `${exercise(id).name}. ${desc}. Cerrado: lo abre ${quien(id).n}, en el pueblo` },
    h('span', { class: 'gtop' }, h('span', { class: 'gic', html: GAME_ICONS[id] || '' }), cara(id)), h('b', {}, exercise(id).name), h('small', {}, desc));
  tap(b, () => abre(id, desc)); return b;
}

// Cómo está lo de abrirlo: lo que se dice y lo que hace el botón
function paso(id) {
  const { q } = guardian(id), n = quien(id).n, t = E.alDia(), e = E.delVecino(t, q);
  if (q >= E.llegados(t)) { const faltan = q + 1 - population(t); return { txt: `${n} aún no ha llegado al pueblo. Vendrá cuando haya ${faltan === 1 ? 'un vecino más' : `${faltan} vecinos más`}.`, boton: 'Ir al pueblo' }; }
  const lg = paraLuego(q); // ya ha abierto uno: el otro, en la vuelta siguiente
  if (lg.l.includes(id)) return { txt: `${n} ya te ha abierto uno. Este lo abrirá más adelante, cuando ${lg.faltan === 1 ? 'otro vecino te haya' : `otros ${lg.faltan} vecinos te hayan`} abierto el suyo.`, boton: 'Ir al pueblo' };
  if (e && e.e === 2) return { txt: E.ensena(e) === id ? `Ya le has hecho su encargo. ${n} te espera en el pueblo para abrírtelo.` : `${n} te espera en el pueblo para darte las gracias. Después, pídele este.`, boton: 'Ir al pueblo', ve: e };
  if (e) return { txt: `Se abre al hacer el encargo de ${n}: «${E.texto(e, 't')}».`, boton: 'Ver el encargo', pide: true };
  return { txt: `Se abre al hacer un encargo a ${n}.`, boton: `Preguntar a ${n} qué necesita`, pide: true };
}
// go: para ir al pueblo
export function hojaCerrada(id, desc, go) {
  const { q, frase } = guardian(id), v = quien(id), x = exercise(id), p = paso(id);
  const como = CLASICO[id] ? comoMesa(id) : howTo(id), muestra = h('img', { class: 'can-muestra', src: `icons/juegos/${id}.webp`, alt: '', width: 640, height: 400, decoding: 'async' }); muestra.onerror = () => muestra.remove();
  const ir = h('button', { class: 'btn', type: 'button' }, p.boton), no = h('button', { class: 'iconbtn close', type: 'button', 'aria-label': 'Cerrar', 'data-back': true, html: ICON.close });
  tap(no, hideSheet);
  tap(ir, () => {
    let e = p.ve; if (p.pide && !(e = E.pide(q, id))) { toast(`${v.n} no necesita nada ahora mismo. Haz antes alguno de los encargos que tienes.`, 4000); return; }
    hideSheet(); if (e) citaCon(e.i); go('pueblo');
  });
  openSheet(h('div', { class: 'in can-hoja', role: 'dialog', 'aria-label': `${x.name}, cerrado` },
    h('div', { class: 'can-cab' }, h('span', { class: 'gic', html: GAME_ICONS[id] || '' }), h('div', {}, h('h3', {}, x.name), h('p', {}, desc)), no),
    muestra, h('ul', { class: 'howto' }, ...como.slice(0, 1).map((t) => h('li', { html: t }))),
    h('div', { class: 'can-quien' }, foto(q, 'g', h('i', { class: 'can-c', html: CANDADO })), h('div', {}, h('b', {}, `Lo guarda ${v.n}`), h('p', {}, `«${frase}»`), h('small', {}, p.txt))),
    ir));
}
