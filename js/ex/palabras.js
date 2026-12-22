// Juegos de palabras: palabra escondida, atril de letras, letras vecinas, crucigrama, cuatro grupos y sopa de letras.
// Mecánicas propias; el tema solo aporta el vocabulario y las pistas.
import { h, tap, toast, fit, openSheet, hideSheet, rules } from '../ui.js';
import { zoomable } from '../zoom.js';
import { pick, sample, shuffle, tier, esc, rnd, norm, listaY, weighted } from '../util.js';
import { drawWords, bank, NAME_OF, THEME_WORD } from './vocab.js';
import { anim, deal, flip, flyIn, ghostFly, pop, wave, burst, trail, touch } from '../anim.js';

const UP = (w) => w.toUpperCase();
const DEL_ICON = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5h11a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H9l-6-7z"/><path d="M12 9l5 6M17 9l-5 6"/></svg>';
// Frecuencia aproximada de las letras en español (para rellenar tableros)
const FREQ = { a: 12.5, b: 1.4, c: 4.4, d: 5.6, e: 13.2, f: 0.7, g: 1.0, h: 0.8, i: 6.2, j: 0.4, l: 5.0, m: 3.0, n: 6.7, ñ: 0.3, o: 8.7, p: 2.5, q: 0.3, r: 6.9, s: 7.6, t: 4.6, u: 3.9, v: 0.9, y: 0.7, z: 0.5 };
const LETTERS = Object.keys(FREQ);
const randLetter = () => weighted(LETTERS, (l) => FREQ[l]);

