// NurIA — aplicación principal
import { h, tap, img, toast, feedback, hideSheet, openSheet, ICON, iconBtn, $, wordmark, brandmark, setLearning } from './ui.js';
import { howTo, levelInfo, buttonsHelp, HOW_IDS, autoTheme } from './ayuda.js';
import { loadContent, C, missingImages, precacheImages, fetchContent, contentWaiting, lazyPack } from './content.js';
import { pantallaPruebas, cintaPruebas, escondido } from './pruebas.js'; // PRUEBAS
import { enPruebas } from './store.js'; // PRUEBAS
import { settings, saveSettings, day, saveDay, record, recordLeft, recordTime, addDuration, markMission, streak, get, set, THEMES, FAMS, resetAll, exportProgress, checkBackup, importProgress } from './store.js';
import { nextChallenge, noteChoice, updateLevel, missionPlan, verdict, exercise, gameChallenge, gameThemes } from './engine.js';
import { townTile, townScreen, population } from './pueblo.js';
import { bandaJuego, resultadoJuego, olvidaVuelta } from './encargos-pantalla.js';
import { houseScreen } from './casa.js';
import { peopleScreen } from './personajes.js';
import { LEVELS as TOWN_LEVELS, level as townLevel, setDif, town, towns } from './pueblo-datos.js';
import { earn, earnMission, rewardBox, rain, upTo, allPlus, plusTxt, coinsTxt, COIN, PLUS_AZAR } from './monedas.js';
import { baremoScreen, plusTag } from './baremo.js';
import { initArticulos, articleOfDay, articleCard, articleScreen, archiveScreen } from './articulos.js';
import { fechaLarga, dayKey, fmtMin, fmtPct, esc, pick, clamp, MESES } from './util.js';
import { end as audioEnd, stopAll as audioStop } from './sonido.js';
import { anim, deal, pop, burst, confetti, countUp, coinRain, clearFx, enter, watchPhases, buzz, canBuzz, click } from './anim.js';
import { stopwatch, fmtClock, canClock, CLOCK } from './reloj.js';
import { progressScreens } from './progreso.js';
import { offerInstall, installButton } from './instalar.js';
import { initFavoritos, isFav, favs, starBtn, favRow, favButton, favScreen } from './favoritos.js';
import { hasDuel, duelGames, duelDesc, duelSetup, duelRules, runDuel, DUEL_ICON, DUEL_HELP } from './duelo/nucleo.js';
import * as mio from './mio.js';
import { mioScreen, MIO } from './mio-pantalla.js';
import { cuantas } from './mio-entrada.js';
import { GRABACIONES, FUENTES } from './grabaciones.js';
import { applyTheme, motion, systemReduced, PALETAS, MODOS, LETRAS, DIBUJOS, MOVIMIENTOS } from './tema.js';
import { VERSION } from './version.js';
import { resumen as calidadElegida } from './calidad.js';
import { panelGraficos } from './graficos.js';
import { initVersiones, avisoVersion, buscaVersion, cambia } from './actualizar.js';

const app = $('#app');
let leaveCurrent = null; // limpieza al salir de una pantalla

const reduced = () => document.documentElement.classList.contains('rm');

// ---------------- Navegación ----------------
// Una aplicación web solo puede cerrarse sola (window.close) si su historial tiene una única entrada.
// Donde el navegador tiene CloseWatcher (Chrome y Samsung en Android) no se apila historial: el gesto
// «Atrás» lo atendemos nosotros (vuelve a la pantalla anterior) y en el inicio cierra la aplicación,
// igual que el botón «Salir». Sin CloseWatcher (iPhone, Firefox) se usa un historial corto que sigue
// el camino desde el inicio, para que «Atrás» tampoco tenga que recorrer todas las pantallas visitadas.
const CW = typeof window.CloseWatcher === 'function';
const curRoute = () => (location.hash || '').slice(1) || 'inicio';
// Un juego abierto desde los favoritos de Inicio vuelve a Inicio; los demás, a Juegos
let origin = 'juegos';
// Desde dónde se ha abierto «Las monedas»: Juegos o Ajustes
let monDe = 'juegos';
const verMonedas = (de) => { monDe = de; go('monedas'); };
const fromFav = (r) => r.startsWith('juego/') || r === 'favoritos';
let quien = null, alguien = null; // el personaje que se abre en el editor, y al que se acompaña por el pueblo
let entraAndando = false, saleAndando = false; // se entra en casa por la puerta, o se sale por ella al pueblo
// Botón de volver del pueblo y de la casa: paseando, primero deja el paseo (la pantalla pone en antes() qué hacer; true si ya está hecho)
const volverDe = (txt, a) => { const b = iconBtn(ICON.back, txt, () => { if (!(b.antes && b.antes())) go(a); }); return b; };
const parentOf = (r) => r === 'inicio' ? null : r === 'lomio' ? 'juegos' : r === 'monedas' ? monDe : r === 'casa' || r === 'paseo' || r === 'personajes' ? 'pueblo' : fromFav(r) ? origin : r.startsWith('progreso/') ? 'estadisticas' : r === 'creditos' ? 'ajustes/acerca' : r.startsWith('ajustes/') ? 'ajustes' : r.startsWith('articulos/') ? 'articulos' : 'inicio';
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
    if (!fromFav(r)) origin = 'juegos'; if (r !== 'pueblo' && !r.startsWith('juego/')) olvidaVuelta(); // al volver de un encargo, al mismo sitio
    app.innerHTML = '';
    if (r.startsWith('juego/') && exercise(r.slice(6))) play('game', r.slice(6));
    else if (r.startsWith('progreso/')) progress.detail(r.slice(9));
    else if (r.startsWith('articulos/')) leaveCurrent = articleScreen(r.slice(10));
    else if (r.startsWith('ajustes/') && SUBSETTINGS[r.slice(8)]) SUBSETTINGS[r.slice(8)]();
    else ({ inicio: home, mision: () => play('mission'), libre: () => play('free'), juegos: games, lomio: () => { leaveCurrent = mioScreen({ layout, appbar, pager, go: (x) => { if (x.startsWith('juego/')) origin = 'lomio'; go(x); }, back: () => go('juegos'), icon: (id) => GAME_ICONS[id] || '' }); }, favoritos: () => favScreen(() => go(origin)), monedas: monedasScreen, pueblo: () => { leaveCurrent = townScreen(app, volverDe('Volver', 'inicio'), { casa: (como) => { entraAndando = como === 'andar'; go('casa'); }, personajes: (id) => { quien = id || null; go('personajes'); }, aPie: saleAndando, sigue: alguien, juega: (id) => { origin = 'pueblo'; go('juego/' + id); } }); saleAndando = false; alguien = null; }, casa: () => { leaveCurrent = houseScreen(app, volverDe('Volver al pueblo', 'pueblo'), { entrada: entraAndando ? 'andar' : null, alPueblo: () => { saleAndando = true; go('pueblo'); }, personajes: (id) => { quien = id || null; go('personajes'); } }); entraAndando = false; }, personajes: () => { leaveCurrent = peopleScreen(app, volverDe('Volver al pueblo', 'pueblo'), { quien, verlo: (id) => { alguien = id; go('pueblo'); } }); quien = null; }, estadisticas: progress.main, ajustes: settingsScreen, creditos: credits, articulo: () => { leaveCurrent = articleScreen(); }, articulos: archiveScreen }[r] || home)();
    armBack();
    if (contentWaiting()) setTimeout(putContent, 600);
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
  pueblo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 20h18M5 20v-8l4.5-4L14 12v8"/><path d="M14 13V6l3-2.5L20 6v14M8.5 20v-4h2v4"/></svg>',
  ajustes: ICON.gear,
};
// El pueblo ocupa la pantalla entera, sin esta barra: se entra desde aquí y se sale con su botón de volver
const TABS = [['inicio', 'Inicio'], ['juegos', 'Juegos'], ['pueblo', 'Pueblo'], ['estadisticas', 'Progreso'], ['ajustes', 'Ajustes']];
const tabOf = (r) => (r === 'favoritos' || r === 'lomio' ? 'juegos' : r === 'monedas' ? monDe : r === 'creditos' || r.startsWith('ajustes') ? 'ajustes' : r.startsWith('progreso/') ? 'estadisticas' : r !== 'pueblo' && TABS.some(([t]) => t === r) ? r : null);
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
  if (tab) app.append(...[avisoVersion(), tabbar(tab)].filter(Boolean));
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
        ? 'Estás usando NurIA dentro del navegador. Para salir, cierra la pestaña o ve a la pantalla de inicio del móvil.'
        : 'Para salir, cierra esta pestaña o la ventana del navegador.';
  const ok = h('button', { class: 'btn', type: 'button', 'data-back': true }, 'Entendido');
  tap(ok, hideSheet);
  openSheet(h('div', { class: 'in' }, h('h3', {}, 'Para salir de NurIA'), h('p', { class: 'ex' }, how), h('p', { class: 'ex' }, 'Tu progreso se guarda solo en cada reto, así que puedes salir cuando quieras.'), ok));
}

// ---------------- Inicio ----------------
// Todo el inicio cabe en una pantalla: el artículo del día ocupa el espacio que sobre
function home() {
  const d = day(); const s = settings();
  const st = streak();
  const salir = h('button', { class: 'pillbtn', type: 'button', 'aria-label': 'Salir de NurIA', html: HOME_IC.salir + '<span>Salir</span>' });
  tap(salir, exitApp);
  const racha = h('button', { class: 'pillbtn streak' + (st ? ' on' : ''), type: 'button', 'aria-label': `${st} ${st === 1 ? 'día seguido' : 'días seguidos'}. Ver tu progreso`, html: HOME_IC.racha + `<b>${st}</b>` });
  tap(racha, () => go('estadisticas'));
  const bar = h('header', { class: 'appbar home' }, h('div', { class: 'brand' }, brandmark(30), wordmark()), h('div', { class: 'grow' }), racha, salir);
  const w = layout({ bar, tab: 'inicio', cls: 'home' });
  w.append(prepBanner);
  const art = articleCard();
  if (art) w.append(art);
  // Misión de hoy: tarjeta baja si está el artículo encima; si no, grande
  const len = d.mission.plan ? d.mission.plan.length : s.missionLen;
  const idx = d.mission.idx;
  const mdone = d.mission.done;
  const dots = h('div', { class: 'dots' });
  for (let i = 0; i < len; i++) dots.append(h('i', { class: i < idx ? (d.mission.results[i] >= 0.6 ? 'on' : 'half') : '' }));
  const mbtn = h('button', { class: 'btn', type: 'button' }, mdone ? (art ? 'Seguir' : 'Seguir con juegos al azar') : idx > 0 ? (art ? 'Continuar' : `Continuar (${idx} de ${len})`) : 'Empezar');
  tap(mbtn, () => go(mdone ? 'libre' : 'mision'));
  const hero = h('section', { class: 'hero' + (mdone ? ' done' : '') + (art ? ' mini' : '') });
  hero.append(h('div', { class: 'hero-body' },
    mdone && !art ? h('div', { class: 'kick' }, '¡Completada!') : null,
    h('h2', {}, 'Misión de hoy'),
    h('div', { class: 'sub' }, mdone ? (art ? '¡Completada! ¿Un rato más?' : 'Muy bien. Si te apetece, puedes seguir un rato más.') : art && idx > 0 ? `Llevas ${idx} de ${len} retos` : `${len} retos variados`),
    dots, mbtn));
  w.append(hero);
  const favRowEl = favRow();
  if (favRowEl) w.append(favRowEl);
  // Accesos: juegos al azar y pueblo
  const libre = h('button', { class: 'tile', type: 'button' }, h('span', { class: 'aic', html: HOME_IC.libre }), h('b', {}, 'Juegos al azar'), h('small', {}, 'Uno detrás de otro'));
  tap(libre, () => go('libre'));
  w.append(h('div', { class: 'tiles' }, libre, townTile(go)));
  fitHome(w);
}
// Aprieta el inicio por pasos (.t1 a .t5) hasta que cabe en la pantalla; se repite si cambia el alto (barra del navegador, aviso de arriba)
function fitHome(w) {
  const v = w.parentElement, T = ['t1', 't2', 't3', 't4', 't5'];
  const fit = () => { w.classList.remove(...T); for (const t of T) { if (v.scrollHeight <= v.clientHeight + 1) break; w.classList.add(t); } };
  fit();
  const ro = new ResizeObserver(() => { if (!v.isConnected) { ro.disconnect(); return; } fit(); });
  ro.observe(v); ro.observe(prepBanner);
}

