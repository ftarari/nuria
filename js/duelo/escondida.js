// Palabra escondida entre varios. Dos maneras: la misma palabra por turnos, o cada uno le pone una al siguiente.
import { h, tap, fit } from '../ui.js';
import { sample, pick, esc, enEste } from '../util.js';
import { C } from '../content.js';
import { drawWords, pools, catWords } from '../ex/vocab.js';
import { keyboard } from '../ex/palabras.js';
import { deal, pop, wave, burst } from '../anim.js';
import { UP, pts, isCommon, abrev, chance, SITIOS, copia, nuevo, sigue, turno, jugadas, fin, marco, suyo, tarde, dura, tiembla, conPalabras, pasada } from './comun.js';

const FILAS = 6, ACIERTO = 3;
const BOLSAS = [4, 4, 0, 3]; // corrientes, jerga, nombres propios (aquí no salen) y relacionadas: ver ex/vocab.js
const LETRAS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="8" height="10" rx="2"/><rect x="13" y="7" width="8" height="10" rx="2"/><path d="M5.600 14.300 7 10.200l1.400 4.100M15.800 10.200v3.900h2.600"/></svg>'; // para su línea en la preparación
const LAPSUS = [0.85, 0.55, 0.32, 0.08, 0]; // probabilidad de que un vecino no tenga en cuenta cada pista

export function clues(guess, target) {
  const res = Array(target.length).fill('no'), left = {};
  for (let i = 0; i < target.length; i++) { if (guess[i] === target[i]) res[i] = 'ok'; else left[target[i]] = (left[target[i]] || 0) + 1; }
  for (let i = 0; i < target.length; i++) if (res[i] !== 'ok' && left[guess[i]] > 0) { res[i] = 'near'; left[guess[i]]--; }
  return res;
}
const same = (a, b) => a.every((x, i) => x === b[i]);

// ---------------- Reglas ----------------
// Fases: 'prueba' (se adivina) y 'pon' (se escribe la palabra para el siguiente)
// Jugadas: { t: 'pon', w, movil: 1 si la ha puesto el móvil } · { t: 'prueba', w } · { t: 'tarde' }, en la fase de adivinar
// e.last: lo último que ha pasado { i, t, w, v: puntos } y, si con eso acaba la palabra, otra: { w, por: quién la ha sacado o -1 }
const rondas = (e) => e.r * e.j.length;
const buena = (e) => (e.reto ? e.secreta : e.ws[e.k].w);
export const reglas = {
  id: 'escondida', sv: 2, turno, jugadas, fin,
  crea: ({ n, opts }) => nuevo(n, opts, { reto: opts.modo === 'reto', l: opts.l, r: opts.r, ws: opts.s.words, k: 0, rows: [], fase: opts.modo === 'reto' ? 'pon' : 'prueba', pone: null, secreta: null, last: null }),
  aplica(e0, j) {
    if (e0.fin || (j.w != null && j.w.length !== e0.l) || (j.t === 'pon') !== (e0.fase === 'pon')) return null;
    const e = copia(e0), i = e.t;
    if (j.t === 'pon') { e.secreta = j.w; e.movil = !!j.movil; e.pone = i; e.rows = []; e.fase = 'prueba'; e.last = { i, t: 'pon' }; e.t = sigue(e); return e; }
    const w = j.t === 'prueba' ? j.w : '', meta = buena(e), vistas = new Set(e.rows.flatMap((x) => (x.w ? clues(x.w, meta).map((v, q) => (v === 'ok' ? q : -1)) : []))), gana = w === meta;
    if (w && e.rows.some((x) => x.w === w)) return null;
    const v = !w ? 0 : e.reto ? (gana ? FILAS - e.rows.length : 0) : clues(w, meta).filter((x, q) => x === 'ok' && !vistas.has(q)).length + (gana ? ACIERTO : 0);
    e.pts[i] += v; e.last = { i, t: j.t, w, v };
    if (w || e.reto) e.rows.push({ w, i }); // quien agota el tiempo buscando la misma palabra solo pierde el turno
    if (!gana && e.rows.length < FILAS) { if (!e.reto) e.t = sigue(e); return e; }
    e.last.otra = { w: e.reto ? meta : e.ws[e.k].shown, d: e.reto ? null : e.ws[e.k].d, por: gana ? i : -1 };
    e.k++;
    if (e.k >= rondas(e)) { e.fin = true; return e; }
    e.rows = [];
    if (e.reto) { e.fase = 'pon'; e.secreta = null; } // quien adivinaba pone ahora la palabra
    else e.t = e.j[(e.j.indexOf(e.p1) + e.k) % e.j.length];
    return e;
  },
};

