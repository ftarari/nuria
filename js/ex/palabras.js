// Juegos de palabras: palabra escondida, atril de letras, letras vecinas, crucigrama, cuatro grupos y sopa de letras.
// Mecánicas propias; el tema solo aporta el vocabulario y las pistas.
import { h, tap, instr, toast, fit, openSheet, hideSheet } from '../ui.js';
import { pick, sample, shuffle, tier, esc, rnd, uniqBy, norm, listaY, weighted } from '../util.js';
import { plain } from '../content.js';

const UP = (w) => w.toUpperCase();
const DEL_ICON = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5h11a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H9l-6-7z"/><path d="M12 9l5 6M17 9l-5 6"/></svg>';
const THEME_WORD = { guadalcanal: 'del pueblo y la sierra', semanasanta: 'de la Semana Santa', betis: 'del fútbol', pintura: 'de la pintura', cine: 'del cine', musica: 'de la música' };

// Frecuencia aproximada de las letras en español (para rellenar tableros)
const FREQ = { a: 12.5, b: 1.4, c: 4.4, d: 5.6, e: 13.2, f: 0.7, g: 1.0, h: 0.8, i: 6.2, j: 0.4, l: 5.0, m: 3.0, n: 6.7, ñ: 0.3, o: 8.7, p: 2.5, q: 0.3, r: 6.9, s: 7.6, t: 4.6, u: 3.9, v: 0.9, y: 0.7, z: 0.5 };
const LETTERS = Object.keys(FREQ);
const randLetter = () => weighted(LETTERS, (l) => FREQ[l]);

// Palabras del tema (sin tildes) con su definición
function themeWords(C, theme, f = () => true) {
  const src = theme ? C.words(theme) : C.allWords();
  return uniqBy(src.map((o) => ({ w: plain(o.w), shown: o.w, d: o.d })).filter((o) => /^[a-zñ]+$/.test(o.w) && f(o)), (o) => o.w);
}
function catWords(C, f = () => true) {
  return uniqBy((C.lang.categories || []).flatMap((c) => c.words.map((w) => ({ w: plain(w), shown: w, d: c.hint || c.name }))).filter((o) => /^[a-zñ]+$/.test(o.w) && f(o)), (o) => o.w);
}

// Teclado alfabético grande, con Ñ
function keyboard(onKey, { enter = null } = {}) {
  const el = h('div', { class: 'kbd' });
  const keys = {};
  ['ABCDEFG', 'HIJKLMN', 'ÑOPQRST', 'UVWXYZ'].forEach((r, ri) => {
    const row = h('div', { class: 'krow' });
    for (const ch of r) { const b = h('button', { class: 'key', type: 'button' }, ch); tap(b, () => onKey(ch.toLowerCase()), 40); keys[ch.toLowerCase()] = b; row.append(b); }
    if (ri === 3) { const d = h('button', { class: 'key wide', type: 'button', 'aria-label': 'Borrar', html: DEL_ICON }); tap(d, () => onKey('DEL'), 40); row.append(d); }
    el.append(row);
  });
  if (enter) { const e = h('button', { class: 'btn kenter', type: 'button' }, enter); tap(e, () => onKey('ENTER'), 250); el.append(e); }
  const rank = { no: 1, near: 2, ok: 3 };
  return {
    el, keys,
    mark(ch, st) { const k = keys[ch]; if (!k) return; const cur = k.dataset.st; if (!cur || rank[st] > rank[cur]) { k.dataset.st = st; k.className = 'key ' + st; } },
    lock() { el.querySelectorAll('button').forEach((b) => (b.disabled = true)); },
  };
}
const gbar = (...btns) => h('div', { class: 'gbar' }, ...btns);
const gbtn = (label, fn, cls = 'ghost') => { const b = h('button', { class: 'btn small ' + cls, type: 'button' }, label); tap(b, fn); return b; };

