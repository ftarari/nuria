// Atril de letras y Letras vecinas por turnos: una palabra cada vez y un punto por letra.
import { h, tap, toast, fit } from '../ui.js';
import { shuffle } from '../util.js';
import { drawWords } from '../ex/vocab.js';
import { deal, flip, flyIn, ghostFly, pop, wave, burst, trail, touch } from '../anim.js';
import { exercise } from '../engine.js';
import { UP, pts, gbar, gbtn, borrar, botWord, wordLists } from './comun.js';

const TIEMPO = [30, 60, 120], FIN = () => 'Al acabarse se envía la palabra que haya formada, si vale; si no, pasa el turno.';
const MIN = 3, TODAS = 5, ESCONDIDA = 5; // letras como mínimo y premios
const VECES = 3; // palabras de cada uno con las mismas letras, en el Atril
const RIVAL = [
  'Palabras cortas y corrientes, de tres o cuatro letras.',
  'Palabras corrientes, de cinco letras como mucho.',
  'Conoce las palabras de uso común y suele elegir bien.',
  'Conoce todo el diccionario y casi siempre encuentra una larga.',
  'Encuentra siempre la palabra que más puntos da.',
];

// Turno de escribir una palabra. board: { word(), clear(), lock(on), write(w) } (write: el rival la forma pieza a pieza)
function wordTurn(g, st, board, { value, can, star = () => false, lists, candidates, after }) {
  const who = (p) => (g.bot(p) ? 'El móvil' : `<b>${g.name(p)}</b>`);
  let busy = true;
  async function score(p, w) {
    busy = true; board.lock(true);
    const v = value(w), s = star(w);
    st.found.push([p, w]);
    board.fly(lists.add(p, w, s));
    g.add(p, v, board.box);
    st.last = `${who(p)}: ${UP(w)}, ${pts(v)}${s ? ' con el premio' : ''}.`;
    if (s) burst(board.box, { n: 18, spread: 90 });
    g.say(st.last);
    await g.wait(g.bot(p) ? 1000 : 700);
    board.clear(); after(p);
  }
  return {
    accept() {
      if (busy || g.bot(g.cur)) return;
      const w = board.word();
      if (!w) { g.say('Primero forma una palabra.', 'warn'); return; }
      if (w.length < MIN) { g.say(`Tiene que tener al menos ${MIN} letras.`, 'warn'); return; }
      if (st.found.some((x) => x[1] === w)) { g.say(`${UP(w)} ya ha salido. Busca otra.`, 'warn'); board.clear(); return; }
      if (!can(w)) { g.shake(board.box); g.say(`${UP(w)} no está en el diccionario del juego. Prueba otra.`, 'warn'); return; }
      score(g.cur, w);
    },
    async pass(tarde = false) {
      if (busy) return;
      const p = g.cur; busy = true; board.clear(); board.lock(true);
      st.last = tarde ? g.tarde(p) : `${g.bot(p) ? 'El móvil no encuentra ninguna y' : who(p)} pasa.`; g.say(st.last);
      await g.wait(500); after(p);
    },
    espera: () => !busy,
    // Se acaba el tiempo: vale la palabra que haya formada
    agotado(p) {
      const w = board.word();
      if (w.length >= MIN && !st.found.some((x) => x[1] === w) && can(w)) score(p, w); else this.pass(true);
    },
    async start(p) {
      busy = g.bot(p); board.clear(); board.lock(busy);
      g.say(`${st.last ? st.last + ' ' : ''}${g.bot(p) ? 'Piensa el móvil.' : `Te toca, <b>${g.name(p)}</b>.`}`);
      if (!g.bot(p)) return;
      await g.think(1.4);
      const l = candidates().filter((w) => !st.found.some((x) => x[1] === w));
      const w = botWord(l, g.lv, value);
      if (!w) { busy = false; this.pass(); return; }
      await board.write(w); await g.wait(450);
      score(p, w);
    },
    stop() { busy = true; board.lock(true); },
  };
}