// ---------------- Cómo juega un vecino ----------------
const largas = (tema, L) => { const f = (o) => o.w.length === L; return [...new Set((tema ? [tema] : C.themes()).flatMap((t) => pools(C, t, f).filter((_, i) => BOLSAS[i]).flat()).concat(tema ? [] : catWords(C, f)).map((o) => o.w))]; };
let bolsa = null, bolsaDe = '';
const suelen = (e) => { const k = e.th + '/' + e.l; if (k !== bolsaDe) { bolsa = largas(e.th, e.l); bolsaDe = k; } return bolsa; }; // las que suelen esconderse en la app
const corriente = (L) => pick(C.dict().common.filter((x) => x.length === L && !abrev(x)));
function elige(e, lv) {
  const dict = C.dict(), L = e.l, t = buena(e), rows = e.rows.filter((x) => x.w), hist = rows.map((x) => [x.w, clues(x.w, t)]).filter(() => !chance(LAPSUS[lv - 1]));
  const used = new Set(rows.map((x) => x.w)), len = [...new Set([...dict.all, ...suelen(e)])].filter((w) => w.length === L && !used.has(w));
  const voc = lv >= 4 ? len : len.filter(isCommon), cand = (v) => v.filter((w) => !used.has(w) && hist.every(([x, c]) => same(clues(x, w), c)));
  let l = cand(voc); if (!l.length) l = cand(len); if (!l.length) l = voc;
  // Entre las que encajan, los niveles altos prefieren las corrientes, que suelen ser la buena
  if (lv >= 4) { const c = l.filter(isCommon); if (c.length && (lv === 5 || chance(0.7))) l = c; }
  // Los dos mejores saben además, unas veces sí y otras no, qué palabras suelen esconderse en la app
  if (chance([0, 0, 0, 0.3, 0.8][lv - 1])) { const c = cand(suelen(e)); if (c.length) l = c; }
  if (lv < 5 || l.length < 3) return pick(l);
  const known = new Set(hist.flatMap(([, c]) => c.map((v, i) => (v === 'ok' ? i : -1)))), probe = sample(l, 80);
  let best = null;
  for (const w of sample(l, 60)) { let v = 0; for (const x of probe) { if (x === w) v += ACIERTO; for (let i = 0; i < L; i++) if (!known.has(i) && x[i] === w[i]) v++; } if (!best || v > best.v) best = { w, v }; }
  return best.w;
}

// El teclado de siempre, que aquí además se apaga cuando no toca y se limpia entre palabras
function teclado(onKey) {
  const kb = keyboard(onKey);
  return {
    el: kb.el, mark: kb.mark,
    reset() { for (const k of Object.values(kb.keys)) { delete k.dataset.st; k.className = 'key'; } },
    lock(x) { kb.el.classList.toggle('off', x); },
  };
}