// ======================================================================
// Palabra escondida: adivinar con pistas de colores
// ======================================================================
function evaluate(guess, target) {
  const res = Array(target.length).fill('no');
  const left = {};
  for (let i = 0; i < target.length; i++) { if (guess[i] === target[i]) res[i] = 'ok'; else left[target[i]] = (left[target[i]] || 0) + 1; }
  for (let i = 0; i < target.length; i++) if (res[i] !== 'ok' && left[guess[i]] > 0) { res[i] = 'near'; left[guess[i]]--; }
  return res;
}
const escondida = {
  id: 'escondida', fam: 'lang', name: 'Palabra escondida', themed: 'optional', game: true, long: true,
  gen({ lv, theme, C, recent }) {
    if (C.dict().all.size < 5000) return null; // sin diccionario (contenido aún sin descargar)
    const [mn, mx] = tier(lv, [[5, 5], [5, 5], [5, 5], [5, 6], [5, 6], [6, 6], [6, 7], [6, 7], [7, 7], [7, 7]]);
    const dict = C.dict();
    const ok = (o) => o.w.length >= mn && o.w.length <= mx && dict.has(o.w) && !recent.has('es:' + o.w);
    let pool = themeWords(C, theme, ok);
    if (pool.length < 3) pool = pool.concat(themeWords(C, null, ok));
    if (pool.length < 3) pool = pool.concat(catWords(C, ok));
    if (!pool.length) return null;
    const o = pick(pool);
    return { word: o.w, shown: o.shown, hint: o.d, tries: lv <= 1 ? 7 : 6, showHint: lv <= 2, items: ['es:' + o.w] };
  },
  mount(el, s, done, { C }) {
    const L = s.word.length;
    instr(el, `Adivina la palabra de ${L} letras`, 'Verde: letra en su sitio. Ocre: está en otro sitio. Gris: no está.');
    const hintBox = h('div', { class: 'hint' + (s.showHint ? '' : ' hidden') }, h('b', {}, 'Pista: '), s.hint || '');
    const board = h('div', { class: 'wboard', style: { '--n': L } });
    const rows = Array.from({ length: s.tries }, () => { const r = h('div', { class: 'wrow' }); const cells = Array.from({ length: L }, () => { const c = h('div', { class: 'wcell' }); r.append(c); return c; }); board.append(r); return { r, cells }; });
    let row = 0, cur = '', over = false, usedHint = s.showHint;
    const paint = () => rows[row].cells.forEach((c, i) => { c.textContent = cur[i] ? UP(cur[i]) : ''; c.classList.toggle('filled', !!cur[i]); });
    const finish = (won) => {
      over = true; kb.lock();
      const sc = won ? Math.max(0.55, 1 - 0.08 * row - (usedHint && !s.showHint ? 0.05 : 0)) : 0.2;
      setTimeout(() => done({ score: sc, text: `${won ? '¡La has encontrado!' : 'Esta vez se ha resistido.'} La palabra era <b>${esc(UP(s.shown))}</b>.${s.hint ? '<br>' + esc(s.hint) + '.' : ''}` }), won ? 900 : 600);
    };
    const kb = keyboard((k) => {
      if (over) return;
      if (k === 'DEL') { cur = cur.slice(0, -1); paint(); return; }
      if (k === 'ENTER') {
        if (cur.length < L) { toast(`Faltan letras: la palabra tiene ${L}.`); return; }
        if (!C.dict().has(cur)) { rows[row].r.classList.remove('shake'); void rows[row].r.offsetWidth; rows[row].r.classList.add('shake'); toast('Esa palabra no está en el diccionario del juego.'); return; }
        const res = evaluate(cur, s.word);
        rows[row].cells.forEach((c, i) => { setTimeout(() => { c.classList.add('rev', res[i]); }, i * 120); kb.mark(cur[i], res[i]); });
        const won = cur === s.word;
        const last = row === s.tries - 1;
        setTimeout(() => { if (won || last) finish(won); else { row++; cur = ''; } }, L * 120 + 150);
        if (won || last) over = true;
        return;
      }
      if (cur.length < L) { cur += k; paint(); }
    }, { enter: 'Probar' });
    const hintBtn = gbtn('Ver una pista', () => { hintBox.classList.remove('hidden'); usedHint = true; hintBtn.remove(); });
    const give = gbtn('Ver la palabra', () => { if (!over) { over = true; finish(false); } });
    el.append(hintBox, fit(board, L / s.tries, 150, L * 58), kb.el, gbar(s.showHint || !s.hint ? null : hintBtn, give));
  },
};

// ======================================================================
// Atril de letras: formar palabras con unas fichas
// ======================================================================
function counts(w) { const c = {}; for (const ch of w) c[ch] = (c[ch] || 0) + 1; return c; }
function fits(w, cnt) { const c = {}; for (const ch of w) { c[ch] = (c[ch] || 0) + 1; if (!cnt[ch] || c[ch] > cnt[ch]) return false; } return true; }
function subWords(seed, dict, minLen) {
  const cnt = counts(seed);
  const out = [];
  for (const w of dict.all) if (w.length >= minLen && w.length <= seed.length && fits(w, cnt)) out.push(w);
  return out;
}
const atril = {
  id: 'atril', fam: 'lang', name: 'Atril de letras', themed: 'optional', game: true,
  gen({ lv, theme, C, recent }) {
    if (C.dict().all.size < 5000) return null; // sin diccionario (contenido aún sin descargar)
    const dict = C.dict();
    const minLen = lv <= 1 ? 3 : 4;
    const goal = tier(lv, [4, 5, 5, 6, 6, 7, 8, 8, 9, 10]);
    const [mn, mx] = lv <= 2 ? [6, 7] : [7, 8];
    const common = new Set(dict.common);
    let cands = shuffle(themeWords(C, theme, (o) => o.w.length >= mn && o.w.length <= mx && !recent.has('at:' + o.w)));
    cands = cands.concat(shuffle(dict.common.filter((w) => w.length >= mn && w.length <= mx)).slice(0, 30).map((w) => ({ w, shown: w, d: null })));
    for (const o of cands.slice(0, 40)) {
      const subs = subWords(o.w, dict, minLen);
      const nice = subs.filter((w) => common.has(w) || w === o.w);
      if (nice.length >= goal + 2) {
        let letters = shuffle(o.w.split(''));
        if (letters.join('') === o.w) letters = letters.reverse();
        return { seed: o.w, shown: o.shown, hint: o.d, letters, minLen, goal, nice: nice.slice(0, 400), items: ['at:' + o.w] };
      }
    }
    return null;
  },
  mount(el, s, done, { C }) {
    instr(el, `Forma ${s.goal} palabras con estas letras`, `De ${s.minLen} letras o más. Cada ficha se usa una vez por palabra.`);
    const dict = C.dict();
    const found = [];
    const cur = h('div', { class: 'atril-cur', 'data-ph': 'Toca las fichas' });
    const rack = h('div', { class: 'rack' });
    const list = h('div', { class: 'found' });
    const count = h('div', { class: 'count' });
    let letters = s.letters.slice();
    let picked = [];
    const draw = () => {
      rack.innerHTML = ''; cur.innerHTML = '';
      letters.forEach((ch, i) => {
        const used = picked.includes(i);
        const b = h('button', { class: 'ltile' + (used ? ' used' : ''), type: 'button' }, UP(ch));
        tap(b, () => { if (!picked.includes(i)) { picked.push(i); draw(); } }, 60);
        rack.append(b);
      });
      picked.forEach((i, k) => { const b = h('button', { class: 'ltile small', type: 'button' }, UP(letters[i])); tap(b, () => { picked.splice(k, 1); draw(); }, 60); cur.append(b); });
      count.textContent = `${found.length} de ${s.goal}`;
    };
    const word = () => picked.map((i) => letters[i]).join('');
    let ended = false;
    const end = (byUser) => {
      if (ended) return; ended = true;
      const missing = s.nice.filter((w) => !found.includes(w)).sort((a, b) => b.length - a.length).slice(0, 6).map(UP);
      const sc = Math.min(1, found.length / s.goal);
      const seedTxt = found.includes(s.seed) ? '' : `<br>Con todas las fichas se podía formar <b>${esc(UP(s.shown))}</b>.`;
      done({ score: sc, text: (found.length >= s.goal ? `¡Objetivo cumplido! Has formado ${found.length} palabras.` : `Has formado ${found.length} de ${s.goal}.`) + seedTxt + (byUser && missing.length ? `<br>Otras posibles: ${esc(listaY(missing))}.` : '') });
    };
    const accept = () => {
      const w = word();
      if (w.length < s.minLen) { toast(`Las palabras deben tener al menos ${s.minLen} letras.`); return; }
      if (found.includes(w)) { toast('Esa ya la tienes.'); return; }
      if (!dict.has(w)) { cur.classList.remove('shake'); void cur.offsetWidth; cur.classList.add('shake'); toast('Esa palabra no está en el diccionario del juego.'); return; }
      found.push(w);
      list.append(h('span', { class: 'chip found-w' + (w === s.seed ? ' star' : '') }, UP(w)));
      if (w === s.seed) toast('¡Has usado todas las fichas!');
      picked = []; draw();
      if (found.length >= s.goal) setTimeout(() => end(false), 500);
    };
    const okBtn = h('button', { class: 'btn', type: 'button' }, 'Aceptar palabra'); tap(okBtn, accept);
    el.append(cur, rack, h('div', { class: 'foundhead' }, h('b', {}, 'Tus palabras'), count), list, h('div', { class: 'grow' }), okBtn,
      gbar(gbtn('Borrar', () => { picked = []; draw(); }), gbtn('Mezclar', () => { letters = shuffle(letters); picked = []; draw(); }), gbtn('Terminar', () => end(true))));
    draw();
  },
};

