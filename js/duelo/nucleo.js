// Partidas a dos en el mismo móvil o contra un rival automático («El móvil»).
// Aquí está lo común a todos los juegos: preparar la partida, turnos, marcador, partida a medias y final.
// Cada juego (ver juegos.js) solo pone sus reglas, su tablero y cómo juega el rival en cada nivel.
// Nada de esto toca las estadísticas ni el nivel de los juegos en solitario: se guarda aparte, en «duelos».
import { h, tap, toast, openSheet, hideSheet, $ } from '../ui.js';
import { get, set, settings, saveSettings, recentSet, THEMES } from '../store.js';
import { exercise, gameThemes } from '../engine.js';
import { C } from '../content.js';
import { norm, weighted, rnd, esc } from '../util.js';
import { anim, pop, burst, confetti, countUp, clearFx, floatText, coinRain, still } from '../anim.js';
import { duelWorth, earnDuel, rewardBox, rain, coinsTxt, plusTxt } from '../monedas.js';
import { end as audioEnd, stopAll as audioStop } from '../sonido.js';
import { DUELS } from './juegos.js';
import { buttonsHelp, autoTheme as pieTema } from '../ayuda.js';
import { ficha } from '../mio.js';
import { CLOCK } from '../reloj.js';

export const RIVALES = ['Principiante', 'Aficionado', 'Veterano', 'Maestro', 'Leyenda'];
const IC = {
  dos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="8.2" r="3.2"/><path d="M2.6 19c.3-3.4 2.4-5.4 5.4-5.4s5.1 2 5.4 5.4"/><path d="M15.2 5.3a3.2 3.2 0 0 1 0 5.8M16.8 13.9c2.5.4 4.2 2.3 4.5 5.1"/></svg>',
  movil: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="6.5" y="2.8" width="11" height="18.4" rx="2.6"/><path d="M10 9.2v.8M14 9.2v.8M10 13.4c1.2 1 2.8 1 4 0"/></svg>',
};
export const DUEL_ICON = IC.dos;

// ---------------- Lo que se guarda ----------------
const all = () => ({ names: ['Nuria', 'Invitado'], lv: {}, opts: {}, tiempo: {}, dos: {}, bot: {}, last: {}, save: {}, ...get('duelos', {}) });
const change = (f) => { const x = all(); f(x); set('duelos', x); return x; };
const pairKey = (a, b) => [norm(a), norm(b)].sort().join('|');

export const hasDuel = (id) => !!DUELS[id] && !!exercise(id);
// Juegos que admiten dos jugadores, en el orden en que se enseñan
export const duelGames = () => { const s = settings(); return Object.keys(DUELS).filter((id) => exercise(id) && !s.off[id] && !(s.sound === false && exercise(id).sound)); };
export const duelDesc = (id) => DUELS[id].desc;

// Opciones guardadas de un juego (o las de fábrica)
function optsOf(id, mode) {
  const saved = all().opts[id] || {}, o = {};
  for (const x of DUELS[id].opts || []) {
    if (x.only && x.only !== mode) { o[x.key] = x.off; continue; }
    o[x.key] = x.values.some(([v]) => v === saved[x.key]) ? saved[x.key] : x.def;
  }
  o.tt = tiempoDe(id, mode);
  return o;
}
// ---------------- Tiempo por turno ----------------
// Entre dos personas viene puesto, para que las respuestas no se eternicen; contra el móvil, apagado hasta que se pida. Cada
// juego da sus tres duraciones (tiempo, en segundos) y lo que pasa al agotarse (fin); el que no las da no lo admite. En opts.tt
// va lo elegido, y 0 es sin límite. Es un reloj tranquilo: una barra que mengua, sin cifras, sin sonidos y sin quitar puntos
const tiempoDe = (id, mode) => {
  const l = DUELS[id].tiempo, v = (all().tiempo[mode] || {})[id];
  return !l ? 0 : v === 0 || l.includes(v) ? v : mode === 'dos' ? l[1] : 0;
};
const dura = (s) => { const m = Math.floor(s / 60); return !m ? `${s} segundos` : V(m, 'minuto', 'minutos') + (s % 60 ? ' y medio' : ''); };
const corto = (s) => [s >= 60 && Math.floor(s / 60) + ' min', s % 60 && (s % 60) + ' s'].filter(Boolean).join(' ');
const reglaTiempo = (id, vs, opts) => `${vs ? 'Tienes' : 'Hay'} <b>${dura(opts.tt)}</b> por turno: la barra bajo el nombre dice lo que queda. ${DUELS[id].fin({ vs, opts })}`;
const MARGEN = 3000; // lo que tarda en empezar a correr: el momento de pasarse el móvil o de ver qué ha jugado el rival
const GESTO = 5000; // si se agota con el dedo en la pantalla, se espera a que lo levante, pero no más que esto
const savedGame = (id, mode) => { const s = all().save[id]; return s && s.mode === mode && s.sv === (DUELS[id].sv || 1) && estanSusCosas(s.spec) ? s : null; };
// Si se ha borrado (o no venía en la copia) alguna foto o canción de «Lo mío» con la que se jugaba, la partida ya no se puede seguir
const estanSusCosas = (spec) => (JSON.stringify(spec || {}).match(/mio-[fc]-[a-z0-9]+/g) || []).every((x) => ficha(x));
const V = (n, one, many) => `${n} ${n === 1 ? one : many}`;

