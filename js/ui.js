// Ayudas de interfaz
import { settings } from './store.js';
import { esc } from './util.js';
import { touch, pop, wiggle, burst, anim } from './anim.js';
import { efecto } from './efectos.js';

export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'text') el.textContent = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'style' && typeof v === 'object') { for (const [sk, sv] of Object.entries(v)) { if (sk.startsWith('--')) el.style.setProperty(sk, sv); else el.style[sk] = sv; } }
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(String(c)));
  return el;
}
export const $ = (s, r = document) => r.querySelector(s);

// Nombre de la app. Siempre en Fraunces: es el logotipo
export const wordmark = (cls = '') => h('div', { class: ('wordmark ' + cls).trim() }, 'NurIA');

// El icono de la app en vector, con el color de la paleta elegida
const star8 = (r, k = 0.7071) => Array.from({ length: 16 }, (_, i) => { const a = (Math.PI / 8) * i, q = i % 2 ? r * k / Math.cos(Math.PI / 8) * 1.0 : r; return `${(50 + q * Math.sin(a)).toFixed(2)},${(50 - q * Math.cos(a)).toFixed(2)}`; }).join(' ');
export const brandmark = (size, cls = 'brandmark') => h('span', { class: cls, 'aria-hidden': 'true', style: { width: size + 'px', height: size + 'px' }, html: `<svg viewBox="0 0 100 100" focusable="false"><rect width="100" height="100" fill="var(--fill)"/><polygon points="${star8(34)}" fill="#F7F2E7"/><polygon points="${star8(28)}" fill="none" stroke="var(--fill)" stroke-width="1.6"/><polygon points="${star8(17)}" fill="#EAD6A6"/><circle cx="50" cy="50" r="6" fill="var(--gold-fill)"/></svg>` });

// Toque protegido: evita dobles toques accidentales
const noScroll = (el) => { for (let x = el; x && !x.classList.contains('stage'); x = x.parentElement) if (getComputedStyle(x).touchAction === 'none') return true; return false; };
export function tap(el, fn, gap = 350) {
  let last = 0, seen = 0, saved = 0;
  // Justo después de soltar una pieza con impulso, Chrome se come el toque siguiente (cree que es para frenar un desplazamiento).
  // En lo que se arrastra (touch-action: none) no hay desplazamiento que frenar: si el toque no llega, se da por bueno.
  let down = null;
  el.addEventListener('pointerdown', (e) => { down = e.pointerType === 'touch' ? { x: e.clientX, y: e.clientY, t: Date.now() } : null; });
  el.addEventListener('pointerup', (e) => {
    const d = down; down = null;
    if (!d || Date.now() - d.t > 500 || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 8) return;
    setTimeout(() => { if (seen < d.t && el.isConnected && !el.disabled && noScroll(el)) { saved = Date.now(); el.click(); } }, 120);
  });
  el.addEventListener('click', (e) => {
    const t = seen = Date.now();
    if (t - last < gap || (e.isTrusted && t - saved < 400)) return;
    last = t;
    if (el.closest('.stage') && !el.closest('.stage.snd')) touch(); // golpecito o vibración, si están activados
    fn(e);
  });
  return el;
}

// Imagen con alternativa: si la miniatura no carga se prueba el original, y si tampoco, un recuadro con el título
export function img(item, cls = '') {
  if (!item || !item.img) return h('div', { class: 'ph ' + cls }, item ? item.label : '');
  const ph = () => h('div', { class: 'ph ' + cls }, item.label);
  // foco: hacia dónde se recorta cuando no cabe entera. En los retratos, la cara (tools/data/betis.py)
  const el = h('img', { src: item.img, alt: item.alt || item.label, class: cls, loading: 'eager', decoding: 'async', referrerpolicy: 'no-referrer', style: item.foco ? { objectPosition: item.foco } : null });
  let tried = false;
  el.addEventListener('error', () => {
    if (item.orig && !tried) { tried = true; el.src = item.orig; return; }
    el.replaceWith(ph());
  });
  return el;
}
const cssUrl = (u) => `url("${u.replace(/"/g, '%22')}")`;
export function bgImage(el, item) {
  el.style.backgroundImage = cssUrl(item.img);
  if (item.orig) {
    const probe = new Image();
    probe.referrerPolicy = 'no-referrer';
    probe.onerror = () => { el.style.backgroundImage = cssUrl(item.orig); };
    probe.src = item.img;
  }
}

