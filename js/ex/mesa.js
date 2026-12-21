// Tablero de palabras: palabras cruzadas en un tablero, en solitario y sin prisa.
// Mecánica propia de juego de fichas con letras; el tema solo pone la palabra de salida.
import { h, tap, instr, toast, fit } from '../ui.js';
import { shuffle, tier, clamp, pick } from '../util.js';
import { plain } from '../content.js';
import { get, set } from '../store.js';

const N = 11;
const PLENO = 25; // premio por colocar las siete fichas en una jugada
// Valor de cada letra y fichas de la bolsa (reparto propio según la frecuencia en español)
const VAL = { a: 1, e: 1, o: 1, i: 1, s: 1, r: 1, n: 1, t: 1, l: 1, u: 1, c: 2, d: 2, m: 3, p: 3, b: 3, g: 3, v: 4, f: 4, h: 4, y: 4, q: 6, j: 6, ñ: 8, x: 8, z: 8, k: 8, w: 8 };
const BAG = { a: 10, e: 9, o: 7, i: 5, s: 5, r: 5, n: 4, t: 3, c: 3, d: 3, l: 3, u: 3, m: 2, p: 2, b: 2, g: 1, v: 1, f: 1, h: 1, j: 1, z: 1, q: 1, ñ: 1, x: 1, y: 1 };
const BLANKS = 2;
const ALPHA = 'abcdefghijklmnñopqrstuvwxyz'.split('');
// Palabras de dos letras admitidas (el diccionario del juego empieza en tres)
const TWO = new Set('ah al as ay da de di do ea eh el en es fa fe ha he id ir ja la le lo me mi mu ni no oh os re se si so ta te ti tu uf un va ve vi ya yo'.split(' '));
const TWOPRE = new Set([...TWO, ...[...TWO].map((w) => w[0])]);

// Casillas de premio: diseño propio, simétrico
const PREM = (() => {
  const m = Array(N * N).fill('');
  const put = (t, r, c) => { for (const [a, b] of [[r, c], [c, r]]) for (const [x, y] of [[a, b], [a, N - 1 - b], [N - 1 - a, b], [N - 1 - a, N - 1 - b]]) m[x * N + y] = t; };
  [[0, 0], [0, 5]].forEach(([r, c]) => put('tp', r, c));
  [[1, 1], [2, 2]].forEach(([r, c]) => put('dp', r, c));
  [[1, 5], [3, 3]].forEach(([r, c]) => put('tl', r, c));
  [[0, 3], [4, 4]].forEach(([r, c]) => put('dl', r, c));
  m[5 * N + 5] = 'st';
  return m;
})();
const PLABEL = { tp: '×3', dp: '×2', tl: '×3', dl: '×2' };
const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l2.6 4.4L19 4l-1.6 4.9L22 12l-4.6 3.1L19 20l-4.4-2.4L12 22l-2.6-4.4L5 20l1.6-4.9L2 12l4.6-3.1L5 4l4.4 2.4z" fill="currentColor"/><circle cx="12" cy="12" r="3" fill="#FFFCF5"/></svg>';

const RC = (p) => [Math.floor(p / N), p % N];
const P = (r, c) => r * N + c;
const inB = (r, c) => r >= 0 && c >= 0 && r < N && c < N;
const UP = (w) => w.toUpperCase();

