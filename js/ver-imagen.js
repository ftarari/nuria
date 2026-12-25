// Una imagen a pantalla completa, para verla de cerca: la del artículo del día (js/articulos.js).
// Se amplía con dos dedos, tocando dos veces o con la rueda del ratón. Va en la hoja de siempre (#sheet), así que el gesto de volver
// del móvil la cierra. Los estilos, en css/articulos.css (.vim).
import { h, tap, ICON, openSheet, hideSheet } from './ui.js';
import { zoomable } from './zoom.js';

const MAX = 6;         // hasta cuánto se amplía
const DE_UN_TOQUE = 2.6; // lo que se amplía al tocar dos veces
const FINA = 1920;     // ancho de la imagen con más detalle. Wikimedia solo sirve unos anchos fijos: 960, 1280, 1920, 3840
const TOPE = 8e6;      // un original que pese más no se descarga

// La misma imagen con más detalle, para cuando se amplía. No se guarda: sin conexión se sigue viendo la de siempre.
// «#directo»: sw.js no interviene, y así no se queda para siempre en el móvil. Devuelve null si no la hay
async function fina(it, signal) {
  const pide = (u) => fetch(u + '#directo', { mode: 'cors', credentials: 'omit', referrerPolicy: 'no-referrer', signal });
  const u = it.img.replace(/\/\d+px-([^/]*)$/, `/${FINA}px-$1`);
  if (u === it.img) return null;
  let r = await pide(u);
  // El original mide menos que eso: vale él mismo
  if ((r.status === 400 || r.status === 404) && it.orig) {
    r = await pide(it.orig);
    if (!(+r.headers.get('content-length') < TOPE)) { if (r.body) r.body.cancel(); return null; }
  }
  if (!r.ok) return null;
  const im = h('img', { class: 'vim-foto', alt: '', draggable: 'false' }), local = URL.createObjectURL(await r.blob());
  im.src = local;
  try { await im.decode(); } finally { URL.revokeObjectURL(local); }
  return im;
}

