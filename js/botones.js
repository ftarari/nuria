// Botones de debajo de cada juego. Significan lo mismo en todos y van siempre en el mismo sitio:
//   «Borrar» (el primero): un toque quita lo último que se ha puesto; si se mantiene pulsado, todo lo que aún no se ha enviado.
//      En los juegos con teclado hace lo mismo la tecla ⌫, que lleva el mismo dibujo.
//   «Terminar» (el último): acaba la partida y enseña el resultado. Pide un segundo toque si aún queda algo por hacer.
//   La ✕ de la cabecera (main.js y clasicos/nucleo.js) sale.
// Donde no se pone nada, sino que se hacen jugadas (solitario, escalera de letras), en el sitio de «Borrar» va «Deshacer».
import { h, tap, toast, openSheet, hideSheet } from './ui.js';
import { touch } from './anim.js';

const svg = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const BI = {
  borrar: svg('<path d="M9 5h11a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H9l-6-7z"/><path d="M12 9l5 6M17 9l-5 6"/>'),
  terminar: svg('<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>'),
  deshacer: svg('<path d="M9 14L4.5 9.5 9 5"/><path d="M4.5 9.5H14a5.5 5.5 0 0 1 0 11h-3"/>'),
  mezclar: svg('<path d="M4 7h3.5c2.5 0 3.5 1.5 5 5s2.5 5 5 5H20M17 4l3 3-3 3M4 17h3.5c1.2 0 2-.4 2.7-1.2M13.8 8.2C14.5 7.4 15.3 7 16.5 7H20M17 14l3 3-3 3"/>'),
  cambiar: svg('<path d="M7 4v13M4 14l3 3 3-3M17 20V7M14 10l3-3 3 3"/>'),
  pista: svg('<path d="M9.5 18h5M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.5 1.1 1.3 1.1 2.2h5c0-.9.4-1.7 1.1-2.2A6 6 0 0 0 12 3z"/>'),
  pasar: svg('<path d="M5 5l8 7-8 7V5zM18 5v14"/>'),
  lapiz: svg('<path d="M4 20l1-4.500L16.500 4a2.100 2.100 0 0 1 3 0l.5.5a2.100 2.100 0 0 1 0 3L8.500 19z"/><path d="M14.500 6l3.500 3.500"/>'),
  quiza: svg('<path d="M8.2 9a3.9 3.9 0 1 1 5.900 3.400c-1.300.8-2.100 1.500-2.100 3"/><path d="M12 19h.01" stroke-width="3"/>'),
  tachar: svg('<path d="M6.5 19.5L12 4.5l5.5 15M3 13.5h18"/>'),
  girar: svg('<path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 3v5h-5"/>'),
  ver: svg('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>'),
  borde: svg('<path d="M4 4h16v16H4z"/><path d="M9 9h6v6H9z" stroke-dasharray="2 2.4"/>'),
  fallos: svg('<path d="M4 7l2 2 3.5-4M4 16l2 2 3.5-4M13 7h7M13 16h7"/>'),
  goma: svg('<path d="M8.2 19.500L3.800 15.100a1.600 1.600 0 0 1 0-2.300l8.500-8.500a1.600 1.600 0 0 1 2.300 0l5.100 5.100a1.600 1.600 0 0 1 0 2.300l-7.800 7.800z"/><path d="M8 8.600l7.400 7.400M8 19.500h12"/>'),
  rehacer: svg('<path d="M15 14l4.500-4.500L15 5"/><path d="M19.500 9.500H10a5.500 5.500 0 0 0 0 11h3"/>'),
  ayudas: svg('<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="3.400"/><path d="M6 6l3.600 3.600M18 6l-3.600 3.600M6 18l3.600-3.600M18 18l-3.600-3.600"/>'),
  lineas: svg('<path d="M4 9.500h16v5H4zM9.300 9.500v5M14.700 9.500v5M4 5h16M4 19h16"/>'),
  pausa: svg('<path d="M8.5 6v12M15.5 6v12" stroke-width="3.4"/>'),
  seguir: svg('<path d="M8 5.5l10.5 6.5L8 18.5z" fill="currentColor"/>'),
  escuchar: svg('<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>'),
};