const HOME_IC = {
  salir: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 4H6.5A2.5 2.5 0 0 0 4 6.5v11A2.5 2.5 0 0 0 6.5 20H10"/><path d="M15.5 7.5L20 12l-4.5 4.5M20 12H9.5"/></svg>',
  libre: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="4"/><g fill="currentColor" stroke="none"><circle cx="8.6" cy="8.6" r="1.45"/><circle cx="15.4" cy="8.6" r="1.45"/><circle cx="12" cy="12" r="1.45"/><circle cx="8.6" cy="15.4" r="1.45"/><circle cx="15.4" cy="15.4" r="1.45"/></g></svg>',
  racha: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.6 2.8c.4 3-1.6 4.6-3 6.3C8.3 10.7 7 12.4 7 15a5 5 0 0 0 10 0c0-2.1-.9-3.7-2-5 .1 1.4-.4 2.6-1.4 3.1.3-3.7-.6-7.3-1-10.3z" fill="currentColor"/></svg>',
};
// Sello del final de la misión y de los juegos al azar
const SEAL = '<svg viewBox="0 0 96 96" fill="none"><circle cx="48" cy="48" r="44" fill="var(--gold-soft)"/><circle cx="48" cy="48" r="44" stroke="var(--gold2)" stroke-width="2"/><circle cx="48" cy="48" r="33" fill="var(--fill)"/><g stroke="var(--gold-fill)" stroke-width="2" stroke-linecap="round"><path d="M17 56c3 9 10 16 19 19M79 56c-3 9-10 16-19 19"/><path d="M19 47l-4-3M17 55l-5-1M21 63l-4 1M27 70l-2 4M77 47l4-3M79 55l5-1M75 63l4 1M69 70l2 4"/></g><path d="M35 49l9 9 18-19" stroke="#FBF6EA" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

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
// Textos de los artículos de este mes y el siguiente, para leerlos sin conexión
async function prepareArticles() {
  if (!navigator.onLine) return;
  const m = +dayKey().slice(5, 7);
  for (const x of [m, m % 12 + 1]) await lazyPack('articulos-' + String(x).padStart(2, '0')).catch(() => {});
}
// Al abrir la app y al volver a ella se mira si hay una versión nueva, que se avisa (actualizar.js), y contenido nuevo, que
// se pone solo: artículos, retos e imágenes. Como mucho, una vez por minuto. Termina cuando ya se sabe si hay versión nueva
let looked = 0;
async function lookForNews() {
  if (!navigator.onLine || Date.now() - looked < 60000) return;
  looked = Date.now();
  fetchContent().then(putContent).catch(() => { /* sin conexión: otro rato */ });
  await buscaVersion();
}
// El contenido nuevo solo se pone en las pantallas con pestañas. Si llega durante un juego o una lectura, espera a que termine
const calm = () => !!app.querySelector(':scope>.tabbar') && $('#sheet').hidden;
let putting = false;
async function putContent() {
  if (putting || !contentWaiting() || !calm()) return;
  putting = true;
  try {
    const art = () => JSON.stringify(articleOfDay()), had = art();
    if (await loadContent({ ready: calm })) {
      if (curRoute() === 'inicio' && art() !== had) route();
      prepareImages(); prepareArticles();
    }
  } catch (e) { console.warn(e); }
  putting = false;
}
// La app puede quedarse abierta de un día para otro: al volver a ella, el inicio se pone al día
let shownDay = dayKey();
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible' || !C.db) return;
  if (shownDay !== dayKey()) {
    shownDay = dayKey();
    if (curRoute() === 'inicio' && $('#sheet').hidden) route();
    prepareArticles();
  }
  lookForNews();
});
window.addEventListener('online', () => { if (C.db) lookForNews(); });

// ---------------- Juego ----------------
let duelHow = 'solo'; // cómo se abre la próxima pantalla previa de un juego: 'solo' | 'dos' | 'bot'
// Nivel propio de cada juego elegido desde «Juegos» (se adapta igual que el del día)
function gameLevel(id) { const m = get('gameLv', {}); return m[id] || { level: 3, lowRun: 0 }; }
// El nivel, entero, con el que se empezaría ahora
const gameNow = (id) => clamp(Math.round(gameLevel(id).level), 1, 10);
// Nivel de los juegos al azar: lo elige Nuria al entrar y luego se adapta solo
const freeLevel = (d) => (d.fl ? d.fl.level : d.level);

// Hoja para cambiar de nivel (juegos al azar y juegos sueltos)
// info(nivel): qué cambia con cada nivel. Con él, tocar un número lo explica y se confirma con el botón; sin él, se cambia al tocar
function levelSheet(cur, title, onPick, more, info = null) {
  let sel = cur;
  const box = h('div', { class: 'in' }, h('h3', {}, title), h('p', { class: 'ex' }, 'El 1 es el más suave y el 10 el más difícil. Después se sigue adaptando solo.'));
  const grid = h('div', { class: 'lvpick' });
  for (let i = 1; i <= 10; i++) {
    const b = h('button', { class: 'lvb', type: 'button', 'aria-pressed': String(i === cur) }, String(i));
    tap(b, () => { if (info) { sel = i; upd(); } else { hideSheet(); if (i !== cur) onPick(i); } }, 60);
    grid.append(b);
  }
  const keep = h('button', { class: 'btn ghost mt', type: 'button', 'data-back': true }, `Seguir en el nivel ${cur}`);
  tap(keep, hideSheet);
  box.append(grid, h('div', { class: 'lvends' }, h('span', {}, 'Más suave'), h('span', {}, 'Más difícil')));
  const inf = info ? h('div', { class: 'lvinfo', 'aria-live': 'polite' }) : null, ok = h('button', { class: 'btn mt', type: 'button' });
  const upd = () => {
    [...grid.children].forEach((b, i) => b.setAttribute('aria-pressed', String(i + 1 === sel)));
    inf.replaceChildren(...info(sel).map((t) => h('span', {}, t)));
    ok.disabled = sel === cur; ok.textContent = sel === cur ? 'Elige otro nivel' : `Empezar otra en el nivel ${sel}`;
  };
  if (info) { tap(ok, () => { hideSheet(); onPick(sel); }); box.append(inf, ok); upd(); }
  if (more) { const b = h('button', { class: 'btn sec mt', type: 'button' }, more[0]); tap(b, () => { hideSheet(); more[1](); }); box.append(b); }
  box.append(keep);
  openSheet(box);
}
const CARET = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>';
function saveGameLevel(id, o) { const m = get('gameLv', {}); m[id] = o; set('gameLv', m); }
// Botón de cerrar de la cabecera de los retos
const closeBtn = (label, fn) => { const b = h('button', { class: 'iconbtn close', type: 'button', 'aria-label': label, html: ICON.close }); tap(b, fn); return b; };
const closeBar = (title, sub, label, fn, extra = null) => h('header', { class: 'appbar play' }, closeBtn(label, fn), h('div', { class: 'bt' }, h('h1', {}, title), sub ? h('div', { class: 'bs' }, sub) : null), extra);

// Instrucciones: salen solas antes de empezar cada juego hasta que se pulsa «Ocultar en adelante», que vale solo para ese juego.
// Después quedan en el botón «?», donde se puede volver a pedir que salgan.
const helpHidden = (id) => !howTo(id) || !!settings().noHelp[id];
const hideHelp = (id, v) => upd((x) => { if (v) x.noHelp[id] = 1; else delete x.noHelp[id]; });
const howList = (id) => h('ul', { class: 'howto' }, ...howTo(id).map((t) => h('li', {}, t)));
function howCard(id, onHide) {
  const off = h('button', { class: 'pillbtn', type: 'button' }, 'Ocultar en adelante');
  tap(off, () => { hideHelp(id, true); toast('Las instrucciones de este juego siguen en el botón «?».', 3200); onHide(); });
  return h('div', { class: 'howcard' }, h('div', { class: 'howhead' }, h('h3', { class: 'section' }, 'Cómo se juega'), off), howList(id));
}
// Botón «?»: cómo se juega y, en los juegos, qué tiene el nivel en el que se está. other: si devuelve true, ya ha enseñado otra cosa
function helpBtn(ex, lv = null, theme = null, other = null) {
  if (!howTo(ex.id)) return null;
  const b = h('button', { class: 'iconbtn helpbtn', type: 'button', 'aria-label': 'Cómo se juega' }, '?');
  tap(b, () => {
    if (other && other()) return;
    const info = lv ? levelInfo(ex.id, lv, theme) : null;
    const ok = h('button', { class: 'btn mt', type: 'button', 'data-back': true }, 'Entendido');
    tap(ok, hideSheet);
    openSheet(h('div', { class: 'in', role: 'dialog', 'aria-label': 'Cómo se juega' }, h('h3', {}, ex.name), howList(ex.id), buttonsHelp(ex.id),
      ...(info ? [h('p', { class: 'howlv' }, `En el nivel ${lv}`), h('div', { class: 'lvinfo' }, ...info.map((t) => h('span', {}, t)))] : []),
      h('div', { class: 'list mt' }, lrow({ title: 'Mostrar al empezar', toggle: { on: !helpHidden(ex.id), change: (v) => hideHelp(ex.id, !v) } })), ok));
  });
  return b;
}

// Línea con el tiempo al terminar una partida con reloj. Nunca cambia el acierto ni el nivel
function timeLine(ms, lv, { prev, saved, best }) {
  const txt = !saved ? (prev ? `Tu mejor tiempo en el nivel ${lv}: ${fmtClock(prev)}` : '')
    : prev == null ? `Primer tiempo en el nivel ${lv}`
      : fmtClock(ms) === fmtClock(prev) ? `Igualas tu mejor tiempo en el nivel ${lv}`
        : best ? `¡Tu mejor tiempo en el nivel ${lv}! Antes, ${fmtClock(prev)}`
          : `Tu mejor tiempo en el nivel ${lv}: ${fmtClock(prev)}`;
  return `<div class="timeline${best && prev != null ? ' best' : ''}">${CLOCK}<b>${fmtClock(ms)}</b><span>${txt}</span></div>`;
}