// Teclado como el del móvil (QWERTY con Ñ). La zona que responde al dedo es mayor que la tecla que se ve.
export function keyboard(onKey) {
  const el = h('div', { class: 'kbd' });
  const keys = {};
  ['QWERTYUIOP', 'ASDFGHJKLÑ', 'ZXCVBNM'].forEach((r, ri) => {
    const row = h('div', { class: 'krow' }, ri === 2 ? h('i', { class: 'kgap' }) : null);
    for (const ch of r) { const b = h('button', { class: 'key', type: 'button' }, ch); tap(b, () => onKey(ch.toLowerCase()), 40); keys[ch.toLowerCase()] = b; row.append(b); }
    if (ri === 2) { const d = h('button', { class: 'key wide', type: 'button', 'aria-label': 'Borrar', html: DEL_ICON }); tap(d, () => onKey('DEL'), 40); row.append(d); }
    el.append(row);
  });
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
  id: 'escondida', fam: 'lang', name: 'Palabra escondida', themed: 'elegida', game: true, long: true,
  gen({ lv, theme, mix, C, recent }) {
    if (C.dict().all.size < 5000) return null; // sin diccionario (contenido aún sin descargar)
    const [mn, mx] = tier(lv, [[5, 5], [5, 5], [5, 5], [5, 6], [5, 6], [6, 6], [6, 7], [6, 7], [7, 7], [7, 7]]);
    const ok = (o) => o.w.length >= mn && o.w.length <= mx && !recent.has('es:' + o.w);
    // Al subir de nivel salen más términos propios y nombres. Las que no tienen definición no dan pista: solo desde el nivel 3
    const share = lv <= 2 ? [5, 4, 1, 0] : lv <= 5 ? [3, 5, 2, 2] : [2, 5, 3, 3];
    const [o] = drawWords(C, { theme, mix }, 1, ok, { share });
    if (!o) return null;
    return { word: o.w, shown: o.shown, hint: o.d, proper: !!o.proper, from: o.from, tries: lv <= 1 ? 7 : 6, showHint: lv <= 2, items: ['es:' + o.w] };
  },
  mount(el, s, done, { C }) {
    const L = s.word.length;
    const what = s.proper ? `Un nombre propio${s.from ? ' ' + NAME_OF[s.from] : ''}` : s.from ? `Una palabra ${THEME_WORD[s.from]}` : 'Una palabra';
    rules(el, `${what} de ${L} letras`, 'Verde: en su sitio. Ocre: en otro sitio. Gris: no está. Toca una letra para cambiarla antes de enviar.', { keep: true });
    const hintBox = h('div', { class: 'hint' + (s.showHint ? '' : ' hidden') }, h('b', {}, 'Pista: '), s.hint || '');
    const board = h('div', { class: 'wboard', style: { '--n': L } });
    const rows = Array.from({ length: s.tries }, (_, ri) => {
      const r = h('div', { class: 'wrow' });
      const cells = Array.from({ length: L }, (_, i) => { const c = h('div', { class: 'wcell' }); tap(c, () => choose(ri, i), 60); r.append(c); return c; });
      board.append(r); return { r, cells };
    });
    // cur: letras escritas en la fila (puede haber huecos). pos: casilla donde irá la próxima letra; -1 si está todo lleno.
    let row = 0, cur = Array(L).fill(''), pos = 0, busy = false, over = false, usedHint = s.showHint;
    const nextEmpty = (from) => { for (let k = 0; k < L; k++) { const i = (from + k) % L; if (!cur[i]) return i; } return -1; };
    const paint = () => rows[row].cells.forEach((c, i) => { c.textContent = cur[i] ? UP(cur[i]) : ''; c.classList.toggle('filled', !!cur[i]); c.classList.toggle('sel', i === pos && !busy && !over); });
    const start = () => { cur = Array(L).fill(''); pos = 0; busy = false; rows.forEach((x, i) => x.r.classList.toggle('now', i === row)); paint(); };
    function choose(ri, i) {
      if (over || busy || ri !== row) return;
      pos = pos === i && cur[i] ? nextEmpty(i) : i; // tocar otra vez la letra elegida la suelta
      paint();
    }
    const finish = (won) => {
      over = true; kb.lock(); okBtn.disabled = give.disabled = true; rows[row].r.classList.remove('now'); rows[row].cells.forEach((c) => c.classList.remove('sel'));
      if (won) { wave(rows[row].cells, { up: 12 }); burst(rows[row].cells[Math.floor(L / 2)], { n: 18, spread: 90 }); }
      const sc = won ? Math.max(0.55, 1 - 0.08 * row - (usedHint && !s.showHint ? 0.05 : 0)) : 0.2;
      setTimeout(() => done({ score: sc, text: `${won ? '¡La has encontrado!' : 'Esta vez se ha resistido.'} La palabra era <b>${esc(UP(s.shown))}</b>.${s.hint ? '<br>' + esc(s.hint) + (/[!?.]$/.test(s.hint) ? '' : '.') : ''}` }), won ? 900 : 600);
    };
    const type = (k) => {
      if (over || busy) return;
      if (k === 'DEL') {
        // Borra la letra elegida; si no hay ninguna elegida, la última; si la casilla está vacía, la de antes
        if (pos < 0) pos = L - 1;
        else if (!cur[pos] && pos > 0) pos--;
        cur[pos] = ''; paint(); return;
      }
      if (k === 'ENTER') {
        const guess = cur.join('');
        if (guess.length < L) { toast(`Faltan letras: la palabra tiene ${L}.`); return; }
        if (guess !== s.word && !C.dict().accepts(guess)) { rows[row].r.classList.remove('shake'); void rows[row].r.offsetWidth; rows[row].r.classList.add('shake'); toast('Esa palabra no está en el diccionario.'); return; }
        const res = evaluate(guess, s.word);
        const won = guess === s.word, last = row === s.tries - 1;
        busy = true; paint();
        rows[row].cells.forEach((c, i) => { setTimeout(() => { c.classList.add('rev', res[i]); }, i * 120); kb.mark(guess[i], res[i]); });
        setTimeout(() => { if (over) return; if (won || last) finish(won); else { row++; start(); } }, L * 120 + 150);
        return;
      }
      if (pos < 0) { toast('Toca la letra que quieras cambiar.'); return; }
      const at = pos;
      cur[at] = k; pos = nextEmpty(at + 1); paint(); pop(rows[row].cells[at], { ms: 170 });
    };
    const kb = keyboard(type);
    const okBtn = h('button', { class: 'btn small main kenter', type: 'button' }, 'Enviar'); tap(okBtn, () => type('ENTER'), 250);
    const hintBtn = gbtn('Ver una pista', () => {
      hintBox.classList.remove('hidden'); usedHint = true; hintBtn.remove();
      const help = el.querySelector('.instr small'); if (help) help.remove(); // la pista ocupa el sitio de la explicación: el tablero no encoge
    });
    // Está al lado de «Enviar»: pide un segundo toque para no terminar la partida sin querer
    let sure = false;
    const give = gbtn('Ver la palabra', () => {
      if (over || busy) return;
      if (sure) { finish(false); return; }
      sure = true; give.textContent = '¿Seguro? Toca otra vez';
      setTimeout(() => { sure = false; give.textContent = 'Ver la palabra'; }, 3000);
    });
    el.append(hintBox, fit(board, L / s.tries, 150, L * 58), kb.el, gbar(s.showHint || !s.hint ? null : hintBtn, give, okBtn));
    start(); deal(rows.map((r) => r.r), { step: 45 });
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
// Atril y Letras vecinas: lo que se lleva, la meta (depende del nivel, no es el máximo) y cuántas se pueden formar.
// total son las del diccionario del juego; como al escribir valen aún más, se dice «más de» y en números redondos
function goalHead(s) {
  const mine = h('b'), over = h('small'), goal = h('b'), many = s.total > 20 ? Math.floor((s.total - 1) / 10) * 10 : s.total - 1;
  const el = h('div', { class: 'foundhead' }, h('div', {}, mine, over), h('div', {}, goal, h('small', {}, `Se pueden formar más de ${many}`)));
  return { el, set(n) {
    mine.textContent = `Tus palabras: ${n}`;
    over.textContent = n > s.goal ? `${n - s.goal} más que la meta` : `De ${s.minLen} letras o más`;
    goal.textContent = n >= s.goal ? 'Meta conseguida' : `Se piden ${s.goal}`; el.classList.toggle('ok', n >= s.goal);
  } };
}
// Al llegar a la meta no se corta la partida (salvo con reloj): se puede seguir buscando o terminar
function goalDone(endBtn) {
  endBtn.classList.replace('ghost', 'sec'); pop(endBtn, { to: 1.08, delay: 250 });
  toast('¡Meta conseguida! Cada palabra más da monedas extra. Cuando quieras, pulsa «Terminar».', 4200);
}
const mixed = (w) => { const l = shuffle(w.split('')); return l.join('') === w ? l.reverse() : l; };
const atril = {
  id: 'atril', fam: 'lang', name: 'Atril de letras', themed: 'elegida', game: true,
  gen({ lv, theme, mix, C, recent }) {
    if (C.dict().all.size < 5000) return null; // sin diccionario (contenido aún sin descargar)
    const dict = C.dict();
    const minLen = lv <= 1 ? 3 : 4;
    const goal = tier(lv, [4, 5, 5, 6, 6, 7, 8, 8, 9, 10]);
    const [mn, mx] = lv <= 2 ? [6, 7] : [7, 8];
    const common = new Set(dict.common);
    let cands = drawWords(C, { theme, mix }, theme ? 60 : 30, (o) => o.w.length >= mn && o.w.length <= mx && !recent.has('at:' + o.w));
    // Con temática, las fichas salen de una palabra suya: mejor si con ellas se forman varias más de la misma
    const own = C.dict().of(theme), ownSubs = (o) => subWords(o.w, own, minLen);
    if (theme) cands = shuffle(cands.map((o) => [ownSubs(o).length, o]).sort((a, b) => b[0] - a[0]).slice(0, 25).map(([, o]) => o));
    else cands = cands.concat(shuffle(dict.common.filter((w) => w.length >= mn && w.length <= mx)).slice(0, 30).map((w) => ({ w, shown: w, d: null })));
    for (const o of cands.slice(0, 40)) {
      const subs = subWords(o.w, dict, minLen);
      const nice = subs.filter((w) => common.has(w) || w === o.w);
      if (nice.length >= goal + 2) {
        return { seed: o.w, shown: o.shown, hint: o.d, letters: mixed(o.w), minLen, goal, total: subs.length, nice: theme ? ownSubs(o) : nice.slice(0, 400), items: ['at:' + o.w] };
      }
    }
    return null;
  },
  mount(el, s, done, { C, clocked }) {
    rules(el, `Forma al menos ${s.goal} palabras con estas letras`, `De ${s.minLen} letras o más. Cada ficha se usa una vez por palabra.`);
    const dict = C.dict();
    const found = [];
    const cur = h('div', { class: 'atril-cur', 'data-ph': 'Toca las fichas' });
    const rack = h('div', { class: 'rack' });
    const list = h('div', { class: 'found fill' });
    const head = goalHead(s);
    let letters = s.letters.slice();
    let ids = letters.map((_, i) => i); // identidad de cada ficha, para animarlas al mezclar
    let picked = [];
    const tileOf = (box, id) => [...box.children].find((b) => b.dataset.k === String(id));
    const draw = () => {
      rack.innerHTML = ''; cur.innerHTML = '';
      letters.forEach((ch, i) => {
        const used = picked.includes(i);
        const b = h('button', { class: 'ltile' + (used ? ' used' : ''), type: 'button', 'data-k': ids[i] }, UP(ch));
        tap(b, () => { if (!picked.includes(i)) { const from = b.getBoundingClientRect(); flip(() => cur.children, () => { picked.push(i); draw(); }, { enter: false, ms: 200 }); flyIn(tileOf(cur, ids[i]), from); } }, 60);
        rack.append(b);
      });
      picked.forEach((i, k) => { const b = h('button', { class: 'ltile small', type: 'button', 'data-k': ids[i] }, UP(letters[i])); tap(b, () => { const from = b.getBoundingClientRect(); flip(() => cur.children, () => { picked.splice(k, 1); draw(); }, { enter: false, ms: 200 }); flyIn(tileOf(rack, ids[i]), from); }, 60); cur.append(b); });
      head.set(found.length);
    };
    const word = () => picked.map((i) => letters[i]).join('');
    let ended = false;
    const end = (byUser) => {
      if (ended) return; ended = true;
      const missing = s.nice.filter((w) => !found.includes(w)).sort((a, b) => b.length - a.length).slice(0, 6).map(UP);
      const sc = Math.min(1, found.length / s.goal);
      const seedTxt = found.includes(s.seed) ? '' : `<br>Con todas las fichas se podía formar <b>${esc(UP(s.shown))}</b>.`;
      done({ score: sc, more: Math.max(0, found.length - s.goal), text: (found.length >= s.goal ? `¡Meta conseguida! Has formado ${found.length} palabras.` : `Has formado ${found.length} palabras y la meta eran ${s.goal}.`) + seedTxt + (byUser && missing.length ? `<br>Otras posibles: ${esc(listaY(missing))}.` : '') });
    };
    const accept = () => {
      const w = word();
      if (w.length < s.minLen) { toast(`Las palabras deben tener al menos ${s.minLen} letras.`); return; }
      if (found.includes(w)) { toast('Esa ya la tienes.'); return; }
      if (!dict.accepts(w)) { cur.classList.remove('shake'); void cur.offsetWidth; cur.classList.add('shake'); toast('Esa palabra no está en el diccionario del juego.'); return; }
      found.push(w);
      const chip = h('span', { class: 'chip found-w' + (w === s.seed ? ' star' : '') }, UP(w));
      list.append(chip); list.scrollTop = list.scrollHeight;
      [...cur.children].forEach((t, k) => ghostFly(t, chip, { delay: k * 28, scale: .45, fade: true, arc: 14 }));
      pop(chip, { from: .4, delay: 260 }); if (w === s.seed) burst(chip, { delay: 300 });
      if (w === s.seed) toast('¡Has usado todas las fichas!');
      const back = picked.map((i) => ids[i]);
      picked = []; draw(); deal(back.map((id) => tileOf(rack, id)), { from: 'crece', step: 25, delay: 120 });
      if (found.length >= s.total || (clocked && found.length >= s.goal)) setTimeout(() => end(false), 500);
      else if (found.length === s.goal) goalDone(endBtn);
    };
    const okBtn = h('button', { class: 'btn', type: 'button' }, 'Enviar'); tap(okBtn, accept);
    const endBtn = gbtn('Terminar', () => end(true));
    el.append(cur, rack, head.el, list, okBtn,
      gbar(gbtn('Borrar', () => {
        const from = picked.map((i) => [ids[i], tileOf(cur, ids[i]).getBoundingClientRect()]);
        picked = []; draw(); from.forEach(([id, r], k) => flyIn(tileOf(rack, id), r, { delay: k * 20 }));
      }), gbtn('Mezclar', () => flip(() => rack.children, () => { const p = shuffle(letters.map((_, i) => i)); letters = p.map((i) => letters[i]); ids = p.map((i) => ids[i]); picked = []; draw(); }, { ms: 380, step: 18 })), endBtn));
    draw(); deal(rack.children, { from: 'arriba', step: 45 });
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
// Tablero de una temática: se esconden varias de sus palabras, que pueden compartir letras, y se rellena el resto
function themeGrid(C, { n, minLen, goal, theme, recent }) {
  const own = C.dict().of(theme);
  let best = null;
  for (let t = 0; t < 14; t++) {
    const tw = drawWords(C, { theme }, 40, (o) => o.w.length >= minLen && o.w.length <= (n === 4 ? 6 : 8) && !recent.has('ve:' + o.w), { share: [4, 4, 2, 4] });
    const grid = Array(n * n).fill(''), put = [];
    for (const o of tw) { const path = overlapPath(n, o.w, grid); if (path) { path.forEach((p, i) => { grid[p] = o.w[i]; }); put.push(o); } }
    for (let p = 0; p < n * n; p++) if (!grid[p]) grid[p] = randLetter();
    const nice = [...new Set([...boardWords(grid, n, own, minLen), ...put.map((o) => o.w)])];
    if (put.length && (!best || nice.length > best.nice.length)) best = { grid, nice, put };
  }
  if (!best) return null;
  const { grid, nice, put } = best, words = [...new Set([...boardWords(grid, n, C.dict(), minLen), ...nice])];
  if (words.length < goal + 4) return null;
  // La que se anuncia como escondida: la más larga de las que tienen definición
  const o = put.slice().sort((a, b) => (b.d ? 100 : 0) + b.w.length - (a.d ? 100 : 0) - a.w.length)[0];
  return { n, grid, minLen, goal, total: words.length, words, nice, planted: o.w, plantedShown: o.shown, hint: o.d, items: put.map((x) => 've:' + x.w) };
}
// Camino para una palabra entre casillas vecinas, aprovechando las letras que ya estén puestas
function overlapPath(n, w, grid) {
  let best = null, bs = -1;
  const go = (path, used, i) => {
    if (i === w.length) { if (used > bs) { bs = used; best = path.slice(); } return; }
    const p = path[i - 1], r = Math.floor(p / n), c = p % n;
    for (const [dr, dc] of shuffle(DIRS8).slice(0, 5)) {
      const a = r + dr, b = c + dc, q = a * n + b;
      if (a < 0 || b < 0 || a >= n || b >= n || path.includes(q) || (grid[q] && grid[q] !== w[i])) continue;
      path.push(q); go(path, used + (grid[q] ? 1 : 0), i + 1); path.pop();
      if (++steps > 900) return;
    }
  };
  let steps = 0;
  for (const p of shuffle([...grid.keys()])) if (!grid[p] || grid[p] === w[0]) { go([p], grid[p] ? 1 : 0, 1); if (steps > 900) break; }
  return best;
}
const vecinas = {
  id: 'vecinas', fam: 'lang', name: 'Letras vecinas', themed: 'elegida', game: true,
  gen({ lv, theme, mix, C, recent }) {
    if (C.dict().all.size < 5000) return null; // sin diccionario (contenido aún sin descargar)
    const n = lv <= 4 ? 4 : 5;
    const minLen = lv <= 2 ? 3 : 4;
    const goal = tier(lv, [5, 5, 6, 6, 7, 7, 8, 8, 9, 10]);
    if (theme) return themeGrid(C, { n, minLen, goal, theme, recent });
    const dict = C.dict();
    const common = new Set(dict.common);
    const tw = drawWords(C, { mix }, 25, (o) => o.d && o.w.length >= 4 && o.w.length <= (n === 4 ? 7 : 8) && !recent.has('ve:' + o.w));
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
        return { n, grid, minLen, goal, total: words.length, words, nice, planted: planted ? planted.w : null, plantedShown: planted ? planted.shown : null, hint: planted ? planted.d : null, items: planted ? ['ve:' + planted.w] : [] };
      }
    }
    return null;
  },
  mount(el, s, done, { C, clocked }) {
    rules(el, `Encuentra al menos ${s.goal} palabras uniendo letras vecinas`, 'Toca letras que se toquen, también en diagonal. Toca la última para quitarla.');
    const dict = C.dict();
    const valid = new Set(s.words);
    const found = [];
    let path = [];
    const cur = h('div', { class: 'vec-cur' });
    const g = h('div', { class: 'vgrid', style: { gridTemplateColumns: `repeat(${s.n},minmax(0,1fr))` } });
    const adj = (a, b) => Math.abs(Math.floor(a / s.n) - Math.floor(b / s.n)) <= 1 && Math.abs((a % s.n) - (b % s.n)) <= 1;
    const cells = s.grid.map((ch, p) => {
      const b = h('button', { class: 'vcell', type: 'button' }, h('span', {}, UP(ch)));
      tap(b, () => {
        const k = path.indexOf(p);
        if (k >= 0) { path = path.slice(0, k); draw(); return; }
        if (path.length && !adj(path[path.length - 1], p)) { path = [p]; draw(); return; }
        path.push(p); draw(); pop(b, { to: 1.08, ms: 170 });
      }, 60);
      g.append(b); return b;
    });
    // Además de tocar, se puede arrastrar el dedo de letra en letra (volver a la anterior la quita)
    const line = trail(g);
    let drag = null;
    const cellAt = (e) => { const t = document.elementFromPoint(e.clientX, e.clientY), c = t && t.closest('.vcell'); if (!c || !g.contains(c)) return -1; const r = c.getBoundingClientRect(); return Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) < r.width * .46 ? cells.indexOf(c) : -1; };
    g.addEventListener('pointerdown', (e) => { drag = { from: cellAt(e), on: false }; if (g.hasPointerCapture && g.hasPointerCapture(e.pointerId)) g.releasePointerCapture(e.pointerId); });
    g.addEventListener('pointermove', (e) => {
      if (!drag || drag.from < 0 || ended) return;
      const p = cellAt(e);
      if (p < 0 || (!drag.on && p === drag.from)) return;
      if (!drag.on) { drag.on = true; path = [drag.from]; }
      const last = path[path.length - 1];
      if (p === last) return;
      if (path.length > 1 && p === path[path.length - 2]) path.pop();
      else if (!path.includes(p) && adj(last, p)) { path.push(p); pop(cells[p], { to: 1.08, ms: 160 }); touch(); } else return;
      draw();
    });
    const drop = () => { const d = drag; drag = null; if (!d || !d.on || ended) return; const w = word(); if (w.length >= s.minLen && !found.includes(w) && (valid.has(w) || dict.accepts(w))) accept(); };
    g.addEventListener('pointerup', drop); g.addEventListener('pointercancel', () => { drag = null; });
    const word = () => path.map((p) => s.grid[p]).join('');
    const head = goalHead(s);
    const list = h('div', { class: 'found two' });
    const draw = () => {
      line.set(path.map((p) => cells[p]), 9);
      cells.forEach((c, p) => { const k = path.indexOf(p); c.classList.toggle('on', k >= 0); c.classList.toggle('last', k === path.length - 1 && k >= 0); });
      cur.textContent = path.length ? UP(word()) : ' ';
      head.set(found.length);
    };
    // La palabra escondida es un extra, aparte de la meta: por eso va en su propio recuadro y con ese nombre
    const extra = h('b', {}, `Extra: palabra escondida de ${s.planted ? s.planted.length : 0} letras`);
    const hintBox = s.hint ? h('div', { class: 'hint extra' }, extra, `Pista: ${s.hint}`) : null;
    let ended = false;
    const end = (byUser) => {
      if (ended) return; ended = true;
      const missing = s.nice.filter((w) => !found.includes(w)).sort((a, b) => b.length - a.length).slice(0, 6).map(UP);
      const gotPlanted = s.planted && found.includes(s.planted);
      done({
        score: Math.min(1, found.length / s.goal + (gotPlanted ? 0.1 : 0)),
        more: Math.max(0, found.length - s.goal), hidden: !!gotPlanted,
        text: (found.length >= s.goal ? `¡Meta conseguida! Has encontrado ${found.length} palabras.` : `Has encontrado ${found.length} palabras y la meta eran ${s.goal}.`)
          + (s.planted ? (gotPlanted ? ' Y además el extra, la palabra escondida.' : `<br>El extra, la palabra escondida, era <b>${esc(UP(s.plantedShown))}</b>.`) : '')
          + (byUser && missing.length ? `<br>Otras posibles: ${esc(listaY(missing))}.` : ''),
      });
    };
    const accept = () => {
      const w = word();
      if (!w) return;
      if (w.length < s.minLen) { toast(`Las palabras deben tener al menos ${s.minLen} letras.`); return; }
      if (found.includes(w)) { toast('Esa ya la tienes.'); path = []; draw(); return; }
      if (!valid.has(w) && !dict.accepts(w)) { cur.classList.remove('shake'); void cur.offsetWidth; cur.classList.add('shake'); toast('Esa palabra no está en el diccionario del juego.'); return; }
      found.push(w);
      const isP = w === s.planted;
      const chip = h('span', { class: 'chip found-w' + (isP ? ' star' : '') }, UP(w));
      list.append(chip); list.scrollTop = list.scrollHeight;
      wave(path.map((p) => cells[p]), { step: 40 });
      path.forEach((p, k) => ghostFly(cells[p], chip, { delay: k * 30, scale: .3, fade: true, ms: 380 }));
      pop(chip, { from: .4, delay: 300 }); if (isP) burst(chip, { delay: 340 });
      if (isP) { toast('¡Extra conseguido! Era la palabra escondida.'); if (hintBox) { hintBox.classList.add('done'); extra.textContent = 'Extra conseguido: ' + UP(s.plantedShown); } }
      path = []; draw();
      if (found.length >= s.total || (clocked && found.length >= s.goal)) setTimeout(() => end(false), 500);
      else if (found.length === s.goal) goalDone(endBtn);
    };
    const okBtn = h('button', { class: 'btn small main', type: 'button' }, 'Enviar'); tap(okBtn, accept);
    const endBtn = gbtn('Terminar', () => end(true));
    el.append(head.el, list);
    if (hintBox) el.append(hintBox);
    el.append(cur, fit(g, 1, 200, 420), gbar(gbtn('Borrar', () => { path = []; draw(); }), okBtn, endBtn));
    draw(); deal(cells, { from: 'crece', step: 22 });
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
  id: 'crucigrama', fam: 'lang', name: 'Crucigrama breve', themed: 'elegida', game: true, long: true,
  gen({ lv, theme, mix, C }) {
    const want = tier(lv, [5, 5, 6, 6, 7, 7, 8, 8, 9, 9]);
    const ws = drawWords(C, { theme, mix }, want + 8, (o) => o.w.length >= 3 && o.w.length <= 8 && o.d, { share: [4, lv >= 3 ? 4 : 0, 0, 0] });
    if (ws.length < want + 2) return null;
    const cw = buildCrossword(ws, want);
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
    rules(el, 'Completa el crucigrama', 'Toca una casilla y escribe. Toca otra vez para cambiar de dirección.');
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
      zoom.reveal(cellEl[sel.cells[pos]]);
      clueTxt.append(h('i', {}, `${sel.n} ${sel.dir === 'h' ? 'horizontal' : 'vertical'} · ${sel.w.length} letras`), h('span', {}, sel.d));
    }
    const allCells = Object.keys(cellEl).map(Number);
    const zoom = zoomable(grid);
    const solved = () => allCells.every((id) => val[id] === sol[Math.floor(id / W)][id % W]);
    const finish = (gaveUp) => {
      if (ended) return; ended = true; kb.lock();
      const good = allCells.filter((id) => val[id] === sol[Math.floor(id / W)][id % W]).length;
      allCells.forEach((id) => { const ch = sol[Math.floor(id / W)][id % W]; if (val[id] !== ch) { cellEl[id].classList.add('fixme'); val[id] = ch; } });
      draw();
      wave(allCells.slice().sort((a, b) => (Math.floor(a / W) + a % W) - (Math.floor(b / W) + b % W)).map((id) => cellEl[id]), { step: 14, up: 7 });
      if (!gaveUp) burst(grid, { n: 22, spread: 120 });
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
      if (!fixed[id]) { val[id] = k; cellEl[id].classList.remove('wrong'); pop(cellEl[id].querySelector('span'), { from: 1.9, ms: 180 }); }
      if (pos < sel.cells.length - 1) pos++;
      else { const nx = words.find((w) => w.cells.some((c) => !val[c])); if (nx && nx !== sel) { sel = nx; pos = firstEmpty(nx); } }
      draw();
      if (solved()) finish(false);
      else if (allCells.every((c) => val[c])) toast('Está todo lleno, pero alguna letra no encaja. Pulsa «Ver fallos».');
    });
    const check = gbtn('Ver fallos', () => { checks++; let bad = 0; allCells.forEach((id) => { if (val[id] && val[id] !== sol[Math.floor(id / W)][id % W]) { cellEl[id].classList.add('wrong'); bad++; } }); toast(bad ? `Hay ${bad} ${bad === 1 ? 'letra que no encaja' : 'letras que no encajan'} (en rojo).` : 'De momento, todo bien.'); });
    const hint = gbtn('Una letra', () => { const id = sel.cells.find((c) => val[c] !== sol[Math.floor(c / W)][c % W]); if (id == null) return; val[id] = sol[Math.floor(id / W)][id % W]; fixed[id] = 1; hints++; cellEl[id].classList.add('given'); cellEl[id].classList.remove('wrong'); draw(); pop(cellEl[id]); if (solved()) finish(false); });
    el.append(fit(zoom, W / H, 150, W * 48), clueBar, kb.el, gbar(check, hint, gbtn('Ver solución', () => finish(true))));
    draw(); deal(Object.values(cellEl), { from: 'crece', step: 12 });
  },
};