// it: { img, orig, label, caption }. forma: ancho / alto, si ya se sabe. Devuelve la caja que se amplía
export function verImagen(it, { forma = 1 } = {}) {
  const im = h('img', { class: 'vim-foto', alt: it.caption || it.label, decoding: 'async', referrerpolicy: 'no-referrer', draggable: 'false' });
  const hoja = h('div', { class: 'vim-hoja' }, im);
  const corta = new AbortController();
  let pedida = false;
  const mejora = async () => {
    if (pedida || !im.naturalWidth) return;
    pedida = true;
    try {
      const mas = await fina(it, corta.signal);
      if (mas && hoja.isConnected && mas.naturalWidth > im.naturalWidth) hoja.append(mas); // encima de la otra: cambiarla cortaría el gesto
    } catch (e) { pedida = false; } // sin conexión o cerrada: se vuelve a intentar al ampliar otra vez
  };
  const zoom = zoomable(hoja, {
    max: MAX, onZoom: (k) => { if (k > 1.15) mejora(); },
    dentro: () => { // sin ampliar. No con offsetLeft, que redondea y al ampliar se nota en los bordes
      const a = hoja.getBoundingClientRect(), b = im.getBoundingClientRect(), e = a.width / hoja.clientWidth || 1;
      return { x: (b.left - a.left) / e, y: (b.top - a.top) / e, w: b.width / e, h: b.height / e };
    },
  });
  const entera = zoom.querySelector('.zoomout');
  entera.setAttribute('aria-label', 'Ver la imagen entera');

  const x = h('button', { class: 'vim-cierra', type: 'button', 'data-back': true, 'aria-label': 'Cerrar', html: ICON.close });
  const pie = h('div', { class: 'vim-pie' }, h('p', {}, it.caption || it.label),
    h('small', {}, matchMedia('(hover:hover) and (pointer:fine)').matches ? 'Se amplía con la rueda del ratón o con doble clic.' : 'Se amplía con dos dedos o tocando dos veces.'));
  const visor = h('div', { class: 'vim', role: 'dialog', 'aria-modal': 'true', 'aria-label': it.label, tabindex: '-1', style: { '--r': String(forma) } }, zoom, pie, x);

  im.onload = () => visor.style.setProperty('--r', (im.naturalWidth / im.naturalHeight).toFixed(4));
  let otra = !!it.orig;
  im.onerror = () => {
    if (otra) { otra = false; im.src = it.orig; return; }
    zoom.reset(); visor.classList.add('sin'); im.remove(); hoja.append(h('p', { class: 'vim-falta' }, 'La imagen no se ha podido traer. Hace falta conexión la primera vez.'));
  };
  im.src = it.img;

  // Dos toques seguidos en el mismo sitio: la acercan por ahí o la vuelven a poner entera
  let antes = { t: -1e3, x: 0, y: 0 };
  hoja.addEventListener('click', (e) => {
    const a = antes, t = e.timeStamp; // cuándo se tocó, no cuándo se atiende: en un móvil lento no es lo mismo
    antes = { t, x: e.clientX, y: e.clientY };
    if (t - a.t > 350 || Math.hypot(e.clientX - a.x, e.clientY - a.y) > 32) return;
    antes.t = -1e3;
    if (!entera.hidden) { entera.click(); return; }
    const r = zoom.getBoundingClientRect();
    zoom.ir(DE_UN_TOQUE, e.clientX - r.left, e.clientY - r.top);
  });

  // Solo se cierra con la ✕, con Esc o con el gesto de volver: un toque fuera de la imagen no la quita sin querer
  const mide = () => visor.style.setProperty('--pie', pie.offsetHeight + 'px');
  let ancho = innerWidth;
  const gira = () => { if (!visor.isConnected) { suelta(); return; } if (innerWidth !== ancho) { ancho = innerWidth; zoom.reset(); } mide(); };
  const suelta = () => { corta.abort(); removeEventListener('resize', gira); };
  const cierra = () => { suelta(); hideSheet(); };
  tap(x, cierra);
  visor.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); cierra(); } });
  openSheet(visor); mide();
  addEventListener('resize', gira);
  visor.focus({ preventScroll: true });
  return zoom;
}

// Quien intenta ampliar la imagen en la propia página, con dos dedos: se abre a pantalla completa y el mismo gesto la va ampliando.
// abre() devuelve la caja que se amplía. Con un dedo, la página se desplaza como siempre
export function conPellizco(el, abre) {
  const dedos = new Map(); // los que están apoyados en la imagen: id -> su último evento
  let hoja = null;
  const pasa = (tipo, e) => hoja.dispatchEvent(new PointerEvent(tipo, { bubbles: true, cancelable: true, pointerId: e.pointerId, pointerType: e.pointerType, isPrimary: e.isPrimary, clientX: e.clientX, clientY: e.clientY }));
  // Que con dos dedos el navegador no desplace ni amplíe la página
  const quieta = (e) => { if (e.targetTouches.length > 1 && e.cancelable) e.preventDefault(); };
  el.addEventListener('touchstart', quieta, { passive: false });
  el.addEventListener('touchmove', quieta, { passive: false });
  el.addEventListener('gesturestart', (e) => e.preventDefault());
  el.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'touch') return;
    if (e.isPrimary) { dedos.clear(); hoja = null; }
    dedos.set(e.pointerId, e);
    if (hoja) pasa('pointerdown', e);
    else if (dedos.size === 2) { hoja = abre().querySelector('.vim-hoja'); for (const d of dedos.values()) pasa('pointerdown', d); }
  });
  el.addEventListener('pointermove', (e) => { if (!dedos.has(e.pointerId)) return; dedos.set(e.pointerId, e); if (hoja) pasa('pointermove', e); });
  const fuera = (e) => { if (!dedos.delete(e.pointerId)) return; if (hoja) pasa(e.type, e); if (!dedos.size) hoja = null; };
  el.addEventListener('pointerup', fuera);
  el.addEventListener('pointercancel', fuera);
}