function play(mode, gameId) {
  const s = settings();
  const d = day();
  if (mode === 'mission') {
    if (d.mission.done) { go('libre'); return; }
    if (!d.mission.plan) { d.mission.plan = missionPlan(s.missionLen); d.mission.ms = 0; saveDay(d); }
  }
  const sessionWatch = stopwatch(null, { sheets: false }); // tiempo de uso, sin contar la aplicación en segundo plano
  let session = { n: 0, s: 0, noSound: false };
  const told = new Set(); // juegos cuyas instrucciones ya se han leído en esta sesión
  let pinned = null;  // temática elegida al entrar en un juego (null: va cambiando sola)
  let running = null; // reto en curso: { id, watch }
  let unwatch = () => {};
  // Deja el reto en curso sin terminar. Si se ha jugado un rato, cuenta como uso del juego (no para el acierto)
  const drop = () => { if (!running) return; const { id, watch } = running; running = null; const ms = watch.stop(); if (ms > 15000) recordLeft(id, ms); };
  if (mio.elegida()) pinned = 'mio'; // ha entrado desde una de sus fotos
  leaveCurrent = () => { mio.elige(null); drop(); unwatch(); clearFx(); addDuration(sessionWatch.stop(), mode); };

  // La ✕ (y el gesto «Atrás») siempre es salir. Acabar la partida y ver el resultado es «Terminar», dentro de cada juego
  const exit = () => {
    if (mode === 'game' && !running) { hideSheet(); go(origin); return; } // sin partida en curso no hay nada que preguntar
    const what = mode === 'mission' ? 'La misión queda guardada y puedes seguirla cuando quieras.' : mode === 'free' ? 'Lo que has jugado hasta ahora queda guardado.' : running.guarda ? 'Lo que llevas hecho queda guardado: puedes seguirlo otro día en este mismo nivel.' : 'Esta partida se quedará a medias y no puntuará. Todo lo anterior sigue guardado.';
    const box = h('div', { class: 'in' }, h('h3', {}, '¿Quieres salir?'), h('p', { class: 'ex' }, what));
    const keep = h('button', { class: 'btn', type: 'button', 'data-back': true }, 'Seguir jugando');
    const out = h('button', { class: 'btn ghost mt', type: 'button' }, mode === 'free' && session.n ? 'Salir y ver el resumen' : mode === 'game' ? 'Salir del juego' : 'Salir al inicio');
    tap(keep, hideSheet);
    tap(out, () => { hideSheet(); if (mode === 'free' && session.n) freeSummary(); else go(mode === 'game' ? origin : 'inicio'); });
    box.append(keep, out);
    openSheet(box);
  };

  // Pantalla de final (misión o juegos al azar): sello, cifras y botones, todo en una pantalla
  function summaryScreen(title, kids, buttons) {
    screenBack = null;
    if (leaveCurrent) { const f = leaveCurrent; leaveCurrent = null; f(); }
    app.innerHTML = '';
    const w = layout({ bar: closeBar(mode === 'mission' ? 'Misión de hoy' : 'Juegos al azar', fechaLarga(), 'Volver al inicio', () => go('inicio')), cls: 'summary-view' });
    w.append(h('div', { class: 'summary' }, h('div', { class: 'seal', html: SEAL }), h('h2', {}, title), ...kids), h('div', { class: 'sumbtns' }, ...buttons));
    anim(w.querySelector('.seal'), [{ scale: .2, rotate: '-50deg', opacity: 0 }, { scale: 1.12, rotate: '6deg', opacity: 1, offset: .7 }, { scale: 1, rotate: '0deg', opacity: 1 }], { duration: 620 });
    burst(w.querySelector('.seal'), { n: 20, spread: 90, delay: 420 });
    deal(w.querySelectorAll('.kpi'), { step: 90, delay: 260 });
    w.querySelectorAll('.kpi b').forEach((b) => { const m = /^(\d+)(\s%)?$/.exec(b.textContent); if (m) countUp(b, +m[1], { ms: 900, format: (n) => n + (m[2] || '') }); });
    if (mode === 'mission') confetti();
  }
  function freeSummary() {
    const dd = day();
    const b = h('button', { class: 'btn', type: 'button' }, 'Volver al inicio'); tap(b, () => go('inicio'));
    summaryScreen('Un buen rato de juego', [h('div', { class: 'kpis' }, kpi(session.n, session.n === 1 ? 'juego' : 'juegos'), kpi(fmtPct(session.n ? session.s / session.n : 0), 'acierto medio'), kpi(Math.floor(freeLevel(dd)), 'nivel alcanzado'))], [b]);
  }
  function missionSummary(won) {
    const dd = day();
    const res = dd.mission.results;
    const ok = res.filter((x) => x >= 0.6).length;
    const b1 = h('button', { class: 'btn', type: 'button' }, 'Seguir con juegos al azar'); tap(b1, () => go('libre'));
    const b3 = h('button', { class: 'btn sec', type: 'button' }, 'Ir a mi pueblo'); tap(b3, () => go('pueblo'));
    const b2 = h('button', { class: 'btn ghost', type: 'button' }, 'Volver al inicio'); tap(b2, () => go('inicio'));
    summaryScreen('¡Misión completada!', [
      h('p', { class: 'muted' }, `Racha: ${streak()} ${streak() === 1 ? 'día' : 'días'}`),
      h('div', { class: 'kpis' }, kpi(`${ok}/${res.length}`, 'retos bien'), settings().showTimer ? kpi(fmtMin(dd.mission.ms || 0), 'de juego') : kpi(String(dd.mission.coins || 0), 'monedas'), kpi(Math.floor(dd.level), 'nivel alcanzado')),
      h('div', { html: rewardBox(won) })], [b1, b3, b2]);
    coinRain(app.querySelector('.reward'), rain(won));
  }

  function next() {
    audioStop();
    drop();
    const dd = day();
    screenBack = exit; // «Atrás» durante el juego pregunta antes de salir
    if (mode === 'mission' && dd.mission.idx >= dd.mission.plan.length) {
      const won = earnMission(dd.mission.results, streak());
      dd.mission.done = true; dd.mission.coins = (dd.mission.coins || 0) + won.n; saveDay(dd); markMission(); missionSummary(won); return;
    }
    let ch;
    if (mode === 'game') {
      const gl = gameLevel(gameId);
      ch = gameChallenge(gameId, gl.level, dd, pinned);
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
    hideSheet(); unwatch(); clearFx();
    app.innerHTML = '';
    const total = mode === 'mission' ? dd.mission.plan.length : 0;
    // Siempre con el nombre que tiene en «Juegos», para poder volver a él; en la misión va debajo del número de reto
    const title = mode === 'mission' ? `Reto ${dd.mission.idx + 1} de ${total}` : ch.ex.name;
    const sub = [mode === 'mission' ? ch.ex.name : mode === 'free' ? `Juego ${session.n + 1}` : '', ch.theme ? THEMES[ch.theme].short : ''].filter(Boolean).join(' · ');
    // Reloj: en un juego suelto, solo si se ha activado para ese juego; en la misión y en los juegos al azar, con «Tiempo jugado» en Ajustes
    const clocked = mode === 'game' && canClock(gameId) && !!settings().clock[gameId];
    const timerEl = h('span', {}, '0:00');
    const timerChip = clocked || (mode !== 'game' && s.showTimer) ? h('span', { class: 'playclock', role: 'timer', 'aria-label': 'Tiempo de juego' }, h('i', { html: CLOCK }), timerEl) : null;
    // Nivel del reto en curso; fuera de la misión se puede cambiar tocándolo
    let lvEl;
    if (mode === 'mission') lvEl = h('span', { class: 'chip' }, `Nivel ${ch.lv}`);
    else {
      lvEl = h('button', { class: 'chip lvchip', type: 'button', 'aria-label': `Nivel ${ch.lv}. Toca para cambiarlo` }, `Nivel ${ch.lv}`, h('span', { class: 'car', html: CARET }));
      tap(lvEl, () => levelSheet(ch.lv, mode === 'game' ? 'Nivel de este juego' : 'Cambiar de nivel', (i) => {
        if (finished) return;
        finished = true;
        if (mode === 'game') saveGameLevel(gameId, { level: i, lowRun: 0 });
        else { const d2 = day(); d2.fl = { level: i, lowRun: 0 }; saveDay(d2); }
        next();
      }, mode === 'game' && (gameThemes(gameId).length || canClock(gameId)) ? [gameThemes(gameId).length ? (canClock(gameId) ? 'Cambiar temática o reloj' : 'Cambiar temática') : 'Poner o quitar el reloj', () => { if (!finished) { finished = true; gameStart(); } }] : null, mode === 'game' && levelInfo(gameId, 1) ? (i) => levelInfo(gameId, i, pinned) : null));
    }
    const bar = h('header', { class: 'appbar play fam-' + ch.fam },
      closeBtn(mode === 'game' ? 'Salir del juego' : 'Salir', exit),
      h('div', { class: 'bt' }, h('h1', {}, title), sub || timerChip ? h('div', { class: 'bs' }, timerChip, timerChip && sub ? ' · ' : null, sub) : null),
      helpBtn(ch.ex, mode === 'game' ? ch.lv : null, pinned), lvEl);
    if (mode === 'mission') {
      const seg = h('div', { class: 'pseg', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(total), 'aria-valuenow': String(dd.mission.idx) });
      for (let i = 0; i < total; i++) seg.append(h('i', { class: i < dd.mission.idx ? (dd.mission.results[i] >= 0.6 ? 'on' : 'half') : i === dd.mission.idx ? 'cur' : '' }));
      bar.append(seg);
      if (dd.mission.idx) pop(seg.children[dd.mission.idx - 1], { to: 1.6, ms: 420, delay: 120 });
    }
    const w = layout({ bar, cls: 'play' });
    const stage = h('div', { class: 'stage ex-' + ch.ex.id + (ch.ex.sound ? ' snd' : '') });
    w.append(stage);
    // Retos con sonido en la misión o en los juegos al azar: se pueden cambiar por otro si ahora no se puede oír
    if (ch.ex.sound && mode !== 'game') {
      const sw = h('button', { class: 'swap-sound', type: 'button' }, `Ahora no puedo oírlo: cambiar de ${mode === 'free' ? 'juego' : 'reto'}`);
      tap(sw, () => { if (finished) return; finished = true; session.noSound = true; toast(`Hasta que salgas, solo ${mode === 'free' ? 'juegos' : 'retos'} sin sonido`); next(); });
      w.append(sw);
    }
    let finished = false, watch = null;
    const done = (res) => {
      if (finished) return; finished = true;
      const ms = watch.stop();
      running = null;
      const score = clamp(res.score, 0, 1);
      const d2 = day();
      record({ ex: ch.ex.id, fam: ch.fam, theme: ch.theme, level: ch.lv, score, ms, mode, items: ch.spec.items || [] });
      const time = clocked && !ch.spec.sigue ? recordTime(ch.ex.id, ch.lv, ms, score) : null;
      if (mode === 'game') { const gl = gameLevel(gameId); updateLevel(gl, score); saveGameLevel(gameId, gl); }
      else if (mode === 'free') { if (!d2.fl) d2.fl = { level: d2.level, lowRun: 0 }; updateLevel(d2.fl, score); }
      else updateLevel(d2, score);
      // Lo más alto que ha salido bien hoy: mañana se calienta un par de niveles por debajo
      if (mode !== 'game' && score >= 0.6) d2.top = Math.max(d2.top || 0, ch.lv);
      const won = earn({ id: ch.ex.id, lv: ch.lv, score, mission: mode === 'mission', azar: mode !== 'game', time, more: res.more, hidden: res.hidden }), enc = resultadoJuego(ch.ex.id, won.base > 0), alPueblo = enc && mode === 'game' && (enc.hecho || origin === 'pueblo') ? () => go('pueblo') : null;
      if (mode === 'mission') { d2.mission.results.push(score); d2.mission.idx++; d2.mission.ms = (d2.mission.ms || 0) + ms; d2.mission.coins = (d2.mission.coins || 0) + won.n; }
      else if (mode === 'free') d2.free++;
      session.n++; session.s += score; mio.elige(null); // la siguiente, con otra foto
      saveDay(d2);
      const text = (res.text || '') + (time ? timeLine(ms, ch.lv, time) : '') + rewardBox(won) + (enc ? enc.html : '');
      if (alPueblo && enc.hecho) feedback({ good: score >= 0.6, title: verdict(score), text, item: res.item, button: 'Volver al pueblo', otro: { texto: 'Otra partida', fn: next } }, alPueblo);
      else feedback({ good: score >= 0.6, title: verdict(score), text, item: res.item, button: mode === 'game' ? 'Otra partida' : 'Continuar', otro: alPueblo && { texto: 'Volver al pueblo', fn: alPueblo } }, next);
      coinRain(document.querySelector('#sheet .reward'), rain(won));
      if (score >= 0.85) { pop(document.querySelector('#sheet h3 .ic'), { to: 1.25, delay: 180, ms: 380 }); burst(document.querySelector('#sheet h3 .ic'), { n: 14, delay: 260 }); }
    };
    window.__ch = ch; // para las pruebas automáticas
    const begin = () => {
      told.add(ch.ex.id);
      stage.innerHTML = '';
      watch = stopwatch(timerChip ? (ms) => { timerEl.textContent = fmtClock(ms); } : null);
      running = { id: ch.ex.id, watch, guarda: ch.ex.guarda };
      setLearning(!helpHidden(ch.ex.id));
      try { ch.ex.mount(stage, ch.spec, done, { C, lv: ch.lv, clocked }); enter(stage); unwatch = watchPhases(stage); }
      catch (e) { console.error(e); stage.innerHTML = ''; finished = true; watch.stop(); running = null; setTimeout(next, 10); }
    };
    if (helpHidden(ch.ex.id) || told.has(ch.ex.id)) { begin(); return; }
    // Antes del reto, sus instrucciones. El tiempo no cuenta hasta que se pulsa «Empezar»
    const start = h('button', { class: 'btn', type: 'button' }, 'Empezar');
    tap(start, begin);
    const intro = h('div', { class: 'phase intro' }, mode === 'game' ? null : h('h2', { class: 'pagetitle' }, ch.ex.name), howCard(ch.ex.id, begin), h('div', { class: 'grow' }), start);
    stage.append(intro); enter(intro);
  }

  // Juegos al azar: antes de empezar se dice qué es y se elige el nivel (por defecto, el que lleva hoy)
  function freeStart() {
    screenBack = null;
    const dd = day();
    let sel = clamp(Math.floor(freeLevel(dd)), 1, 10);
    app.innerHTML = '';
    const w = layout({ bar: closeBar('Juegos al azar', null, 'Volver', () => go('inicio')), cls: 'freestart' });
    w.append(h('p', { class: 'fs-que' }, 'Sale cualquiera de los que hay en Juegos, al azar y uno detrás de otro, hasta que quieras parar.', h('span', {}, ` Estos juegos dan un ${PLUS_AZAR} % más de monedas.`)));
    w.append(h('h2', { class: 'pagetitle' }, '¿En qué nivel empiezas?'));
    w.append(h('p', { class: 'muted' }, `Hoy vas por el nivel ${Math.floor(dd.level)}. Después se adapta solo: sube si te sale bien y baja si cuesta.`));
    const grid = h('div', { class: 'lvpick big' });
    const start = h('button', { class: 'btn', type: 'button' }, '');
    const btns = [];
    const upd = () => { btns.forEach((b, i) => b.setAttribute('aria-pressed', String(i + 1 === sel))); start.textContent = `Empezar en el nivel ${sel}`; };
    for (let i = 1; i <= 10; i++) { const b = h('button', { class: 'lvb', type: 'button' }, String(i)); tap(b, () => { sel = i; upd(); }, 60); btns.push(b); grid.append(b); }
    tap(start, () => { const d2 = day(); d2.fl = { level: sel, lowRun: 0 }; saveDay(d2); next(); });
    upd();
    w.append(grid, h('div', { class: 'lvends' }, h('span', {}, 'Más suave'), h('span', {}, 'Más difícil')), h('div', { class: 'grow' }), start);
  }
  // Juego suelto: antes de empezar se puede elegir temática, nivel y si se juega con reloj. Todo viene ya puesto
  // (temática automática, el nivel que lleva y sin reloj), así que basta con pulsar «Empezar».
  function gameStart() {
    audioStop(); drop(); unwatch(); clearFx();
    screenBack = null;
    const ex = exercise(gameId), themes = gameThemes(gameId);
    const desc = (GAME_SECTIONS.flatMap(([, l]) => l).find(([id]) => id === gameId) || [])[1];
    let lv = gameNow(gameId);
    const lv0 = lv;
    if (!themes.includes(pinned)) pinned = null;
    app.innerHTML = '';
    const w = layout({ bar: closeBar(ex.name, desc, origin === 'juegos' ? 'Volver a los juegos' : origin === 'lomio' ? 'Volver a «Lo mío»' : origin === 'pueblo' ? 'Volver al pueblo' : origin === 'monedas' ? 'Volver a «Las monedas»' : 'Volver al inicio', () => go(origin), [starBtn(gameId), helpBtn(ex, null, null, () => { if (duelConf) duelRules({ lrow }, gameId, duelConf()); return !!duelConf; })]), cls: 'gamestart' });
    // Grupo de botones de los que solo uno está elegido
    const choose = (cls, list, cur, onPick) => {
      const box = h('div', { class: cls, role: 'group' });
      for (const [v, ...kids] of list) {
        const b = h('button', { type: 'button', class: cls === 'lvpick' ? 'lvb' : null, 'aria-pressed': String(v === cur) }, ...kids);
        tap(b, () => { for (const x of box.children) x.setAttribute('aria-pressed', String(x === b)); onPick(v); }, 60);
        box.append(b);
      }
      return box;
    };
    // A dos o contra el móvil: otra preparación y otra pantalla de juego (ver js/duelo/)
    const how0 = hasDuel(gameId) ? duelHow : 'solo';
    duelHow = 'solo';
    let duelConf = null;
    const solo = h('div', { class: 'gs-body' }), duo = h('div', { class: 'gs-body' });
    const startDuel = (conf) => {
      sessionWatch.stop(); // las partidas a dos no cuentan en Progreso
      leaveCurrent = runDuel({ app, layout, closeBtn, lrow, go, back: () => go(origin), pueblo: origin === 'pueblo', setBack: (f) => { screenBack = f; }, options: (m) => { duelHow = m; go('juego/' + gameId); }, encargo: resultadoJuego }, gameId, conf);
    };
    const setHow = (m) => {
      solo.hidden = m !== 'solo'; duo.hidden = m === 'solo';
      duelConf = m === 'solo' ? null : duelSetup(duo, gameId, m, { lrow, choiceSheet, worth: say }, startDuel);
      if (m === 'solo') vale();
    };
    if (hasDuel(gameId)) w.append(h('div', { class: 'gs-how' }, seg([['solo', 'En solitario'], ['dos', 'A dos'], ['bot', 'Contra el móvil']], how0, setHow)));
    const pedido = bandaJuego(gameId); if (pedido) w.append(pedido);
    w.append(solo, duo);
    // Con una foto elegida en «Lo mío» no hay temática que elegir, salvo que se quite
    const foto = mio.elegida() && mio.item(mio.elegida());
    if (foto) {
      const g = get(gameId, null), otra = h('button', { class: 'pillbtn', type: 'button' }, 'Quitar');
      tap(otra, () => { mio.elige(null); gameStart(); });
      solo.append(h('div', { class: 'gs-foto' }, img(foto), h('span', {}, h('b', {}, foto.sinNombre ? 'Con tu foto' : foto.label), ex.guarda && g && g.pic && g.pic !== foto.id ? h('small', {}, 'El que tenías a medias se pierde') : null), otra));
    } else if (themes.length) {
      solo.append(h('h3', { class: 'section' }, 'Temática'),
        // «Lo mío» va en la primera fila, junto a «Automática»: así no hace falta una fila más
        choose('gs-th' + (themes.includes('mio') ? ' con' : ''), [[null, h('b', {}, 'Automática'), h('small', {}, autoTheme(gameId, ex.themed === 'elegida'))], ...[...themes].sort((a, b) => (b === 'mio') - (a === 'mio')).map((t) => [t, h('b', {}, THEMES[t].short)])], pinned, (t) => { pinned = t; drawInfo(); }));
    }
    const info = levelInfo(gameId, lv) ? h('div', { class: 'lvinfo', 'aria-live': 'polite' }) : null;
    const drawInfo = () => { if (info) info.replaceChildren(...levelInfo(gameId, lv, pinned).map((t) => h('span', {}, t))); };
    let clockRow = null;
    const clockSub = () => { const b = ((get('times', {})[gameId] || {})[lv] || {}).b; return b ? `Tu mejor tiempo en el nivel ${lv}: ${fmtClock(b)}` : 'Cuenta el tiempo, sin límite'; };
    solo.append(h('h3', { class: 'section' }, 'Nivel'),
      choose('lvpick', Array.from({ length: 10 }, (_, i) => [i + 1, String(i + 1)]), lv, (v) => { lv = v; drawInfo(); if (clockRow) clockRow.querySelector('small').textContent = clockSub(); vale(); }),
      h('div', { class: 'lvends' }, h('span', {}, 'Más suave'), h('span', {}, 'Más difícil')), ...(info ? [info] : []));
    drawInfo();
    if (canClock(gameId)) {
      clockRow = lrow({ svg: CLOCK, tone: 'night', title: 'Jugar con reloj', sub: clockSub(), toggle: { on: !!settings().clock[gameId], change: (v) => upd((x) => { if (v) x.clock[gameId] = 1; else delete x.clock[gameId]; }) } });
      solo.append(h('div', { class: 'list mt' }, clockRow));
    }
    const start = h('button', { class: 'btn', type: 'button' }, h('span', {}, 'Empezar', h('small', { class: 'gs-worth' })));
    // En una sola línea: si no cabe, se queda sin el porqué, que está en «Monedas»
    const say = (t) => {
      const el = start.querySelector('small'); el.textContent = '1'; const una = el.offsetHeight;
      for (const x of [t, t.replace(' por variar', ''), t.replace(/ \(\+.*\)$/, '')]) { el.textContent = x; if (el.offsetHeight <= una) break; }
    };
    const vale = () => say(`Hasta ${coinsTxt(upTo(gameId, lv))}${plusTxt(gameId)}`);
    tap(start, () => { if (duelConf) { startDuel(duelConf()); return; } if (lv !== lv0) saveGameLevel(gameId, { level: lv, lowRun: 0 }); next(); });
    const gap = h('div', { class: 'grow' });
    w.append(gap, start);
    // Las instrucciones salen aquí si caben enteras; si no (los juegos con temática casi no dejan hueco), en una pantalla
    // propia después de «Empezar»: ver next()
    if (!helpHidden(gameId) && !told.has(gameId)) {
      const card = howCard(gameId, () => card.remove());
      solo.append(card);
      if (gap.offsetHeight < 24) card.remove(); // un poco de margen: el texto del nivel puede crecer una línea al cambiarlo
      else told.add(gameId);
    }
    setHow(how0);
  }
  if (mode === 'free') freeStart(); else if (mode === 'game') gameStart(); else next();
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
  solitario: '<rect x="4" y="5" width="9" height="13" rx="1.5" transform="rotate(-10 8 12)"/><rect x="10" y="5" width="9.5" height="13.500" rx="1.5" class="f" transform="rotate(8 15 12)"/>',
  combinar: '<rect x="3" y="7" width="7" height="7" rx="1.5"/><rect x="14" y="7" width="7" height="7" rx="1.5" class="f"/><path d="M10.5 10.5h3"/><path d="M6.5 12.5v-3M17.5 9v3"/>',
  sudoku: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18M15 3v18M3 9h18M3 15h18"/><rect x="9" y="3" width="6" height="6" class="f"/><rect x="3" y="9" width="6" height="6" class="g"/><rect x="15" y="15" width="6" height="6" class="f"/>',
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
  intrusa: '<rect x="3" y="4.5" width="8" height="6" rx="1.6"/><rect x="13" y="4.5" width="8" height="6" rx="1.6"/><rect x="3" y="13.5" width="8" height="6" rx="1.6"/><circle cx="17" cy="16.5" r="3.4" class="f"/>',
  sinonimos: '<path d="M4 8.5h14.5M14.8 4.8l3.7 3.7-3.7 3.7"/><path d="M20 15.5H5.5M9.2 11.8l-3.7 3.7 3.7 3.7" class="gs"/>',
  titulos: '<path d="M3 6h18M3 12.2h3.5M17.5 12.2H21M3 18.4h11"/><rect x="8.8" y="9.5" width="6.6" height="5.4" rx="1.3" class="f"/>',
  ordenar: '<rect x="2.5" y="4" width="6.5" height="6" rx="1.4" class="f"/><rect x="11.5" y="4" width="10" height="6" rx="1.4"/><path d="M4 17h15.5M16 13.5l3.5 3.5-3.5 3.5"/>',
  anagrama: '<rect x="3" y="5" width="7" height="7" rx="1.4" transform="rotate(-14 6.5 8.5)"/><rect x="13" y="3.5" width="7" height="7" rx="1.4" class="f" transform="rotate(12 16.5 7)"/><rect x="8.5" y="13" width="7" height="7" rx="1.4" transform="rotate(6 12 16.5)"/>',
  analogias: '<circle cx="5.5" cy="7" r="2.5" class="f"/><path d="M9.5 7h5"/><circle cx="18.5" cy="7" r="2.5"/><rect x="3" y="14.5" width="5" height="5" rx="1" class="f"/><path d="M9.5 17h5"/><rect x="16" y="14.5" width="5" height="5" rx="1" class="gs"/>',
  fluidez: '<path d="M3 6.2l1.8 1.8L8 4.5M3 17.7l1.8 1.8L8 16"/><path d="M11.5 6.5H21M11.5 12.2H21M11.5 18H21"/><circle cx="5.5" cy="12.2" r=".8" class="f"/>',
  lectura: '<path d="M12 6.5C10 5 7 4.5 3 4.8v13.4c4-.3 7 .3 9 1.8 2-1.5 5-2.1 9-1.8V4.8c-4-.3-7 .2-9 1.7zM12 6.5V20"/><path d="M15 9.5l3-.4M15 13l3-.4" class="gs"/>',
  series: '<rect x="3" y="15" width="3.6" height="5" rx=".8" class="f"/><rect x="8" y="11.5" width="3.6" height="8.5" rx=".8" class="f"/><rect x="13" y="8" width="3.6" height="12" rx=".8" class="f"/><path d="M18.3 6.2a1.9 1.9 0 1 1 2.7 1.7c-.6.3-.8.7-.8 1.4M20.2 12v.1" class="gs"/>',
  logica: '<path d="M9 17.5h6M10 20.5h4"/><path d="M12 3a6.2 6.2 0 0 0-3.7 11.2c.5.4.7.9.7 1.5v1.8h6v-1.8c0-.6.2-1.1.7-1.5A6.2 6.2 0 0 0 12 3z"/><circle cx="12" cy="9.3" r="1.9" class="f"/>',
  comparar: '<path d="M12 4v15.5M8 19.5h8M5 7l14-1.5"/><path d="M2.5 13.5L5 7l2.5 6.5a2.6 2.6 0 0 1-5 0z" class="f"/><path d="M16.5 12L19 5.5l2.5 6.5a2.6 2.6 0 0 1-5 0z"/>',
  clasificar: '<path d="M3 13.5V19a1 1 0 0 0 1 1h5.5a1 1 0 0 0 1-1v-5.5M13.5 13.5V19a1 1 0 0 0 1 1H20a1 1 0 0 0 1-1v-5.5"/><circle cx="6.8" cy="15.8" r="1.9" class="f"/><rect x="15.5" y="14" width="3.6" height="3.6" rx=".6" class="gs"/><path d="M10 8.5L7.5 11M14 8.5l2.5 2.5"/><circle cx="12" cy="5.5" r="1.9" class="f"/>',
  cronologia: '<path d="M3 15.5h18"/><circle cx="6" cy="15.5" r="2" class="f"/><circle cx="12" cy="15.5" r="2" class="f"/><circle cx="18" cy="15.5" r="2" class="f"/><path d="M6 11V8.5M12 11V6M18 11V3.5"/>',
  diferente: '<circle cx="5.5" cy="5.5" r="2.3"/><circle cx="12" cy="5.5" r="2.3"/><circle cx="18.5" cy="5.5" r="2.3"/><circle cx="5.5" cy="12" r="2.3"/><rect x="9.7" y="9.7" width="4.6" height="4.6" rx=".6" class="f"/><circle cx="18.5" cy="12" r="2.3"/><circle cx="5.5" cy="18.5" r="2.3"/><circle cx="12" cy="18.5" r="2.3"/><circle cx="18.5" cy="18.5" r="2.3"/>',
  stroop: '<path d="M4 19L9.5 5 15 19M6 14h7"/><circle cx="18.5" cy="7" r="2.7" class="f"/><circle cx="18.5" cy="16" r="2.7" class="g"/>',
  tocar: '<path d="M7 16l4.5-7 6 5.5"/><circle cx="6" cy="17.5" r="3" class="f"/><circle cx="11.8" cy="7" r="3"/><circle cx="18.5" cy="15.5" r="3"/>',
  simon: '<path d="M11 3.2A8.8 8.8 0 0 0 3.2 11H7a5 5 0 0 1 4-4z"/><path d="M13 3.2A8.8 8.8 0 0 1 20.8 11H17a5 5 0 0 0-4-4z" class="f"/><path d="M3.2 13A8.8 8.8 0 0 0 11 20.8V17a5 5 0 0 1-4-4z"/><path d="M20.8 13A8.8 8.8 0 0 1 13 20.8V17a5 5 0 0 0 4-4z"/>',
  recordar: '<rect x="2.5" y="4" width="15" height="12" rx="1.8"/><path d="M2.5 13l4-4 3.5 3.5 2.5-2.5 5 5"/><circle cx="18" cy="17.5" r="4" class="f"/><path d="M16.2 17.6l1.3 1.3 2.3-2.5" style="stroke:var(--paper)"/>',
  emparejar: '<rect x="2.5" y="4" width="8" height="7" rx="1.4" class="f"/><rect x="2.5" y="13.5" width="8" height="7" rx="1.4"/><path d="M15.5 6h6M15.5 9h4M15.5 15.5h6M15.5 18.5h4"/><path d="M11.5 7.5h2M11.5 17h2" class="gs"/>',
  detalle: '<rect x="2.5" y="4" width="13" height="11" rx="1.6"/><path d="M2.5 12l3.5-3.5 3 3"/><circle cx="15.5" cy="14.5" r="4.2" class="f"/><path d="M18.6 17.6L22 21"/>',
  donde: '<path d="M12 21c-3.5-3.8-6-6.7-6-10a6 6 0 0 1 12 0c0 3.3-2.5 6.2-6 10z"/><rect x="9.7" y="8.5" width="4.6" height="4.6" rx=".8" class="f"/><path d="M3 21h4M17 21h4" class="gs"/>',
  reconocer: '<rect x="2.5" y="4.5" width="19" height="15" rx="2"/><circle cx="8" cy="10" r="2.4" class="f"/><path d="M4.8 16.5c.5-2 1.8-3 3.2-3s2.7 1 3.2 3M14 9h5M14 12.5h5M14 16h3"/>',
  patron: '<rect x="3" y="3" width="5.2" height="5.2" rx="1" class="f"/><rect x="9.4" y="3" width="5.2" height="5.2" rx="1"/><rect x="15.8" y="3" width="5.2" height="5.2" rx="1"/><rect x="3" y="9.4" width="5.2" height="5.2" rx="1"/><rect x="9.4" y="9.4" width="5.2" height="5.2" rx="1" class="f"/><rect x="15.8" y="9.4" width="5.2" height="5.2" rx="1" class="f"/><rect x="3" y="15.8" width="5.2" height="5.2" rx="1"/><rect x="9.4" y="15.8" width="5.2" height="5.2" rx="1" class="f"/><rect x="15.8" y="15.8" width="5.2" height="5.2" rx="1"/>',
  secuencia_img: '<rect x="2.5" y="8" width="9.5" height="8" rx="1.4" class="f"/><path d="M14.5 8.5v7M17.5 9.5v5"/><path d="M4 20h15M16.5 17.7L19 20l-2.5 2.3" class="gs"/><path d="M5 4.5h4"/>',
};
// [título, juegos]. Aquí están todos los ejercicios de la app: uno nuevo necesita su línea, su icono y sus textos en ayuda.js
const GAME_SECTIONS = [
  ['Palabras', [['escondida', 'Adivina la palabra con pistas de colores'], ['tablero', 'Cruza palabras en un tablero, a tu ritmo'], ['atril', 'Forma palabras con unas fichas'], ['vecinas', 'Une letras que se tocan'], ['crucigrama', 'Pequeño y con definiciones sencillas'], ['grupos', 'Dieciséis palabras con trampa'], ['sopa', 'Busca las palabras escondidas'],
    ['intrusa', 'Una no es como las demás'], ['sinonimos', 'Lo mismo o lo contrario'], ['titulos', 'Falta una palabra'], ['ordenar', 'Pon cada palabra en su sitio'], ['anagrama', 'Con las letras sale una palabra'], ['analogias', 'Busca la misma relación'], ['fluidez', 'Marca todas las que valgan'], ['lectura', 'Un texto y unas preguntas']]],
  ['Fichas y lógica', [['gemelas', 'Mahjong de parejas iguales'], ['hilera', 'Alinea tres azulejos iguales'], ['solitario', 'El clásico de toda la vida'], ['combinar', 'Junta letras iguales para subir'], ['sudoku', 'Con números o con dibujos'], ['nonograma', 'Pinta según los números'], ['caminos', 'Une los puntos del mismo color'], ['bloques', 'Arrastra y gira las piezas'],
    ['series', 'Averigua qué viene después'], ['logica', 'Deduce el orden con las pistas'], ['comparar', 'Dos cuentas: elige una'], ['clasificar', 'Cada cosa en su grupo'], ['cronologia', 'Del más antiguo al más nuevo'], ['stroop', 'El color de las letras engaña'], ['tocar', 'Sigue el orden de los números']]],
  ['Con cuadros e imágenes', [['diferencias', 'Compara dos imágenes casi iguales'], ['colorear', 'Colorea un cuadro por números'], ['deslizante', 'Ordena el cuadro moviendo piezas'], ['puzle', 'Recompón una imagen'], ['parejas', 'Encuentra las cartas iguales'],
    ['recordar', 'Míralas y después reconócelas'], ['emparejar', 'Recuerda cómo se llaman'], ['detalle', '¿De qué imagen es este trozo?'], ['donde', 'Recuerda el sitio de cada una'], ['secuencia_img', 'Recuerda en qué orden salen'], ['reconocer', 'Lee unos datos y recuérdalos'], ['patron', 'Recuerda qué casillas eran'], ['simon', 'Repite el orden de los botones'], ['diferente', 'Uno no es como los demás']]],
  ['Música', [['eco', 'Escucha las campanas y repite el toque'], ['melodia', 'Toca melodías conocidas en un teclado'], ['palmas', 'Repite el ritmo con palmas'], ['escalera', 'Ordena campanas de grave a aguda'], ['parejas_son', 'Parejas que se escuchan'], ['distinto', 'Encuentra la versión que cambia']]],
];
// Con «Sin sonido» el grupo de música se oculta
const gameSections = () => {
  const s = settings();
  return GAME_SECTIONS.filter(([t]) => s.sound !== false || t !== 'Música').map(([t, l]) => [t, l.filter(([id]) => !s.off[id])]);
};
const ALL_GAMES = GAME_SECTIONS.flatMap(([, l]) => l.map(([id]) => id));
const SECTION_TAB = { 'Palabras': 'Palabras', 'Fichas y lógica': 'Fichas', 'Con cuadros e imágenes': 'Cuadros', 'Música': 'Música' };
// Botón de la cabecera de Juegos
const mioButton = () => { const b = h('button', { class: 'pillbtn favbtn', type: 'button', 'aria-label': 'Lo mío: tus fotos y canciones', html: MIO + '<span>Lo mío</span>' }); tap(b, () => go('lomio')); return b; };
// Juegos: una pestaña por grupo, como en las apps. Con más de ocho juegos la cuadrícula va más junta, para que quepa en una pantalla
const MANY = 8;
function games() {
  // El subtítulo lleva al baremo: en la cabecera no cabe otro botón
  const mon = h('button', { class: 'monlink', type: 'button', 'aria-label': 'Las monedas: cuánto da cada juego', html: `${COIN}<span>Monedas</span>${ICON.chev}` });
  tap(mon, () => { set('plusVisto', 1); verMonedas('juegos'); });
  const w = layout({ bar: appbar({ title: 'Juegos', sub: mon, right: [mioButton(), favButton()] }), tab: 'juegos', cls: 'fill' });
  const off = settings().off, fav = favs(), plus = allPlus();
  const gcard = (id, desc, badge, label, open) => {
    const b = h('button', { class: 'gcard' + (isFav(id) ? ' isfav' : ''), type: 'button', 'aria-label': `${exercise(id).name}. ${desc}. ${label}${isFav(id) ? '. Favorito' : ''}${plus(id) ? `. Da un ${plus(id)} % más de monedas` : ''}` },
      h('span', { class: 'gtop' }, h('span', { class: 'gic', html: `<svg viewBox="0 0 24 24">${GAME_ICONS[id] || ''}</svg>` }), badge),
      h('b', {}, exercise(id).name), h('small', {}, desc), plusTag(plus(id)));
    tap(b, open); return b;
  };
  // Los que se pueden jugar entre dos (o contra el móvil), juntos en su propia pestaña
  const duelPage = (page) => {
    const l = duelGames();
    page.append(h('p', { class: 'gnote' }, 'Para jugar con alguien en este mismo móvil, o contra el móvil.'),
      h('div', { class: 'games sduo' }, ...l.map((id) => gcard(id, duelDesc(id), null, 'Para dos', () => { duelHow = 'dos'; go('juego/' + id); }))));
  };
  const levelCard = (id, desc) => {
    const lv = gameNow(id), duo = hasDuel(id) ? h('span', { class: 'gduo', html: DUEL_ICON }) : null;
    return gcard(id, desc, h('span', { class: 'glv' }, h('span', { class: 'glt' }, h('i', {}, 'Tu nivel'), `${lv} de 10`), duo), `Tu nivel: ${lv} de 10${duo ? '. También para dos' : ''}`, () => { set('nivelVisto', 1); go('juego/' + id); });
  };
  // Los favoritos, los primeros; cada tarjeta conserva el color de su grupo. Sin favoritos no hay pestaña
  const favPage = (page) => {
    const grid = h('div', { class: 'games favg' + (fav.length > MANY ? ' many' : fav.length <= 4 ? ' few' : '') });
    for (const { id, desc, si } of fav) { const c = levelCard(id, desc); c.classList.add('s' + si); grid.append(c); }
    page.append(grid);
  };
  pager(w, (fav.length ? [['Favoritos', favPage]] : []).concat(GAME_SECTIONS.map(([title, list], si) => [SECTION_TAB[title], (page) => {
    if (title === 'Música' && settings().sound === false) {
      const on = h('button', { class: 'btn sec small mt', type: 'button' }, 'Activar el sonido');
      tap(on, () => { const x = settings(); x.sound = true; saveSettings(x); go('juegos'); });
      page.append(h('div', { class: 'card' }, h('div', { class: 'mu-off' }, h('span', { class: 'mu-volic', html: '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/></svg>' }), h('p', { class: 'muted', style: { margin: 0 } }, 'Hay seis juegos con sonido, pero ahora está elegido «Sin sonido» en Ajustes.')), on));
      return;
    }
    const shown = list.filter(([id]) => !off[id]);
    if (!shown.length) {
      const el = h('button', { class: 'btn sec small mt', type: 'button' }, 'Elegir juegos');
      tap(el, () => go('ajustes/juegos'));
      page.append(h('div', { class: 'card' }, h('p', { class: 'muted', style: { margin: 0 } }, 'Has quitado todos los juegos de este grupo. Puedes volver a ponerlos cuando quieras.'), el));
      return;
    }
    const grid = h('div', { class: 'games s' + si + (shown.length > MANY ? ' many' : shown.length <= 4 ? ' few' : '') });
    for (const [id, desc] of shown) {
      if (exercise(id)) grid.append(levelCard(id, desc));
    }
    page.append(grid);
  }])).concat(duelGames().length ? [['Para dos', duelPage]] : []), fav.length ? 'juegos-fav' : 'juegos');
  // La primera vez se explica qué es el nivel y, después, por qué unos dan más monedas. Va por encima de las tarjetas, para no quitarles sitio
  const explica = () => {
    const [k, ...txt] = !get('nivelVisto', 0) ? ['nivelVisto', h('b', {}, 'Tu nivel'), ' es la dificultad, del 1 al 10. Cambia sola según te salga, y puedes elegirla al entrar en cada juego.']
      : !get('plusVisto', 0) ? ['plusVisto', 'Los juegos que eliges poco dan más monedas: lo dice ', h('b', {}, 'la etiqueta dorada'), '. Arriba, en «Monedas», está todo.'] : [];
    if (!k) return;
    const ok = h('button', { class: 'btn small', type: 'button' }, 'Entendido'), tip = h('div', { class: 'lvtip', role: 'note' }, h('p', {}, ...txt), ok);
    tap(ok, () => { set(k, 1); tip.remove(); explica(); });
    w.parentElement.append(tip);
  };
  explica();
}
// «Las monedas»: el baremo completo y lo que da ahora cada juego
function monedasScreen() {
  baremoScreen({ layout, appbar, pager, lrow }, { back: () => go(monDe), tab: monDe, secs: gameSections().map(([t, l]) => [SECTION_TAB[t], l.map(([id]) => id)]).filter(([, l]) => l.length), name: (id) => exercise(id).name, levelOf: gameNow,
    icon: (id) => `<svg class="gsvg" viewBox="0 0 24 24">${GAME_ICONS[id] || ''}</svg>`, open: (id) => { origin = 'monedas'; go('juego/' + id); } });
}
const kpi = (v, l) => h('div', { class: 'kpi' }, h('b', {}, String(v)), h('span', {}, l));

// ---------------- Progreso (estadísticas) ----------------
// Las pantallas están en progreso.js; aquí solo se les pasan las piezas del armazón
const progress = progressScreens({ layout, appbar, pager, kpi, seg, choiceSheet, go: (r) => go(r), games: ALL_GAMES, icon: (id) => GAME_ICONS[id] });

// ---------------- Ajustes ----------------
// Lista agrupada, como los ajustes del móvil: lo que más se usa a mano y el resto en pantallas propias
function seg(values, current, onChange) {
  const w = h('div', { class: 'seg', role: 'group' });
  values.forEach(([v, lab]) => { const b = h('button', { type: 'button', 'aria-pressed': String(v === current) }, lab); tap(b, () => { w.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', 'false')); b.setAttribute('aria-pressed', 'true'); onChange(v); }, 100); w.append(b); });
  return w;
}
const SET_IC = {
  texto: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 18l4.5-12 4.5 12M5.2 13.5h5.6"/><path d="M14.5 11.3c.6-.9 1.5-1.3 2.6-1.3 1.7 0 2.9 1 2.9 2.7V18m0-3.4c-.6-.4-1.5-.6-2.4-.6-1.7 0-3 .8-3 2.1 0 1.2 1 1.9 2.3 1.9 1.4 0 2.6-.8 3.1-2"/></svg>',
  sonido: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>',
  mision: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4.2"/><circle cx="12" cy="12" r=".9" fill="currentColor"/></svg>',
  opciones: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></svg>',
  temas: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="14" rx="2.5"/><path d="M3.5 15.5l4.5-4.5 4 4 2.5-2.5 6 6"/><circle cx="15.5" cy="9.5" r="1.5"/></svg>',
  ejercicios: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3.5h6v3a2 2 0 1 0 0 4v3h-3a2 2 0 1 1-4 0H4.5V9a2 2 0 1 0 0-4V3.5z" transform="translate(2 3)"/></svg>',
  copia: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M7 18.5h10.5a4 4 0 0 0 .6-8 6 6 0 0 0-11.6 1.3A3.4 3.4 0 0 0 7 18.5z"/><path d="M12 15.5v-5M9.8 12.6L12 10.4l2.2 2.2"/></svg>',
  aspecto: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.4 0 2-.9 2-1.9 0-1.1-.9-1.5-.9-2.5 0-.9.8-1.5 1.9-1.5H17a3.5 3.5 0 0 0 3.5-3.5c0-4.2-3.9-7.6-8.5-7.6z"/><circle cx="8" cy="11" r=".9" fill="currentColor"/><circle cx="11" cy="7.5" r=".9" fill="currentColor"/><circle cx="15.5" cy="8.5" r=".9" fill="currentColor"/></svg>',
  juegos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"><rect x="4" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.8"/></svg>',
  cero: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12a7 7 0 1 0 2.3-5.2"/><path d="M7.5 3.5v3.6h3.6"/></svg>',
  graficos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="4.5" width="17" height="12" rx="2"/><path d="M9 20h6M12 16.5V20M7 13l3-3.5 2.3 2.4 1.7-1.7L17 13"/></svg>',
  pueblo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 20h18M5 20v-8l4.5-4L14 12v8"/><path d="M14 13V6l3-2.5L20 6v14M8.5 20v-4h2v4"/></svg>',
  acerca: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.8h.01"/></svg>',
};
// Fila de una lista: icono, texto, valor y flecha (o interruptor)
function lrow({ icon, svg, tone = '', title, sub, value, onTap, toggle }) {
  const kids = [icon || svg ? h('span', { class: 'lic ' + tone, html: svg || SET_IC[icon] }) : null, h('span', { class: 'lt' }, h('b', {}, title), sub ? h('small', {}, sub) : null)];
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
// extra: [texto, función] de un botón más, debajo de las opciones
function choiceSheet(title, note, values, current, onPick, extra = null) {
  const box = h('div', { class: 'in' }, h('h3', {}, title), note ? h('p', { class: 'ex' }, note) : null);
  const l = h('div', { class: 'choices' });
  values.forEach(([v, lab, sub, style]) => {
    const b = h('button', { class: 'choice', type: 'button', 'aria-pressed': String(v === current) }, h('span', { class: 'ct' }, h('b', { style }, lab), sub ? h('small', {}, sub) : null), h('span', { class: 'ck', html: ICON.check }));
    tap(b, () => { hideSheet(); if (v !== current) onPick(v); }, 100);
    l.append(b);
  });
  const cancel = h('button', { class: 'btn ghost mt', type: 'button', 'data-back': true }, 'Cancelar'); tap(cancel, hideSheet);
  const more = extra && h('button', { class: 'btn sec mt', type: 'button' }, extra[0]); if (more) tap(more, () => { hideSheet(); extra[1](); });
  box.append(l, ...(more ? [more] : []), cancel);
  openSheet(box);
}
const upd = (f) => { const x = settings(); f(x); saveSettings(x); applyTheme(x); };
// Fila «cuánto sale» (Nunca / Poco / Normal / Mucho) que abre una hoja para elegir
const AMOUNTS = [[0, 'Nunca', 'No sale'], [1, 'Poco'], [2, 'Normal'], [3, 'Mucho']];
function amountRow(title, cur, onSet) {
  const r = lrow({ title, value: AMOUNTS[cur ?? 2][1], onTap: () => choiceSheet(title, '¿Cuánto quieres que salga?', AMOUNTS, cur ?? 2, (v) => { cur = v; onSet(v); r.querySelector('.lv').textContent = AMOUNTS[v][1]; }) });
  return r;
}
const TEXT_SIZES = [[1, 'Normal', null, { fontSize: '1.05rem' }], [2, 'Grande', null, { fontSize: '1.2rem' }], [3, 'Muy grande', null, { fontSize: '1.35rem' }]];
const MEM_TIME = [['libre', 'Cuando yo diga', 'Se quedan a la vista hasta que pulses «Ya lo tengo».'], ['auto', 'Se tapan solas', 'Se tapan al cabo de unos segundos, o antes si pulsas «Ya lo tengo».']];
const fechaCopia = (d) => `${d.getDate()} de ${MESES[d.getMonth()]} de ${d.getFullYear()}`;
const fechaCorta = (d) => `${d.getDate()} ${MESES[d.getMonth()].slice(0, 3)}.`;

// «Lo mío» cuenta como temática cuando ya hay algo añadido
const hayMio = () => mio.lasFotos().length + mio.lasCanciones().length > 0;
const temas = () => Object.keys(THEMES).filter((k) => k !== 'mio' || hayMio());
function settingsScreen() {
  const s = settings();
  const w = layout({ bar: appbar({ title: 'Ajustes', right: installButton((x) => go(x)) }), tab: 'ajustes', cls: 'settings raiz' });
  const nOn = (o) => Object.values(o).filter((v) => v > 0).length;
  const last = get('lastBackup', null);
  w.append(
    ...group('Juego',
      lrow({ icon: 'aspecto', title: 'Personalizar', sub: 'Colores, letra y más', value: (PALETAS.find(([k]) => k === s.palette) || PALETAS[0])[1], onTap: () => go('ajustes/aspecto') }),
      lrow({ icon: 'sonido', tone: 'plum', title: 'Sonido', sub: s.sound !== false ? 'Con juegos de música' : 'Sin juegos de música', toggle: { on: s.sound !== false, change: (v) => { upd((x) => (x.sound = v)); const sb = app.querySelector('.lrow[role=switch] small'); if (sb) sb.textContent = v ? 'Con juegos de música' : 'Sin juegos de música'; } } }),
      lrow({ icon: 'opciones', tone: 'night', title: 'Cómo se juega', sub: 'Misión, memorizar, tiempo…', onTap: () => go('ajustes/opciones') }),
      townRow(), graficosRow()),
    ...group('Qué sale',
      lrow({ icon: 'temas', tone: 'gold', title: 'Temas', value: `${temas().filter((k) => s.themes[k] > 0).length} de ${temas().length}`, onTap: () => go('ajustes/temas') }),
      lrow({ icon: 'ejercicios', title: 'Tipos de ejercicio', value: `${nOn(s.fams)} de ${Object.keys(FAMS).length}`, onTap: () => go('ajustes/ejercicios') }),
      lrow({ icon: 'juegos', tone: 'plum', title: 'Juegos', value: `${ALL_GAMES.filter((id) => !s.off[id]).length} de ${ALL_GAMES.length}`, onTap: () => go('ajustes/juegos') })),
    ...group('Tus datos',
      lrow({ icon: 'copia', tone: 'night', title: 'Copia de seguridad', value: last ? fechaCorta(new Date(last)) : 'Ninguna', onTap: () => go('ajustes/copia') }),
      lrow({ icon: 'cero', tone: 'plum', title: 'Poner el progreso a cero', onTap: resetSheet }),
      lrow({ icon: 'acerca', title: 'Acerca de NurIA', sub: 'Versión, actualizaciones y créditos', onTap: () => go('ajustes/acerca') })),
  );
}
// Dificultad del pueblo que está abierto (cada uno lleva la suya)
function townRow() {
  const r = lrow({ icon: 'pueblo', tone: 'gold', title: 'Dificultad del pueblo', value: townLevel(town()).name, onTap: () => {
    const t = town(), note = `${towns().length > 1 ? `Es la de «${t.name}», el pueblo abierto. ` : ''}Cambia los precios y las monedas que da cada resultado.`;
    choiceSheet('Dificultad del pueblo', note, TOWN_LEVELS.map((L) => [L.id, L.name, L.desc]), townLevel(t).id, (id) => { setDif(id); r.querySelector('.lv').textContent = townLevel(town()).name; }, ['Ver cuánto da cada cosa', () => verMonedas('ajustes')]);
  } });
  return r;
}
// Calidad de la imagen en el pueblo y la casa. Es de cada aparato: no va en la copia de seguridad
const graficosRow = () => lrow({ icon: 'graficos', tone: 'night', title: 'Gráficos', value: calidadElegida(), onTap: () => go('ajustes/graficos') });
// Subpantallas de Ajustes
const subLayout = (title, sub, parent = 'ajustes') => layout({ bar: appbar({ title, sub, back: () => go(parent) }), tab: 'ajustes', cls: 'settings' });
const SUBSETTINGS = {
  // Cada fila dice qué es y qué pasa con lo que está elegido; al tocarla salen las otras posibilidades, también explicadas
  opciones() {
    const s = settings();
    const w = subLayout('Cómo se juega', 'Toca una opción para cambiarla');
    const list = h('div', { class: 'list howto' });
    const row = (title, about, values, cur, set) => {
      const lv = h('span', { class: 'lv' }), now = h('span', { class: 'now' });
      const say = () => { const v = values.find(([x]) => x === cur); lv.textContent = v[1]; now.textContent = v[2]; };
      say();
      const r = h('button', { class: 'lrow nav', type: 'button' }, h('span', { class: 'ht' }, h('b', {}, title), lv, h('span', { class: 'chev', html: ICON.chev })), h('small', {}, about), now);
      tap(r, () => choiceSheet(title, about, values, cur, (v) => { cur = v; upd((x) => set(x, v)); say(); pop(now, { from: .97, ms: 200 }); }));
      list.append(r);
    };
    const enMarcha = day().mission.plan && !day().mission.done;
    const largo = (n) => `Al terminar ${n}, la misión queda completa.`;
    row('Largo de la misión', 'Cuántos retos trae la misión de cada día.' + (enMarcha ? ' Si lo cambias ahora, vale desde mañana: la de hoy ya está empezada.' : ''), [8, 10, 12].map((n) => [n, `${n} retos`, largo(n)]), s.missionLen, (x, v) => { x.missionLen = v; });
    row('Retos de memoria', 'Enseñan unas imágenes o palabras y luego las tapan para que las recuerdes.', MEM_TIME, s.memTime, (x, v) => { x.memTime = v; });
    row('Elegir una respuesta', 'Cuando hay varias respuestas para elegir.', [[false, 'Al tocar', 'Vale la primera respuesta que toques.'], [true, 'Con «Enviar»', 'Puedes cambiar de idea: no vale hasta que pulses «Enviar».']], !!s.confirm, (x, v) => { x.confirm = v; });
    row('Tiempo jugado', 'En la misión y en los juegos al azar. No hay límite.', [[false, 'Oculto', 'No se ve ningún reloj.'], [true, 'A la vista', 'Arriba ves lo que llevas en cada reto y, al acabar, lo que ha durado la misión.']], !!s.showTimer, (x, v) => { x.showTimer = v; });
    const ids = [...HOW_IDS, ...DUEL_HELP], ocultas = ids.filter((id) => s.noHelp[id]).length;
    row('Instrucciones', 'Las reglas de cada juego, antes de empezarlo.', [
      ['si', 'Al empezar', 'Salen siempre, hasta que las ocultas en un juego.'],
      ...(ocultas && ocultas < ids.length ? [['mix', 'En algunos', `Ocultas en ${ocultas} de ${ids.length}. En los demás salen al empezar.`]] : []),
      ['no', 'Con el botón «?»', 'No salen solas en ningún juego.']],
    !ocultas ? 'si' : ocultas < ids.length ? 'mix' : 'no', (x, v) => { x.noHelp = v === 'no' ? Object.fromEntries(ids.map((id) => [id, 1])) : v === 'mix' ? { ...s.noHelp } : {}; });
    w.append(list);
  },
  aspecto: lookScreen,
  graficos() { const w = subLayout('Gráficos', 'Cómo se ven el pueblo y la casa aquí'); w.append(panelGraficos()); },
  // Qué juegos se quieren ver, con las mismas pestañas que la pantalla «Juegos»
  juegos() {
    const w = layout({ bar: appbar({ title: 'Juegos', sub: 'Elige los que quieres ver', back: () => go('ajustes') }), tab: 'ajustes', cls: 'fill settings' });
    const off = settings().off;
    pager(w, GAME_SECTIONS.map(([title, list]) => [SECTION_TAB[title], (page) => page.append(
      h('div', { class: 'list' }, ...list.filter(([id]) => exercise(id)).map(([id]) => lrow({ svg: `<svg class="gsvg" viewBox="0 0 24 24">${GAME_ICONS[id] || ''}</svg>`, title: exercise(id).name, toggle: { on: !off[id], change: (v) => upd((x) => { if (v) delete x.off[id]; else x.off[id] = 1; }) } }))),
      h('p', { class: 'note lnote' }, 'Los que quites no salen en «Juegos», ni al azar ni en la misión. Si los vuelves a poner, siguen en el nivel que tenían.'))]), 'quitar');
  },
  temas() {
    const s = settings();
    const w = subLayout('Temas', 'Cuánto sale cada uno');
    w.append(...group(null, ...temas().map((k) => amountRow(THEMES[k].name, s.themes[k], (v) => upd((x) => (x.themes[k] = v)))),
      lrow({ title: 'Tus fotos y canciones', sub: hayMio() ? 'Añadir más, verlas o borrarlas' : 'Añádelas y saldrán en los juegos', onTap: () => go('lomio') })));
    w.append(h('p', { class: 'note lnote' }, 'Los temas son solo la ambientación: imágenes y palabras. Ningún reto pide saber nada de ellos.'));
  },
  ejercicios() {
    const s = settings();
    const w = subLayout('Tipos de ejercicio', 'Cuánto sale cada uno');
    w.append(...group(null, ...Object.entries(FAMS).map(([k, t]) => amountRow(t.name, s.fams[k], (v) => upd((x) => { x.fams[k] = v; if (Object.values(x.fams).every((y) => y === 0)) x.fams.lang = 1; })))));
  },
  copia() {
    if (enPruebas) { toast('En el modo de pruebas no hay copia de seguridad.'); go('ajustes/pruebas'); return; } // PRUEBAS
    const w = subLayout('Copia de seguridad');
    w.append(backupCard());
  },
  pruebas() { pantallaPruebas(subLayout('Modo de pruebas', 'Un pueblo aparte, sin monedas', 'ajustes/acerca'), { go, group, lrow }); }, // PRUEBAS
  acerca() {
    const w = subLayout('Acerca de NurIA');
    const ver = h('p', { class: 'note' }), says = h('p', { class: 'note', role: 'status' });
    const draw = () => { ver.textContent = `Versión ${VERSION} · Contenido del ${contentDate()}`; };
    draw(); escondido(ver, () => go('ajustes/pruebas')); // PRUEBAS
    const look = h('button', { class: 'btn sec', type: 'button' }, 'Buscar actualizaciones');
    tap(look, async () => {
      look.disabled = true; look.textContent = 'Buscando…'; says.textContent = '';
      says.textContent = await updateAll((t) => { says.textContent = t; }, draw, () => look.isConnected);
      look.disabled = false; look.textContent = 'Buscar actualizaciones';
    });
    w.append(h('div', { class: 'card about' },
      brandmark(72, 'aboutmark'),
      wordmark('big'),
      h('p', {}, 'Juegos y retos para la mente, un artículo para leer cada día y un pueblo de la sierra que crece con lo que haces.'),
      ver, look, says));
    w.append(...group(null, lrow({ icon: 'temas', tone: 'gold', title: 'Créditos', sub: 'Imágenes, música, sonidos, diccionario y letras', onTap: () => go('creditos') })));
  },
};
// Fecha del contenido: «23 de diciembre», con el año si no es este
function contentDate() {
  const [y, m, d] = C.db.manifest.version.split('.').map(Number);
  return `${d} de ${MESES[m - 1]}${y === new Date().getFullYear() ? '' : ` de ${y}`}`;
}
// «Buscar actualizaciones»: la app y su contenido, todo de una vez. Si hay versión nueva se cambia a ella sin preguntar más,
// que para eso se ha pulsado; el contenido lo busca luego al abrirse. say: por dónde va. here: ¿sigue en esta pantalla? Si se
// ha ido a otra, no se le cambia nada: ya saldrá el aviso. Devuelve cómo ha terminado
async function updateAll(say, onContent, here) {
  if (!navigator.onLine) return 'No hay conexión a internet. Prueba otra vez cuando la tengas.';
  const v = await buscaVersion(() => say('Hay una versión nueva. Descargando…'));
  if (!here()) return '';
  if (v === 'nueva') { if (!cambia()) return 'Hay una versión nueva.'; say('Actualizando…'); return new Promise(() => {}); }
  let r;
  try { r = await fetchContent(); } catch (e) { return 'No se ha podido comprobar. Lo que tienes sigue igual: prueba otra vez dentro de un rato.'; }
  if (contentWaiting() && await loadContent({ ready: here })) { onContent(); prepareArticles(); }
  const miss = await missingImages(C.imageUrls());
  const im = miss.length ? await precacheImages(miss, (k, n) => say(`Guardando imágenes: ${k} de ${n}`)) : { fail: 0 };
  const list = r.news.length > 3 ? [...r.news.slice(0, 2), `${r.news.length - 2} más`] : r.news;
  return [
    list.length ? `Contenido nuevo: ${list.join(', ').replace(/, ([^,]*)$/, ' y $1')}.` : r.failed.length || v === 'cortada' ? '' : v === 'fallo' ? 'Tienes el contenido más reciente.' : 'Tienes la última versión y el contenido más reciente.',
    v === 'fallo' ? 'No se ha podido comprobar si hay una versión nueva de la app: prueba otra vez dentro de un rato.' : v === 'cortada' ? 'Hay una versión nueva de la app, pero no se ha podido descargar: prueba otra vez dentro de un rato.' : '',
    r.failed.length ? 'Una parte del contenido nuevo no se ha podido descargar: se volverá a intentar.' : '',
    im.fail ? `${im.fail === 1 ? 'Una imagen no se ha podido guardar' : `${im.fail} imágenes no se han podido guardar`}: se volverá a intentar.` : '',
  ].filter(Boolean).join(' ');
}

// Personalizar: colores, letra, movimiento y detalles, con una muestra que cambia al momento
function lookScreen() {
  const w = layout({ bar: appbar({ title: 'Personalizar', sub: 'Los cambios se ven al momento', back: () => go('ajustes') }), tab: 'ajustes', cls: 'fill look' });
  const tiles = h('div', { class: 'lk-tiles' }, ...'NURIA'.split('').map((c) => h('span', { class: 'lk-tile' }, c)));
  const demo = h('section', { class: 'lk-demo', 'aria-hidden': 'true' }, h('div', { class: 'lk-txt' }, h('b', {}, 'Así se ve'), h('span', {}, 'Título, texto y fichas')), tiles);
  w.append(demo);
  const pop = () => deal(tiles.children, { step: 55 });
  // Cambia el ajuste con un fundido corto de toda la pantalla
  const change = (f) => {
    const run = () => upd(f);
    if (document.startViewTransition && !reduced()) { document.documentElement.dataset.nav = 'fade'; document.startViewTransition(run).finished.finally(() => delete document.documentElement.dataset.nav); }
    else run();
  };
  // Grupo de botones de los que solo uno está elegido
  const radios = (cls, list, cur, make, onPick) => {
    const box = h('div', { class: cls, role: 'group' });
    for (const o of list) {
      const b = h('button', { type: 'button', 'aria-pressed': String(o[0] === cur) }, ...make(o));
      tap(b, () => { if (b.getAttribute('aria-pressed') === 'true') return; for (const x of box.children) x.setAttribute('aria-pressed', String(x === b)); onPick(o[0]); }, 120);
      box.append(b);
    }
    return box;
  };
  const s = settings();
  const head = (t) => h('h3', { class: 'lhead' }, t);
  pager(w, [
    ['Colores', (p) => p.append(
      radios('lk-pal', PALETAS, s.palette, ([, name, , c]) => [h('i', { style: { '--a': c[0], '--b': c[1], '--c': c[2] } }), h('b', {}, name)], (v) => change((x) => (x.palette = v))),
      head('Fondo'),
      seg(MODOS, s.mode, (v) => change((x) => (x.mode = v))))],
    ['Letra', (p) => p.append(
      radios('lk-font', LETRAS, s.font, ([, name, sub, hd, tx]) => [h('b', { style: { fontFamily: `"${hd}"` } }, name), h('small', { style: { fontFamily: `"${tx}"` } }, sub)], (v) => change((x) => (x.font = v))),
      head('Tamaño'),
      seg(TEXT_SIZES, s.textSize, (v) => change((x) => (x.textSize = v))))],
    ['Movimiento', (p) => {
      const again = h('button', { class: 'btn sec small', type: 'button' }, 'Ver un ejemplo');
      tap(again, () => { pop(); burst(tiles.children[2]); });
      p.append(...[
        radios('lk-mov', MOVIMIENTOS, motion(s), ([, name, sub]) => [h('span', { class: 'ct' }, h('b', {}, name), h('small', {}, sub)), h('span', { class: 'ck', html: ICON.check })], (v) => { upd((x) => { x.motion = v; x.reduceMotion = v === 'poco'; }); pop(); if (v === 'vivo') setTimeout(() => burst(tiles.children[2]), 380); }),
        again,
        systemReduced() ? h('p', { class: 'note lnote' }, 'Tu móvil tiene activado «Reducir animaciones», así que al principio NurIA viene sin movimiento. Si aquí eliges otra cosa, manda lo que elijas.') : null].filter(Boolean));
    }],
    ['Detalles', (p) => {
      const pat = radios('lk-pat', DIBUJOS, s.pattern, ([k, name]) => [h('i', { 'data-dibujo': k }), h('b', {}, name)], (v) => change((x) => (x.pattern = v)));
      p.append(head('Dibujo del azulejo'), pat, ...group('Al jugar',
        lrow({ title: 'Sonido de fichas', sub: 'Un golpecito al colocar cada pieza', toggle: { on: s.clicks, change: (v) => { upd((x) => (x.clicks = v)); if (v) click(); } } }),
        canBuzz() ? lrow({ title: 'Vibración', sub: 'Muy corta, al colocar cada pieza', toggle: { on: s.haptic, change: (v) => { upd((x) => (x.haptic = v)); if (v) buzz(18); } } }) : null));
    }],
  ], 'aspecto');
}
// Poner el progreso a cero: se explica qué se borra y qué no, y se pide confirmación
function resetSheet() {
  const li = (t) => h('li', {}, t);
  const ok = h('button', { class: 'btn danger mt', type: 'button' }, 'Poner a cero'), no = h('button', { class: 'btn ghost mt', type: 'button', 'data-back': true }, 'Cancelar');
  tap(no, hideSheet);
  tap(ok, () => { resetAll(); toast('El progreso empieza de cero'); go('inicio'); });
  openSheet(h('div', { class: 'in reset' }, h('h3', {}, '¿Poner el progreso a cero?'),
    h('div', { class: 'rs-col del' }, h('b', {}, 'Se borra'), h('ul', {}, li('Todo lo que enseña la pantalla «Progreso»: días jugados, racha, aciertos, tiempos y máximos'), li('La misión de hoy, que empieza otra vez'))),
    h('div', { class: 'rs-col keep' }, h('b', {}, 'Se queda como está'), h('ul', {}, li('Tus pueblos y sus monedas'), li('Los artículos que has leído'), li('El nivel de cada juego'), li(mio.lasFotos().length + mio.lasCanciones().length ? 'Los ajustes, y tus fotos y canciones' : 'Los ajustes'))),
    h('p', { class: 'note' }, 'No se puede deshacer, salvo que tengas guardada una copia de seguridad.'), ok, no));
}

// Copia de seguridad: guardar el progreso en un archivo y recuperarlo en otro móvil. Con fotos y canciones de «Lo mío» el
// archivo es un .zip (copia.json y una carpeta mio); sin ellas, el .json de siempre
function backupCard() {
  const last = get('lastBackup', null), nf = mio.lasFotos().length, nc = mio.lasCanciones().length;
  const lastTxt = h('p', { class: 'note' }, last ? `Última copia: ${fechaCopia(new Date(last))}.` : 'Todavía no has guardado ninguna copia.');
  const made = () => { set('lastBackup', new Date().toISOString()); lastTxt.textContent = `Última copia: ${fechaCopia(new Date())}.`; };
  let con = nf + nc > 0 && get('copiaMio', true);
  const build = async (avisa) => {
    const txt = new Blob([JSON.stringify(exportProgress())], { type: 'application/json' });
    if (!con) return new File([txt], `nuria-copia-${dayKey()}.json`, { type: 'application/json' });
    const { haz } = await import('./zip.js');
    return new File([await haz([['copia.json', txt], ...await mio.paraCopia()], avisa)], `nuria-copia-${dayKey()}.zip`, { type: 'application/zip' });
  };
  // Mientras se prepara, el botón dice por dónde va
  const prepara = async (b) => {
    const t = b.textContent; b.disabled = true;
    try { return await build((k, n) => { b.textContent = `Preparando… ${Math.round(100 * k / n)} %`; }); }
    catch (e) { console.warn('copia', e); toast('No se ha podido preparar la copia. Prueba sin las fotos ni las canciones.', 4500); return null; }
    finally { b.disabled = false; b.textContent = t; }
  };
  const download = (f) => {
    const url = URL.createObjectURL(f);
    const a = h('a', { href: url, download: f.name }); document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    made(); toast('Copia guardada en la carpeta de descargas.', 3500);
  };
  const sePuedeEnviar = () => { try { return !!(navigator.share && navigator.canShare && navigator.canShare({ files: [con ? new File(['PK'], 'x.zip', { type: 'application/zip' }) : new File(['{}'], 'x.json', { type: 'application/json' })] })); } catch (e) { return false; } };
  const sb = h('button', { class: 'btn', type: 'button' }, 'Enviar copia'), sn = h('p', { class: 'note' }, 'Por ejemplo, mándatela por WhatsApp o por correo para tenerla guardada.');
  tap(sb, async () => {
    const f = await prepara(sb); if (!f) return;
    try { await navigator.share({ files: [f], title: 'Copia de NurIA' }); made(); toast('Copia enviada.'); }
    catch (e) { if (!e || e.name !== 'AbortError') download(f); }
  });
  const db = h('button', { class: 'btn', type: 'button' }, 'Descargar copia'); tap(db, async () => { const f = await prepara(db); if (f) download(f); });
  const draw = () => { const v = sePuedeEnviar(); sb.hidden = sn.hidden = !v; db.classList.toggle('ghost', v); };
  const mb = Math.max(1, Math.round(mio.pesa() / 1e6));
  const suyo = nf + nc ? h('div', { class: 'list copia-mio' }, lrow({ title: 'Con mis fotos y canciones', sub: `${cuantas(nf, nc)}, ${mb} MB`, toggle: { on: con, change: (v) => { con = v; set('copiaMio', v); draw(); } } })) : null;
  const input = h('input', { type: 'file', hidden: true });
  const rb = h('button', { class: 'btn ghost mt', type: 'button' }, 'Recuperar una copia');
  tap(rb, () => { input.value = ''; input.click(); });
  input.addEventListener('change', async () => {
    const f = input.files && input.files[0];
    if (!f) return;
    let obj, fecha, cosas = [];
    try {
      const mala = () => new Error('Este archivo no es una copia de NurIA.');
      let texto = f;
      if (await f.slice(0, 2).text() === 'PK') {
        const { abre } = await import('./zip.js'); let z;
        try { z = await abre(f); } catch (e) { throw new Error('El archivo está incompleto o dañado. Prueba a descargarlo otra vez.'); }
        texto = z.get('copia.json'); if (!texto) throw mala();
        cosas = await mio.leeCopia(z);
      }
      if (texto.size > 5e6) throw mala();
      try { obj = JSON.parse(await texto.text()); } catch (e) { throw mala(); }
      fecha = checkBackup(obj);
    } catch (e) { toast(e.message, 4500); return; }
    let pueblos = '';
    try { const t = obj.data.pueblo, n = 1 + (obj.data.pueblos || []).length; if (t) pueblos = n > 1 ? ` En esa copia hay ${n} pueblos.` : ` En esa copia, tu pueblo tiene ${population(t)} vecinos.`; } catch (e) { pueblos = ''; }
    const cf = cosas.filter((x) => x.f.tipo === 'foto').length;
    const ok = h('button', { class: 'btn', type: 'button' }, 'Recuperar');
    const no = h('button', { class: 'btn ghost mt', type: 'button', 'data-back': true }, 'Cancelar');
    tap(no, hideSheet);
    tap(ok, async () => {
      let falta = false;
      if (cosas.length) {
        ok.disabled = no.disabled = true; $('#sheet').classList.remove('modal'); // no se cierra tocando fuera a medio camino
        try { await mio.recupera(cosas, (k, n) => { ok.textContent = `Recuperando… ${Math.round(100 * k / n)} %`; }); } catch (e) { console.warn('copia', e); falta = true; }
      }
      try { importProgress(obj); } catch (e) { hideSheet(); toast(e.message, 4500); return; }
      hideSheet(); toast(falta ? 'Copia recuperada, pero no han cabido todas las fotos y canciones.' : 'Copia recuperada.', 4000);
      setTimeout(() => { history.replaceState(null, '', '#inicio'); location.reload(); }, falta ? 3500 : 700);
    });
    const tt = $('#toast'); if (tt) tt.hidden = true;
    openSheet(h('div', { class: 'in town-sheet' }, h('h3', {}, 'Recuperar la copia'),
      h('p', { class: 'ex' }, `Copia${fecha ? ' del ' + fechaCopia(fecha) : ''}. Sustituirá lo que haya en este móvil: estadísticas, artículos leídos, pueblos, nivel de cada juego y ajustes.${pueblos}`),
      cosas.length ? h('p', { class: 'ex' }, `Trae ${cuantas(cf, cosas.length - cf)}, que se suman a las que ya tengas.`) : null, ok, no));
  });
  draw();
  return h('div', { class: 'card' }, h('p', {}, 'Guarda en un archivo todo lo que llevas: estadísticas, artículos leídos, pueblos, nivel de cada juego y ajustes. Si cambias de móvil, abre NurIA en el nuevo y recupera ese archivo.'), suyo, sb, sn, db, rb, input, lastTxt);
}

// ---------------- Créditos ----------------
async function credits() {
  const w = layout({ bar: appbar({ title: 'Créditos', back: () => go('ajustes/acerca') }), tab: 'ajustes', cls: 'settings' });
  w.append(h('p', { class: 'muted', style: { marginTop: 0 } }, 'Las imágenes proceden de Wikimedia Commons y son de dominio público o tienen licencias libres. Toca un título para ver su página original.'));
  w.append(h('div', { class: 'card' }, h('b', {}, 'Diccionario de los juegos de palabras'), h('p', { class: 'note' }, 'Lista de palabras basada en wordfreq (Robyn Speer y colaboradores, licencia CC BY-SA 4.0), filtrada con el diccionario ortográfico de español RLA-ES de LibreOffice.')));
  w.append(h('div', { class: 'card' }, h('b', {}, 'Tipografías'), h('p', { class: 'note' }, 'Fraunces, Figtree, Outfit, Nunito, Playfair Display, Literata y Lexend, de sus respectivos autores. Todas con licencia SIL Open Font License 1.1.')));
  // De cada fuente: enlace, licencia y qué fragmentos son suyos (lo piden las licencias CC BY)
  const enlace = (u, t) => h('a', { href: u, target: '_blank', rel: 'noopener' }, t);
  const cc = (l) => { const [, t, v] = l.split(' '); return t ? enlace(`https://creativecommons.org/licenses/${t.toLowerCase()}/${v}/deed.es`, l) : l === 'CC0' ? enlace('https://creativecommons.org/publicdomain/zero/1.0/deed.es', l) : l; };
  w.append(h('div', { class: 'card cred-gr' }, h('b', {}, 'Grabaciones de ópera y zarzuela'),
    h('p', { class: 'note' }, 'Los autores de las obras murieron hace más de 80 años y las grabaciones son de dominio público o tienen licencias libres. Son fragmentos: están cortados, igualados de volumen y, los discos antiguos, limpiados de ruido. Cada uno conserva la licencia de su original.'),
    ...Object.entries(FUENTES).map(([k, [nom, lic, url]]) => {
      const suyas = GRABACIONES.filter((g) => g.fuente === k);
      return h('details', {}, h('summary', {}, `${nom} (${suyas.length})`), h('p', { class: 'note' }, 'Licencia: ', cc(lic), '. ', enlace(url, 'Página original'), '.'),
        h('p', { class: 'note' }, suyas.map((g) => `${g.titulo ? g.titulo + ', de ' : ''}${g.obra} (${g.autor}): ${g.quien}, ${g.anyo}`).join('. ') + '.'));
    })));
  w.append(h('div', { class: 'card' }, h('b', {}, 'Melodías de ópera'), h('p', { class: 'note' }, 'Son de dominio público. Las partituras vienen de Mutopia Project (Carmen, licencia CC BY-SA), de la colección PDMX (CC BY 4.0) y del corpus de music21.')));
  const { AUTORES } = await import('./ambiente-lista.js');
  w.append(h('div', { class: 'card cred-gr' }, h('b', {}, 'Sonidos del pueblo'),
    h('p', { class: 'note' }, 'Son grabaciones de campos, pueblos y animales, casi todas hechas en España, tomadas de ', enlace('https://aporee.org/maps/', 'radio aporee'), ' y ', enlace('https://freesound.org', 'Freesound'), '. Están recortadas, limpias de ruido e igualadas de volumen. Cada una conserva la licencia de su original.'),
    ...AUTORES.map(([quien, lic, l]) => h('details', {}, h('summary', {}, `${quien} (${l.length})`), h('p', { class: 'note' }, 'Licencia: ', cc(lic), '.'), h('p', { class: 'note' }, ...l.flatMap(([n, u], i) => [i ? ', ' : '', enlace(u, n)]), '.'))),
    h('p', { class: 'note' }, 'Las voces de los vecinos son sintéticas. Se han hecho con ', enlace('https://github.com/rhasspy/piper', 'Piper'), ' (voces davefx, ', cc('CC0'), ', y sharvard, creada con el ', enlace('https://datashare.ed.ac.uk/handle/10283/574', 'Sharvard Corpus'), ' de Vincent Aubanel, María Luisa García Lecumberri y Martin Cooke, ', cc('CC BY 4.0'), ') y con ', enlace('https://huggingface.co/hexgrad/Kokoro-82M', 'Kokoro'), ', de hexgrad (Apache 2.0).')));
  w.append(h('div', { class: 'card' }, h('b', {}, 'Personajes'),
    h('p', { class: 'note' }, 'Los cuerpos, las caras, el pelo y parte de la ropa parten de los modelos de ', enlace('https://github.com/makehumancommunity/makehuman', 'MakeHuman'), ' (', cc('CC0'), '). Los trajes de flamenca y de nazareno, la mantilla y otras prendas son propias de NurIA.'),
    h('p', { class: 'note' }, 'Las formas de andar vienen de ', enlace('https://doi.org/10.5281/zenodo.8127870', '100STYLE'), ', movimientos de una persona real grabados por Ian Mason, Sebastian Starke y Taku Komura (', cc('CC BY 4.0'), '); están resumidos y adaptados a cada cuerpo.'),
    h('p', { class: 'note' }, 'Las charlas y las posturas sentadas se han obtenido de ', enlace('http://mocap.cs.cmu.edu', 'mocap.cs.cmu.edu'), ', la base de movimientos de la Universidad Carnegie Mellon, creada con fondos de la NSF (EIA-0196217).')));
  w.append(h('div', { class: 'card' }, h('b', {}, 'Cuadros retocados y escenas'), h('p', { class: 'note' }, 'En «Las diferencias» hay cuadros de Botticelli, Canaletto, Bellotto y Degas a los que se les ha cambiado algo a propósito. Las fotografías son del Metropolitan Museum of Art de Nueva York, que las cede al dominio público (CC0). Las escenas dibujadas son propias de NurIA.')));
  const list = h('div', { class: 'card credits' });
  w.append(list);
  const its = C.all((x) => x.img && x.file), files = new Set(its.map((x) => x.file));
  for (const a of C.arts) if (a.f <= dayKey() && !files.has(a.file)) its.push({ img: a.img, orig: a.orig, file: a.file, label: a.title, caption: a.caption });
  const cache = get('credits', {});
  const rows = {};
  for (const it of its) {
    const c = it.credit || cache[it.file] || null;
    const lic = h('div', { class: 'autoria' }, c ? `${c.author ? 'Autor: ' + c.author + ' · ' : ''}${c.license || ''}` : 'Cargando autoría…');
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
  applyTheme();
  try { await loadContent(); }
  catch (e) {
    app.innerHTML = '';
    app.append(h('div', { class: 'boot' }, h('div', { class: 'center' }, wordmark('big'), h('p', {}, 'No se ha podido cargar el contenido. Comprueba la conexión y vuelve a abrir la aplicación.'))));
    return;
  }
  // Las fotos y canciones de «Lo mío». Si el móvil tardara en abrirlas, no se le hace esperar
  await Promise.race([mio.carga(), new Promise((ok) => setTimeout(ok, 1500))]);
  // Como en una app: sin menú de «guardar imagen» al dejar el dedo pulsado
  document.addEventListener('contextmenu', (e) => { if (!e.target.closest('input,textarea,a[href],.art-body')) e.preventDefault(); });
  initFavoritos({ layout, appbar, pager, sections: () => gameSections().map(([t, l]) => [t, l.filter(([id]) => exercise(id)), GAME_SECTIONS.findIndex(([x]) => x === t)]), tab: (t) => SECTION_TAB[t], name: (id) => exercise(id).name, icon: (id) => GAME_ICONS[id] || '',
    open: (r) => { origin = curRoute() === 'inicio' ? 'inicio' : 'juegos'; go(r); } });
  initArticulos({ go, layout, appbar, onBack: (f) => { screenBack = f; } });
  startNav(); cintaPruebas(go); // PRUEBAS
  window.addEventListener('popstate', onPop);
  route();
  offerInstall(curRoute, go);
  await initVersiones();
  if (navigator.storage && navigator.storage.persist) { try { await navigator.storage.persist(); } catch (e) {} }
  // Las imágenes, después: mientras la pantalla está descargando, Chrome recién abierto deja para luego la versión nueva
  await Promise.race([lookForNews(), new Promise((ok) => setTimeout(ok, 8000))]);
  prepareImages();
  prepareArticles();
}
boot();
