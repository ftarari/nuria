// Artículo del día: tarjeta del inicio, lectura, preguntas sobre el texto y artículos anteriores.
// Los artículos se escriben en tools/data/articulos/ (ver tools/build_articulos.py). Cada uno tiene su día del año
// y no se puede leer antes de esa fecha; después se queda para siempre en «Artículos anteriores».
import { h, tap, img, options, markAnswer, toast, ICON } from './ui.js';
import { C, lazyPack } from './content.js';
import { get, set, THEMES, markArticle } from './store.js';
import { dayKey, shuffle, cap, MESES } from './util.js';
import { earnArticle, rewardBox, rain } from './monedas.js';
import { deal, coinRain, confetti } from './anim.js';
import { verImagen, conPellizco } from './ver-imagen.js';

// Lo que pone main.js: navegación y armazón de las pantallas
let go, layout, appbar, onBack;
export function initArticulos(deps) { ({ go, layout, appbar, onBack } = deps); }

// ---------------- Qué ha leído ----------------
// articulos = { hoy: { d, id }, leidos: { id: { pos, leido, r, n, fin, c } } }
//   hoy: artículo elegido para un día que no tiene el suyo · pos: párrafo por el que va · leido: llegó al final del texto
//   r: respuestas dadas, mientras no termina · n: aciertos la última vez · fin: día en que terminó · c: día en que ganó las monedas
const KEY = 'articulos';
function state() { const s = get(KEY, {}); return { hoy: s.hoy || null, leidos: s.leidos || {} }; }
const mark = (id) => state().leidos[id] || {};
function save(id, patch) { const s = state(); s.leidos[id] = { ...s.leidos[id], ...patch }; set(KEY, s); }

const released = () => { const k = dayKey(); return C.arts.filter((a) => a.f <= k); };
// Último día en que salió: vuelve cada año en la misma fecha
function lastDay(a) { const k = dayKey(), y = +k.slice(0, 4), d = `${y}-${a.d}`; return d <= k ? d : `${y - 1}-${a.d}`; }
const fecha = (md) => `${+md.slice(3)} de ${MESES[+md.slice(0, 2) - 1]}`;
const themeName = (a) => (THEMES[a.theme] ? THEMES[a.theme].short : cap(a.theme));

// El de la fecha de hoy. Si ese día no tiene, uno ya publicado: primero los que no ha terminado y después el que
// hace más tiempo que leyó. Se guarda la elección para que no cambie durante el día.
export function articleOfDay() {
  const arts = C.arts; if (!arts.length) return null;
  const k = dayKey();
  const own = arts.find((a) => a.d === k.slice(5) && a.f <= k);
  if (own) return own;
  const s = state();
  const chosen = s.hoy && s.hoy.d === k && arts.find((a) => a.id === s.hoy.id);
  if (chosen) return chosen;
  const pool = released(); if (!pool.length) pool.push(arts[0]);
  const fin = (a) => (s.leidos[a.id] || {}).fin || '';
  const a = pool.reduce((m, x) => (fin(x) < fin(m) ? x : m));
  set(KEY, { ...s, hoy: { d: k, id: a.id } });
  return a;
}

const LUPA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.2"/><path d="M15.2 15.2L20 20M10.5 8v5M8 10.5h5"/></svg>';
const picture = (a, lazy) => {
  const el = img({ img: a.img, orig: a.orig, label: a.title, alt: a.caption });
  if (lazy) el.loading = 'lazy';
  if (a.foco) el.style.objectPosition = a.foco;
  return el;
};
// En qué punto está cada artículo
function status(a) {
  const m = mark(a.id);
  if (m.r && m.r.length) return { t: `Vas por la pregunta ${m.r.length + 1}`, c: 'half' };
  if (m.fin) return { t: `Leído · ${m.n} de ${m.q} aciertos`, c: 'done' };
  if (m.leido) return { t: 'Te quedan las preguntas', c: 'half' };
  if (m.pos > 1) return { t: 'Sigue donde lo dejaste', c: 'half' };
  return { t: 'Lectura y preguntas', c: '' };
}
const statusEl = (a) => { const s = status(a); return h('span', { class: 'art-st ' + s.c }, s.c === 'done' ? h('i', { html: ICON.check }) : null, s.t); };

