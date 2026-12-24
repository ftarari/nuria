// Pantallas de «Tu progreso»: resumen, juegos, tipos, temas e historia, y el detalle de cada uno.
// Todo sale de lo que guarda store.js por días. Los días anteriores a la v2.8 no tienen algunos datos
// (temática de cada juego, nivel más alto por juego, desde dónde se juega, partidas a medias): se dice desde cuándo cuentan.
import { lasFotos, lasCanciones } from './mio.js';
import { MIO } from './mio-pantalla.js';
import { h, tap, ICON } from './ui.js';
import { get, day, streak, settings, ahora, nivelJuego, THEMES, FAMS } from './store.js';
import { EXERCISES, exercise, opcionesDe } from './engine.js';
import { dayKey, addDays, parseDay, fmtPct, clamp, MESES } from './util.js';
import { fmtClock } from './reloj.js';

const PERIODS = [['7', '7 días'], ['30', '30 días'], ['todo', 'Siempre']];
const SORTS = [['uso', 'Más jugados'], ['nuevo', 'Últimos jugados'], ['acierto', 'Más acierto'], ['menos', 'Menos acierto'], ['nivel', 'Nivel más alto'], ['nombre', 'Por nombre']];
const FAM_TONE = { lang: '', mem: 'night', razon: 'gold', coord: 'plum' };
const FAM_SHORT = { lang: 'Lenguaje', mem: 'Memoria', razon: 'Razonamiento', coord: 'Coordinación' };
const line = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const FAM_IC = {
  lang: line('<path d="M5 5h14a1.5 1.5 0 0 1 1.5 1.5v8.5a1.5 1.5 0 0 1-1.5 1.5h-7L7.5 20v-3.5H5A1.5 1.5 0 0 1 3.5 15V6.5A1.5 1.5 0 0 1 5 5z"/><path d="M7.5 9.2h9M7.5 12.4h5.5"/>'),
  mem: line('<rect x="4" y="5" width="7" height="14" rx="1.8"/><rect x="13" y="5" width="7" height="14" rx="1.8"/>'),
  razon: line('<path d="M9 17.5h6M10 20.5h4"/><path d="M8.5 14.5a6 6 0 1 1 7 0c-.6.5-.9 1.2-.9 2v1H9.4v-1c0-.8-.3-1.5-.9-2z"/>'),
  coord: line('<path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V10l5 1.2c1 .3 1.6 1.1 1.5 2.1l-.5 4.2a3 3 0 0 1-3 2.6h-3.4a3 3 0 0 1-2.4-1.2L6 14.6a1.4 1.4 0 0 1 2.2-1.8L9 13.6z"/>'),
};
const THEME_IC = {
  mio: MIO,
  guadalcanal: line('<path d="M3 19h18M5 19v-7l4-3 4 3v7M13 12h6v7"/><path d="M9 5v4M7.8 6.2h2.4"/>'),
  semanasanta: line('<path d="M12 3c1.4 1.8 2 3 2 4a2 2 0 0 1-4 0c0-1 .6-2.2 2-4z"/><rect x="9.5" y="10.5" width="5" height="9.5" rx="1"/><path d="M7 20.5h10"/>'),
  betis: line('<circle cx="12" cy="12" r="8.5"/><path d="M12 8l3.6 2.6-1.4 4.2H9.8l-1.4-4.2z"/><path d="M12 3.6V8M20 9.5l-4.4 1.1M17.2 18.8l-3-4M6.8 18.8l3-4M4 9.5l4.4 1.1"/>'),
  pintura: line('<rect x="4" y="4.5" width="16" height="15" rx="1.8"/><rect x="7" y="7.5" width="10" height="9" rx=".8"/><path d="M8 15l3-3.4 2.2 2.2L15 12l2 2.2"/>'),
  cine: line('<rect x="4" y="9" width="16" height="10.5" rx="1.8"/><path d="M4.2 9L18.8 4.8l.8 2.7M8 9l1.6-2.7M13 7.5l1.6-2.6"/>'),
  musica: line('<path d="M9 17.5V6l10-2v11.5"/><circle cx="6.6" cy="17.5" r="2.4"/><circle cx="16.6" cy="15.5" r="2.4"/>'),
  sin: line('<circle cx="12" cy="12" r="8"/><path d="M8.5 12h7"/>'),
};
const THEME_TONE = { guadalcanal: 'gold', semanasanta: 'plum', betis: '', pintura: 'gold', cine: 'night', musica: 'plum', sin: 'grey' };