// Marcador acumulado, en una frase
function historyLine(id, mode, names, lv) {
  const d = all();
  if (mode === 'bot') {
    const r = ((d.bot[id] || {})[lv]);
    if (!r) return '';
    return `Contra este rival: ${V(r[0], 'ganada', 'ganadas')}, ${V(r[1], 'perdida', 'perdidas')}${r[2] ? ` y ${V(r[2], 'empate', 'empates')}` : ''}`;
  }
  const p = d.dos[pairKey(names[0], names[1])];
  if (!p || !p[id]) return '';
  const [a, b] = names.map((n) => p[id][norm(n)] || 0), t = p[id]['='] || 0;
  return `En este juego: ${names[0]} ${a}, ${names[1]} ${b}${t ? ` y ${V(t, 'empate', 'empates')}` : ''}`;
}

// ---------------- Las reglas ----------------
// Como en los juegos en solitario: salen solas antes de empezar hasta que se pulsa «Ocultar en adelante», y después quedan en
// el botón «?». Se recuerda en el mismo ajuste, con «duo:» delante del juego.
export const DUEL_HELP = Object.keys(DUELS).map((id) => 'duo:' + id);
const hidden = (id) => !!settings().noHelp['duo:' + id];
const hide = (id, v) => { const s = settings(); if (v) s.noHelp['duo:' + id] = 1; else delete s.noHelp['duo:' + id]; saveSettings(s); };
// then: lo que se hace al cerrarlas, cuando salen antes de empezar. Sin él es la consulta desde «?»
export function duelRules(ui, id, { mode, opts, theme }, then = null) {
  const ok = h('button', { class: 'btn', type: 'button', 'data-back': true }, then ? 'Empezar' : 'Entendido');
  tap(ok, () => { hideSheet(); if (then) then(); });
  const off = then ? h('button', { class: 'pillbtn', type: 'button' }, 'Ocultar en adelante') : null;
  if (off) tap(off, () => { hide(id, true); toast('Las instrucciones de este juego siguen en el botón «?».', 3200); hideSheet(); then(); });
  openSheet(h('div', { class: 'in du-rules', role: 'dialog', 'aria-label': 'Cómo se juega' }, h('div', { class: 'howhead' }, h('h3', {}, 'Cómo se juega'), off),
    h('ul', { class: 'howto' }, ...[...DUELS[id].rules({ vs: mode === 'bot', opts, theme: exercise(id).ambient ? null : theme }), ...(opts.tt ? [reglaTiempo(id, mode === 'bot', opts)] : [])].map((t) => h('li', { html: t }))), then ? null : buttonsHelp(id, true),
    then ? null : h('div', { class: 'list' }, ui.lrow({ title: 'Mostrar al empezar', toggle: { on: !hidden(id), change: (v) => hide(id, !v) } })), ok));
}

