// La puerta del solfeo: su recuadro de Inicio y la pantalla, que se carga al entrar. Es lo único que conoce js/main.js
import { h, tap } from '../ui.js';
import { get } from '../store.js';
import { CON_LECCIONES, alcance } from './alcance.js';

// El renglón sigue por los dos lados del dibujo: así llena la franja, sea como sea de ancha. La nota verde es la de su voz
const cabeza = (x, y, c = '') => `<ellipse${c} cx="${x}" cy="${y}" rx="8.6" ry="6.2" transform="rotate(-20 ${x} ${y})"/>`;
const DIBUJO = '<svg viewBox="38 2 226 112" aria-hidden="true"><path class="tm-l" d="M-300 32h900M-300 46h900M-300 60h900M-300 74h900M-300 88h900"/><path transform="translate(58 74) scale(.056 -.056)" d="'
  + 'M 441 -245 Q 407 -251 365 -251 Q 278 -251 235 -231 Q 103 -168 48 -77 Q 7 -8 0 99 Q 0 102 0 108 Q -1 115 -1 118 Q -1 200 44 288 Q 88 374 154 436 Q 227 504 307 563 Q 300 601 294 655 Q 289 709 289 744 Q 289 831 304 884 Q 318 937 358 1001 Q 410 1083 447 1083 Q 477 1083 516 991 Q 554 901 557 832 L 557 817 Q 557 740 542 690 Q 527 640 490 576 Q 436 493 392 458 Q 379 449 355 429 L 386 248 Q 402 250 414 250 Q 500 250 547 215 Q 636 150 645 31 Q 646 24 646 9 Q 646 -78 594 -142 Q 542 -207 465 -239 Q 469 -264 473 -292 Q 477 -320 482 -352 Q 487 -383 490 -401 Q 496 -438 496 -481 Q 496 -525 482 -551 Q 429 -648 324 -654 Q 322 -654 316 -654 Q 310 -655 308 -655 Q 257 -655 200 -628 Q 124 -592 120 -523 L 120 -512 Q 120 -468 140 -436 Q 166 -395 219 -392 L 225 -392 Q 261 -392 290 -418 Q 319 -445 322 -479 L 322 -488 Q 322 -564 217 -594 Q 242 -630 319 -630 Q 363 -630 401 -604 Q 439 -579 459 -545 Q 472 -522 472 -471 Q 472 -435 467 -404 Q 463 -378 454 -325 Q 445 -272 441 -245 Z M 461 939 Q 427 939 400 910 Q 373 882 358 838 Q 342 793 334 745 Q 326 697 326 653 Q 326 620 331 582 Q 404 639 458 710 Q 518 790 518 850 L 518 858 Q 512 939 463 939 L 461 939 Z M 406 119 L 460 -207 Q 570 -169 570 -46 Q 570 -31 569 -23 Q 559 119 418 119 L 406 119 Z M 382 117 Q 326 115 290 82 Q 254 50 254 -3 L 254 -10 Q 255 -43 279 -78 Q 303 -112 329 -125 Q 322 -129 319 -135 Q 206 -82 196 37 L 196 48 Q 196 95 222 137 Q 247 179 284 207 Q 318 232 362 243 L 333 413 Q 298 391 241 340 Q 168 276 132 221 Q 65 118 65 39 L 65 26 Q 73 -78 158 -150 Q 244 -223 361 -223 Q 398 -223 436 -214 Q 425 -148 404 -23 Q 384 102 382 117 Z' + '"/>'
  + cabeza(122, 74) + cabeza(158, 67) + cabeza(192, 60) + cabeza(232, 53, ' class="tm-yo"')
  + '<path class="tm-p" d="M129.6 72V32M165.6 65V28M199.6 58V21"/><path d="M164.2 26l37-7v7.6l-37 7z"/><path class="tm-p tm-yo" d="M224.4 55V96"/></svg>';
