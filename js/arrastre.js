// Llevar una ficha de la bandeja (un número, un dibujo, una persona) hasta su casilla, con el dedo o con el ratón. Es otra forma de hacer lo
// mismo: los toques de siempre siguen valiendo. Mientras se lleva, la ficha va un poco por encima del dedo, para que se vea dónde cae.
import { ghost, touch } from './anim.js';

const SLOP = 8; // hasta aquí, un toque; a partir de aquí, se lleva
// el: la ficha. Opciones:
//  que(): si ahora se puede llevar (por defecto, siempre)
//  copia(): lo que se ve volar (por defecto, la ficha)
//  donde(e): de lo que hay debajo (un elemento), la casilla en la que caería, o null si ahí no vale
//  suelta(casilla, e): se ha soltado en esa casilla, o fuera de todas (null)
//  coge(): al empezar a llevarla · fin(): al dejar de llevarla, caiga donde caiga · zoom: el tablero ampliable (zoom.js), para que se corra al llegar al borde
//  escala: tamaño de lo que vuela, si las casillas son mucho menores que la ficha
export function arrastra(el, { que = () => true, copia = null, donde, suelta, coge = null, fin: alAcabar = null, zoom = null, escala = 1.16 }) {
  let de = null, g = null, en = null, traga = false, cae = 0, t = 0;
  el.style.touchAction = 'none'; // aquí y no con una clase: hay fichas que rehacen las suyas al dibujarse
  const marca = (c) => { if (c === en) return; if (en) en.classList.remove('cae'); en = c; if (en) en.classList.add('cae'); };
  const mueve = () => {
    const { x, y, alto } = de, cy = y - alto; g.style.translate = `${x - de.cx}px ${cy - de.cy}px`; const u = document.elementFromPoint(x, cy); marca(u ? donde(u) : null);
  };
  // Con el tablero ampliado, al acercarse a un borde se va corriendo
  const corre = () => { if (!de || !zoom || !zoom.classList.contains('on')) return; const r = zoom.getBoundingClientRect(), y = de.y - de.alto, m = 34; if (de.x < r.left - 20 || de.x > r.right + 20 || y < r.top - 20 || y > r.bottom + 20) return; const v = (a, lo, hi) => (a < lo + m ? 7 : a > hi - m ? -7 : 0), dx = v(de.x, r.left, r.right), dy = v(y, r.top, r.bottom); if (dx || dy) { zoom.corre(dx, dy); mueve(); } };
  const oye = (que) => { for (const [t, f] of [['pointermove', alMover], ['pointerup', alSoltar], ['pointercancel', alPerder]]) window[que + 'EventListener'](t, f); };
  const fin = () => { oye('remove'); clearInterval(t); t = 0; marca(null); if (g) { g.remove(); if (alAcabar) alAcabar(); } g = null; el.classList.remove('llevada'); de = null; };
  const alPerder = (e) => { if (de && de.id === e.pointerId) fin(); };
  // Se escucha en toda la ventana: con el ratón deprisa, el primer movimiento ya cae fuera de la ficha
  const alMover = (e) => {
    if (!de || de.id !== e.pointerId) return; if (!el.isConnected) { fin(); return; } de.x = e.clientX; de.y = e.clientY;
    if (!g) {
      if (Math.hypot(de.x - de.x0, de.y - de.y0) <= SLOP) return; if (!que()) { fin(); return; }
      const o = copia ? copia() : el, r = o.getBoundingClientRect(); try { el.setPointerCapture(e.pointerId); } catch (err) { /* sin captura */ }
      de.cx = r.left + r.width / 2; de.cy = r.top + r.height / 2; de.alto = de.tacto ? Math.min(46, r.height * 0.55 + 14) : 0; g = ghost(o, r); g.classList.add('lleva'); g.style.scale = escala; if (coge) coge(); el.classList.add('llevada'); traga = true; touch(); if (zoom) t = setInterval(corre, 40);
    }
    if (e.cancelable) e.preventDefault(); mueve();
  };
  const alSoltar = (e) => { if (!de || de.id !== e.pointerId) return; if (!g) { fin(); return; } const c = en; fin(); cae = Date.now(); suelta(c, e); };
  el.addEventListener('pointerdown', (e) => { traga = false; if (de) fin(); if (e.button || !e.isPrimary || !que()) return; de = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, tacto: e.pointerType !== 'mouse' }; oye('add'); });
  el.addEventListener('dragstart', (e) => e.preventDefault()); // con el ratón, el navegador arrastraría la foto por su cuenta
  // El «click» que llega al soltarla no es un toque
  el.addEventListener('click', (e) => { if (traga && Date.now() - cae < 400) { traga = false; e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  return el;
}
