// Juegos de palabras: palabra escondida y sopa de letras. También, el teclado y las letras de relleno que usan otros.
// Mecánicas propias; el tema solo aporta el vocabulario y las pistas.
import { h, tap, toast, fit, rules } from '../ui.js';
import { zoomable } from '../zoom.js';
import { gbar, gbtn, terminar, holdTap, BI } from '../botones.js';
import { pick, tier, esc, rnd, weighted } from '../util.js';
import { drawWords, NAME_OF, THEME_WORD } from './vocab.js';
import { plain } from '../content.js';
import { anim, deal, ghostFly, pop, wave, burst, trail } from '../anim.js';

export const UP = (w) => w.toUpperCase();
// Frecuencia aproximada de las letras en español (para rellenar tableros)
const FREQ = { a: 12.5, b: 1.4, c: 4.4, d: 5.6, e: 13.2, f: 0.7, g: 1.0, h: 0.8, i: 6.2, j: 0.4, l: 5.0, m: 3.0, n: 6.7, ñ: 0.3, o: 8.7, p: 2.5, q: 0.3, r: 6.9, s: 7.6, t: 4.6, u: 3.9, v: 0.9, y: 0.7, z: 0.5 };
const LETTERS = Object.keys(FREQ);
export const randLetter = () => weighted(LETTERS, (l) => FREQ[l]);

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

export default [escondida, sopa];
