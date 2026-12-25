// Un juego cerrado, en pantalla: su tarjeta en Juegos, con el candado y la cara de quien lo guarda, y la hoja que enseña de qué va y cómo se
// abre. Las reglas están en candados.js. La imagen de cada uno, icons/juegos/<juego>.webp, es una captura de la propia app con la partida a
// medias, de 640 × 400.
import { h, tap, toast, openSheet, hideSheet, ICON } from './ui.js';
import { get } from './store.js';
import { howTo } from './ayuda.js';
import { exercise } from './engine.js';
import { CLASICO } from './clasicos/fichas.js';
import { comoMesa } from './clasicos/nucleo.js';
import { town, cola } from './pueblo-datos.js';
import { VECINOS } from './encargos-datos.js';
import { GAME_ICONS } from './iconos.js';
import { foto, nadie, citaCon } from './encargos-pantalla.js';
import { guardian } from './candados.js';
import { SITIO } from './mision-datos.js';
import { conoce, porVer, dondeEsta, cuando, el, al } from './mision.js';
import * as E from './encargos.js';

export const CANDADO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.500 10.500V8a4.500 4.500 0 0 1 9 0v2.500" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"/><rect x="4.500" y="10" width="15" height="10.500" rx="3" fill="currentColor"/></svg>';
const quien = (id) => VECINOS[guardian(id).q];
const visto = (id) => conoce(town(), guardian(id).q), min = (x) => x[0].toLowerCase() + x.slice(1); // si ya se ha dado con quien lo guarda; si no, no se sabe quién es
const cara = (id, si) => (si ? foto(guardian(id).q, '', h('i', { class: 'can-c', html: CANDADO })) : nadie('', h('i', { class: 'can-c', html: CANDADO })));

// La tarjeta, en el mismo sitio que tendrá al abrirse
// marcas y dice: lo que da y para cuántos es, en dibujo y en palabras (catalogo-pantalla.js)
export function tarjetaCerrada(id, desc, abre, marcas = null, dice = '') {
  const si = visto(id);
  const b = h('button', { class: 'gcard cerrado', type: 'button', 'aria-label': `${exercise(id).name}. ${desc}. ${dice ? dice + '. ' : ''}Cerrado: lo abre ${si ? quien(id).n : min(SITIO[guardian(id).q].u)}, en el pueblo` },
    h('span', { class: 'gtop' }, h('span', { class: 'gic', html: GAME_ICONS[id] || '' }), h('span', { class: 'gder' }, cara(id, si), marcas)), h('b', {}, exercise(id).name), h('small', {}, desc));
  tap(b, () => abre(id, desc)); return b;
}

// Cómo está lo de abrirlo: lo que se dice y lo que hace el botón
function paso(id) {
  const { q } = guardian(id), n = quien(id).n, t = E.alDia(), e = E.delVecino(t, q), S = SITIO[q];
  if (!conoce(t, q)) {
    if (porVer(t).includes(q)) { const k = dondeEsta(t, q), b = k >= 0 && t.objs[k].b; return { txt: `Todavía no os conocéis. ${!b ? 'Anda por las calles del pueblo' : S.al ? `Está junto ${al(b)}` : `Está en ${el(b)}`}: ve, salúdale y te dirá qué necesita.`, boton: 'Ir a conocerse', ve: { q } }; }
    const f = cola(t).indexOf(S.en[0]); return { txt: f < 0 ? `Vendrá al pueblo cuando construyas ${el(S.en[0])}.` : `Vendrá al pueblo cuando haya ${el(S.en[0]).replace(/^el /, 'un ').replace(/^la /, 'una ')}. Se abre con la misión de hoy del pueblo${f ? `, ${cuando(f)}` : ': es lo próximo'}.`, boton: 'Ir al pueblo' };
  }
  if (e && e.e === 2) return { txt: `Ya le has hecho su encargo. ${n} te espera en el pueblo para abrírtelo.`, boton: 'Ir al pueblo', ve: { i: e.i } };
  if (e) return { txt: `Se abre al hacer el encargo de ${n}: «${E.texto(e, 't')}».`, boton: 'Ver el encargo', pide: true };
  return { txt: `Se abre al hacer un encargo a ${n}.`, boton: `Preguntar a ${n} qué necesita`, pide: true };
}
// go: para ir al pueblo
export function hojaCerrada(id, desc, go) {
  const { q, frase } = guardian(id), v = quien(id), x = exercise(id), p = paso(id), si = visto(id);
  const como = CLASICO[id] ? comoMesa(id) : howTo(id), muestra = h('img', { class: 'can-muestra', src: `icons/juegos/${id}.webp`, alt: '', width: 640, height: 400, decoding: 'async' }); muestra.onerror = () => muestra.remove();
  const ir = h('button', { class: 'btn', type: 'button' }, p.boton), no = h('button', { class: 'iconbtn close', type: 'button', 'aria-label': 'Cerrar', 'data-back': true, html: ICON.close });
  tap(no, hideSheet);
  tap(ir, () => {
    let c = p.ve; if (p.pide) { const e = E.pide(q); c = e && { i: e.i }; if (!e) { toast(`${v.n} no necesita nada ahora mismo. Haz antes alguno de los encargos que tienes.`, 4000); return; } }
    hideSheet(); if (c) citaCon(c); go('pueblo');
  });
  openSheet(h('div', { class: 'in can-hoja', role: 'dialog', 'aria-label': `${x.name}, cerrado` },
    h('div', { class: 'can-cab' }, h('span', { class: 'gic', html: GAME_ICONS[id] || '' }), h('div', {}, h('h3', {}, x.name), h('p', {}, desc)), no),
    muestra, h('ul', { class: 'howto' }, ...como.slice(0, 1).map((t) => h('li', { html: t }))),
    h('div', { class: 'can-quien' }, (si ? (...a) => foto(q, ...a) : nadie)('g', h('i', { class: 'can-c', html: CANDADO })), h('div', {}, h('b', {}, `Lo guarda ${si ? v.n : min(SITIO[q].u)}`), h('p', {}, `«${frase}»`), h('small', {}, p.txt))),
    ir));
}
