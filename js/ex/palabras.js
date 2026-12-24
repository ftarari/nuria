// Juegos de palabras: palabra escondida, atril de letras, letras vecinas, cuatro grupos y sopa de letras.
// Mecánicas propias; el tema solo aporta el vocabulario y las pistas.
import { h, tap, toast, fit, rules } from '../ui.js';
import { zoomable } from '../zoom.js';
import { gbar, gbtn, borrar, terminar, holdTap, BI } from '../botones.js';
import { pick, shuffle, tier, esc, rnd, listaY, weighted } from '../util.js';
import { drawWords, NAME_OF, THEME_WORD } from './vocab.js';
import { grupos } from './grupos.js';
import { plain } from '../content.js';
import { anim, deal, flip, flyIn, ghostFly, pop, wave, burst, trail, touch } from '../anim.js';

const UP = (w) => w.toUpperCase();
// Frecuencia aproximada de las letras en español (para rellenar tableros)
const FREQ = { a: 12.5, b: 1.4, c: 4.4, d: 5.6, e: 13.2, f: 0.7, g: 1.0, h: 0.8, i: 6.2, j: 0.4, l: 5.0, m: 3.0, n: 6.7, ñ: 0.3, o: 8.7, p: 2.5, q: 0.3, r: 6.9, s: 7.6, t: 4.6, u: 3.9, v: 0.9, y: 0.7, z: 0.5 };
const LETTERS = Object.keys(FREQ);
const randLetter = () => weighted(LETTERS, (l) => FREQ[l]);

// Teclado como el del móvil (QWERTY con Ñ). La zona que responde al dedo es mayor que la tecla que se ve.
// onKey recibe la letra; 'DEL' al tocar la tecla de borrar y 'CLEAR' al mantenerla pulsada, como el botón «Borrar» de otros juegos.
// En el ordenador se puede usar también el teclado de verdad: cada tecla pulsa la suya de la pantalla, e Intro, «Enviar».
// otras(e): las demás teclas que entienda el juego (las flechas del crucigrama); devuelve true si la ha usado
export function keyboard(onKey, otras = null) {
  const el = h('div', { class: 'kbd' });
  const keys = {}, nace = performance.now(); let borra = null;
  const fisico = (e) => {
    if (!el.isConnected) { if (performance.now() - nace > 5000) document.removeEventListener('keydown', fisico); return; }
    if (e.ctrlKey || e.metaKey || e.altKey || !document.getElementById('sheet').hidden || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    const b = e.key === 'Backspace' ? borra : e.key.length === 1 ? keys[plain(e.key)] : e.key === 'Enter' ? el.parentNode.querySelector('.kenter') : null;
    if (b) { if (!b.disabled) b.click(); } else if (!otras || !otras(e)) return;
    e.preventDefault();
  };
  document.addEventListener('keydown', fisico);
  ['QWERTYUIOP', 'ASDFGHJKLÑ', 'ZXCVBNM'].forEach((r, ri) => {
    const row = h('div', { class: 'krow' }, ri === 2 ? h('i', { class: 'kgap' }) : null);
    for (const ch of r) { const b = h('button', { class: 'key', type: 'button' }, ch); tap(b, () => onKey(ch.toLowerCase()), 40); keys[ch.toLowerCase()] = b; row.append(b); }
    if (ri === 2) { const d = h('button', { class: 'key wide', type: 'button', 'aria-label': 'Borrar', html: BI.borrar }); holdTap(d, () => onKey('DEL'), () => onKey('CLEAR'), 40); row.append(d); borra = d; }
    el.append(row);
  });
  const rank = { no: 1, near: 2, ok: 3 };
  return {
    el, keys,
    mark(ch, st) { const k = keys[ch]; if (!k) return; const cur = k.dataset.st; if (!cur || rank[st] > rank[cur]) { k.dataset.st = st; k.className = 'key ' + st; } },
    lock() { el.querySelectorAll('button').forEach((b) => (b.disabled = true)); },
  };
}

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
  id: 'escondida', fam: 'lang', name: 'Palabra escondida', themed: 'elegida', long: true,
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
      if (k === 'CLEAR') { cur = Array(L).fill(''); pos = 0; paint(); return; }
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
    const hintBtn = gbtn('Pista', () => {
      hintBox.classList.remove('hidden'); usedHint = true; hintBtn.remove();
      const help = el.querySelector('.instr small'); if (help) help.remove(); // la pista ocupa el sitio de la explicación: el tablero no encoge
    }, 'ghost', 'pista');
    const give = terminar(() => { if (!over && !busy) finish(false); });
    el.append(hintBox, fit(board, L / s.tries, 150, L * 58), kb.el, gbar(s.showHint || !s.hint ? null : hintBtn, okBtn, give));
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
  id: 'atril', fam: 'lang', name: 'Atril de letras', themed: 'elegida',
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
    const endBtn = terminar(() => end(true), { ready: () => found.length >= s.goal });
    // Devuelve al atril las fichas usadas desde la número k
    const giveBack = (k) => {
      const from = picked.slice(k).map((i) => [ids[i], tileOf(cur, ids[i]).getBoundingClientRect()]);
      picked = picked.slice(0, Math.max(0, k)); draw(); from.forEach(([id, r], j) => flyIn(tileOf(rack, id), r, { delay: j * 20 }));
    };
    el.append(cur, rack, head.el, list, okBtn,
      gbar(borrar(() => giveBack(Math.max(0, picked.length - 1)), () => giveBack(0)), gbtn('Mezclar', () => flip(() => rack.children, () => { const p = shuffle(letters.map((_, i) => i)); letters = p.map((i) => letters[i]); ids = p.map((i) => ids[i]); picked = []; draw(); }, { ms: 380, step: 18 }), 'ghost', 'mezclar'), endBtn));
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
  id: 'vecinas', fam: 'lang', name: 'Letras vecinas', themed: 'elegida',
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
    const endBtn = terminar(() => end(true), { ready: () => found.length >= s.goal });
    el.append(head.el, list);
    if (hintBox) el.append(hintBox);
    el.append(cur, fit(g, 1, 200, 420), gbar(borrar(() => { path.pop(); draw(); }, () => { path = []; draw(); }), okBtn, endBtn));
    draw(); deal(cells, { from: 'crece', step: 22 });
  },
};

// ======================================================================
// Sopa de letras
// ======================================================================
const sopa = {
  id: 'sopa', fam: 'lang', name: 'Sopa de letras', themed: 'elegida',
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
    el.append(fit(zoom, 1, 220, 480), list, gbar(terminar(() => end(true))));
    deal(wEls, { step: 30, delay: 80 });
    anim(g, [{ opacity: 0, scale: .96 }, { opacity: 1, scale: 1 }], { duration: 320 });
  },
};

export default [escondida, atril, vecinas, grupos, sopa];
