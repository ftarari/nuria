// Palabra escondida a dos. Dos maneras: la misma palabra por turnos, o cada uno le pone una palabra al otro.
import { h, tap, fit } from '../ui.js';
import { shuffle, sample, pick, esc } from '../util.js';
import { drawWords, pools, catWords } from '../ex/vocab.js';
import { keyboard } from '../ex/palabras.js';
import { deal, pop, wave, burst } from '../anim.js';
import { UP, pts, isCommon, chance } from './comun.js';

const FILAS = 6, FILAS_RETO = 6, ACIERTO = 3;
const BOLSAS = [4, 4, 0, 3]; // corrientes, jerga, nombres propios (aquí no salen) y relacionadas: ver ex/vocab.js
const LAPSUS = [0.85, 0.55, 0.32, 0.08, 0]; // probabilidad de que el rival no tenga en cuenta cada pista

export function clues(guess, target) {
  const res = Array(target.length).fill('no'), left = {};
  for (let i = 0; i < target.length; i++) { if (guess[i] === target[i]) res[i] = 'ok'; else left[target[i]] = (left[target[i]] || 0) + 1; }
  for (let i = 0; i < target.length; i++) if (res[i] !== 'ok' && left[guess[i]] > 0) { res[i] = 'near'; left[guess[i]]--; }
  return res;
}
const same = (a, b) => a.every((x, i) => x === b[i]);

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
  desc: 'La misma, o cada uno pone una', sv: 1,
  rival: [
    'Prueba palabras corrientes y se olvida de casi todas las pistas.',
    'Se le escapan bastantes pistas.',
    'Se le escapa alguna pista. Usa palabras corrientes.',
    'Aprovecha casi todas las pistas y conoce todo el diccionario.',
    'No se le escapa ninguna pista y suele saber qué palabras salen.',
  ],
  rules: ({ opts, vs }) => (opts.modo === 'reto' && !vs ? [
    'Uno escribe una palabra <b>sin que el otro la vea</b> y le pasa el móvil para que la adivine.',
    `Hay ${FILAS_RETO} intentos. A la primera son ${FILAS_RETO} puntos, a la segunda ${FILAS_RETO - 1}, y así hasta 1.`,
    'Verde: la letra está en su sitio. Ocre: está en otro sitio. Gris: no está.',
    `Después cambiáis los papeles. Jugáis <b>${opts.r} ${opts.r === 1 ? 'palabra' : 'palabras'}</b> cada uno.`,
  ] : [
    'Los dos buscáis <b>la misma palabra</b>, probando una vez cada uno. Las pistas valen para los dos.',
    `Suma <b>1 punto</b> cada letra que pongas en su sitio por primera vez, y <b>${ACIERTO} más</b> quien complete la palabra.`,
    'Verde: la letra está en su sitio. Ocre: está en otro sitio. Gris: no está.',
    `Jugáis <b>${opts.r === 1 ? '2' : opts.r === 2 ? '4' : '6'} palabras</b>, y empieza cada vez uno.`,
  ]),
  secs: (o) => 180 * o.r,
  tiempo: [45, 90, 180],
  fin: ({ vs, opts }) => (opts.modo === 'reto' && !vs
    ? 'Al acabarse se envía la palabra, si está completa; si no, se pierde ese intento. Si se acaba al esconderla, la pone el móvil.'
    : 'Al acabarse se envía la palabra, si está completa; si no, pasa el turno.'),
  opts: [
    { key: 'modo', title: 'Cómo', only: 'dos', off: 'misma', def: 'misma', values: [['misma', 'La misma palabra', 'por turnos'], ['reto', 'Cada uno pone una', 'la adivina el otro']] },
    { key: 'r', title: 'Partida', def: 2, values: [[1, 'Corta', '2 palabras'], [2, 'Normal', '4 palabras'], [3, 'Larga', '6 palabras']] },
    { key: 'l', title: 'Letras', def: 5, values: [[5, '5'], [6, '6'], [7, '7']] },
  ],
  gen({ theme, mix, C, opts, recent, last }) {
    const dict = C.dict();
    if (dict.all.size < 5000) return null;
    if (opts.modo === 'reto') return { words: [] };
    const words = drawWords(C, { theme, mix }, opts.r * 2, (o) => o.w.length === opts.l && (last || !recent.has('es:' + o.w)), { share: BOLSAS });
    return words.length === opts.r * 2 ? { words: words.map(({ w, shown, d }) => ({ w, shown, d })) } : null;
  },
  mount(el, s, g, st0) {
    const L = g.opts.l, reto = g.opts.modo === 'reto', dict = g.C.dict(), R = g.opts.r * 2;
    // fase: 'prueba' (se adivina), 'pon' (se escribe la palabra para el otro) o 'pasa' (hay que pasar el móvil)
    const st = st0 || { k: 0, rows: [], fase: reto ? 'pon' : 'prueba', secret: null };
    const nRows = reto ? FILAS_RETO : FILAS;
    let cur = Array(L).fill(''), at = 0, on = false, cont = null, rows = [], nota = '';
    const target = () => (reto ? st.secret : s.words[st.k].w);
    const holder = h('div', { class: 'du-w-hold' });
    const kb = teclado((k) => { if (on && !g.bot(g.cur)) type(k); });
    const ok = h('button', { class: 'btn', type: 'button' }, 'Enviar');
    tap(ok, () => { if (cont) { const f = cont; cont = null; f(); return; } if (on && !g.bot(g.cur)) enter(); });
    el.append(holder, kb.el, ok);
    const row = () => rows[Math.min(st.rows.length, rows.length - 1)];
    const paint = () => { if (!rows.length) return; row().cells.forEach((c, i) => { c.textContent = cur[i] ? UP(cur[i]) : ''; c.classList.toggle('filled', !!cur[i]); c.classList.toggle('at', on && i === at); }); };
    const clear = () => { cur = Array(L).fill(''); at = 0; };
    function build(n) {
      const board = h('div', { class: 'wboard', style: { '--n': L } });
      rows = Array.from({ length: n }, () => {
        const r = h('div', { class: 'wrow' });
        const cells = Array.from({ length: L }, (_, i) => { const c = h('div', { class: 'wcell' }); c.addEventListener('click', () => { if (on && row().r === r && !g.bot(g.cur)) { at = i; paint(); } }); r.append(c); return c; });
        board.append(r); return { r, cells };
      });
      holder.innerHTML = ''; holder.append(fit(board, L / n, n === 1 ? 70 : 150, L * (n === 1 ? 60 : 56)));
      kb.reset();
      st.rows.forEach((x, k) => { const c = clues(x.w, target()); rows[k].cells.forEach((e, i) => { e.textContent = x.w ? UP(x.w[i]) : '·'; e.classList.add('rev', c[i]); if (x.w) kb.mark(x.w[i], c[i]); }); if (!reto) rows[k].r.classList.add('by', 'p' + x.p); });
      deal(rows.map((r) => r.r), { step: 40 });
    }
    // Se escribe en la casilla marcada; tocando otra casilla se cambia solo esa letra
    function type(k) {
      if (k === 'CLEAR') { clear(); paint(); return; }
      if (k === 'DEL') { if (!cur[at] && at > 0) at--; cur[at] = ''; paint(); return; }
      cur[at] = k; paint(); pop(row().cells[at], { ms: 170 });
      const next = [...cur.keys()].map((i) => (at + 1 + i) % L).find((i) => !cur[i]);
      at = next ?? Math.min(at + 1, L - 1); paint();
    }
    function enter() {
      const w = cur.join('');
      if (cur.some((x) => !x)) { g.say(`Faltan letras: la palabra tiene ${L}.`, 'warn'); return; }
      if (!dict.accepts(w)) { g.shake(row().r); g.say(`${UP(w)} no está en el diccionario del juego.`, 'warn'); return; }
      if (st.fase === 'pon') { esconde(w); return; }
      if (st.rows.some((x) => x.w === w)) { g.say(`${UP(w)} ya se ha probado.`, 'warn'); return; }
      submit(w);
    }
    function esconde(w, movil = false) { st.secret = w; st.movil = movil; st.fase = 'pasa'; st.rows = []; clear(); g.turn(1 - g.cur); }
    // Se acaba el tiempo: vale la palabra que esté completa. Si no, pasa el turno, se pierde el intento o la esconde el móvil
    function agotado(p) {
      const w = cur.join(''), vale = cur.every(Boolean) && dict.accepts(w) && !st.rows.some((x) => x.w === w);
      if (st.fase === 'pon') { esconde(vale ? w : pick(dict.common.filter((x) => x.length === L)), !vale); return; }
      if (vale) { submit(w); return; }
      on = false; clear();
      if (!reto) { paint(); st.last = g.tarde(p); g.next(); return; }
      const k = st.rows.length;
      st.rows.push({ w: '', p });
      rows[k].cells.forEach((e) => { e.classList.remove('at', 'filled'); e.textContent = '·'; e.classList.add('rev', 'no'); });
      if (st.rows.length === nRows) { over(false, `<b>${g.name(p)}</b>`, 0); return; }
      nota = g.tarde(p) + ' '; g.turn(p, true);
    }
    async function submit(w) {
      const p = g.cur, k = st.rows.length, t = target(), c = clues(w, t); on = false; kb.lock(true); ok.disabled = true;
      const had = new Set(st.rows.flatMap((x) => clues(x.w, t).map((v, i) => (v === 'ok' ? i : -1)).filter((i) => i >= 0)));
      const fresh = c.filter((v, i) => v === 'ok' && !had.has(i)).length, won = w === t;
      rows[k].cells.forEach((e, i) => { e.classList.remove('at'); e.textContent = UP(w[i]); setTimeout(() => e.classList.add('rev', c[i]), i * 110); });
      if (!reto) rows[k].r.classList.add('by', 'p' + p);
      await g.wait(L * 110 + 200);
      w.split('').forEach((ch, i) => kb.mark(ch, c[i]));
      st.rows.push({ w, p }); clear();
      const who = g.bot(p) ? 'El móvil' : `<b>${g.name(p)}</b>`;
      if (won) { wave(rows[k].cells, { up: 12 }); burst(rows[k].cells[Math.floor(L / 2)], { n: 18, spread: 90 }); }
      const gain = reto ? (won ? FILAS_RETO - k : 0) : fresh + (won ? ACIERTO : 0);
      g.add(p, gain, rows[k].cells[Math.floor(L / 2)]);
      if (won || st.rows.length === nRows) { over(won, who, gain); return; }
      if (reto) { g.turn(p, true); return; }
      st.last = `${who}: ${UP(w)}, ${gain ? pts(gain) : 'ningún punto'}.`;
      await g.wait(g.bot(p) ? 700 : 350); g.next();
    }
    async function over(won, who, gain) {
      const o = reto ? null : s.words[st.k], shown = UP(reto ? st.secret : o.shown);
      const txt = `${won ? `${who} la completa: <b>${esc(shown)}</b>, ${pts(gain)}.` : `Nadie la ha encontrado. Era <b>${esc(shown)}</b>.`.replace('Nadie la ha', reto ? 'No la ha' : 'Nadie la ha')}${o && o.d ? ` ${esc(o.d)}.` : ''}`;
      g.say(txt, 'big'); await g.wait(500);
      if (st.k + 1 >= R) { g.finish(txt); return; }
      ok.disabled = false; ok.textContent = 'Siguiente palabra';
      const guesser = g.cur;
      await new Promise((r) => { cont = r; });
      st.k++; st.rows = []; st.last = ''; clear();
      if (reto) { st.fase = 'pon'; st.secret = null; g.turn(guesser, true); } // quien adivinaba pone ahora la palabra
      else { build(nRows); g.turn((g.first + st.k) % 2); }
    }
    let app = null;
    const suelen = () => {
      if (!app) { const f = (o) => o.w.length === L; app = [...new Set((g.theme ? [g.theme] : g.C.themes()).flatMap((t) => pools(g.C, t, f).filter((_, i) => BOLSAS[i]).flat()).concat(g.theme ? [] : catWords(g.C, f)).map((o) => o.w))]; }
      return app;
    };
    function bot() {
      const t = target(), hist = st.rows.map((x) => [x.w, clues(x.w, t)]).filter(() => !chance(LAPSUS[g.lv - 1]));
      const used = new Set(st.rows.map((x) => x.w));
      const len = [...new Set([...dict.all, ...suelen()])].filter((w) => w.length === L && !used.has(w));
      let voc = g.lv >= 4 ? len : len.filter(isCommon);
      const cand = (v) => v.filter((w) => hist.every(([x, c]) => same(clues(x, w), c)));
      let l = cand(voc); if (!l.length) l = cand(len); if (!l.length) l = voc;
      // Entre las que encajan, los niveles altos prefieren las corrientes, que suelen ser la buena
      if (g.lv >= 4) { const c = l.filter(isCommon); if (c.length && (g.lv === 5 || chance(0.7))) l = c; }
      // Los dos mejores saben además, unas veces sí y otras no, qué palabras suelen esconderse en la app
      if (chance([0, 0, 0, 0.3, 0.8][g.lv - 1])) { const c = cand(suelen()); if (c.length) l = c; }
      if (g.lv < 5 || l.length < 3) return pick(l);
      const known = new Set(hist.flatMap(([, c]) => c.map((v, i) => (v === 'ok' ? i : -1)))), probe = sample(l, 80);
      let best = null;
      for (const w of sample(l, 60)) { let v = 0; for (const x of probe) { if (x === w) v += ACIERTO; for (let i = 0; i < L; i++) if (!known.has(i) && x[i] === w[i]) v++; } if (!best || v > best.v) best = { w, v }; }
      return best.w;
    }
    async function botTurn() {
      await g.think(1.3);
      const w = bot(); on = false;
      for (let i = 0; i < L; i++) { cur[i] = w[i]; paint(); pop(row().cells[i], { ms: 160 }); await g.wait(150); }
      await g.wait(300); submit(w);
    }
    if (st.fase !== 'pon') build(nRows);
    return {
      state: () => st,
      espera: () => on,
      agotado,
      turn(i) {
        g.mid(`${st.k + 1} de ${R}`, 'palabras');
        const machine = g.bot(i), other = 1 - i;
        cont = null; on = !machine; kb.lock(machine); ok.disabled = machine; ok.textContent = 'Enviar'; kb.el.hidden = false;
        el.classList.toggle('pon', st.fase === 'pon');
        if (st.fase === 'pon') {
          build(1); kb.reset(); ok.textContent = 'Esconderla';
          g.say(`<b>${g.name(i)}</b>, escribe una palabra de ${L} letras para ${g.name(other)}. ¡Que no la vea!`, 'big');
        } else if (st.fase === 'pasa') {
          on = false; kb.el.hidden = true;
          holder.innerHTML = ''; holder.append(h('div', { class: 'du-pass p' + i }, h('span', {}, 'Pásale el móvil a'), h('b', {}, g.name(i)), h('p', {}, st.movil ? `A ${g.name(other)} se le acabó el tiempo y la palabra, de ${L} letras, la ha puesto el móvil.` : `${g.name(other)} ya ha escondido una palabra de ${L} letras.`)));
          g.say(''); ok.textContent = `Soy ${g.name(i)}, empiezo`;
          cont = () => { st.fase = 'prueba'; clear(); build(nRows); g.turn(i, true); };
          return;
        } else if (reto) { g.say(`${nota}<b>${g.name(i)}</b>: intento ${st.rows.length + 1} de ${nRows}.`); nota = ''; }
        else g.say(`${st.last ? st.last + ' ' : ''}${machine ? 'Prueba el móvil.' : `Te toca, <b>${g.name(i)}</b>.`}`);
        paint();
        if (machine) botTurn();
      },
    };
  },
};
