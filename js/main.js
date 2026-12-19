// NUR iA — aplicación principal
import { h, tap, img, toast, feedback, hideSheet, ICON, iconBtn, $ } from './ui.js';
import { loadContent, C, missingImages, precacheImages, updateContent } from './content.js';
import { settings, saveSettings, day, saveDay, record, addDuration, markMission, streak, get, set, THEMES, FAMS, resetAll, exportProgress, checkBackup, importProgress } from './store.js';
import { nextChallenge, noteChoice, updateLevel, missionPlan, verdict, EXERCISES, exercise, gameChallenge } from './engine.js';
import { townCard, townScreen, reward, addPlata, COIN, population } from './pueblo.js';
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

// ---------------- Navegación ----------------
// Una aplicación web solo puede cerrarse sola (window.close) si su historial tiene una única entrada.
// Donde el navegador tiene CloseWatcher (Chrome y Samsung en Android) no se apila historial: el gesto
// «Atrás» lo atendemos nosotros (vuelve a la pantalla anterior) y en el inicio cierra la aplicación,
// igual que el botón «Salir». Sin CloseWatcher (iPhone, Firefox) se usa un historial corto que sigue
// el camino desde el inicio, para que «Atrás» tampoco tenga que recorrer todas las pantallas visitadas.
const CW = typeof window.CloseWatcher === 'function';
const curRoute = () => (location.hash || '').slice(1) || 'inicio';
const parentOf = (r) => r === 'inicio' ? null : r.startsWith('juego/') ? 'juegos' : r === 'creditos' ? 'ajustes' : 'inicio';
const chainOf = (r) => { const c = []; for (let p = r; p; p = parentOf(p)) c.unshift(p); return c; };
const pushChain = (r) => chainOf(r).slice(1).forEach((x) => history.pushState({ nur: 1 }, '', '#' + x));
let pendingGo = null;
function go(name) {
  const c = curRoute();
  if (c === name) { route(); return; }
  if (CW) history.replaceState(null, '', '#' + name);
  else if (parentOf(name) === c) history.pushState({ nur: 1 }, '', '#' + name);
  else if (parentOf(c) === name) { history.back(); return; }
  else if (parentOf(name) === parentOf(c)) history.replaceState({ nur: 1 }, '', '#' + name);
  else {
    const back = chainOf(c).length - 1;
    if (back > 0) { pendingGo = name; history.go(-back); return; }
    pushChain(name);
  }
  route();
}
function onPop() {
  if (pendingGo) { const n = pendingGo; pendingGo = null; if (n !== curRoute()) pushChain(n); }
  route();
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
function route() {
  hideSheet();
  screenBack = null;
  if (leaveCurrent) { const f = leaveCurrent; leaveCurrent = null; f(); }
  audioEnd();
  const r = curRoute();
  window.scrollTo(0, 0);
  app.innerHTML = '';
  if (r.startsWith('juego/') && exercise(r.slice(6))) play('game', r.slice(6));
  else ({ inicio: home, mision: () => play('mission'), libre: () => play('free'), juegos: games, pueblo: () => { leaveCurrent = townScreen(app, iconBtn(ICON.back, 'Volver', () => go('inicio'))); }, estadisticas: stats, ajustes: settingsScreen, creditos: credits }[r] || home)();
  armBack();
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
        ? 'Estás usando NUR iA dentro del navegador. Para salir, cierra la pestaña o ve a la pantalla de inicio del móvil.'
        : 'Para salir, cierra esta pestaña o la ventana del navegador.';
  const ok = h('button', { class: 'btn', type: 'button', 'data-back': true }, 'Entendido');
  tap(ok, hideSheet);
  const box = h('div', { class: 'in' }, h('h3', {}, 'Para salir de NUR iA'), h('p', { class: 'ex' }, how), h('p', { class: 'ex' }, 'Tu progreso se guarda solo en cada reto, así que puedes salir cuando quieras.'), ok);
  const sh = $('#sheet'); sh.innerHTML = ''; sh.append(box); sh.hidden = false;
}

// ---------------- Inicio ----------------
function saludo() { const hr = new Date().getHours(); return hr < 7 ? 'Buenas noches' : hr < 13 ? 'Buenos días' : hr < 21 ? 'Buenas tardes' : 'Buenas noches'; }
function pictureOfDay() {
  const pool = C.all((x) => x.img && x.pod !== false && (x.kind === 'cuadro' || x.kind === 'lugar' || x.kind === 'pelicula' || x.kind === 'imagen'));
  if (!pool.length) return null;
  const k = dayKey().split('-').reduce((a, b) => a * 31 + +b, 7);
  return pool[k % pool.length];
}
function home() {
  const d = day(); const s = settings();
  const st = streak();
  app.append(h('div', { class: 'top' }, h('div', { class: 'wordmark' }, h('span', { class: 'nur' }, 'NUR'), h('span', { class: 'ia' }, 'iA')), h('div', { class: 'topr' }, iconBtn(HOME_IC.salir, 'Salir', exitApp, true), iconBtn(ICON.gear, 'Ajustes', () => go('ajustes')))));
  app.append(h('div', { class: 'hello' }, h('h1', {}, `${saludo()}, Nuria`), h('div', { class: 'date' }, fechaLarga())));
  app.append(prepBanner);
  const pod = pictureOfDay();
  if (pod) app.append(h('figure', { class: 'pod', style: { margin: '0 0 16px' } }, img(pod), h('span', { class: 'tag' }, 'Imagen del día'), h('figcaption', {}, h('b', {}, pod.label), h('small', {}, pod.caption || ''))));
  // Misión
  const len = d.mission.plan ? d.mission.plan.length : s.missionLen;
  const idx = d.mission.idx;
  const dots = h('div', { class: 'dots' });
  for (let i = 0; i < len; i++) dots.append(h('i', { class: i < idx ? (d.mission.results[i] >= 0.6 ? 'on' : 'half') : '' }));
  const mdone = d.mission.done;
  const mbtn = h('button', { class: 'btn', type: 'button' }, mdone ? 'Repasar en modo libre' : idx > 0 ? `Continuar (${idx} de ${len})` : 'Empezar');
  tap(mbtn, () => go(mdone ? 'libre' : 'mision'));
  app.append(h('section', { class: 'card mission' + (mdone ? ' done' : '') }, h('div', { class: 'kick' }, mdone ? '¡Completada!' : 'Entrenamiento diario'), h('h2', {}, 'Misión de hoy'), h('div', { class: 'sub' }, mdone ? 'Muy bien. Si te apetece, puedes seguir un rato más.' : `${len} retos variados · unos 10 minutos`), dots, mbtn));
  const nGames = gameSections().reduce((a, [, l]) => a + l.length, 0);
  const act = (icon, cls, title, sub, to) => { const b = h('button', { class: 'act', type: 'button' }, h('span', { class: 'aic ' + cls, html: icon }), h('b', {}, title), h('small', {}, sub)); tap(b, () => go(to)); return b; };
  app.append(h('div', { class: 'row2' }, act(HOME_IC.libre, '', 'Modo libre', 'Retos a tu aire; tú eliges el nivel', 'libre'), act(HOME_IC.juegos, 'gold', 'Juegos', `${nGames} juegos para elegir`, 'juegos')));
  app.append(townCard(go));
  const t1 = h('button', { class: 'tile', type: 'button' }, h('span', { class: 'big' }, String(st)), h('b', {}, st === 1 ? 'día seguido' : 'días seguidos'), h('span', {}, st ? 'Tu racha' : 'Empieza hoy'));
  const t2 = h('button', { class: 'tile', type: 'button' }, h('span', { class: 'aic night', html: ICON.chart }), h('b', {}, 'Estadísticas'), h('span', {}, `Nivel de hoy: ${Math.floor(d.level)}`));
  tap(t1, () => go('estadisticas')); tap(t2, () => go('estadisticas'));
  app.append(h('div', { class: 'row' }, t1, t2));
}

const HOME_IC = {
  salir: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 4H6.5A2.5 2.5 0 0 0 4 6.5v11A2.5 2.5 0 0 0 6.5 20H10"/><path d="M15.5 7.5L20 12l-4.5 4.5M20 12H9.5"/></svg>',
  libre: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7.4 8.4C5.5 8.4 4 10 4 12s1.5 3.6 3.4 3.6c3.6 0 5.6-7.2 9.2-7.2 1.9 0 3.4 1.6 3.4 3.6s-1.5 3.6-3.4 3.6c-3.6 0-5.6-7.2-9.2-7.2z"/></svg>',
  juegos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2" fill="currentColor"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/></svg>',
};
// Sello del final de la misión y del modo libre
const SEAL = '<svg viewBox="0 0 96 96" fill="none"><circle cx="48" cy="48" r="44" fill="#F6EBD5"/><circle cx="48" cy="48" r="44" stroke="#D9AC55" stroke-width="2"/><circle cx="48" cy="48" r="33" fill="#0B5D3B"/><g stroke="#B7832A" stroke-width="2" stroke-linecap="round"><path d="M17 56c3 9 10 16 19 19M79 56c-3 9-10 16-19 19"/><path d="M19 47l-4-3M17 55l-5-1M21 63l-4 1M27 70l-2 4M77 47l4-3M79 55l5-1M75 63l4 1M69 70l2 4"/></g><path d="M35 49l9 9 18-19" stroke="#FBF6EA" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

// Banner de preparación de imágenes para usar sin conexión
const prepBanner = h('div', { class: 'prep', hidden: true }, h('span', {}, 'Guardando imágenes para usar sin conexión…'), h('div', { class: 'bar' }, h('i')), h('b', {}, ''));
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
  const sh = $('#sheet'); sh.innerHTML = ''; sh.append(box); sh.hidden = false;
}
const CARET = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>';
function saveGameLevel(id, o) { const m = get('gameLv', {}); m[id] = o; set('gameLv', m); }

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
    const sh = $('#sheet'); sh.innerHTML = ''; sh.append(box); sh.hidden = false;
  };

  function freeSummary() {
    screenBack = null;
    const dd = day();
    if (leaveCurrent) { const f = leaveCurrent; leaveCurrent = null; f(); }
    app.innerHTML = '';
    app.append(h('div', { class: 'summary' }, h('div', { class: 'seal', html: SEAL }),
      h('h1', {}, 'Buen rato de entrenamiento'),
      h('div', { class: 'kpis' }, kpi(session.n, 'retos'), kpi(fmtPct(session.n ? session.s / session.n : 0), 'acierto medio'), kpi(Math.floor(freeLevel(dd)), 'nivel alcanzado'))));
    const b = h('button', { class: 'btn', type: 'button' }, 'Volver al inicio'); tap(b, () => go('inicio'));
    app.append(b);
  }

  function missionSummary(bonus) {
    screenBack = null;
    const dd = day();
    if (leaveCurrent) { const f = leaveCurrent; leaveCurrent = null; f(); }
    const res = dd.mission.results;
    const ok = res.filter((x) => x >= 0.6).length;
    app.innerHTML = '';
    app.append(h('div', { class: 'summary' },
      h('div', { class: 'seal', html: SEAL }),
      h('h1', {}, '¡Misión completada!'),
      h('p', { class: 'muted' }, `Racha: ${streak()} ${streak() === 1 ? 'día' : 'días'}`),
      h('div', { class: 'kpis' }, kpi(`${ok}/${res.length}`, 'retos bien'), settings().showTimer ? kpi(fmtMin(dd.mission.ms || 0), 'de juego') : kpi(String(res.reduce((a, x) => a + (x >= 0.85 ? 3 : x >= 0.6 ? 2 : 1), 0) + (bonus || 0)), 'monedas ganadas'), kpi(Math.floor(dd.level), 'nivel alcanzado')),
      bonus ? h('p', { class: 'reward center', html: `${COIN} +${bonus} monedas de plata extra para tu pueblo` }) : null));
    const b1 = h('button', { class: 'btn', type: 'button' }, 'Seguir en modo libre'); tap(b1, () => go('libre'));
    const b3 = h('button', { class: 'btn sec mt', type: 'button' }, 'Ir a mi pueblo'); tap(b3, () => go('pueblo'));
    const b2 = h('button', { class: 'btn ghost mt', type: 'button' }, 'Volver al inicio'); tap(b2, () => go('inicio'));
    app.append(b1, b3, b2);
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
      if (!ch) { screenBack = null; app.innerHTML = ''; app.append(h('div', { class: 'top' }, iconBtn(ICON.back, 'Volver', () => go('juegos'), true)), h('p', { class: 'muted' }, 'Este juego no está disponible ahora mismo. Prueba con otro.')); return; }
      if (ch.theme) { dd.lastTheme.push(ch.theme); dd.lastTheme = dd.lastTheme.slice(-8); saveDay(dd); }
    } else {
      const famWanted = mode === 'mission' ? dd.mission.plan[dd.mission.idx] : null;
      ch = nextChallenge(dd, famWanted, mode, mode === 'free' ? freeLevel(dd) : dd.level, session.noSound);
      noteChoice(dd, ch); saveDay(dd);
    }
    if (!ch.ex.sound) audioEnd();
    app.innerHTML = '';
    const total = mode === 'mission' ? dd.mission.plan.length : 0;
    const progTxt = mode === 'mission' ? `${dd.mission.idx + 1} de ${total}` : mode === 'game' ? ch.ex.name : `Reto ${session.n + 1}`;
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
    app.append(h('div', { class: 'playtop' }, iconBtn(ICON.close, mode === 'game' ? 'Salir' : 'Parar', exit, true), h('div', { class: 'prog' }, progTxt), lvEl, s.showTimer ? timerEl : null));
    if (mode === 'mission') { const seg = h('div', { class: 'pseg', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(total), 'aria-valuenow': String(dd.mission.idx) }); for (let i = 0; i < total; i++) seg.append(h('i', { class: i < dd.mission.idx ? (dd.mission.results[i] >= 0.6 ? 'on' : 'half') : i === dd.mission.idx ? 'cur' : '' })); app.append(seg); }
    const head = h('div', {}, h('div', { class: 'fam ' + ch.fam }, (mode === 'game' ? '' : FAMS[ch.fam].name) + (ch.theme ? (mode === 'game' ? '' : ' · ') + THEMES[ch.theme].short : '')));
    const stage = h('div', { class: 'stage' + (ch.ex.game ? ' game' : '') });
    app.append(head, stage);
    // Retos con sonido en la misión o en el modo libre: se pueden cambiar por otro si ahora no se puede oír
    if (ch.ex.sound && mode !== 'game') {
      const sw = h('button', { class: 'swap-sound', type: 'button' }, 'Ahora no puedo oírlo: cambiar de reto');
      tap(sw, () => { if (finished) return; finished = true; clearInterval(timerInt); session.noSound = true; toast('Hasta que salgas, solo retos sin sonido'); next(); });
      app.append(sw);
    }
    app.append(h('div', { class: 'spacer' }));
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
    app.append(h('div', { class: 'playtop' }, iconBtn(ICON.close, 'Volver', () => go('inicio'), true), h('div', { class: 'prog' }, 'Modo libre'), h('span', { class: 'chip', style: { visibility: 'hidden' } }, 'Nivel 10')));
    app.append(h('h1', { class: 'pagetitle' }, '¿En qué nivel empiezas?'));
    app.append(h('p', { class: 'muted' }, `Hoy vas por el nivel ${Math.floor(dd.level)}. Puedes elegir otro: después se adapta solo, sube si te sale bien y baja si cuesta.`));
    const grid = h('div', { class: 'lvpick big' });
    const start = h('button', { class: 'btn mt', type: 'button' }, '');
    const btns = [];
    const upd = () => { btns.forEach((b, i) => b.setAttribute('aria-pressed', String(i + 1 === sel))); start.textContent = `Empezar en el nivel ${sel}`; };
    for (let i = 1; i <= 10; i++) { const b = h('button', { class: 'lvb', type: 'button' }, String(i)); tap(b, () => { sel = i; upd(); }, 60); btns.push(b); grid.append(b); }
    tap(start, () => { const d2 = day(); d2.fl = { level: sel, lowRun: 0 }; saveDay(d2); next(); });
    upd();
    app.append(grid, h('div', { class: 'lvends' }, h('span', {}, 'Más suave'), h('span', {}, 'Más difícil')), start);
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
const GAME_SECTIONS = [
  ['Palabras', [['escondida', 'Adivina la palabra con pistas de colores'], ['tablero', 'Cruza palabras en un tablero, a tu ritmo'], ['atril', 'Forma palabras con unas fichas'], ['vecinas', 'Une letras que se tocan'], ['crucigrama', 'Pequeño y con definiciones sencillas'], ['grupos', 'Dieciséis palabras, cuatro grupos'], ['sopa', 'Busca las palabras escondidas']]],
  ['Fichas y lógica', [['gemelas', 'Empareja fichas libres del montón'], ['hilera', 'Alinea tres azulejos iguales'], ['solitario', 'Con baraja española, una más o una menos'], ['combinar', 'Junta letras iguales para subir'], ['sudoku', 'Cada figura una vez por fila y columna'], ['nonograma', 'Pinta las casillas que dicen los números'], ['caminos', 'Une los puntos del mismo color'], ['bloques', 'Encaja todas las piezas']]],
  ['Con cuadros e imágenes', [['diferencias', 'Compara dos imágenes casi iguales'], ['colorear', 'Colorea un cuadro por números'], ['deslizante', 'Ordena el cuadro moviendo piezas'], ['puzle', 'Recompón una imagen'], ['parejas', 'Encuentra las cartas iguales']]],
  ['Música', [['eco', 'Escucha las campanas y repite el toque'], ['melodia', 'Toca melodías conocidas en un teclado'], ['palmas', 'Repite el ritmo con palmas'], ['escalera', 'Ordena campanas de grave a aguda'], ['parejas_son', 'Parejas que se escuchan'], ['distinto', 'Encuentra la versión que cambia']]],
];
// Con «Sin sonido» el grupo de música se oculta
const gameSections = () => (settings().sound === false ? GAME_SECTIONS.filter(([t]) => t !== 'Música') : GAME_SECTIONS);
function games() {
  app.append(h('div', { class: 'top' }, iconBtn(ICON.back, 'Volver', () => go('inicio'), true)));
  app.append(h('h1', { class: 'pagetitle' }, 'Juegos'));
  app.append(h('p', { class: 'muted' }, 'Elige el que te apetezca. Cada juego recuerda tu nivel y se adapta solo; si quieres otro, toca «Nivel» arriba durante la partida.'));
  const lvs = get('gameLv', {});
  GAME_SECTIONS.forEach(([title, list], si) => {
    if (title === 'Música' && settings().sound === false) {
      app.append(h('h2', { class: 'section' }, title, h('span', { class: 'n' }, String(list.length))));
      const on = h('button', { class: 'btn sec small mt', type: 'button' }, 'Activar el sonido');
      tap(on, () => { const x = settings(); x.sound = true; saveSettings(x); go('juegos'); });
      app.append(h('div', { class: 'card' }, h('div', { class: 'mu-off' }, h('span', { class: 'mu-volic', html: '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/></svg>' }), h('p', { class: 'muted', style: { margin: 0 } }, 'Hay seis juegos con sonido, pero ahora está elegido «Sin sonido» en Ajustes.')), on));
      return;
    }
    app.append(h('h2', { class: 'section' }, title, h('span', { class: 'n' }, String(list.length))));
    const grid = h('div', { class: 'games s' + si });
    for (const [id, desc] of list) {
      const ex = exercise(id); if (!ex) continue;
      const b = h('button', { class: 'gcard', type: 'button' }, h('span', { class: 'gic', html: `<svg viewBox="0 0 24 24">${GAME_ICONS[id] || ''}</svg>` }), h('b', {}, ex.name), h('small', {}, desc), lvs[id] ? h('span', { class: 'glv' }, `Nivel ${Math.floor(lvs[id].level)}`) : null);
      tap(b, () => go('juego/' + id));
      grid.append(b);
    }
    app.append(grid);
  });
}
const kpi = (v, l) => h('div', { class: 'kpi' }, h('b', {}, String(v)), h('span', {}, l));