export const gbar = (...btns) => h('div', { class: 'gbar' }, ...btns.filter(Boolean));
// icon: nombre en BI. Con dibujo, el texto va debajo; sin él (por ejemplo, «Enviar»), el botón es solo texto
export const gbtn = (label, fn, cls = 'ghost', icon = null) => {
  const b = h('button', { class: `btn small ${cls}${icon ? ' wic' : ''}`, type: 'button', html: icon ? BI[icon] : null }, icon ? h('span', {}, label) : label);
  tap(b, fn); return b;
};
// Qué hacer con todo lo que se ha puesto con «Quizá», de una vez. Va encima de una esquina: al salir no mueve nada de su sitio
export const dudosas = (valen, quitar) => { const b = (t, f) => { const x = h('button', { type: 'button' }, t); tap(x, f, 120); return x; }; return h('div', { class: 'dudosas', hidden: true, role: 'group', 'aria-label': 'Las dudosas' }, h('span', {}, 'Dudosas:'), b('Valen', valen), b('Quitar', quitar)); };
// Los del Tablero de palabras, más bajos y en una rejilla de cinco
export const mtool = (label, fn, icon) => { const b = h('button', { class: 'mtool', type: 'button', html: BI[icon] }, h('span', {}, label)); if (fn) tap(b, fn); return b; };
export const setLab = (b, t) => { const s = b.querySelector('span'); if (s.textContent !== t) s.textContent = t; };

// Un toque: one(). Mantener pulsado medio segundo: all()
const HOLD = 500;
let quick = 0, quickAt = 0, told = false; // tras varios toques seguidos se recuerda, una vez, que se puede mantener pulsado
export function holdTap(el, one, all, gap = 60) {
  let timer = 0, held = false;
  const stop = () => { clearTimeout(timer); el.classList.remove('holding'); };
  el.addEventListener('pointerdown', (e) => {
    stop(); held = false;
    if (e.button > 0 || el.disabled) return;
    el.classList.add('holding');
    timer = setTimeout(() => { stop(); if (!el.isConnected || el.disabled) return; held = told = true; touch(); all(); }, HOLD);
  });
  for (const t of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(t, stop);
  el.addEventListener('contextmenu', (e) => e.preventDefault());
  // El «click» que llega al soltar después de mantener pulsado no es un toque
  el.addEventListener('click', (e) => { if (held) { held = false; e.stopImmediatePropagation(); } }, true);
  return tap(el, () => {
    const t = Date.now(); quick = t - quickAt < 900 ? quick + 1 : 1; quickAt = t;
    if (!told && quick === 4) { told = true; toast('Si mantienes pulsado «Borrar», se quita todo de una vez.', 3200); }
    one();
  }, gap);
}

// one: quita lo último puesto. all: quita todo lo que no se ha enviado.
// ask: en los tableros en los que se tarda en poner las cosas, texto de la pregunta antes de quitarlo todo
export function borrar(one, all, { ask = null, tool = false } = {}) {
  const b = tool ? mtool('Borrar', null, 'borrar') : h('button', { class: 'btn small ghost wic', type: 'button', html: BI.borrar }, h('span', {}, 'Borrar'));
  return holdTap(b, one, ask ? () => askAll(ask, all) : all);
}
function askAll(text, all) {
  const yes = h('button', { class: 'btn', type: 'button' }, 'Quitarlo todo'), no = h('button', { class: 'btn ghost mt', type: 'button', 'data-back': true }, 'Dejarlo como está');
  // La hoja sale con el dedo aún apoyado: el toque al soltarlo no cuenta
  const t0 = Date.now(), act = (b, f) => tap(b, () => { if (Date.now() - t0 > 400) { hideSheet(); f(); } });
  act(yes, all); act(no, () => {});
  openSheet(h('div', { class: 'in' }, h('h3', {}, '¿Quitarlo todo?'), h('p', { class: 'ex' }, text), yes, no));
}

// fn: acaba la partida y enseña el resultado. ready(): ya no queda nada por hacer (meta conseguida), así que no se pregunta
// sigue: en los juegos por rondas, si quedan más, se llama «Siguiente» y pasa a la que viene
export function terminar(fn, { ready = () => false, tool = false, sigue = false } = {}) {
  let timer = 0; const lab = sigue ? 'Siguiente' : 'Terminar';
  const calm = () => { clearTimeout(timer); timer = 0; b.classList.remove('ask'); setLab(b, lab); };
  const press = () => {
    if (timer || ready()) { calm(); fn(); return; }
    b.classList.add('ask'); setLab(b, '¿Seguro?');
    toast(`Toca «¿Seguro?» para ${sigue ? 'dejar esta ronda y pasar a la siguiente' : 'acabar la partida y ver el resultado'}.`, 3000);
    timer = setTimeout(calm, 3500);
  };
  const b = tool ? mtool('Terminar', press, 'terminar') : gbtn(lab, press, 'ghost', sigue ? 'pasar' : 'terminar');
  return b;
}