// ======================================================================
// Letras vecinas: unir letras contiguas para formar palabras
// ======================================================================
const DIRS8 = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
function plantPath(n, len, taken) {
  for (let t = 0; t < 200; t++) {
    const path = [rnd(n * n)];
    if (taken[path[0]]) continue;
    let ok = true;
    while (path.length < len) {
      const p = path[path.length - 1], r = Math.floor(p / n), c = p % n;
      const nb = shuffle(DIRS8).map(([dr, dc]) => [r + dr, c + dc]).filter(([a, b]) => a >= 0 && b >= 0 && a < n && b < n).map(([a, b]) => a * n + b).filter((q) => !path.includes(q) && !taken[q]);
      if (!nb.length) { ok = false; break; }
      path.push(nb[0]);
    }
    if (ok) return path;
  }
  return null;
}
function boardWords(grid, n, dict, minLen) {
  const pre = dict.prefixes();
  const found = new Set();
  const seen = new Array(n * n).fill(false);
  const go = (p, w) => {
    const nw = w + grid[p];
    if (!pre.has(nw)) return;
    if (nw.length >= minLen && dict.has(nw)) found.add(nw);
    if (nw.length >= 9) return;
    seen[p] = true;
    const r = Math.floor(p / n), c = p % n;
    for (const [dr, dc] of DIRS8) { const a = r + dr, b = c + dc; if (a >= 0 && b >= 0 && a < n && b < n && !seen[a * n + b]) go(a * n + b, nw); }
    seen[p] = false;
  };
  for (let p = 0; p < n * n; p++) go(p, '');
  return [...found];
}
const vecinas = {
  id: 'vecinas', fam: 'lang', name: 'Letras vecinas', themed: 'optional', game: true,
  gen({ lv, theme, C, recent }) {
    if (C.dict().all.size < 5000) return null; // sin diccionario (contenido aún sin descargar)
    const n = lv <= 4 ? 4 : 5;
    const minLen = lv <= 2 ? 3 : 4;
    const goal = tier(lv, [5, 5, 6, 6, 7, 7, 8, 8, 9, 10]);
    const dict = C.dict();
    const common = new Set(dict.common);
    const tw = shuffle(themeWords(C, theme, (o) => o.w.length >= 4 && o.w.length <= (n === 4 ? 7 : 8) && !recent.has('ve:' + o.w)));
    for (let t = 0; t < 25; t++) {
      const grid = Array(n * n).fill('');
      const taken = {};
      const planted = tw.length ? tw[t % tw.length] : null;
      if (planted) {
        const path = plantPath(n, planted.w.length, taken);
        if (!path) continue;
        path.forEach((p, i) => { grid[p] = planted.w[i]; taken[p] = 1; });
      }
      for (let p = 0; p < n * n; p++) if (!grid[p]) grid[p] = randLetter();
      const words = boardWords(grid, n, dict, minLen);
      const nice = words.filter((w) => common.has(w));
      if (words.length >= goal + 4 && nice.length >= goal) {
        return { n, grid, minLen, goal, words, nice, planted: planted ? planted.w : null, plantedShown: planted ? planted.shown : null, hint: planted ? planted.d : null, theme, items: planted ? ['ve:' + planted.w] : [] };
      }
    }
    return null;
  },
  mount(el, s, done, { C }) {
    instr(el, `Encuentra ${s.goal} palabras uniendo letras vecinas`, 'Toca letras que se toquen, también en diagonal. Toca la última para quitarla.');
    const dict = C.dict();
    const valid = new Set(s.words);
    const found = [];
    let path = [];
    const cur = h('div', { class: 'vec-cur' });
    const g = h('div', { class: 'vgrid', style: { gridTemplateColumns: `repeat(${s.n},minmax(0,1fr))` } });
    const adj = (a, b) => Math.abs(Math.floor(a / s.n) - Math.floor(b / s.n)) <= 1 && Math.abs((a % s.n) - (b % s.n)) <= 1;
    const cells = s.grid.map((ch, p) => {
      const b = h('button', { class: 'vcell', type: 'button' }, UP(ch));
      tap(b, () => {
        const k = path.indexOf(p);
        if (k >= 0) { path = path.slice(0, k); draw(); return; }
        if (path.length && !adj(path[path.length - 1], p)) { path = [p]; draw(); return; }
        path.push(p); draw();
      }, 60);
      g.append(b); return b;
    });
    const word = () => path.map((p) => s.grid[p]).join('');
    const count = h('div', { class: 'count' });
    const list = h('div', { class: 'found' });
    const draw = () => {
      cells.forEach((c, p) => { const k = path.indexOf(p); c.classList.toggle('on', k >= 0); c.classList.toggle('last', k === path.length - 1 && k >= 0); });
      cur.textContent = path.length ? UP(word()) : ' ';
      count.textContent = `${found.length} de ${s.goal}`;
    };
    const hintBox = s.hint ? h('div', { class: 'hint' }, h('b', {}, 'Palabra escondida: '), `${s.hint} (${s.planted.length} letras)`) : null;
    let ended = false;
    const end = (byUser) => {
      if (ended) return; ended = true;
      const missing = s.nice.filter((w) => !found.includes(w)).sort((a, b) => b.length - a.length).slice(0, 6).map(UP);
      const gotPlanted = s.planted && found.includes(s.planted);
      done({
        score: Math.min(1, found.length / s.goal + (gotPlanted ? 0.1 : 0)),
        text: (found.length >= s.goal ? `¡Muy bien! ${found.length} palabras.` : `Has encontrado ${found.length} de ${s.goal}.`)
          + (s.planted ? (gotPlanted ? ' También la palabra escondida.' : `<br>La palabra escondida era <b>${esc(UP(s.plantedShown))}</b>.`) : '')
          + (byUser && missing.length ? `<br>Otras posibles: ${esc(listaY(missing))}.` : ''),
      });
    };
    const accept = () => {
      const w = word();
      if (!w) return;
      if (w.length < s.minLen) { toast(`Las palabras deben tener al menos ${s.minLen} letras.`); return; }
      if (found.includes(w)) { toast('Esa ya la tienes.'); path = []; draw(); return; }
      if (!valid.has(w) && !dict.has(w)) { cur.classList.remove('shake'); void cur.offsetWidth; cur.classList.add('shake'); toast('Esa palabra no está en el diccionario del juego.'); return; }
      found.push(w);
      const isP = w === s.planted;
      list.append(h('span', { class: 'chip found-w' + (isP ? ' star' : '') }, UP(w)));
      if (isP) { toast('¡Has encontrado la palabra escondida!'); if (hintBox) hintBox.classList.add('done'); }
      path = []; draw();
      if (found.length >= s.goal && (!s.planted || isP || found.length >= s.goal + 2)) setTimeout(() => end(false), 500);
      else if (found.length === s.goal && s.planted) toast('¡Objetivo cumplido! Si quieres, busca la palabra escondida o pulsa Terminar.');
    };
    const okBtn = h('button', { class: 'btn small main', type: 'button' }, 'Aceptar'); tap(okBtn, accept);
    el.append(hintBox, h('div', { class: 'foundhead' }, h('b', {}, 'Tus palabras'), count), list, cur, fit(g, 1, 200, 420), gbar(gbtn('Borrar', () => { path = []; draw(); }), okBtn, gbtn('Terminar', () => end(true))));
    draw();
  },
};

