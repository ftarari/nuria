// La puerta del solfeo: la tarjeta de Inicio y la pantalla, que se carga al entrar. Es lo único que conoce js/main.js
import { h, tap, ICON } from '../ui.js';
import { get } from '../store.js';

const DIBUJO = '<svg viewBox="0 0 64 40" aria-hidden="true"><g stroke="currentColor" stroke-width="1.3" opacity=".42"><path d="M2 8h60M2 14h60M2 20h60M2 26h60M2 32h60"/></g><g fill="currentColor"><ellipse cx="14" cy="29" rx="4.3" ry="3.1" transform="rotate(-20 14 29)"/><ellipse cx="31" cy="23" rx="4.3" ry="3.1" transform="rotate(-20 31 23)"/><ellipse cx="48" cy="17" rx="4.3" ry="3.1" transform="rotate(-20 48 17)"/></g><g stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M18 28V9M35 22V4M52 16V-1"/></g></svg>';
const TOTAL = 12; // lecciones: las de lecciones.js, que no se carga hasta que hace falta
export function solfeoCard(go) {
  const n = Object.keys((get('solfeo', {}) || {}).lec || {}).length;
  const b = h('button', { class: 'sol-card', type: 'button' }, h('span', { class: 'sol-dib', html: DIBUJO }), h('span', { class: 'sol-ct' }, h('b', {}, 'Mi voz en el coro'), h('small', {}, n >= TOTAL ? 'Tus partituras, con la contralto destacada' : n ? `Aprender a leer música · ${n} de ${TOTAL} lecciones` : 'Aprender a leer música y ensayar partituras')), h('span', { class: 'chev', html: ICON.chev }));
  return tap(b, () => go('solfeo'));
}
// sub: '', 'leccion/<id>', 'obra/<id>'. Devuelve cómo salir de la pantalla
export function solfeoScreen(sub, ctx) {
  let sal = null, fuera = false;
  import('./pantalla.js').then((m) => { if (!fuera) sal = m.pantalla(sub, ctx); }).catch((e) => { console.warn('solfeo', e); });
  return () => { fuera = true; if (sal) sal(); };
}
// Lo que va en la pantalla de Créditos
export function solfeoCreditos() {
  const e = (url, t) => h('a', { href: url, target: '_blank', rel: 'noopener' }, t);
  return h('div', { class: 'card' }, h('b', {}, 'Solfeo y partituras'),
    h('p', { class: 'note' }, 'Los corales son de Bach, de dominio público, en la edición del corpus de ', e('https://github.com/cuthbertLab/music21', 'music21'), '. El coro y el piano son notas grabadas de FluidR3 GM, de Frank Wen (', e('https://creativecommons.org/licenses/by/3.0/deed.es', 'CC BY 3.0'), ').'),
    h('p', { class: 'note' }, 'Las partituras las dibuja ', e('https://www.verovio.org', 'Verovio'), ', del RISM Digital Center (LGPL 3.0), y los PDF se leen con ', e('https://github.com/fermata-music/copyist', 'copyist'), ', de Ed Wei y colaboradores (MIT). Los signos de las lecciones son de la fuente Leipzig (SIL Open Font License). ', e('musica/solfeo/LICENCIAS.txt', 'Licencias completas'), '.'));
}