// ======================================================================
// Cuatro grupos: 16 palabras en 4 grupos ocultos
// ======================================================================
const GCOLORS = ['g1', 'g2', 'g3', 'g4'];
const grupos = {
  id: 'grupos', fam: 'lang', name: 'Cuatro grupos', themed: false, ambient: true, game: true,
  gen({ lv, theme, C }) {
    const thematic = new Set(['futbol', 'pintura', 'cine', 'cofrade', 'instrumentos']);
    let cs = (C.lang.categories || []).filter((c) => c.words.length >= 6);
    const maxT = lv <= 1 ? 1 : lv <= 4 ? 2 : 3;
    const groups = [];
    // La mitad de las veces, uno de los grupos es de un tema
    const useTheme = theme && Math.random() < 0.5;
    if (useTheme) {
      const tw = bank(C.words(theme), (o) => o.w.length <= 9).map((o) => o.shown);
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
    rules(el, 'Forma cuatro grupos de cuatro palabras', 'Elige cuatro que tengan algo en común y pulsa «Enviar».');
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
        const b = h('button', { class: 'gtile' + (sel.has(t) ? ' sel' : '') + (t.w.length > 8 ? ' long' : '') + (t.w.length > 10 ? ' xlong' : ''), type: 'button', 'data-k': t.w }, t.w);
        tap(b, () => { if (sel.has(t)) sel.delete(t); else if (sel.size < 4) sel.add(t); draw(); pop(tileFor(t), { to: 1.05, ms: 170 }); }, 60);
        grid.append(b);
      });
      check.disabled = sel.size !== 4;
      info.textContent = mistakes ? `Intentos fallidos: ${mistakes}` : '';
    };
    const tileFor = (t) => grid.children[tiles.indexOf(t)];
    const reveal = (gi) => {
      const g = s.groups[gi];
      const going = tiles.filter((t) => t.g === gi).map((t) => { const b = tileFor(t); return [b, b.getBoundingClientRect()]; });
      solved.push(gi);
      const band = h('div', { class: 'gband ' + GCOLORS[solved.length - 1] }, h('b', {}, g.name[0].toUpperCase() + g.name.slice(1)), h('span', {}, g.words.join(' · ')));
      // Las cuatro palabras vuelan a su banda y las demás se recolocan
      flip(() => grid.children, () => {
        solvedBox.append(band);
        going.forEach(([b, from], k) => ghostFly(b, band, { from, delay: k * 35, scale: .7, fade: true, ms: 360 }));
        tiles = tiles.filter((t) => t.g !== gi);
        draw();
      }, { ms: 340, enter: false });
      anim(band, [{ opacity: 0, scale: .9 }, { opacity: 1, scale: 1 }], { duration: 300, delay: 160 });
      burst(band, { delay: 260, n: 16 });
    };
    const finish = () => {
      const sc = gaveUp ? 0.15 * mine : Math.max(0.4, 1 - 0.12 * mistakes);
      setTimeout(() => done({ score: sc, text: gaveUp ? 'Aquí tienes los cuatro grupos.' : mistakes ? `¡Resuelto! Con ${mistakes} ${mistakes === 1 ? 'intento fallido' : 'intentos fallidos'}.` : '¡Resuelto sin ningún fallo!' }), 700);
    };
    const check = h('button', { class: 'btn', type: 'button', disabled: true }, 'Enviar');
    tap(check, () => {
      if (sel.size !== 4) return;
      const gs = [...sel].map((t) => t.g);
      const cnt = {}; gs.forEach((g) => (cnt[g] = (cnt[g] || 0) + 1));
      const best = Math.max(...Object.values(cnt));
      if (best === 4) { sel = new Set(); reveal(gs[0]); if (solved.length === 3) reveal(tiles[0].g); if (solved.length === 4) finish(); return; }
      mistakes++;
      grid.classList.remove('shake'); void grid.offsetWidth; grid.classList.add('shake');
      toast(best === 3 ? '¡Casi! Te falta una.' : 'Esas cuatro no forman grupo.');
      draw();
    });
    const give = gbtn('Ver solución', () => { gaveUp = true; mine = solved.length; sel = new Set(); for (let gi = 0; gi < 4; gi++) if (!solved.includes(gi)) reveal(gi); finish(); });
    el.append(solvedBox, grid, info, h('div', { class: 'grow' }), check, gbar(gbtn('Mezclar', () => flip(() => grid.children, () => { tiles = shuffle(tiles); draw(); }, { ms: 420, step: 10 })), gbtn('Deseleccionar', () => { sel = new Set(); draw(); }), give));
    draw(); deal(grid.children, { from: 'crece', step: 26 });
  },
};

