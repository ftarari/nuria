// Lo que se ve del catálogo (catalogo.js) en Juegos: las marcas de cada tarjeta y la pestaña «Todos», con sus cuatro selectores.
// Los selectores se suman: cada uno que se elige deja menos juegos en la lista, y sus opciones dicen cuántos quedarían. Lo elegido dura
// hasta que se cierra la app, para volver de un juego a la misma lista.
import { h, tap, openSheet, hideSheet, ICON } from './ui.js';
import { COIN } from './monedas.js';
import { RETAL } from './retales.js';
import { VARIOS } from './duelo/juegos.js';
import { CLASES, TIPOS, DAN, queDa, conGente, aSolas } from './catalogo.js';

export const FILTROS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 7h9M18.500 7H20M4 17h1.500M11 17h9"/><circle cx="15.700" cy="7" r="2.600"/><circle cx="8.300" cy="17" r="2.600"/></svg>';
const ESTRELLA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.4l2.65 5.5 6 .85-4.35 4.2 1.05 6L12 17.1l-5.35 2.85 1.05-6-4.35-4.2 6-.85z"/></svg>';

// Las dos marcas: qué da y, si es el caso, que se juega con más gente
export const marcas = (id) => { const da = queDa(id); return h('span', { class: 'gmk', 'aria-hidden': 'true' }, da === 'nada' ? null : h('i', { html: da === 'carretes' ? RETAL : COIN }), conGente(id) ? h('i', { class: 'gmk-v', html: VARIOS }) : null); };
export const marcasTxt = (id) => { const da = queDa(id); return (da === 'nada' ? 'No da monedas ni carretes' : `Da ${da}`) + (conGente(id) ? '. Se juega con más gente' : ''); };

// Los selectores: rótulo, valor sin elegir nada, pregunta de su hoja, opciones [[valor, nombre, explicación, nombre corto]] y qué juegos deja cada una
const SELECTORES = [
  { k: 'clase', n: 'Clase', todo: 'Todas', p: '¿De qué clase?', op: CLASES.map((c) => [c.id, c.n, { mentales: 'Para darle a la cabeza', mesa: 'De tablero y de cartas', musica: 'Con sonido' }[c.id]]), va: (j, v) => j.clase === v },
  { k: 'de', n: 'Son de', todo: 'Todo tipo', p: '¿De qué son?', op: Object.entries(TIPOS).map(([v, x]) => [v, ...x]), va: (j, v) => j.de.includes(v) },
  { k: 'da', n: 'Dan', todo: 'Lo que sea', p: '¿Qué dan?', op: Object.entries(DAN).map(([v, x]) => [v, ...x]), va: (j, v) => j.da === v },
  { k: 'para', n: 'Para', todo: 'Una o más', p: '¿Para cuántas personas?', op: [['una', 'Una persona', 'Para jugar sola', 'Una sola'], ['varias', 'Varias personas', 'Con más gente, o con los vecinos del pueblo', 'Varias']], va: (j, v) => (v === 'una' ? aSolas(j.id) : conGente(j.id)) },
];
const elegido = { clase: null, de: null, da: null, para: null, fav: false };
export const paraVarias = () => elegido.para === 'varias';
// «Nada» enseña lo que va por gusto (catalogo.js), que no son juegos: con él no hay cifras
const cumple = (j, e, fav) => SELECTORES.every((s) => e[s.k] == null || s.va(j, e[s.k])) && (!e.fav || fav(j.id));
const cuantos = (n) => `${n} ${n === 1 ? 'juego' : 'juegos'}`;