// ======================================================================
// Crucigrama breve
// ======================================================================
function buildCrossword(words, want, size = 13) {
  let best = null;
  for (let attempt = 0; attempt < 40; attempt++) {
    const ws = shuffle(words).sort((a, b) => (attempt % 2 ? 0 : b.w.length - a.w.length));
    const G = Array.from({ length: size }, () => Array(size).fill(null));
    const placed = [];
    const at = (r, c) => (r >= 0 && c >= 0 && r < size && c < size ? G[r][c] : null);
    const canPlace = (w, r, c, dir) => {
      const dr = dir === 'v' ? 1 : 0, dc = dir === 'h' ? 1 : 0;
      const er = r + dr * (w.length - 1), ec = c + dc * (w.length - 1);
      if (r < 0 || c < 0 || er >= size || ec >= size) return -1;
      if (at(r - dr, c - dc) || at(er + dr, ec + dc)) return -1;
      let cross = 0;
      for (let i = 0; i < w.length; i++) {
        const rr = r + dr * i, cc = c + dc * i;
        const cell = G[rr][cc];
        if (cell) { if (cell.ch !== w[i] || cell[dir]) return -1; cross++; }
        else if (at(rr + dc, cc + dr) || at(rr - dc, cc - dr)) return -1;
      }
      return cross;
    };
    const put = (o, r, c, dir) => {
      const dr = dir === 'v' ? 1 : 0, dc = dir === 'h' ? 1 : 0;
      for (let i = 0; i < o.w.length; i++) { const rr = r + dr * i, cc = c + dc * i; G[rr][cc] = G[rr][cc] || { ch: o.w[i] }; G[rr][cc][dir] = true; }
      placed.push({ ...o, r, c, dir });
    };
    const first = ws[0];
    put(first, Math.floor(size / 2), Math.floor((size - first.w.length) / 2), 'h');
    for (const o of ws.slice(1)) {
      if (placed.length >= want) break;
      const opts = [];
      for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) {
        const cell = G[r][c]; if (!cell) continue;
        for (let i = 0; i < o.w.length; i++) {
          if (o.w[i] !== cell.ch) continue;
          for (const dir of ['h', 'v']) {
            if (cell[dir]) continue;
            const r0 = dir === 'v' ? r - i : r, c0 = dir === 'h' ? c - i : c;
            const x = canPlace(o.w, r0, c0, dir);
            if (x > 0) opts.push([x + Math.random() * 0.5, r0, c0, dir]);
          }
        }
      }
      if (opts.length) { opts.sort((a, b) => b[0] - a[0]); const [, r0, c0, dir] = opts[0]; put(o, r0, c0, dir); }
    }
    let minR = size, minC = size, maxR = 0, maxC = 0;
    for (const p of placed) { const er = p.r + (p.dir === 'v' ? p.w.length - 1 : 0), ec = p.c + (p.dir === 'h' ? p.w.length - 1 : 0); minR = Math.min(minR, p.r); minC = Math.min(minC, p.c); maxR = Math.max(maxR, er); maxC = Math.max(maxC, ec); }
    const H = maxR - minR + 1, W = maxC - minC + 1;
    if (W > 10 || H > 11) continue;
    const score = placed.length * 10 - (W * H) / 10;
    if (!best || score > best.score) best = { score, placed: placed.map((p) => ({ ...p, r: p.r - minR, c: p.c - minC })), H, W };
    if (placed.length >= want && W <= 9) break;
  }
  return best;
}
const crucigrama = {
  id: 'crucigrama', fam: 'lang', name: 'Crucigrama breve', themed: true, game: true, long: true,
  gen({ lv, theme, C }) {
    const want = tier(lv, [5, 5, 6, 6, 7, 7, 8, 8, 9, 9]);
    let ws = themeWords(C, theme, (o) => o.w.length >= 3 && o.w.length <= 8 && o.d);
    if (ws.length < want + 2) return null;
    const cw = buildCrossword(sample(ws, Math.min(ws.length, want + 8)), want);
    if (!cw || cw.placed.length < Math.min(want, 4)) return null;
    // Numeración en orden de lectura
    const starts = {};
    for (const p of cw.placed) starts[p.r * 100 + p.c] = 1;
    const nums = {}; let k = 0;
    Object.keys(starts).map(Number).sort((a, b) => a - b).forEach((key) => { nums[key] = ++k; });
    const placed = cw.placed.map((p) => ({ w: p.w, shown: p.shown, d: p.d, r: p.r, c: p.c, dir: p.dir, n: nums[p.r * 100 + p.c] }));
    return { H: cw.H, W: cw.W, placed, items: placed.map((p) => 'cw:' + p.w) };
  },
  mount(el, s, done) {
    instr(el, 'Completa el crucigrama', 'Toca una casilla y escribe. Toca otra vez para cambiar de dirección.');
    const { H, W } = s;
    const sol = Array.from({ length: H }, () => Array(W).fill(null));
    const words = s.placed.map((p, i) => { const cells = []; for (let j = 0; j < p.w.length; j++) { const r = p.r + (p.dir === 'v' ? j : 0), c = p.c + (p.dir === 'h' ? j : 0); sol[r][c] = p.w[j]; cells.push(r * W + c); } return { ...p, i, cells }; });
    const val = {};
    const fixed = {};
    let sel = words[0], pos = 0, ended = false, hints = 0, checks = 0;
    const clueTxt = h('button', { class: 'cb-txt', type: 'button', 'aria-label': 'Ver todas las definiciones' });
    const CHL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 5.5L8 12l6.5 6.5"/></svg>';
    const CHR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 5.5L16 12l-6.5 6.5"/></svg>';
    const prevB = h('button', { class: 'cb-nav', type: 'button', 'aria-label': 'Definición anterior', html: CHL });
    const nextB = h('button', { class: 'cb-nav', type: 'button', 'aria-label': 'Definición siguiente', html: CHR });
    const clueBar = h('div', { class: 'cluebar' }, prevB, clueTxt, nextB);
    const grid = h('div', { class: 'cw', style: { gridTemplateColumns: `repeat(${W},1fr)`, '--w': W } });
    const cellEl = {};
    for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
      const id = r * W + c;
      if (!sol[r][c]) { grid.append(h('div', { class: 'cwx' })); continue; }
      const st = words.find((w) => w.r === r && w.c === c);
      const b = h('button', { class: 'cwc', type: 'button' }, st ? h('i', {}, String(st.n)) : null, h('span', {}, ''));
      tap(b, () => select(id), 60);
      cellEl[id] = b; grid.append(b);
    }
    // Orden de las definiciones para las flechas; la lista completa se abre en una hoja
    const order = ['h', 'v'].flatMap((dir) => words.filter((w) => w.dir === dir).sort((a, b) => a.n - b.n));
    const step = (k) => { const i = order.indexOf(sel); sel = order[(i + k + order.length) % order.length]; pos = firstEmpty(sel); draw(); };
    tap(prevB, () => step(-1), 80); tap(nextB, () => step(1), 80);
    tap(clueTxt, () => {
      const clues = h('div', { class: 'clues' });
      for (const dir of ['h', 'v']) {
        const ws = words.filter((w) => w.dir === dir).sort((a, b) => a.n - b.n);
        if (!ws.length) continue;
        const box = h('div', {}, h('b', {}, dir === 'h' ? 'Horizontales' : 'Verticales'));
        for (const w of ws) { const li = h('button', { class: 'clue' + (w === sel ? ' on' : ''), type: 'button' }, h('i', {}, String(w.n)), `${w.d} (${w.w.length})`); tap(li, () => { hideSheet(); sel = w; pos = firstEmpty(w); draw(); }, 80); box.append(li); }
        clues.append(box);
      }
      const ok = h('button', { class: 'btn ghost mt', type: 'button', 'data-back': true }, 'Cerrar'); tap(ok, hideSheet);
      openSheet(h('div', { class: 'in' }, h('h3', {}, 'Definiciones'), clues, ok));
    }, 150);
    const firstEmpty = (w) => { const k = w.cells.findIndex((id) => !val[id]); return k < 0 ? 0 : k; };
    function select(id) {
      const here = words.filter((w) => w.cells.includes(id));
      if (!here.length) return;
      if (sel && sel.cells.includes(id) && sel.cells[pos] === id && here.length > 1) sel = here.find((w) => w !== sel);
      else if (!sel || !sel.cells.includes(id)) sel = here[0];
      pos = sel.cells.indexOf(id);
      draw();
    }
    function draw() {
      for (const [id, b] of Object.entries(cellEl)) {
        b.classList.toggle('inword', sel.cells.includes(+id));
        b.classList.toggle('cur', sel.cells[pos] === +id);
        b.querySelector('span').textContent = val[id] ? UP(val[id]) : '';
      }
      clueTxt.innerHTML = '';
      clueTxt.append(h('i', {}, `${sel.n} ${sel.dir === 'h' ? 'horizontal' : 'vertical'} · ${sel.w.length} letras`), h('span', {}, sel.d));
    }
    const allCells = Object.keys(cellEl).map(Number);
    const solved = () => allCells.every((id) => val[id] === sol[Math.floor(id / W)][id % W]);
    const finish = (gaveUp) => {
      if (ended) return; ended = true; kb.lock();
      const good = allCells.filter((id) => val[id] === sol[Math.floor(id / W)][id % W]).length;
      allCells.forEach((id) => { const ch = sol[Math.floor(id / W)][id % W]; if (val[id] !== ch) { cellEl[id].classList.add('fixme'); val[id] = ch; } });
      draw();
      const sc = gaveUp ? 0.6 * good / allCells.length : Math.max(0.4, 1 - hints * 0.05 - checks * 0.03);
      setTimeout(() => done({ score: sc, text: gaveUp ? `Tenías bien ${good} de ${allCells.length} casillas.<br>${words.map((w) => esc(UP(w.shown))).join(', ')}.` : '¡Crucigrama completo!' + (hints ? ` Con ${hints} ${hints === 1 ? 'pista' : 'pistas'}.` : '') }), gaveUp ? 900 : 500);
    };
    const kb = keyboard((k) => {
      if (ended) return;
      if (k === 'DEL') {
        const id = sel.cells[pos];
        if (val[id] && !fixed[id]) delete val[id];
        else if (pos > 0) { pos--; if (!fixed[sel.cells[pos]]) delete val[sel.cells[pos]]; }
        draw(); return;
      }
      const id = sel.cells[pos];
      if (!fixed[id]) { val[id] = k; cellEl[id].classList.remove('wrong'); }
      if (pos < sel.cells.length - 1) pos++;
      else { const nx = words.find((w) => w.cells.some((c) => !val[c])); if (nx && nx !== sel) { sel = nx; pos = firstEmpty(nx); } }
      draw();
      if (solved()) finish(false);
      else if (allCells.every((c) => val[c])) toast('Está todo lleno, pero alguna letra no encaja. Pulsa «Comprobar».');
    });
    const check = gbtn('Comprobar', () => { checks++; let bad = 0; allCells.forEach((id) => { if (val[id] && val[id] !== sol[Math.floor(id / W)][id % W]) { cellEl[id].classList.add('wrong'); bad++; } }); toast(bad ? `Hay ${bad} ${bad === 1 ? 'letra que no encaja' : 'letras que no encajan'} (en rojo).` : 'De momento, todo bien.'); });
    const hint = gbtn('Una letra', () => { const id = sel.cells.find((c) => val[c] !== sol[Math.floor(c / W)][c % W]); if (id == null) return; val[id] = sol[Math.floor(id / W)][id % W]; fixed[id] = 1; hints++; cellEl[id].classList.add('given'); cellEl[id].classList.remove('wrong'); draw(); if (solved()) finish(false); });
    el.append(fit(grid, W / H, 150, W * 48), clueBar, kb.el, gbar(check, hint, gbtn('Ver solución', () => finish(true))));
    draw();
  },
};

