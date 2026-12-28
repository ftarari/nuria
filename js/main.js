// NurIA — aplicación principal
import { h, tap, img, toast, feedback, hideSheet, openSheet, ICON, iconBtn, $, wordmark, brandmark, setLearning, tapada } from './ui.js';
import { howTo, levelInfo, buttonsHelp, HOW_IDS, autoTheme } from './ayuda.js';
import { loadContent, C, missingImages, precacheImages, fetchContent, contentWaiting, lazyPack } from './content.js';
import { settings, saveSettings, day, saveDay, record, recordLeft, recordTime, addDuration, markMission, streak, get, set, THEMES, FAMS, resetAll, exportProgress, checkBackup, importProgress, abreLoJugado, juegoDe, nivelJuego } from './store.js';
import { nextChallenge, noteChoice, updateLevel, missionPlan, verdict, exercise, opcionesDe, gameChallenge, gameThemes } from './engine.js';
import { townTile, townScreen, population } from './pueblo.js';
import { bandaJuego, resultadoJuego, olvidaVuelta } from './encargos-pantalla.js';
import { houseScreen } from './casa.js';
import { peopleScreen } from './personajes.js';
import { LEVELS as TOWN_LEVELS, level as townLevel, setDif, town, towns } from './pueblo-datos.js';
import { earn, earnMission, rewardBox, rain, upTo, allPlus, plusTxt, coinsTxt, num, COIN, PLUS_AZAR } from './monedas.js';
import { baremoScreen, plusTag } from './baremo.js';
import { retales, RETAL } from './retales.js';
import { CLASES, POR_GUSTO, JUEGOS, EXTRAS, fraseDe, esExtra, nombreExtra } from './catalogo.js';
import { paginaTodos, paraVarias, marcas, marcasTxt, FILTROS } from './catalogo-pantalla.js';
import { initArticulos, articleOfDay, articleCard, articleScreen, archiveScreen } from './articulos.js';
import { fechaLarga, dayKey, fmtMin, fmtPct, esc, pick, clamp, MESES, enEste } from './util.js';
import { begin as audioBegin, screen as audioScreen, end as audioEnd, stopAll as audioStop } from './sonido.js';
import { anim, deal, pop, burst, confetti, countUp, coinRain, clearFx, enter, watchPhases, buzz, canBuzz } from './anim.js';
import { empieza as empiezaMusica, calla as callaMusica } from './musica-fondo.js';
import { enBreve as sonidoEnBreve, pantallaSonido } from './ajustes-sonido.js';
import { ponAltavoz, cierraAltavoz, alVolverElSonido } from './boton-sonido.js';
import { stopwatch, fmtClock, canClock, CLOCK } from './reloj.js';
import { progressScreens } from './progreso.js';
import { offerInstall, installButton } from './instalar.js';
import { creaVisitas } from './visita.js';
import { cerrado, cerrados, abreJuego, sinEstrenar, estrena, porAbrir } from './candados.js';
import { tarjetaCerrada, hojaCerrada, CANDADO } from './candados-pantalla.js';
import { initFavoritos, isFav, favs, starBtn, favRow, favButton, favScreen } from './favoritos.js';
import { preparaMesa, abreMesa, reglasMesa, valeMesa, creaLejos, sabeMesa, MESA_HELP } from './clasicos/nucleo.js';
import { hayNube, abre as abreSala, acepta, rechaza, hojaEntrar, hojaInvitacion, lista as listaLejos, aviso as avisoLejos, refresca as refrescaPartidas, deFallo } from './juntos/pantalla.js';
import { inicia as iniciaAvisos, cambiaPantalla } from './juntos/avisos.js';
import { CLASICO } from './clasicos/fichas.js';
import { DUELO } from './duelo/juegos.js';
import * as mio from './mio.js';
import { mioScreen, MIO } from './mio-pantalla.js';
import { cuantas } from './mio-entrada.js';
import { GRABACIONES, FUENTES } from './grabaciones.js';
import { applyTheme, motion, systemReduced, PALETAS, MODOS, LETRAS, DIBUJOS, MOVIMIENTOS } from './tema.js';
import { VERSION } from './version.js';
import { GAME_ICONS } from './iconos.js';
import { IC as MU } from './ex/musica.js';
import * as mosaicos from './ex/mosaico-galeria.js';
import { resumen as calidadElegida } from './calidad.js';
import { panelGraficos } from './graficos.js';
import { solfeoTile, solfeoScreen, preparaSolfeo, solfeoCreditos, avisoNivel, esperaNivel } from './solfeo/entrada.js';
import { karaokeScreen, karaokeCreditos, karaokeAbierto, hayPianoBar, hojaKaraoke } from './karaoke/entrada.js';
import { alcance, topa, CON_LECCIONES } from './solfeo/alcance.js';
import { initVersiones, avisoVersion, buscaVersion, cambia } from './actualizar.js';
import { hayNovedades, ofreceNovedades, verNovedades } from './novedades.js';
import { anexo, abre as abreAnexos, alCambiar } from './anexos.js';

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
// Desde dónde se ha entrado en «Juegos al azar»: su sitio es Juegos, pero también se llega al acabar la misión, desde Inicio
let azarDe = 'juegos';
const alAzar = (de) => { azarDe = de; go('libre'); };
// Al karaoke se entra desde la Sala de música y desde el piano bar del pueblo: se vuelve a donde se estaba
let karDe = 'solfeo';
const alKaraoke = (de) => { karDe = de; go('karaoke'); };
const laSala = (sub) => solfeoScreen(sub, { layout, appbar, pager, go, jugar: juegosDeMusica, karaoke: () => alKaraoke('solfeo') });
const verMonedas = (de) => { monDe = de; go('monedas'); };
const fromFav = (r) => r.startsWith('juego/') || r === 'favoritos';
let quien = null, alguien = null; // el personaje que se abre en el editor, y al que se acompaña por el pueblo
let entraAndando = false, saleAndando = false; // se entra en casa por la puerta, o se sale por ella al pueblo
// Botón de volver del pueblo y de la casa: paseando, primero deja el paseo (la pantalla pone en antes() qué hacer; true si ya está hecho)
const volverDe = (txt, a) => { const b = iconBtn(ICON.back, txt, () => { if (!(b.antes && b.antes())) go(a); }); return b; };
const parentOf = (r) => r === 'inicio' ? null : r.startsWith('solfeo/') ? 'solfeo' : r === 'karaoke' ? karDe : r.startsWith('karaoke/') ? 'karaoke' : r === 'lomio' ? 'juegos' : r === 'monedas' ? monDe : r === 'libre' ? azarDe : r === 'casa' || r === 'paseo' || r === 'personajes' ? 'pueblo' : fromFav(r) ? origin : r.startsWith('progreso/') ? 'estadisticas' : r === 'creditos' ? 'ajustes/acerca' : r.startsWith('ajustes/') ? 'ajustes' : r.startsWith('articulos/') ? 'articulos' : 'inicio';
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
  const need = curRoute() !== 'inicio' || visitas.activa() || !!$('.in.novedades');
  if (need && !backW) {
    try { const w = new CloseWatcher(); w.onclose = () => { if (backW === w) backW = null; onBackGesture(); armBack(); }; backW = w; } catch (e) { backW = null; }
  } else if (!need && backW) { const w = backW; backW = null; w.destroy(); }
}
function onBackGesture() {
  if (visitas.activa()) { visitas.atras(); return; }
  const sh = $('#sheet');
  if (!sh.hidden) { const b = sh.querySelector('[data-back]'); if (b) b.click(); else hideSheet(); return; }
  if (screenBack) { screenBack(); return; }
  const p = parentOf(curRoute()); if (p) go(p);
}
// Las visitas guiadas (visita.js): la de la app y la del pueblo
const visitas = creaVisitas({ go, ruta: curRoute, cambio: armBack });
const ofreceVisita = () => { if (curRoute() === 'inicio' && $('#sheet').hidden) visitas.ofrece('general'); };
// Aparatos unidos (js/union/): lo que se hace en uno sale en los demás. Solo se carga si se ha unido alguno
let union = null, cosas = null, sinUnion = false, enEspera = false, dobles = [];
const TRANQUILAS = /^(inicio|juegos|solfeo|estadisticas|ajustes|ajustes\/aparatos)$/, CON_PUEBLO = /^(pueblo|casa|paseo|personajes)$/, CON_JUEGO = /^(pueblo|casa|paseo|personajes|juego|mision|libre|karaoke)(\/|$)/;
// Han llegado cosas de otro aparato: se vuelve a pintar la pantalla, sin moverla de donde estaba
function alLlegar(claves) {
  applyTheme(settings()); if (enEspera || !calm() || curRoute() === 'ajustes/aparatos' || (curRoute() === 'solfeo' && claves && !claves.includes('solfeo'))) return;
  const l = () => [...app.querySelectorAll('.view,.page')], y = l().map((x) => x.scrollTop); route('quieto'); l().forEach((x, i) => { x.scrollTop = y[i] || 0; });
}
alVolverElSonido(() => alLlegar()); // vuelven los juegos de música a la lista
async function avisaDobles(seguir) { const l = dobles; dobles = []; const { hojaDobles } = await import('./union/pantalla.js'); hojaDobles(l, seguir); }
async function empiezaUnion() {
  if (union) { if (cosas) cosas.ponAlDia(); return; }
  const u = await import('./union/union.js'); if (union) return; union = u;
  u.inicia({
    calma: () => enEspera || (TRANQUILAS.test(curRoute()) && calm() && !visitas.activa()), refresca: alLlegar,
    dobles: (l) => { dobles.push(...l); if (!enEspera) avisaDobles(); },
    vuelve: () => { if (/^(pueblo|casa|paseo)$/.test(curRoute())) route(); },
    otra: () => { if (CON_PUEBLO.test(curRoute())) { history.replaceState(null, '', '#inicio'); location.reload(); } else if (TRANQUILAS.test(curRoute())) alLlegar(); },
  });
  // Y las fotos, la música y las partituras. Si falla, el progreso sigue pasando igual
  import('./union/cosas.js').then((c) => { cosas = c; c.inicia({
    calma: () => TRANQUILAS.test(curRoute()) && calm() && !visitas.activa(), suave: () => CON_JUEGO.test(curRoute()),
    refresca: (k) => { if (curRoute() === 'solfeo' && k.has('p')) alLlegar(['solfeo']); },
  }); }).catch((e) => console.warn('dispositivos', e));
}
// Antes de abrir el pueblo se espera un momento, si hace falta, a tener lo último: construir sobre lo de ayer dejaría dos pueblos
async function esperaUnion(r) {
  enEspera = true; app.append(h('div', { class: 'boot un-boot' }, h('div', { class: 'center' }, h('p', {}, 'Trayendo lo último de tus dispositivos…'))));
  try { await empiezaUnion(); await union.espera(4000); } catch (e) { sinUnion = true; console.warn('unión', e); } // si no se puede cargar, se entra sin ella
  enEspera = false;
  const sigue = () => { if (curRoute() === r) route(); };
  if (dobles.length && curRoute() === r) avisaDobles(sigue); else sigue();
}
// Las novedades (novedades.js), la primera vez que se entra tras actualizar. Van después de la hoja de instalar y antes de la visita,
// nunca encima. Solo en las pantallas con pestañas: si se abre la app en un juego o en el pueblo, esperan a que se salga
let abierta = false; // ya ha pasado la hoja de instalar, si tocaba
function novedades(despues = () => {}) {
  if (!abierta || visitas.activa() || !calm() || !ofreceNovedades(() => { armBack(); despues(); })) return false;
  armBack(); return true;
}
// Cambio de pantalla con una transición corta, como en las apps (si el móvil la admite y no se han reducido las animaciones)
let vt = null;
function route(dir = 'fade') {
  const render = () => {
    hideSheet(); cierraAltavoz();
    screenBack = null;
    if (leaveCurrent) { const f = leaveCurrent; leaveCurrent = null; f(); }
    audioEnd();
    const r = curRoute();
    if (!fromFav(r)) origin = 'juegos'; if (r !== 'pueblo' && !/^(juego|karaoke)/.test(r)) olvidaVuelta(); // al volver de un encargo o del karaoke, al mismo sitio
    callaMusica('coro', /^(solfeo|karaoke)/.test(r) || (r.startsWith('juego/') && origin === 'solfeo')); // en «Sala de música» y en el karaoke no hay música de fondo, suene algo o no, ni al abrir uno de sus juegos
    app.innerHTML = '';
    if (r.startsWith('partida/')) { history.replaceState(history.state, '', '#juegos'); verDeMesa(); games(); if (hayNube()) conCodigo(r.slice(8)); }
    else if (r.startsWith('juego/') && !puedeJugar(r.slice(6))) { history.replaceState(history.state, '', '#juegos'); games(); verCerrado(juegoDe(r.slice(6))); }
    else if (r.startsWith('juego/') && (CLASICO[r.slice(6)] || (remota && DUELO[r.slice(6)]))) mesaClasica(r.slice(6));
    else if (r.startsWith('juego/') && exercise(r.slice(6))) play('game', r.slice(6));
    else if (r.startsWith('solfeo')) leaveCurrent = laSala(r.slice(7));
    else if (/^karaoke(\/|$)/.test(r) && !karaokeAbierto()) { history.replaceState(history.state, '', '#solfeo'); leaveCurrent = laSala(''); hojaKaraoke(go); }
    else if (r === 'karaoke' || r.startsWith('karaoke/')) leaveCurrent = karaokeScreen(r.slice(8), { layout, appbar, pager, go, vuelta: karDe });
    else if (r.startsWith('progreso/')) progress.detail(r.slice(9));
    else if (r.startsWith('articulos/')) leaveCurrent = articleScreen(r.slice(10));
    else if (r.startsWith('ajustes/') && SUBSETTINGS[r.slice(8)]) SUBSETTINGS[r.slice(8)]();
    else if (CON_PUEBLO.test(r) && unido() && hayNube() && !sinUnion && (!union || union.falta())) esperaUnion(r);
    else ({ inicio: home, mision: () => play('mission'), libre: () => play('free'), juegos: games, lomio: () => { leaveCurrent = mioScreen({ layout, appbar, pager, lrow, go: (x) => { if (x.startsWith('juego/')) origin = 'lomio'; go(x); }, back: () => go('juegos'), icon: (id) => GAME_ICONS[id] || '' }); }, favoritos: () => favScreen(() => go(origin)), monedas: monedasScreen, pueblo: () => { leaveCurrent = townScreen(app, volverDe('Volver', 'inicio'), { juegos: () => go('juegos'), casa: (como) => { entraAndando = como === 'andar'; go('casa'); }, personajes: (id) => { quien = id || null; go('personajes'); }, aPie: saleAndando, sigue: alguien, volver: (f) => { screenBack = f; }, juega: (id) => { origin = 'pueblo'; go('juego/' + id); }, karaoke: () => alKaraoke('pueblo'), visita: () => visitas.abre('pueblo') }); saleAndando = false; alguien = null; }, casa: () => { leaveCurrent = houseScreen(app, volverDe('Volver al pueblo', 'pueblo'), { entrada: entraAndando ? 'andar' : null, alPueblo: () => { saleAndando = true; go('pueblo'); }, personajes: (id) => { quien = id || null; go('personajes'); } }); entraAndando = false; }, personajes: () => { leaveCurrent = peopleScreen(app, volverDe('Volver al pueblo', 'pueblo'), { quien, verlo: (id) => { alguien = id; go('pueblo'); } }); quien = null; }, estadisticas: progress.main, ajustes: settingsScreen, creditos: credits, articulo: () => { leaveCurrent = articleScreen(); }, articulos: archiveScreen }[r] || home)();
    app.dataset.ruta = curRoute(); if (anexo()) anexo().viste({ app, go, ruta: curRoute() });
    armBack(); visitas.llega(curRoute());
    if (contentWaiting()) setTimeout(putContent, 600);
    if (abierta && hayNovedades()) setTimeout(novedades, 600);
    if (hayNube()) cambiaPantalla();
    if (union && dir !== 'quieto') setTimeout(union.llega, 400); if (cosas && dir !== 'quieto') setTimeout(cosas.llega, 600);
  };
  if (dir === 'quieto' || !document.startViewTransition || reduced() || visitas.activa() || document.visibilityState === 'hidden') { render(); return; }
  try { if (vt) vt.skipTransition(); } catch (e) {}
  document.documentElement.dataset.nav = dir;
  try {
    const t = document.startViewTransition(render);
    vt = t; t.ready.catch(() => {}); // si otra pantalla llega antes de que acabe, no es un fallo
    t.finished.finally(() => { if (vt === t) { vt = null; delete document.documentElement.dataset.nav; } });
  } catch (e) { render(); }
}