export const escondida = {
  reglas: { ...reglas, piensa: (e, lv) => (e.fase === 'pon' ? { t: 'pon', w: pick(suelen(e).filter((w) => isCommon(w) || lv >= 4)) || corriente(e.l) } : { t: 'prueba', w: elige(e, lv) }) },
  sitios: SITIOS, tema: true, tengo: conPalabras, calma: 2.6,
  rival: [
    'Prueba palabras corrientes y se olvida de casi todas las pistas.',
    'Se le escapan bastantes pistas.',
    'Se le escapa alguna pista. Usa palabras corrientes.',
    'Aprovecha casi todas las pistas y conoce todo el diccionario.',
    'No se le escapa ninguna pista y suele saber qué palabras salen.',
  ],
  como: ({ opts, juegan }) => (opts.modo === 'reto' ? [
    `Uno escribe una palabra <b>sin que nadie la vea</b> y ${juegan.length > 2 ? 'la adivina el siguiente' : 'la adivina el otro'}. Después, quien adivinaba pone una.`,
    `Hay ${FILAS} intentos. A la primera son ${FILAS} puntos, a la segunda ${FILAS - 1}, y así hasta 1.`,
    'Verde: la letra está en su sitio. Ocre: está en otro sitio. Gris: no está.',
    `Cada uno adivina <b>${opts.r} ${opts.r === 1 ? 'palabra' : 'palabras'}</b>.`,
  ] : [
    `${juegan.length > 2 ? 'Todos' : 'Los dos'} buscáis <b>la misma palabra</b>, probando una vez cada uno. Las pistas valen para todos.`,
    `Suma <b>1 punto</b> cada letra que pongas en su sitio por primera vez, y <b>${ACIERTO} más</b> quien complete la palabra.`,
    'Verde: la letra está en su sitio. Ocre: está en otro sitio. Gris: no está.',
    `Jugáis <b>${opts.r * juegan.length} palabras</b>, y empieza cada vez uno.`,
  ]),
  segundos: ({ opts, juegan }) => dura(180 * opts.r, juegan),
  tiempo: [45, 90, 180],
  alAgotar: ({ opts }) => (opts.modo === 'reto'
    ? enEste('Al acabarse se envía la palabra, si está completa; si no, se pierde ese intento. Si se acaba al esconderla, la pone el móvil.')
    : 'Al acabarse se envía la palabra, si está completa; si no, pasa el turno.'),
  opciones: [
    { key: 'modo', titulo: 'Cómo', def: 'misma', valores: [['misma', 'La misma palabra', 'por turnos'], ['reto', 'Cada uno pone una', 'la adivina el siguiente']] },
    { key: 'r', titulo: 'Partida', def: 2, valores: [[1, 'Corta', '1 cada uno'], [2, 'Normal', '2 cada uno'], [3, 'Larga', '3 cada uno']] },
    { key: 'l', titulo: 'Letras de cada palabra', def: 5, fila: LETRAS, valores: [[5, '5'], [6, '6'], [7, '7']] },
  ],
  prepara({ theme, mix, C, opts, recent, last, juegan }) {
    if (C.dict().all.size < 5000) return null;
    if (opts.modo === 'reto') return { words: [] };
    const n = opts.r * juegan.length, words = drawWords(C, { theme, mix }, n, (o) => o.w.length === opts.l && (last || !recent.has('es:' + o.w)), { share: BOLSAS });
    return words.length === n ? { words: words.map(({ w, shown, d }) => ({ w, shown, d })) } : null;
  },
  monta(el, e0, g) {
    const L = g.opts.l, reto = e0.reto, dict = C.dict(), M = marco(el, g, e0);
    let st = e0, cur = Array(L).fill(''), at = 0, on = false, tapada = false, rows = [], puesta = null; // puesta: qué palabra hay dibujada
    const holder = h('div', { class: 'du-w-hold' });
    const kb = teclado((k) => { if (on && !tapada) teclea(k); });
    const ok = h('button', { class: 'btn', type: 'button', disabled: true }, 'Enviar'), sig = pasada(g, ok);
    tap(ok, () => { if (sig.toca()) return; if (on && tapada) destapa(); else if (on) envia(); });
    el.append(holder, kb.el, ok);
    const row = () => rows[Math.min(st.rows.length, rows.length - 1)];
    const paint = () => { if (!rows.length) return; row().cells.forEach((c, i) => { c.textContent = cur[i] ? UP(cur[i]) : ''; c.classList.toggle('filled', !!cur[i]); c.classList.toggle('at', on && !tapada && i === at); }); };
    const clear = () => { cur = Array(L).fill(''); at = 0; };
    const revela = (r, x, meta) => { const c = x.w ? clues(x.w, meta) : Array(L).fill('no'); r.cells.forEach((q, i) => { q.classList.remove('at', 'filled'); q.textContent = x.w ? UP(x.w[i]) : '·'; q.classList.add('rev', c[i]); if (x.w) kb.mark(x.w[i], c[i]); }); firma(r, x.i); };
    const firma = (r, i) => { if (!reto) { r.r.classList.add('by'); r.r.style.setProperty('--pc', g.color(i).c); } };
    function build(e) {
      const n = e.fase === 'pon' ? 1 : FILAS, board = h('div', { class: 'wboard', style: { '--n': L } });
      puesta = e.k + e.fase; el.classList.toggle('pon', e.fase === 'pon');
      rows = Array.from({ length: n }, () => {
        const r = h('div', { class: 'wrow' });
        const cells = Array.from({ length: L }, (_, i) => { const c = h('div', { class: 'wcell' }); c.addEventListener('click', () => { if (on && !tapada && row().r === r) { at = i; paint(); } }); r.append(c); return c; });
        board.append(r); return { r, cells };
      });
      holder.replaceChildren(fit(board, L / n, n === 1 ? 70 : 150, L * (n === 1 ? 60 : 56)));
      kb.reset(); kb.el.hidden = false;
      e.rows.forEach((x, k) => revela(rows[k], x, buena(e)));
      deal(rows.map((r) => r.r), { step: 40 });
    }
    // Se escribe en la casilla marcada; tocando otra casilla se cambia solo esa letra
    function teclea(k) {
      if (k === 'CLEAR') { clear(); paint(); return; }
      if (k === 'DEL') { if (!cur[at] && at > 0) at--; cur[at] = ''; paint(); return; }
      cur[at] = k; paint(); pop(row().cells[at], { ms: 170 });
      const next = [...cur.keys()].map((i) => (at + 1 + i) % L).find((i) => !cur[i]);
      at = next ?? Math.min(at + 1, L - 1); paint();
    }
    function envia() {
      const w = cur.join('');
      if (cur.some((x) => !x)) { g.di(`Faltan letras: la palabra tiene ${L}.`, 'aviso'); return; }
      if (!dict.accepts(w)) { tiembla(row().r); g.di(`${UP(w)} no está en el diccionario del juego.`, 'aviso'); return; }
      if (st.fase === 'pon') { g.juega({ t: 'pon', w }); return; }
      if (st.rows.some((x) => x.w === w)) { g.di(`${UP(w)} ya se ha probado.`, 'aviso'); return; }
      g.juega({ t: 'prueba', w });
    }
    // Con dos personas en el mismo aparato, quien ha escrito la palabra tiene que pasárselo a la otra
    function tapa(i) {
      tapada = true; kb.el.hidden = true;
      holder.replaceChildren(h('div', { class: 'du-pass', style: { '--pc': g.color(i).c } }, h('span', {}, enEste('Pásale el móvil a')), h('b', {}, g.nombre(i)), h('p', {}, st.movil ? enEste(`A ${g.nombre(st.pone)} se le acabó el tiempo y la palabra, de ${L} letras, la ha puesto el móvil.`) : `${g.nombre(st.pone)} ya ha escondido una palabra de ${L} letras.`)));
      g.di(''); ok.textContent = `Soy ${g.nombre(i)}, empiezo`;
    }
    function destapa() { tapada = false; ok.textContent = 'Enviar'; build(st); paint(); dice(st.t, true); g.empieza(); }
    const ultimo = () => { const x = st.last; return !x || x.otra || x.t === 'pon' ? '' : x.t === 'tarde' ? tarde(g, x.i) : reto ? '' : `${suyo(g, x.i)}: ${UP(x.w)}, ${x.v ? pts(x.v) : 'ningún punto'}.`; };
    function dice(i, mio) {
      const de = reto && st.fase === 'pon' ? sigue(st, i) : null;
      if (de != null) g.di(mio ? `${suyo(g, i)}, escribe una palabra de ${L} letras para ${suyo(g, de)}.${g.solo == null && !g.bot(de) ? ' ¡Que no la vea!' : ''}` : `${suyo(g, i)} está pensando una palabra para ${suyo(g, de)}.`);
      else if (reto) { const x = ultimo(), quien = g.solo != null && mio ? 'Tu' : `${suyo(g, i)}:`; g.di(`${x ? x + ' ' : ''}${quien} intento ${st.rows.length + 1} de ${FILAS}.${st.rows.length ? '' : mio && g.solo != null ? ` La palabra es de ${suyo(g, st.pone)}.` : ''}`); }
      else M.toca(i, ultimo(), { mio });
    }
    const cuantas = () => { const n = rondas(st); M.queda(`${Math.min(n, st.k + 1)} de ${n}`, 'palabras', 'palabras'); };
    function empieza(i, est, mio) {
      if (!M.nuevo(i, est)) return;
      st = est; clear(); cuantas(); on = mio; tapada = false;
      if (puesta !== st.k + st.fase) build(st);
      kb.lock(!mio); ok.disabled = !mio; ok.textContent = st.fase === 'pon' && mio ? 'Esconderla' : 'Enviar';
      if (mio && reto && st.fase === 'prueba' && !st.rows.length && g.solo == null && !g.bot(st.pone)) { tapa(i); return; }
      dice(i, mio); paint();
      if (mio) g.empieza();
    }
    cuantas(); build(st);
    return {
      async pinta(antes, j, e) {
        const i = antes.t, mia = g.personas.includes(i), k = antes.rows.length, x = e.last; on = false; tapada = false; kb.lock(true); ok.disabled = true;
        if (j.t === 'pon') { st = e; clear(); if (!mia) { g.di(`${suyo(g, i)} ya ha escondido su palabra.`); await g.pausa(900); } else await g.pausa(200); return; }
        if (puesta !== antes.k + antes.fase) build(antes);
        const r = rows[k], medio = r.cells[Math.floor(L / 2)], meta = buena(antes);
        if (x.w) {
          if (!mia) for (let q = 0; q < L; q++) { r.cells[q].textContent = UP(x.w[q]); r.cells[q].classList.add('filled'); pop(r.cells[q], { ms: 160 }); await g.pausa(150); }
          if (!mia) await g.pausa(250);
          const c = clues(x.w, meta);
          r.cells.forEach((q, n) => { q.classList.remove('at'); q.textContent = UP(x.w[n]); setTimeout(() => q.classList.add('rev', c[n]), n * 110); });
          firma(r, i);
          await g.pausa(L * 110 + 200);
          c.forEach((v, n) => kb.mark(x.w[n], v));
          if (x.otra && x.otra.por >= 0) { wave(r.cells, { up: 12 }); burst(medio, { n: 18, spread: 90 }); }
        } else if (reto) revela(r, { w: '', i }, meta);
        st = e; clear(); M.puntos(e, i, medio);
        if (x.otra) {
          g.di(`${x.otra.por >= 0 ? `${suyo(g, i)} la completa: <b>${esc(UP(x.otra.w))}</b>, ${pts(x.v)}.` : `${reto ? 'No la ha encontrado' : 'Nadie la ha encontrado'}. Era <b>${esc(UP(x.otra.w))}</b>.`}${x.otra.d ? ` ${esc(x.otra.d)}.` : ''}`);
          await g.pausa(700);
          if (!e.fin) await sig.espera('Siguiente palabra');
          ok.disabled = true;
        } else { g.di(ultimo()); await g.pausa(mia ? 300 : 700); }
      },
      activa(i, est) { if (i == null) { M.nuevo(); on = false; kb.lock(true); ok.disabled = true; } else empieza(i, est, true); },
      mira: (i, est) => empieza(i, est, false),
      espera: () => on && !tapada,
      // Vale la palabra que esté completa. Si no, pasa el turno, se pierde el intento o la esconde el móvil
      agotado() {
        const w = cur.join(''), vale = cur.every(Boolean) && dict.accepts(w) && !st.rows.some((x) => x.w === w);
        if (st.fase === 'pon') return vale ? { t: 'pon', w } : { t: 'pon', w: corriente(L), movil: 1 };
        return vale ? { t: 'prueba', w } : { t: 'tarde' };
      },
      epilogo: () => (st.last && st.last.otra ? `La última palabra era <b>${esc(UP(st.last.otra.w))}</b>.${st.last.otra.d ? ` ${esc(st.last.otra.d)}.` : ''}` : ''),
    };
  },
};