// ---------- Cuentas ----------
const zero = () => ({ n: 0, s: 0, l: 0, t: 0, mx: 0, last: '', ab: 0, abt: 0 });
function put(o, k, v, date) {
  const x = o[k] || (o[k] = zero());
  x.n += v.n; x.s += v.s; x.l += v.l || 0; x.t += v.t ?? v.ms ?? 0; x.mx = Math.max(x.mx, v.mx || 0);
  if (v.n && date > x.last) x.last = date;
}
// Suma los días de keys: total, por juego (ex), tipo (fam), temática (th), juego y temática (xt) y desde dónde (md)
function sum(days, keys) {
  const A = { all: zero(), ex: {}, fam: {}, th: {}, xt: {}, md: {}, dur: 0 };
  for (const k of keys) {
    const D = days[k]; if (!D) continue;
    A.dur += D.dur || 0;
    for (const [id, v] of Object.entries(D.ex || {})) { put(A.ex, ahora(id), v, k); put(A, 'all', v, k); }
    for (const [id, v] of Object.entries(D.fam || {})) put(A.fam, id, v, k);
    // Lo que no lleva temática es el resto (antes de la v2.8 no se apuntaba)
    const rest = { n: 0, s: 0, l: 0, t: 0, mx: 0 };
    for (const v of Object.values(D.ex || {})) { rest.n += v.n; rest.s += v.s; rest.l += v.l || 0; rest.t += v.t ?? v.ms ?? 0; }
    for (const [id, v] of Object.entries(D.th || {})) {
      if (id === '-') { rest.mx = v.mx || 0; continue; }
      put(A.th, id, v, k);
      rest.n -= v.n; rest.s -= v.s; rest.l -= v.l || 0; rest.t -= v.t ?? v.ms ?? 0;
    }
    if (rest.n > 0) put(A.th, 'sin', { ...rest, s: clamp(rest.s, 0, rest.n), t: Math.max(0, rest.t) }, k);
    for (const [id, o] of Object.entries(D.xt || {})) for (const [t, [n, s, l]] of Object.entries(o)) put(A.xt[ahora(id)] || (A.xt[ahora(id)] = {}), t, { n, s, l }, k);
    for (const [m, [n, s, t]] of Object.entries(D.md || {})) put(A.md, m, { n, s, t }, k);
    for (const [id, [n, t]] of Object.entries(D.ab || {})) { const x = A.ex[ahora(id)] || (A.ex[ahora(id)] = zero()); x.ab += n; x.abt += t; }
  }
  return A;
}
// Partidas de un juego sin temática: en los de palabras, las que se juegan en automático
function plainOf(A, id) {
  const x = { ...(A.ex[id] || zero()) };
  for (const v of Object.values(A.xt[id] || {})) { x.n -= v.n; x.s -= v.s; x.l -= v.l; }
  return x.n > 0 ? x : zero();
}
const acc = (x) => (x && x.n ? x.s / x.n : 0);
const lvl = (x) => (x && x.n ? x.l / x.n : 0);
const played = (x) => x.t + x.abt;
const plural = (n, one, many) => `${n.toLocaleString('es-ES')} ${n === 1 ? one : many}`;
const dec = (x) => (Math.round(x * 10) / 10).toLocaleString('es-ES');
function fmtT(ms) {
  const m = Math.round(ms / 60000);
  if (m < 1) return ms > 0 ? '< 1 min' : '0 min';
  if (m < 60) return `${m} min`;
  return m < 600 && m % 60 ? `${Math.floor(m / 60)} h ${m % 60}′` : `${Math.round(m / 60).toLocaleString('es-ES')} h`;
}
const dm = (k) => { const d = parseDay(k); return `${d.getDate()} ${MESES[d.getMonth()].slice(0, 3)}`; };
function ago(k) {
  if (!k) return '—';
  const n = Math.round((parseDay(dayKey()) - parseDay(k)) / 86400000);
  return n <= 0 ? 'hoy' : n === 1 ? 'ayer' : n < 30 ? `hace ${n} días` : dm(k) + (k.slice(0, 4) === dayKey().slice(0, 4) ? '' : ' ' + k.slice(0, 4));
}

