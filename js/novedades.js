// «Novedades»: una hoja que se abre sola la primera vez que se entra después de actualizar y cuenta lo que trae la versión. Si se
// han saltado varias, junta las de todas. En una instalación nueva no sale. Lo que cuenta está en js/novedades-datos.js.
//
// Se guarda en nuria.novedades la versión que había antes de actualizar, hasta que se cierra la hoja: si la app se cierra sin
// haberla visto, sale la próxima vez. Es de cada aparato: no va en la copia de seguridad.
import { h, tap, brandmark, openSheet, hideSheet } from './ui.js';
import { get, set, del } from './store.js';
import { GAME_ICONS } from './iconos.js';
import { VERSION } from './version.js';
import { NOVEDADES } from './novedades-datos.js';

// Dibujos de lo que no es un juego, con el mismo estilo y los mismos colores que los iconos de los juegos (js/iconos.js)
const DIBUJOS = {
  calle: ['turquesa', '<path class="gi-k" d="M15 43C15 33 33 31 33 23S21 14 21 5H28C28 12 43 14 43 24S29 34 29 43z"/><path class="gi-l gi-y" stroke-width="2.6" stroke-dasharray="4 4.6" d="M22 42C22 33.500 38 32 38 23.500S24.500 13.500 24.500 6"/><circle class="gi-m" cx="11" cy="15" r="6"/><path class="gi-w" d="M9.700 20H12.300V26H9.700z"/>'],
  casa: ['teja', '<path class="gi-w" d="M10 20H38V41H10z"/><path class="gi-r" d="M24 6.500L43 21.500H5z"/><path class="gi-b" d="M20 41V31A4 4 0 0 1 28 31V41z"/><path class="gi-y" d="M12.500 26H17.500V32.500H12.500zM30.500 26H35.500V32.500H30.500z"/>'],
  fiesta: ['noche', '<path class="gi-l gi-w" stroke-width="2.4" d="M4 9C14 18 34 18 44 9"/><path class="gi-c" d="M8 14H17L19 22L12.500 28L6 22z"/><path class="gi-y" d="M19 18H29L31.500 28L24 35L16.500 28z"/><path class="gi-m" d="M31 14H40L42 22L35.500 28L29 22z"/><path class="gi-l gi-w" stroke-width="2.2" d="M12.500 30V34M24 37V41.500M35.500 30V34"/>'],
  gente: ['morado', '<circle class="gi-w" cx="17" cy="16" r="7.500"/><path class="gi-w" d="M4 41C4 31 9.500 26 17 26S30 31 30 41z"/><circle class="gi-y" cx="33.500" cy="19" r="6"/><path class="gi-y" d="M31 28C39.500 26.500 44 32 44 41H33C33 35.500 32.500 31.500 31 28z"/>'],
  lectura: ['azul', '<path class="gi-w" d="M24 12C19 8 12 7.500 5.500 9V38C12 36.500 19 37 24 41C29 37 36 36.500 42.500 38V9C36 7.500 29 8 24 12z"/><path class="gi-l gi-g" stroke-width="2.200" d="M24 13V39M10.500 16C14 15.600 17 16.200 19.500 17.500M10.500 23C14 22.600 17 23.200 19.500 24.500M37.500 16C34 15.600 31 16.200 28.500 17.500M37.500 23C34 22.600 31 23.200 28.500 24.500"/>'],
  mueble: ['ambar', '<path class="gi-r" d="M12 24V15A7 7 0 0 1 19 8H29A7 7 0 0 1 36 15V24z"/><path class="gi-c" d="M12 26H36V35H12z"/><path class="gi-r" d="M5 24A4.500 4.500 0 0 1 14 24V37H5zM34 24A4.500 4.500 0 0 1 43 24V37H34z"/><path class="gi-k" d="M9 37H13V42H9zM35 37H39V42H35z"/>'],
  musica: ['rosa', '<path class="gi-w" d="M17 11L38 6.500V13.500L21 17V35H17z"/><path class="gi-w" d="M34 9H38V31H34z"/><circle class="gi-y" cx="14.500" cy="35.500" r="6.500"/><circle class="gi-y" cx="31.500" cy="31" r="6.500"/>'],
  nuria: ['verde', '<rect class="gi-w" x="12.500" y="12.500" width="23" height="23" rx="1"/><rect class="gi-w" x="12.500" y="12.500" width="23" height="23" rx="1" transform="rotate(45 24 24)"/><circle class="gi-y" cx="24" cy="24" r="7"/><circle class="gi-r" cx="24" cy="24" r="2.600"/>'],
  pueblo: ['verde', '<circle class="gi-y" cx="37" cy="11.500" r="5"/><path class="gi-w" d="M5 24H19V41H5zM31 27H43V41H31z"/><path class="gi-c" d="M12 14.500L21 24.500H3zM37 19L45.500 27.500H28.500z"/><path class="gi-y" d="M18.500 17H31.500V41H18.500z"/><path class="gi-r" d="M25 6L33 17.500H17z"/><path class="gi-k" d="M22 41V33A3 3 0 0 1 28 33V41zM22.500 21H27.500V26H22.500zM9.500 29H14.500V34H9.500zM35 32H39V36.500H35z"/>'],
};
const dibujo = (id) => { if (GAME_ICONS[id]) return GAME_ICONS[id]; const [fondo, d] = DIBUJOS[id] || DIBUJOS.nuria; return `<svg class="gi gi-${fondo}" viewBox="0 0 48 48" aria-hidden="true">${d}</svg>`; };