// ¿Pantalla ancha? La misma condición que css/ancho.css: ordenador o tableta tumbada; un móvil, ni tumbado
export const ancha = () => matchMedia('(min-width:760px) and (min-height:521px) and (min-aspect-ratio:1/1)').matches;
// Los textos de los juegos están escritos para el móvil: los mandos, debajo del tablero, y ampliar con dos dedos. En pantalla
// ancha van al lado y, con ratón, se amplía con la rueda: aquí(texto) lo dice como es. Un texto que se queda vacío no se enseña
const AL_LADO = [['oca una ficha de abajo', 'oca una de tus fichas'], ['a la definición de abajo', 'a la definición'], ['Elige un color abajo', 'Elige un color'],
  ['vale abajo y también', 'vale antes de colocarla y también'], ['fuera, abajo. Arrástralas hacia arriba hasta su sitio', 'fuera, al lado. Arrástralas hasta su sitio'], ['Hacia los lados, la bandeja se desliza', 'La bandeja se desliza hacia abajo'],
  ['devolverla abajo', 'devolverla a la bandeja'], ['piezas desde abajo', 'piezas'], ['El recuadro de arriba', 'El recuadro grande'], ['Arriba está el encargo', 'Al lado está el encargo'], ['Arriba ves', 'Al lado ves'],
  ['Arriba puedes cambiar', 'También puedes cambiar'], ['el máximo: arriba pone', 'el máximo: también se dice']];
const CON_RATON = [['un toque pinta la casilla', 'un clic pinta la casilla'], ['Arrastra el dedo para marcar varias', 'Arrastra el ratón para marcar varias'], ['Si dejas el dedo quieto en una casilla, sale la cruz.', 'El botón derecho pone la cruz directamente.'], ['Tócalo otra vez para cambiarlo por', 'Púlsalo otra vez para cambiarlo por'],
  ['mantenla pulsada o usa «Tachar»', 'púlsala con el botón derecho o usa «Tachar»'], ['on dos dedos', 'on la rueda del ratón'], [', y con uno moverlo', ', y moverlo arrastrando'], ['Pasa el dedo de', 'Arrastra el ratón de'], ['pasa el dedo de', 'arrastra el ratón de'], ['pasa el dedo por', 'arrastra el ratón por'],
  ['desliza el dedo', 'arrastra el ratón'], ['Desliza el dedo hacia un lado', 'Usa las flechas del teclado o arrastra el ratón hacia un lado'], ['arrastra el dedo', 'arrastra el ratón'], ['Mientras la arrastras, también gira si tocas la pantalla con otro dedo.', '']];
export const adapta = (t) => !ancha() ? t : [...AL_LADO, ...(matchMedia('(hover:hover) and (pointer:fine)').matches ? CON_RATON : [])].reduce((x, [a, b]) => x.replace(a, b), t);

