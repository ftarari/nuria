// NURiA — aplicación principal
import { h, tap, img, toast, feedback, hideSheet, openSheet, ICON, iconBtn, $, wordmark } from './ui.js';
import { loadContent, C, missingImages, precacheImages, updateContent } from './content.js';
import { settings, saveSettings, day, saveDay, record, addDuration, markMission, streak, get, set, THEMES, FAMS, resetAll, exportProgress, checkBackup, importProgress } from './store.js';
import { nextChallenge, noteChoice, updateLevel, missionPlan, verdict, EXERCISES, exercise, gameChallenge } from './engine.js';
import { townTile, townScreen, reward, addPlata, COIN, population } from './pueblo.js';
import { fechaLarga, dayKey, addDays, parseDay, fmtMin, fmtPct, esc, pick, clamp, MESES } from './util.js';
import { end as audioEnd, stopAll as audioStop } from './sonido.js';

const app = $('#app');
let leaveCurrent = null; // limpieza al salir de una pantalla

function applySettings() {
  const s = settings();
  const root = document.documentElement;
  root.classList.remove('ts2', 'ts3');
  if (s.textSize === 2) root.classList.add('ts2');
  if (s.textSize === 3) root.classList.add('ts3');
  root.classList.toggle('rm', !!s.reduceMotion);
}
const reduced = () => document.documentElement.classList.contains('rm') || matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------------- Navegación ----------------
// Una aplicación web solo puede cerrarse sola (window.close) si su historial tiene una única entrada.
// Donde el navegador tiene CloseWatcher (Chrome y Samsung en Android) no se apila historial: el gesto
// «Atrás» lo atendemos nosotros (vuelve a la pantalla anterior) y en el inicio cierra la aplicación,
// igual que el botón «Salir». Sin CloseWatcher (iPhone, Firefox) se usa un historial corto que sigue
// el camino desde el inicio, para que «Atrás» tampoco tenga que recorrer todas las pantallas visitadas.
const CW = typeof window.CloseWatcher === 'function';
const curRoute = () => (location.hash || '').slice(1) || 'inicio';
const parentOf = (r) => r === 'inicio' ? null : r.startsWith('juego/') ? 'juegos' : r === 'creditos' ? 'ajustes/contenido' : r.startsWith('ajustes/') ? 'ajustes' : 'inicio';
const chainOf = (r) => { const c = []; for (let p = r; p; p = parentOf(p)) c.unshift(p); return c; };
const pushChain = (r) => chainOf(r).slice(1).forEach((x) => history.pushState({ nur: 1 }, '', '#' + x));
// Sentido de la animación al cambiar de pantalla: entrar (de derecha a izquierda), volver, o pestaña
function navDir(from, to) {
  if (tabOf(from) && tabOf(to) && TABS.some(([t]) => t === to)) return 'tab';
  if (chainOf(to).includes(from)) return 'push';
  if (chainOf(from).includes(to)) return 'pop';
  return 'fade';
}
let pendingGo = null, pendingDir = null;
function go(name) {
  const c = curRoute();
  if (c === name) { route('fade'); return; }
  const dir = navDir(c, name);
  if (CW) history.replaceState(null, '', '#' + name);
  else if (parentOf(name) === c) history.pushState({ nur: 1 }, '', '#' + name);
  else if (parentOf(c) === name) { pendingDir = 'pop'; history.back(); return; }
  else if (parentOf(name) === parentOf(c)) history.replaceState({ nur: 1 }, '', '#' + name);
  else {
    const back = chainOf(c).length - 1;
    if (back > 0) { pendingGo = name; pendingDir = dir; history.go(-back); return; }
    pushChain(name);
  }
  route(dir);
}
function onPop() {
  const dir = pendingDir || 'pop'; pendingDir = null;
  if (pendingGo) { const n = pendingGo; pendingGo = null; if (n !== curRoute()) pushChain(n); }
  route(dir);
}
function startNav() {
  if (!location.hash) history.replaceState(history.state, '', '#inicio');
  if (CW) return;
  // Al abrir en una pantalla interior (p. ej. tras recargar), se rehace el camino desde el inicio
  if (curRoute() !== 'inicio' && !(history.state && history.state.nur)) { const r = curRoute(); history.replaceState(null, '', '#inicio'); pushChain(r); }
}
// Gesto «Atrás» de Android (y tecla Esc en el ordenador) con CloseWatcher
let backW = null, screenBack = null;
function armBack() {
  if (!CW) return;
  const need = curRoute() !== 'inicio';
  if (need && !backW) {
    try { const w = new CloseWatcher(); w.onclose = () => { if (backW === w) backW = null; onBackGesture(); armBack(); }; backW = w; } catch (e) { backW = null; }
  } else if (!need && backW) { const w = backW; backW = null; w.destroy(); }
}
function onBackGesture() {
  const sh = $('#sheet');
  if (!sh.hidden) { const b = sh.querySelector('[data-back]'); if (b) b.click(); else hideSheet(); return; }
  if (screenBack) { screenBack(); return; }
  const p = parentOf(curRoute()); if (p) go(p);
}
// Cambio de pantalla con una transición corta, como en las apps (si el móvil la admite y no se han reducido las animaciones)
let vt = null;
function route(dir = 'fade') {
  const render = () => {
    hideSheet();
    screenBack = null;
    if (leaveCurrent) { const f = leaveCurrent; leaveCurrent = null; f(); }
    audioEnd();
    const r = curRoute();
    app.innerHTML = '';
    if (r.startsWith('juego/') && exercise(r.slice(6))) play('game', r.slice(6));
    else if (r.startsWith('ajustes/') && SUBSETTINGS[r.slice(8)]) SUBSETTINGS[r.slice(8)]();
    else ({ inicio: home, mision: () => play('mission'), libre: () => play('free'), juegos: games, pueblo: () => { leaveCurrent = townScreen(app, iconBtn(ICON.back, 'Volver', () => go('inicio'))); }, estadisticas: stats, ajustes: settingsScreen, creditos: credits }[r] || home)();
    armBack();
  };
  if (!document.startViewTransition || reduced() || document.visibilityState === 'hidden') { render(); return; }
  try { if (vt) vt.skipTransition(); } catch (e) {}
  document.documentElement.dataset.nav = dir;
  try {
    const t = document.startViewTransition(render);
    vt = t;
    t.finished.finally(() => { if (vt === t) { vt = null; delete document.documentElement.dataset.nav; } });
  } catch (e) { render(); }
}