// ---------------- Estadísticas ----------------
function stats() {
  const days = get('days', {});
  const best = get('best', {});
  const today = dayKey();
  app.append(h('div', { class: 'top' }, iconBtn(ICON.back, 'Volver', () => go('inicio'), true)));
  app.append(h('h1', { class: 'pagetitle' }, 'Tus estadísticas'));
  const last = (n) => Array.from({ length: n }, (_, i) => addDays(today, -(n - 1 - i)));
  const L30 = last(30).map((k) => days[k]).filter(Boolean);
  const active30 = L30.filter((x) => x.n > 0).length;
  const st = streak();
  const td = days[today] || { n: 0, s: 0 };
  app.append(h('div', { class: 'kpis' }, kpi(st, st === 1 ? 'día seguido' : 'días seguidos'), kpi(active30, 'días activos en el último mes'), kpi(td.n, 'retos hoy')));
  // Semana
  app.append(h('h2', { class: 'section' }, 'Esta semana'));
  const wk = h('div', { class: 'week' });
  const L7 = last(7);
  const maxMin = Math.max(10, ...L7.map((k) => (days[k]?.dur || 0) / 60000));
  for (const k of L7) {
    const D = days[k]; const min = Math.round((D?.dur || 0) / 60000);
    const dd = parseDay(k);
    wk.append(h('div', { class: 'col' }, h('b', {}, min ? `${min}′` : ''), h('i', { class: min ? '' : 'zero', style: { height: Math.max(3, 100 * min / maxMin) + '%' } }), h('span', {}, 'DLMXJVS'[dd.getDay()])));
  }
  app.append(h('div', { class: 'card' }, wk, h('p', { class: 'note center' }, 'Minutos de juego por día')));
  // Mes (calendario)
  app.append(h('h2', { class: 'section' }, 'Últimas cinco semanas'));
  const cal = h('div', { class: 'cal' });
  const start = (() => { let k = addDays(today, -34); while (parseDay(k).getDay() !== 1) k = addDays(k, -1); return k; })();
  for (let k = start; k <= today; k = addDays(k, 1)) {
    const n = days[k]?.n || 0;
    cal.append(h('i', { class: (n >= 20 ? 'l3' : n >= 10 ? 'l2' : n > 0 ? 'l1' : '') + (k === today ? ' today' : ''), title: k }));
  }
  app.append(h('div', { class: 'card' }, h('div', { class: 'cal', style: { marginBottom: '4px' } }, ...'LMXJVSD'.split('').map((c) => h('span', { class: 'note center' }, c))), cal));
  // Evolución mensual: acierto por semana
  app.append(h('h2', { class: 'section' }, 'Evolución (acierto medio por semana)'));
  const evo = h('div', { class: 'bars' });
  for (let w = 7; w >= 0; w--) {
    const ks = Array.from({ length: 7 }, (_, i) => addDays(today, -(w * 7 + i)));
    const n = ks.reduce((a, k) => a + (days[k]?.n || 0), 0), s = ks.reduce((a, k) => a + (days[k]?.s || 0), 0);
    const lv = ks.reduce((a, k) => Math.max(a, days[k]?.maxL || 0), 0);
    const lab = w === 0 ? 'Esta' : w === 1 ? 'Anterior' : `Hace ${w}`;
    evo.append(bar(lab, n ? s / n : 0, n ? `${fmtPct(s / n)}` : '—', n ? `Nivel máx. ${lv}` : ''));
  }
  app.append(h('div', { class: 'card' }, evo, h('p', { class: 'note' }, 'Semanas de lunes a domingo aproximadas, contando hacia atrás desde hoy.')));
  // Por familia y tema (30 días)
  const agg = (key) => { const o = {}; for (const D of L30) for (const [k, v] of Object.entries(D[key] || {})) { const x = o[k] || (o[k] = { n: 0, s: 0, ms: 0, l: 0 }); x.n += v.n; x.s += v.s; x.ms += v.ms; x.l += v.l || 0; } return o; };
  const fam = agg('fam'), th = agg('th');
  app.append(h('h2', { class: 'section' }, 'Por tipo de ejercicio (30 días)'));
  const fb = h('div', { class: 'bars' });
  for (const [k, v] of Object.entries(FAMS)) { const x = fam[k]; fb.append(bar(v.name.split(' ')[0], x ? x.s / x.n : 0, x ? fmtPct(x.s / x.n) : '—')); }
  app.append(h('div', { class: 'card' }, fb, h('p', { class: 'note' }, 'Precisión: cuánto aciertas, sin contar el tiempo.')));
  app.append(h('h2', { class: 'section' }, 'Por tema (30 días)'));
  const tb = h('div', { class: 'bars' });
  for (const [k, v] of Object.entries(THEMES)) { const x = th[k]; tb.append(bar(v.short, x ? x.s / x.n : 0, x ? fmtPct(x.s / x.n) : '—')); }
  app.append(h('div', { class: 'card' }, tb));
  // Velocidad (separada de la precisión)
  const sp = (ks) => { let ms = 0, n = 0; for (const k of ks) { const D = days[k]; if (D) { ms += D.coordMs || 0; n += D.coordN || 0; } } return n ? ms / n / 1000 : null; };
  const a = sp(last(7)), b = sp(last(14).slice(0, 7));
  app.append(h('h2', { class: 'section' }, 'Velocidad en coordinación'));
  app.append(h('div', { class: 'card' }, h('p', {}, a == null ? 'Aún no hay datos esta semana.' : `Esta semana: ${a.toFixed(1)} s de media por reto${b != null ? ` (semana anterior: ${b.toFixed(1)} s)` : ''}.`), h('p', { class: 'note' }, 'La velocidad depende del tipo de reto y de la dificultad; se muestra aparte para no mezclarla con la precisión.')));
  // Máximos
  app.append(h('h2', { class: 'section' }, 'Máximos personales'));
  app.append(h('div', { class: 'kpis' }, kpi(best.maxLevel || 0, 'nivel más alto'), kpi(Math.max(best.bestStreak || 0, st), 'mejor racha'), kpi(best.mostInDay || 0, 'retos en un día')));
  app.append(h('p', { class: 'note' }, `Sesión más larga: ${fmtMin(best.longestSession || 0)}.`));
  app.append(h('p', { class: 'note mt' }, 'Estas cifras son indicadores de juego, no medidas clínicas. Solo se guardan en este móvil.'));
}
function bar(label, x, v, sub) {
  return h('div', { class: 'bar' }, h('span', {}, label, sub ? h('small', { class: 'note', style: { display: 'block' } }, sub) : null), h('div', { class: 'track' }, h('i', { style: { width: Math.round(clamp(x, 0, 1) * 100) + '%' } })), h('span', { class: 'v' }, v));
}