const compara = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); return (x[0] || 0) - (y[0] || 0) || (x[1] || 0) - (y[1] || 0) || (x[2] || 0) - (y[2] || 0); };
const desde = (v) => NOVEDADES.filter((n) => n.cosas.length && compara(n.v, v) > 0 && compara(n.v, VERSION) <= 0);
const pendientes = () => { const v = get('novedades', null); return v == null ? [] : desde(v); };

// Se acaba de actualizar desde esa versión ('' si no se sabe). Si quedaban otras sin ver, siguen. Devuelve si hay algo que contar
export function anotaNovedades(antes) {
  if (get('novedades', null) == null) set('novedades', antes || '0');
  if (pendientes().length) return true;
  del('novedades'); return false;
}
export const hayNovedades = () => pendientes().length > 0;

// Enseña las que no se han visto. Devuelve false si no hay ninguna. despues(): al cerrarla
export function ofreceNovedades(despues = () => {}) {
  const l = pendientes(); if (!l.length) return false;
  hoja(l, `NurIA se ha actualizado a la versión\u00a0${VERSION}.`, () => { del('novedades'); despues(); });
  return true;
}
// Todas, desde «Acerca de NurIA»
export const verNovedades = () => hoja(desde('0'), 'Lo más reciente, primero.');

function hoja(versiones, texto, alCerrar = () => {}) {
  const lista = h('div', { class: 'nov-lista', tabindex: '-1' });
  for (const n of versiones) {
    if (versiones.length > 1) lista.append(h('h4', {}, `Versión ${n.v}`));
    lista.append(h('ul', {}, ...n.cosas.map(([id, t, x]) => h('li', {}, h('span', { class: 'nov-ic', html: dibujo(id) }), h('span', {}, h('b', {}, t), h('small', {}, x))))));
  }
  const ok = h('button', { class: 'btn', type: 'button', 'data-back': true }, 'Entendido');
  tap(ok, () => { hideSheet(); alCerrar(); });
  // Si no cabe todo, el borde de abajo se difumina hasta llegar al final, para que se note que hay más
  const mas = () => lista.classList.toggle('mas', lista.scrollHeight - lista.scrollTop - lista.clientHeight > 4);
  lista.addEventListener('scroll', mas, { passive: true });
  openSheet(h('div', { class: 'in novedades', role: 'dialog', 'aria-labelledby': 'nov-t' },
    h('div', { class: 'nov-cab' }, brandmark(50), h('div', {}, h('h3', { id: 'nov-t' }, 'Novedades'), h('p', {}, texto))), lista, ok));
  new ResizeObserver(mas).observe(lista);
  lista.focus({ preventScroll: true });
}
