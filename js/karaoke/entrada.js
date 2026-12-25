// La puerta del karaoke: el acceso de la Sala de música y la pantalla, que se carga al entrar. Es lo único que conocen js/main.js y js/solfeo
// Está cerrado hasta que haya un piano bar en el pueblo: el botón se ve igual, con su candado, y al tocarlo dice cómo se abre.
import { h, tap, openSheet, hideSheet, ICON } from '../ui.js';
import { get, settings } from '../store.js';
import { byId, town, statusOf, cola } from '../pueblo-datos.js';
import { cuando } from '../mision.js';
import { CANDADO } from '../candados-pantalla.js';
import { MICRO } from './dibujos.js';

const BAR = 'pianobar';
const PIANO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20v-9.500C4 6 7.500 4 11 4c4.500 0 4 5 9 5.500V20z"/><path d="M4 14.500h16M8 14.500V20M12 14.500V20M16 14.500V20"/></svg>';
// ¿Hay un piano bar puesto, en cualquiera de sus pueblos?
export const hayPianoBar = () => { const l = get('pueblos', null); return [get('pueblo', null), ...(Array.isArray(l) ? l : [])].some((t) => t && Array.isArray(t.objs) && t.objs.some((o) => o.b === BAR)); };
// Se abre con el piano bar o con «Abrir todos los juegos», en Ajustes
export const karaokeAbierto = () => !!settings().todos || hayPianoBar();
// La hoja que lo enseña cerrado y dice cómo se abre. Es como la de los juegos que guardan los vecinos (js/candados-pantalla.js, css/candados.css)
export function hojaKaraoke(go) {
  const t = town(), falta = statusOf(byId[BAR], t).lock, n = cola(t).indexOf(BAR);
  const ir = tap(h('button', { class: 'btn', type: 'button' }, 'Ir al pueblo'), () => { hideSheet(); go('pueblo'); }), no = tap(h('button', { class: 'iconbtn close', type: 'button', 'aria-label': 'Cerrar', 'data-back': true, html: ICON.close }), hideSheet);
  const muestra = h('img', { class: 'can-muestra', src: 'icons/juegos/karaoke.webp', alt: '', width: 640, height: 400, decoding: 'async' }); muestra.onerror = () => muestra.remove();
  openSheet(h('div', { class: 'in can-hoja', role: 'dialog', 'aria-label': 'Karaoke, cerrado' },
    h('div', { class: 'can-cab' }, h('span', { class: 'gic kar-ic', html: MICRO }), h('div', {}, h('h3', {}, 'Karaoke'), h('p', {}, 'Canta con la letra a compás')), no),
    muestra,
    h('div', { class: 'can-quien' }, h('span', { class: 'en-foto g kar-ic', html: PIANO }, h('i', { class: 'can-c', html: CANDADO })), h('div', {}, h('b', {}, 'Hay que poner el piano bar en el pueblo'), h('p', {}, falta ? `Se abre con la misión de hoy del pueblo${n ? `, ${cuando(n)}` : ': es lo próximo'}.` : 'Está en «Construir», en «Plazas y ocio». Al ponerlo, se abre el karaoke.'))),
    ir));
}

// El botón de la barra de la Sala de música
export const karaokeBoton = (abre, go) => (karaokeAbierto() ? tap(h('button', { class: 'kar-ir', type: 'button', html: MICRO + '<span>Karaoke</span>' }), abre)
  : tap(h('button', { class: 'kar-ir cerrado', type: 'button', 'aria-label': 'Karaoke. Cerrado: se abre al poner el piano bar en el pueblo', html: CANDADO + '<span>Karaoke</span>' }), () => hojaKaraoke(go)));
// sub: '', '<canción de serie>', 'm/<canción suya>'. Devuelve cómo salir de la pantalla
export function karaokeScreen(sub, ctx) {
  let sal = null, fuera = false;
  import('./pantalla.js').then((m) => { if (!fuera) sal = m.pantalla(sub, ctx); }).catch((e) => { console.warn('karaoke', e); });
  return () => { fuera = true; if (sal) sal(); };
}
export function karaokeCreditos() {
  const e = (url, t) => h('a', { href: url, target: '_blank', rel: 'noopener' }, t);
  return h('div', { class: 'card' }, h('b', {}, 'Karaoke'),
    h('p', { class: 'note' }, 'Las canciones son populares o de autores en dominio público. Las melodías se han tomado de partituras libres reunidas en ', e('https://zenodo.org/records/15571083', 'PDMX'), ' (CC BY 4.0) y, la de «La verbena de la Paloma», de una edición antigua; los acompañamientos son propios. Los instrumentos son notas grabadas de FluidR3 GM, de Frank Wen (', e('https://creativecommons.org/licenses/by/3.0/deed.es', 'CC BY 3.0'), '). ', e('musica/karaoke/LICENCIAS.txt', 'De dónde sale cada una'), '.'));
}