// ---------------- Atril de letras ----------------
const fitsIn = (w, letters) => { const c = {}; for (const ch of letters) c[ch] = (c[ch] || 0) + 1; for (const ch of w) if (!c[ch]--) return false; return true; };
const subWords = (letters, dict) => { const o = []; for (const w of dict.all) if (w.length >= MIN && w.length <= letters.length && fitsIn(w, letters)) o.push(w); return o; };
export const atril = {
  desc: 'Mismas letras, palabras distintas', rival: RIVAL,
  rules: ({ opts }) => [
    `Los dos jugáis con <b>las mismas letras</b>. Por turnos, formad una palabra de ${MIN} letras o más.`,
    `Cada letra vale <b>1 punto</b>. Si la palabra usa todas las fichas, <b>${TODAS} puntos más</b>.`,
    'No se puede repetir una palabra que ya haya salido.',
    `Con cada atril jugáis ${VECES} palabras cada uno, y hay <b>${opts.r} atriles</b>.`,
  ],
  secs: (o) => 100 * o.r, tiempo: TIEMPO, fin: FIN,
  opts: [{ key: 'r', title: 'Partida', def: 3, values: [[2, 'Corta', '2 atriles'], [3, 'Normal', '3 atriles'], [5, 'Larga', '5 atriles']] }],
  gen({ theme, mix, C, opts, recent }) {
    const dict = C.dict();
    if (dict.all.size < 5000) return null;
    const common = new Set(dict.common), racks = [], ok = (w) => w.length >= 7 && w.length <= 8;
    // Las fichas salen de una palabra de la temática elegida o, en automático, de cualquier parte
    const mine = drawWords(C, { theme, mix }, 40, (o) => ok(o.w) && !recent.has('at:' + o.w), { share: [4, 4, 0, 4] });
    const rest = theme ? [] : shuffle(dict.common.filter(ok)).slice(0, 40).map((w) => ({ w, shown: w }));
    for (const o of [...mine, ...rest]) {
      if (racks.length === opts.r) break;
      if (racks.some((r) => r.seed === o.w)) continue;
      if (subWords(o.w, dict).filter((w) => common.has(w)).length < 10) continue;
      let l = shuffle([...o.w]); if (l.join('') === o.w) l = l.reverse();
      racks.push({ letters: l, seed: o.w, shown: o.shown });
    }
    return racks.length === opts.r ? { racks } : null;
  },
  mount(el, s, g, st0) {
    const st = st0 || { r: 0, n: 0, found: [] };
    const dict = g.C.dict();
    let R = null, letters = [], ids = [], picked = [], cont = null;
    const box = h('div', { class: 'atril-cur', 'data-ph': 'Toca las fichas' }), rack = h('div', { class: 'rack' });
    const lists = wordLists();
    const tileOf = (b, id) => [...b.children].find((x) => x.dataset.k === String(id));
    const human = () => !g.bot(g.cur) && !cont && !locked;
    let locked = true;
    const draw = () => {
      rack.innerHTML = ''; box.innerHTML = '';
      letters.forEach((ch, i) => { const b = h('button', { class: 'ltile' + (picked.includes(i) ? ' used' : ''), type: 'button', 'data-k': ids[i] }, UP(ch)); tap(b, () => { if (human()) put(i); }, 60); rack.append(b); });
      picked.forEach((i, k) => { const b = h('button', { class: 'ltile small', type: 'button', 'data-k': ids[i] }, UP(letters[i])); tap(b, () => { if (!human()) return; const from = b.getBoundingClientRect(); flip(() => box.children, () => { picked.splice(k, 1); draw(); }, { enter: false, ms: 200 }); flyIn(tileOf(rack, ids[i]), from); }, 60); box.append(b); });
    };
    const put = (i) => { if (picked.includes(i)) return; const from = tileOf(rack, ids[i]).getBoundingClientRect(); flip(() => box.children, () => { picked.push(i); draw(); }, { enter: false, ms: 200 }); flyIn(tileOf(box, ids[i]), from); touch(); };
    const board = {
      box, word: () => picked.map((i) => letters[i]).join(''),
      clear() { if (picked.length) { picked = []; draw(); } },
      lock(x) { locked = x; ok.disabled = x; pass.disabled = x; del.disabled = x; },
      fly(chip) { [...box.children].forEach((t, k) => ghostFly(t, chip, { delay: k * 28, scale: .45, fade: true, arc: 14 })); },
      async write(w) { for (const ch of w) { put(letters.findIndex((x, i) => x === ch && !picked.includes(i))); await g.wait(210); } },
    };
    const ok = h('button', { class: 'btn', type: 'button' }, 'Enviar');
    tap(ok, () => { if (cont) cont(); else W.accept(); });
    const pass = gbtn('Pasar', () => { if (human()) W.pass(); }, 'ghost', 'pasar');
    // Devuelve al atril las fichas usadas desde la número k
    const giveBack = (k) => {
      if (!human()) return;
      const from = picked.slice(k).map((i) => [ids[i], tileOf(box, ids[i]).getBoundingClientRect()]);
      picked = picked.slice(0, k); draw(); from.forEach(([id, r], j) => flyIn(tileOf(rack, id), r, { delay: j * 20 }));
    };
    const del = borrar(() => giveBack(Math.max(0, picked.length - 1)), () => giveBack(0));
    const mix = gbtn('Mezclar', () => flip(() => rack.children, () => { const p = shuffle(letters.map((_, i) => i)), was = picked.map((i) => ids[i]); letters = p.map((i) => letters[i]); ids = p.map((i) => ids[i]); picked = was.map((id) => ids.indexOf(id)); draw(); }, { ms: 380, step: 18 }), 'ghost', 'mezclar');
    const value = (w) => w.length + (w.length === letters.length ? TODAS : 0);
    let words = null;
    const load = () => { R = s.racks[st.r]; letters = R.letters.slice(); ids = letters.map((_, i) => i); picked = []; words = null; lists.clear(); st.found.forEach(([p, w]) => lists.add(p, w, w.length === letters.length, true)); draw(); };
    const W = wordTurn(g, st, board, {
      lists, value, star: (w) => w.length === letters.length, can: (w) => dict.accepts(w) || w === R.seed,
      candidates: () => words || (words = subWords(letters, dict)),
      async after() {
        st.n++;
        if (st.n < VECES * 2) { g.next(); return; }
        const got = st.found.some((x) => x[1] === R.seed);
        const txt = got ? '' : `Con todas las fichas se podía formar <b>${UP(R.shown)}</b>.`;
        if (st.r + 1 >= s.racks.length) { g.finish(txt); return; }
        g.say(`Atril ${st.r + 1} terminado. ${txt}`);
        ok.disabled = false; ok.textContent = 'Siguientes letras';
        await new Promise((r) => { cont = r; }); cont = null;
        ok.textContent = 'Enviar';
        st.r++; st.n = 0; st.found = []; st.last = ''; load(); deal(rack.children, { from: 'arriba', step: 45 });
        g.turn((g.first + st.r) % 2);
      },
    });
    el.append(lists.el, h('div', { class: 'grow' }), box, rack, h('div', { class: 'grow' }), ok, gbar(del, mix, pass));
    load(); deal(rack.children, { from: 'arriba', step: 45 });
    return { state: () => st, espera: W.espera, agotado: (i) => W.agotado(i), turn(i) { g.mid(`${st.r + 1} de ${s.racks.length}`, 'atriles'); W.start(i); } };
  },
};