// ---------------- Ajustes ----------------
function seg(values, current, onChange) {
  const w = h('div', { class: 'seg', role: 'group' });
  values.forEach(([v, lab]) => { const b = h('button', { type: 'button', 'aria-pressed': String(v === current) }, lab); tap(b, () => { w.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', 'false')); b.setAttribute('aria-pressed', 'true'); onChange(v); }, 100); w.append(b); });
  return w;
}
function settingRow(title, sub, control, stack = false) { return h('div', { class: 'setting' + (stack ? ' stack' : '') }, h('div', { class: 'lbl' }, h('b', {}, title), sub ? h('span', {}, sub) : null), control); }
function settingsScreen() {
  const s = settings();
  const upd = (f) => { const x = settings(); f(x); saveSettings(x); applySettings(); };
  app.append(h('div', { class: 'top' }, iconBtn(ICON.back, 'Volver', () => go('inicio'), true)));
  app.append(h('h1', { class: 'pagetitle' }, 'Ajustes'));
  app.append(h('div', { class: 'card' },
    settingRow('Tamaño del texto', null, seg([[1, 'A'], [2, 'A+'], [3, 'A++']], s.textSize, (v) => upd((x) => (x.textSize = v)))),
    settingRow('Al memorizar', 'Con «Tú decides» la pantalla espera a que pulses «Ya lo tengo». Nunca hay cuenta atrás.', seg([['libre', 'Tú decides'], ['auto', 'Pasa sola']], s.memTime, (v) => upd((x) => (x.memTime = v))), true),
    settingRow('Confirmar respuestas', 'Primero eliges y luego pulsas «Comprobar».', seg([[false, 'No'], [true, 'Sí']], s.confirm, (v) => upd((x) => (x.confirm = v)))),
    settingRow('Mostrar el tiempo jugado', 'Solo informativo; nunca hay límite.', seg([[false, 'No'], [true, 'Sí']], s.showTimer, (v) => upd((x) => (x.showTimer = v)))),
    settingRow('Reducir animaciones', null, seg([[false, 'No'], [true, 'Sí']], s.reduceMotion, (v) => upd((x) => (x.reduceMotion = v)))),
    settingRow('Retos en la misión', null, seg([[8, '8'], [10, '10'], [12, '12']], s.missionLen, (v) => upd((x) => (x.missionLen = v)))),
    settingRow('Sonido', 'Con «Sin sonido», los juegos de música no salen en la misión ni en el modo libre, y se ocultan en Juegos.', seg([[true, 'Con sonido'], [false, 'Sin sonido']], s.sound !== false, (v) => upd((x) => (x.sound = v))), true),
  ));
  app.append(h('h2', { class: 'section' }, 'Frecuencia de los temas'));
  const lv = [[0, 'Nunca'], [1, 'Poco'], [2, 'Normal'], [3, 'Mucho']];
  app.append(h('div', { class: 'card' }, ...Object.entries(THEMES).map(([k, t]) => settingRow(t.name, null, seg(lv, s.themes[k], (v) => upd((x) => (x.themes[k] = v))), true))));
  app.append(h('h2', { class: 'section' }, 'Frecuencia de los ejercicios'));
  app.append(h('div', { class: 'card' }, ...Object.entries(FAMS).map(([k, t]) => settingRow(t.name, null, seg(lv, s.fams[k], (v) => upd((x) => { x.fams[k] = v; if (Object.values(x.fams).every((y) => y === 0)) x.fams.lang = 1; })), true))));
  // Copia de seguridad
  app.append(h('h2', { class: 'section' }, 'Copia de seguridad'));
  app.append(backupCard());
  // Contenido
  app.append(h('h2', { class: 'section' }, 'Contenido'));
  const info = h('p', { class: 'muted' }, `Versión ${C.db.manifest.version} · ${C.db.items.length} fichas culturales.`);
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
  const cr = h('button', { class: 'btn ghost mt', type: 'button' }, 'Créditos'); tap(cr, () => go('creditos'));
  app.append(h('div', { class: 'card' }, info, ub, prog, cr));
  // Acerca de
  app.append(h('h2', { class: 'section' }, 'Acerca de NUR iA'));
  const del = h('button', { class: 'btn ghost', type: 'button' }, 'Borrar estadísticas');
  let armed = false;
  tap(del, () => { if (!armed) { armed = true; del.textContent = 'Pulsa otra vez para borrar todo'; setTimeout(() => { armed = false; del.textContent = 'Borrar estadísticas'; }, 4000); return; } resetAll(); toast('Estadísticas borradas'); go('inicio'); });
  app.append(h('div', { class: 'card' },
    h('p', {}, 'NUR iA es un juego para ejercitar la atención, la memoria, el lenguaje, el razonamiento y la coordinación.'),
    h('p', { class: 'note' }, 'Es un juego, no una herramienta médica, y no sustituye ningún tratamiento. Las estadísticas se guardan solo en este móvil y no se envían a ningún sitio.'),
    del, h('p', { class: 'note' }, 'Borrar las estadísticas no toca el pueblo ni el nivel de cada juego.')));
}

// Copia de seguridad: guardar el progreso en un archivo y recuperarlo en otro móvil
const fechaCopia = (d) => `${d.getDate()} de ${MESES[d.getMonth()]} de ${d.getFullYear()}`;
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
  const kids = [h('p', {}, 'Guarda en un archivo todo lo que llevas: estadísticas, pueblo, nivel de cada juego y ajustes. Si cambias de móvil, abre NUR iA en el nuevo y recupera ese archivo.')];
  if (canShare) {
    const sb = h('button', { class: 'btn', type: 'button' }, 'Enviar copia');
    tap(sb, async () => {
      const { name, txt } = build();
      try { await navigator.share({ files: [new File([txt], name, { type: 'application/json' })], title: 'Copia de NUR iA' }); made(); toast('Copia enviada.'); }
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
    } catch (e) { toast(e instanceof SyntaxError ? 'Este archivo no es una copia de NUR iA.' : e.message, 4500); return; }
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
    const sh = $('#sheet'); sh.innerHTML = '';
    sh.append(h('div', { class: 'in town-sheet' }, h('h3', {}, 'Recuperar la copia'),
      h('p', { class: 'ex' }, `Copia${fecha ? ' del ' + fechaCopia(fecha) : ''}. Sustituirá lo que haya en este móvil: estadísticas, pueblo, nivel de cada juego y ajustes.${town}`), ok, no));
    sh.hidden = false;
  });
  kids.push(db, rb, input, lastTxt);
  return h('div', { class: 'card' }, ...kids);
}

// ---------------- Créditos ----------------
async function credits() {
  app.append(h('div', { class: 'top' }, iconBtn(ICON.back, 'Volver', () => go('ajustes'), true)));
  app.append(h('h1', { class: 'pagetitle' }, 'Créditos'));
  app.append(h('p', { class: 'muted' }, 'Las imágenes proceden de Wikimedia Commons y son de dominio público o tienen licencias libres. Toca un título para ver su página original.'));
  app.append(h('div', { class: 'card' }, h('b', {}, 'Diccionario de los juegos de palabras'), h('p', { class: 'note' }, 'Lista de palabras basada en wordfreq (Robyn Speer y colaboradores, licencia CC BY-SA 4.0), filtrada con el diccionario ortográfico de español RLA-ES de LibreOffice.')));
  app.append(h('div', { class: 'card' }, h('b', {}, 'Tipografías'), h('p', { class: 'note' }, 'Fraunces (The Fraunces Project Authors) para los títulos y Figtree (The Figtree Project Authors) para el texto, ambas con licencia SIL Open Font License 1.1.')));
  const list = h('div', { class: 'credits' });
  app.append(list);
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
    app.append(h('div', { class: 'boot' }, h('div', { class: 'center' }, h('div', { class: 'wordmark big' }, h('span', { class: 'nur' }, 'NUR'), h('span', { class: 'ia' }, 'iA')), h('p', {}, 'No se ha podido cargar el contenido. Comprueba la conexión y vuelve a abrir la aplicación.'))));
    return;
  }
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