export function progressScreens({ layout, appbar, pager, kpi, seg, choiceSheet, go, games, icon }) {
  // Lo que se ha elegido en la pantalla se recuerda mientras la aplicación siga abierta
  let period = '30', sort = 'uso', only = 'todos', showIdle = false, listTop = 0;

  const all = () => get('days', {});
  const keysOf = (days, p = period) => { const ks = Object.keys(days).sort(); if (p === 'todo') return ks; const from = addDays(dayKey(), 1 - +p); return ks.filter((k) => k >= from); };
  // Primer día con los datos nuevos, solo si antes ya se había jugado
  function since(days, keys) {
    const act = keys.filter((k) => days[k].n > 0);
    if (!act.some((k) => days[k].v !== 2)) return '';
    const first = Object.keys(days).sort().find((k) => days[k].v === 2);
    return first && first !== dayKey() ? `el ${parseDay(first).getDate()} de ${MESES[parseDay(first).getMonth()]}` : 'hoy';
  }
  const sinceNote = (what, s) => (s ? h('p', { class: 'note pg-note' }, `${what} desde ${s}, cuando NurIA empezó a apuntarlo.`) : null);
  const sec = (t) => h('h3', { class: 'section' }, t);
  const periodText = () => (period === 'todo' ? 'todavía' : `en los últimos ${period} días`);
  const periodSeg = (onChange) => { const s = seg(PERIODS, period, (v) => { period = v; onChange(); }); s.classList.add('pg-period'); return s; };
  const gsvg = (id) => icon(id) || FAM_IC[(exercise(id) || {}).fam] || THEME_IC.sin;

  // Fila con icono, nombre, acierto (barra y cifra) y, debajo, uso, nivel y tiempo
  function row({ svg, tone = '', name, x, sub, to }) {
    const el = h('button', { class: 'pg-row', type: 'button', 'aria-label': `${name}. ${x.n ? `Acierto ${fmtPct(acc(x))}. ` : ''}${sub}. Ver detalle` },
      h('span', { class: 'lic ' + tone, html: svg }),
      h('span', { class: 'pg-mid' }, h('span', { class: 'pg-h' }, h('b', {}, name), h('span', { class: 'pg-v' }, x.n ? fmtPct(acc(x)) : '—')), meter(acc(x)), h('small', {}, sub)),
      h('span', { class: 'chev', html: ICON.chev }));
    tap(el, () => go(to));
    return el;
  }
  const meter = (v) => h('span', { class: 'pg-m' }, h('i', { style: { width: Math.round(clamp(v, 0, 1) * 100) + '%' } }));
  const use = (x, one = 'reto', many = 'retos') => [plural(x.n, one, many), x.n ? `nivel ${dec(lvl(x))}` : null, x.t ? fmtT(x.t) : null].filter(Boolean).join(' · ');
  const bar = (label, share, v) => h('div', { class: 'bar' }, h('span', {}, label), h('div', { class: 'track' }, h('i', { style: { width: Math.round(clamp(share, 0, 1) * 100) + '%' } })), h('span', { class: 'v' }, v));
  const empty = (txt) => h('div', { class: 'card' }, h('p', { class: 'muted', style: { margin: 0 } }, txt));

  // Las ocho últimas semanas: columnas con el acierto y, debajo, el nivel y los retos de cada una
  function weekly(pickX) {
    const days = all(), today = dayKey();
    const cols = Array.from({ length: 8 }, (_, i) => {
      const end = addDays(today, -7 * (7 - i));
      return { from: addDays(end, -6), x: pickX(sum(days, Array.from({ length: 7 }, (_, j) => addDays(end, j - 6)))) || zero() };
    });
    const g = h('div', { class: 'pg-wk' });
    const cells = (head, f, cls = '') => g.append(h('span', { class: 'hd' }, head), ...cols.map((c, i) => h('span', { class: cls + (i === 7 ? ' now' : '') }, ...[].concat(f(c)))));
    g.append(h('span', { class: 'hd ax' }, 'Acierto', h('br'), 'en %'), ...cols.map((c, i) => h('span', { class: 'cl' + (i === 7 ? ' now' : '') }, c.x.n ? h('b', {}, String(Math.round(acc(c.x) * 100))) : null, h('i', { class: c.x.n ? '' : 'zero', style: { height: c.x.n ? Math.max(4, Math.round(acc(c.x) * 100)) * .8 + '%' : '2px' } }))));
    cells('Desde', (c) => { const d = parseDay(c.from); return [`${d.getDate()}`, h('br'), MESES[d.getMonth()].slice(0, 3)]; }, 'dt');
    cells('Nivel', (c) => (c.x.n ? dec(lvl(c.x)) : '·'));
    cells('Retos', (c) => (c.x.n ? String(c.x.n) : '·'));
    return h('div', { class: 'card' }, g);
  }

  // ---------- Pantalla principal ----------
  function main() {
    const days = all(), best = get('best', {}), today = dayKey(), st = streak();
    const w = layout({ bar: appbar({ title: 'Tu progreso', sub: 'Solo se guarda en este móvil', back: () => go('inicio') }), tab: 'inicio', cls: 'fill progress' });
    const pages = [];
    const redraw = () => pages.forEach((f) => f());
    // Las páginas con selector de días se rehacen juntas al cambiarlo
    const live = (build) => (p) => { const f = () => { p.innerHTML = ''; build(p, sum(days, keysOf(days)), keysOf(days)); }; pages.push(f); f(); };
    pager(w, [
      ['Resumen', (p) => {
        const T = sum(days, Object.keys(days));
        p.append(h('div', { class: 'kpis' }, kpi(st, st === 1 ? 'día seguido' : 'días seguidos'), kpi((days[today] || { n: 0 }).n, 'retos hoy'), kpi(Math.floor(day().level), 'nivel de hoy')));
        p.append(sec('Minutos de juego por día'), minutes(days, today));
        p.append(sec('Desde el principio'), h('div', { class: 'kpis small' }, kpi(T.all.n.toLocaleString('es-ES'), T.all.n === 1 ? 'reto' : 'retos'), kpi(T.all.n ? fmtPct(acc(T.all)) : '—', 'de acierto'), kpi(fmtT(T.dur), 'de juego')));
      }],
      ['Juegos', live((p, A, keys) => gamesPage(p, A, keys, redraw))],
      ['Tipos', live((p, A) => {
        p.append(periodSeg(redraw));
        p.append(h('div', { class: 'list' }, ...Object.entries(FAMS).map(([k, f]) => { const x = A.fam[k] || zero(); return row({ svg: FAM_IC[k], tone: FAM_TONE[k], name: f.name, x, sub: use(x), to: 'progreso/tipo/' + k }); })));
        const tot = Object.values(A.fam).reduce((a, x) => a + x.n, 0);
        p.append(sec('Cuánto juegas a cada tipo'), h('div', { class: 'card' }, h('div', { class: 'bars wide' }, ...Object.keys(FAMS).map((k) => { const n = (A.fam[k] || zero()).n; return bar(FAM_SHORT[k], tot ? n / tot : 0, tot ? fmtPct(n / tot) : '—'); }))));
      })],
      ['Temas', live((p, A) => {
        p.append(periodSeg(redraw));
        const rows = [...Object.entries(THEMES).filter(([k]) => k !== 'mio' || A.th.mio || lasFotos().length + lasCanciones().length).map(([k, t]) => [k, t.short]), ['sin', 'Sin temática']];
        p.append(h('div', { class: 'list tight' }, ...rows.map(([k, name]) => { const x = A.th[k] || zero(); return row({ svg: THEME_IC[k] || THEME_IC.sin, tone: THEME_TONE[k] || '', name, x, sub: use(x), to: 'progreso/tema/' + k }); })));
      })],
      ['Semanas', (p) => {
        p.append(sec('Semana a semana'), weekly((A) => A.all));
        p.append(sec('Máximos personales'), h('div', { class: 'kpis small' }, kpi(best.maxLevel || 0, 'nivel más alto'), kpi(Math.max(best.bestStreak || 0, st), 'días seguidos'), kpi(best.mostInDay || 0, 'retos en un día')));
        p.append(h('p', { class: 'note pg-note' }, `Sesión más larga: ${fmtT(best.longestSession || 0)}.`));
      }],
      ['Mes', (p) => {
        const T = sum(days, keysOf(days, '30'));
        p.append(sec('Últimas cinco semanas'), calendar(days, today));
        const M = [['mission', 'Misión'], ['free', 'Al azar'], ['game', 'Elegidos']].map(([k, l]) => [l, T.md[k] || zero()]);
        const tot = M.reduce((a, [, x]) => a + x.n, 0);
        if (tot) p.append(sec('Cómo has jugado'), h('div', { class: 'card' }, h('div', { class: 'bars' }, ...M.map(([l, x]) => bar(l, x.n / tot, fmtPct(x.n / tot))))), ...[sinceNote('Se cuenta', since(days, keysOf(days, '30')))].filter(Boolean));
      }],
    ], 'progreso');
    const list = w.querySelectorAll('.page')[1];
    if (list) { requestAnimationFrame(() => { list.scrollTop = listTop; }); list.addEventListener('scroll', () => { listTop = list.scrollTop; }, { passive: true }); }
  }

  function minutes(days, today) {
    const L = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
    const mins = L.map((k) => Math.round(((days[k] || {}).dur || 0) / 60000));
    const top = Math.max(10, ...mins);
    return h('div', { class: 'card' }, h('div', { class: 'week' }, ...L.map((k, i) => h('div', { class: 'col' + (k === today ? ' today' : '') }, h('b', {}, mins[i] ? `${mins[i]}′` : ''), h('i', { class: mins[i] ? '' : 'zero', style: { height: Math.max(3, 100 * mins[i] / top) + '%' } }), h('span', {}, 'DLMXJVS'[parseDay(k).getDay()])))));
  }
  function calendar(days, today) {
    const cal = h('div', { class: 'cal' }, ...'LMXJVSD'.split('').map((c) => h('span', { class: 'note center' }, c)));
    let k = addDays(today, -34); while (parseDay(k).getDay() !== 1) k = addDays(k, -1);
    for (; k <= today; k = addDays(k, 1)) { const n = (days[k] || {}).n || 0; cal.append(h('i', { class: (n >= 20 ? 'l3' : n >= 10 ? 'l2' : n > 0 ? 'l1' : '') + (k === today ? ' today' : ''), title: `${dm(k)}: ${plural(n, 'reto', 'retos')}` })); }
    const act = Array.from({ length: 30 }, (_, i) => addDays(today, -i)).filter((x) => (days[x] || {}).n > 0).length;
    return h('div', { class: 'card' }, cal, h('div', { class: 'callegend' }, h('b', {}, `${plural(act, 'día activo', 'días activos')} en 30 días`), h('span', { class: 'grow' }), 'menos', h('i'), h('i', { class: 'l1' }), h('i', { class: 'l2' }), h('i', { class: 'l3' }), 'más'));
  }

  // Lista de todos los juegos y retos, con orden y filtro por tipo
  function gamesPage(p, A, keys, redraw) {
    const pill = (label, value, onTap) => { const b = h('button', { class: 'pg-pill', type: 'button', 'aria-label': `${label}: ${value}` }, h('small', {}, label), h('b', {}, value)); tap(b, onTap); return b; };
    p.append(periodSeg(redraw), h('div', { class: 'pg-tools' },
      pill('Orden', SORTS.find(([k]) => k === sort)[1], () => choiceSheet('Ordenar los juegos', null, SORTS, sort, (v) => { sort = v; listTop = 0; redraw(); })),
      pill('Tipo', only === 'todos' ? 'Todos' : FAM_SHORT[only], () => choiceSheet('Qué juegos se ven', null, [['todos', 'Todos'], ...Object.entries(FAMS).map(([k, f]) => [k, f.name])], only, (v) => { only = v; listTop = 0; redraw(); }))));
    const list = EXERCISES.filter((e) => only === 'todos' || e.fam === only).map((e) => ({ e, x: A.ex[e.id] || zero() }));
    const by = { uso: (a, b) => b.x.n - a.x.n || played(b.x) - played(a.x), nuevo: (a, b) => b.x.last.localeCompare(a.x.last) || b.x.n - a.x.n, acierto: (a, b) => acc(b.x) - acc(a.x) || b.x.n - a.x.n, menos: (a, b) => acc(a.x) - acc(b.x) || b.x.n - a.x.n, nivel: (a, b) => lvl(b.x) - lvl(a.x), nombre: (a, b) => a.e.name.localeCompare(b.e.name, 'es') }[sort];
    const yes = list.filter(({ x }) => x.n || x.ab).sort(by), no = list.filter(({ x }) => !x.n && !x.ab).sort((a, b) => a.e.name.localeCompare(b.e.name, 'es'));
    const mk = ({ e, x }) => row({ svg: gsvg(e.id), tone: FAM_TONE[e.fam], name: e.name, x, sub: x.n ? `${plural(x.n, 'vez', 'veces')} · nivel ${dec(lvl(x))} · ${ago(x.last)}` : x.ab ? 'Sin terminar todavía' : 'Sin jugar', to: 'progreso/juego/' + e.id });
    if (yes.length) p.append(h('div', { class: 'list' }, ...yes.map(mk)));
    else p.append(empty(`No has jugado ${only === 'todos' ? '' : 'a juegos de este tipo '}${periodText()}.`));
    if (no.length) {
      const box = h('div', { class: 'list' }, ...no.map(mk));
      box.hidden = !showIdle;
      const b = h('button', { class: 'pg-more', type: 'button', 'aria-expanded': String(showIdle) }, h('span', {}, `${plural(no.length, 'juego', 'juegos')} sin jugar ${periodText()}`), h('span', { class: 'chev', html: ICON.chev }));
      tap(b, () => { showIdle = !showIdle; box.hidden = !showIdle; b.setAttribute('aria-expanded', String(showIdle)); });
      p.append(b, box);
    }
  }

  // ---------- Detalle de un juego, un tipo o una temática ----------
  function detail(path) {
    const [kind, id] = path.split('/');
    const ex = kind === 'juego' ? exercise(id) : null;
    const name = kind === 'juego' ? ex && ex.name : kind === 'tipo' ? (FAMS[id] || {}).name : id === 'sin' ? 'Sin temática' : (THEMES[id] || {}).name;
    if (!name) { main(); return; }
    const days = all();
    const sub = kind === 'juego' ? FAMS[ex.fam].name : kind === 'tipo' ? 'Tipo de ejercicio' : id === 'sin' ? 'Retos que no usan temas' : 'Temática';
    const canPlay = kind === 'juego' && games.includes(id) && !settings().off[id];
    const again = canPlay ? h('button', { class: 'pillbtn', type: 'button' }, 'Jugar') : null;
    if (again) tap(again, () => go('juego/' + id));
    const w = layout({ bar: appbar({ title: name, sub, back: () => go('estadisticas'), right: again, cls: name.length > 15 ? 'largo' : '' }), tab: 'inicio', cls: 'fill progress' });
    const pickX = (A) => (kind === 'juego' ? A.ex[id] : kind === 'tipo' ? A.fam[id] : A.th[id]);
    const T = sum(days, Object.keys(days));
    const pages = [];
    const live = (build) => (p) => { const f = () => { const ks = keysOf(days); p.innerHTML = ''; build(p, sum(days, ks), ks); }; pages.push(f); f(); };
    w.append(periodSeg(() => pages.forEach((f) => f())));

    const tabs = [['Resumen', live((p, A, ks) => {
      const x = pickX(A) || zero();
      const cur = kind === 'juego' && games.includes(id) ? nivelJuego(id).level : null;
      const last = ago((pickX(T) || zero()).last);
      p.append(h('div', { class: 'kpis small six' },
        kpi(x.n.toLocaleString('es-ES'), kind === 'juego' ? (x.n === 1 ? 'partida' : 'partidas') : (x.n === 1 ? 'reto' : 'retos')),
        kpi(x.n ? fmtPct(acc(x)) : '—', 'de acierto'),
        kpi(fmtT(played(x)), 'de juego'),
        kpi(x.n ? dec(lvl(x)) : '—', 'nivel medio'),
        cur != null ? kpi(Math.floor(cur), 'nivel ahora') : kpi(x.mx || '—', 'nivel más alto'),
        kpi(last.replace('hace ', ''), last.startsWith('hace') ? 'desde la última' : 'última vez')));
      p.append(sec('Semana a semana'), weekly(pickX));
      const extra = [];
      const s0 = x.n ? since(days, ks) : '';
      if (cur != null && x.mx) extra.push(`Nivel más alto que te ha salido bien${s0 ? ` desde ${s0}` : ''}: ${x.mx}.`);
      else if (s0) extra.push(`El nivel más alto se cuenta desde ${s0}.`);
      if (cur != null) for (const e of opcionesDe(id).slice(1)) if (get('gameLv', {})[e.clave]) extra.push(`${e.rotulo} vas por el nivel ${Math.floor(nivelJuego(e.clave).level)}.`);
      if (x.ab) extra.push(`${plural(x.ab, 'partida dejada', 'partidas dejadas')} a medias.`);
      if (id === 'tablero' && kind === 'juego' && get('best', {}).tablero) extra.push(`Récord de puntos: ${get('best', {}).tablero}.`);
      if (extra.length) p.append(h('p', { class: 'note pg-note' }, extra.join(' ')));
    })]];

    if (kind === 'juego' && ex.themed && !ex.mioSon) tabs.push(['Temas', live((p, A, ks) => {
      const X = A.xt[id] || {};
      const rows = Object.entries(THEMES).filter(([k]) => k !== 'mio' || X.mio).map(([k, t]) => [k, t.short, X[k] || zero()]);
      if (rows.some(([, , x]) => x.n)) p.append(sec('Acierto con cada temática'), h('div', { class: 'card' }, h('div', { class: 'pg-tab' }, h('span', { class: 'hd' }, ''), h('span', { class: 'hd' }, 'Acierto'), h('span', { class: 'hd' }, ''), h('span', { class: 'hd r' }, 'Veces'), h('span', { class: 'hd r' }, 'Nivel'), ...rows.flatMap(([, l, x]) => [h('span', {}, l), meter(acc(x)), h('b', { class: 'r' }, x.n ? fmtPct(acc(x)) : '—'), h('span', { class: 'r' }, x.n ? String(x.n) : '·'), h('span', { class: 'r' }, x.n ? dec(lvl(x)) : '·')]))));
      else p.append(empty(`Aquí verás cómo te va en este juego con cada temática. No hay partidas apuntadas ${periodText()}.`));
      const nt = sinceNote('La temática de cada partida se cuenta', since(days, ks)); if (nt) p.append(nt);
    })]);

    if (kind !== 'juego') tabs.push(['Juegos', live((p, A, ks) => {
      const list = kind === 'tipo'
        ? EXERCISES.filter((e) => e.fam === id).map((e) => ({ e, x: A.ex[e.id] || zero() }))
        : id === 'sin' ? EXERCISES.filter((e) => !e.themed || e.themed === 'elegida').map((e) => ({ e, x: plainOf(A, e.id) }))
          : EXERCISES.filter((e) => e.themed).map((e) => ({ e, x: (A.xt[e.id] || {})[id] || zero() }));
      const yes = list.filter(({ x }) => x.n).sort((a, b) => b.x.n - a.x.n);
      if (yes.length) p.append(h('div', { class: 'list' }, ...yes.map(({ e, x }) => row({ svg: gsvg(e.id), tone: FAM_TONE[e.fam], name: e.name, x, sub: `${plural(x.n, 'vez', 'veces')} · nivel ${dec(lvl(x))}`, to: 'progreso/juego/' + e.id }))));
      else p.append(empty(`No hay partidas apuntadas ${periodText()}.`));
      if (kind === 'tema' && id !== 'sin') { const nt = sinceNote('Qué juegos se juegan con cada temática se cuenta', since(days, ks)); if (nt) p.append(nt); }
    })]);

    // Los tiempos: si el juego tiene dos opciones, los de cada una
    const times = kind === 'juego' ? (opcionesDe(id).length ? opcionesDe(id) : [{ clave: id }]).map((e) => [e.rotulo, get('times', {})[e.clave]]).filter(([, t]) => t) : [];
    if (times.length) tabs.push(['Reloj', (p) => {
      for (const [rotulo, t] of times) p.append(sec(rotulo ? `Tiempos con reloj, ${rotulo.toLowerCase()}` : 'Tiempos con reloj'), h('div', { class: 'card' }, h('div', { class: 'pg-tab clock' }, ...['Nivel', 'Mejor', 'Medio', 'Veces'].map((t, i) => h('span', { class: 'hd' + (i ? ' r' : '') }, t)),
        ...Object.entries(t).sort((a, b) => a[0] - b[0]).flatMap(([lv, x]) => [h('span', {}, `Nivel ${lv}`), h('b', { class: 'r' }, fmtClock(x.b)), h('span', { class: 'r' }, fmtClock(x.s / x.n)), h('span', { class: 'r' }, String(x.n))]))));
      p.append(h('p', { class: 'note pg-note' }, 'Son los tiempos de siempre, no solo los de estos días. El tiempo no cambia el acierto ni el nivel.'));
    }]);
    if (tabs.length === 1) { const p = h('section', { class: 'page solo' }); tabs[0][1](p); w.append(p); }
    else pager(w, tabs, 'detalle-' + kind);
  }
  return { main, detail };
}