// ======================================================================
// Sopa de letras
// ======================================================================
const sopa = {
  id: 'sopa', fam: 'lang', name: 'Sopa de letras', themed: 'elegida', game: true,
  gen({ lv, theme, mix, C, recent }) {
    const n = tier(lv, [8, 8, 9, 9, 10, 10, 10, 11, 11, 11]);
    const nw = tier(lv, [5, 6, 6, 7, 8, 8, 9, 10, 11, 12]);
    let dirs = [[0, 1], [1, 0]];
    if (lv >= 2) dirs = dirs.concat([[1, 1], [-1, 1]]);
    if (lv >= 5) dirs = dirs.concat([[0, -1], [-1, 0], [-1, -1], [1, -1]]);
    const ws = drawWords(C, { theme, mix }, nw * 4, (o) => o.w.length >= 3 && o.w.length <= n && !recent.has('so:' + o.w), { share: [4, 4, 2, 4] });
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
      return { n, grid: G, words: placed.sort((a, b) => a.w.localeCompare(b.w)), items: placed.map((o) => 'so:' + o.w) };
    }
    return null;
  },
  mount(el, s, done) {
    rules(el, `Encuentra las ${s.words.length} palabras`, 'Toca la primera letra y después la última (o arrastra de una a otra).');
    const n = s.n;
    const g = h('div', { class: 'sgrid', style: { gridTemplateColumns: `repeat(${n},1fr)` } });
    const cells = s.grid.map((ch, p) => { const c = h('div', { class: 'scell', 'data-p': p }, UP(ch)); g.append(c); return c; });
    const list = h('div', { class: 'swords' });
    const wEls = s.words.map((w) => { const x = h('span', { class: 'sw' }, UP(w.shown)); list.append(x); return x; });
    const found = new Set();
    let start = null, downP = null, ended = false;
    const rope = trail(g); // línea que sigue al dedo
    const zoom = zoomable(g, { pan: () => false });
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
      if (wi < 0) { const tx = ln.map((p) => s.grid[p]).join(''); const alt = s.words.findIndex((w, i) => !found.has(i) && (w.w === tx || w.w === [...tx].reverse().join(''))); if (alt < 0) { zoom.classList.remove('shake'); void zoom.offsetWidth; zoom.classList.add('shake'); return; } return mark(alt, ln); }
      mark(wi, s.words[wi].cells);
    };
    const mark = (wi, ln) => {
      found.add(wi);
      const col = 'f' + (found.size % 5);
      ln.forEach((p) => cells[p].classList.add('found', col));
      wave(ln.map((p) => cells[p]), { step: 38, up: 7 });
      ln.forEach((p, k) => ghostFly(cells[p], wEls[wi], { delay: 60 + k * 30, scale: .5, fade: true, ms: 420 }));
      burst(cells[ln[Math.floor(ln.length / 2)]], { delay: 160 });
      wEls[wi].classList.add('done'); pop(wEls[wi], { delay: 380 });
      if (found.size === s.words.length) end(false);
    };
    const end = (gaveUp) => {
      if (ended) return; ended = true;
      if (gaveUp) s.words.forEach((w, i) => { if (!found.has(i)) w.cells.forEach((p) => cells[p].classList.add('miss')); });
      setTimeout(() => done({ score: found.size / s.words.length, text: found.size === s.words.length ? '¡Las has encontrado todas!' : `Has encontrado ${found.size} de ${s.words.length}.` }), gaveUp ? 1200 : 500);
    };
    g.addEventListener('pointerdown', (e) => { if (ended) return; downP = cellAt(e); if (downP != null) { cells[downP].classList.add('press'); rope.set([cells[downP]], cells[0].offsetWidth * .86); } });
    let lastP = null;
    g.addEventListener('pointermove', (e) => {
      if (ended || downP == null) return;
      const p = cellAt(e); if (p == null || p === lastP) return;
      lastP = p; const ln = line(downP, p);
      if (ln) rope.set([cells[downP], cells[p]], cells[0].offsetWidth * .86);
    });
    g.addEventListener('pointerup', (e) => {
      rope.clear(); lastP = null;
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
    g.addEventListener('pointercancel', () => { rope.clear(); downP = null; cells.forEach((c) => c.classList.remove('press')); });
    el.append(fit(zoom, 1, 220, 480), list, gbar(gbtn('Terminar', () => end(true))));
    deal(wEls, { step: 30, delay: 80 });
    anim(g, [{ opacity: 0, scale: .96 }, { opacity: 1, scale: 1 }], { duration: 320 });
  },
};

export default [escondida, atril, vecinas, crucigrama, grupos, sopa];
