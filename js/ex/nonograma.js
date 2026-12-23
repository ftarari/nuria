// Mosaico escondido (nonograma): cuatro marcas, seguras o por confirmar, que se ponen tocando o arrastrando.
import { h, tap, toast, fit, rules } from '../ui.js';
import { zoomable } from '../zoom.js';
import { gbar, gbtn, borrar, terminar } from '../botones.js';
import { pick, tier } from '../util.js';
import { deal, pop, wave, burst, touch } from '../anim.js';

const clueOf = (line) => { const out = []; let k = 0; for (const v of line) { if (v) k++; else if (k) { out.push(k); k = 0; } } if (k) out.push(k); return out.length ? out : [0]; };
// Lo que se sabe de una línea (1 pintada, 0 no, -1 sin decidir): casillas iguales en todas las formas de colocar sus grupos
function forced(clue, known) {
  const n = known.length, blocks = clue[0] === 0 ? [] : clue, yes = Array(n).fill(0); let total = 0;
  const arr = Array(n).fill(0);
  const rec = (bi, start) => {
    if (bi === blocks.length) { for (let i = start; i < n; i++) if (known[i] === 1) return; total++; for (let i = 0; i < n; i++) yes[i] += i < start ? arr[i] : 0; return; }
    let need = 0; for (let j = bi + 1; j < blocks.length; j++) need += blocks[j] + 1;
    for (let p = start; p + blocks[bi] + need <= n; p++) {
      if (p > start && known[p - 1] === 1) break;
      let ok = true; for (let i = p; i < p + blocks[bi]; i++) if (known[i] === 0) { ok = false; break; }
      const q = p + blocks[bi]; if (ok && q < n && known[q] === 1) ok = false;
      if (!ok) continue;
      for (let i = start; i < p; i++) arr[i] = 0; for (let i = p; i < q; i++) arr[i] = 1; if (q < n) arr[q] = 0;
      rec(bi + 1, Math.min(n, q + 1));
    }
  };
  rec(0, 0);
  return total ? yes.map((k) => (k === total ? 1 : k === 0 ? 0 : -1)) : null;
}
const lineOf = (n, k, row) => Array.from({ length: n }, (_, i) => (row ? k * n + i : i * n + k));
// Se resuelve línea a línea, sin probar a ver qué pasa. Devuelve cuántas vueltas hacen falta (0: no se puede)
function rounds(rows, cols, n) {
  const g = Array(n * n).fill(-1);
  for (let it = 1; it < 60; it++) {
    let changed = false;
    for (const row of [true, false]) for (let k = 0; k < n; k++) {
      const idx = lineOf(n, k, row), known = idx.map((p) => g[p]); if (known.every((v) => v >= 0)) continue;
      const f = forced(row ? rows[k] : cols[k], known); if (!f) return 0;
      f.forEach((v, i) => { if (v >= 0 && known[i] < 0) { g[idx[i]] = v; changed = true; } });
    }
    if (g.every((v) => v >= 0)) return it;
    if (!changed) return 0;
  }
  return 0;
}

// Colores del mosaico terminado: del centro hacia fuera
const TONOS = [['#1F4E8C', '#E0A32E', '#2E7D86'], ['#0B6B45', '#E0A32E', '#8DB63C'], ['#A8443A', '#1F3A68', '#E3B04B'], ['#6B3A63', '#D98A3D', '#2E7D86'], ['#1F3A68', '#C2563B', '#5E9BC4'], ['#8A5A2B', '#2F7A55', '#E0B04A']];
export const ladoMos = (lv) => tier(lv, [6, 6, 7, 8, 8, 9, 10, 10, 11, 12]);
const SI = 1, NO = 2, QSI = 3, QNO = 4;
const MARCAS = [[SI, 'Sí', 'Pintar: seguro que sí'], [QSI, 'Quizá sí', 'Quizá se pinte'], [QNO, 'Quizá no', 'Quizá no se pinte'], [NO, 'No', 'Descartar: seguro que no']];