// ======================================================================
// Cuatro grupos: 16 palabras en 4 grupos ocultos
// ======================================================================
const GCOLORS = ['g1', 'g2', 'g3', 'g4'];
const grupos = {
  id: 'grupos', fam: 'lang', name: 'Cuatro grupos', themed: 'optional', game: true,
  gen({ lv, theme, C }) {
    const thematic = new Set(['futbol', 'pintura', 'cine', 'cofrade', 'instrumentos']);
    let cs = (C.lang.categories || []).filter((c) => c.words.length >= 6);
    const maxT = lv <= 1 ? 1 : lv <= 4 ? 2 : 3;
    const groups = [];
    const useTheme = theme && lv >= 1 && Math.random() < 0.5;
    if (useTheme) {
      const tw = themeWords(C, theme, (o) => o.w.length <= 9).map((o) => o.shown);
      if (tw.length >= 8) { groups.push({ name: `palabras ${THEME_WORD[theme] || 'del tema'}`, words: tw, all: tw }); cs = cs.filter((c) => !thematic.has(c.id)); }
    }
    const pool = shuffle(cs.filter((c) => (c.t || 1) <= maxT));
    for (const c of pool) {
      if (groups.length >= 4) break;
      if (lv <= 2 && groups.some((g) => g.group && g.group === c.group)) continue;
      groups.push({ name: c.name, words: c.words, all: c.words, group: c.group });
    }
    if (groups.length < 4) return null;
    // Cada palabra solo puede pertenecer a su grupo
    const inAll = (w, g) => groups.some((o) => o !== g && o.all.map(norm).includes(norm(w)));
    const chosen = [];
    for (const g of groups) {
      const ok = shuffle(g.words.filter((w) => !inAll(w, g) && w.length <= 11 && !/\s/.test(w)));
      if (ok.length < 4) return null;
      chosen.push({ name: g.name, words: ok.slice(0, 4) });
    }
    const tiles = shuffle(chosen.flatMap((g, gi) => g.words.map((w) => ({ w, g: gi }))));
    return { groups: chosen, tiles, items: [] };
  },
  mount(el, s, done) {
    instr(el, 'Forma cuatro grupos de cuatro palabras', 'Elige cuatro que tengan algo en común y pulsa «Comprobar».');
    const solvedBox = h('div', { class: 'gsolved' });
    const grid = h('div', { class: 'ggrid' });
    const info = h('div', { class: 'count' }, '');
    let tiles = s.tiles.slice();
    let sel = new Set();
    let mistakes = 0, solved = [], gaveUp = false, mine = 0;
    const longest = Math.max(...s.tiles.map((t) => t.w.length));
    grid.classList.toggle('narrow', longest > 12);
    const draw = () => {
      grid.innerHTML = '';
      tiles.forEach((t) => {
        const b = h('button', { class: 'gtile' + (sel.has(t) ? ' sel' : '') + (t.w.length > 8 ? ' long' : '') + (t.w.length > 10 ? ' xlong' : ''), type: 'button' }, t.w);
        tap(b, () => { if (sel.has(t)) sel.delete(t); else if (sel.size < 4) sel.add(t); draw(); }, 60);
        grid.append(b);
      });
      check.disabled = sel.size !== 4;
      info.textContent = mistakes ? `Intentos fallidos: ${mistakes}` : '';
    };
    const reveal = (gi) => {
      const g = s.groups[gi];
      solved.push(gi);
      solvedBox.append(h('div', { class: 'gband ' + GCOLORS[solved.length - 1] }, h('b', {}, g.name[0].toUpperCase() + g.name.slice(1)), h('span', {}, g.words.join(' · '))));
      tiles = tiles.filter((t) => t.g !== gi);
    };
    const finish = () => {
      const sc = gaveUp ? 0.15 * mine : Math.max(0.4, 1 - 0.12 * mistakes);
      setTimeout(() => done({ score: sc, text: gaveUp ? 'Aquí tienes los cuatro grupos.' : mistakes ? `¡Resuelto! Con ${mistakes} ${mistakes === 1 ? 'intento fallido' : 'intentos fallidos'}.` : '¡Resuelto sin ningún fallo!' }), 700);
    };
    const check = h('button', { class: 'btn', type: 'button', disabled: true }, 'Comprobar');
    tap(check, () => {
      if (sel.size !== 4) return;
      const gs = [...sel].map((t) => t.g);
      const cnt = {}; gs.forEach((g) => (cnt[g] = (cnt[g] || 0) + 1));
      const best = Math.max(...Object.values(cnt));
      if (best === 4) { reveal(gs[0]); sel = new Set(); draw(); if (solved.length === 4) finish(); else if (solved.length === 3) { reveal(tiles[0].g); draw(); finish(); } return; }
      mistakes++;
      grid.classList.remove('shake'); void grid.offsetWidth; grid.classList.add('shake');
      toast(best === 3 ? '¡Casi! Te falta una.' : 'Esas cuatro no forman grupo.');
      draw();
    });
    const give = gbtn('Ver solución', () => { gaveUp = true; mine = solved.length; for (let gi = 0; gi < 4; gi++) if (!solved.includes(gi)) reveal(gi); sel = new Set(); draw(); finish(); });
    el.append(solvedBox, grid, info, h('div', { class: 'grow' }), check, gbar(gbtn('Mezclar', () => { tiles = shuffle(tiles); draw(); }), gbtn('Deseleccionar', () => { sel = new Set(); draw(); }), give));
    draw();
  },
};