// Caja que ocupa el alto libre de la pantalla del reto: el tablero de dentro crece o se encoge
// para caber sin que haya que desplazar la pantalla. ar = ancho / alto del tablero.
// max (opcional): ancho máximo del tablero en píxeles, para que no crezca de más en pantallas grandes.
export function fit(board, ar = 1, min = 180, max = 0) {
  const st = { '--ar': String(ar), '--fmin': min + 'px' };
  if (max) st['--fmax'] = max + 'px';
  const caja = h('div', { class: 'fit', style: st }, board);
  // En pantalla ancha (css/ancho.css) el tablero va a la izquierda y lo demás, a su lado. Para centrar el conjunto, la pantalla
  // del reto tiene que saber qué forma tiene su tablero, que en algunos juegos cambia al cargar la imagen
  const avisa = () => { let p = caja.parentElement; if (p && p.matches('.du-w-hold')) p = p.parentElement; if (p) p.style.setProperty('--forma', caja.style.getPropertyValue('--ar')); };
  queueMicrotask(avisa);
  if (typeof MutationObserver === 'function') new MutationObserver(avisa).observe(caja, { attributes: true, attributeFilter: ['style'] });
  return caja;
}

// Pregunta o tarea del reto, siempre a la vista
export function instr(el, text, sub) {
  el.append(h('div', { class: 'instr' }, text, sub ? h('small', {}, sub) : null));
}
// Título del reto. Cómo se juega se lee antes de empezar o en el botón «?» (howCard en main.js y ayuda.js), así que durante
// la partida todo el sitio es para el juego y text, el resumen de las reglas, no se pinta. keep deja a la vista el título
// (cuando dice qué hay que hacer esta vez) e info, un dato de la partida. Devuelve true mientras no se hayan ocultado las
// instrucciones de este juego: el Tablero lo usa para enseñar además su leyenda.
let learning = true;
export const setLearning = (v) => { learning = v; };
export function rules(el, title, text, { keep = false, info = null } = {}) {
  if (keep) instr(el, title, info);
  else if (info) el.append(h('div', { class: 'instr info' }, info));
  return learning;
}

// Lista de opciones. onPick(index) devuelve true si es correcta.
// Si settings.confirm está activo, el primer toque selecciona y aparece «Enviar».
export function options(el, labels, onPick, { cols = 1, render, wrap: around } = {}) {
  const s = settings();
  const wrap = h('div', { class: 'opts' + (cols > 1 ? ' c' + cols : '') });
  const btns = labels.map((lab, i) => {
    const b = render ? render(lab, i) : h('button', { class: 'opt', type: 'button' }, lab);
    tap(b, () => choose(i));
    wrap.append(b); return b;
  });
  let locked = false, sel = -1, confirmBtn = null;
  function choose(i) {
    if (locked) return;
    if (s.confirm) {
      sel = i; btns.forEach((b, j) => b.classList.toggle('sel', j === i));
      if (!confirmBtn) {
        confirmBtn = h('button', { class: 'btn mt', type: 'button' }, 'Enviar');
        tap(confirmBtn, () => { if (sel >= 0) commit(sel); });
        el.append(confirmBtn);
      }
      return;
    }
    commit(i);
  }
  function commit(i) {
    locked = true; if (confirmBtn) confirmBtn.remove();
    onPick(i, btns);
  }
  el.append(around ? around(wrap) : wrap);
  return { btns, wrap, lock() { locked = true; } };
}
export function markAnswer(btns, chosen, correct) {
  btns.forEach((b, j) => {
    b.classList.remove('sel');
    if (j === correct) b.classList.add('ok');
    else if (j === chosen) b.classList.add('bad');
    else b.classList.add('dim');
  });
  if (chosen === correct) { pop(btns[correct], { to: 1.04 }); burst(btns[correct]); }
  else { wiggle(btns[chosen]); if (btns[correct]) pop(btns[correct], { to: 1.04, delay: 260 }); }
}

// Fase de memorización: sin cuenta atrás. Por defecto la persona decide cuándo seguir;
// en modo «automático» se pasa sola al cabo de un rato, sin barra ni aviso que meta prisa.
export function memorize(el, ms, onEnd, label = 'Ya lo tengo') {
  const s = settings();
  const box = h('div', { class: 'memo-actions' });
  let done = false, t;
  const end = () => { if (done) return; done = true; clearTimeout(t); box.remove(); onEnd(); };
  if (s.memTime === 'auto') t = setTimeout(end, Math.round(ms * 1.4));
  const b = h('button', { class: 'btn sec', type: 'button' }, label);
  tap(b, end);
  box.append(b);
  el.append(box);
  return { cancel() { done = true; clearTimeout(t); } };
}