// ---------------- Armazón de las pantallas ----------------
// Cabecera fija arriba, contenido que se desplaza solo si hace falta y, en las secciones principales,
// barra de pestañas abajo. La página nunca se desplaza entera, como en una app.
const TAB_IC = {
  inicio: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10.5L12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z"/></svg>',
  juegos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/></svg>',
  pueblo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 20h18M5 20v-8l4.5-4L14 12v8"/><path d="M14 13V6l3-2.5L20 6v14M8.5 20v-4h2v4"/></svg>',
  solfeo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 17.5v-11l10-2v11"/><circle cx="6.6" cy="17.5" r="2.4"/><circle cx="16.6" cy="15.5" r="2.4"/></svg>',
  ajustes: ICON.gear,
};
// El pueblo ocupa la pantalla entera, sin esta barra: se entra desde aquí y se sale con su botón de volver
const TABS = [['inicio', 'Inicio'], ['juegos', 'Juegos'], ['pueblo', 'Pueblo'], ['solfeo', 'Música'], ['ajustes', 'Ajustes']];
const tabOf = (r) => (r === 'favoritos' || r === 'lomio' ? 'juegos' : r === 'monedas' ? monDe : r === 'libre' ? azarDe : r === 'creditos' || r.startsWith('ajustes') ? 'ajustes' : r === 'estadisticas' || r.startsWith('progreso/') ? 'inicio' : r !== 'pueblo' && TABS.some(([t]) => t === r) ? r : null);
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
// Monta la pantalla y devuelve el contenedor del contenido. La cabecera lleva el altavoz (boton-sonido.js), menos en Ajustes, que tiene su
// apartado, y en la Sala de música y el karaoke, donde no hay ni música de fondo ni efectos
const SIN_ALTAVOZ = /^(ajustes|creditos|solfeo|karaoke)/;
function layout({ bar, tab, cls = '' }) {
  const view = h('main', { class: 'view ' + cls });
  const wrap = h('div', { class: 'wrap' });
  view.append(wrap);
  if (!SIN_ALTAVOZ.test(curRoute())) ponAltavoz(bar);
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
  const btns = tabs.map(([lab, , badge, svg], i) => { // svg: un dibujo delante del nombre
    const b = h('button', { class: 'segtab', role: 'tab', type: 'button' }, svg ? h('i', { html: svg }) : null, h('span', {}, lab), badge != null ? h('small', {}, String(badge)) : null);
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
      ? enEste('El móvil no ha dejado cerrarla desde aquí. Para salir, haz el gesto «Atrás» en esta pantalla (desliza el dedo desde un borde lateral hacia dentro) o ve a la pantalla de inicio del móvil.')
      : android
        ? enEste('Estás usando NurIA dentro del navegador. Para salir, cierra la pestaña o ve a la pantalla de inicio del móvil.')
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
  const prog = h('button', { class: 'pillbtn prog', type: 'button', 'aria-label': 'Tu progreso', html: HOME_IC.progreso + '<span>Progreso</span>' }); for (const b of [racha, prog]) tap(b, () => go('estadisticas'));
  const bar = h('header', { class: 'appbar home' }, h('div', { class: 'brand' }, brandmark(30), wordmark()), h('div', { class: 'grow' }), racha, prog, salir);
  const w = layout({ bar, tab: 'inicio', cls: 'home' });
  w.append(prepBanner);
  if (hayNube()) w.append(avisoLejos((f) => { origin = 'inicio'; aDistancia(f); }, () => { verDeMesa(); go('juegos'); }, contesta));
  const art = articleCard();
  if (art) w.append(art);
  // Misión de hoy: tarjeta baja si está el artículo encima; si no, grande
  const len = d.mission.plan ? d.mission.plan.length : missionPlan(s.retos).length;
  const idx = d.mission.idx;
  const mdone = d.mission.done;
  const dots = h('div', { class: 'dots' });
  for (let i = 0; i < len; i++) dots.append(h('i', { class: i < idx ? (d.mission.results[i] >= 0.6 ? 'on' : 'half') : '' }));
  const mbtn = h('button', { class: 'btn', type: 'button' }, mdone ? (art ? 'Seguir' : 'Seguir con juegos al azar') : idx > 0 ? (art ? 'Continuar' : `Continuar (${idx} de ${len})`) : 'Empezar');
  tap(mbtn, () => (mdone ? alAzar('inicio') : go('mision')));
  const hero = h('section', { class: 'hero' + (mdone ? ' done' : '') + (art ? ' mini' : '') });
  hero.append(h('div', { class: 'hero-body' },
    mdone && !art ? h('div', { class: 'kick' }, '¡Completada!') : null,
    h('h2', {}, 'Misión de hoy'),
    h('div', { class: 'sub' }, mdone ? (art ? '¡Completada! ¿Un rato más?' : 'Muy bien. Si te apetece, puedes seguir un rato más.') : art && idx > 0 ? `Llevas ${idx} de ${len} retos` : len === 1 ? 'Un reto' : `${len} retos variados`),
    dots, mbtn));
  w.append(hero);
  const favRowEl = favRow();
  if (favRowEl) w.append(favRowEl);
  // Accesos: el pueblo y la sala de música, a medias
  w.append(h('div', { class: 'tiles' }, townTile(go), solfeoTile(go))); if (anexo()) anexo().inicio(w, go);
  fitHome(w);
}
// Aprieta el inicio por pasos (.t1 a .t5) hasta que cabe en la pantalla; se repite si cambia el alto (barra del navegador, aviso de arriba)
function fitHome(w) {
  const v = w.parentElement, T = ['t1', 't2', 't3', 't4', 't5'], bar = v.previousElementSibling, B = ['b1', 'b2', 'b3']; // en la cabecera se quitan letras: primero «Progreso»; después, aire; por último, «Salir»
  const fit = () => { bar.classList.remove(...B); for (const b of B) { const [x, z] = [bar.firstElementChild, bar.lastElementChild]; if (z.offsetTop < x.offsetTop + x.offsetHeight) break; bar.classList.add(b); } w.classList.remove(...T); for (const t of T) { if (v.scrollHeight <= v.clientHeight + 1) break; w.classList.add(t); } };
  fit();
  const ro = new ResizeObserver(() => { if (!v.isConnected) { ro.disconnect(); return; } fit(); });
  ro.observe(v); ro.observe(prepBanner); const a = w.querySelector('.jn-aviso'); if (a) ro.observe(a);
}

const HOME_IC = {
  salir: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 4H6.5A2.5 2.5 0 0 0 4 6.5v11A2.5 2.5 0 0 0 6.5 20H10"/><path d="M15.5 7.5L20 12l-4.5 4.5M20 12H9.5"/></svg>',
  libre: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="4"/><g fill="currentColor" stroke="none"><circle cx="8.6" cy="8.6" r="1.45"/><circle cx="15.4" cy="8.6" r="1.45"/><circle cx="12" cy="12" r="1.45"/><circle cx="8.6" cy="15.4" r="1.45"/><circle cx="15.4" cy="15.4" r="1.45"/></g></svg>',
  progreso: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M5 20v-8M12 20V5M19 20v-9"/></svg>',
  racha: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.6 2.8c.4 3-1.6 4.6-3 6.3C8.3 10.7 7 12.4 7 15a5 5 0 0 0 10 0c0-2.1-.9-3.7-2-5 .1 1.4-.4 2.6-1.4 3.1.3-3.7-.6-7.3-1-10.3z" fill="currentColor"/></svg>',
};
// Sello del final de la misión y de los juegos al azar
const SEAL = '<svg viewBox="0 0 96 96" fill="none"><circle cx="48" cy="48" r="44" fill="var(--gold-soft)"/><circle cx="48" cy="48" r="44" stroke="var(--gold2)" stroke-width="2"/><circle cx="48" cy="48" r="33" fill="var(--fill)"/><g stroke="var(--gold-fill)" stroke-width="2" stroke-linecap="round"><path d="M17 56c3 9 10 16 19 19M79 56c-3 9-10 16-19 19"/><path d="M19 47l-4-3M17 55l-5-1M21 63l-4 1M27 70l-2 4M77 47l4-3M79 55l5-1M75 63l4 1M69 70l2 4"/></g><path d="M35 49l9 9 18-19" stroke="#FBF6EA" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

// Banner de preparación de imágenes para usar sin conexión
const prepBanner = h('div', { class: 'prep', hidden: true }, h('span', {}, 'Guardando imágenes para usar sin conexión…'), h('div', { class: 'track' }, h('i')), h('b', {}, ''));
// Son unos 150 MB: con los datos del móvil o con ahorro de datos no se guardan de golpe. Cada una se baja al verla y las demás, otro día con wifi
async function prepareImages() {
  const red = navigator.connection || {}; if (red.saveData || red.type === 'cellular') return;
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
const calm = () => !!app.querySelector(':scope>.tabbar') && $('#sheet').hidden && !tapada() && !(anexo() && anexo().tapada);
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
let entreVarios = false; // la próxima pantalla previa de un juego se abre para jugar entre varios
// El nivel, entero, con el que se empezaría ahora: cada juego elegido desde «Juegos» tiene el suyo, que se adapta igual que el del día
const gameNow = (id) => clamp(Math.round(nivelJuego(ultima(id)).level), 1, 10);
// «Parejas» tiene dos opciones, con imágenes o con sonidos, y cada una su clave (js/engine.js). Desde las listas se abre por la última
// que se ha jugado; sin sonido, por la que no suena
function ultima(id) { const s = settings(), l = opcionesDe(id).filter((e) => s.sound !== false || !e.sound); return (l.find((e) => e.clave === s.modo[id]) || l[0] || { clave: id }).clave; }
// Entre varios, cada opción es un juego (js/duelo/juegos.js)
const DUELO_DE = { 'parejas:sonidos': 'parejas_son' }, dueloDe = (clave) => DUELO_DE[clave] || clave;
// Nivel de los juegos al azar: lo elige Nuria al entrar y luego se adapta solo
const freeLevel = (d) => (d.fl ? d.fl.level : d.level);

// Hoja para cambiar de nivel (juegos al azar y juegos sueltos)
// info(nivel): qué cambia con cada nivel. Con él, tocar un número lo explica y se confirma con el botón; sin él, se cambia al tocar
// clave: el juego, si es de los de música que piden lecciones, para avisar de los niveles que van por delante
function levelSheet(cur, title, onPick, more, info = null, clave = null) {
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
  const inf = info ? h('div', { class: 'lvinfo', 'aria-live': 'polite' }) : null, med = h('div', { 'aria-live': 'polite' }), ok = h('button', { class: 'btn mt', type: 'button' }); if (clave) porDelante(grid, clave);
  const upd = () => {
    [...grid.children].forEach((b, i) => b.setAttribute('aria-pressed', String(i + 1 === sel)));
    inf.replaceChildren(...info(sel).map((t) => h('span', {}, t))); med.replaceChildren(...[clave && avisoNivel(clave, sel)].filter(Boolean));
    ok.disabled = sel === cur; ok.textContent = sel === cur ? 'Elige otro nivel' : `Empezar otra en el nivel ${sel}`;
  };
  if (info) { tap(ok, () => { hideSheet(); onPick(sel); }); box.append(inf, med, ok); upd(); }
  if (more) { const b = h('button', { class: 'btn sec mt', type: 'button' }, more[0]); tap(b, () => { hideSheet(); more[1](); }); box.append(b); }
  box.append(keep);
  openSheet(box);
}
// En los juegos de música, los niveles que piden lecciones sin hacer llevan una señal
const porDelante = (grid, clave) => { if (CON_LECCIONES.includes(clave)) [...grid.children].forEach((b, i) => { if (i < alcance(clave)) return; b.classList.add('mas'); b.setAttribute('aria-label', `${i + 1}, por delante de tus lecciones`); }); };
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
  const id = ex.clave || ex.id;
  if (!howTo(id)) return null;
  const b = h('button', { class: 'iconbtn helpbtn', type: 'button', 'aria-label': 'Cómo se juega' }, '?');
  tap(b, () => {
    if (other && other()) return;
    const info = lv ? levelInfo(id, lv, theme) : null;
    const ok = h('button', { class: 'btn mt', type: 'button', 'data-back': true }, 'Entendido');
    tap(ok, hideSheet);
    openSheet(h('div', { class: 'in', role: 'dialog', 'aria-label': 'Cómo se juega' }, h('h3', {}, ex.name), howList(id), buttonsHelp(ex.id),
      ...(info ? [h('p', { class: 'howlv' }, `En el nivel ${lv}`), h('div', { class: 'lvinfo' }, ...info.map((t) => h('span', {}, t)))] : []),
      h('div', { class: 'list mt' }, lrow({ title: 'Mostrar al empezar', toggle: { on: !helpHidden(id), change: (v) => hideHelp(id, !v) } })), ok));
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

// Los retos que trae la misión de hoy se deciden al empezarla
const planea = (d) => { if (!d.mission.plan) { d.mission.plan = missionPlan(settings().retos); d.mission.ms ||= 0; saveDay(d); } };
// gameId: el juego o, si tiene opciones, la clave de una. Desde una lista se abre por la última; desde un encargo o la Sala de música, por la que piden
function play(mode, gameId) {
  if (gameId) { gameId = exercise(gameId).clave; if (gameId === juegoDe(gameId) && ['juegos', 'inicio', 'monedas'].includes(origin) && !mio.elegida()) gameId = ultima(gameId); }
  const juego = gameId && juegoDe(gameId);
  const s = settings();
  const d = day();
  if (mode === 'mission') {
    if (d.mission.done) { alAzar('inicio'); return; }
    planea(d);
  }
  const sessionWatch = stopwatch(null, { sheets: false }); // tiempo de uso, sin contar la aplicación en segundo plano
  let session = { n: 0, s: 0, noSound: false };
  const told = new Set(); // juegos cuyas instrucciones ya se han leído en esta sesión
  let pinned = null;  // temática elegida al entrar en un juego (null: va cambiando sola)
  let pide = null;    // el dibujo elegido en la galería del Mosaico escondido
  let running = null; // reto en curso: { id, watch }
  let unwatch = () => {};
  // Deja el reto en curso sin terminar. Si se ha jugado un rato, cuenta como uso del juego (no para el acierto)
  const drop = () => { if (!running) return; const { id, watch } = running; running = null; const ms = watch.stop(); if (ms > 15000) recordLeft(id, ms); };
  if (mio.elegida()) pinned = mio.item(mio.elegida()).theme; // ha entrado desde una de sus fotos
  // Lo que un juego deja en marcha (la melodía que suena, lo que mira si cambia de tamaño) se para al quitarlo de la pantalla
  let puesto = null;
  const quita = () => { if (puesto && puesto.fin) { try { puesto.fin(); } catch (e) { console.warn(e); } delete puesto.fin; } puesto = null; };
  leaveCurrent = () => { mio.elige(null); quita(); drop(); unwatch(); clearFx(); addDuration(sessionWatch.stop(), mode); };

  // La ✕ (y el gesto «Atrás») siempre es salir. Acabar la partida y ver el resultado es «Terminar», dentro de cada juego
  const exit = () => {
    if (mode === 'game' && !running) { hideSheet(); go(origin); return; } // sin partida en curso no hay nada que preguntar
    const what = mode === 'mission' ? 'La misión queda guardada y puedes seguirla cuando quieras.' : mode === 'free' ? 'Lo que has jugado hasta ahora queda guardado.' : running.guarda ? 'Lo que llevas hecho queda guardado: puedes seguirlo otro día en este mismo nivel.' : 'Esta partida se quedará a medias y no puntuará. Todo lo anterior sigue guardado.';
    const box = h('div', { class: 'in' }, h('h3', {}, '¿Quieres salir?'), h('p', { class: 'ex' }, what));
    const keep = h('button', { class: 'btn', type: 'button', 'data-back': true }, 'Seguir jugando');
    const out = h('button', { class: 'btn ghost mt', type: 'button' }, mode === 'free' && session.n ? 'Salir y ver el resumen' : mode === 'game' ? 'Salir del juego' : mode === 'free' && azarDe === 'juegos' ? 'Volver a los juegos' : 'Salir al inicio');
    tap(keep, hideSheet);
    tap(out, () => { hideSheet(); if (mode === 'free' && session.n) freeSummary(); else go(mode === 'game' ? origin : mode === 'free' ? azarDe : 'inicio'); });
    box.append(keep, out);
    openSheet(box);
  };

  // Pantalla de final (misión o juegos al azar): sello, cifras y botones, todo en una pantalla
  function summaryScreen(title, kids, buttons) {
    screenBack = null;
    if (leaveCurrent) { const f = leaveCurrent; leaveCurrent = null; f(); }
    app.innerHTML = '';
    const vuelve = mode === 'free' ? azarDe : 'inicio', deVuelta = VOLVER[vuelve] || 'Volver al inicio';
    const w = layout({ bar: closeBar(mode === 'mission' ? 'Misión de hoy' : 'Juegos al azar', fechaLarga(), deVuelta, () => go(vuelve)), cls: 'summary-view' });
    w.append(h('div', { class: 'summary' }, h('div', { class: 'seal', html: SEAL }), h('h2', {}, title), ...kids), h('div', { class: 'sumbtns' }, ...buttons));
    anim(w.querySelector('.seal'), [{ scale: .2, rotate: '-50deg', opacity: 0 }, { scale: 1.12, rotate: '6deg', opacity: 1, offset: .7 }, { scale: 1, rotate: '0deg', opacity: 1 }], { duration: 620 });
    burst(w.querySelector('.seal'), { n: 20, spread: 90, delay: 420 });
    deal(w.querySelectorAll('.kpi'), { step: 90, delay: 260 });
    w.querySelectorAll('.kpi b').forEach((b) => { const m = /^(\d+)(\s%)?$/.exec(b.textContent); if (m) countUp(b, +m[1], { ms: 900, format: (n) => n + (m[2] || '') }); });
    if (mode === 'mission') confetti();
  }
  function freeSummary() {
    const dd = day();
    const b = h('button', { class: 'btn', type: 'button' }, VOLVER[azarDe] || 'Volver al inicio'); tap(b, () => go(azarDe));
    summaryScreen('Un buen rato de juego', [h('div', { class: 'kpis' }, kpi(session.n, session.n === 1 ? 'juego' : 'juegos'), kpi(fmtPct(session.n ? session.s / session.n : 0), 'acierto medio'), kpi(Math.floor(freeLevel(dd)), 'nivel alcanzado'))], [b]);
  }
  function missionSummary(won) {
    const dd = day();
    const res = dd.mission.results;
    const ok = res.filter((x) => x >= 0.6).length;
    const b1 = h('button', { class: 'btn', type: 'button' }, 'Seguir con juegos al azar'); tap(b1, () => alAzar('inicio'));
    const b3 = h('button', { class: 'btn sec', type: 'button' }, 'Ir a mi pueblo'); tap(b3, () => go('pueblo'));
    const b2 = h('button', { class: 'btn ghost', type: 'button' }, 'Volver al inicio'); tap(b2, () => go('inicio'));
    summaryScreen('¡Misión completada!', [
      h('p', { class: 'muted' }, `Racha: ${streak()} ${streak() === 1 ? 'día' : 'días'}`),
      h('div', { class: 'kpis' }, kpi(`${ok}/${res.length}`, 'retos bien'), settings().showTimer ? kpi(fmtMin(dd.mission.ms || 0), 'de juego') : kpi(String(dd.mission.coins || 0), 'monedas'), kpi(Math.floor(dd.level), 'nivel alcanzado')),
      h('div', { html: rewardBox(won) })], [b1, b3, b2]);
    coinRain(app.querySelector('.reward'), rain(won));
  }

  let repite = null; // en los juegos al azar, el juego de leer música al que se le ha cambiado el nivel
  function next() {
    audioStop(); quita();
    drop();
    const dd = day();
    screenBack = exit; // «Atrás» durante el juego pregunta antes de salir
    if (mode === 'mission') planea(dd); // si han dado las doce a mitad de un reto, ya es la misión del día nuevo
    if (mode === 'mission' && dd.mission.idx >= dd.mission.plan.length) {
      const won = earnMission(dd.mission.results, streak());
      dd.mission.done = true; dd.mission.coins = (dd.mission.coins || 0) + won.n; saveDay(dd); markMission(); missionSummary(won); return;
    }
    let ch;
    if (mode === 'game') {
      const gl = nivelJuego(gameId);
      ch = gameChallenge(gameId, pide ? pide.lv : gl.level, dd, pinned, pide);
      if (!ch) {
        screenBack = null; app.innerHTML = '';
        const w = layout({ bar: appbar({ title: 'Juegos', back: () => go('juegos') }) });
        w.append(h('p', { class: 'muted' }, 'Este juego no está disponible ahora mismo. Prueba con otro.'));
        return;
      }
      if (ch.theme) { dd.lastTheme.push(ch.theme); dd.lastTheme = dd.lastTheme.slice(-8); saveDay(dd); }
    } else {
      const famWanted = mode === 'mission' ? dd.mission.plan[dd.mission.idx] : null;
      ch = (repite && gameChallenge(repite, nivelJuego(repite).level, dd)) || nextChallenge(dd, famWanted, mode, mode === 'free' ? freeLevel(dd) : dd.level, session.noSound);
      repite = null;
      if (!ch) { dd.mission.plan.length = dd.mission.idx; saveDay(dd); next(); return; } // ya no queda ningún juego distinto: antes que repetir, la misión se completa aquí
      noteChoice(dd, ch, mode); saveDay(dd);
    }
    if (!ch.ex.sound) audioEnd();
    hideSheet(); unwatch(); clearFx();
    app.innerHTML = '';
    const total = mode === 'mission' ? dd.mission.plan.length : 0;
    // Siempre con el nombre que tiene en «Juegos», para poder volver a él; en la misión va debajo del número de reto
    const title = mode === 'mission' ? `Reto ${dd.mission.idx + 1} de ${total}` : ch.ex.name;
    const clave = ch.ex.clave, propio = mode === 'game' || ch.ex.lee; // propio: cuenta para el nivel de ese juego, y no para el del día
    const sub = [mode === 'mission' ? ch.ex.name : mode === 'free' ? `Juego ${session.n + 1}` : '', clave !== ch.ex.id ? ch.ex.rotulo : '', ch.theme ? THEMES[ch.theme].short : ''].filter(Boolean).join(' · ');
    // Reloj: en un juego suelto, solo si se ha activado para ese juego; en la misión y en los juegos al azar, con «Tiempo jugado» en Ajustes
    const clocked = mode === 'game' && canClock(gameId) && !!settings().clock[gameId];
    const timerEl = h('span', {}, '0:00');
    const timerChip = clocked || (mode !== 'game' && s.showTimer) ? h('span', { class: 'playclock', role: 'timer', 'aria-label': 'Tiempo de juego' }, h('i', { html: CLOCK }), timerEl) : null;
    // Nivel del reto en curso; fuera de la misión se puede cambiar tocándolo
    let lvEl;
    if (mode === 'mission') lvEl = h('span', { class: 'chip' }, `Nivel ${ch.lv}`);
    else {
      const mas = propio && ch.lv > alcance(clave); // pide lecciones sin hacer
      lvEl = h('button', { class: 'chip lvchip' + (mas ? ' mas' : ''), type: 'button', 'aria-label': `Nivel ${ch.lv}${mas ? ', por delante de tus lecciones' : ''}. Toca para cambiarlo` }, `Nivel ${ch.lv}`, h('span', { class: 'car', html: CARET }));
      tap(lvEl, () => levelSheet(ch.lv, propio ? 'Nivel de este juego' : 'Cambiar de nivel', (i) => {
        if (finished) return;
        finished = true; pide = null;
        if (propio) { saveGameLevel(clave, { level: i, lowRun: 0 }); if (mode === 'free') repite = clave; }
        else { const d2 = day(); d2.fl = { level: i, lowRun: 0 }; saveDay(d2); }
        next();
      }, mode === 'game' && (gameThemes(gameId).length || canClock(gameId)) ? [ch.ex.galeria ? 'Elegir el dibujo o poner el reloj' : opcionesDe(juego).length > 1 ? 'Cambiar otras opciones' : gameThemes(gameId).length ? (canClock(gameId) ? 'Cambiar temática o reloj' : 'Cambiar temática') : 'Poner o quitar el reloj', () => { if (!finished) { finished = true; gameStart(); } }] : null, propio && levelInfo(clave, 1) ? (i) => levelInfo(clave, i, pinned) : null, propio ? clave : null));
    }
    const bar = h('header', { class: 'appbar play fam-' + ch.fam },
      closeBtn(mode === 'game' ? 'Salir del juego' : 'Salir', exit),
      h('div', { class: 'bt' }, h('h1', {}, title), sub || timerChip ? h('div', { class: 'bs' }, timerChip, timerChip && sub ? ' · ' : null, sub) : null),
      helpBtn(ch.ex, propio ? ch.lv : null, pinned), lvEl);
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
      const time = clocked && !ch.spec.sigue ? recordTime(clave, ch.lv, ms, score) : null;
      let espera = ''; if (ch.frena || ch.spec.elegido) { /* se ha jugado más bajo de lo que tocaba, por las lecciones, o un dibujo elegido a mano: no dice nada del nivel del día ni del suyo */ }
      else if (propio) { const gl = nivelJuego(clave), antes = gl.level; updateLevel(gl, score); if (ch.ex.lee && topa(clave, antes, gl.level)) { gl.level = alcance(clave); if (score >= 0.85) espera = esperaNivel(clave, gl.level + 1); } /* los de leer esperan a la lección */ saveGameLevel(clave, gl); }
      else if (mode === 'free') { if (!d2.fl) d2.fl = { level: d2.level, lowRun: 0 }; updateLevel(d2.fl, score); }
      else updateLevel(d2, score);
      // Lo más alto que ha salido bien hoy: mañana se calienta un par de niveles por debajo
      if (!propio && score >= 0.6) d2.top = Math.max(d2.top || 0, ch.lv);
      const won = earn({ id: clave, lv: ch.lv, score, mission: mode === 'mission', azar: mode !== 'game', time, more: res.more, hidden: res.hidden }), enc = resultadoJuego(clave, won.base > 0), alPueblo = enc && mode === 'game' && (enc.hecho || origin === 'pueblo') ? () => go('pueblo') : null;
      if (mode === 'mission') { d2.mission.results.push(score); (d2.mission.juegos ||= []).push(ch.ex.id); d2.mission.idx++; d2.mission.ms = (d2.mission.ms || 0) + ms; d2.mission.coins = (d2.mission.coins || 0) + won.n; }
      else if (mode === 'free') d2.free++;
      session.n++; session.s += score; mio.elige(null); // la siguiente, con otra foto
      saveDay(d2);
      const text = (res.text || '') + espera + (time ? timeLine(ms, ch.lv, time) : '') + rewardBox(won) + (enc ? enc.html : '');
      const suelto = !pide; if (pide) pide = mosaicos.siguiente(ch.spec.n, ch.spec.id); // de la galería se pasa al siguiente dibujo de su grupo
      if (alPueblo && enc.hecho) feedback({ good: score >= 0.6, title: verdict(score), text, item: res.item, button: 'Volver al pueblo', otro: { texto: 'Otra partida', fn: next } }, alPueblo);
      else if (!suelto) feedback({ good: score >= 0.6, title: verdict(score), text, button: pide ? 'Siguiente dibujo' : 'Ver los dibujos', otro: pide && { texto: 'Ver los dibujos', fn: galeria } }, pide ? next : galeria);
      else feedback({ good: score >= 0.6, title: verdict(score), text, item: res.item, button: mode === 'game' ? 'Otra partida' : 'Continuar', otro: alPueblo && { texto: 'Volver al pueblo', fn: alPueblo } }, next);
      coinRain(document.querySelector('#sheet .reward'), rain(won));
      if (score >= 0.85) { pop(document.querySelector('#sheet h3 .ic'), { to: 1.25, delay: 180, ms: 380 }); burst(document.querySelector('#sheet h3 .ic'), { n: 14, delay: 260 }); }
    };
    window.__ch = ch; // para las pruebas automáticas
    const begin = () => {
      told.add(clave);
      stage.innerHTML = '';
      if (ch.ex.sound) { audioBegin(); audioScreen(true); session.oido = true; }
      watch = stopwatch(timerChip ? (ms) => { timerEl.textContent = fmtClock(ms); } : null);
      running = { id: ch.ex.id, watch, guarda: ch.ex.guarda };
      setLearning(!helpHidden(clave));
      try { puesto = ch.ex; ch.ex.mount(stage, ch.spec, done, { C, lv: ch.lv, clocked }); enter(stage); unwatch = watchPhases(stage); }
      catch (e) { console.error(e); quita(); stage.innerHTML = ''; finished = true; watch.stop(); running = null; setTimeout(next, 10); }
    };
    // Antes del reto, sus instrucciones y, si es el primero con sonido que sale solo, el aviso de que suena. El tiempo no cuenta hasta que se pulsa «Empezar»
    const sabido = helpHidden(clave) || told.has(clave), avisa = ch.ex.sound && mode !== 'game' && !session.oido;
    if (sabido && !avisa) { begin(); return; }
    const start = h('button', { class: 'btn', type: 'button' }, 'Empezar');
    tap(start, begin);
    const intro = h('div', { class: 'phase intro' }, mode === 'game' ? null : h('h2', { class: 'pagetitle' }, ch.ex.name), sabido ? null : howCard(clave, begin), avisa ? h('div', { class: 'mu-aviso' }, h('span', { class: 'mu-volic', html: MU.vol }), h('p', {}, 'Este juego tiene sonido. Sube el volumen o ponte los auriculares.')) : null, h('div', { class: 'grow' }), start);
    stage.append(intro); enter(intro);
  }

  // Juegos al azar: antes de empezar se dice qué es y se elige el nivel (por defecto, el que lleva hoy)
  function freeStart() {
    screenBack = null;
    const dd = day();
    let sel = clamp(Math.floor(freeLevel(dd)), 1, 10);
    app.innerHTML = '';
    const w = layout({ bar: closeBar('Juegos al azar', null, 'Volver', () => go(azarDe)), cls: 'freestart' });
    w.append(h('p', { class: 'fs-que' }, porAbrir().length && !settings().todos ? 'Los juegos que tienes abiertos, al azar y uno detrás de otro, hasta que quieras parar.' : 'Los que hay en Juegos, al azar y uno detrás de otro, hasta que quieras parar.', h('span', {}, s.sound !== false && CON_LECCIONES.some((k) => !alcance(k)) ? ' Los de música, según tus lecciones.' : null, ` Estos juegos dan un ${PLUS_AZAR}\u00a0% más de monedas.`)));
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
    audioStop(); quita(); drop(); unwatch(); clearFx();
    screenBack = null; pide = null;
    const ex = exercise(gameId), themes = gameThemes(gameId);
    const desc = fraseDe(juego), duelo = DUELO[dueloDe(gameId)] ? dueloDe(gameId) : null;
    let lv = clamp(Math.round(nivelJuego(gameId).level), 1, 10);
    const lv0 = lv;
    if (!themes.includes(pinned)) pinned = null;
    app.innerHTML = '';
    const w = layout({ bar: closeBar(ex.name, desc, VOLVER[origin] || 'Volver al inicio', () => go(origin), [starBtn(juego), helpBtn(ex, null, null, () => { if (elegido) reglasMesa({ lrow }, duelo, elegido()); return !!elegido; })]), cls: 'gamestart' });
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
    // Entre varios: la preparación y la partida son las de los juegos de mesa (ver js/duelo/juegos.js)
    const varios0 = !!duelo && entreVarios;
    entreVarios = false;
    let elegido = null, abre = null;
    const solo = h('div', { class: 'gs-body' }), grupo = h('div', { class: 'gs-body de-mesa' });
    const setHow = (varios) => {
      solo.hidden = varios; grupo.hidden = !varios;
      elegido = varios ? preparaMesa(grupo, duelo, { lrow, choiceSheet, worth: say }, abre) : null;
      if (!varios) vale();
    };
    // Las dos opciones de «Parejas»: cada una con su nivel, y vale también entre varios. Sin sonido solo queda una
    const opciones = opcionesDe(juego).filter((e) => s.sound !== false || !e.sound);
    if (opciones.length > 1) w.append(h('div', { class: 'gs-how' }, seg(opciones.map((e) => [e.clave, e.rotulo]), gameId, (v) => { if (v === gameId) return; gameId = v; mio.elige(null); pinned = null; entreVarios = !!elegido; gameStart(); })));
    if (duelo) w.append(h('div', { class: 'gs-how' }, seg([[false, 'Sola'], [true, 'Con más gente']], varios0, setHow)));
    const pedido = bandaJuego(gameId); if (pedido) w.append(pedido);
    w.append(solo, grupo);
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
    const med = h('div', { class: 'lvmed', 'aria-live': 'polite' });
    const drawInfo = () => { if (info) info.replaceChildren(...levelInfo(gameId, lv, pinned).map((t) => h('span', {}, t))); med.replaceChildren(...[avisoNivel(gameId, lv, go)].filter(Boolean)); };
    let clockRow = null;
    const clockSub = () => { const b = ((get('times', {})[gameId] || {})[lv] || {}).b; return b ? `Tu mejor tiempo en el nivel ${lv}: ${fmtClock(b)}` : 'Cuenta el tiempo, sin límite'; };
    const niveles = choose('lvpick', Array.from({ length: 10 }, (_, i) => [i + 1, String(i + 1)]), lv, (v) => { lv = v; drawInfo(); if (clockRow) clockRow.querySelector('small').textContent = clockSub(); vale(); cabe(); }); porDelante(niveles, gameId);
    solo.append(h('h3', { class: 'section' }, 'Nivel'), niveles,
      h('div', { class: 'lvends' }, h('span', {}, 'Más suave'), h('span', {}, 'Más difícil')), ...(info ? [info] : []), med);
    drawInfo();
    const lista = h('div', { class: 'list mt' });
    if (ex.galeria) { const t = mosaicos.total(); lista.append(lrow({ svg: GAME_ICONS[juego], tone: 'dib', title: 'Elegir el dibujo', sub: 'Fáciles, medios y difíciles', value: `${t.van}/${t.de}`, onTap: galeria })); }
    if (canClock(gameId)) {
      clockRow = lrow({ svg: CLOCK, tone: 'night', title: 'Jugar con reloj', sub: clockSub(), toggle: { on: !!settings().clock[gameId], change: (v) => upd((x) => { if (v) x.clock[gameId] = 1; else delete x.clock[gameId]; }) } });
      lista.append(clockRow);
    }
    if (lista.firstChild) solo.append(lista);
    const start = h('button', { class: 'btn', type: 'button' }, h('span', {}, 'Empezar', h('small', { class: 'gs-worth' })));
    // En una sola línea: si no cabe, se queda sin el porqué, que está en «Monedas»
    const say = (t) => {
      const el = start.querySelector('small'); el.textContent = '1'; const una = el.offsetHeight;
      for (const x of [t, t.replace(' por variar', ''), t.replace(/ \(\+.*\)$/, '')]) { el.textContent = x; if (el.offsetHeight <= una) break; }
    };
    const vale = () => say(`Hasta ${coinsTxt(upTo(gameId, lv))}${plusTxt(gameId)}`);
    abre = abreEn(duelo || gameId, start, w, () => sessionWatch.stop()); // las partidas entre varios no cuentan en Progreso
    tap(start, () => { if (opciones.length > 1) upd((x) => { x.modo[juego] = gameId; }); if (elegido) { abre(elegido()); return; } if (lv !== lv0) saveGameLevel(gameId, { level: lv, lowRun: 0 }); next(); });
    const gap = h('div', { class: 'grow' });
    w.append(gap, start);
    // Las instrucciones salen aquí si caben enteras; si no (los juegos con temática casi no dejan hueco), en una pantalla
    // propia después de «Empezar»: ver next()
    let card = null; const cabe = () => { if (card && card.isConnected && gap.offsetHeight < 24) { card.remove(); told.delete(gameId); } }; // un poco de margen: el texto del nivel puede crecer una línea al cambiarlo
    if (!helpHidden(gameId) && !told.has(gameId)) { card = howCard(gameId, () => card.remove()); solo.append(card); told.add(gameId); cabe(); }
    setHow(varios0);
  }
  // Los dibujos del Mosaico escondido, para elegir cuál se hace. El nivel es el de su tamaño, y el que lleva el juego no cambia
  function galeria() {
    audioStop(); quita(); drop(); unwatch(); clearFx();
    screenBack = gameStart; app.innerHTML = '';
    const w = layout({ bar: closeBar(exercise(gameId).name, 'Elige un dibujo', 'Volver', gameStart), cls: 'galeria' });
    mosaicos.pinta(w, { pager, monedas: (lv) => `Hasta ${coinsTxt(upTo(gameId, lv))}`, empieza: (x) => { pide = x; next(); } });
  }
  if (mode === 'free') freeStart(); else if (mode === 'game') gameStart(); else next();
}

// ---------------- Juegos de mesa clásicos ----------------
// Quién se sienta en cada sitio y, después, la partida. Todo lo demás está en js/clasicos/
const VOLVER = { juegos: 'Volver a los juegos', lomio: 'Volver a «Lo mío»', pueblo: 'Volver al pueblo', monedas: 'Volver a «Las monedas»', solfeo: 'Volver a la Sala de música' };
// A distancia: se abre la partida desde la lista, desde el aviso de Inicio o con un código, y se monta como las demás
let remota = null;
async function aDistancia(ficha, sala = null) {
  const de = curRoute();
  try { sala = sala || await abreSala(ficha); } catch (e) { toast(e.message === 'ya no está' ? 'Esa partida ya no existe.' : deFallo(e), 3600); if (curRoute() === de) route('fade'); return; }
  if (curRoute() !== de) return; // se ha ido a otra pantalla mientras se abría
  const s = sabeMesa(ficha.juego, sala.cab.sv, sala.cab.opts); if (s !== true) { toast(s, 5000); return; }
  remota = { ficha, sala }; go('juego/' + ficha.juego);
}
// Contestar a una invitación o a una revancha: desde Inicio, desde la lista o desde el aviso que sale encima de cualquier pantalla. Al
// aceptarla se entra en ella; si se está en mitad de un ejercicio, que se perdería, queda en Inicio para después
async function contesta(f, si) {
  const de = curRoute();
  try {
    if (!si) { await rechaza(f); toast(`Le hemos dicho a ${f.inv.de} que ahora no.`, 3200); } else {
      const x = await acepta(f, { sabe: sabeMesa });
      if (curRoute() === de && !app.querySelector('.view.play:not(.clasico):not(.duel)') && !/^(solfeo|karaoke)\/./.test(de)) { if (/^(inicio|pueblo|casa)$/.test(de)) origin = de === 'inicio' ? de : 'pueblo'; aDistancia(x.ficha, x.sala); return; }
      x.sala.cierra(); toast('Aceptada. La tienes en Inicio, para cuando acabes con esto.', 4200);
    }
  } catch (e) { toast(deFallo(e), 4200); }
  refrescaPartidas();
}
const conCodigo = (codigo = '') => hojaEntrar(aDistancia, { codigo, sabe: sabeMesa });
// Abre una partida con lo elegido. Si es a distancia, primero se crea en la nube, y mientras tanto lo dice el botón (start)
const abreEn = (id, start, w, antes = null) => async (conf) => {
  if (conf.yo != null) { // cada uno en su dispositivo
    const t = start.firstChild, dice = t.firstChild.data; start.disabled = true; t.firstChild.data = 'Creando la partida…';
    try { conf = await creaLejos(id, conf); } catch (e) { toast(deFallo(e), 3600); start.disabled = false; t.firstChild.data = dice; return; }
    if (!w.isConnected) return; // se ha salido mientras tanto: queda en la lista de partidas
  }
  if (antes) antes();
  leaveCurrent = abreMesa({ app, layout, closeBtn, lrow, go, back: () => go(origin), pueblo: origin === 'pueblo', setBack: (f) => { screenBack = f; }, options: () => { entreVarios = true; go('juego/' + id); }, encargo: DUELO[id] ? (x, gana) => resultadoJuego(exercise(x).clave, gana) : null }, id, conf);
};
function mesaClasica(id) {
  const ex = CLASICO[id] || DUELO[id];
  clearFx();
  let elegido = null;
  const ayuda = h('button', { class: 'iconbtn helpbtn', type: 'button', 'aria-label': 'Cómo se juega' }, '?');
  tap(ayuda, () => reglasMesa({ lrow }, id, elegido()));
  const w = layout({ bar: closeBar(ex.name, ex.desc, VOLVER[origin] || 'Volver al inicio', () => go(origin), [starBtn(id), ayuda]), cls: 'gamestart de-mesa' });
  const caja = h('div', { class: 'gs-body' }), start = h('button', { class: 'btn', type: 'button' }, h('span', {}, 'Empezar', h('small', { class: 'gs-worth' })));
  const abre = abreEn(id, start, w);
  if (remota) { const x = remota; remota = null; elegido = () => null; abre(x); return; }
  w.append(caja, h('div', { class: 'grow' }), start);
  elegido = preparaMesa(caja, id, { lrow, choiceSheet, worth: (t) => { start.querySelector('small').textContent = t; } }, abre);
  tap(start, () => abre(elegido()));
}

// ---------------- Juegos ----------------
// Qué juegos hay, en qué clase y en qué grupo: js/catalogo.js
// Los que se ven y se pueden jugar, por clases: [pestaña, juegos, los mismos por grupos]. Con «Sin sonido» no hay de música
const gameSections = (todos = false) => {
  const s = settings(), cerr = cerrados(s), va = ([id]) => todos || (!s.off[id] && !cerr.has(id));
  return CLASES.filter((c) => todos || s.sound !== false || c.id !== 'musica').map((c) => { const g = c.grupos.map(([t, l]) => [t, l.filter(va)]).filter(([, l]) => l.length); return [c.n, g.flatMap(([, l]) => l), g]; });
};
// Los que aún guardan los vecinos (candados.js) no se abren, salvo que alguien haya invitado a una partida: entonces se quedan abiertos
function puedeJugar(id) { if (remota) abreJuego(id); if (cerrado(id)) return false; estrena(id); return true; }
const verCerrado = (id, desc = fraseDe(id)) => hojaCerrada(id, desc, go);
const ALL_GAMES = JUEGOS.map((j) => j.id).filter((id) => !CLASICO[id]);
// Deja puesta la pestaña de los juegos de mesa, que es donde están las partidas a distancia
const verDeMesa = () => { try { sessionStorage.setItem('nuria.tab.juegos', String(CLASES.findIndex((c) => c.id === 'mesa'))); } catch (e) {} };
// Botón de la cabecera de Juegos
const mioButton = () => { const b = h('button', { class: 'pillbtn favbtn', type: 'button', 'aria-label': 'Lo mío: tus fotos y canciones', html: MIO + '<span>Lo mío</span>' }); tap(b, () => go('lomio')); return b; };
// Las tarjetas con las que se abre un juego, en Juegos y en la Sala de música. A la derecha del dibujo, el nivel (o cuántos juegan, en
// los de mesa) y las dos marcas. clave: si el juego se abre por una de sus opciones · gente: si se abre para jugar con más gente
function tarjetas() {
  const pl = allPlus(), plus = (id) => (CLASICO[id] ? 0 : pl(id)), nuevos = sinEstrenar();
  const gcard = (id, desc, badge, label, open) => {
    const nombre = esExtra(id) ? nombreExtra(id) : exercise(id).name;
    const b = h('button', { class: 'gcard' + (isFav(id) ? ' isfav' : ''), type: 'button', 'aria-label': `${nombre}. ${desc}. ${label ? label + '. ' : ''}${marcasTxt(id)}${nuevos.has(id) ? '. Nuevo' : ''}${isFav(id) ? '. Favorito' : ''}${!esExtra(id) && plus(id) ? `. Da un ${plus(id)}\u00a0% más de monedas` : ''}` },
      h('span', { class: 'gtop' }, h('span', { class: 'gic', html: GAME_ICONS[id] || '' }), h('span', { class: 'gder' }, badge, marcas(id))),
      h('b', { class: /\S{12}/.test(nombre) ? 'larga' : null }, nombre), h('small', {}, desc), nuevos.has(id) ? h('span', { class: 'gplus gnuevo' }, 'Nuevo') : esExtra(id) ? null : plusTag(plus(id)));
    tap(b, open); return b;
  };
  // marca: en la Sala de música, si el nivel está a la medida de las lecciones hechas (solfeo/medida.js)
  const levelCard = (id, desc, clave = null, gente = false, marca = null) => {
    if (CLASICO[id]) { const n = CLASICO[id].juego.sitios, t = n.nombres.length > n.min ? `${n.min} a ${n.nombres.length}` : String(n.min); return gcard(id, desc, h('span', { class: 'glv' }, t), `Para ${t}`, () => go('juego/' + id)); }
    const lv = clamp(Math.round(nivelJuego(clave || ultima(id)).level), 1, 10);
    const m = marca && marca(clave, lv, true), c = gcard(id, desc, h('span', { class: 'glv' }, `Nivel ${lv}`), `Tu nivel: ${lv} de 10${m ? `. ${m.classList.contains('ok') ? '' : 'Pide la '}${m.textContent}` : ''}`, () => { set('nivelVisto', 1); if (clave) origin = 'solfeo'; if (gente && DUELO[id]) entreVarios = true; go('juego/' + (clave || id)); }); if (m) c.append(m); return c;
  };
  // Lo que se hace por gusto, sin monedas ni nivel. El karaoke está cerrado hasta que haya un piano bar
  const extraCard = (id, desc) => {
    if (id === 'practicar') return gcard(id, desc, null, '', () => { try { sessionStorage.setItem('nuria.tab.solfeo', '1'); } catch (e) {} go('solfeo'); });
    const si = karaokeAbierto(), b = gcard(id, desc, null, si ? '' : 'Cerrado: se abre al poner el piano bar en el pueblo', () => (si ? alKaraoke('juegos') : hojaKaraoke(go)));
    if (!si) { b.classList.add('cerrado'); b.querySelector('.gder').prepend(h('span', { class: 'en-foto can-solo', html: CANDADO })); }
    return b;
  };
  return { gcard, levelCard, extraCard };
}
// Con «Sin sonido» no hay juegos de música: se dice, y se puede activar ahí mismo. ruta: la pantalla que se vuelve a abrir
function sinSonido(ruta) {
  const on = h('button', { class: 'btn sec small mt', type: 'button' }, 'Activar el sonido');
  tap(on, () => { upd((x) => { x.sound = true; }); go(ruta); });
  return h('div', { class: 'card' }, h('div', { class: 'mu-off' }, h('span', { class: 'mu-volic', html: '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/></svg>' }), h('p', { class: 'muted', style: { margin: 0 } }, 'Estos juegos suenan, pero ahora está elegido «Sin sonido» en Ajustes.')), on);
}
// La pestaña «Jugar» de la Sala de música: los juegos de música y las parejas de sonidos. Al salir de ellos se vuelve allí
function juegosDeMusica(page, marca) {
  if (settings().sound === false) { page.append(sinSonido('solfeo')); return; }
  const { levelCard } = tarjetas(), off = settings().off;
  const l = [...gameSections(true).find(([t]) => t === 'De música')[1].map(([id, d]) => [id, d, id]), ['parejas', 'Cartas que suenan igual', 'parejas:sonidos']].filter(([id]) => !off[id]);
  if (!l.length) { page.append(sinJuegos()); return; }
  const t = h('div', { class: 'games' + (l.length <= 4 ? ' few' : '') }, ...l.map((x) => levelCard(...x, false, marca))), ya = t.querySelectorAll('.sol-mar.ok').length; page.append(t);
  if (ya < l.length) t.append(h('p', { class: 'sol-ley' }, ...(ya ? [h('b', {}, 'A tu medida'), ' es con lo que llevas visto en Aprender. Los demás dicen hasta qué lección piden, y también se pueden jugar.'] : ['Cada juego dice hasta qué lección de Aprender pide. También se pueden jugar ya.'])));
}
// Cuando se han quitado todos los juegos de un grupo
function sinJuegos() {
  const el = h('button', { class: 'btn sec small mt', type: 'button' }, 'Elegir juegos'); tap(el, () => go('ajustes/juegos'));
  return h('div', { class: 'card' }, h('p', { class: 'muted', style: { margin: 0 } }, 'Has quitado todos los juegos de este grupo. Puedes volver a ponerlos cuando quieras.'), el);
}
// Juegos: una pestaña por clase, con sus grupos uno debajo de otro, y al final «Todos», con los selectores
function games() {
  // El subtítulo lleva al baremo: en la cabecera no cabe otro botón
  const mon = h('button', { class: 'monlink', type: 'button', 'aria-label': 'Las monedas: cuánto da cada juego', html: `${COIN}<span>Monedas</span>${ICON.chev}` });
  tap(mon, () => { set('plusVisto', 1); verMonedas('juegos'); });
  const w = layout({ bar: appbar({ title: 'Juegos', sub: mon, right: [mioButton(), favButton()] }), tab: 'juegos', cls: 'fill catalogo' });
  const { off, sound } = settings(), cerr = cerrados(), { levelCard, extraCard } = tarjetas();
  const tarjeta = (id, desc, gente = false) => (esExtra(id) ? extraCard(id, desc) : cerr.has(id) ? tarjetaCerrada(id, desc, verCerrado, marcas(id), marcasTxt(id)) : levelCard(id, desc, null, gente));
  // Un modo aparte, el primero: no es de ningún grupo
  const azar = h('button', { class: 'gazar', type: 'button' }, h('span', { class: 'aic', html: HOME_IC.libre }), h('span', { class: 'gazar-t' }, h('b', {}, 'Juegos al azar'), h('small', {}, 'Uno detrás de otro, sin tener que elegir')), h('span', { class: 'chev', html: ICON.chev }));
  tap(azar, () => alAzar('juegos'));
  const lejos = (page) => { if (hayNube()) page.append(listaLejos((f) => (f.inv ? hojaInvitacion(f, contesta) : aDistancia(f)), () => conCodigo())); };
  const pagina = ({ id, grupos }) => (page) => {
    if (id === 'mentales') page.append(azar);
    if (id === 'musica' && sound === false) { page.append(sinSonido('juegos')); return; }
    if (id === 'mesa') { lejos(page); page.append(h('p', { class: 'gnote re-nota', html: `${RETAL}<span>Dan carretes, no monedas. Tienes <b>${num(retales())}</b>.</span>` })); }
    const ver = (id === 'musica' ? [...grupos, POR_GUSTO] : grupos).map(([t, l]) => [t, l.filter(([x]) => !off[x])]).filter(([, l]) => l.length);
    if (!ver.some(([, l]) => l.some(([x]) => !esExtra(x)))) page.append(sinJuegos());
    for (const [t, l] of ver) page.append(h('section', { class: 'cat-g' }, h('h2', { class: 'cat-h' }, t), h('div', { class: 'games many' }, ...l.map(([x, desc]) => tarjeta(x, desc)))));
  };
  // En «Todos», los abiertos primero
  const todos = (page) => {
    const l = JUEGOS.filter((j) => !off[j.id] && (sound !== false || (j.clase !== 'musica' && !exercise(j.id).sound))), si = (j) => cerr.has(j.id);
    paginaTodos(page, { juegos: [...l.filter((j) => !si(j)), ...l.filter(si)], extras: sound === false ? [] : EXTRAS, fav: isFav, tarjeta: (j) => tarjeta(j.id, j.desc, paraVarias()), detras: (caja) => { if (paraVarias()) lejos(caja); } });
  };
  pager(w, [...CLASES.map((c) => [c.n, pagina(c)]), ['Todos', todos, null, FILTROS]], 'juegos');
  // La primera vez se explica qué es el nivel; después, por qué hay juegos cerrados y por qué unos dan más monedas. Va por encima de las tarjetas, para no quitarles sitio
  const explica = () => {
    const [k, ...txt] = !get('nivelVisto', 0) ? ['nivelVisto', h('b', {}, 'El nivel'), ' es la dificultad, del 1 al 10. Cambia sola según te salga, y puedes elegirla al entrar en cada juego.']
      : !get('marcasVisto', 0) ? ['marcasVisto', 'La moneda o el carrete dicen ', h('b', {}, 'qué da cada juego'), ', y las dos figuras, que se puede jugar con más gente.']
      : cerr.size && !get('candadoVisto', 0) ? ['candadoVisto', 'Los juegos con candado los guardan ', h('b', {}, 'los vecinos del pueblo'), ', que te los abren cuando les haces un encargo. Toca uno para ver de qué va.']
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
  baremoScreen({ layout, appbar, pager, lrow }, { back: () => go(monDe), tab: monDe, secs: gameSections().map(([t, l]) => [t, l.map(([id]) => id)]).filter(([, l]) => l.length), name: (id) => exercise(id).name, levelOf: gameNow, clasico: (id) => CLASICO[id] && valeMesa(id),
    icon: (id) => GAME_ICONS[id] || '', open: (id) => { origin = 'monedas'; go('juego/' + id); } });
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
  aparatos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="4.500" width="12" height="15" rx="2.200"/><path d="M8.500 16.800h2"/><path d="M18.500 9.500h.300a1.700 1.700 0 0 1 1.700 1.700v6.600a1.700 1.700 0 0 1-1.700 1.700h-.300"/></svg>',
  copia: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M7 18.5h10.5a4 4 0 0 0 .6-8 6 6 0 0 0-11.6 1.3A3.4 3.4 0 0 0 7 18.5z"/><path d="M12 15.5v-5M9.8 12.6L12 10.4l2.2 2.2"/></svg>',
  aspecto: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.4 0 2-.9 2-1.9 0-1.1-.9-1.5-.9-2.5 0-.9.8-1.5 1.9-1.5H17a3.5 3.5 0 0 0 3.5-3.5c0-4.2-3.9-7.6-8.5-7.6z"/><circle cx="8" cy="11" r=".9" fill="currentColor"/><circle cx="11" cy="7.5" r=".9" fill="currentColor"/><circle cx="15.5" cy="8.5" r=".9" fill="currentColor"/></svg>',
  juegos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"><rect x="4" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.8"/></svg>',
  cero: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12a7 7 0 1 0 2.3-5.2"/><path d="M7.5 3.5v3.6h3.6"/></svg>',
  graficos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="4.5" width="17" height="12" rx="2"/><path d="M9 20h6M12 16.5V20M7 13l3-3.5 2.3 2.4 1.7-1.7L17 13"/></svg>',
  pueblo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 20h18M5 20v-8l4.5-4L14 12v8"/><path d="M14 13V6l3-2.5L20 6v14M8.5 20v-4h2v4"/></svg>',
  novedades: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4l1.900 5.100L18 11l-5.100 1.900L11 18l-1.900-5.100L4 11l5.100-1.900z"/><path d="M18.500 15.500v5M16 18h5"/></svg>',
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
const temas = () => Object.keys(THEMES).filter((k) => k !== 'mio' || mio.sueltas().length + mio.lasCanciones().length);
function settingsScreen() {
  const s = settings();
  const inst = installButton((x) => go(x)), ver = h('button', { class: 'pillbtn vs-abre', type: 'button', 'aria-label': 'Visita guiada' }, inst ? 'Visita' : 'Visita guiada'); tap(ver, () => visitas.abre('general'));
  const w = layout({ bar: appbar({ title: 'Ajustes', right: [ver, inst] }), tab: 'ajustes', cls: 'settings raiz' });
  const nOn = (o) => Object.values(o).filter((v) => v > 0).length;
  const last = get('lastBackup', null);
  w.append(
    ...group('Juego',
      lrow({ icon: 'aspecto', title: 'Personalizar', sub: 'Colores, letra y más', value: (PALETAS.find(([k]) => k === s.palette) || PALETAS[0])[1], onTap: () => go('ajustes/aspecto') }),
      lrow({ icon: 'sonido', tone: 'plum', title: 'Sonido', sub: sonidoEnBreve(s), onTap: () => go('ajustes/sonido') }),
      lrow({ icon: 'opciones', tone: 'night', title: 'Cómo se juega', sub: 'Misión, memorizar, tiempo…', onTap: () => go('ajustes/opciones') }),
      townRow(), graficosRow()),
    ...group('Qué sale',
      lrow({ icon: 'temas', tone: 'gold', title: 'Temas', value: `${temas().filter((k) => s.themes[k] > 0).length} de ${temas().length}`, onTap: () => go('ajustes/temas') }),
      lrow({ icon: 'ejercicios', title: 'Tipos de ejercicio', value: `${nOn(s.fams)} de ${Object.keys(FAMS).length}`, onTap: () => go('ajustes/ejercicios') }),
      lrow({ icon: 'juegos', tone: 'plum', title: 'Juegos', value: ((l) => `${l.filter((id) => !s.off[id]).length} de ${l.length}`)(JUEGOS.map((j) => j.id)), onTap: () => go('ajustes/juegos') })),
    ...group('Tus datos',
      hayNube() ? lrow({ icon: 'aparatos', title: 'Tus dispositivos', sub: 'Lo mismo en el móvil y en la tableta', value: aparatosUnidos(), onTap: () => go('ajustes/aparatos') }) : null,
      lrow({ icon: 'copia', tone: 'night', title: 'Copia de seguridad', value: last ? fechaCorta(new Date(last)) : 'Ninguna', onTap: () => go('ajustes/copia') }),
      lrow({ icon: 'cero', tone: 'plum', title: 'Poner el progreso a cero', onTap: resetSheet }),
      lrow({ icon: 'acerca', title: 'Acerca de NurIA', sub: 'Versión, actualizaciones y créditos', onTap: () => go('ajustes/acerca') })),
  );
}
const unido = () => !!get('union', null);
const aparatosUnidos = () => { const u = get('union', null); return u ? String(Math.max(2, (u.q || []).length)) : null; };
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
    row('Largo de la misión', 'Cuántos retos trae la misión de cada día.' + (enMarcha ? ' Si lo cambias ahora, vale desde mañana: la de hoy ya está empezada.' : ''), [5, 6, 8].map((n) => [n, `${n} retos`, largo(n)]), s.retos, (x, v) => { x.retos = v; });
    row('Retos de memoria', 'Enseñan unas imágenes o palabras y luego las tapan para que las recuerdes.', MEM_TIME, s.memTime, (x, v) => { x.memTime = v; });
    row('Elegir una respuesta', 'Cuando hay varias respuestas para elegir.', [[false, 'Al tocar', 'Vale la primera respuesta que toques.'], [true, 'Con «Enviar»', 'Puedes cambiar de idea: no vale hasta que pulses «Enviar».']], !!s.confirm, (x, v) => { x.confirm = v; });
    row('Tiempo jugado', 'En la misión y en los juegos al azar. No hay límite.', [[false, 'Oculto', 'No se ve ningún reloj.'], [true, 'A la vista', 'Arriba ves lo que llevas en cada reto y, al acabar, lo que ha durado la misión.']], !!s.showTimer, (x, v) => { x.showTimer = v; });
    const ids = [...HOW_IDS, ...MESA_HELP], ocultas = ids.filter((id) => s.noHelp[id]).length;
    row('Instrucciones', 'Las reglas de cada juego, antes de empezarlo.', [
      ['si', 'Al empezar', 'Salen siempre, hasta que las ocultas en un juego.'],
      ...(ocultas && ocultas < ids.length ? [['mix', 'En algunos', `Ocultas en ${ocultas} de ${ids.length}. En los demás salen al empezar.`]] : []),
      ['no', 'Con el botón «?»', 'No salen solas en ningún juego.']],
    !ocultas ? 'si' : ocultas < ids.length ? 'mix' : 'no', (x, v) => { x.noHelp = v === 'no' ? Object.fromEntries(ids.map((id) => [id, 1])) : v === 'mix' ? { ...s.noHelp } : {}; });
    w.append(list);
  },
  aspecto: lookScreen,
  sonido() { const w = subLayout('Sonido'); pantallaSonido(w.appendChild(h('div', { class: 'son' })), { lrow, group, seg, choiceSheet, upd }); },
  graficos() { const w = subLayout('Gráficos', 'Cómo se ven el pueblo y la casa aquí'); w.append(panelGraficos()); },
  // Qué juegos se quieren ver, con las mismas pestañas que la pantalla «Juegos»
  juegos() {
    const w = layout({ bar: appbar({ title: 'Juegos', sub: 'Elige los que quieres ver', back: () => go('ajustes') }), tab: 'ajustes', cls: 'fill settings' });
    const off = settings().off;
    if (porAbrir().length || !hayPianoBar()) w.append(h('div', { class: 'list can-todos' }, lrow({ title: 'Abrir todos los juegos', sub: hayPianoBar() ? 'Sin esperar a los vecinos' : 'Y el karaoke, sin esperar más', toggle: { on: settings().todos, change: (v) => { upd((x) => { x.todos = v; }); if (!v) abreLoJugado(); } } })));
    pager(w, gameSections(true).map(([title, , grupos]) => [title, (page) => page.append(
      ...grupos.flatMap(([t, l]) => group(t, ...l.map(([id]) => lrow({ svg: GAME_ICONS[id] || '', title: exercise(id).name, toggle: { on: !off[id], change: (v) => upd((x) => { if (v) delete x.off[id]; else x.off[id] = 1; }) } })))),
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
  async aparatos() {
    const w = subLayout('Tus dispositivos'), { pantalla } = await import('./union/pantalla.js');
    pantalla(w, { lrow, group, go, unida: (nuevo) => { empiezaUnion(); if (nuevo) { applyTheme(settings()); go('inicio'); } } });
  },
  copia() {
    const w = subLayout('Copia de seguridad');
    w.append(backupCard());
  },
  acerca() {
    const w = subLayout('Acerca de NurIA');
    const ver = h('p', { class: 'note' }), says = h('p', { class: 'note', role: 'status' });
    const draw = () => { ver.textContent = `Versión ${VERSION} · Contenido del ${contentDate()}`; };
    draw();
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
    w.append(...group(null, lrow({ icon: 'novedades', title: 'Novedades', sub: 'Lo que ha traído cada versión', onTap: verNovedades }), lrow({ icon: 'temas', tone: 'gold', title: 'Créditos', sub: 'Imágenes, música, sonidos y letras', onTap: () => go('creditos') })));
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
        systemReduced() ? h('p', { class: 'note lnote' }, 'Tu dispositivo tiene activado «Reducir animaciones», así que al principio NurIA viene sin movimiento. Si aquí eliges otra cosa, manda lo que elijas.') : null].filter(Boolean));
    }],
    ['Detalles', (p) => {
      const pat = radios('lk-pat', DIBUJOS, s.pattern, ([k, name]) => [h('i', { 'data-dibujo': k }), h('b', {}, name)], (v) => change((x) => (x.pattern = v)));
      p.append(head('Dibujo de fondo'), pat, ...(canBuzz() ? group('Al jugar',
        lrow({ title: 'Vibración', sub: 'Muy corta, al colocar cada pieza', toggle: { on: s.haptic, change: (v) => { upd((x) => (x.haptic = v)); if (v) buzz(18); } } })) : []));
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
    h('div', { class: 'rs-col del' }, h('b', {}, 'Se borra'), h('ul', {}, li('Todo lo que enseña la pantalla «Progreso»: días jugados, racha, aciertos, tiempos y máximos'), li('La misión de hoy, que empieza otra vez'), unido() ? li('Lo mismo en los dispositivos que tienes unidos') : null)),
    h('div', { class: 'rs-col keep' }, h('b', {}, 'Se queda como está'), h('ul', {}, li('Tus pueblos y sus monedas'), li('Tus personajes y los carretes'), li('Los artículos que has leído'), li('El nivel de cada juego y los que ya están abiertos'), li(mio.lasFotos().length + mio.lasCanciones().length ? 'Los ajustes, y tus fotos y canciones' : 'Los ajustes'))),
    h('p', { class: 'note' }, 'No se puede deshacer, salvo que tengas guardada una copia de seguridad.'), ok, no));
}

// Copia de seguridad: guardar el progreso en un archivo y recuperarlo en otro dispositivo. Con fotos y canciones de «Lo mío» el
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
    try { return await build((k, n) => { b.textContent = `Preparando… ${Math.round(100 * k / n)}\u00a0%`; }); }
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
        try { await mio.recupera(cosas, (k, n) => { ok.textContent = `Recuperando… ${Math.round(100 * k / n)}\u00a0%`; }); } catch (e) { console.warn('copia', e); falta = true; }
      }
      try { importProgress(obj); } catch (e) { hideSheet(); toast(e.message, 4500); return; }
      hideSheet(); toast(falta ? 'Copia recuperada, pero no han cabido todas las fotos y canciones.' : 'Copia recuperada.', 4000);
      setTimeout(() => { history.replaceState(null, '', '#inicio'); location.reload(); }, falta ? 3500 : 700);
    });
    const tt = $('#toast'); if (tt) tt.hidden = true;
    openSheet(h('div', { class: 'in town-sheet' }, h('h3', {}, 'Recuperar la copia'),
      h('p', { class: 'ex' }, `Copia${fecha ? ' del ' + fechaCopia(fecha) : ''}. Sustituirá lo que haya en este dispositivo: estadísticas, artículos leídos, pueblos, nivel de cada juego y ajustes.${pueblos}${unido() ? ' Además, este dispositivo dejará de estar unido a los otros, que no cambian. Después puedes volver a unirlo.' : ''}`),
      cosas.length ? h('p', { class: 'ex' }, `Trae ${cuantas(cf, cosas.length - cf)}, que se suman a las que ya tengas.`) : null, ok, no));
  });
  draw();
  return h('div', { class: 'card' }, h('p', {}, 'Guarda en un archivo todo lo que llevas: estadísticas, artículos leídos, pueblos, nivel de cada juego y ajustes. Si cambias de dispositivo, abre NurIA en el nuevo y recupera ese archivo.'), suyo, sb, sn, db, rb, input, lastTxt);
}

