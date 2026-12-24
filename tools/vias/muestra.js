// Muestra suelta de «Ferrocarriles del Sur», para probarlo fuera de la app. Es el mismo juego, con el núcleo de los juegos de mesa; aquí solo
// está lo que en la app pone js/main.js: la pantalla de antes de empezar, las hojas y los avisos. No hay monedas ni pueblo.
import { h, tap, hideSheet, openSheet, ICON, $ } from '../../js/ui.js';
import { settings, saveSettings } from '../../js/store.js';
import { applyTheme } from '../../js/tema.js';
import { clearFx } from '../../js/anim.js';
import { preparaMesa, abreMesa, reglasMesa } from '../../js/clasicos/nucleo.js';

const app = $('#app'), ID = 'vias';
let quita = null;
const boton = (label, fn) => { const b = h('button', { class: 'iconbtn close', type: 'button', 'aria-label': label, html: ICON.close }); tap(b, fn); return b; };
function layout({ bar, cls = '' }) { const v = h('main', { class: 'view ' + cls }), w = h('div', { class: 'wrap' }); v.append(w); app.append(bar, v); return w; }
// Las filas y las hojas de elegir, como en js/main.js
function lrow({ svg, tone = '', title, sub, value, onTap, toggle }) {
  const r = h('button', { class: 'lrow' + (onTap ? ' nav' : ''), type: 'button', role: toggle ? 'switch' : null, 'aria-checked': toggle ? String(!!toggle.on) : null }, svg ? h('span', { class: 'lic ' + tone, html: svg }) : null, h('span', { class: 'lt' }, h('b', {}, title), sub ? h('small', {}, sub) : null),
    toggle ? h('span', { class: 'switch' }, h('i')) : null, value != null ? h('span', { class: 'lv' }, value) : null, onTap ? h('span', { class: 'chev', html: ICON.chev }) : null);
  tap(r, toggle ? () => { const v = r.getAttribute('aria-checked') !== 'true'; r.setAttribute('aria-checked', String(v)); toggle.change(v); } : onTap, 200);
  return r;
}
function choiceSheet(title, note, values, current, onPick) {
  const l = h('div', { class: 'choices' });
  for (const [v, lab, sub] of values) { const b = h('button', { class: 'choice', type: 'button', 'aria-pressed': String(v === current) }, h('span', { class: 'ct' }, h('b', {}, lab), sub ? h('small', {}, sub) : null), h('span', { class: 'ck', html: ICON.check })); tap(b, () => { hideSheet(); if (v !== current) onPick(v); }, 100); l.append(b); }
  const no = h('button', { class: 'btn ghost mt', type: 'button', 'data-back': true }, 'Cancelar'); tap(no, hideSheet);
  openSheet(h('div', { class: 'in' }, h('h3', {}, title), note ? h('p', { class: 'ex' }, note) : null, l, no));
}
function inicio() {
  if (quita) { quita(); quita = null; }
  hideSheet(); clearFx(); app.innerHTML = '';
  let elegido = null;
  const ayuda = h('button', { class: 'iconbtn helpbtn', type: 'button', 'aria-label': 'Cómo se juega' }, '?'); tap(ayuda, () => reglasMesa({ lrow }, ID, elegido()));
  const w = layout({ bar: h('header', { class: 'appbar play mu-cab' }, h('div', { class: 'bt' }, h('h1', {}, 'Ferrocarriles del Sur'), h('div', { class: 'bs' }, 'Muestra para probarlo')), ayuda), cls: 'gamestart de-mesa' });
  const caja = h('div', { class: 'gs-body' }), ya = h('button', { class: 'btn', type: 'button' }, 'Empezar');
  const abre = (conf) => { quita = abreMesa({ app, layout, closeBtn: boton, lrow, go: inicio, back: inicio, pueblo: false, setBack() {}, options: inicio }, ID, conf); };
  w.append(caja, h('div', { class: 'grow' }), ya);
  elegido = preparaMesa(caja, ID, { lrow, choiceSheet, worth() {} }, abre);
  tap(ya, () => abre(elegido()));
}
// Claro u oscuro, según se vea la página que la contiene
const oscuro = matchMedia('(prefers-color-scheme: dark)'), raiz = document.documentElement;
const tema = () => { const s = settings(), m = raiz.dataset.theme === 'dark' || (raiz.dataset.theme !== 'light' && oscuro.matches) ? 'oscuro' : 'claro'; if (s.mode !== m) { s.mode = m; saveSettings(s); } applyTheme(s); };
new MutationObserver(tema).observe(raiz, { attributes: true, attributeFilter: ['data-theme'] }); oscuro.addEventListener('change', tema);
tema(); inicio();