// juegos: los que se ven ahora, en orden · extras: lo que va por gusto, que solo sale con «Nada» · fav(id): si es favorito · tarjeta(j): la suya · detras(caja, elegido): lo que va debajo de la lista
export function paginaTodos(page, { juegos, extras, fav, tarjeta, detras = null }) {
  const barra = h('div', { class: 'cat-sel' }), cuenta = h('b', { 'aria-live': 'polite' }), rejilla = h('div', { class: 'games many cat-todos' }), nada = h('p', { class: 'cat-nada' }), pie = h('div', { class: 'cat-pie' });
  const hayFav = juegos.some((j) => fav(j.id)); if (!hayFav) elegido.fav = false;
  const estrella = h('button', { class: 'cat-fav', type: 'button', 'aria-label': 'Solo los favoritos', html: ESTRELLA }), quitar = h('button', { class: 'cat-quita', type: 'button' }, 'Quitar todo');
  tap(estrella, () => { elegido.fav = !elegido.fav; pinta(true); }, 120);
  tap(quitar, () => { for (const s of SELECTORES) elegido[s.k] = null; elegido.fav = false; pinta(true); }, 120);
  const botones = SELECTORES.map((s) => { const v = h('b'), b = h('button', { class: 'cat-s', type: 'button', 'aria-haspopup': 'dialog' }, h('span', {}, h('small', {}, s.n), v), h('i', { html: ICON.chev })); tap(b, () => hoja(s), 120); barra.append(b); return [s, b, v]; });
  const salen = (e) => (e.da === 'nada' ? extras.filter((j) => cumple(j, { ...e, fav: false }, fav)) : juegos.filter((j) => cumple(j, e, fav)));
  function hoja(s) {
    const l = h('div', { class: 'choices cat-op' + (s.op.length > 5 ? ' dos' : '') });
    for (const [v, n, ex] of [[null, s.todo, ''], ...s.op]) {
      const e = { ...elegido, [s.k]: v }, c = salen(e).length, cifra = e.da !== 'nada', si = v === elegido[s.k], b = h('button', { class: 'choice', type: 'button', 'aria-pressed': String(si), disabled: !c && !si, 'aria-label': cifra ? `${n}. ${cuantos(c)}` : n }, h('span', { class: 'ct' }, h('b', {}, n), ex ? h('small', {}, ex) : null), cifra ? h('span', { class: 'cat-n' }, String(c)) : null);
      tap(b, () => { hideSheet(); if (v === elegido[s.k]) return; elegido[s.k] = v; pinta(true); }, 100);
      l.append(b);
    }
    const no = h('button', { class: 'btn ghost mt', type: 'button', 'data-back': true }, 'Cancelar'); tap(no, hideSheet);
    openSheet(h('div', { class: 'in', role: 'dialog', 'aria-label': s.p }, h('h3', {}, s.p), l, no));
  }
  function pinta(mueve = false) {
    for (const [s, b, v] of botones) { const x = elegido[s.k], o = x == null ? null : s.op.find(([y]) => y === x); v.textContent = o ? o[3] || o[1] : s.todo; b.classList.toggle('on', !!o); }
    const l = salen(elegido), algo = elegido.fav || SELECTORES.some((s) => elegido[s.k] != null);
    cuenta.textContent = elegido.da === 'nada' ? 'Por gusto' : elegido.fav ? `${l.length} ${l.length === 1 ? 'favorito' : 'favoritos'}` : cuantos(l.length); estrella.hidden = !hayFav || elegido.da === 'nada'; estrella.setAttribute('aria-pressed', String(elegido.fav)); quitar.hidden = !algo;
    rejilla.replaceChildren(...l.map(tarjeta)); nada.hidden = !!l.length; nada.textContent = 'No hay ningún juego así. Quita algo de lo elegido.';
    pie.replaceChildren(); if (detras) detras(pie, elegido);
    if (mueve) { page.scrollTop = 0; if (!document.documentElement.classList.contains('rm') && rejilla.animate) rejilla.animate([{ opacity: .25, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'ease-out' }); }
  }
  page.append(barra, h('div', { class: 'cat-cuenta' }, cuenta, quitar, estrella), rejilla, nada, pie);
  pinta();
}