// Palabra completa que pasa por p en la dirección (dr, dc)
function wordThrough(L, p, dr, dc) {
  let [r, c] = RC(p);
  while (inB(r - dr, c - dc) && L(P(r - dr, c - dc))) { r -= dr; c -= dc; }
  const cells = [];
  while (inB(r, c) && L(P(r, c))) { cells.push(P(r, c)); r += dr; c += dc; }
  return { cells, w: cells.map((q) => L(q)).join('') };
}
function scoreWord(cells, board, placed) {
  let s = 0, mult = 1;
  for (const q of cells) {
    const t = board[q] || placed.get(q);
    let v = t.blank ? 0 : VAL[t.l] || 0;
    if (placed.has(q)) {
      const pr = PREM[q];
      if (pr === 'dl') v *= 2; else if (pr === 'tl') v *= 3; else if (pr === 'dp') mult *= 2; else if (pr === 'tp') mult *= 3;
    }
    s += v;
  }
  return s * mult;
}
// Comprueba una jugada (fichas nuevas en placed) y calcula sus puntos
function evalMove(board, placed, valid) {
  const ps = [...placed.keys()];
  if (!ps.length) return { ok: false, words: [], total: 0, msg: '' };
  const L = (q) => (board[q] ? board[q].l : placed.has(q) ? placed.get(q).l : null);
  const rs = new Set(ps.map((q) => RC(q)[0])), cs = new Set(ps.map((q) => RC(q)[1]));
  let d;
  if (ps.length === 1) {
    const [r, c] = RC(ps[0]);
    const hz = (inB(r, c - 1) && L(P(r, c - 1))) || (inB(r, c + 1) && L(P(r, c + 1)));
    const vt = (inB(r - 1, c) && L(P(r - 1, c))) || (inB(r + 1, c) && L(P(r + 1, c)));
    if (!hz && !vt) return { ok: false, words: [], total: 0, msg: 'La ficha tiene que tocar alguna letra del tablero.' };
    d = hz ? [0, 1] : [1, 0];
  } else if (rs.size === 1) d = [0, 1];
  else if (cs.size === 1) d = [1, 0];
  else return { ok: false, words: [], total: 0, msg: 'Pon las fichas en una sola fila o en una sola columna.' };
  const main = wordThrough(L, ps[0], d[0], d[1]);
  if (!ps.every((q) => main.cells.includes(q))) return { ok: false, words: [], total: 0, msg: 'Las fichas tienen que ir seguidas, sin huecos.' };
  const ws = [main];
  for (const q of ps) { const cw = wordThrough(L, q, d[1], d[0]); if (cw.cells.length > 1) ws.push(cw); }
  if (!ws.some((w) => w.cells.some((q) => board[q]))) return { ok: false, words: [], total: 0, msg: 'La palabra tiene que tocar alguna letra del tablero.' };
  const words = ws.map((w) => ({ w: w.w, cells: w.cells, ok: valid(w.w), pts: scoreWord(w.cells, board, placed) }));
  const pleno = ps.length === 7;
  const total = words.reduce((a, x) => a + x.pts, 0) + (pleno ? PLENO : 0);
  const bad = words.filter((x) => !x.ok);
  return { ok: !bad.length, words, total, pleno, msg: bad.length ? (bad.length === 1 ? `«${UP(bad[0].w)}» no está en el diccionario del juego.` : `${bad.map((x) => '«' + UP(x.w) + '»').join(' y ')} no están en el diccionario del juego.`) : '' };
}
// Busca jugadas posibles con las letras del atril ('?' es el comodín)
function findMoves(board, rack, valid, hasPre, budgetMs = 450) {
  const L0 = (q) => (board[q] ? board[q].l : null);
  const moves = [];
  const t0 = performance.now();
  let stop = false;
  for (const [dr, dc] of [[0, 1], [1, 0]]) {
    const extend = (r, c, w, placed, left, touch) => {
      if (stop) return;
      if (moves.length > 6000 || performance.now() - t0 > budgetMs) { stop = true; return; }
      if (inB(r, c) && L0(P(r, c))) {
        const nw = w + L0(P(r, c));
        if (hasPre(nw)) extend(r + dr, c + dc, nw, placed, left, true);
        return;
      }
      if (placed.size && w.length >= 2 && touch && valid(w)) moves.push(new Map(placed));
      if (!inB(r, c) || !left.length) return;
      const tried = new Set();
      for (let i = 0; i < left.length; i++) {
        const t = left[i];
        if (tried.has(t)) continue;
        tried.add(t);
        for (const l of t === '?' ? ALPHA : [t]) {
          const nw = w + l;
          if (!hasPre(nw)) continue;
          let a = '', b = '', rr = r - dc, cc = c - dr;
          while (inB(rr, cc) && L0(P(rr, cc))) { a = L0(P(rr, cc)) + a; rr -= dc; cc -= dr; }
          rr = r + dc; cc = c + dr;
          while (inB(rr, cc) && L0(P(rr, cc))) { b += L0(P(rr, cc)); rr += dc; cc += dr; }
          if ((a || b) && !valid(a + l + b)) continue;
          const q = P(r, c);
          placed.set(q, { l, blank: t === '?' });
          const nl = left.slice(); nl.splice(i, 1);
          extend(r + dr, c + dc, nw, placed, nl, touch || !!(a || b));
          placed.delete(q);
          if (stop) return;
        }
      }
    };
    for (let line = 0; line < N && !stop; line++) {
      // Casillas útiles de la línea: con letra o pegadas a una letra
      const useful = Array.from({ length: N }, (_, k) => {
        const r = dr ? k : line, c = dr ? line : k;
        if (L0(P(r, c))) return true;
        return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => inB(r + a, c + b) && L0(P(r + a, c + b)));
      });
      if (!useful.some(Boolean)) continue;
      for (let s = 0; s < N && !stop; s++) {
        const sr = dr ? s : line, sc = dr ? line : s;
        if (inB(sr - dr, sc - dc) && L0(P(sr - dr, sc - dc))) continue;
        if (!useful.slice(s, s + rack.length + 1).some(Boolean)) continue;
        extend(sr, sc, '', new Map(), rack.slice(), false);
      }
    }
  }
  return moves;
}