export function toast(msg, ms = 2600) {
  const t = $('#toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(toast._t); toast._t = setTimeout(() => { t.hidden = true; }, ms);
}
// Al pasar a otra pantalla del mismo juego, el aviso de la anterior sobra
export const sinToast = () => { $('#toast').hidden = true; };

// Hojas inferiores. Las «modales» oscurecen el fondo y se cierran tocándolo (como en una app);
// la del resultado de un reto deja ver la respuesta marcada.
export function openSheet(box, { modal = true } = {}) {
  const sh = $('#sheet');
  sh.innerHTML = '';
  sh.classList.toggle('modal', !!modal);
  sh.append(box); sh.hidden = false;
  // Tocar fuera de una hoja modal la cierra (como si se pulsara su botón de cancelar)
  sh.onclick = (e) => { if (e.target !== sh || !sh.classList.contains('modal')) return; const b = sh.querySelector('[data-back]'); if (b) b.click(); else hideSheet(); };
  return sh;
}
// ¿Hay algo encima que se ha abierto a propósito? Una hoja modal o el panel del altavoz (boton-sonido.js): el reloj y los turnos esperan
export const tapada = () => { const sh = $('#sheet'); return (!!sh && !sh.hidden && sh.classList.contains('modal')) || !!$('.son-velo'); };
export function hideSheet() {
  const sh = $('#sheet'); sh.hidden = true; sh.innerHTML = ''; sh.classList.remove('modal');
  const v = document.querySelector('.view.has-sheet'); if (v) v.classList.remove('has-sheet');
}

// Hoja inferior de resultado
// otro: { texto, fn }, un segundo botón más discreto
export function feedback({ good, title, text, item, button = 'Continuar', otro = null }, onNext) {
  efecto(good ? 'bien' : 'regular');
  const fig = item && item.img ? h('div', { class: 'exfig' }, img(item), h('div', {}, h('b', {}, item.label), item.caption ? h('div', { class: 'muted' }, item.caption) : null)) : null;
  const btn = h('button', { class: 'btn', type: 'button', 'data-back': true }, button);
  const b2 = otro ? h('button', { class: 'btn sec', type: 'button' }, otro.texto) : null; if (b2) tap(b2, () => { hideSheet(); otro.fn(); });
  const box = h('div', { class: 'in' + (good ? '' : ' bad'), role: 'dialog', 'aria-live': 'assertive' },
    h('h3', {}, h('span', { class: 'ic', html: good ? ICON.check : ICON.dot }), title),
    text ? h('div', { class: 'ex', html: text }) : null,
    fig, btn, b2);
  // El reto se queda como está y, debajo, se deja sitio para poder verlo entero desplazando
  const view = document.querySelector('.view.play');
  const stage = view && view.querySelector('.stage');
  if (stage) stage.style.flex = `0 0 ${stage.offsetHeight}px`;
  const sh = openSheet(box, { modal: false });
  if (view) { view.style.setProperty('--sheet', box.offsetHeight + 'px'); view.classList.add('has-sheet'); }
  tap(btn, () => { hideSheet(); onNext(); });
  setTimeout(() => btn.focus({ preventScroll: true }), 50);
  return sh;
}

export const ICON = {
  check: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  dot: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M12 7v6M12 17h.01"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
  chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M5 20V11M12 20V5M19 20v-7"/></svg>',
  chev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 5.5L16 12l-6.5 6.5"/></svg>',
  pause: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>',
};
export function iconBtn(icon, label, onClick, showLabel = false) {
  const b = h('button', { class: 'iconbtn', type: 'button', 'aria-label': label, html: icon + (showLabel ? `<span>${esc(label)}</span>` : '') });
  tap(b, onClick);
  return b;
}