// ---------------- Armazón de las pantallas ----------------
// Cabecera fija arriba, contenido que se desplaza solo si hace falta y, en las secciones principales,
// barra de pestañas abajo. La página nunca se desplaza entera, como en una app.
const TAB_IC = {
  inicio: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10.5L12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z"/></svg>',
  juegos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/></svg>',
  estadisticas: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M5 20V12M12 20V5M19 20v-9"/></svg>',
  ajustes: ICON.gear,
};
const TABS = [['inicio', 'Inicio'], ['juegos', 'Juegos'], ['estadisticas', 'Progreso'], ['ajustes', 'Ajustes']];
const tabOf = (r) => (r === 'creditos' || r.startsWith('ajustes') ? 'ajustes' : TABS.some(([t]) => t === r) ? r : null);
function tabbar(cur) {
  const nav = h('nav', { class: 'tabbar', 'aria-label': 'Secciones' });
  for (const [r, lab] of TABS) {
    const on = r === cur;
    const b = h('button', { class: 'tab' + (on ? ' on' : ''), type: 'button', 'aria-current': on ? 'page' : null }, h('span', { class: 'tic', html: TAB_IC[r] }), h('span', { class: 'tl' }, lab));
    tap(b, () => {
      if (curRoute() === r) { const v = app.querySelector('.view'); if (v) v.scrollTo({ top: 0, behavior: 'smooth' }); app.querySelectorAll('.page').forEach((p) => p.scrollTo({ top: 0, behavior: 'smooth' })); }
      else go(r);
    }, 250);
    nav.append(b);
  }
  return nav;
}
// Cabecera: título (y subtítulo), botón de volver a la izquierda y acciones a la derecha
function appbar({ title, sub, back, right, cls = '' }) {
  const bar = h('header', { class: 'appbar ' + cls });
  if (back) bar.append(iconBtn(ICON.back, 'Volver', back));
  bar.append(h('div', { class: 'bt' }, h('h1', {}, title), sub ? h('div', { class: 'bs' }, sub) : null));
  if (right) bar.append(...[].concat(right).filter(Boolean));
  return bar;
}
// Monta la pantalla y devuelve el contenedor del contenido
function layout({ bar, tab, cls = '' }) {
  const view = h('main', { class: 'view ' + cls });
  const wrap = h('div', { class: 'wrap' });
  view.append(wrap);
  app.append(bar, view);
  if (tab) app.append(tabbar(tab));
  view.addEventListener('scroll', () => bar.classList.toggle('lifted', view.scrollTop > 2), { passive: true });
  return wrap;
}
// Pestañas de arriba con páginas que se pasan deslizando el dedo (Juegos y Progreso)
function pager(w, tabs, key) {
  const strip = h('div', { class: 'segtabs', role: 'tablist' });
  const track = h('div', { class: 'pager' });
  let cur = clamp(+(sessionStorage.getItem('nuria.tab.' + key) || 0), 0, tabs.length - 1);
  const btns = tabs.map(([lab, , badge], i) => {
    const b = h('button', { class: 'segtab', role: 'tab', type: 'button' }, h('span', {}, lab), badge != null ? h('small', {}, String(badge)) : null);
    tap(b, () => show(i, true), 80);
    strip.append(b); return b;
  });
  tabs.forEach(([, build]) => { const p = h('section', { class: 'page', role: 'tabpanel' }); build(p); track.append(p); });
  function mark(i) {
    cur = i;
    btns.forEach((b, j) => b.setAttribute('aria-selected', String(j === i)));
    try { sessionStorage.setItem('nuria.tab.' + key, String(i)); } catch (e) {}
    const b = btns[i];
    const l = b.offsetLeft - 16, r = b.offsetLeft + b.offsetWidth + 16 - strip.clientWidth;
    if (strip.scrollLeft > l) strip.scrollTo({ left: l, behavior: 'smooth' });
    else if (strip.scrollLeft < r) strip.scrollTo({ left: r, behavior: 'smooth' });
  }
  function show(i, smooth) { track.scrollTo({ left: i * track.clientWidth, behavior: smooth && !reduced() ? 'smooth' : 'instant' }); mark(i); }
  let tm = null;
  track.addEventListener('scroll', () => {
    clearTimeout(tm);
    tm = setTimeout(() => { const i = Math.round(track.scrollLeft / Math.max(1, track.clientWidth)); if (i !== cur) mark(i); }, 60);
  }, { passive: true });
  w.append(strip, track);
  mark(cur);
  requestAnimationFrame(() => show(cur, false));
  return { show };
}
// Salir de la aplicación. En Android (aplicación instalada) se cierra de verdad; donde el sistema no lo
// permite (iPhone, o si se abrió en una pestaña del navegador) se explica cómo salir.
function exitApp() {
  if (!isIOS()) { try { window.close(); } catch (e) {} }
  setTimeout(() => { if (document.visibilityState !== 'hidden') exitHelp(); }, isIOS() ? 0 : 400);
}
function isIOS() { return /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
function exitHelp() {
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const android = /Android/.test(navigator.userAgent);
  const how = isIOS()
    ? 'En el iPhone, Apple no deja que una aplicación web se cierre sola. Para salir, desliza el dedo hacia arriba desde el borde de abajo de la pantalla (o pulsa el botón redondo, si tu iPhone lo tiene).'
    : android && standalone
      ? 'El móvil no ha dejado cerrarla desde aquí. Para salir, haz el gesto «Atrás» en esta pantalla (desliza el dedo desde un borde lateral hacia dentro) o ve a la pantalla de inicio del móvil.'
      : android
        ? 'Estás usando NURiA dentro del navegador. Para salir, cierra la pestaña o ve a la pantalla de inicio del móvil.'
        : 'Para salir, cierra esta pestaña o la ventana del navegador.';
  const ok = h('button', { class: 'btn', type: 'button', 'data-back': true }, 'Entendido');
  tap(ok, hideSheet);
  openSheet(h('div', { class: 'in' }, h('h3', {}, 'Para salir de NURiA'), h('p', { class: 'ex' }, how), h('p', { class: 'ex' }, 'Tu progreso se guarda solo en cada reto, así que puedes salir cuando quieras.'), ok));
}

// ---------------- Inicio ----------------
function saludo() { const hr = new Date().getHours(); return hr < 7 ? 'Buenas noches' : hr < 13 ? 'Buenos días' : hr < 21 ? 'Buenas tardes' : 'Buenas noches'; }
function pictureOfDay() {
  const pool = C.all((x) => x.img && x.pod !== false && (x.kind === 'cuadro' || x.kind === 'lugar' || x.kind === 'pelicula' || x.kind === 'imagen'));
  if (!pool.length) return null;
  const k = dayKey().split('-').reduce((a, b) => a * 31 + +b, 7);
  return pool[k % pool.length];
}
// Todo el inicio cabe en una pantalla: la misión (con la imagen del día de fondo) ocupa el espacio que sobre
function home() {
  const d = day(); const s = settings();
  const st = streak();
  const salir = h('button', { class: 'pillbtn', type: 'button', 'aria-label': 'Salir de NURiA', html: HOME_IC.salir + '<span>Salir</span>' });
  tap(salir, exitApp);
  const racha = h('button', { class: 'pillbtn streak' + (st ? ' on' : ''), type: 'button', 'aria-label': `${st} ${st === 1 ? 'día seguido' : 'días seguidos'}. Ver tu progreso`, html: HOME_IC.racha + `<b>${st}</b>` });
  tap(racha, () => go('estadisticas'));
  const bar = h('header', { class: 'appbar home' }, h('div', { class: 'brand' }, h('img', { class: 'brandmark', src: 'icons/logo.svg', width: 30, height: 30, alt: '' }), wordmark()), h('div', { class: 'grow' }), racha, salir);
  const w = layout({ bar, tab: 'inicio', cls: 'home' });
  w.append(h('div', { class: 'hello' }, h('h2', {}, `${saludo()}, Nuria`), h('div', { class: 'date' }, fechaLarga())));
  w.append(prepBanner);
  // Misión de hoy, sobre la imagen del día
  const len = d.mission.plan ? d.mission.plan.length : s.missionLen;
  const idx = d.mission.idx;
  const mdone = d.mission.done;
  const dots = h('div', { class: 'dots' });
  for (let i = 0; i < len; i++) dots.append(h('i', { class: i < idx ? (d.mission.results[i] >= 0.6 ? 'on' : 'half') : '' }));
  const mbtn = h('button', { class: 'btn', type: 'button' }, mdone ? 'Seguir en modo libre' : idx > 0 ? `Continuar (${idx} de ${len})` : 'Empezar');
  tap(mbtn, () => go(mdone ? 'libre' : 'mision'));
  const pod = pictureOfDay();
  const hero = h('section', { class: 'hero' + (mdone ? ' done' : '') + (pod ? ' pic' : '') });
  if (pod) {
    const tag = h('button', { class: 'hero-tag', type: 'button', 'aria-label': `Imagen del día: ${pod.label}. Toca para verla entera` }, h('small', {}, 'Imagen del día'), h('b', {}, pod.label));
    tap(tag, () => podSheet(pod));
    hero.append(h('div', { class: 'hero-pic' }, img(pod)), tag);
  }
  hero.append(h('div', { class: 'hero-body' },
    h('div', { class: 'kick' }, mdone ? '¡Completada!' : 'Entrenamiento diario'),
    h('h2', {}, 'Misión de hoy'),
    h('div', { class: 'sub' }, mdone ? 'Muy bien. Si te apetece, puedes seguir un rato más.' : `${len} retos variados · unos 10 minutos`),
    dots, mbtn));
  w.append(hero);
  // Accesos: modo libre y pueblo
  const libre = h('button', { class: 'tile', type: 'button' }, h('span', { class: 'aic', html: HOME_IC.libre }), h('b', {}, 'Modo libre'), h('small', {}, 'Tú eliges el nivel'));
  tap(libre, () => go('libre'));
  w.append(h('div', { class: 'tiles' }, libre, townTile(go)));
}
// La imagen del día, entera y con su pie
function podSheet(pod) {
  const ok = h('button', { class: 'btn ghost', type: 'button', 'data-back': true }, 'Cerrar');
  tap(ok, hideSheet);
  openSheet(h('div', { class: 'in podsheet' }, h('div', { class: 'podimg' }, img(pod)), h('h3', {}, pod.label), pod.caption ? h('p', { class: 'ex muted' }, pod.caption) : null, ok));
}

const HOME_IC = {
  salir: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 4H6.5A2.5 2.5 0 0 0 4 6.5v11A2.5 2.5 0 0 0 6.5 20H10"/><path d="M15.5 7.5L20 12l-4.5 4.5M20 12H9.5"/></svg>',
  libre: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7.4 8.4C5.5 8.4 4 10 4 12s1.5 3.6 3.4 3.6c3.6 0 5.6-7.2 9.2-7.2 1.9 0 3.4 1.6 3.4 3.6s-1.5 3.6-3.4 3.6c-3.6 0-5.6-7.2-9.2-7.2z"/></svg>',
  racha: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.6 2.8c.4 3-1.6 4.6-3 6.3C8.3 10.7 7 12.4 7 15a5 5 0 0 0 10 0c0-2.1-.9-3.7-2-5 .1 1.4-.4 2.6-1.4 3.1.3-3.7-.6-7.3-1-10.3z" fill="currentColor"/></svg>',
};
// Sello del final de la misión y del modo libre
const SEAL = '<svg viewBox="0 0 96 96" fill="none"><circle cx="48" cy="48" r="44" fill="#F6EBD5"/><circle cx="48" cy="48" r="44" stroke="#D9AC55" stroke-width="2"/><circle cx="48" cy="48" r="33" fill="#0B5D3B"/><g stroke="#B7832A" stroke-width="2" stroke-linecap="round"><path d="M17 56c3 9 10 16 19 19M79 56c-3 9-10 16-19 19"/><path d="M19 47l-4-3M17 55l-5-1M21 63l-4 1M27 70l-2 4M77 47l4-3M79 55l5-1M75 63l4 1M69 70l2 4"/></g><path d="M35 49l9 9 18-19" stroke="#FBF6EA" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

// Banner de preparación de imágenes para usar sin conexión
const prepBanner = h('div', { class: 'prep', hidden: true }, h('span', {}, 'Guardando imágenes para usar sin conexión…'), h('div', { class: 'track' }, h('i')), h('b', {}, ''));
async function prepareImages() {
  try {
    const miss = await missingImages(C.imageUrls());
    if (!miss.length || !navigator.onLine) return;
    prepBanner.hidden = false;
    const bar = prepBanner.querySelector('i'), lab = prepBanner.querySelector('b');
    await precacheImages(miss, (k, n) => { bar.style.width = (100 * k / n) + '%'; lab.textContent = Math.round(100 * k / n) + ' %'; });
    prepBanner.hidden = true;
  } catch (e) { prepBanner.hidden = true; }
}

// ---------------- Juego ----------------
// Nivel propio de cada juego elegido desde «Juegos» (se adapta igual que el del día)
function gameLevel(id) { const m = get('gameLv', {}); return m[id] || { level: 3, lowRun: 0 }; }
// Nivel del modo libre: lo elige Nuria al entrar y luego se adapta solo
const freeLevel = (d) => (d.fl ? d.fl.level : d.level);

// Hoja para cambiar de nivel (modo libre y juegos)
function levelSheet(cur, title, onPick) {
  const box = h('div', { class: 'in' }, h('h3', {}, title), h('p', { class: 'ex' }, 'El 1 es el más suave y el 10 el más difícil. Después se sigue adaptando solo.'));
  const grid = h('div', { class: 'lvpick' });
  for (let i = 1; i <= 10; i++) {
    const b = h('button', { class: 'lvb', type: 'button', 'aria-pressed': String(i === cur) }, String(i));
    tap(b, () => { hideSheet(); if (i !== cur) onPick(i); }, 60);
    grid.append(b);
  }
  const keep = h('button', { class: 'btn ghost mt', type: 'button', 'data-back': true }, `Seguir en el nivel ${cur}`);
  tap(keep, hideSheet);
  box.append(grid, h('div', { class: 'lvends' }, h('span', {}, 'Más suave'), h('span', {}, 'Más difícil')), keep);
  openSheet(box);
}
const CARET = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>';
function saveGameLevel(id, o) { const m = get('gameLv', {}); m[id] = o; set('gameLv', m); }
// Botón de cerrar de la cabecera de los retos
const closeBtn = (label, fn) => { const b = h('button', { class: 'iconbtn close', type: 'button', 'aria-label': label, html: ICON.close }); tap(b, fn); return b; };
const closeBar = (title, sub, label, fn) => h('header', { class: 'appbar play' }, closeBtn(label, fn), h('div', { class: 'bt' }, h('h1', {}, title), sub ? h('div', { class: 'bs' }, sub) : null));

function play(mode, gameId) {
  const s = settings();
  const d = day();
  if (mode === 'mission') {
    if (d.mission.done) { go('libre'); return; }
    if (!d.mission.plan) { d.mission.plan = missionPlan(s.missionLen); d.mission.ms = 0; saveDay(d); }
  }
  const started = Date.now();
  let session = { n: 0, s: 0, noSound: false };
  let timerInt = null;
  leaveCurrent = () => { clearInterval(timerInt); addDuration(Date.now() - started, mode); };

  const exit = () => {
    const box = h('div', { class: 'in' }, h('h3', {}, '¿Quieres parar?'), h('p', { class: 'ex' }, 'Tu progreso queda guardado. Puedes continuar cuando quieras.'));
    const keep = h('button', { class: 'btn', type: 'button', 'data-back': true }, 'Seguir jugando');
    const out = h('button', { class: 'btn ghost mt', type: 'button' }, mode === 'free' && session.n ? 'Terminar y ver resumen' : mode === 'game' ? 'Volver a los juegos' : 'Salir al inicio');
    tap(keep, hideSheet);
    tap(out, () => { hideSheet(); if (mode === 'free' && session.n) freeSummary(); else go(mode === 'game' ? 'juegos' : 'inicio'); });
    box.append(keep, out);
    openSheet(box);
  };

  // Pantalla de final (misión o modo libre): sello, cifras y botones, todo en una pantalla
  function summaryScreen(title, kids, buttons) {
    screenBack = null;
    if (leaveCurrent) { const f = leaveCurrent; leaveCurrent = null; f(); }
    app.innerHTML = '';
    const w = layout({ bar: closeBar(mode === 'mission' ? 'Misión de hoy' : 'Modo libre', fechaLarga(), 'Volver al inicio', () => go('inicio')), cls: 'summary-view' });
    w.append(h('div', { class: 'summary' }, h('div', { class: 'seal', html: SEAL }), h('h2', {}, title), ...kids), h('div', { class: 'sumbtns' }, ...buttons));
  }
  function freeSummary() {
    const dd = day();
    const b = h('button', { class: 'btn', type: 'button' }, 'Volver al inicio'); tap(b, () => go('inicio'));
    summaryScreen('Buen rato de entrenamiento', [h('div', { class: 'kpis' }, kpi(session.n, 'retos'), kpi(fmtPct(session.n ? session.s / session.n : 0), 'acierto medio'), kpi(Math.floor(freeLevel(dd)), 'nivel alcanzado'))], [b]);
  }
  function missionSummary(bonus) {
    const dd = day();
    const res = dd.mission.results;
    const ok = res.filter((x) => x >= 0.6).length;
    const b1 = h('button', { class: 'btn', type: 'button' }, 'Seguir en modo libre'); tap(b1, () => go('libre'));
    const b3 = h('button', { class: 'btn sec', type: 'button' }, 'Ir a mi pueblo'); tap(b3, () => go('pueblo'));
    const b2 = h('button', { class: 'btn ghost', type: 'button' }, 'Volver al inicio'); tap(b2, () => go('inicio'));
    summaryScreen('¡Misión completada!', [
      h('p', { class: 'muted' }, `Racha: ${streak()} ${streak() === 1 ? 'día' : 'días'}`),
      h('div', { class: 'kpis' }, kpi(`${ok}/${res.length}`, 'retos bien'), settings().showTimer ? kpi(fmtMin(dd.mission.ms || 0), 'de juego') : kpi(String(res.reduce((a, x) => a + (x >= 0.85 ? 3 : x >= 0.6 ? 2 : 1), 0) + (bonus || 0)), 'monedas ganadas'), kpi(Math.floor(dd.level), 'nivel alcanzado')),
      bonus ? h('p', { class: 'reward center', html: `${COIN} +${bonus} monedas de plata extra para tu pueblo` }) : null], [b1, b3, b2]);
  }

  function next() {
    audioStop();
    const dd = day();
    screenBack = exit; // «Atrás» durante el juego pregunta antes de parar
    if (mode === 'mission' && dd.mission.idx >= dd.mission.plan.length) {
      dd.mission.done = true; saveDay(dd); markMission(); addPlata(5); missionSummary(5); return;
    }
    let ch;
    if (mode === 'game') {
      const gl = gameLevel(gameId);
      ch = gameChallenge(gameId, gl.level, dd.lastTheme[dd.lastTheme.length - 1]);
      if (!ch) {
        screenBack = null; app.innerHTML = '';
        const w = layout({ bar: appbar({ title: 'Juegos', back: () => go('juegos') }) });
        w.append(h('p', { class: 'muted' }, 'Este juego no está disponible ahora mismo. Prueba con otro.'));
        return;
      }
      if (ch.theme) { dd.lastTheme.push(ch.theme); dd.lastTheme = dd.lastTheme.slice(-8); saveDay(dd); }
    } else {
      const famWanted = mode === 'mission' ? dd.mission.plan[dd.mission.idx] : null;
      ch = nextChallenge(dd, famWanted, mode, mode === 'free' ? freeLevel(dd) : dd.level, session.noSound);
      noteChoice(dd, ch); saveDay(dd);
    }
    if (!ch.ex.sound) audioEnd();
    hideSheet();
    app.innerHTML = '';
    const total = mode === 'mission' ? dd.mission.plan.length : 0;
    const title = mode === 'mission' ? `Reto ${dd.mission.idx + 1} de ${total}` : mode === 'game' ? ch.ex.name : `Reto ${session.n + 1}`;
    const sub = mode === 'game' ? (ch.theme ? THEMES[ch.theme].short : '') : FAMS[ch.fam].name + (ch.theme ? ' · ' + THEMES[ch.theme].short : '');
    const timerEl = h('span', { class: 'chip soft' }, '0:00');
    // Nivel del reto en curso; en el modo libre y en los juegos se puede cambiar tocándolo
    let lvEl;
    if (mode === 'mission') lvEl = h('span', { class: 'chip' }, `Nivel ${ch.lv}`);
    else {
      lvEl = h('button', { class: 'chip lvchip', type: 'button', 'aria-label': `Nivel ${ch.lv}. Toca para cambiarlo` }, `Nivel ${ch.lv}`, h('span', { class: 'car', html: CARET }));
      tap(lvEl, () => levelSheet(ch.lv, mode === 'game' ? 'Nivel de este juego' : 'Cambiar de nivel', (i) => {
        if (finished) return;
        finished = true; clearInterval(timerInt);
        if (mode === 'game') saveGameLevel(gameId, { level: i, lowRun: 0 });
        else { const d2 = day(); d2.fl = { level: i, lowRun: 0 }; saveDay(d2); }
        next();
      }));
    }
    const bar = h('header', { class: 'appbar play fam-' + ch.fam },
      closeBtn(mode === 'game' ? 'Salir del juego' : 'Parar', exit),
      h('div', { class: 'bt' }, h('h1', {}, title), sub ? h('div', { class: 'bs' }, sub) : null),
      lvEl, s.showTimer ? timerEl : null);
    if (mode === 'mission') {
      const seg = h('div', { class: 'pseg', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(total), 'aria-valuenow': String(dd.mission.idx) });
      for (let i = 0; i < total; i++) seg.append(h('i', { class: i < dd.mission.idx ? (dd.mission.results[i] >= 0.6 ? 'on' : 'half') : i === dd.mission.idx ? 'cur' : '' }));
      bar.append(seg);
    }
    const w = layout({ bar, cls: 'play' + (ch.ex.game ? ' isgame' : '') });
    const stage = h('div', { class: 'stage ex-' + ch.ex.id + (ch.ex.game ? ' game' : '') });
    w.append(stage);
    // Retos con sonido en la misión o en el modo libre: se pueden cambiar por otro si ahora no se puede oír
    if (ch.ex.sound && mode !== 'game') {
      const sw = h('button', { class: 'swap-sound', type: 'button' }, 'Ahora no puedo oírlo: cambiar de reto');
      tap(sw, () => { if (finished) return; finished = true; clearInterval(timerInt); session.noSound = true; toast('Hasta que salgas, solo retos sin sonido'); next(); });
      w.append(sw);
    }
    const t0 = Date.now();
    clearInterval(timerInt);
    if (s.showTimer) timerInt = setInterval(() => { const t = Math.floor((Date.now() - t0) / 1000); timerEl.textContent = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; }, 1000);
    let finished = false;
    const done = (res) => {
      if (finished) return; finished = true;
      clearInterval(timerInt);
      const ms = Date.now() - t0;
      const score = clamp(res.score, 0, 1);
      const d2 = day();
      record({ ex: ch.ex.id, fam: ch.fam, theme: ch.theme, level: ch.lv, score, ms, items: ch.spec.items || [] });
      if (mode === 'game') { const gl = gameLevel(gameId); updateLevel(gl, score); saveGameLevel(gameId, gl); }
      else if (mode === 'free') { if (!d2.fl) d2.fl = { level: d2.level, lowRun: 0 }; updateLevel(d2.fl, score); }
      else updateLevel(d2, score);
      // Lo más alto que ha salido bien hoy: mañana se calienta un par de niveles por debajo
      if (mode !== 'game' && score >= 0.6) d2.top = Math.max(d2.top || 0, ch.lv);
      if (mode === 'mission') { d2.mission.results.push(score); d2.mission.idx++; d2.mission.ms = (d2.mission.ms || 0) + ms; }
      else if (mode === 'free') d2.free++;
      session.n++; session.s += score;
      saveDay(d2);
      const plata = reward(score);
      const text = (res.text || '') + `<div class="reward">${COIN} +${plata} ${plata === 1 ? 'moneda' : 'monedas'} de plata para tu pueblo</div>`;
      feedback({ good: score >= 0.6, title: verdict(score), text, item: res.item, button: mode === 'game' ? 'Otra partida' : 'Continuar' }, next);
    };
    window.__ch = ch; // para las pruebas automáticas
    try { ch.ex.mount(stage, ch.spec, done, { C, lv: ch.lv }); }
    catch (e) { console.error(e); stage.innerHTML = ''; finished = true; setTimeout(next, 10); }
  }

  // Modo libre: antes de empezar se elige el nivel (por defecto, el que lleva hoy)
  function freeStart() {
    screenBack = null;
    const dd = day();
    let sel = clamp(Math.floor(freeLevel(dd)), 1, 10);
    app.innerHTML = '';
    const w = layout({ bar: closeBar('Modo libre', 'Retos variados, sin final', 'Volver', () => go('inicio')), cls: 'freestart' });
    w.append(h('h2', { class: 'pagetitle' }, '¿En qué nivel empiezas?'));
    w.append(h('p', { class: 'muted' }, `Hoy vas por el nivel ${Math.floor(dd.level)}. Puedes elegir otro: después se adapta solo, sube si te sale bien y baja si cuesta.`));
    const grid = h('div', { class: 'lvpick big' });
    const start = h('button', { class: 'btn', type: 'button' }, '');
    const btns = [];
    const upd = () => { btns.forEach((b, i) => b.setAttribute('aria-pressed', String(i + 1 === sel))); start.textContent = `Empezar en el nivel ${sel}`; };
    for (let i = 1; i <= 10; i++) { const b = h('button', { class: 'lvb', type: 'button' }, String(i)); tap(b, () => { sel = i; upd(); }, 60); btns.push(b); grid.append(b); }
    tap(start, () => { const d2 = day(); d2.fl = { level: sel, lowRun: 0 }; saveDay(d2); next(); });
    upd();
    w.append(grid, h('div', { class: 'lvends' }, h('span', {}, 'Más suave'), h('span', {}, 'Más difícil')), h('div', { class: 'grow' }), start);
  }
  if (mode === 'free') freeStart(); else next();
}

// ---------------- Juegos ----------------
const GAME_ICONS = {
  escondida: '<rect x="2" y="9" width="4" height="6" rx="1"/><rect x="7" y="9" width="4" height="6" rx="1" class="f"/><rect x="12" y="9" width="4" height="6" rx="1"/><rect x="17" y="9" width="4" height="6" rx="1" class="g"/>',
  atril: '<rect x="2" y="13" width="20" height="4" rx="1"/><rect x="4" y="6" width="5" height="6" rx="1"/><rect x="10" y="6" width="5" height="6" rx="1" class="f"/><rect x="16" y="6" width="5" height="6" rx="1"/>',
  vecinas: '<circle cx="6" cy="6" r="2"/><circle cx="12" cy="6" r="2" class="f"/><circle cx="18" cy="6" r="2"/><circle cx="6" cy="12" r="2"/><circle cx="12" cy="12" r="2" class="f"/><circle cx="18" cy="12" r="2" class="f"/><circle cx="6" cy="18" r="2"/><circle cx="12" cy="18" r="2"/><circle cx="18" cy="18" r="2"/><path d="M12 6v6h6"/>',
  crucigrama: '<rect x="9" y="3" width="5" height="5"/><rect x="9" y="8" width="5" height="5" class="f"/><rect x="9" y="13" width="5" height="5"/><rect x="4" y="8" width="5" height="5"/><rect x="14" y="8" width="5" height="5"/><rect x="19" y="8" width="3" height="5"/>',
  grupos: '<rect x="3" y="4" width="18" height="3.5" rx="1.5" class="f"/><rect x="3" y="9" width="18" height="3.5" rx="1.5"/><rect x="3" y="14" width="18" height="3.5" rx="1.5"/><rect x="3" y="19" width="10" height="2" rx="1"/>',
  sopa: '<rect x="3" y="3" width="14" height="14" rx="2"/><path d="M6 7h8M6 10h8M6 13h5"/><circle cx="16" cy="16" r="4" class="f"/><path d="M19 19l3 3"/>',
  gemelas: '<rect x="3" y="8" width="8" height="11" rx="1.5"/><rect x="8" y="5" width="8" height="11" rx="1.5" class="f"/><rect x="13" y="8" width="8" height="11" rx="1.5"/>',
  hilera: '<path d="M6 8l3 4-3 4-3-4z" class="f"/><path d="M12 8l3 4-3 4-3-4z" class="f"/><path d="M18 8l3 4-3 4-3-4z" class="f"/>',
  solitario: '<rect x="4" y="5" width="9" height="13" rx="1.5" transform="rotate(-10 8 12)"/><rect x="10" y="5" width="9" height="13" rx="1.5" class="f" transform="rotate(8 15 12)"/>',
  combinar: '<rect x="3" y="7" width="7" height="7" rx="1.5"/><rect x="14" y="7" width="7" height="7" rx="1.5" class="f"/><path d="M10.5 10.5h3"/><path d="M6.5 12.5v-3M17.5 9v3"/>',
  sudoku: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M12 3v18M3 12h18"/><circle cx="7.5" cy="7.5" r="2" class="f"/><rect x="14.5" y="14.5" width="4" height="4" class="g"/>',
  nonograma: '<rect x="7" y="7" width="14" height="14" rx="1"/><rect x="7" y="7" width="4.6" height="4.6" class="f"/><rect x="11.6" y="11.6" width="4.6" height="4.6" class="f"/><rect x="16.2" y="7" width="4.6" height="4.6" class="f"/><path d="M3 9h2M3 14h2M9 3v2M14 3v2"/>',
  caminos: '<circle cx="5" cy="5" r="2.2" class="f"/><circle cx="19" cy="19" r="2.2" class="f"/><path d="M5 5v8h8v6h6"/><circle cx="19" cy="5" r="2.2" class="g"/><circle cx="5" cy="19" r="2.2" class="g"/>',
  bloques: '<rect x="3" y="3" width="6" height="6"/><rect x="9" y="3" width="6" height="6"/><rect x="9" y="9" width="6" height="6"/><rect x="15" y="9" width="6" height="6" class="f"/><rect x="15" y="15" width="6" height="6" class="f"/>',
  diferencias: '<rect x="2" y="5" width="9" height="14" rx="1.5"/><rect x="13" y="5" width="9" height="14" rx="1.5"/><circle cx="17.5" cy="10" r="2.5" class="f"/>',
  colorear: '<path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 2-2s-1-1.5-1-2.5 1-1.5 2-1.5h2a4 4 0 0 0 4-4c0-4.4-4-8-9-8z"/><circle cx="8" cy="10" r="1.6" class="f"/><circle cx="12" cy="7" r="1.6" class="g"/><circle cx="16" cy="10" r="1.6" class="f"/>',
  deslizante: '<rect x="3" y="3" width="5.5" height="5.5" rx="1"/><rect x="9.25" y="3" width="5.5" height="5.5" rx="1" class="f"/><rect x="15.5" y="3" width="5.5" height="5.5" rx="1"/><rect x="3" y="9.25" width="5.5" height="5.5" rx="1"/><rect x="9.25" y="9.25" width="5.5" height="5.5" rx="1"/><rect x="3" y="15.5" width="5.5" height="5.5" rx="1" class="f"/><rect x="9.25" y="15.5" width="5.5" height="5.5" rx="1"/><rect x="15.5" y="15.5" width="5.5" height="5.5" rx="1"/>',
  puzle: '<path d="M4 8h4a2 2 0 1 1 4 0h4v4a2 2 0 1 1 0 4v4H4z"/><path d="M12 12h4" class="g"/>',
  tablero: '<rect x="2.5" y="4" width="5.6" height="5.6" rx="1" class="f"/><rect x="9.2" y="4" width="5.6" height="5.6" rx="1" class="f"/><rect x="15.9" y="4" width="5.6" height="5.6" rx="1" class="f"/><rect x="15.9" y="10.7" width="5.6" height="5.6" rx="1"/><rect x="15.9" y="17.4" width="5.6" height="5.6" rx="1" class="g"/><path d="M3 14.5h9M3 18.5h6"/>',
  parejas: '<rect x="3" y="5" width="8" height="12" rx="1.5" class="f"/><rect x="13" y="5" width="8" height="12" rx="1.5"/><circle cx="17" cy="11" r="2"/>',
  eco: '<path d="M12 3.5c-3.5 0-5.8 2.8-5.8 6.5V14c0 2-1.1 3.2-2.4 4h16.4c-1.3-.8-2.4-2-2.4-4v-4c0-3.7-2.3-6.5-5.8-6.5z" class="f"/><circle cx="12" cy="20.4" r="1.5"/><path d="M19.6 5.2A7 7 0 0 1 21.4 9M4.4 5.2A7 7 0 0 0 2.6 9" class="gs"/>',
  escalera: '<path d="M3 20.5h18M4 20.5v-3.5h4v-4h4v-4h4v-4h4"/><circle cx="6" cy="14.6" r="1.3" class="f"/><circle cx="10" cy="10.6" r="1.3" class="f"/><circle cx="14" cy="6.6" r="1.3" class="f"/><circle cx="18" cy="2.8" r="1.3" class="gs f2"/>',
  parejas_son: '<rect x="3" y="5" width="8" height="12" rx="1.5" class="f"/><rect x="13" y="5" width="8" height="12" rx="1.5"/><path d="M17.6 14V8.6l2.2-.7"/><circle cx="16.5" cy="14.1" r="1.3" class="f"/>',
  melodia: '<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M7.25 19v-5.5M12 19v-5.5M16.75 19v-5.5"/><rect x="5.9" y="5" width="2.7" height="8.5" rx=".6" class="f"/><rect x="10.65" y="5" width="2.7" height="8.5" rx=".6" class="f"/><rect x="15.4" y="5" width="2.7" height="8.5" rx=".6" class="f"/>',
  palmas: '<rect x="5" y="2.5" width="14" height="19" rx="2.2"/><circle cx="12" cy="8.6" r="2.6" class="f"/><path d="M8.4 15.2h7.2M8.4 18.2h7.2" class="gs"/>',
  distinto: '<path d="M2.5 12h2l1.4-4 2 8 1.4-4h1.2"/><path d="M12.5 12h1.4l1.6-6.5 2.2 13 1.6-6.5h2.2" class="gs"/>',
};
// [título, juegos, título corto para la pestaña]
const GAME_SECTIONS = [
  ['Palabras', [['escondida', 'Adivina la palabra con pistas de colores'], ['tablero', 'Cruza palabras en un tablero, a tu ritmo'], ['atril', 'Forma palabras con unas fichas'], ['vecinas', 'Une letras que se tocan'], ['crucigrama', 'Pequeño y con definiciones sencillas'], ['grupos', 'Dieciséis palabras, cuatro grupos'], ['sopa', 'Busca las palabras escondidas']]],
  ['Fichas y lógica', [['gemelas', 'Empareja fichas libres del montón'], ['hilera', 'Alinea tres azulejos iguales'], ['solitario', 'Con baraja española, una más o una menos'], ['combinar', 'Junta letras iguales para subir'], ['sudoku', 'Cada figura una vez por fila y columna'], ['nonograma', 'Pinta las casillas que dicen los números'], ['caminos', 'Une los puntos del mismo color'], ['bloques', 'Encaja todas las piezas']]],
  ['Con cuadros e imágenes', [['diferencias', 'Compara dos imágenes casi iguales'], ['colorear', 'Colorea un cuadro por números'], ['deslizante', 'Ordena el cuadro moviendo piezas'], ['puzle', 'Recompón una imagen'], ['parejas', 'Encuentra las cartas iguales']]],
  ['Música', [['eco', 'Escucha las campanas y repite el toque'], ['melodia', 'Toca melodías conocidas en un teclado'], ['palmas', 'Repite el ritmo con palmas'], ['escalera', 'Ordena campanas de grave a aguda'], ['parejas_son', 'Parejas que se escuchan'], ['distinto', 'Encuentra la versión que cambia']]],
];
// Con «Sin sonido» el grupo de música se oculta
const gameSections = () => (settings().sound === false ? GAME_SECTIONS.filter(([t]) => t !== 'Música') : GAME_SECTIONS);
const SECTION_TAB = { 'Palabras': 'Palabras', 'Fichas y lógica': 'Fichas', 'Con cuadros e imágenes': 'Cuadros', 'Música': 'Música' };
// Juegos: una pestaña por grupo, como en las apps; cada grupo cabe en una pantalla
function games() {
  const n = gameSections().reduce((a, [, l]) => a + l.length, 0);
  const w = layout({ bar: appbar({ title: 'Juegos', sub: `${n} juegos para elegir` }), tab: 'juegos', cls: 'fill' });
  const lvs = get('gameLv', {});
  pager(w, GAME_SECTIONS.map(([title, list], si) => [SECTION_TAB[title], (page) => {
    if (title === 'Música' && settings().sound === false) {
      const on = h('button', { class: 'btn sec small mt', type: 'button' }, 'Activar el sonido');
      tap(on, () => { const x = settings(); x.sound = true; saveSettings(x); go('juegos'); });
      page.append(h('div', { class: 'card' }, h('div', { class: 'mu-off' }, h('span', { class: 'mu-volic', html: '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/></svg>' }), h('p', { class: 'muted', style: { margin: 0 } }, 'Hay seis juegos con sonido, pero ahora está elegido «Sin sonido» en Ajustes.')), on));
      return;
    }
    const grid = h('div', { class: 'games s' + si });
    for (const [id, desc] of list) {
      const ex = exercise(id); if (!ex) continue;
      const lv = lvs[id] ? Math.floor(lvs[id].level) : 3;
      const b = h('button', { class: 'gcard', type: 'button', 'aria-label': `${ex.name}. ${desc}. Nivel ${lv}` },
        h('span', { class: 'gtop' }, h('span', { class: 'gic', html: `<svg viewBox="0 0 24 24">${GAME_ICONS[id] || ''}</svg>` }), h('span', { class: 'glv' }, `Nivel ${lv}`)),
        h('b', {}, ex.name), h('small', {}, desc));
      tap(b, () => go('juego/' + id));
      grid.append(b);
    }
    page.append(grid);
  }]), 'juegos');
}
const kpi = (v, l) => h('div', { class: 'kpi' }, h('b', {}, String(v)), h('span', {}, l));

// ---------------- Progreso (estadísticas) ----------------
// Cuatro páginas que se pasan deslizando: Semana, Mes, Aciertos y Temas. Cada una cabe en la pantalla.
function stats() {
  const days = get('days', {});
  const best = get('best', {});
  const today = dayKey();
  const w = layout({ bar: appbar({ title: 'Tu progreso', sub: 'Solo se guarda en este móvil' }), tab: 'estadisticas', cls: 'fill' });
  const last = (n) => Array.from({ length: n }, (_, i) => addDays(today, -(n - 1 - i)));
  const L30 = last(30).map((k) => days[k]).filter(Boolean);
  const active30 = L30.filter((x) => x.n > 0).length;
  const st = streak();
  const td = days[today] || { n: 0, s: 0 };
  const sec = (t) => h('h3', { class: 'section' }, t);
  const agg = (key) => { const o = {}; for (const D of L30) for (const [k, v] of Object.entries(D[key] || {})) { const x = o[k] || (o[k] = { n: 0, s: 0, ms: 0, l: 0 }); x.n += v.n; x.s += v.s; x.ms += v.ms; x.l += v.l || 0; } return o; };
  pager(w, [
    ['Semana', (p) => {
      p.append(h('div', { class: 'kpis' }, kpi(st, st === 1 ? 'día seguido' : 'días seguidos'), kpi(td.n, 'retos hoy'), kpi(Math.floor(day().level), 'nivel de hoy')));
      p.append(sec('Minutos de juego por día'));
      const wk = h('div', { class: 'week' });
      const L7 = last(7);
      const maxMin = Math.max(10, ...L7.map((k) => (days[k]?.dur || 0) / 60000));
      for (const k of L7) {
        const D = days[k]; const min = Math.round((D?.dur || 0) / 60000);
        const dd = parseDay(k);
        wk.append(h('div', { class: 'col' + (k === today ? ' today' : '') }, h('b', {}, min ? `${min}′` : ''), h('i', { class: min ? '' : 'zero', style: { height: Math.max(3, 100 * min / maxMin) + '%' } }), h('span', {}, 'DLMXJVS'[dd.getDay()])));
      }
      p.append(h('div', { class: 'card' }, wk));
      // Velocidad (separada de la precisión)
      const sp = (ks) => { let ms = 0, n = 0; for (const k of ks) { const D = days[k]; if (D) { ms += D.coordMs || 0; n += D.coordN || 0; } } return n ? ms / n / 1000 : null; };
      const a = sp(last(7)), b = sp(last(14).slice(0, 7));
      p.append(sec('Velocidad en coordinación'));
      p.append(h('div', { class: 'card' }, h('p', { style: { margin: 0 } }, a == null ? 'Aún no hay datos esta semana.' : `Esta semana: ${a.toFixed(1)} s de media por reto${b != null ? ` (semana anterior: ${b.toFixed(1)} s)` : ''}.`), h('p', { class: 'note' }, 'Se muestra aparte para no mezclar la rapidez con la precisión.')));
    }],
    ['Mes', (p) => {
      p.append(sec('Últimas cinco semanas'));
      const cal = h('div', { class: 'cal' });
      'LMXJVSD'.split('').forEach((c) => cal.append(h('span', { class: 'note center' }, c)));
      const start = (() => { let k = addDays(today, -34); while (parseDay(k).getDay() !== 1) k = addDays(k, -1); return k; })();
      for (let k = start; k <= today; k = addDays(k, 1)) {
        const n = days[k]?.n || 0;
        cal.append(h('i', { class: (n >= 20 ? 'l3' : n >= 10 ? 'l2' : n > 0 ? 'l1' : '') + (k === today ? ' today' : ''), title: k }));
      }
      p.append(h('div', { class: 'card' }, cal, h('div', { class: 'callegend' }, h('b', {}, `${active30} ${active30 === 1 ? 'día activo' : 'días activos'} en 30 días`), h('span', { class: 'grow' }), h('i'), h('i', { class: 'l1' }), h('i', { class: 'l2' }), h('i', { class: 'l3' }))));
      p.append(sec('Máximos personales'));
      p.append(h('div', { class: 'kpis' }, kpi(best.maxLevel || 0, 'nivel más alto'), kpi(Math.max(best.bestStreak || 0, st), 'mejor racha'), kpi(best.mostInDay || 0, 'retos en un día')));
      p.append(h('p', { class: 'note', style: { margin: 0 } }, `Sesión más larga: ${fmtMin(best.longestSession || 0)}.`));
    }],
    ['Aciertos', (p) => {
      p.append(sec('Acierto medio por semana'));
      const evo = h('div', { class: 'bars' });
      for (let wk = 7; wk >= 0; wk--) {
        const ks = Array.from({ length: 7 }, (_, i) => addDays(today, -(wk * 7 + i)));
        const n = ks.reduce((a, k) => a + (days[k]?.n || 0), 0), s = ks.reduce((a, k) => a + (days[k]?.s || 0), 0);
        const lv = ks.reduce((a, k) => Math.max(a, days[k]?.maxL || 0), 0);
        const lab = wk === 0 ? 'Esta' : wk === 1 ? 'Anterior' : `Hace ${wk}`;
        evo.append(bar(lab, n ? s / n : 0, n ? `${fmtPct(s / n)}` : '—', n ? `niv. ${lv}` : ''));
      }
      p.append(h('div', { class: 'card' }, evo));
      const fam = agg('fam');
      p.append(sec('Por tipo de ejercicio (30 días)'));
      const fb = h('div', { class: 'bars' });
      for (const [k, v] of Object.entries(FAMS)) { const x = fam[k]; fb.append(bar(v.name.split(' ')[0], x ? x.s / x.n : 0, x ? fmtPct(x.s / x.n) : '—')); }
      p.append(h('div', { class: 'card' }, fb));
    }],
    ['Temas', (p) => {
      const th = agg('th');
      p.append(sec('Acierto por tema (30 días)'));
      const tb = h('div', { class: 'bars' });
      for (const [k, v] of Object.entries(THEMES)) { const x = th[k]; tb.append(bar(v.short, x ? x.s / x.n : 0, x ? fmtPct(x.s / x.n) : '—')); }
      p.append(h('div', { class: 'card' }, tb, h('p', { class: 'note' }, 'Precisión: cuánto aciertas, sin contar el tiempo.')));
      p.append(h('p', { class: 'note mt' }, 'Estas cifras son indicadores de juego, no medidas clínicas. Solo se guardan en este móvil.'));
    }],
  ], 'progreso');
}
function bar(label, x, v, sub) {
  return h('div', { class: 'bar' }, h('span', {}, label, sub ? h('small', { class: 'note' }, ' ' + sub) : null), h('div', { class: 'track' }, h('i', { style: { width: Math.round(clamp(x, 0, 1) * 100) + '%' } })), h('span', { class: 'v' }, v));
}

// ---------------- Ajustes ----------------
// Lista agrupada, como los ajustes del móvil: lo que más se usa a mano y el resto en pantallas propias
function seg(values, current, onChange) {
  const w = h('div', { class: 'seg', role: 'group' });
  values.forEach(([v, lab]) => { const b = h('button', { type: 'button', 'aria-pressed': String(v === current) }, lab); tap(b, () => { w.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', 'false')); b.setAttribute('aria-pressed', 'true'); onChange(v); }, 100); w.append(b); });
  return w;
}
function settingRow(title, sub, control, stack = false) { return h('div', { class: 'setting' + (stack ? ' stack' : '') }, h('div', { class: 'lbl' }, h('b', {}, title), sub ? h('span', {}, sub) : null), control); }
const SET_IC = {
  texto: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 18l4.5-12 4.5 12M5.2 13.5h5.6"/><path d="M14.5 11.3c.6-.9 1.5-1.3 2.6-1.3 1.7 0 2.9 1 2.9 2.7V18m0-3.4c-.6-.4-1.5-.6-2.4-.6-1.7 0-3 .8-3 2.1 0 1.2 1 1.9 2.3 1.9 1.4 0 2.6-.8 3.1-2"/></svg>',
  sonido: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>',
  mision: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4.2"/><circle cx="12" cy="12" r=".9" fill="currentColor"/></svg>',
  opciones: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></svg>',
  temas: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="14" rx="2.5"/><path d="M3.5 15.5l4.5-4.5 4 4 2.5-2.5 6 6"/><circle cx="15.5" cy="9.5" r="1.5"/></svg>',
  ejercicios: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3.5h6v3a2 2 0 1 0 0 4v3h-3a2 2 0 1 1-4 0H4.5V9a2 2 0 1 0 0-4V3.5z" transform="translate(2 3)"/></svg>',
  copia: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M7 18.5h10.5a4 4 0 0 0 .6-8 6 6 0 0 0-11.6 1.3A3.4 3.4 0 0 0 7 18.5z"/><path d="M12 15.5v-5M9.8 12.6L12 10.4l2.2 2.2"/></svg>',
  contenido: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v10M8 10.5l4 4 4-4"/><path d="M4.5 15.5V18a1.5 1.5 0 0 0 1.5 1.5h12a1.5 1.5 0 0 0 1.5-1.5v-2.5"/></svg>',
  acerca: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.8h.01"/></svg>',
};
// Fila de una lista: icono, texto, valor y flecha (o interruptor)
function lrow({ icon, tone = '', title, sub, value, onTap, toggle }) {
  const kids = [icon ? h('span', { class: 'lic ' + tone, html: SET_IC[icon] }) : null, h('span', { class: 'lt' }, h('b', {}, title), sub ? h('small', {}, sub) : null)];
  if (toggle) {
    const r = h('button', { class: 'lrow', type: 'button', role: 'switch', 'aria-checked': String(!!toggle.on) }, ...kids, h('span', { class: 'switch' }, h('i')));
    tap(r, () => { const v = r.getAttribute('aria-checked') !== 'true'; r.setAttribute('aria-checked', String(v)); toggle.change(v); }, 200);
    return r;
  }
  const r = h(onTap ? 'button' : 'div', { class: 'lrow' + (onTap ? ' nav' : ''), type: onTap ? 'button' : null }, ...kids, value != null ? h('span', { class: 'lv' }, value) : null, onTap ? h('span', { class: 'chev', html: ICON.chev }) : null);
  if (onTap) tap(r, onTap);
  return r;
}
const group = (title, ...rows) => [title ? h('h3', { class: 'lhead' }, title) : null, h('div', { class: 'list' }, ...rows)].filter(Boolean);
// Hoja para elegir un valor de una lista
function choiceSheet(title, note, values, current, onPick) {
  const box = h('div', { class: 'in' }, h('h3', {}, title), note ? h('p', { class: 'ex' }, note) : null);
  const l = h('div', { class: 'choices' });
  values.forEach(([v, lab, sub, style]) => {
    const b = h('button', { class: 'choice', type: 'button', 'aria-pressed': String(v === current) }, h('span', { class: 'ct' }, h('b', { style }, lab), sub ? h('small', {}, sub) : null), h('span', { class: 'ck', html: ICON.check }));
    tap(b, () => { hideSheet(); if (v !== current) onPick(v); }, 100);
    l.append(b);
  });
  const cancel = h('button', { class: 'btn ghost mt', type: 'button', 'data-back': true }, 'Cancelar'); tap(cancel, hideSheet);
  box.append(l, cancel);
  openSheet(box);
}
const upd = (f) => { const x = settings(); f(x); saveSettings(x); applySettings(); };
// Fila «cuánto sale» (Nunca / Poco / Normal / Mucho) que abre una hoja para elegir
const AMOUNTS = [[0, 'Nunca', 'No sale'], [1, 'Poco'], [2, 'Normal'], [3, 'Mucho']];
function amountRow(title, cur, onSet) {
  const r = lrow({ title, value: AMOUNTS[cur ?? 2][1], onTap: () => choiceSheet(title, '¿Cuánto quieres que salga?', AMOUNTS, cur ?? 2, (v) => { cur = v; onSet(v); r.querySelector('.lv').textContent = AMOUNTS[v][1]; }) });
  return r;
}
const TEXT_SIZES = [[1, 'Normal', null, { fontSize: '1.05rem' }], [2, 'Grande', null, { fontSize: '1.2rem' }], [3, 'Muy grande', null, { fontSize: '1.35rem' }]];
const MEM_TIME = [['libre', 'Tú decides', 'La pantalla espera a que pulses «Ya lo tengo»'], ['auto', 'Pasa sola', 'Pasa al cabo de un rato, sin cuenta atrás']];
const fechaCopia = (d) => `${d.getDate()} de ${MESES[d.getMonth()]} de ${d.getFullYear()}`;
const fechaCorta = (d) => `${d.getDate()} ${MESES[d.getMonth()].slice(0, 3)}.`;

function settingsScreen() {
  const s = settings();
  const w = layout({ bar: appbar({ title: 'Ajustes' }), tab: 'ajustes', cls: 'settings' });
  const nOn = (o) => Object.values(o).filter((v) => v > 0).length;
  const last = get('lastBackup', null);
  w.append(
    ...group('Juego',
      lrow({ icon: 'texto', title: 'Tamaño del texto', value: TEXT_SIZES.find(([v]) => v === s.textSize)?.[1] || 'Normal', onTap: () => choiceSheet('Tamaño del texto', 'Se aplica a toda la aplicación.', TEXT_SIZES, settings().textSize, (v) => { upd((x) => (x.textSize = v)); go('ajustes'); }) }),
      lrow({ icon: 'sonido', tone: 'plum', title: 'Sonido', sub: s.sound !== false ? 'Con juegos de música' : 'Sin juegos de música', toggle: { on: s.sound !== false, change: (v) => { upd((x) => (x.sound = v)); const sb = app.querySelector('.lrow[role=switch] small'); if (sb) sb.textContent = v ? 'Con juegos de música' : 'Sin juegos de música'; } } }),
      lrow({ icon: 'mision', tone: 'gold', title: 'Retos en la misión', value: String(s.missionLen), onTap: () => choiceSheet('Retos en la misión diaria', 'Unos 10 minutos con 10 retos.', [[8, '8 retos'], [10, '10 retos'], [12, '12 retos']], settings().missionLen, (v) => { upd((x) => (x.missionLen = v)); go('ajustes'); }) }),
      lrow({ icon: 'opciones', tone: 'night', title: 'Cómo se juega', sub: 'Memorizar, comprobar, tiempo…', onTap: () => go('ajustes/opciones') })),
    ...group('Qué sale',
      lrow({ icon: 'temas', tone: 'gold', title: 'Temas', value: `${nOn(s.themes)} de ${Object.keys(THEMES).length}`, onTap: () => go('ajustes/temas') }),
      lrow({ icon: 'ejercicios', title: 'Tipos de ejercicio', value: `${nOn(s.fams)} de ${Object.keys(FAMS).length}`, onTap: () => go('ajustes/ejercicios') })),
    ...group('Tus datos',
      lrow({ icon: 'copia', tone: 'night', title: 'Copia de seguridad', value: last ? fechaCorta(new Date(last)) : 'Ninguna', onTap: () => go('ajustes/copia') }),
      lrow({ icon: 'contenido', title: 'Contenido y créditos', onTap: () => go('ajustes/contenido') }),
      lrow({ icon: 'acerca', tone: 'night', title: 'Acerca de NURiA', onTap: () => go('ajustes/acerca') })),
  );
}
// Subpantallas de Ajustes
const subLayout = (title, sub) => layout({ bar: appbar({ title, sub, back: () => go('ajustes') }), tab: 'ajustes', cls: 'settings' });
const SUBSETTINGS = {
  opciones() {
    const s = settings();
    const w = subLayout('Cómo se juega');
    w.append(...group(null, settingRow('Al memorizar', 'Nunca hay cuenta atrás.', seg(MEM_TIME.map(([v, l]) => [v, l]), s.memTime, (v) => upd((x) => (x.memTime = v))), true)));
    w.append(...group(null,
      lrow({ title: 'Confirmar respuestas', sub: 'Primero eliges y luego pulsas «Comprobar»', toggle: { on: s.confirm, change: (v) => upd((x) => (x.confirm = v)) } }),
      lrow({ title: 'Mostrar el tiempo jugado', sub: 'Solo informativo; nunca hay límite', toggle: { on: s.showTimer, change: (v) => upd((x) => (x.showTimer = v)) } }),
      lrow({ title: 'Reducir animaciones', toggle: { on: s.reduceMotion, change: (v) => upd((x) => (x.reduceMotion = v)) } })));
  },
  temas() {
    const s = settings();
    const w = subLayout('Temas', 'Cuánto sale cada uno');
    w.append(...group(null, ...Object.entries(THEMES).map(([k, t]) => amountRow(t.name, s.themes[k], (v) => upd((x) => (x.themes[k] = v))))));
    w.append(h('p', { class: 'note lnote' }, 'Los temas son solo la ambientación: imágenes y palabras. Ningún reto pide saber nada de ellos.'));
  },
  ejercicios() {
    const s = settings();
    const w = subLayout('Tipos de ejercicio', 'Cuánto sale cada uno');
    w.append(...group(null, ...Object.entries(FAMS).map(([k, t]) => amountRow(t.name, s.fams[k], (v) => upd((x) => { x.fams[k] = v; if (Object.values(x.fams).every((y) => y === 0)) x.fams.lang = 1; })))));
  },
  copia() {
    const w = subLayout('Copia de seguridad');
    w.append(backupCard());
  },
  contenido() {
    const w = subLayout('Contenido y créditos');
    const info = h('p', { class: 'muted', style: { marginTop: 0 } }, `Versión ${C.db.manifest.version} · ${C.db.items.length} fichas culturales.`);
    const prog = h('p', { class: 'note' });
    const ub = h('button', { class: 'btn night', type: 'button' }, 'Actualizar contenido');
    tap(ub, async () => {
      ub.disabled = true; ub.textContent = 'Buscando novedades…'; prog.textContent = '';
      try {
        const r = await updateContent((k, n) => { prog.textContent = `Guardando imágenes: ${k} de ${n}`; });
        const parts = [];
        if (r.newPacks.length) parts.push(`Nuevos: ${r.newPacks.join(', ')}.`);
        if (r.updated.length) parts.push(`Actualizados: ${r.updated.join(', ')}.`);
        if (!parts.length) parts.push('Ya tenías el contenido más reciente.');
        if (r.errors.length) parts.push(`No se pudo actualizar: ${r.errors.join('; ')}. Se conserva la versión anterior.`);
        if (r.images.fail) parts.push(`${r.images.fail} imágenes no se pudieron guardar; se reintentará más adelante.`);
        prog.textContent = parts.join(' ');
        info.textContent = `Versión ${C.db.manifest.version} · ${C.db.items.length} fichas culturales.`;
      } catch (e) { prog.textContent = e.message; }
      ub.disabled = false; ub.textContent = 'Actualizar contenido';
    });
    w.append(h('div', { class: 'card' }, info, h('p', { class: 'note' }, 'Descarga los paquetes nuevos de retos e imágenes que hayamos publicado. Nada sale de tu móvil.'), ub, prog));
    w.append(...group(null, lrow({ icon: 'temas', tone: 'gold', title: 'Créditos', sub: 'Autoría de imágenes, diccionario y tipografías', onTap: () => go('creditos') })));
  },
  acerca() {
    const w = subLayout('Acerca de NURiA');
    const del = h('button', { class: 'btn ghost', type: 'button' }, 'Borrar estadísticas');
    let armed = false;
    tap(del, () => { if (!armed) { armed = true; del.textContent = 'Pulsa otra vez para borrar todo'; setTimeout(() => { armed = false; del.textContent = 'Borrar estadísticas'; }, 4000); return; } resetAll(); toast('Estadísticas borradas'); go('inicio'); });
    w.append(h('div', { class: 'card about' },
      h('img', { class: 'aboutmark', src: 'icons/logo.svg', width: 72, height: 72, alt: '' }),
      wordmark('big'),
      h('p', {}, 'NURiA es un juego para ejercitar la atención, la memoria, el lenguaje, el razonamiento y la coordinación.'),
      h('p', { class: 'note' }, 'Es un juego, no una herramienta médica, y no sustituye ningún tratamiento. Las estadísticas se guardan solo en este móvil y no se envían a ningún sitio.')));
    w.append(h('div', { class: 'card' }, del, h('p', { class: 'note' }, 'Borrar las estadísticas no toca el pueblo ni el nivel de cada juego.')));
  },
};

// Copia de seguridad: guardar el progreso en un archivo y recuperarlo en otro móvil
function backupCard() {
  const last = get('lastBackup', null);
  const lastTxt = h('p', { class: 'note' }, last ? `Última copia: ${fechaCopia(new Date(last))}.` : 'Todavía no has guardado ninguna copia.');
  const made = () => { set('lastBackup', new Date().toISOString()); lastTxt.textContent = `Última copia: ${fechaCopia(new Date())}.`; };
  const build = () => { const name = `nuria-copia-${dayKey()}.json`; const txt = JSON.stringify(exportProgress()); return { name, txt }; };
  const download = () => {
    const { name, txt } = build();
    const url = URL.createObjectURL(new Blob([txt], { type: 'application/json' }));
    const a = h('a', { href: url, download: name }); document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    made(); toast('Copia guardada en la carpeta de descargas.', 3500);
  };
  let canShare = false;
  try { canShare = !!(navigator.share && navigator.canShare && navigator.canShare({ files: [new File(['{}'], 'x.json', { type: 'application/json' })] })); } catch (e) { canShare = false; }
  const kids = [h('p', {}, 'Guarda en un archivo todo lo que llevas: estadísticas, pueblo, nivel de cada juego y ajustes. Si cambias de móvil, abre NURiA en el nuevo y recupera ese archivo.')];
  if (canShare) {
    const sb = h('button', { class: 'btn', type: 'button' }, 'Enviar copia');
    tap(sb, async () => {
      const { name, txt } = build();
      try { await navigator.share({ files: [new File([txt], name, { type: 'application/json' })], title: 'Copia de NURiA' }); made(); toast('Copia enviada.'); }
      catch (e) { if (!e || e.name !== 'AbortError') download(); }
    });
    kids.push(sb, h('p', { class: 'note' }, 'Por ejemplo, mándatela por WhatsApp o por correo para tenerla guardada.'));
  }
  const db = h('button', { class: 'btn' + (canShare ? ' ghost' : ''), type: 'button' }, 'Descargar copia'); tap(db, download);
  const input = h('input', { type: 'file', hidden: true });
  const rb = h('button', { class: 'btn ghost mt', type: 'button' }, 'Recuperar una copia');
  tap(rb, () => { input.value = ''; input.click(); });
  input.addEventListener('change', async () => {
    const f = input.files && input.files[0];
    if (!f) return;
    let obj, fecha;
    try {
      if (f.size > 5e6) throw new SyntaxError('grande');
      obj = JSON.parse(await f.text());
      fecha = checkBackup(obj);
    } catch (e) { toast(e instanceof SyntaxError ? 'Este archivo no es una copia de NURiA.' : e.message, 4500); return; }
    let town = '';
    try { const t = obj.data.pueblo; if (t) { const p = population(t); town = ` En esa copia, tu pueblo tiene ${p} vecinos.`; } } catch (e) { town = ''; }
    const ok = h('button', { class: 'btn', type: 'button' }, 'Recuperar');
    const no = h('button', { class: 'btn ghost mt', type: 'button', 'data-back': true }, 'Cancelar');
    tap(no, hideSheet);
    tap(ok, () => {
      try { importProgress(obj); } catch (e) { hideSheet(); toast(e.message, 4500); return; }
      hideSheet(); toast('Copia recuperada.');
      setTimeout(() => { history.replaceState(null, '', '#inicio'); location.reload(); }, 700);
    });
    const tt = $('#toast'); if (tt) tt.hidden = true;
    openSheet(h('div', { class: 'in town-sheet' }, h('h3', {}, 'Recuperar la copia'),
      h('p', { class: 'ex' }, `Copia${fecha ? ' del ' + fechaCopia(fecha) : ''}. Sustituirá lo que haya en este móvil: estadísticas, pueblo, nivel de cada juego y ajustes.${town}`), ok, no));
  });
  kids.push(db, rb, input, lastTxt);
  return h('div', { class: 'card' }, ...kids);
}

// ---------------- Créditos ----------------
async function credits() {
  const w = layout({ bar: appbar({ title: 'Créditos', back: () => go('ajustes/contenido') }), tab: 'ajustes', cls: 'settings' });
  w.append(h('p', { class: 'muted', style: { marginTop: 0 } }, 'Las imágenes proceden de Wikimedia Commons y son de dominio público o tienen licencias libres. Toca un título para ver su página original.'));
  w.append(h('div', { class: 'card' }, h('b', {}, 'Diccionario de los juegos de palabras'), h('p', { class: 'note' }, 'Lista de palabras basada en wordfreq (Robyn Speer y colaboradores, licencia CC BY-SA 4.0), filtrada con el diccionario ortográfico de español RLA-ES de LibreOffice.')));
  w.append(h('div', { class: 'card' }, h('b', {}, 'Tipografías'), h('p', { class: 'note' }, 'Fraunces (The Fraunces Project Authors) para los títulos y Figtree (The Figtree Project Authors) para el texto, ambas con licencia SIL Open Font License 1.1.')));
  const list = h('div', { class: 'card credits' });
  w.append(list);
  const its = C.all((x) => x.img && x.file);
  const cache = get('credits', {});
  const rows = {};
  for (const it of its) {
    const c = it.credit || cache[it.file] || null;
    const lic = h('div', { class: 'lic' }, c ? `${c.author ? 'Autor: ' + c.author + ' · ' : ''}${c.license || ''}` : 'Cargando autoría…');
    rows[it.file] = lic;
    list.append(h('div', { class: 'credit' }, img(it), h('div', {}, h('a', { href: 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(it.file.replace(/ /g, '_')), target: '_blank', rel: 'noopener' }, h('b', {}, it.label)), it.caption ? h('div', {}, it.caption) : null, lic)));
  }
  const need = its.filter((it) => !it.credit && !cache[it.file]).map((it) => it.file);
  if (!need.length) return;
  if (!navigator.onLine) { need.forEach((f) => (rows[f].textContent = 'Conéctate a internet para ver la autoría.')); return; }
  for (let i = 0; i < need.length; i += 40) {
    const batch = need.slice(i, i + 40);
    try {
      const url = 'https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&prop=imageinfo&iiprop=extmetadata&iiextmetadatafilter=Artist|LicenseShortName&titles=' + encodeURIComponent(batch.map((f) => 'File:' + f).join('|'));
      const r = await fetch(url); const j = await r.json();
      const norm = {}; for (const n of j.query.normalized || []) norm[n.to] = n.from;
      for (const p of Object.values(j.query.pages || {})) {
        const title = norm[p.title] || p.title; const file = title.replace(/^File:/, '');
        const md = p.imageinfo?.[0]?.extmetadata || {};
        const tmp = document.createElement('div'); tmp.innerHTML = md.Artist?.value || '';
        const c = { author: tmp.textContent.trim().slice(0, 120), license: md.LicenseShortName?.value || '' };
        cache[file] = c;
        if (rows[file]) rows[file].textContent = `${c.author ? 'Autor: ' + c.author + ' · ' : ''}${c.license}`;
      }
      set('credits', cache);
    } catch (e) { batch.forEach((f) => rows[f] && (rows[f].textContent = 'No se pudo cargar la autoría ahora.')); }
  }
}

// ---------------- Arranque ----------------
async function boot() {
  applySettings();
  try { await loadContent(); }
  catch (e) {
    app.innerHTML = '';
    app.append(h('div', { class: 'boot' }, h('div', { class: 'center' }, wordmark('big'), h('p', {}, 'No se ha podido cargar el contenido. Comprueba la conexión y vuelve a abrir la aplicación.'))));
    return;
  }
  // Como en una app: sin menú de «guardar imagen» al dejar el dedo pulsado
  document.addEventListener('contextmenu', (e) => { if (!e.target.closest('input,textarea,a[href]')) e.preventDefault(); });
  startNav();
  window.addEventListener('popstate', onPop);
  route();
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    try { await navigator.serviceWorker.register('sw.js'); } catch (e) {}
  }
  if (navigator.storage && navigator.storage.persist) { try { await navigator.storage.persist(); } catch (e) {} }
  prepareImages();
}
boot();