const TOTAL = 69; // lecciones: las de lecciones.js, que no se carga hasta que hace falta
export function solfeoTile(go) {
  const n = Object.keys((get('solfeo', {}) || {}).lec || {}).length;
  const b = h('button', { class: 'tile tt tm', type: 'button' }, h('div', { class: 'tt-art', html: DIBUJO }),
    h('span', { class: 'tt-txt' }, h('b', {}, 'Sala de música'), h('small', {}, 'Aprender y ensayar'), h('span', { class: 'coins' }, n >= TOTAL ? 'Tus partituras' : h('b', {}, `${n} de ${TOTAL}`), n >= TOTAL ? null : ' lecciones')));
  return tap(b, () => go('solfeo'));
}
// Se trae con la app ya abierta, para que al tocar su botón de la barra la pantalla salga al momento, como las demás
let lista = null; export const preparaSolfeo = () => import('./pantalla.js').then((m) => (lista = m));
// sub: '', 'leccion/<id>', 'leccion/<id>/ejercicios', 'repaso', 'repaso/<id>', 'practica/<clase>', 'progreso', 'obra/<id>'. Devuelve cómo salir de la pantalla
export function solfeoScreen(sub, ctx) {
  if (lista) return lista.pantalla(sub, ctx); let sal = null, fuera = false;
  preparaSolfeo().then((m) => { if (!fuera) sal = m.pantalla(sub, ctx); }).catch((e) => { console.warn('solfeo', e); });
  return () => { fuera = true; if (sal) sal(); };
}
// Si un juego de música pide más de lo que se ha visto en las lecciones, el aviso (medida.js). Nada, si no; ni en los que no piden lecciones
export function avisoNivel(clave, nivel, go = null) {
  if (!CON_LECCIONES.includes(clave) || alcance(clave) >= nivel) return null; const caja = h('div', { class: 'sol-medc' }), pon = (m) => caja.replaceChildren(...[m.aviso(clave, nivel, go)].filter(Boolean));
  if (lista) pon(lista); else preparaSolfeo().then(pon).catch(() => {}); return caja;
}
// Al acabar una partida, por qué no se sube a ese nivel todavía
export const esperaNivel = (clave, nivel) => { const t = lista ? lista.antesDe(clave, nivel) : ''; return t ? `<p>Para el nivel ${nivel}, ${t}.</p>` : ''; };
// La pestaña «Música» de Progreso (progreso.js): rellena pg
export const musicaProgreso = (pg, ctx) => { import('./progreso.js').then((m) => m.musica(pg, ctx)).catch((e) => console.warn('solfeo', e)); };
// Lo que va en la pantalla de Créditos
export function solfeoCreditos() {
  const e = (url, t) => h('a', { href: url, target: '_blank', rel: 'noopener' }, t);
  return h('div', { class: 'card' }, h('b', {}, 'Solfeo y partituras'),
    h('p', { class: 'note' }, 'Los corales, y las frases de Bach que se leen en las lecciones, en la práctica y en los juegos, son de dominio público, en la edición del corpus de ', e('https://github.com/cuthbertLab/music21', 'music21'), '.'),
    h('p', { class: 'note' }, 'El coro son los veinte cantantes de ', e('https://doi.org/10.5281/zenodo.1442513', 'VocalSet'), ', de Wilkins, Seetharaman, Wahl y Pardo (2018), reunidos en ', e('https://github.com/thepok/epic-choir', 'epic-choir'), ', de thepok, y adaptados para la app (', e('https://creativecommons.org/licenses/by/4.0/deed.es', 'CC BY 4.0'), '). El piano y el órgano son de ', e('https://github.com/sgossner/VCSL', 'VCSL'), ', y la cuerda y el viento, de ', e('https://github.com/sgossner/VSCO-2-CE', 'VSCO 2 CE'), ', de Versilian Studios (dominio público, CC0).'),
    h('p', { class: 'note' }, 'Las partituras las dibuja ', e('https://www.verovio.org', 'Verovio'), ', del RISM Digital Center (LGPL 3.0), y los PDF se leen con ', e('https://github.com/fermata-music/copyist', 'copyist'), ', de Ed Wei y colaboradores (MIT). Los signos de las lecciones son de la fuente Leipzig (SIL Open Font License). ', e('musica/solfeo/LICENCIAS.txt', 'Licencias completas'), '.'));
}