const tablero = {
  id: 'tablero', fam: 'lang', name: 'Tablero de palabras', themed: 'optional', game: true, long: true,
  gen({ lv, theme, C, recent, mode }) {
    const dict = C.dict();
    if (dict.all.size < 5000) return null; // sin diccionario (contenido aún sin descargar)
    const ok = (w) => /^[a-zñ]+$/.test(w) && w.length >= 4 && w.length <= 7 && dict.has(w) && !recent.has('tb:' + w);
    const src = theme ? C.words(theme) : C.allWords();
    let pool = src.map((o) => ({ w: plain(o.w), d: o.d })).filter((o) => ok(o.w));
    if (!pool.length) pool = dict.common.filter((w) => ok(w) && w.length >= 5 && w.length <= 6).map((w) => ({ w, d: '' }));
    if (!pool.length) return null;
    const o = pick(pool);
    const turns = mode === 'mission' ? 6 : tier(lv, [8, 8, 10, 10, 10, 10, 12, 12, 12, 12]);
    return { start: o.w, startDef: o.d || '', turns, target: Math.round(9 + 1.6 * clamp(lv, 1, 10)), items: ['tb:' + o.w] };
  },
  mount(el, s, done, { C }) {
    instr(el, 'Forma palabras en el tablero', 'En fila o columna, unidas a las letras que ya hay. Las casillas de color dan más puntos.');
    const dict = C.dict();
    const valid = (w) => (w.length === 2 ? TWO.has(w) : w.length >= 3 && dict.has(w));
    let pre = null;
    const hasPre = (w) => { if (!pre) pre = dict.prefixes(); return pre.has(w) || TWOPRE.has(w); };

    // Estado de la partida
    const board = Array(N * N).fill(null);
    const c0 = Math.floor((N - s.start.length) / 2);
    [...s.start].forEach((l, i) => (board[P(5, c0 + i)] = { l, start: true }));
    let bag = shuffle([...Object.entries(BAG).flatMap(([l, n]) => Array(n).fill(l)), ...Array(BLANKS).fill('?')]);
    let uid = 0;
    const newTile = (l) => ({ id: ++uid, l });
    let rack = [];
    const draw = () => { while (rack.length < 7 && bag.length) rack.push(newTile(bag.pop())); };
    draw();
    const pend = new Map(); // casilla -> { id, l, blank }
    let sel = -1, swapMode = false, swapSel = new Set();
    let turn = 0, total = 0, hints = 0, ended = false, last = null, best = null;
    const lastCells = new Set();
    const rec = get('best', {}).tablero || 0;

    // Interfaz
    const stTurn = h('b'), stPts = h('b'), stBag = h('b');
    const stats = h('div', { class: 'mstats' },
      h('div', {}, h('span', {}, 'Turno'), stTurn), h('div', {}, h('span', {}, 'Puntos'), stPts), h('div', {}, h('span', {}, 'Bolsa'), stBag), rec ? h('div', {}, h('span', {}, 'Récord'), h('b', {}, String(rec))) : null);
    const grid = h('div', { class: 'mesa' });
    const cellEl = Array.from({ length: N * N }, (_, p) => {
      const pr = PREM[p];
      const c = h('div', { class: 'mc' + (pr ? ' ' + pr : ''), 'data-p': p });
      grid.append(c);
      return c;
    });
    const legend = h('div', { class: 'mlegend' },
      h('span', {}, h('i', { class: 'dl' }), '×2 letra'), h('span', {}, h('i', { class: 'tl' }), '×3 letra'),
      h('span', {}, h('i', { class: 'dp' }), '×2 palabra'), h('span', {}, h('i', { class: 'tp' }), '×3 palabra'));
    const def = s.startDef ? s.startDef.replace(/\.$/, '') : '';
    const defTxt = def ? (/^[A-ZÁÉÍÓÚÑ][a-záéíóúñü]/.test(def) ? def[0].toLowerCase() + def.slice(1) : def) : '';
    const startTxt = `Empiezas con ${UP(s.start)} en el centro${defTxt ? ': ' + defTxt : ''}. Toca una ficha de abajo y luego una casilla.`;
    const status = h('div', { class: 'mstatus' });
    const rackEl = h('div', { class: 'mrack' });
    const play = h('button', { class: 'btn', type: 'button', disabled: true }, 'Jugar');
    const TI = {
      mix: '<path d="M4 7h3.5c2.5 0 3.5 1.5 5 5s2.5 5 5 5H20M17 4l3 3-3 3M4 17h3.5c1.2 0 2-.4 2.7-1.2M13.8 8.2C14.5 7.4 15.3 7 16.5 7H20M17 14l3 3-3 3"/>',
      back: '<path d="M9 14L4.5 9.5 9 5"/><path d="M4.5 9.5H14a5.5 5.5 0 0 1 0 11h-3"/>',
      swap: '<path d="M7 4v13M4 14l3 3 3-3M17 20V7M14 10l3-3 3 3"/>',
      hint: '<path d="M9.5 18h5M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.5 1.1 1.3 1.1 2.2h5c0-.9.4-1.7 1.1-2.2A6 6 0 0 0 12 3z"/>',
      end: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
    };
    const tool = (ic, label, fn) => { const b = h('button', { class: 'mtool', type: 'button', html: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${TI[ic]}</svg>` }, h('span', {}, label)); tap(b, fn); return b; };
    const setLab = (b, t) => { b.querySelector('span').textContent = t; };
    const bMix = tool('mix', 'Mezclar', () => { if (ended) return; rack = shuffle(rack); sel = -1; render(); });
    const bBack = tool('back', 'Recoger', () => { if (ended) return; recall(); render(); });
    const bSwap = tool('swap', 'Cambiar', () => {
      if (ended) return;
      if (!bag.length) { toast('Ya no quedan fichas en la bolsa para cambiar.'); return; }
      recall(); swapMode = !swapMode; swapSel = new Set(); sel = -1; render();
    });
    const bHint = tool('hint', 'Pista', () => hint());
    const bEnd = tool('end', 'Terminar', () => { if (!ended) finish(false); });
    el.append(stats, fit(grid, 1, 220, 560), legend, status, rackEl, play, h('div', { class: 'mtools' }, bMix, bBack, bSwap, bHint, bEnd));
    const tileHTML = (l, blank) => `<b>${UP(l)}</b>${blank ? '' : `<i>${VAL[l] || 0}</i>`}`;
    const pendLetters = () => new Map([...pend].map(([p, t]) => [p, { l: t.l, blank: t.blank }]));
    const inPend = (id) => [...pend.values()].some((t) => t.id === id);

    function render() {
      stTurn.textContent = `${Math.min(turn + 1, s.turns)} de ${s.turns}`;
      stPts.textContent = String(total);
      stBag.textContent = String(bag.length);
      cellEl.forEach((c, p) => {
        const t = board[p], q = pend.get(p);
        c.classList.toggle('has', !!(t || q));
        c.classList.toggle('pend', !!q);
        c.classList.toggle('last', !!t && lastCells.has(p));
        c.classList.toggle('blankt', !!((t && t.blank) || (q && q.blank)));
        if (t || q) c.innerHTML = `<span class="mtl">${tileHTML((t || q).l, (t || q).blank)}</span>`;
        else if (PREM[p] === 'st') c.innerHTML = STAR;
        else if (PREM[p]) c.innerHTML = `<small>${PLABEL[PREM[p]]}</small>`;
        else c.innerHTML = '';
      });
      rackEl.innerHTML = '';
      rack.forEach((t, i) => {
        if (inPend(t.id)) { rackEl.append(h('span', { class: 'mslot' })); return; }
        const b = h('button', { class: 'mtile' + (i === sel ? ' sel' : '') + (swapSel.has(t.id) ? ' mark' : '') + (t.l === '?' ? ' joker' : ''), type: 'button', 'data-i': i, 'aria-label': t.l === '?' ? 'Comodín' : 'Letra ' + UP(t.l), html: t.l === '?' ? '<b>✱</b><i>0</i>' : tileHTML(t.l) });
        rackEl.append(b);
      });
      for (let k = rack.length; k < 7; k++) rackEl.append(h('span', { class: 'mslot empty' }));
      // Estado y botón principal
      status.innerHTML = '';
      status.className = 'mstatus';
      if (ended) { play.disabled = true; play.textContent = 'Partida terminada'; return; }
      if (swapMode) {
        status.textContent = 'Toca las fichas que quieres devolver a la bolsa. Cambiar gasta el turno.';
        play.disabled = !swapSel.size;
        play.textContent = swapSel.size ? `Cambiar ${swapSel.size} ${swapSel.size === 1 ? 'ficha' : 'fichas'}` : 'Elige qué fichas cambiar';
        setLab(bSwap, 'No cambiar');
        return;
      }
      setLab(bSwap, 'Cambiar');
      if (!pend.size) {
        play.disabled = true; play.textContent = 'Jugar';
        if (last) status.append(h('span', {}, 'Última jugada: '), h('b', {}, last.words.map((x) => UP(x.w)).join(', ')), h('span', {}, ` · ${last.total} puntos${last.pleno ? ' (con premio por usar las siete fichas)' : ''}.`));
        else status.textContent = sel >= 0 ? 'Ahora toca una casilla del tablero.' : turn === 0 ? startTxt : 'Toca una ficha de abajo y luego una casilla, o arrástrala.';
        return;
      }
      const ev = evalMove(board, pendLetters(), valid);
      if (!ev.words.length) { status.classList.add('warn'); status.textContent = ev.msg; play.disabled = true; play.textContent = 'Jugar'; return; }
      ev.words.forEach((x) => status.append(h('span', { class: 'mw ' + (x.ok ? 'ok' : 'no') }, UP(x.w), h('small', {}, x.ok ? `${x.pts}` : '✕'))));
      if (!ev.ok) { status.append(h('span', { class: 'mmsg' }, ev.msg)); status.classList.add('warn'); }
      else if (ev.pleno) status.append(h('span', { class: 'mmsg' }, `¡Las siete fichas! +${PLENO} puntos.`));
      play.disabled = !ev.ok;
      play.textContent = ev.ok ? `Jugar · ${ev.total} ${ev.total === 1 ? 'punto' : 'puntos'}` : 'Jugar';
    }

    function recall() { pend.clear(); sel = -1; }
    function placeAt(p, i) {
      if (board[p] || pend.has(p) || i < 0 || !rack[i] || inPend(rack[i].id)) return;
      const t = rack[i];
      if (t.l === '?') { chooseLetter((l) => { if (l && !board[p] && !pend.has(p)) { pend.set(p, { id: t.id, l, blank: true }); } sel = -1; render(); }); return; }
      pend.set(p, { id: t.id, l: t.l, blank: false });
      sel = -1;
      render();
    }
    function chooseLetter(cb) {
      const sh = document.getElementById('sheet');
      const box = h('div', { class: 'mletters' });
      const close = (l) => { sh.hidden = true; sh.innerHTML = ''; cb(l); };
      ALPHA.forEach((l) => { const b = h('button', { class: 'key', type: 'button' }, UP(l)); tap(b, () => close(l), 80); box.append(b); });
      const no = h('button', { class: 'btn ghost mt', type: 'button', 'data-back': true }, 'Cancelar'); tap(no, () => close(null));
      sh.innerHTML = '';
      sh.append(h('div', { class: 'in town-sheet' }, h('h3', {}, '¿Qué letra será el comodín?'), h('p', { class: 'ex' }, 'Vale cualquier letra, pero no suma puntos.'), box, no));
      sh.hidden = false;
    }

    // Tocar y arrastrar fichas
    let drag = null;
    const cellFromPoint = (x, y) => { const e = document.elementFromPoint(x, y); const c = e && e.closest ? e.closest('.mc') : null; return c && grid.contains(c) ? +c.dataset.p : null; };
    const overRack = (x, y) => { const e = document.elementFromPoint(x, y); return !!(e && e.closest && e.closest('.mrack')); };
    function startDrag(e, src, target) {
      if (ended || swapMode) return;
      drag = { src, x: e.clientX, y: e.clientY, moved: false, ghost: null, id: e.pointerId };
      try { target.setPointerCapture(e.pointerId); } catch (err) { /* sin captura: seguimos igual */ }
    }
    function moveDrag(e) {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 9) {
        drag.moved = true;
        const t = drag.src.kind === 'rack' ? rack[drag.src.i] : pend.get(drag.src.p);
        drag.ghost = h('div', { class: 'mghost', html: t.l === '?' ? '<b>✱</b>' : tileHTML(t.l, t.blank) });
        document.body.append(drag.ghost);
      }
      if (drag.moved) {
        drag.ghost.style.transform = `translate(${e.clientX - 24}px, ${e.clientY - 60}px)`;
        const p = cellFromPoint(e.clientX, e.clientY - 36);
        cellEl.forEach((c, q) => c.classList.toggle('over', q === p && !board[q] && !pend.has(q)));
        e.preventDefault();
      }
    }
    function endDrag(e) {
      if (!drag || e.pointerId !== drag.id) return;
      const d = drag; drag = null;
      cellEl.forEach((c) => c.classList.remove('over'));
      if (!d.moved) return false;
      d.ghost.remove();
      const p = cellFromPoint(e.clientX, e.clientY - 36);
      if (d.src.kind === 'rack') { if (p != null) placeAt(p, d.src.i); }
      else {
        const t = pend.get(d.src.p);
        if (p != null && !board[p] && !pend.has(p)) { pend.delete(d.src.p); pend.set(p, t); }
        else if (p == null && overRack(e.clientX, e.clientY)) pend.delete(d.src.p);
        render();
      }
      return true;
    }
    let justDragged = false;
    rackEl.addEventListener('pointerdown', (e) => { const b = e.target.closest('.mtile'); if (!b) return; startDrag(e, { kind: 'rack', i: +b.dataset.i }, b); });
    grid.addEventListener('pointerdown', (e) => { const c = e.target.closest('.mc'); if (!c) return; const p = +c.dataset.p; if (pend.has(p)) startDrag(e, { kind: 'board', p }, c); });
    el.addEventListener('pointermove', moveDrag, { passive: false });
    el.addEventListener('pointerup', (e) => { if (endDrag(e)) { justDragged = true; setTimeout(() => (justDragged = false), 60); } });
    el.addEventListener('pointercancel', () => { if (drag && drag.ghost) drag.ghost.remove(); drag = null; cellEl.forEach((c) => c.classList.remove('over')); });
    rackEl.addEventListener('click', (e) => {
      if (justDragged || ended) return;
      const b = e.target.closest('.mtile'); if (!b) return;
      const i = +b.dataset.i;
      if (swapMode) { const id = rack[i].id; if (swapSel.has(id)) swapSel.delete(id); else swapSel.add(id); render(); return; }
      sel = sel === i ? -1 : i;
      render();
    });
    grid.addEventListener('click', (e) => {
      if (justDragged || ended || swapMode) return;
      const c = e.target.closest('.mc'); if (!c) return;
      const p = +c.dataset.p;
      if (pend.has(p)) { pend.delete(p); render(); return; }
      if (board[p]) return;
      if (sel >= 0) placeAt(p, sel);
      else { const i = rack.findIndex((t) => !inPend(t.id)); if (i < 0) return; status.textContent = 'Primero toca una ficha de abajo y luego la casilla.'; status.className = 'mstatus warn'; }
    });

    tap(play, () => {
      if (ended) return;
      if (swapMode) {
        if (!swapSel.size) return;
        const back = rack.filter((t) => swapSel.has(t.id)).map((t) => t.l);
        rack = rack.filter((t) => !swapSel.has(t.id));
        draw();
        bag = shuffle([...bag, ...back]);
        swapMode = false; swapSel = new Set();
        last = null;
        nextTurn(`Has cambiado ${back.length} ${back.length === 1 ? 'ficha' : 'fichas'}.`);
        return;
      }
      const placed = pendLetters();
      const ev = evalMove(board, placed, valid);
      if (!ev.ok) return;
      lastCells.clear();
      for (const [p, t] of pend) { board[p] = { l: t.l, blank: t.blank }; lastCells.add(p); }
      const used = new Set([...pend.values()].map((t) => t.id));
      rack = rack.filter((t) => !used.has(t.id));
      pend.clear(); sel = -1;
      total += ev.total;
      last = ev;
      const mainW = ev.words[0];
      if (!best || ev.total > best.pts) best = { w: mainW.w, pts: ev.total };
      draw();
      nextTurn(ev.pleno ? `¡Pleno! +${ev.total} puntos.` : null);
    });
    function nextTurn(msg) {
      turn++;
      if (turn >= s.turns || (!rack.length && !bag.length)) { render(); finish(true); return; }
      if (msg) toast(msg);
      render();
      // Sin bolsa y sin jugadas posibles: la partida acaba sola
      if (!bag.length) setTimeout(() => { if (!ended && !findMoves(board, rack.map((t) => t.l), valid, hasPre, 700).length) { toast('No quedan jugadas posibles con estas fichas.'); finish(true); } }, 50);
    }
    function hint() {
      if (ended) return;
      if (swapMode) { swapMode = false; swapSel = new Set(); }
      recall();
      const moves = findMoves(board, rack.map((t) => t.l), valid, hasPre);
      let bestM = null;
      for (const m of moves) { const ev = evalMove(board, m, valid); if (ev.ok && (!bestM || ev.total > bestM.ev.total)) bestM = { m, ev }; }
      if (!bestM) { render(); toast(bag.length ? 'No veo ninguna jugada. Prueba a cambiar letras.' : 'No quedan jugadas con estas fichas.', 3500); return; }
      hints++;
      const free = rack.map((t) => ({ ...t }));
      for (const [p, t] of bestM.m) {
        const k = free.findIndex((x) => x && (t.blank ? x.l === '?' : x.l === t.l));
        if (k < 0) continue;
        pend.set(p, { id: free[k].id, l: t.l, blank: t.blank });
        free[k] = null;
      }
      render();
      toast('Te propongo esta jugada. Puedes jugarla o recogerla.', 3000);
    }
    function finish(natural) {
      if (ended) return;
      ended = true;
      recall();
      render();
      const goal = s.turns * s.target;
      const score = clamp(total / goal - hints * 0.03, 0.25, 1);
      const b = get('best', {});
      const isRec = total > (b.tablero || 0) && total > 0;
      if (isRec) { b.tablero = total; set('best', b); }
      const played = Math.min(turn, s.turns);
      const parts = [`${total} ${total === 1 ? 'punto' : 'puntos'} en ${played} ${played === 1 ? 'turno' : 'turnos'}.`];
      if (best) parts.push(`Tu mejor jugada: ${UP(best.w)}, ${best.pts} puntos.`);
      if (isRec && rec) parts.push('¡Nuevo récord!');
      else if (rec && !isRec) parts.push(`Tu récord sigue en ${rec}.`);
      setTimeout(() => done({ score, text: parts.join(' ') }), natural ? 900 : 400);
    }
    render();
  },
};

export default [tablero];
