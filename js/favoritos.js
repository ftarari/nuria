// Juegos favoritos: se marcan con una estrella y salen en Inicio y en la primera pestaña de Juegos.
// Se guardan en los ajustes (settings.fav, en el orden en que se han marcado), así que van en la copia de seguridad.
import { h, tap, toast, iconBtn } from './ui.js';
import { settings, saveSettings } from './store.js';
import { pop, burst } from './anim.js';

const STAR = '<svg viewBox="0 0 24 24" class="star" aria-hidden="true"><path d="M12 3.4l2.65 5.5 6 .85-4.35 4.2 1.05 6L12 17.1l-5.35 2.85 1.05-6-4.35-4.2 6-.85z"/></svg>';
const EDIT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5.5v13M5.5 12h13"/></svg>';

// Piezas de main.js: sections() da los grupos de juegos que se ven ahora ([título, [[id, frase]…]]), name(id) e icon(id)
let app = null;
export const initFavoritos = (x) => { app = x; };

export const isFav = (id) => settings().fav.includes(id);
function mark(id, on) {
  const s = settings();
  s.fav = s.fav.filter((x) => x !== id);
  if (on) s.fav.push(id);
  saveSettings(s);
}
// Los que se pueden enseñar ahora, con el número de su grupo (para el color): sin los juegos quitados ni los de música si no hay sonido
export function favs() {
  const all = new Map(app.sections().flatMap(([, list, si]) => list.map(([id, desc]) => [id, { id, desc, si }])));
  return settings().fav.filter((id) => all.has(id)).map((id) => all.get(id));
}

// Estrella de la cabecera, en la pantalla de antes de empezar
export function starBtn(id) {
  const b = iconBtn(STAR, 'Favorito', () => {
    const on = !isFav(id); mark(id, on); draw();
    pop(b, { to: 1.25, ms: 260 }); if (on) burst(b, { n: 10, spread: 34 });
    toast(on ? 'Añadido a tus favoritos. Lo tienes en Inicio.' : 'Quitado de tus favoritos.', 2200);
  });
  const draw = () => { const on = isFav(id); b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); };
  b.classList.add('starbtn'); draw();
  return b;
}

const gic = (id) => h('span', { class: 'gic', html: `<svg viewBox="0 0 24 24">${app.icon(id)}</svg>` });
// Fila de Inicio: hasta tres llenan el ancho; con más, se desliza y asoma el siguiente. Sin favoritos no hay fila
export function favRow() {
  const list = favs(); if (!list.length) return null;
  const row = h('div', { class: 'favs' + (list.length > 3 ? ' many' : ''), role: 'group', 'aria-label': 'Tus juegos favoritos' });
  for (const { id, si } of list) {
    const b = h('button', { class: `fav s${si}`, type: 'button', lang: 'es' }, gic(id), h('b', {}, app.name(id)));
    tap(b, () => app.open('juego/' + id));
    row.append(b);
  }
  const edit = h('button', { class: 'fav edit', type: 'button', 'aria-label': 'Elegir tus juegos favoritos' }, h('span', { class: 'gic', html: EDIT }), h('b', {}, 'Elegir'));
  tap(edit, () => app.open('favoritos'));
  row.append(edit);
  return row;
}

// Botón de la cabecera de Juegos
export function favButton() {
  const b = h('button', { class: 'pillbtn favbtn', type: 'button', 'aria-label': 'Elegir tus juegos favoritos', html: STAR + '<span>Favoritos</span>' });
  tap(b, () => app.open('favoritos'));
  return b;
}

// Pantalla para elegirlos: las mismas pestañas que «Juegos», con una estrella en cada fila
export function favScreen(back) {
  const sub = () => { const n = favs().length; return n ? `${n} ${n === 1 ? 'elegido' : 'elegidos'}. Salen en Inicio` : 'Toca los que más te gusten'; };
  const w = app.layout({ bar: app.appbar({ title: 'Favoritos', sub: sub(), back }), tab: 'juegos', cls: 'fill settings' });
  const say = w.closest('#app').querySelector('.appbar .bs');
  app.pager(w, app.sections().map(([title, list, si]) => [app.tab(title), (page) => {
    if (!list.length) { page.append(h('p', { class: 'note lnote' }, 'Has quitado todos los juegos de este grupo en Ajustes.')); return; }
    page.append(h('div', { class: 'list' }, ...list.map(([id]) => {
      const r = h('button', { class: `lrow favrow s${si}`, type: 'button', 'aria-pressed': String(isFav(id)) }, gic(id), h('span', { class: 'lt' }, h('b', {}, app.name(id))), h('span', { class: 'favst', html: STAR }));
      tap(r, () => {
        const on = !isFav(id); mark(id, on); r.setAttribute('aria-pressed', String(on)); say.textContent = sub();
        const st = r.querySelector('.favst'); pop(st, { to: 1.3, ms: 260 }); if (on) burst(st, { n: 8, spread: 28 });
      }, 150);
      return r;
    })), h('p', { class: 'note lnote' }, 'Tus favoritos salen en Inicio y en la primera pestaña de Juegos, en el orden en que los marcas.'));
  }]), 'fav');
}