// ======================================================================
// Sopa de letras
// ======================================================================
const sopa = {
  id: 'sopa', fam: 'lang', name: 'Sopa de letras', themed: true, game: true,
  gen({ lv, theme, C }) {
    const n = tier(lv, [8, 8, 9, 9, 10, 10, 10, 11, 11, 11]);
    const nw = tier(lv, [5, 6, 6, 7, 8, 8, 9, 10, 11, 12]);
    let dirs = [[0, 1], [1, 0]];
    if (lv >= 2) dirs = dirs.concat([[1, 1], [-1, 1]]);
    if (lv >= 5) dirs = dirs.concat([[0, -1], [-1, 0], [-1, -1], [1, -1]]);
    const ws = shuffle(themeWords(C, theme, (o) => o.w.length >= 3 && o.w.length <= n));
    if (ws.length < nw) return null;
    for (let t = 0; t < 20; t++) {
      const G = Array(n * n).fill('');
      const placed = [];
      for (const o of ws) {
        if (placed.length >= nw) break;
        let done = false;
        for (let k = 0; k < 80 && !done; k++) {
          const [dr, dc] = pick(dirs);
          const r = rnd(n), c = rnd(n);
          const er = r + dr * (o.w.length - 1), ec = c + dc * (o.w.length - 1);
          if (er < 0 || ec < 0 || er >= n || ec >= n) continue;
          let ok = true;
          for (let i = 0; i < o.w.length; i++) { const ch = G[(r + dr * i) * n + c + dc * i]; if (ch && ch !== o.w[i]) { ok = false; break; } }
          if (!ok) continue;
          const cells = [];
          for (let i = 0; i < o.w.length; i++) { const p = (r + dr * i) * n + c + dc * i; G[p] = o.w[i]; cells.push(p); }
          placed.push({ w: o.w, shown: o.shown, cells });
          done = true;
        }
      }
      if (placed.length < nw) continue;
      for (let p = 0; p < n * n; p++) if (!G[p]) G[p] = randLetter();
      return { n, grid: G, words: placed.sort((a, b) => a.w.localeCompare(b.w)), items: [] };
    }
    return null;
  },
  mount(el, s, done) {
    instr(el, `Encuentra las ${s.words.length} palabras`, 'Toca la primera letra y después la última (o arrastra de una a otra).');
    const n = s.n;
    const g = h('div', { class: 'sgrid', style: { gridTemplateColumns: `repeat(${n},1fr)` } });
    const cells = s.grid.map((ch, p) => { const c = h('div', { class: 'scell', 'data-p': p }, UP(ch)); g.append(c); return c; });
    const list = h('div', { class: 'swords' });
    const wEls = s.words.map((w) => { const x = h('span', { class: 'sw' }, UP(w.shown)); list.append(x); return x; });
    const found = new Set();
    let start = null, downP = null, ended = false;
    const cellAt = (e) => { const t = document.elementFromPoint(e.clientX, e.clientY); return t && t.dataset && t.dataset.p != null ? +t.dataset.p : null; };
    const line = (a, b) => {
      const ra = Math.floor(a / n), ca = a % n, rb = Math.floor(b / n), cb = b % n;
      const dr = Math.sign(rb - ra), dc = Math.sign(cb - ca);
      const len = Math.max(Math.abs(rb - ra), Math.abs(cb - ca));
      if (!(ra === rb || ca === cb || Math.abs(rb - ra) === Math.abs(cb - ca))) return null;
      return Array.from({ length: len + 1 }, (_, i) => (ra + dr * i) * n + ca + dc * i);
    };
    const tryPair = (a, b) => {
      const ln = line(a, b);
      cells.forEach((c) => c.classList.remove('start'));
      if (!ln) { toast('Las letras deben estar en línea recta.'); return; }
      const key = ln.join(','), rev = ln.slice().reverse().join(',');
      const wi = s.words.findIndex((w, i) => !found.has(i) && (w.cells.join(',') === key || w.cells.join(',') === rev));
      if (wi < 0) { const tx = ln.map((p) => s.grid[p]).join(''); const alt = s.words.findIndex((w, i) => !found.has(i) && (w.w === tx || w.w === [...tx].reverse().join(''))); if (alt < 0) { g.classList.remove('shake'); void g.offsetWidth; g.classList.add('shake'); return; } return mark(alt, ln); }
      mark(wi, s.words[wi].cells);
    };
    const mark = (wi, ln) => {
      found.add(wi);
      const col = 'f' + (found.size % 5);
      ln.forEach((p) => cells[p].classList.add('found', col));
      wEls[wi].classList.add('done');
      if (found.size === s.words.length) end(false);
    };
    const end = (gaveUp) => {
      if (ended) return; ended = true;
      if (gaveUp) s.words.forEach((w, i) => { if (!found.has(i)) w.cells.forEach((p) => cells[p].classList.add('miss')); });
      setTimeout(() => done({ score: found.size / s.words.length, text: found.size === s.words.length ? '¡Las has encontrado todas!' : `Has encontrado ${found.size} de ${s.words.length}.` }), gaveUp ? 1200 : 500);
    };
    g.addEventListener('pointerdown', (e) => { if (ended) return; downP = cellAt(e); if (downP != null) cells[downP].classList.add('press'); });
    g.addEventListener('pointerup', (e) => {
      if (ended) return;
      cells.forEach((c) => c.classList.remove('press'));
      const up = cellAt(e);
      if (downP == null || up == null) { downP = null; return; }
      if (up !== downP) { start = null; tryPair(downP, up); }
      else if (start == null) { start = up; cells[up].classList.add('start'); }
      else if (start === up) { start = null; cells[up].classList.remove('start'); }
      else { const a = start; start = null; tryPair(a, up); }
      downP = null;
    });
    g.addEventListener('pointercancel', () => { downP = null; cells.forEach((c) => c.classList.remove('press')); });
    el.append(fit(g, 1, 220, 480), list, gbar(gbtn('Terminar', () => end(true))));
  },
};

export default [escondida, atril, vecinas, crucigrama, grupos, sopa];