// ---------------- Tarjeta del inicio ----------------
export function articleCard() {
  const a = articleOfDay(); if (!a) return null;
  const open = h('button', { class: 'art-open', type: 'button', 'aria-label': `Artículo del día: ${a.title}. ${status(a).t}` },
    h('span', { class: 'art-pic' }, picture(a)),
    h('span', { class: 'art-txt' }, h('small', {}, 'Artículo del día'), h('b', {}, a.title), h('span', { class: 'art-meta' }, h('span', { class: 'chip' }, themeName(a)), statusEl(a))));
  tap(open, () => go('articulo'));
  const card = h('section', { class: 'art-card' }, open);
  if (released().length > 1) {
    const prev = h('button', { class: 'art-prev', type: 'button' }, 'Anteriores', h('i', { html: ICON.chev }));
    tap(prev, () => go('articulos'));
    card.append(prev);
  }
  return card;
}

// ---------------- Lectura y preguntas ----------------
// Sin id, el de hoy; con id, uno abierto desde «Artículos anteriores». Devuelve la limpieza al salir.
export function articleScreen(id) {
  const back = () => go(id ? 'articulos' : 'inicio');
  const a = id ? released().find((x) => x.id === id) : articleOfDay();
  const title = id ? 'Artículo' : 'Artículo del día';
  const bar = appbar({ title, sub: a ? `${themeName(a)} · ${fecha(id ? a.d : dayKey().slice(5))}` : '', back: () => leave() });
  const line = h('i'); bar.append(h('div', { class: 'art-line' }, line));
  const w = layout({ bar, cls: 'article' });
  const view = w.parentElement;
  let leave = back, stop = () => {};
  if (!a) { w.append(h('p', { class: 'center muted' }, 'Este artículo todavía no está disponible.')); return stop; }
  const setTitle = (t) => { bar.querySelector('h1').textContent = t; };

  // Aquí la imagen sale recortada: al tocarla, o al querer ampliarla con dos dedos, se ve entera y de cerca
  const pic = h('button', { class: 'art-fig', type: 'button', 'aria-label': 'Ver la imagen entera y ampliarla' }, picture(a), h('span', { class: 'art-lupa', html: LUPA }));
  const amplia = () => { const el = pic.querySelector('img'); return verImagen({ img: a.img, orig: a.orig, label: a.title, caption: a.caption }, { forma: el && el.naturalWidth ? el.naturalWidth / el.naturalHeight : 1 }); };
  tap(pic, amplia); conPellizco(pic, amplia);
  const text = h('div', { class: 'art-body' });
  const quiz = h('div', { class: 'art-quiz', hidden: true });
  const reader = h('article', { class: 'art' }, h('figure', {}, pic, h('figcaption', {}, a.caption)), h('h2', { class: 'art-title' }, a.title), h('p', { class: 'art-lead' }, a.lead), text);
  w.append(reader, quiz);
  // Botón fijo de abajo: solo cuando se vuelve al texto en mitad de las preguntas
  const toQuiz = h('button', { class: 'btn', type: 'button' }, 'Volver a la pregunta');
  const foot = h('div', { class: 'art-foot', hidden: true }, toQuiz);
  view.after(foot);

  load();
  return () => stop();

  async function load() {
    let t;
    try { t = (await lazyPack('articulos-' + a.d.slice(0, 2))).texts[a.id]; } catch (e) { console.warn(e); }
    if (!w.isConnected) return;
    text.innerHTML = '';
    if (!t) {
      const again = h('button', { class: 'btn sec mt', type: 'button' }, 'Volver a intentarlo');
      tap(again, load);
      text.append(h('p', { class: 'muted' }, 'No se ha podido descargar el texto. Comprueba la conexión a internet: solo hace falta la primera vez.'), again);
      return;
    }
    read(t);
  }

  function read(t) {
    const blocks = [], heads = [];
    for (const s of t.s) {
      const hd = h('h3', {}, s.t); heads.push(hd); blocks.push(hd); text.append(hd);
      for (const p of s.p) { const el = typeof p === 'string' ? h('p', {}, p) : h('blockquote', {}, p.q); blocks.push(el); text.append(el); }
    }
    const start = h('button', { class: 'btn', type: 'button' });
    const note = h('p', {});
    const ask = h('section', { class: 'art-ask' }, h('h3', {}, 'Preguntas sobre el texto'), note, start);
    reader.append(ask, sources(a, t));
    tap(start, openQuiz);
    function drawAsk() {
      const m = mark(a.id), k = m.r ? m.r.length : 0;
      note.textContent = m.fin && !k ? `La última vez acertaste ${m.n} de ${m.q}. Puedes repetirlas cuando quieras.`
        : 'Todas las respuestas están en lo que acabas de leer, y puedes volver a mirarlo siempre que quieras.';
      start.textContent = k ? `Seguir por la ${k + 1} de ${t.q.length}` : m.fin ? 'Repetir las preguntas' : 'Empezar las preguntas';
    }
    drawAsk();

    // Por dónde va: la línea de arriba y el párrafo, para seguir otro día en el mismo sitio
    let pos = 0, tm = null, quizOpen = false;
    const y = (el) => el.getBoundingClientRect().top - view.getBoundingClientRect().top + view.scrollTop;
    const keep = () => {
      if (quizOpen || !text.isConnected) return;
      const top = view.scrollTop + 8;
      let i = blocks.findIndex((b) => y(b) + b.offsetHeight > top); if (i < 0) i = blocks.length - 1;
      const end = y(ask) < view.scrollTop + view.clientHeight - 40;
      const m = mark(a.id);
      if ((i !== pos && i > 1) || (end && !m.leido)) save(a.id, { pos: i, ...(end ? { leido: 1 } : {}) });
      pos = i;
    };
    const onScroll = () => {
      if (!quizOpen) line.style.scale = `${Math.min(1, view.scrollTop / Math.max(1, y(ask) - view.clientHeight + 80))} 1`;
      clearTimeout(tm); tm = setTimeout(keep, 250);
    };
    view.addEventListener('scroll', onScroll, { passive: true });
    stop = () => { clearTimeout(tm); keep(); };
    const m0 = mark(a.id);
    if (m0.pos > 1 && !m0.fin) {
      pos = Math.min(m0.pos, blocks.length - 1);
      view.scrollTop = y(blocks[pos]) - 12;
      if (!m0.leido) toast('Sigues donde lo dejaste', 1700);
    }

    // Se pasa del texto a las preguntas y al revés sin perder el sitio de ninguno
    let readAt = 0;
    function openQuiz() { readAt = view.scrollTop; showQuiz(); question(); }
    function showQuiz() {
      quizOpen = true; reader.hidden = true; quiz.hidden = false; foot.hidden = true; view.scrollTop = 0;
      bar.classList.add('quiz'); leave = showText; onBack(showText);
    }
    // sec: apartado que hay que enseñar. Sin él, se vuelve al sitio donde estaba leyendo
    function showText(sec) {
      const s = Number.isInteger(sec);
      quizOpen = false; reader.hidden = false; quiz.hidden = true; foot.hidden = !s;
      bar.classList.remove('quiz'); setTitle(title); drawAsk();
      leave = s ? () => showQuiz() : back; onBack(s ? showQuiz : null);
      view.scrollTop = s ? y(heads[sec]) - 12 : readAt;
      if (s) { heads[sec].classList.remove('flash'); void heads[sec].offsetWidth; heads[sec].classList.add('flash'); }
    }
    tap(toQuiz, () => { showQuiz(); setTitle(quiz.dataset.t); });
    const name = (s) => { quiz.dataset.t = s; setTitle(s); };

    function question() {
      const r = mark(a.id).r || [], i = r.length, n = t.q.length;
      if (i >= n) { result(r); return; }
      const q = t.q[i], order = shuffle(q.o.map((_, j) => j));
      name(`Pregunta ${i + 1} de ${n}`);
      quiz.innerHTML = '';
      const segs = h('div', { class: 'pseg' }, t.q.map((_, j) => h('i', { class: j < i ? (r[j] === 0 ? 'on' : 'half') : j === i ? 'cur' : '' })));
      const box = h('div', { class: 'art-opts' });
      const look = h('button', { class: 'btn ghost', type: 'button' }, 'Buscarlo en el texto');
      tap(look, () => showText(q.s));
      const btns = h('div', { class: 'art-btns' }, look);
      quiz.append(segs, h('h2', {}, q.q), box, btns);
      view.scrollTop = 0;
      const o = options(box, order.map((j) => q.o[j]), (k, bs) => {
        const good = order[k] === 0;
        save(a.id, { r: [...r, order[k]] });
        markAnswer(bs, k, order.indexOf(0));
        segs.children[i].className = good ? 'on' : 'half';
        const next = h('button', { class: 'btn', type: 'button' }, i + 1 < n ? 'Siguiente pregunta' : 'Ver el resultado');
        tap(next, question);
        look.textContent = 'Verlo en el texto';
        const why = h('div', { class: 'art-why' + (good ? '' : ' bad'), role: 'status' }, h('b', {}, good ? '¡Eso es!' : 'No era esa.'), ' ', q.e);
        btns.before(why); btns.prepend(next);
        deal([why], { from: 'abajo' });
        requestAnimationFrame(() => btns.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
      });
      deal(o.btns, { step: 45 });
    }

    function result(r) {
      const n = r.filter((x) => x === 0).length, q = t.q.length, k = dayKey(), m = mark(a.id);
      // Las monedas se ganan una vez; cuando el artículo vuelve al año siguiente, otra
      const again = m.c && Date.parse(k) - Date.parse(m.c) < 300 * 864e5;
      const won = again ? null : earnArticle(n, q);
      markArticle(n, q);
      save(a.id, { r: undefined, n, q, fin: k, leido: 1, ...(again ? {} : { c: k }) });
      name('Resultado'); leave = back; onBack(null);
      quiz.innerHTML = '';
      const gain = won && h('div', { html: rewardBox(won) });
      const list = h('ol', { class: 'art-res' }, t.q.map((x, i) => h('li', { class: r[i] === 0 ? 'ok' : 'bad' }, h('span', { class: 'ic', html: r[i] === 0 ? ICON.check : ICON.dot }), h('div', {}, h('b', {}, x.q), h('span', {}, x.o[0])))));
      const home = h('button', { class: 'btn', type: 'button' }, 'Volver al inicio'), others = h('button', { class: 'btn ghost', type: 'button' }, 'Artículos anteriores');
      tap(home, () => go('inicio')); tap(others, () => go('articulos'));
      quiz.append(h('div', { class: 'art-end' }, h('h2', {}, n === q ? '¡Todas bien!' : n * 2 > q ? '¡Muy bien!' : 'Artículo terminado'), h('p', {}, `Has acertado ${n} de ${q}.`), gain), list,
        h('div', { class: 'art-btns' }, home, released().length > 1 ? others : null));
      view.scrollTop = 0;
      deal(list.children, { step: 60, delay: 150 });
      if (gain) coinRain(gain, rain(won));
      if (n === q) confetti();
    }
  }
}

// De dónde sale lo que cuenta el artículo, por si quiere leer más
function sources(a, t) {
  const link = (txt, url) => h('li', {}, h('a', { href: url, target: '_blank', rel: 'noopener' }, txt));
  return h('details', { class: 'art-src' }, h('summary', {}, 'Para saber más'), h('ul', {}, t.src.map(([txt, url]) => link(txt, url)),
    link('Autor y licencia de la imagen, en Wikimedia Commons', 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(a.file.replace(/ /g, '_')))));
}

// ---------------- Artículos anteriores ----------------
let theme = ''; // tema elegido en el filtro
export function archiveScreen() {
  const arts = released().map((a) => ({ a, k: lastDay(a) })).sort((x, y) => (x.k < y.k ? 1 : -1));
  const done = arts.filter(({ a }) => mark(a.id).fin).length;
  const w = layout({ bar: appbar({ title: 'Artículos', sub: arts.length ? `${done} de ${arts.length} leídos` : '', back: () => go('inicio') }), cls: 'archive' });
  if (!arts.length) { w.append(h('p', { class: 'center muted' }, 'Aquí se irán guardando los artículos de cada día.')); return; }
  const themes = [...new Set(arts.map(({ a }) => a.theme))];
  if (!themes.includes(theme)) theme = '';
  const list = h('div', { class: 'art-list' });
  if (themes.length > 1) {
    const strip = h('div', { class: 'segtabs', role: 'group', 'aria-label': 'Tema' });
    for (const th of ['', ...Object.keys(THEMES).filter((x) => themes.includes(x)), ...themes.filter((x) => !THEMES[x])]) {
      const b = h('button', { class: 'segtab', type: 'button', 'aria-selected': String(th === theme) }, th ? themeName({ theme: th }) : 'Todos');
      tap(b, () => { theme = th; strip.querySelectorAll('button').forEach((x) => x.setAttribute('aria-selected', String(x === b))); draw(); }, 80);
      strip.append(b);
    }
    w.append(strip);
  }
  w.append(list);
  draw();
  function draw() {
    list.innerHTML = '';
    let month = '', box = null;
    for (const { a, k } of arts) {
      if (theme && a.theme !== theme) continue;
      if (k.slice(0, 7) !== month) { month = k.slice(0, 7); box = h('div', { class: 'list' }); list.append(h('h3', { class: 'lhead' }, `${cap(MESES[+k.slice(5, 7) - 1])} de ${k.slice(0, 4)}`), box); }
      const b = h('button', { class: 'art-row', type: 'button' }, picture(a, true), h('span', {}, h('small', {}, `${+a.d.slice(3)} · ${themeName(a)}`), h('b', {}, a.title), statusEl(a)));
      tap(b, () => go('articulos/' + a.id));
      box.append(b);
    }
  }
}