// ---------------- Créditos ----------------
async function credits() {
  const w = layout({ bar: appbar({ title: 'Créditos', back: () => go('ajustes/acerca') }), tab: 'ajustes', cls: 'settings' });
  w.append(h('p', { class: 'muted', style: { marginTop: 0 } }, 'Las imágenes proceden de Wikimedia Commons, y los fotogramas de cine y las fotos de sus artistas, de archive.org y de la Biblioteca del Congreso de Estados Unidos. Son de dominio público o tienen licencias libres. Toca un título para ver su página original.'));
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
  w.append(solfeoCreditos(), karaokeCreditos());
  w.append(h('div', { class: 'card' }, h('b', {}, 'El coro del pueblo'), h('p', { class: 'note' }, 'Los villancicos del concierto son de dominio público: Noche de paz, de Franz Xaver Gruber; Adeste fideles, de John Francis Wade; A la nanita nana, de José Ramón Gomis y Juan F. Muñoz y Pabón, y tres tradicionales. Las armonías a cuatro voces y los acompañamientos se han escrito para NurIA, y las voces son las mismas del coro de la Sala de música. Las partituras y las grabaciones que añada Nuria se quedan en sus dispositivos.')));
  const [{ AUTORES }, { DE_QUIEN }] = await Promise.all([import('./ambiente-lista.js'), import('./ambiente-sitios-lista.js')]);
  const deQuien = (l) => l.map(([quien, lic, x]) => h('details', {}, h('summary', {}, `${quien} (${x.length})`), h('p', { class: 'note' }, 'Licencia: ', cc(lic), '.'), h('p', { class: 'note' }, ...x.flatMap(([n, u], i) => [i ? ', ' : '', enlace(u, n)]), '.')));
  w.append(h('div', { class: 'card cred-gr' }, h('b', {}, 'Sonidos del pueblo'),
    h('p', { class: 'note' }, 'Son grabaciones de campos, pueblos y animales, casi todas hechas en España, tomadas de ', enlace('https://aporee.org/maps/', 'radio aporee'), ' y ', enlace('https://freesound.org', 'Freesound'), '. Están recortadas, limpias de ruido e igualadas de volumen. Cada una conserva la licencia de su original.'),
    ...deQuien(AUTORES),
    h('p', { class: 'note' }, 'Las voces de los vecinos son sintéticas. Se han hecho con ', enlace('https://huggingface.co/hexgrad/Kokoro-82M', 'Kokoro'), ', de hexgrad (Apache 2.0). Para el acento se han tomado como referencia las entrevistas de Berlanga y Alanís del ', enlace('https://corpusrural.es', 'Corpus Oral y Sonoro del Español Rural'), ', dirigido por Inés Fernández-Ordóñez; en la app no hay nada de ellas.')));
  w.append(h('div', { class: 'card cred-gr' }, h('b', {}, 'Sonidos de dentro de los edificios'),
    h('p', { class: 'note' }, 'También son de radio aporee y de Freesound, recortados e igualados de volumen, y cada uno conserva la licencia de su original. El órgano de las iglesias se ha calculado para la app; el órgano y el coro tocan corales de J. S. Bach.'), ...deQuien(DE_QUIEN)));
  const { PIEZAS } = await import('./musica-lista.js');
  w.append(h('div', { class: 'card cred-gr' }, h('b', {}, 'Música de fondo'),
    h('p', { class: 'note' }, 'Las obras son de dominio público, y las grabaciones, de dominio público o con licencias libres. Están recortadas e igualadas de volumen, y cada una conserva la licencia de su original.'),
    ...PIEZAS.map(([, t, a, , quien, lic, url]) => h('details', {}, h('summary', {}, `${t}, de ${a}`), h('p', { class: 'note' }, `${quien}. Licencia: `, cc(lic), '. ', enlace(url, 'Página original'), '.')))));
  const { CASA } = await import('./piano/casa.js');
  w.append(h('div', { class: 'card cred-gr' }, h('b', {}, 'Música del piano bar'),
    h('p', { class: 'note' }, 'La música de la casa. Las piezas van enteras, igualadas de volumen y pasadas a MP3, y cada una conserva la licencia de su original. Las canciones que añada Nuria se quedan en sus dispositivos.'),
    ...CASA.map((p) => h('details', {}, h('summary', {}, `${p.titulo}, de ${p.autor}`), h('p', { class: 'note' }, p.toca ? `Grabación de ${p.toca}. ` : '', 'Licencia: ', cc(p.lic), '. ', enlace(p.web, 'Página original'), '.')))));
  w.append(h('div', { class: 'card' }, h('b', {}, 'Personajes'),
    h('p', { class: 'note' }, 'Los cuerpos, las caras, el pelo y parte de la ropa parten de los modelos de ', enlace('https://github.com/makehumancommunity/makehuman', 'MakeHuman'), ' (', cc('CC0'), '). Los trajes de flamenca y de nazareno, la mantilla y otras prendas son propias de NurIA.'),
    h('p', { class: 'note' }, 'Las formas de andar vienen de ', enlace('https://doi.org/10.5281/zenodo.8127870', '100STYLE'), ', movimientos de una persona real grabados por Ian Mason, Sebastian Starke y Taku Komura (', cc('CC BY 4.0'), '); están resumidos y adaptados a cada cuerpo.'),
    h('p', { class: 'note' }, 'Las charlas y las posturas sentadas se han obtenido de ', enlace('http://mocap.cs.cmu.edu', 'mocap.cs.cmu.edu'), ', la base de movimientos de la Universidad Carnegie Mellon, creada con fondos de la NSF (EIA-0196217).')));
  w.append(h('div', { class: 'card' }, h('b', {}, 'Cuadros retocados y escenas'), h('p', { class: 'note' }, 'En «Las diferencias» hay cuadros de Botticelli, Canaletto, Bellotto y Degas a los que se les ha cambiado algo a propósito. Las fotografías son del Metropolitan Museum of Art de Nueva York, que las cede al dominio público (CC0). Las escenas dibujadas son propias de NurIA.')));
  const list = h('div', { class: 'card credits' });
  w.append(list);
  // Las de Wikimedia llevan el nombre de su archivo; las que van con la app (fotogramas), la dirección de donde salen
  const its = C.all((x) => x.img && (x.file || x.web)), files = new Set(its.map((x) => x.file));
  for (const a of C.arts) if (a.f <= dayKey() && !files.has(a.file)) its.push({ img: a.img, orig: a.orig, file: a.file, label: a.title, caption: a.caption });
  const cache = get('credits', {});
  const rows = {};
  for (const it of its) {
    const c = it.credit || cache[it.file] || null;
    const lic = h('div', { class: 'autoria' }, c ? `${c.author ? 'Autor: ' + c.author + ' · ' : ''}${c.license || ''}` : 'Cargando autoría…');
    if (it.file) rows[it.file] = lic;
    list.append(h('div', { class: 'credit' }, img(it), h('div', {}, h('a', { href: it.web || 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(it.file.replace(/ /g, '_')), target: '_blank', rel: 'noopener' }, h('b', {}, it.label)), it.caption ? h('div', {}, it.caption) : null, lic)));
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
  const abriendo = abreAnexos(); try { await loadContent(); }
  catch (e) {
    app.innerHTML = '';
    app.append(h('div', { class: 'boot' }, h('div', { class: 'center' }, wordmark('big'), h('p', {}, 'No se ha podido cargar el contenido. Comprueba la conexión y vuelve a abrir la aplicación.'))));
    return;
  }
  // Las fotos y canciones de «Lo mío». Si el móvil tardara en abrirlas, no se le hace esperar
  await Promise.race([Promise.all([mio.carga(), abriendo]), new Promise((ok) => setTimeout(ok, 1500))]);
  // Como en una app: sin menú de «guardar imagen» al dejar el dedo pulsado
  document.addEventListener('contextmenu', (e) => { if (!e.target.closest('input,textarea,a[href],.art-body')) e.preventDefault(); });
  initFavoritos({ layout, appbar, pager, sections: gameSections, name: (id) => exercise(id).name, icon: (id) => GAME_ICONS[id] || '',
    open: (r) => { origin = curRoute() === 'inicio' ? 'inicio' : 'juegos'; go(r); } });
  initArticulos({ go, layout, appbar, onBack: (f) => { screenBack = f; } });
  empiezaMusica(toast);
  startNav();
  window.addEventListener('popstate', onPop);
  route(); alCambiar(() => { if (calm()) route('quieto'); });
  if (hayNube()) iniciaAvisos({ ruta: curRoute, puede: () => abierta && !enEspera && !visitas.activa(), jugando: () => CON_JUEGO.test(curRoute()), abre: aDistancia, contesta });
  if (unido() && hayNube()) empiezaUnion().catch((e) => { sinUnion = true; console.warn('unión', e); });
  Promise.resolve(anexo() && anexo().luego()).then(() => offerInstall(curRoute, go, () => { abierta = true; if (!novedades(ofreceVisita)) ofreceVisita(); }));
  await initVersiones();
  if (navigator.storage && navigator.storage.persist) { try { await navigator.storage.persist(); } catch (e) {} }
  // Las imágenes, después: mientras la pantalla está descargando, Chrome recién abierto deja para luego la versión nueva
  await Promise.race([lookForNews(), new Promise((ok) => setTimeout(ok, 8000))]);
  prepareImages();
  prepareArticles(); setTimeout(() => preparaSolfeo().catch(() => {}), 3000);
}
boot();
