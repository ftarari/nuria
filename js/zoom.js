// Ampliar con dos dedos los tableros de casillas pequeñas.
// Se usa al montar el juego: fit(zoomable(tablero, opciones), …). El juego no se entera: sigue recibiendo sus toques, y las
// posiciones que salen de getBoundingClientRect o elementFromPoint son las buenas con el tablero ampliado.
import { h, tap, ancha } from './ui.js';

const MAX = 3.2;   // ampliación máxima, si el juego no pide otra
const SLOP = 9;    // píxeles a partir de los que un dedo «arrastra»
const OUT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 4v5.5H4M14.5 4v5.5H20M9.5 20v-5.5H4M14.5 20v-5.5H20"/></svg>';

// board: el tablero. Opciones:
//  panes: si el tablero son varias ventanas que se amplían a la vez (las dos imágenes de «Las diferencias»), sus cajas;
//         dentro de cada una se amplía el primer hijo.
//  pan(e): si con un dedo se puede mover el tablero ampliado (true por defecto). En los juegos en los que el dedo dibuja
//          o arrastra piezas hay que devolver false, y entonces se mueve con dos dedos.
//  max: hasta cuánto se amplía. Más de lo normal donde hay que mirar detalles muy pequeños.
//  onZoom(k): al soltar los dedos, por si hay que volver a dibujar con más detalle.
//  dentro(): { x, y, w, h } de lo que se mira, si no ocupa todo el tablero (una imagen en medio de la pantalla). Al ampliar solo se
//          llega hasta sus bordes, y mientras no llena la pantalla se queda centrada.
export function zoomable(board, { panes = null, pan = () => true, onZoom = null, max = MAX, dentro = null } = {}) {
  const wins = panes || null;
  const box = h('div', { class: 'zoomer' + (wins ? ' multi' : '') }, board);
  const out = h('button', { class: 'zoomout', type: 'button', 'aria-label': 'Ver el tablero entero', html: OUT });
  out.hidden = true;
  box.append(out);
  const layers = () => (wins ? wins.map((w) => w.firstElementChild) : [board]);
  const win = () => (wins ? wins[0] : box);
  let k = 1, x = 0, y = 0;
  const pts = new Map();        // dedos apoyados: id -> { x, y, x0, y0, target }
  let pinch = null, drag = null, eat = 0;

  // Hasta dónde se mueve el tablero, a lo ancho o a lo alto. o y c: dónde empieza lo que se mira y cuánto mide; w: la ventana
  const tope = (v, o, c, w) => {
    if (c * k >= w) return Math.min(-o * k, Math.max(w - (o + c) * k, v));
    const m = o + c / 2; // cabe entero: va pasando de su sitio al centro de la ventana según crece
    return m + (w / 2 - m) * (k - 1) / (w / c - 1) - m * k;
  };
  const paint = () => {
    const w = win().clientWidth, hh = win().clientHeight, d = (dentro && dentro()) || { x: 0, y: 0, w, h: hh };
    k = Math.min(max, Math.max(1, k));
    x = tope(x, d.x, d.w, w); y = tope(y, d.y, d.h, hh);
    const on = k > 1.01;
    if (!on) { k = 1; x = y = 0; }
    for (const e of layers()) { e.style.transformOrigin = '0 0'; e.style.transform = on ? `translate(${x}px,${y}px) scale(${k})` : ''; }
    box.classList.toggle('on', on); box.dataset.k = String(k);
    out.hidden = !on;
  };
  // Caja de la ventana en la que está el dedo (con varias ventanas, cada una cuenta desde su esquina)
  const originOf = (e) => ((wins && wins.find((w) => w.contains(e.target))) || win()).getBoundingClientRect();
  const mid = () => { const [a, b] = [...pts.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)) }; };
  const stop = (e) => { e.stopPropagation(); if (e.cancelable) e.preventDefault(); };
  // El juego ya había visto bajar el dedo: se le avisa de que ese toque no cuenta
  const forget = (p, id) => { const ev = new PointerEvent('pointercancel', { bubbles: true, pointerId: id, pointerType: 'touch', clientX: p.x, clientY: p.y }); ev.zoomer = true; p.target.dispatchEvent(ev); };
  const settle = () => { if (onZoom) onZoom(k); };

  box.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.zoomout')) return;
    if (e.isPrimary) { pts.clear(); pinch = drag = null; } // por si se perdió algún «arriba»
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, target: e.target });
    if (pts.size === 2) {
      for (const [id, p] of pts) if (id !== e.pointerId) forget(p, id);
      const m = mid(), r = originOf(e);
      pinch = { d: m.d, k, px: (m.x - r.left - x) / k, py: (m.y - r.top - y) / k, l: r.left, t: r.top };
      drag = null; stop(e);
    } else if (pts.size > 2) stop(e);
    else if (k > 1 && pan(e)) drag = { id: e.pointerId, on: false, x, y };
  }, true);
  box.addEventListener('pointermove', (e) => {
    if (e.zoomer) return;
    const p = pts.get(e.pointerId); if (!p) return;
    p.x = e.clientX; p.y = e.clientY;
    if (pinch) {
      stop(e);
      if (pts.size < 2) return;
      const m = mid();
      k = Math.min(max, Math.max(1, pinch.k * m.d / pinch.d));
      x = m.x - pinch.l - pinch.px * k; y = m.y - pinch.t - pinch.py * k;
      paint();
      return;
    }
    if (!drag || drag.id !== e.pointerId) return;
    if (!drag.on && Math.hypot(p.x - p.x0, p.y - p.y0) > SLOP) { drag.on = true; forget(p, e.pointerId); try { box.setPointerCapture(e.pointerId); } catch (err) { /* sin captura */ } }
    if (drag.on) { stop(e); x = drag.x + p.x - p.x0; y = drag.y + p.y - p.y0; paint(); }
  }, true);
  const up = (e) => {
    if (e.zoomer) return;
    if (!pts.delete(e.pointerId)) return;
    if (pinch) { stop(e); eat = Date.now(); if (!pts.size) { pinch = null; settle(); } }
    else if (drag && drag.id === e.pointerId) { if (drag.on) { stop(e); eat = Date.now(); settle(); } drag = null; }
  };
  box.addEventListener('pointerup', up, true);
  box.addEventListener('pointercancel', up, true);
  box.addEventListener('click', (e) => { if (Date.now() - eat < 350 && !e.target.closest('.zoomout')) stop(e); }, true);
  // Ratón o panel táctil del ordenador: Ctrl + rueda (es lo que envía el gesto de pellizcar). En pantalla ancha basta la rueda
  // sola, salvo que la pantalla del reto sea más larga de lo que cabe y la rueda haga falta para desplazarla. Fuera de una pantalla
  // así (el visor del museo, la imagen del artículo) no hay nada que desplazar
  const cabe = () => { const v = box.closest('.view'); return !v || (ancha() && v.scrollHeight <= v.clientHeight + 1); };
  box.addEventListener('wheel', (e) => {
    if (!e.ctrlKey && !cabe()) return;
    e.preventDefault();
    const r = originOf(e), k0 = k; k = Math.min(max, Math.max(1, k * Math.exp(-e.deltaY / 180)));
    x = e.clientX - r.left - (e.clientX - r.left - x) * k / k0; y = e.clientY - r.top - (e.clientY - r.top - y) * k / k0;
    paint(); settle();
  }, { passive: false });
  // En iPhone, que el gesto no amplíe además la página
  box.addEventListener('gesturestart', (e) => e.preventDefault());
  tap(out, () => {
    for (const l of layers()) { l.style.transition = 'transform .22s ease'; setTimeout(() => { l.style.transition = ''; }, 260); }
    k = 1; paint(); settle();
  }, 100);
  // Ver el tablero entero otra vez (al terminar la partida)
  box.reset = () => { if (k > 1) { k = 1; paint(); settle(); } };
  // Con el tablero ampliado, lo mueve lo justo para que se vea la casilla e
  box.reveal = (e) => {
    if (k <= 1 || !e) return;
    const r = win().getBoundingClientRect(), b = e.getBoundingClientRect(), m = 8;
    const by = (a0, a1, w0, w1) => (a0 < w0 + m ? w0 + m - a0 : a1 > w1 - m ? w1 - m - a1 : 0);
    const dx = by(b.left, b.right, r.left, r.right), dy = by(b.top, b.bottom, r.top, r.bottom);
    if (dx || dy) { x += dx; y += dy; paint(); }
  };
  // Amplía a z con el punto (px, py) del tablero, en píxeles sin ampliar, en el centro de la ventana
  box.ir = (z, px, py) => {
    for (const l of layers()) { l.style.transition = 'transform .3s ease'; setTimeout(() => { l.style.transition = ''; settle(); }, 330); }
    k = z; x = win().clientWidth / 2 - px * z; y = win().clientHeight / 2 - py * z; paint();
  };
  // Desplaza el tablero ampliado (al llevar una pieza hasta el borde de la ventana)
  box.corre = (dx, dy) => { if (k > 1 && (dx || dy)) { x += dx; y += dy; paint(); } };
  return box;
}