export const nonograma = {
  id: 'nonograma', fam: 'razon', name: 'Mosaico escondido', themed: false, game: true,
  gen({ lv }) {
    const n = ladoMos(lv), hard = lv >= 6, t0 = Date.now(); let best = null;
    for (let t = 0, got = 0; t < 900 && got < (hard ? 8 : 3) && !(best && Date.now() - t0 > 250); t++) {
      const g = Array(n * n).fill(0), half = Math.ceil(n / 2), dens = 0.5 + Math.random() * 0.14;
      for (let r = 0; r < n; r++) for (let c = 0; c < half; c++) { const v = Math.random() < dens ? 1 : 0; g[r * n + c] = v; g[r * n + (n - 1 - c)] = v; }
      const k = g.filter(Boolean).length; if (k < n * n * 0.4) continue;
      const rows = Array.from({ length: n }, (_, r) => clueOf(lineOf(n, r, true).map((p) => g[p]))), cols = Array.from({ length: n }, (_, c) => clueOf(lineOf(n, c, false).map((p) => g[p])));
      const it = rounds(rows, cols, n); if (!it) continue;
      got++; if (!best || (hard ? it > best.it : it < best.it)) best = { n, sol: g, rows, cols, it, tono: pick(TONOS), items: [] };
    }
    return best;
  },
  mount(el, s, done) {
    const { n } = s, m = (n - 1) / 2;
    rules(el, 'Descubre el mosaico', '');
    const st = Array(n * n).fill(0), given = new Set();
    let hints = 0, ended = false, brush = SI;
    const strokes = []; // cada toque o arrastre: { v, cells }
    const grid = h('div', { class: 'nono' + (n >= 10 ? ' chico' : ''), style: { gridTemplateColumns: `auto repeat(${n},1fr)`, '--tint': s.tono[0] } });
    grid.append(h('div', { class: 'ncorner' }));
    const colEls = s.cols.map((cl) => { const d = h('div', { class: 'nclue nc' }, ...cl.map((x) => h('span', {}, String(x)))); grid.append(d); return d; });
    const rowEls = [], cells = [], cut = n >= 8 ? 5 : 99;
    for (let r = 0; r < n; r++) {
      const d = h('div', { class: 'nclue nr' }, ...s.rows[r].map((x) => h('span', {}, String(x)))); rowEls.push(d); grid.append(d);
      for (let c = 0; c < n; c++) {
        const anillo = Math.floor(Math.max(Math.abs(r - m), Math.abs(c - m)) + ((r + c) % 2 ? 0 : 1)) % 3;
        const b = h('button', { class: 'ncell' + (c % cut === 0 && c ? ' cl' : '') + (r % cut === 0 && r ? ' ct' : ''), type: 'button', 'aria-label': `Fila ${r + 1}, columna ${c + 1}`, style: { '--fin': s.tono[anillo] } });
        b._p = r * n + c; b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); begin(b._p); finish(); } });
        cells.push(b); grid.append(b);
      }
    }
    const lineOk = (k, row) => clueOf(lineOf(n, k, row).map((p) => (st[p] === SI ? 1 : 0))).join() === (row ? s.rows[k] : s.cols[k]).join();
    const mark = (e, ok) => { if (ok && !e.classList.contains('ok')) pop(e, { to: 1.2 }); e.classList.toggle('ok', ok); };
    const NAMES = ['', 'on', 'x', 'qs', 'qn'];
    const draw = () => {
      cells.forEach((b, p) => { for (let v = 1; v < 5; v++) b.classList.toggle(NAMES[v], st[p] === v); b.classList.toggle('given', given.has(p)); });
      for (let k = 0; k < n; k++) { mark(rowEls[k], lineOk(k, true)); mark(colEls[k], lineOk(k, false)); }
    };
    const guide = (p) => { rowEls.forEach((e, k) => e.classList.toggle('cur', p != null && k === Math.floor(p / n))); colEls.forEach((e, k) => e.classList.toggle('cur', p != null && k === p % n)); };

    // ---- Un toque o un arrastre: la primera casilla decide si se pone la marca o se quita ----
    let cur = null;
    const begin = (p) => { const off = st[p] === brush; cur = { v: off ? 0 : brush, was: brush, p0: p, axis: null, prev: new Map() }; paint(p, true); };
    const paint = (p, first) => {
      if (given.has(p) || cur.prev.has(p)) return;
      const v = st[p]; if (!first && (cur.v ? v === cur.v || v === SI || v === NO : v !== cur.was)) return;
      if (v === cur.v) return;
      cur.prev.set(p, v); st[p] = cur.v; draw(); guide(p); pop(cells[p], { from: .6, ms: 150 });
    };
    const over = (x, y) => { const e = document.elementFromPoint(x, y), c = e && e.closest('.ncell'); return c && grid.contains(c) ? c._p : null; };
    const reach = (p) => { // todas las casillas entre la primera y p, en la fila o la columna por la que se va
      const [r0, c0, r, c] = [Math.floor(cur.p0 / n), cur.p0 % n, Math.floor(p / n), p % n];
      if (!cur.axis) { if (p === cur.p0) return; cur.axis = Math.abs(r - r0) > Math.abs(c - c0) ? 'c' : 'f'; }
      if (cur.axis === 'f') for (let k = c0; ; k += Math.sign(c - c0)) { paint(r0 * n + k); if (k === c) break; }
      else for (let k = r0; ; k += Math.sign(r - r0)) { paint(k * n + c0); if (k === r) break; }
    };
    const finish = () => { if (!cur) return; const k = cur; cur = null; if (k.prev.size) { touch(); strokes.push({ v: k.v, cells: [...k.prev.keys()] }); check(); } };
    grid.addEventListener('pointerdown', (e) => { if (ended || e.button > 0) return; const p = over(e.clientX, e.clientY); if (p == null) return; if (e.pointerType === 'mouse') e.preventDefault(); begin(p); cur.id = e.pointerId; });
    grid.addEventListener('pointermove', (e) => { if (!cur || e.pointerId !== cur.id) return; const p = over(e.clientX, e.clientY); if (p != null) reach(p); });
    grid.addEventListener('pointerup', (e) => { if (cur && e.pointerId === cur.id) finish(); });
    // Se ha apoyado un segundo dedo para ampliar: lo que se había empezado a marcar no cuenta
    grid.addEventListener('pointercancel', (e) => { if (!cur || e.pointerId !== cur.id) return; for (const [p, v] of cur.prev) st[p] = v; cur = null; draw(); });
    addEventListener('pointerup', function up(e) { if (!grid.isConnected) { removeEventListener('pointerup', up); return; } if (cur && e.pointerId === cur.id) finish(); });

    // Al terminar, las casillas pintadas saltan desde el centro hacia fuera y toman sus colores
    const show = () => { guide(null); zoom.reset(); grid.classList.add('solved'); const far = (p) => Math.hypot(Math.floor(p / n) - m, (p % n) - m); wave([...cells.keys()].filter((p) => s.sol[p]).sort((a, b) => far(a) - far(b)).map((p) => cells[p]), { step: 15, up: 6 }); burst(grid, { n: 22, spread: 130 }); };
    const check = () => { if (ended) return; for (let k = 0; k < n; k++) if (!lineOk(k, true) || !lineOk(k, false)) return; ended = true; show(); setTimeout(() => done({ score: Math.max(0.4, 1 - 0.08 * hints), text: `¡Mosaico descubierto!${hints ? ` Con ${hints} ${hints === 1 ? 'pista' : 'pistas'}.` : ''}` }), 1100); };
    // Borrar: lo que se puso en el último toque o arrastre
    const undo = () => { if (ended) return; for (;;) { const k = strokes.pop(); if (!k) return; const l = k.v ? k.cells.filter((p) => st[p] === k.v && !given.has(p)) : []; if (l.length) { l.forEach((p) => (st[p] = 0)); guide(l[l.length - 1]); draw(); check(); return; } } };
    const clear = () => { if (ended) return; st.forEach((_, p) => { if (!given.has(p)) st[p] = 0; }); strokes.length = 0; guide(null); draw(); };
    // Pista: primero corrige lo que esté mal; si no, da una casilla que ya se puede deducir de una sola línea
    const hint = () => {
      if (ended) return;
      const wrong = [...st.keys()].filter((p) => (st[p] === SI && !s.sol[p]) || (st[p] === NO && s.sol[p])); let p = wrong.length ? pick(wrong) : null, why = 'Esta casilla estaba mal.';
      if (p == null) {
        const know = st.map((v) => (v === SI ? 1 : v === NO ? 0 : -1)), found = [];
        for (const row of [true, false]) for (let k = 0; k < n; k++) { const idx = lineOf(n, k, row), known = idx.map((q) => know[q]); if (known.every((v) => v >= 0)) continue; const f = forced(row ? s.rows[k] : s.cols[k], known); if (f) f.forEach((v, i) => { if (v >= 0 && known[i] < 0) found.push([idx[i], v, `${row ? 'la fila' : 'la columna'} ${k + 1}`]); }); }
        const f = pick(found.filter((x) => x[1] === 1).length ? found.filter((x) => x[1] === 1) : found);
        if (f) { p = f[0]; why = `Por los números de ${f[2]}, aquí ${f[1] ? 'se pinta' : 'no se pinta'}.`; } else { p = pick([...st.keys()].filter((q) => (st[q] === SI) !== !!s.sol[q])); if (p == null) return; why = 'Una casilla del mosaico.'; }
      }
      hints++; st[p] = s.sol[p] ? SI : NO; given.add(p); guide(p); draw(); zoom.reveal(cells[p]); pop(cells[p], { from: .4 }); toast(why); check();
    };
    const give = () => { if (ended) return; ended = true; const tot = s.sol.filter(Boolean).length, good = s.sol.filter((v, p) => v && st[p] === SI).length, bad = st.filter((v, p) => v === SI && !s.sol[p]).length; s.sol.forEach((v, p) => (st[p] = v ? SI : 0)); draw(); show(); setTimeout(() => done({ score: Math.max(0, 0.55 * (good - bad) / tot - 0.03 * hints), text: `Tenías bien ${good} de las ${tot} casillas pintadas. Este era el mosaico.` }), 1300); };
    const marks = MARCAS.map(([v, t, lab]) => { const b = h('button', { type: 'button', class: 'nmark', 'aria-label': lab }, h('i', { class: 'ncell ' + NAMES[v] }), h('span', {}, t)); tap(b, () => { brush = v; pens(); pop(b.firstElementChild, { to: 1.25 }); }, 60); return b; });
    const pens = () => marks.forEach((b, i) => b.setAttribute('aria-pressed', String(MARCAS[i][0] === brush)));
    const zoom = zoomable(grid, { pan: () => false });
    el.append(fit(zoom, 1, 200, 500), h('div', { class: 'nmarks', style: { '--tint': s.tono[0] } }, ...marks), gbar(borrar(undo, clear, { ask: 'Se borran todas las marcas que has puesto. Las casillas de las pistas se quedan.' }), gbtn('Pista', hint, 'ghost', 'pista'), terminar(give)));
    pens(); draw(); deal(cells, { from: 'crece', step: 9 });
  },
};