// ---------------- Letras vecinas ----------------
function findPath(grid, n, w) {
  const adj = (a, b) => Math.abs(Math.floor(a / n) - Math.floor(b / n)) <= 1 && Math.abs((a % n) - (b % n)) <= 1;
  const go = (path) => { if (path.length === w.length) return path; for (let q = 0; q < n * n; q++) if (grid[q] === w[path.length] && !path.includes(q) && (!path.length || adj(path[path.length - 1], q))) { const r = go([...path, q]); if (r) return r; } return null; };
  return go([]);
}
export const vecinas = {
  desc: 'Una palabra por turno', rival: RIVAL,
  rules: ({ opts }) => [
    'Por turnos, forma una palabra con <b>letras que se toquen</b>, también en diagonal. Toca las letras o arrastra el dedo.',
    `Cada letra vale <b>1 punto</b>, con ${MIN} letras como mínimo. No se puede repetir una palabra.`,
    `Hay un extra, la <b>palabra escondida</b>: quien la encuentre suma ${ESCONDIDA} puntos más.`,
    `Jugáis <b>${opts.t} palabras</b> cada uno.`,
  ],
  secs: (o) => 44 * o.t, tiempo: TIEMPO, fin: FIN,
  opts: [{ key: 't', title: 'Partida', def: 7, values: [[4, 'Corta', '4 palabras cada uno'], [7, 'Normal', '7 palabras cada uno'], [10, 'Larga', '10 palabras cada uno']] }],
  gen({ theme, mix, C, opts, recent }) {
    const x = exercise('vecinas').gen({ lv: 6, theme, mix, C, recent, s: {} });
    if (!x || (theme ? x.words : x.nice).length < opts.t * 2 + 4) return null;
    return { n: x.n, grid: x.grid, words: x.words, planted: x.planted, shown: x.plantedShown, hint: x.hint };
  },
  mount(el, s, g, st0) {
    const st = st0 || { n: 0, found: [] };
    const n = s.n, dict = g.C.dict();
    let path = [], locked = true, drag = null;
    const box = h('div', { class: 'vec-cur' });
    const grid = h('div', { class: 'vgrid', style: { gridTemplateColumns: `repeat(${n},minmax(0,1fr))` } });
    const lists = wordLists();
    const adj = (a, b) => Math.abs(Math.floor(a / n) - Math.floor(b / n)) <= 1 && Math.abs((a % n) - (b % n)) <= 1;
    const word = () => path.map((p) => s.grid[p]).join('');
    const cells = s.grid.map((ch, p) => {
      const b = h('button', { class: 'vcell', type: 'button' }, h('span', {}, UP(ch)));
      tap(b, () => {
        if (locked || g.bot(g.cur)) return;
        const k = path.indexOf(p);
        if (k >= 0) path = path.slice(0, k); else if (path.length && !adj(path[path.length - 1], p)) path = [p]; else { path.push(p); pop(b, { to: 1.08, ms: 170 }); }
        draw();
      }, 60);
      grid.append(b); return b;
    });
    const rope = trail(grid);
    const draw = () => {
      rope.set(path.map((p) => cells[p]), 9);
      cells.forEach((c, p) => { const k = path.indexOf(p); c.classList.toggle('on', k >= 0); c.classList.toggle('last', k === path.length - 1 && k >= 0); });
      box.textContent = path.length ? UP(word()) : ' ';
    };
    const cellAt = (e) => { const t = document.elementFromPoint(e.clientX, e.clientY), c = t && t.closest('.vcell'); if (!c || !grid.contains(c)) return -1; const r = c.getBoundingClientRect(); return Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) < r.width * .46 ? cells.indexOf(c) : -1; };
    grid.addEventListener('pointerdown', (e) => { drag = locked || g.bot(g.cur) ? null : { from: cellAt(e), on: false }; if (grid.hasPointerCapture && grid.hasPointerCapture(e.pointerId)) grid.releasePointerCapture(e.pointerId); });
    grid.addEventListener('pointermove', (e) => {
      if (!drag || drag.from < 0 || locked) return;
      const p = cellAt(e); if (p < 0 || (!drag.on && p === drag.from)) return;
      if (!drag.on) { drag.on = true; path = [drag.from]; }
      const last = path[path.length - 1]; if (p === last) return;
      if (path.length > 1 && p === path[path.length - 2]) path.pop();
      else if (!path.includes(p) && adj(last, p)) { path.push(p); pop(cells[p], { to: 1.08, ms: 160 }); touch(); } else return;
      draw();
    });
    // Al soltar no se da por buena: aquí cada palabra gasta el turno, así que se confirma con «Enviar»
    grid.addEventListener('pointerup', () => { drag = null; }); grid.addEventListener('pointercancel', () => { drag = null; });
    const board = {
      box, word, clear() { path = []; draw(); },
      lock(x) { locked = x; ok.disabled = x; pass.disabled = x; del.disabled = x; },
      fly(chip) { wave(path.map((p) => cells[p]), { step: 40 }); path.forEach((p, k) => ghostFly(cells[p], chip, { delay: k * 30, scale: .3, fade: true, ms: 380 })); },
      async write(w) { for (const p of findPath(s.grid, n, w)) { path.push(p); draw(); pop(cells[p], { to: 1.08, ms: 170 }); await g.wait(230); } },
    };
    const ok = gbtn('Enviar', () => W.accept(), 'main');
    const pass = gbtn('Pasar', () => { if (!locked) W.pass(); }, 'ghost', 'pasar');
    const del = borrar(() => { if (!locked) { path.pop(); draw(); } }, () => { if (!locked) board.clear(); });
    const extra = h('b', {}, `Extra de ${ESCONDIDA} puntos: palabra escondida`);
    const hint = s.planted ? h('div', { class: 'hint extra du-hint' }, extra, `${s.planted.length} letras${s.hint ? `. Pista: ${s.hint}` : ''}`) : null;
    const isStar = (w) => w === s.planted;
    const done = () => { if (hint && st.found.some((x) => isStar(x[1]))) { hint.classList.add('done'); extra.textContent = `Extra conseguido: ${UP(s.shown)}`; } };
    st.found.forEach(([p, w]) => lists.add(p, w, isStar(w), true)); done();
    const total = g.opts.t * 2;
    let words = null;
    const W = wordTurn(g, st, board, {
      lists, value: (w) => w.length + (isStar(w) ? ESCONDIDA : 0), star: isStar, can: (w) => dict.accepts(w) || w === s.planted, candidates: () => words || (words = [...s.words, ...[...dict.all].filter((w) => w.length === MIN && findPath(s.grid, n, w))]),
      after() {
        done(); st.n++;
        if (st.n < total) { g.next(); return; }
        g.finish(s.planted && !st.found.some((x) => isStar(x[1])) ? `La palabra escondida era <b>${UP(s.shown)}</b>.` : '');
      },
    });
    el.append(...[lists.el, hint, box, fit(grid, 1, 150, 420), gbar(del, ok, pass)].filter(Boolean));
    draw(); deal(cells, { from: 'crece', step: 18 });
    return { state: () => st, espera: W.espera, agotado: (i) => W.agotado(i), turn(i) { const k = Math.ceil((total - st.n) / 2); g.mid(String(k), k === 1 ? 'ronda' : 'rondas'); W.start(i); } };
  },
};
