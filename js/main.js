// NUR iA — aplicación principal
import { h, tap, img, toast, feedback, hideSheet, ICON, iconBtn, $ } from './ui.js';
import { loadContent, C, missingImages, precacheImages, updateContent } from './content.js';
import { settings, saveSettings, day, saveDay, record, addDuration, markMission, streak, get, set, THEMES, FAMS, resetAll } from './store.js';
import { nextChallenge, noteChoice, updateLevel, missionPlan, verdict, EXERCISES } from './engine.js';
import { fechaLarga, dayKey, addDays, parseDay, fmtMin, fmtPct, esc, pick, clamp } from './util.js';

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

function go(name) { if (location.hash !== '#' + name) location.hash = name; else route(); }
function route() {
  hideSheet();
  if (leaveCurrent) { const f = leaveCurrent; leaveCurrent = null; f(); }
  const r = (location.hash || '#inicio').slice(1);
  window.scrollTo(0, 0);
  app.innerHTML = '';
  ({ inicio: home, mision: () => play('mission'), libre: () => play('free'), estadisticas: stats, ajustes: settingsScreen, creditos: credits }[r] || home)();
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
  app.append(h('div', { class: 'top' }, h('div', { class: 'wordmark' }, h('span', { class: 'nur' }, 'NUR'), h('span', { class: 'ia' }, 'iA')), iconBtn(ICON.gear, 'Ajustes', () => go('ajustes'))));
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
  app.append(h('section', { class: 'card mission' }, h('h2', {}, 'Misión de hoy'), h('div', { class: 'sub' }, mdone ? '¡Completada! Puedes seguir cuando quieras.' : `${len} retos variados · unos 10 minutos`), dots, mbtn));
  const free = h('button', { class: 'btn sec', type: 'button' }, 'Modo libre');
  tap(free, () => go('libre'));
  app.append(h('div', { style: { marginBottom: '14px' } }, free));
  const t1 = h('button', { class: 'tile', type: 'button' }, h('span', { class: 'big' }, String(st)), h('b', {}, st === 1 ? 'día seguido' : 'días seguidos'), h('span', {}, 'Tu racha'));
  const t2 = h('button', { class: 'tile', type: 'button' }, h('span', { html: ICON.chart, style: { width: '30px', height: '30px', color: 'var(--green)' } }), h('b', {}, 'Estadísticas'), h('span', {}, `Nivel de hoy: ${Math.floor(d.level)}`));
  tap(t1, () => go('estadisticas')); tap(t2, () => go('estadisticas'));
  app.append(h('div', { class: 'row' }, t1, t2));
}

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
function play(mode) {
  const s = settings();
  const d = day();
  if (mode === 'mission') {
    if (d.mission.done) { go('libre'); return; }
    if (!d.mission.plan) { d.mission.plan = missionPlan(s.missionLen); d.mission.ms = 0; saveDay(d); }
  }
  const started = Date.now();
  let session = { n: 0, s: 0 };
  let timerInt = null;
  leaveCurrent = () => { clearInterval(timerInt); addDuration(Date.now() - started, mode); };

  const exit = () => {
    const box = h('div', { class: 'in' }, h('h3', {}, '¿Quieres parar?'), h('p', { class: 'ex' }, 'Tu progreso queda guardado. Puedes continuar cuando quieras.'));
    const keep = h('button', { class: 'btn', type: 'button' }, 'Seguir jugando');
    const out = h('button', { class: 'btn ghost mt', type: 'button' }, mode === 'free' && session.n ? 'Terminar y ver resumen' : 'Salir al inicio');
    tap(keep, hideSheet);
    tap(out, () => { hideSheet(); if (mode === 'free' && session.n) freeSummary(); else go('inicio'); });
    box.append(keep, out);
    const sh = $('#sheet'); sh.innerHTML = ''; sh.append(box); sh.hidden = false;
  };

  function freeSummary() {
    const dd = day();
    if (leaveCurrent) { const f = leaveCurrent; leaveCurrent = null; f(); }
    app.innerHTML = '';
    app.append(h('div', { class: 'summary' }, h('div', { class: 'wordmark big' }, h('span', { class: 'nur' }, 'NUR'), h('span', { class: 'ia' }, 'iA')),
      h('h1', {}, 'Buen rato de entrenamiento'),
      h('div', { class: 'kpis' }, kpi(session.n, 'retos'), kpi(fmtPct(session.n ? session.s / session.n : 0), 'acierto medio'), kpi(Math.floor(dd.level), 'nivel alcanzado'))));
    const b = h('button', { class: 'btn', type: 'button' }, 'Volver al inicio'); tap(b, () => go('inicio'));
    app.append(b);
  }

  function missionSummary() {
    const dd = day();
    if (leaveCurrent) { const f = leaveCurrent; leaveCurrent = null; f(); }
    const res = dd.mission.results;
    const ok = res.filter((x) => x >= 0.6).length;
    app.innerHTML = '';
    app.append(h('div', { class: 'summary' },
      h('div', { class: 'wordmark big' }, h('span', { class: 'nur' }, 'NUR'), h('span', { class: 'ia' }, 'iA')),
      h('h1', {}, '¡Misión completada!'),
      h('p', { class: 'muted' }, `Racha: ${streak()} ${streak() === 1 ? 'día' : 'días'}`),
      h('div', { class: 'kpis' }, kpi(`${ok}/${res.length}`, 'retos bien'), kpi(fmtMin(dd.mission.ms || 0), 'de juego'), kpi(Math.floor(dd.level), 'nivel alcanzado'))));
    const b1 = h('button', { class: 'btn', type: 'button' }, 'Seguir en modo libre'); tap(b1, () => go('libre'));
    const b2 = h('button', { class: 'btn ghost mt', type: 'button' }, 'Volver al inicio'); tap(b2, () => go('inicio'));
    app.append(b1, b2);
  }

  function next() {
    const dd = day();
    if (mode === 'mission' && dd.mission.idx >= dd.mission.plan.length) {
      dd.mission.done = true; saveDay(dd); markMission(); missionSummary(); return;
    }
    const famWanted = mode === 'mission' ? dd.mission.plan[dd.mission.idx] : null;
    const ch = nextChallenge(dd, famWanted);
    noteChoice(dd, ch); saveDay(dd);
    app.innerHTML = '';
    const total = mode === 'mission' ? dd.mission.plan.length : 0;
    const progTxt = mode === 'mission' ? `${dd.mission.idx + 1} de ${total}` : `Reto ${session.n + 1}`;
    const timerEl = h('span', { class: 'chip', style: { background: 'var(--night-soft)', color: 'var(--night)' } }, '0:00');
    app.append(h('div', { class: 'playtop' }, iconBtn(ICON.close, 'Parar', exit, true), h('div', { class: 'prog' }, progTxt), s.showTimer ? timerEl : h('span', { class: 'chip' }, `Nivel ${Math.floor(dd.level)}`)));
    if (mode === 'mission') app.append(h('div', { class: 'pbar' }, h('i', { style: { width: (100 * dd.mission.idx / total) + '%' } })));
    const head = h('div', {}, h('div', { class: 'fam ' + ch.fam }, FAMS[ch.fam].name + (ch.theme ? ' · ' + THEMES[ch.theme].short : '')));
    const stage = h('div', { class: 'stage' });
    app.append(head, stage, h('div', { class: 'spacer' }));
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
      updateLevel(d2, score);
      if (mode === 'mission') { d2.mission.results.push(score); d2.mission.idx++; d2.mission.ms = (d2.mission.ms || 0) + ms; }
      else d2.free++;
      session.n++; session.s += score;
      saveDay(d2);
      feedback({ good: score >= 0.6, title: verdict(score), text: res.text, item: res.item }, next);
    };
    try { ch.ex.mount(stage, ch.spec, done, { C, lv: ch.lv }); }
    catch (e) { console.error(e); stage.innerHTML = ''; finished = true; setTimeout(next, 10); }
  }
  next();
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
  app.append(h('div', { class: 'kpis' }, kpi(st, st === 1 ? 'día seguido' : 'días seguidos'), kpi(active30, 'días activos (30 d)'), kpi(td.n, 'retos hoy')));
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
    settingRow('Tiempo para memorizar', 'Con «Sin límite» tú decides cuándo seguir.', seg([['auto', 'Auto'], ['libre', 'Sin límite']], s.memTime, (v) => upd((x) => (x.memTime = v)))),
    settingRow('Confirmar respuestas', 'Primero eliges y luego pulsas «Comprobar».', seg([[false, 'No'], [true, 'Sí']], s.confirm, (v) => upd((x) => (x.confirm = v)))),
    settingRow('Mostrar cronómetro', 'Solo informativo; nunca hay límite.', seg([[false, 'No'], [true, 'Sí']], s.showTimer, (v) => upd((x) => (x.showTimer = v)))),
    settingRow('Reducir animaciones', null, seg([[false, 'No'], [true, 'Sí']], s.reduceMotion, (v) => upd((x) => (x.reduceMotion = v)))),
    settingRow('Retos en la misión', null, seg([[8, '8'], [10, '10'], [12, '12']], s.missionLen, (v) => upd((x) => (x.missionLen = v)))),
  ));
  app.append(h('h2', { class: 'section' }, 'Frecuencia de los temas'));
  const lv = [[0, 'Nunca'], [1, 'Poco'], [2, 'Normal'], [3, 'Mucho']];
  app.append(h('div', { class: 'card' }, ...Object.entries(THEMES).map(([k, t]) => settingRow(t.name, null, seg(lv, s.themes[k], (v) => upd((x) => (x.themes[k] = v))), true))));
  app.append(h('h2', { class: 'section' }, 'Frecuencia de los ejercicios'));
  app.append(h('div', { class: 'card' }, ...Object.entries(FAMS).map(([k, t]) => settingRow(t.name, null, seg(lv, s.fams[k], (v) => upd((x) => { x.fams[k] = v; if (Object.values(x.fams).every((y) => y === 0)) x.fams.lang = 1; })), true))));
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
  const cr = h('button', { class: 'btn ghost mt', type: 'button' }, 'Créditos de las imágenes'); tap(cr, () => go('creditos'));
  app.append(h('div', { class: 'card' }, info, ub, prog, cr));
  // Acerca de
  app.append(h('h2', { class: 'section' }, 'Acerca de NUR iA'));
  const del = h('button', { class: 'btn ghost', type: 'button' }, 'Borrar estadísticas');
  let armed = false;
  tap(del, () => { if (!armed) { armed = true; del.textContent = 'Pulsa otra vez para borrar todo'; setTimeout(() => { armed = false; del.textContent = 'Borrar estadísticas'; }, 4000); return; } resetAll(); toast('Estadísticas borradas'); go('inicio'); });
  app.append(h('div', { class: 'card' },
    h('p', {}, 'NUR iA es un juego para ejercitar la atención, la memoria, el lenguaje, el razonamiento y la coordinación.'),
    h('p', { class: 'note' }, 'Es un juego, no una herramienta médica, y no sustituye ningún tratamiento. Las estadísticas se guardan solo en este móvil y no se envían a ningún sitio.'),
    del));
}

// ---------------- Créditos ----------------
async function credits() {
  app.append(h('div', { class: 'top' }, iconBtn(ICON.back, 'Volver', () => go('ajustes'), true)));
  app.append(h('h1', { class: 'pagetitle' }, 'Créditos de las imágenes'));
  app.append(h('p', { class: 'muted' }, 'Las imágenes proceden de Wikimedia Commons y son de dominio público o tienen licencias libres. Toca un título para ver su página original.'));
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
  window.addEventListener('hashchange', route);
  route();
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    try { await navigator.serviceWorker.register('sw.js'); } catch (e) {}
  }
  if (navigator.storage && navigator.storage.persist) { try { await navigator.storage.persist(); } catch (e) {} }
  prepareImages();
}
boot();