// ---------------- Antes de empezar ----------------
// Dibuja en «box» la preparación de la partida y devuelve una función que da la configuración elegida.
// ui.worth(texto) recibe lo que se puede ganar con lo que hay elegido
export function duelSetup(box, id, mode, ui, start) {
  const D = DUELS[id], d = all();
  const names = d.names.slice(), opts = optsOf(id, mode);
  let lv = d.lv[id] || d.lv['*'] || 2, theme = null;
  const vale = () => ui.worth(mode === 'bot' ? `Hasta ${coinsTxt(duelWorth(id, D.secs(opts), lv))}${plusTxt(id)}` : `${coinsTxt(duelWorth(id, D.secs(opts), null))}, gane quien gane${plusTxt(id).replace(' por variar', '')}`);
  vale();
  box.innerHTML = '';
  box.classList.toggle('largo', (D.opts || []).filter((o) => !o.only || o.only === mode).length > 2);
  const sv = savedGame(id, mode);
  if (sv) {
    const b = h('button', { class: 'du-resume', type: 'button' }, h('span', { class: 'lt' }, h('b', {}, 'Seguir la partida a medias'), h('small', {}, `${sv.names[0]} ${sv.score[0]} · ${mode === 'bot' ? 'El móvil' : sv.names[1]} ${sv.score[1]}`)), h('span', { class: 'chev', html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 5.5L16 12l-6.5 6.5"/></svg>' }));
    tap(b, () => start({ mode, resume: true }));
    box.append(b);
  }
  const hist = h('p', { class: 'du-hist' });
  const paintHist = () => { hist.textContent = historyLine(id, mode, names, lv); hist.hidden = !hist.textContent; };
  // Botones de los que solo uno está elegido
  const pickers = (cls, list, cur, onPick) => {
    const g = h('div', { class: cls, role: 'group', style: { '--n': list.length } });
    for (const [v, lab, sub] of list) {
      const b = h('button', { type: 'button', 'aria-pressed': String(v === cur) }, h('b', {}, lab), sub ? h('small', {}, sub) : null);
      tap(b, () => { for (const x of g.children) x.setAttribute('aria-pressed', String(x === b)); onPick(v); }, 60);
      g.append(b);
    }
    return g;
  };
  if (mode === 'dos') {
    const field = (i) => {
      const inp = h('input', { type: 'text', maxlength: '12', autocomplete: 'off', autocapitalize: 'words', spellcheck: 'false', enterkeyhint: 'done', 'aria-label': `Nombre del jugador ${i + 1}`, value: names[i] });
      inp.addEventListener('focus', () => inp.select());
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') inp.blur(); });
      inp.addEventListener('change', () => { names[i] = inp.value.trim() || ['Nuria', 'Invitado'][i]; if (norm(names[0]) === norm(names[1])) names[i] = names[i].slice(0, 10) + ' 2'; inp.value = names[i]; change((x) => { x.names = names.slice(); }); paintHist(); });
      return h('label', { class: 'du-name p' + i }, h('i'), inp);
    };
    box.append(h('h3', { class: 'section' }, 'Jugadores'), h('div', { class: 'du-names' }, field(0), field(1)), h('p', { class: 'du-note' }, 'Toca un nombre para cambiarlo. El móvil se va pasando.'));
  } else {
    const about = h('p', { class: 'du-about' });
    const say = () => { about.innerHTML = `<b>${RIVALES[lv - 1]}.</b> ${esc(D.rival[lv - 1])}`; };
    box.append(h('h3', { class: 'section' }, 'Dificultad del rival'), pickers('du-lv', [1, 2, 3, 4, 5].map((n) => [n, String(n)]), lv, (v) => { lv = v; change((x) => { x.lv[id] = v; x.lv['*'] = v; }); say(); pop(about, { from: .97, ms: 200 }); paintHist(); vale(); }), about);
    say();
  }
  for (const o of D.opts || []) {
    if (o.only && o.only !== mode) continue;
    box.append(h('h3', { class: 'section' }, o.title), pickers('du-opt', o.values, opts[o.key], (v) => { opts[o.key] = v; change((x) => { x.opts[id] = { ...(x.opts[id] || {}), [o.key]: v }; }); vale(); }));
  }
  const themes = gameThemes(id), filas = [];
  if (D.tiempo) {
    const lab = () => (opts.tt ? corto(opts.tt) : 'Sin límite');
    const r = ui.lrow({ svg: CLOCK, tone: 'night', title: 'Tiempo por turno', value: lab(), onTap: () => ui.choiceSheet('Tiempo por turno', D.fin({ vs: mode === 'bot', opts }), [...D.tiempo.map((t, i) => [t, dura(t), ['Para ir ligeros', 'Lo normal', 'Con calma'][i]]), [0, 'Sin límite', 'Cada turno, lo que haga falta']], opts.tt, (t) => { opts.tt = t; change((x) => { x.tiempo[mode] = { ...(x.tiempo[mode] || {}), [id]: t }; }); r.querySelector('.lv').textContent = lab(); }) });
    filas.push(r);
  }
  if (themes.length) {
    const lab = () => (theme ? THEMES[theme].short : 'Automática');
    const r = ui.lrow({ icon: 'temas', tone: 'gold', title: 'Temática', value: lab(), onTap: () => ui.choiceSheet('Temática', null, [[null, 'Automática', pieTema(id, exercise(id).themed === 'elegida')], ...[...themes].sort((a, b) => (b === 'mio') - (a === 'mio')).map((t) => [t, THEMES[t].name])], theme, (t) => { theme = t; r.querySelector('.lv').textContent = lab(); }) });
    filas.push(r);
  }
  if (filas.length) box.append(h('div', { class: 'list' }, ...filas));
  paintHist();
  box.append(hist);
  return () => { document.activeElement && document.activeElement.blur && document.activeElement.blur(); return { mode, lv, names: names.slice(), opts: { ...opts }, theme }; };
}

// ---------------- La partida ----------------
// Temas según los gustos de Ajustes, para repartir las palabras y para la temática automática
const gustos = (cands) => { const s = settings(), l = cands.filter((t) => s.themes[t] > 0); return (l.length ? l : cands).map((t) => [t, s.themes[t] || 1]); };
// Los juegos de palabras solo tienen temática si se elige; en Cuatro grupos da algo de color y no se dice; en los demás va cambiando
function autoTheme(id) {
  const ex = exercise(id);
  if (ex.themed === 'elegida' || !(ex.themed || ex.ambient)) return null;
  const c = gustos(ex.ambient ? C.themes() : gameThemes(id));
  return c.length ? weighted(c, ([, w]) => w)[0] : null;
}
const covered = () => { const sh = $('#sheet'); return !!sh && !sh.hidden && sh.classList.contains('modal'); };

// ui: { app, layout, closeBtn, lrow, go, setBack, options }
export function runDuel(ui, id, conf0) {
  let kill = () => {}, told = false; // en la revancha no se repiten las reglas
  const boot = (conf) => { kill(); kill = play(ui, id, { ...conf, told }, boot); told = true; };
  boot(conf0);
  return () => kill();
}

function play(ui, id, conf, again) {
  const D = DUELS[id], ex = exercise(id);
  let dead = false, over = false, cut = false, won = null, enc = null; // cut: terminada antes de tiempo, desde la ✕
  const sv = conf.resume ? savedGame(id, conf.mode) : null;
  const vs = conf.mode === 'bot';
  const lv = sv ? sv.lv : conf.lv, opts = sv ? sv.opts : conf.opts, names = sv ? sv.names : conf.names;
  const theme0 = sv ? sv.theme0 : conf.theme; // la elegida (null: automática)
  let theme = sv ? sv.theme : null, spec = sv ? sv.spec : null;
  for (let k = 0; k < 14 && !spec; k++) {
    theme = theme0 || autoTheme(id);
    try { spec = D.gen({ theme, mix: gustos(C.themes()), C, opts, lv, vs, recent: recentSet(), last: k > 9 }); } catch (e) { console.warn('duelo', id, e); }
  }
  const exit = () => {
    if (over) { hideSheet(); ui.back(); return; }
    const keep = h('button', { class: 'btn', type: 'button', 'data-back': true }, 'Seguir jugando');
    const later = h('button', { class: 'btn sec mt', type: 'button' }, 'Salir y seguirla otro día');
    const quit = h('button', { class: 'btn ghost mt', type: 'button' }, 'Terminar ahora');
    tap(keep, hideSheet);
    tap(later, () => { hideSheet(); ui.back(); });
    tap(quit, () => { hideSheet(); stop(); });
    openSheet(h('div', { class: 'in' }, h('h3', {}, '¿Quieres salir?'), h('p', { class: 'ex' }, 'Al salir, la partida queda guardada tal como está. Si la terminas ahora, se ve el resultado, pero no cuenta en el marcador ni da monedas.'), keep, later, quit));
  };
  const ayuda = h('button', { class: 'iconbtn helpbtn', type: 'button', 'aria-label': 'Cómo se juega' }, '?');
  tap(ayuda, () => duelRules(ui, id, { mode: conf.mode, opts, theme }));
  ui.app.innerHTML = '';
  hideSheet(); clearFx();
  const bar = h('header', { class: 'appbar play fam-' + ex.fam }, ui.closeBtn('Salir de la partida', exit),
    h('div', { class: 'bt' }, h('h1', {}, ex.name), h('div', { class: 'bs' }, (vs ? `Rival: ${RIVALES[lv - 1]}` : 'A dos') + (theme && !ex.ambient ? ' · ' + THEMES[theme].short : ''))), ayuda);
  const w = ui.layout({ bar, cls: 'play duel' });
  if (!spec) {
    ui.setBack(null);
    w.append(h('p', { class: 'muted' }, 'Este juego no está disponible ahora mismo. Prueba con otro.'));
    return () => {};
  }
  ui.setBack(exit);

  // ---- Marcador ----
  const P = [{ name: names[0], bot: false, score: sv ? sv.score[0] : 0 }, { name: vs ? 'El móvil' : names[1], bot: vs, score: sv ? sv.score[1] : 0 }];
  const first = sv ? sv.first : conf.first ?? firstFor(id, vs);
  let cur = sv ? sv.cur : first;
  const card = (p, i) => {
    const n = h('b', {}, String(p.score));
    const bar = opts.tt && !p.bot ? h('i') : null;
    const el = h('div', { class: 'du-p p' + i }, h('span', { class: 'du-n' }, p.bot ? h('i', { class: 'du-ic', html: IC.movil }) : null, h('span', {}, p.name)), n, h('span', { class: 'du-think' }, h('i'), h('i'), h('i')), bar ? h('span', { class: 'du-time', 'aria-hidden': 'true' }, bar) : null);
    return { el, n, bar };
  };
  const cards = P.map(card);
  const mid = h('div', { class: 'du-mid' });
  const say = h('div', { class: 'du-say', 'aria-live': 'polite' });
  const stage = h('div', { class: 'stage duel du-' + id });
  stage.append(h('div', { class: 'du-top' }, cards[0].el, mid, cards[1].el), say);
  w.append(stage);

  let api = null;
  const paint = () => cards.forEach((c, i) => { c.el.classList.toggle('on', i === cur && !over); c.el.classList.toggle('think', i === cur && !over && P[i].bot); });
  function flash(i) {
    if (vs || still()) return;
    const b = h('div', { class: 'du-flash p' + i, 'aria-hidden': 'true' }, h('span', {}, 'Turno de'), h('b', {}, P[i].name));
    stage.append(b);
    anim(b, [{ opacity: 0, scale: .9 }, { opacity: 1, scale: 1, offset: .16 }, { opacity: 1, scale: 1, offset: .76 }, { opacity: 0, scale: 1.03 }], { duration: 1150, fill: 'both' }).then(() => b.remove());
  }
  // Tiempo del turno. Solo corre mientras la persona puede jugar: ni con las animaciones, ni con una hoja encima, ni con la app
  // en segundo plano. Si pasan dos turnos sin que nadie toque la pantalla, es que se ha dejado el móvil: la partida se para
  const T = opts.tt * 1000 || 0, aviso = Math.min(15000, Math.max(5000, T / 5));
  let left = 0, corre = false, antes = 0, dedo = 0, tocado = false, quietos = 0;
  const pintaT = () => { const { el, bar } = cards[cur]; if (!bar) return; bar.style.transform = `scaleX(${Math.max(0, Math.min(1, left / T)).toFixed(4)})`; el.classList.toggle('fin', left < aviso); };
  function pausa() {
    quietos = 0; left = T; pintaT();
    const ok = h('button', { class: 'btn', type: 'button', 'data-back': true }, 'Seguir jugando');
    tap(ok, hideSheet);
    openSheet(h('div', { class: 'in' }, h('h3', {}, 'Partida en pausa'), h('p', { class: 'ex' }, `Hace un rato que nadie toca la pantalla. Al seguir, ${vs ? 'tienes' : P[cur].name + ' tiene'} otra vez todo el tiempo.`), ok));
  }
  function tic() {
    const t = performance.now(), dt = Math.min(t - antes, 1000);
    antes = t;
    if (!corre || dead || over || covered() || document.hidden || !api.espera()) return;
    if (left > 0) { left -= dt; pintaT(); }
    if (left > 0 || (dedo && t - dedo < GESTO)) return;
    if (tocado) quietos = 0; else if (++quietos > 1) { pausa(); return; }
    corre = false; api.agotado(cur);
  }
  const baja = () => { dedo = performance.now(); tocado = true; }, sube = () => { dedo = 0; };
  let reloj = 0;
  if (T) {
    reloj = setInterval(tic, 200);
    stage.addEventListener('pointerdown', baja, true);
    for (const e of ['pointerup', 'pointercancel']) window.addEventListener(e, sube, true);
  }

  const g = {
    vs, lv, opts, C, theme, P, first, stage,
    get cur() { return cur; },
    bot: (i) => P[i].bot,
    name: (i) => P[i].name,
    del: (i) => (P[i].bot ? 'del móvil' : 'de ' + P[i].name),
    card: (i) => cards[i].el,
    alive: () => !dead && !over,
    tarde: (i) => `Se acabó el tiempo de <b>${P[i].name}</b>.`,
    // Espera del juego: se detiene con una hoja abierta encima o con la app en segundo plano
    wait: (ms) => new Promise((res) => { const step = () => { if (dead || cut) return; if (covered() || document.hidden) { setTimeout(step, 200); return; } res(); }; setTimeout(step, ms); }),
    // Lo que tarda el rival en decidirse, para que se note que piensa
    think: (k = 1) => g.wait((still() ? 450 : 750 + rnd(650)) * k),
    say(html, cls = '') { say.innerHTML = html; say.className = 'du-say ' + cls; if (html) pop(say, { from: .98, ms: 180 }); },
    mid(txt, sub = '') { mid.innerHTML = `<b>${esc(txt)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}`; },
    add(i, pts, from = null) {
      if (!pts) return;
      P[i].score += pts;
      countUp(cards[i].n, P[i].score, { ms: 420 }); pop(cards[i].n, { to: 1.3 });
      if (from) floatText(from, (pts > 0 ? '+' : '−') + Math.abs(pts));
    },
    turn(i, quiet = false) {
      if (dead || over) return;
      if (T) { left = T + MARGEN; tocado = false; corre = !P[i].bot; }
      cur = i; paint();
      if (T) pintaT();
      if (api.state) change((x) => { x.save[id] = { sv: D.sv || 1, mode: conf.mode, lv, opts, names, theme, theme0, spec, first, cur, score: P.map((p) => p.score), st: api.state(), t: Date.now() }; });
      if (!quiet) flash(i);
      api.turn(i);
    },
    next(quiet) { g.turn(1 - cur, quiet); },
    shake(el) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); },
    finish(text = '') {
      if (over || dead) return;
      over = true; paint();
      const [a, b] = P.map((p) => p.score), win = a === b ? -1 : a > b ? 0 : 1;
      const n2 = P.map((p) => norm(p.name));
      change((x) => {
        delete x.save[id];
        x.last[(vs ? 'bot:' : 'dos:') + id] = first;
        if (vs) { const r = (x.bot[id] || (x.bot[id] = {}))[lv] || (x.bot[id][lv] = [0, 0, 0]); r[win === 0 ? 0 : win === 1 ? 1 : 2]++; }
        else { const p = x.dos[pairKey(P[0].name, P[1].name)] || (x.dos[pairKey(P[0].name, P[1].name)] = {}); const r = p[id] || (p[id] = {}); const k = win < 0 ? '=' : n2[win]; r[k] = (r[k] || 0) + 1; }
      });
      won = earnDuel({ id, secs: D.secs(opts), rival: vs ? lv : null, name: RIVALES[lv - 1], mine: P[0].score, other: P[1].score }); enc = ui.encargo ? ui.encargo(id, won.base > 0) : null; // por si lo había pedido un vecino del pueblo
      g.wait(700).then(() => endSheet(win, text));
    },
  };

  // Terminar antes de tiempo: se enseña el resultado, pero no se apunta ni da monedas
  function stop() {
    if (over || dead) return;
    over = cut = true; paint(); audioStop();
    change((x) => { delete x.save[id]; });
    won = { n: 0 };
    const [a, b] = P.map((p) => p.score);
    endSheet(a === b ? -1 : a > b ? 0 : 1, 'Terminada antes de tiempo: no cuenta en el marcador.');
  }
  function endSheet(win, text) {
    ui.setBack(exit);
    const good = win < 0 || !P[win].bot;
    const title = cut ? 'Partida terminada' : win < 0 ? '¡Empate!' : P[win].bot ? 'Esta vez gana el móvil' : vs ? '¡Has ganado!' : `¡Gana ${P[win].name}!`;
    const re = h('button', { class: 'btn', type: 'button' }, cut ? 'Empezar otra' : 'Revancha');
    const op = h('button', { class: 'btn ghost small', type: 'button' }, 'Opciones');
    const out = h('button', { class: 'btn ghost small', type: 'button', 'data-back': true }, ui.pueblo ? 'Volver al pueblo' : 'Otros juegos');
    // La hoja sale sola: durante un momento no atiende toques que iban al tablero
    const t0 = Date.now(), act = (b, f) => tap(b, () => { if (Date.now() - t0 > 500) f(); });
    act(re, () => { hideSheet(); again({ mode: conf.mode, lv, opts, names, theme: theme0, first: 1 - first }); });
    act(op, () => { hideSheet(); ui.options(vs ? 'bot' : 'dos'); });
    act(out, () => { hideSheet(); if (ui.pueblo) ui.back(); else ui.go('juegos'); });
    const res = h('div', { class: 'du-res' }, ...P.map((p, i) => h('div', { class: 'p' + i + (i === win ? ' win' : '') }, h('span', {}, p.name), h('b', {}, String(p.score)))));
    const line = cut ? null : historyLine(id, conf.mode, P.map((p) => p.name), lv);
    const box = h('div', { class: 'in du-end' + (good ? '' : ' bad'), role: 'dialog', 'aria-live': 'assertive' }, h('h3', {}, title), res,
      text ? h('div', { class: 'ex', html: text }) : null, line ? h('p', { class: 'du-hist' }, line) : null,
      won.n || (vs && !cut) ? h('div', { html: rewardBox(won) }) : null, enc ? h('div', { html: enc.html }) : null, re, h('div', { class: 'gbar' }, op, out));
    const view = stage.closest('.view');
    stage.style.flex = `0 0 ${stage.offsetHeight}px`;
    openSheet(box, { modal: false });
    if (view) { view.style.setProperty('--sheet', box.offsetHeight + 'px'); view.classList.add('has-sheet'); }
    if (won.n) coinRain(box.querySelector('.reward'), rain(won));
    if (good && !cut) { confetti(); if (win >= 0) burst(res.children[win], { n: 18, spread: 90, delay: 200 }); }
  }

  window.__duel = { id, g, spec, get api() { return api; }, get left() { return left; }, set left(ms) { left = ms; } }; // para las pruebas automáticas
  api = D.mount(stage, spec, g, sv ? sv.st : null);
  paint();
  const go = () => {
    if (dead) return;
    // Quien ya tenía ocultas las instrucciones no sabe que ahora hay tiempo: se dice una vez
    if (T && !all().dichoT) { if (hidden(id)) toast(`Ahora ${vs ? 'tu turno' : 'cada turno'} tiene tiempo: aquí, ${dura(opts.tt)}. Se cambia o se quita antes de empezar.`, 5200); change((x) => { x.dichoT = 1; }); }
    g.turn(cur, vs);
  };
  if (sv || conf.told || hidden(id)) go(); else duelRules(ui, id, { mode: conf.mode, opts, theme }, go);

  return () => { dead = true; clearInterval(reloj); for (const e of ['pointerup', 'pointercancel']) window.removeEventListener(e, sube, true); if (api && api.off) api.off(); audioStop(); audioEnd(); clearFx(); };
}

// Quién empieza: la primera vez, a suertes; después, quien no empezó la partida anterior
function firstFor(id, vs) { const l = all().last[(vs ? 'bot:' : 'dos:') + id]; return l == null ? rnd(2) : 1 - l; }
export { toast };
