// Juegos de fichas y lógica: fichas gemelas, cuadro de símbolos, mosaico escondido, caminos de colores,
// solitario tranquilo, escalera de letras, bloques que encajan y azulejos en hilera.
// Diseños y nombres propios; ninguno tiene cuenta atrás ni se puede «perder» de golpe.
import { h, tap, img, toast, fit, rules } from '../ui.js';
import { zoomable } from '../zoom.js';
import { pick, sample, shuffle, tier, rnd, clamp } from '../util.js';
import { shapeSvg } from './common.js';
import { still, anim, deal, flip, flyIn, ghost, ghostFly, pop, wave, burst, fall, turn, touch } from '../anim.js';

const gbar = (...btns) => h('div', { class: 'gbar' }, ...btns.filter(Boolean));
const gbtn = (label, fn, cls = 'ghost') => { const b = h('button', { class: 'btn small ' + cls, type: 'button' }, label); tap(b, fn); return b; };
const shake = (el) => { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); };
// Paleta sobria compartida
export const PAL = ['#0B5D3B', '#1F3A68', '#B7832A', '#A8443A', '#6B3A63', '#2E7D86', '#6C7A2C', '#8A5A2B'];

// ======================================================================
// Fichas gemelas: emparejar fichas libres en un montón por capas
// ======================================================================
const LAYOUTS = {
  12: [[0, 4, 3, 0, 0]],
  16: [[0, 4, 4, 0, 0]],
  18: [[0, 4, 3, 0, 0], [1, 3, 2, 1, 1]],
  24: [[0, 5, 4, 0, 0], [1, 2, 2, 3, 2]],
  28: [[0, 5, 4, 0, 0], [1, 4, 2, 1, 2]],
  36: [[0, 6, 4, 0, 0], [1, 4, 2, 2, 2], [2, 2, 2, 3, 3]],
  44: [[0, 6, 5, 0, 0], [1, 4, 3, 2, 2], [2, 2, 1, 4, 4]],
};
function layoutSlots(n) {
  const out = [];
  for (const [z, cols, rows, ox, oy] of LAYOUTS[n]) for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) out.push({ x: ox + 2 * c, y: oy + 2 * r, z });
  return out;
}
function isFree(t, rest) {
  for (const u of rest) if (u !== t && u.z > t.z && Math.abs(u.x - t.x) < 2 && Math.abs(u.y - t.y) < 2) return false;
  let left = false, right = false;
  for (const u of rest) {
    if (u === t || u.z !== t.z || Math.abs(u.y - t.y) >= 2) continue;
    if (u.x - t.x === -2) left = true;
    if (u.x - t.x === 2) right = true;
  }
  return !(left && right);
}
// Reparte las caras quitando parejas libres al azar: así siempre hay solución
function assignFaces(slots, nFaces) {
  for (let t = 0; t < 200; t++) {
    const rest = slots.slice();
    const faces = shuffle(Array.from({ length: Math.ceil(slots.length / 2) }, (_, i) => i % nFaces));
    let ok = true, k = 0;
    while (rest.length) {
      const free = rest.filter((s) => isFree(s, rest));
      if (free.length < 2) { ok = false; break; }
      const [a, b] = sample(free, 2);
      a.face = b.face = faces[k++];
      rest.splice(rest.indexOf(a), 1); rest.splice(rest.indexOf(b), 1);
    }
    if (ok) return true;
  }
  return false;
}
const gemelas = {
  id: 'gemelas', fam: 'razon', name: 'Fichas gemelas', themed: true, needsImages: true, game: true, long: true,
  gen({ lv, theme, C, recent, mode }) {
    let n = tier(lv, [16, 18, 24, 24, 28, 28, 36, 36, 44, 44]);
    if (mode === 'mission') n = Math.min(n, 24);
    let imgs = C.img(theme);
    const fresh = imgs.filter((x) => !recent.has(x.id));
    if (fresh.length >= n / 2) imgs = fresh;
    const faces = sample(imgs, Math.min(imgs.length, n / 2));
    if (faces.length < 4) return null;
    const slots = layoutSlots(n);
    if (!assignFaces(slots, faces.length)) return null;
    return { slots: slots.map((s) => ({ x: s.x, y: s.y, z: s.z, f: s.face })), faces: faces.map((x) => x.id), items: faces.map((x) => x.id) };
  },
  mount(el, s, done, { C }) {
    rules(el, 'Empareja fichas iguales que estén libres', 'Una ficha está libre si no tiene otra encima y le queda libre un lado.');
    const tiles = s.slots.map((t) => ({ ...t }));
    const maxX = Math.max(...tiles.map((t) => t.x)) + 2, maxY = Math.max(...tiles.map((t) => t.y)) + 2;
    const maxZ = Math.max(...tiles.map((t) => t.z));
    // Medidas de referencia; el montón se dibuja en porcentajes para ajustarse al hueco libre de la pantalla
    const W = 400;
    const lift = 5;
    const tw = Math.floor((W - maxZ * lift - 4) / (maxX / 2));
    const th = Math.round(tw * 1.25);
    const BW = (maxX / 2) * tw + maxZ * lift, BH = (maxY / 2) * th + maxZ * lift + 8;
    const pc = (v, t) => (100 * v / t).toFixed(3) + '%';
    const board = h('div', { class: 'mj', style: { aspectRatio: `${BW} / ${BH}` } });
    el.append(fit(board, BW / BH, 200, 470));
    let rest = tiles.slice(), sel = null, hints = 0, shuffles = 0, ended = false;
    const els = new Map();
    const render = (t) => {
      const b = h('button', { class: 'mjt', type: 'button', style: { left: pc((t.x / 2) * tw + t.z * lift, BW), top: pc((t.y / 2) * th - t.z * lift + maxZ * lift, BH), width: pc(tw - 2, BW), height: pc(th - 2, BH), zIndex: t.z * 100 + t.y * 2 + t.x } });
      b.append(img(C.byId(s.faces[t.f])));
      tap(b, () => pickTile(t), 80);
      els.set(t, b); board.append(b);
    };
    tiles.forEach(render);
    const refresh = () => rest.forEach((t) => els.get(t).classList.toggle('blocked', !isFree(t, rest)));
    const pairsAvail = () => {
      const free = rest.filter((t) => isFree(t, rest));
      for (let i = 0; i < free.length; i++) for (let j = i + 1; j < free.length; j++) if (free[i].f === free[j].f) return [free[i], free[j]];
      return null;
    };
    const reshuffle = () => {
      const faces = rest.map((t) => t.f);
      const slots = rest.map((t) => ({ x: t.x, y: t.y, z: t.z }));
      if (!assignFacesFrom(slots, faces)) return;
      slots.forEach((sl, i) => { rest[i].f = sl.face; const b = els.get(rest[i]); turn(b, () => { b.innerHTML = ''; b.append(img(C.byId(s.faces[sl.face]))); }); });
      shuffles++;
    };
    const finish = () => {
      if (ended) return; ended = true;
      const sc = Math.max(0.4, 1 - 0.07 * hints - 0.1 * shuffles);
      setTimeout(() => done({ score: sc, text: `¡Montón despejado!${hints ? ` Con ${hints} ${hints === 1 ? 'pista' : 'pistas'}.` : ''}` }), 500);
    };
    function pickTile(t) {
      if (ended || !rest.includes(t)) return;
      const b = els.get(t);
      if (!isFree(t, rest)) { shake(b); return; }
      if (!sel) { sel = t; b.classList.add('sel'); return; }
      if (sel === t) { b.classList.remove('sel'); sel = null; return; }
      if (sel.f === t.f) {
        const a = els.get(sel);
        meet(a, b);
        a.classList.add('gone'); b.classList.add('gone');
        rest = rest.filter((x) => x !== sel && x !== t);
        sel = null;
        setTimeout(() => { a.remove(); b.remove(); }, 260);
        board.querySelectorAll('.hintme').forEach((x) => x.classList.remove('hintme'));
        refresh();
        if (!rest.length) finish();
        else if (!pairsAvail()) { setTimeout(() => { reshuffle(); refresh(); toast('No quedaban parejas libres: he recolocado las fichas.'); }, 400); }
        return;
      }
      els.get(sel).classList.remove('sel'); sel = t; b.classList.add('sel');
    }
    // Las dos fichas se juntan a medio camino, chocan y se van
    function meet(a, b) {
      if (still()) return;
      const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect(), left = ra.left <= rb.left ? -1 : 1;
      const cx = (ra.left + rb.left + ra.width) / 2, cy = (ra.top + rb.top + ra.height) / 2;
      a.classList.remove('sel', 'hintme'); b.classList.remove('hintme');
      [[a, ra, left], [b, rb, -left]].forEach(([e, r, d], i) => {
        const g = ghost(e, r), x = cx + d * r.width * .52 - r.left - r.width / 2, y = cy - r.top - r.height / 2;
        e.style.visibility = 'hidden';
        anim(g, [{ translate: '0px 0px', scale: 1, opacity: 1 }, { translate: `${x - d * -14}px ${y}px`, scale: 1.12, opacity: 1, offset: .5 }, { translate: `${x}px ${y}px`, scale: 1.12, opacity: 1, offset: .66 }, { translate: `${x}px ${y - 10}px`, scale: .5, opacity: 0 }], { duration: 520, fill: 'both', easing: 'ease-in-out' }).then(() => { if (!i) burst(g, { n: 14 }); g.remove(); });
      });
    }
    refresh();
    deal(tiles.slice().sort((p, q) => p.z - q.z || p.y - q.y || p.x - q.x).map((t) => els.get(t)), { from: 'arriba', step: 22, max: 620 });
    el.append(gbar(gbtn('Pista', () => { const p = pairsAvail(); if (!p) return; hints++; p.forEach((t) => els.get(t).classList.add('hintme')); }), gbtn('Recolocar', () => { reshuffle(); refresh(); })));
  },
};
function assignFacesFrom(slots, faces) {
  for (let t = 0; t < 200; t++) {
    const rest = slots.slice();
    const pool = {}; faces.forEach((f) => (pool[f] = (pool[f] || 0) + 1));
    const pairs = shuffle(Object.entries(pool).flatMap(([f, n]) => Array(Math.floor(n / 2)).fill(+f)));
    let ok = true, k = 0;
    while (rest.length) {
      const free = rest.filter((s) => isFree(s, rest));
      if (free.length < 2) { ok = false; break; }
      const [a, b] = sample(free, 2);
      a.face = b.face = pairs[k++];
      rest.splice(rest.indexOf(a), 1); rest.splice(rest.indexOf(b), 1);
    }
    if (ok) return true;
  }
  return false;
}

// ======================================================================
// Cuadro de símbolos (sudoku de 4×4 o 6×6 con figuras)
// ======================================================================
const SYMS = [['circle', '#0B5D3B'], ['square', '#1F3A68'], ['tri', '#B7832A'], ['star', '#A8443A'], ['heart', '#6B3A63'], ['diamond', '#2E7D86']];
function sudokuSolve(g, n, br, bc, limit = 2) {
  let count = 0;
  const ok = (r, c, v) => {
    for (let i = 0; i < n; i++) if (g[r * n + i] === v || g[i * n + c] === v) return false;
    const r0 = r - (r % br), c0 = c - (c % bc);
    for (let i = 0; i < br; i++) for (let j = 0; j < bc; j++) if (g[(r0 + i) * n + c0 + j] === v) return false;
    return true;
  };
  const go = () => {
    const p = g.indexOf(-1);
    if (p < 0) { count++; return count >= limit; }
    const r = Math.floor(p / n), c = p % n;
    for (let v = 0; v < n; v++) if (ok(r, c, v)) { g[p] = v; if (go()) { g[p] = -1; return true; } g[p] = -1; }
    return false;
  };
  go();
  return count;
}
const sudoku = {
  id: 'sudoku', fam: 'razon', name: 'Cuadro de símbolos', themed: false, game: true,
  gen({ lv, mode }) {
    let n = lv <= 2 ? 4 : 6;
    if (mode === 'mission' && lv <= 5) n = 4;
    const [br, bc] = n === 4 ? [2, 2] : [2, 3];
    // Solución: patrón base barajado
    const perm = shuffle([...Array(n).keys()]);
    const bands = shuffle([...Array(n / br).keys()]).flatMap((b) => shuffle([...Array(br).keys()]).map((r) => b * br + r));
    const stacks = shuffle([...Array(n / bc).keys()]).flatMap((s) => shuffle([...Array(bc).keys()]).map((c) => s * bc + c));
    const base = (r, c) => (bc * (r % br) + Math.floor(r / br) + c) % n;
    const sol = [];
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) sol.push(perm[base(bands[r], stacks[c])]);
    const givens = n === 4 ? tier(lv, [9, 8, 7, 6, 6, 6, 6, 6, 6, 6]) : tier(lv, [24, 24, 22, 20, 18, 16, 15, 14, 13, 12]);
    const g = sol.slice();
    for (const p of shuffle([...Array(n * n).keys()])) {
      if (g.filter((x) => x >= 0).length <= givens) break;
      const v = g[p]; g[p] = -1;
      if (sudokuSolve(g.slice(), n, br, bc) !== 1) g[p] = v;
    }
    return { n, br, bc, sol, puzzle: g, items: [] };
  },
  mount(el, s, done) {
    const { n, br, bc } = s;
    rules(el, 'Completa el cuadro', `Cada figura, una sola vez en cada fila, en cada columna y en cada recuadro de ${br}×${bc}.`);
    const g = s.puzzle.slice();
    let sel = g.indexOf(-1), hints = 0, ended = false;
    const grid = h('div', { class: 'sdk n' + n, style: { gridTemplateColumns: `repeat(${n},1fr)` } });
    const cells = g.map((v, p) => {
      const r = Math.floor(p / n), c = p % n;
      const b = h('button', { class: 'sdc' + (v >= 0 ? ' given' : '') + ((c + 1) % bc === 0 && c < n - 1 ? ' br' : '') + ((r + 1) % br === 0 && r < n - 1 ? ' bb' : ''), type: 'button' });
      tap(b, () => { if (s.puzzle[p] >= 0 || ended) return; sel = p; draw(); }, 60);
      grid.append(b); return b;
    });
    const conflicts = () => {
      const bad = new Set();
      for (let p = 0; p < n * n; p++) {
        if (g[p] < 0) continue;
        const r = Math.floor(p / n), c = p % n;
        for (let q = 0; q < n * n; q++) {
          if (q === p || g[q] !== g[p]) continue;
          const r2 = Math.floor(q / n), c2 = q % n;
          if (r2 === r || c2 === c || (Math.floor(r2 / br) === Math.floor(r / br) && Math.floor(c2 / bc) === Math.floor(c / bc))) bad.add(p);
        }
      }
      return bad;
    };
    const draw = () => {
      const bad = conflicts();
      cells.forEach((b, p) => {
        b.innerHTML = g[p] >= 0 ? shapeSvg(SYMS[g[p]][0], SYMS[g[p]][1]) : '';
        b.classList.toggle('sel', p === sel);
        b.classList.toggle('bad', bad.has(p));
      });
    };
    const put = (v) => {
      if (ended || sel < 0 || s.puzzle[sel] >= 0) return;
      g[sel] = v;
      draw();
      // La figura va del selector a su casilla
      const to = sel;
      const land = () => { if (v < 0) return; ghostFly(pal.children[v].firstElementChild, cells[to].firstElementChild, { ms: 230 }); pop(cells[to].firstElementChild, { from: .2, ms: 200, delay: 150 }); };
      if (g.every((x, i) => x === s.sol[i])) { ended = true; land(); wave(cells, { step: 16, up: 5, delay: 260 }); burst(grid, { n: 20, spread: 120, delay: 260 }); setTimeout(() => done({ score: Math.max(0.4, 1 - 0.1 * hints), text: '¡Cuadro completo!' }), 700); return; }
      if (v >= 0 && g.every((x) => x >= 0)) toast('Está completo, pero hay figuras repetidas (marcadas).');
      if (v >= 0) { const nx = g.findIndex((x, i) => x < 0 && i > sel); if (nx >= 0) { sel = nx; draw(); } }
      land();
    };
    const pal = h('div', { class: 'sdpal', style: { gridTemplateColumns: `repeat(${n + 1},1fr)` } });
    for (let v = 0; v < n; v++) { const b = h('button', { class: 'sdp', type: 'button', html: shapeSvg(SYMS[v][0], SYMS[v][1]), 'aria-label': 'Figura ' + (v + 1) }); tap(b, () => put(v), 60); pal.append(b); }
    const er = h('button', { class: 'sdp er', type: 'button', 'aria-label': 'Borrar', html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 20H9L4 15a2 2 0 0 1 0-2.8l8.2-8.2a2 2 0 0 1 2.8 0l4.6 4.6a2 2 0 0 1 0 2.8L13 18"/><path d="M8.5 9.5l6 6"/></svg>' }); tap(er, () => put(-1), 60); pal.append(er);
    el.append(fit(grid, 1, 190, 440), pal, gbar(gbtn('Pista', () => { if (ended) return; const p = sel >= 0 && g[sel] !== s.sol[sel] ? sel : g.findIndex((x, i) => x !== s.sol[i]); if (p < 0) return; hints++; sel = p; put(s.sol[p]); }), gbtn('Ver solución', () => { if (ended) return; ended = true; const good = g.filter((x, i) => x === s.sol[i] && s.puzzle[i] < 0).length; const tot = s.puzzle.filter((x) => x < 0).length; for (let i = 0; i < g.length; i++) g[i] = s.sol[i]; sel = -1; draw(); setTimeout(() => done({ score: 0.5 * good / tot, text: 'Aquí tienes el cuadro resuelto.' }), 900); })));
    draw(); deal(cells.map((c) => c.firstElementChild), { from: 'crece', step: 20 });
  },
};

// ======================================================================
// Mosaico escondido (nonograma)
// ======================================================================
const clueOf = (line) => { const out = []; let k = 0; for (const v of line) { if (v) k++; else if (k) { out.push(k); k = 0; } } if (k) out.push(k); return out.length ? out : [0]; };
function linePlacements(clue, n, known) {
  const res = [];
  const blocks = clue[0] === 0 ? [] : clue;
  const rec = (bi, start, arr) => {
    if (bi === blocks.length) { const a = arr.slice(); for (let i = start; i < n; i++) a[i] = 0; if (a.every((v, i) => known[i] < 0 || known[i] === v)) res.push(a); return; }
    const remain = blocks.slice(bi + 1).reduce((s, x) => s + x + 1, 0);
    for (let p = start; p + blocks[bi] + remain <= n; p++) {
      const a = arr.slice();
      for (let i = start; i < p; i++) a[i] = 0;
      for (let i = p; i < p + blocks[bi]; i++) a[i] = 1;
      if (p + blocks[bi] < n) a[p + blocks[bi]] = 0;
      let ok = true;
      for (let i = start; i <= Math.min(n - 1, p + blocks[bi]); i++) if (known[i] >= 0 && known[i] !== a[i]) { ok = false; break; }
      if (ok) rec(bi + 1, p + blocks[bi] + 1, a);
    }
  };
  rec(0, 0, Array(n).fill(0));
  return res;
}
function lineSolvable(rows, cols, n) {
  const g = Array(n * n).fill(-1);
  for (let it = 0; it < 50; it++) {
    let changed = false;
    for (let pass = 0; pass < 2; pass++) for (let k = 0; k < n; k++) {
      const idx = Array.from({ length: n }, (_, i) => (pass === 0 ? k * n + i : i * n + k));
      const known = idx.map((p) => g[p]);
      if (known.every((v) => v >= 0)) continue;
      const pl = linePlacements(pass === 0 ? rows[k] : cols[k], n, known);
      if (!pl.length) return false;
      for (let i = 0; i < n; i++) if (known[i] < 0) { const v = pl[0][i]; if (pl.every((a) => a[i] === v)) { g[idx[i]] = v; changed = true; } }
    }
    if (g.every((v) => v >= 0)) return true;
    if (!changed) return false;
  }
  return false;
}
const nonograma = {
  id: 'nonograma', fam: 'razon', name: 'Mosaico escondido', themed: false, game: true,
  gen({ lv }) {
    const n = tier(lv, [6, 6, 7, 7, 8, 8, 9, 9, 10, 10]);
    for (let t = 0; t < 200; t++) {
      const g = Array(n * n).fill(0);
      const half = Math.ceil(n / 2);
      for (let r = 0; r < n; r++) for (let c = 0; c < half; c++) { const v = Math.random() < 0.58 ? 1 : 0; g[r * n + c] = v; g[r * n + (n - 1 - c)] = v; }
      if (g.filter(Boolean).length < n * n * 0.4) continue;
      const rows = Array.from({ length: n }, (_, r) => clueOf(g.slice(r * n, r * n + n)));
      const cols = Array.from({ length: n }, (_, c) => clueOf(Array.from({ length: n }, (_, r) => g[r * n + c])));
      if (lineSolvable(rows, cols, n)) return { n, sol: g, rows, cols, tint: pick(PAL.slice(0, 6)), items: [] };
    }
    return null;
  },
  mount(el, s, done) {
    const { n } = s;
    rules(el, 'Descubre el mosaico', 'Los números dicen cuántas casillas seguidas se pintan en cada fila y columna. Toca una vez para pintar, otra para marcar con ✕ y otra para borrar.');
    const st = Array(n * n).fill(0); // 0 vacía, 1 pintada, 2 marcada
    let hints = 0, ended = false;
    const grid = h('div', { class: 'nono', style: { gridTemplateColumns: `auto repeat(${n},1fr)`, '--tint': s.tint } });
    grid.append(h('div', { class: 'ncorner' }));
    const colEls = s.cols.map((cl) => { const d = h('div', { class: 'nclue col' }, ...cl.map((x) => h('span', {}, String(x)))); grid.append(d); return d; });
    const rowEls = [], cells = [];
    for (let r = 0; r < n; r++) {
      const d = h('div', { class: 'nclue row' }, ...s.rows[r].map((x) => h('span', {}, String(x))));
      rowEls.push(d); grid.append(d);
      for (let c = 0; c < n; c++) {
        const p = r * n + c;
        const b = h('button', { class: 'ncell', type: 'button', 'aria-label': `Fila ${r + 1}, columna ${c + 1}` });
        tap(b, () => { if (ended || b.classList.contains('given')) return; st[p] = (st[p] + 1) % 3; draw(); pop(b, { from: .55, ms: 170 }); check(); }, 50);
        cells.push(b); grid.append(b);
      }
    }
    const lineOk = (k, isRow) => { const line = Array.from({ length: n }, (_, i) => (st[isRow ? k * n + i : i * n + k] === 1 ? 1 : 0)); return clueOf(line).join(',') === (isRow ? s.rows[k] : s.cols[k]).join(','); };
    const mark = (e, ok) => { if (ok && !e.classList.contains('ok')) pop(e, { to: 1.2 }); e.classList.toggle('ok', ok); };
    const draw = () => {
      cells.forEach((b, p) => { b.classList.toggle('on', st[p] === 1); b.classList.toggle('x', st[p] === 2); });
      for (let k = 0; k < n; k++) { mark(rowEls[k], lineOk(k, true)); mark(colEls[k], lineOk(k, false)); }
    };
    // Al terminar, las casillas pintadas saltan desde el centro hacia fuera
    const show = () => { const m = (n - 1) / 2, far = (p) => Math.hypot(Math.floor(p / n) - m, (p % n) - m); const on = [...cells.keys()].filter((p) => s.sol[p]).sort((a, b) => far(a) - far(b)); wave(on.map((p) => cells[p]), { step: 15, up: 6 }); burst(grid, { n: 22, spread: 130 }); };
    const check = () => {
      let all = true;
      for (let k = 0; k < n; k++) if (!lineOk(k, true) || !lineOk(k, false)) { all = false; break; }
      if (all) { ended = true; grid.classList.add('solved'); show(); setTimeout(() => done({ score: Math.max(0.4, 1 - 0.08 * hints), text: '¡Mosaico descubierto!' }), 900); }
    };
    el.append(fit(zoomable(grid), 1, 200, 470), gbar(gbtn('Pista', () => {
      if (ended) return;
      const wrong = [...Array(n * n).keys()].filter((p) => (st[p] === 1) !== (s.sol[p] === 1) || (st[p] === 0 && s.sol[p] === 0));
      const p = pick(wrong.filter((q) => (st[q] === 1) !== (s.sol[q] === 1)).length ? wrong.filter((q) => (st[q] === 1) !== (s.sol[q] === 1)) : wrong);
      if (p == null) return;
      hints++; st[p] = s.sol[p] ? 1 : 2; cells[p].classList.add('given'); draw(); pop(cells[p], { from: .5 }); check();
    }), gbtn('Ver solución', () => { if (ended) return; ended = true; const good = st.filter((v, p) => (v === 1) === (s.sol[p] === 1)).length; s.sol.forEach((v, p) => (st[p] = v ? 1 : 2)); draw(); grid.classList.add('solved'); show(); setTimeout(() => done({ score: 0.5 * good / (n * n), text: 'Este era el mosaico.' }), 1200); })));
    draw(); deal(cells, { from: 'crece', step: 9 });
  },
};

// ======================================================================
// Caminos de colores: unir puntos del mismo color sin cruzar caminos
// ======================================================================
function hamiltonPath(n) {
  let path = [];
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) path.push(r * n + (r % 2 ? n - 1 - c : c));
  const nb = (p) => { const r = Math.floor(p / n), c = p % n; return [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < n && b < n).map(([a, b]) => a * n + b); };
  for (let k = 0; k < n * n * 30; k++) {
    if (Math.random() < 0.5) path.reverse();
    const e = path[0];
    const cand = nb(e).filter((v) => v !== path[1]);
    const v = pick(cand);
    const i = path.indexOf(v);
    path = path.slice(0, i).reverse().concat(path.slice(i));
  }
  return path;
}
const caminos = {
  id: 'caminos', fam: 'coord', name: 'Caminos de colores', themed: false, game: true,
  gen({ lv }) {
    const n = tier(lv, [5, 6, 6, 6, 7, 7, 7, 8, 8, 8]);
    const k = tier(lv, [4, 5, 5, 6, 6, 6, 7, 7, 8, 8]);
    const path = hamiltonPath(n);
    // Cortes en k tramos de longitud >= 3
    const L = path.length;
    for (let t = 0; t < 200; t++) {
      const cuts = shuffle([...Array(L - 1).keys()].map((i) => i + 1)).slice(0, k - 1).sort((a, b) => a - b);
      const bounds = [0, ...cuts, L];
      let ok = true;
      for (let i = 0; i < k; i++) if (bounds[i + 1] - bounds[i] < 3) { ok = false; break; }
      if (!ok) continue;
      const segs = Array.from({ length: k }, (_, i) => path.slice(bounds[i], bounds[i + 1]));
      return { n, pairs: segs.map((sg) => [sg[0], sg[sg.length - 1]]), sol: segs, items: [] };
    }
    return null;
  },
  mount(el, s, done) {
    const { n } = s;
    rules(el, 'Une cada pareja de puntos del mismo color', 'Arrastra el dedo de un punto a su pareja. Los caminos no se pueden cruzar. Intenta llenar todo el tablero.');
    const paths = s.pairs.map(() => []);
    const endOf = {}; s.pairs.forEach(([a, b], i) => { endOf[a] = i; endOf[b] = i; });
    const box = h('div', { class: 'flow', style: { '--n': n } });
    const grid = h('div', { class: 'fgrid', style: { gridTemplateColumns: `repeat(${n},1fr)` } });
    const cells = Array.from({ length: n * n }, (_, p) => { const c = h('div', { class: 'fcell', 'data-p': p }); if (endOf[p] != null) c.append(h('i', { class: 'dot', style: { background: PAL[endOf[p]] } })); grid.append(c); return c; });
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', `0 0 ${n} ${n}`); svg.setAttribute('class', 'fsvg');
    box.append(grid, svg);
    const status = h('div', { class: 'count' });
    el.append(fit(zoomable(box, { pan: () => false }), 1, 200, 470), status);
    let cur = -1, ended = false, finishedBtn = null, before = null;
    const adj = (a, b) => (Math.abs(a - b) === 1 && Math.floor(a / n) === Math.floor(b / n)) || Math.abs(a - b) === n;
    const owner = (p) => paths.findIndex((pt) => pt.includes(p));
    const connected = (i) => { const pt = paths[i]; const [a, b] = s.pairs[i]; return pt.length >= 2 && ((pt[0] === a && pt[pt.length - 1] === b) || (pt[0] === b && pt[pt.length - 1] === a)); };
    const draw = () => {
      svg.innerHTML = '';
      paths.forEach((pt, i) => {
        if (pt.length < 2) return;
        const pl = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
        pl.setAttribute('points', pt.map((p) => `${(p % n) + 0.5},${Math.floor(p / n) + 0.5}`).join(' '));
        pl.setAttribute('stroke', PAL[i]); pl.setAttribute('class', connected(i) ? 'done' : '');
        svg.append(pl);
      });
      cells.forEach((c, p) => { const o = owner(p); c.style.background = o >= 0 ? PAL[o] + '26' : ''; });
      const nc = paths.filter((_, i) => connected(i)).length;
      const filled = cells.filter((_, p) => owner(p) >= 0).length;
      status.textContent = `Parejas unidas: ${nc} de ${paths.length} · Casillas: ${Math.round((100 * filled) / (n * n))} %`;
    };
    const check = () => {
      if (!paths.every((_, i) => connected(i))) { if (finishedBtn) { finishedBtn.remove(); finishedBtn = null; } return; }
      const full = cells.every((_, p) => owner(p) >= 0);
      if (full) { ended = true; wave(cells, { step: 9, up: 6 }); burst(grid, { n: 22, spread: 130 }); setTimeout(() => done({ score: 1, text: '¡Todo unido y el tablero lleno!' }), 700); return; }
      if (!finishedBtn) { finishedBtn = gbtn('Terminar así', () => { ended = true; done({ score: 0.8, text: 'Todas las parejas unidas. La próxima vez, intenta llenar también todo el tablero.' }); }, 'sec'); el.append(finishedBtn); toast('¡Todas unidas! Si puedes, llena también las casillas vacías.'); }
    };
    const cellAt = (e) => { const r = grid.getBoundingClientRect(); const c = Math.floor(((e.clientX - r.left) / r.width) * n), rr = Math.floor(((e.clientY - r.top) / r.height) * n); return c >= 0 && rr >= 0 && c < n && rr < n ? rr * n + c : null; };
    const extend = (p) => {
      const pt = paths[cur];
      const last = pt[pt.length - 1];
      if (p === last) return;
      const k = pt.indexOf(p);
      if (k >= 0) { pt.length = k + 1; draw(); return; }
      if (!adj(last, p)) return;
      if (connected(cur)) return;
      if (endOf[p] != null && endOf[p] !== cur) return;
      const o = owner(p);
      if (o >= 0 && o !== cur) { const op = paths[o]; op.length = op.indexOf(p); }
      pt.push(p); draw();
      if (connected(cur)) { touch(); s.pairs[cur].forEach((q) => pop(cells[q].firstElementChild, { to: 1.3, ms: 300 })); burst(cells[p], { n: 10, spread: 34 }); }
    };
    // Los caminos de la solución se dibujan de un extremo a otro
    const trace = () => { if (still()) return; [...svg.children].forEach((pl, i) => { const L = pl.getTotalLength(); anim(pl, [{ strokeDasharray: `${L} ${L}`, strokeDashoffset: L }, { strokeDasharray: `${L} ${L}`, strokeDashoffset: 0 }], { duration: 650, delay: i * 45, easing: 'ease-in-out' }); }); };
    const dots = () => cells.map((c) => c.firstElementChild).filter(Boolean);
    grid.addEventListener('pointerdown', (e) => {
      if (ended) return;
      const p = cellAt(e); if (p == null) return;
      e.preventDefault();
      before = paths.map((x) => x.slice());
      if (endOf[p] != null) { cur = endOf[p]; paths[cur] = [p]; }
      else { const o = owner(p); if (o < 0) return; cur = o; paths[o].length = paths[o].indexOf(p) + 1; }
      try { grid.setPointerCapture(e.pointerId); } catch (err) {}
      draw();
    });
    grid.addEventListener('pointermove', (e) => { if (cur < 0 || ended) return; const p = cellAt(e); if (p != null) extend(p); });
    const up = () => { if (cur < 0) return; cur = -1; draw(); check(); };
    grid.addEventListener('pointerup', up);
    // Toque anulado (por ejemplo, al apoyar otro dedo para ampliar): los caminos se quedan como estaban
    grid.addEventListener('pointercancel', () => { if (cur < 0) return; paths.forEach((_, i) => { paths[i] = before[i]; }); up(); });
    el.append(gbar(gbtn('Empezar de nuevo', () => { if (ended) return; paths.forEach((p) => (p.length = 0)); draw(); check(); }), gbtn('Ver solución', () => { if (ended) return; ended = true; s.sol.forEach((sg, i) => (paths[i] = sg.slice())); draw(); trace(); setTimeout(() => done({ score: 0.3, text: 'Esta es una forma de resolverlo.' }), 1200); })));
    draw(); deal(dots(), { from: 'crece', step: 40 });
  },
};

// ======================================================================
// Solitario tranquilo con baraja española (subir o bajar de uno en uno)
// ======================================================================
const RANKS = ['1', '2', '3', '4', '5', '6', '7', 'S', 'C', 'R'];
const RANK_NAME = ['as', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'sota', 'caballo', 'rey'];
const SUITS = ['oros', 'copas', 'espadas', 'bastos'];
const SUIT_COL = { oros: '#B7832A', copas: '#A8443A', espadas: '#1F3A68', bastos: '#0B5D3B' };
const SUIT_SVG = {
  oros: '<circle cx="12" cy="12" r="8" fill="currentColor"/><circle cx="12" cy="12" r="4.2" fill="none" stroke="#fff" stroke-width="1.6"/>',
  copas: '<path d="M6 4h12c0 5-2.5 8-6 8s-6-3-6-8z" fill="currentColor"/><path d="M12 12v5M8 20h8" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
  espadas: '<path d="M12 2l2.2 3.5V15h-4.4V5.5z" fill="currentColor"/><path d="M7 15.5h10M12 16v5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
  bastos: '<path d="M9.5 21c-.6-4 .2-9 1.2-13.5.4-1.8.4-3.4.1-4.5 2.6.6 3.9 2.6 3.4 5.1L12.6 21z" fill="currentColor"/><circle cx="12.6" cy="9" r="1" fill="#fff"/><circle cx="11.9" cy="14" r="1" fill="#fff"/>',
};
const near = (a, b, wrap) => Math.abs(a - b) === 1 || (wrap && Math.abs(a - b) === 9);
function solitaireSolvable(cols, stock, first, wrap, limit = 15000) {
  const seen = new Set();
  let nodes = 0;
  const heights = cols.map((c) => c.length);
  const go = (si, top) => {
    if (++nodes > limit) return null;
    if (heights.every((x) => x === 0)) return true;
    const key = heights.join(',') + '|' + si + '|' + top;
    if (seen.has(key)) return false;
    seen.add(key);
    for (let i = 0; i < cols.length; i++) {
      if (!heights[i]) continue;
      const r = cols[i][heights[i] - 1].r;
      if (near(r, top, wrap)) { heights[i]--; const x = go(si, r); heights[i]++; if (x) return x; if (x === null) return null; }
    }
    if (si < stock.length) { const x = go(si + 1, stock[si].r); if (x) return x; if (x === null) return null; }
    return false;
  };
  return go(0, first.r);
}
const solitario = {
  id: 'solitario', fam: 'razon', name: 'Solitario tranquilo', themed: false, game: true, long: true,
  gen({ lv, mode }) {
    let [nc, depth] = tier(lv, [[6, 3], [6, 3], [7, 3], [6, 4], [8, 3], [7, 4], [7, 4], [6, 5], [6, 5], [8, 4]]);
    if (mode === 'mission') [nc, depth] = [Math.min(nc, 6), Math.min(depth, 3)];
    const wrap = lv <= 2;
    let last = null;
    for (let t = 0; t < 30; t++) {
      const deck = shuffle(SUITS.flatMap((s) => RANKS.map((_, r) => ({ s, r }))));
      const cols = Array.from({ length: nc }, (_, i) => deck.slice(i * depth, i * depth + depth));
      const rest = deck.slice(nc * depth);
      const first = rest[0], stock = rest.slice(1);
      last = { cols, stock, first, wrap, items: [] };
      if (solitaireSolvable(cols, stock, first, wrap) === true) return last;
    }
    return last;
  },
  mount(el, s, done) {
    rules(el, 'Retira todas las cartas de las columnas', `Puedes coger la carta de abajo de una columna si es una más o una menos que la del montón${s.wrap ? ' (el rey y el as también se tocan)' : ''}. Si no hay jugada, saca otra del mazo.`);
    const cols = s.cols.map((c) => c.slice());
    let stock = s.stock.slice(), top = s.first, history = [], undos = 0, ended = false;
    const total = cols.reduce((a, c) => a + c.length, 0);
    const table = h('div', { class: 'sol', style: { gridTemplateColumns: `repeat(${cols.length},1fr)` } });
    const foot = h('div', { class: 'solfoot' });
    const card = (c, cls = '') => h('div', { class: 'pcard ' + cls, style: { color: SUIT_COL[c.s] }, 'aria-label': `${RANK_NAME[c.r]} de ${c.s}` }, h('b', {}, RANKS[c.r]), h('span', { class: 'suit', html: `<svg viewBox="0 0 24 24">${SUIT_SVG[c.s]}</svg>` }), h('b', { class: 'rb' }, RANKS[c.r]));
    const canPlay = (c) => near(c.r, top.r, s.wrap);
    const draw = () => {
      table.innerHTML = '';
      cols.forEach((col, i) => {
        const cd = h('div', { class: 'scol' });
        col.forEach((c, k) => {
          const last = k === col.length - 1;
          const el2 = card(c, last ? 'free' + (canPlay(c) ? ' can' : '') : 'under');
          if (last) tap(el2, () => play(i), 120);
          cd.append(el2);
        });
        if (!col.length) cd.append(h('div', { class: 'pcard empty' }));
        table.append(cd);
      });
      foot.innerHTML = '';
      const st = h('button', { class: 'pcard deck' + (stock.length ? '' : ' none'), type: 'button', 'aria-label': 'Mazo' }, h('span', {}, stock.length ? String(stock.length) : '—'));
      tap(st, drawStock, 200);
      foot.append(h('div', { class: 'pile' }, st, h('small', {}, 'Mazo')), h('div', { class: 'pile' }, h('div', { class: 'pstack' }, history.length ? card(history[history.length - 1].prev, 'beneath') : null, card(top, 'top')), h('small', {}, 'Montón')));
      const left = cols.reduce((a, c) => a + c.length, 0);
      foot.append(h('div', { class: 'pile info' }, h('b', {}, String(total - left)), h('small', {}, `de ${total} retiradas`)));
    };
    const deckEl = () => foot.querySelector('.deck'), topEl = () => foot.querySelector('.top'), lastEl = (i) => table.children[i].lastElementChild;
    const anyMove = () => cols.some((c) => c.length && canPlay(c[c.length - 1]));
    const finish = (won) => {
      if (ended) return; ended = true;
      if (won) { burst(topEl(), { n: 20, spread: 90, delay: 260 }); }
      const left = cols.reduce((a, c) => a + c.length, 0);
      setTimeout(() => done({ score: won ? Math.max(0.6, 1 - 0.02 * undos) : 0.8 * (total - left) / total, text: won ? '¡Todas las columnas despejadas!' : `Se acabó el mazo. Has retirado ${total - left} de ${total} cartas.` }), 500);
    };
    const after = () => {
      draw();
      if (cols.every((c) => !c.length)) finish(true);
      else if (!stock.length && !anyMove()) setTimeout(() => { if (!ended && !anyMove() && !stock.length) toast('No quedan jugadas. Puedes deshacer o terminar.'); }, 300);
    };
    function play(i) {
      if (ended) return;
      const col = cols[i]; const c = col[col.length - 1];
      if (!c) return;
      if (!canPlay(c)) { shake(table.children[i].lastChild); return; }
      const from = lastEl(i).getBoundingClientRect();
      history.push({ t: 'p', i, prev: top });
      col.pop(); top = c; after();
      flyIn(topEl(), from, { ms: 330, spin: i % 2 ? 8 : -8 });
      if (col.length) pop(lastEl(i), { to: 1.05, delay: 90 });
    }
    function drawStock() {
      if (ended || !stock.length) return;
      const from = deckEl().getBoundingClientRect();
      history.push({ t: 's', prev: top });
      top = stock.shift(); after();
      flyIn(topEl(), from, { ms: 320, size: false }); turn(topEl(), () => {}, { ms: 420 });
    }
    const undo = () => {
      if (ended || !history.length) return;
      const hst = history.pop(); undos++;
      const from = topEl().getBoundingClientRect();
      if (hst.t === 'p') cols[hst.i].push(top); else { stock.unshift(top); ghostFly(topEl(), deckEl(), { ms: 260, fade: true }); }
      top = hst.prev; draw();
      if (hst.t === 'p') flyIn(lastEl(hst.i), from);
    };
    el.append(table, foot, h('div', { class: 'grow' }), gbar(gbtn('Deshacer', undo), gbtn('Terminar', () => finish(false))));
    draw();
    // Reparto desde el mazo, fila a fila
    const deep = Math.max(...cols.map((c) => c.length)), order = [];
    for (let k = 0; k < deep; k++) for (const cd of table.children) if (cd.children[k]) order.push(cd.children[k]);
    deal(order, { deck: deckEl(), step: 38, max: 900, ms: 340 }); flyIn(topEl(), deckEl(), { size: false, delay: 300 });
  },
};

// ======================================================================
// Escalera de letras: juntar letras iguales para subir (A+A=B, B+B=C…)
// ======================================================================
const LET = 'ABCDEFGHIJK';
const combinar = {
  id: 'combinar', fam: 'razon', name: 'Escalera de letras', themed: false, game: true, long: true,
  gen({ lv, mode }) {
    let goal = tier(lv, [5, 6, 6, 6, 7, 7, 7, 8, 8, 9]);
    if (mode === 'mission') goal = Math.min(goal, 6);
    return { goal, items: [] };
  },
  mount(el, s, done) {
    rules(el, `Junta letras iguales hasta llegar a la ${LET[s.goal - 1]}`, 'Desliza el dedo sobre el tablero o usa las flechas. Dos A forman una B, dos B una C…');
    const N = 4;
    let g = Array(N * N).fill(0), prev = null, moves = 0, ended = false;
    const spawn = () => { const e = g.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0); if (!e.length) return -1; const p = pick(e); g[p] = Math.random() < 0.9 ? 1 : 2; return p; };
    spawn(); spawn();
    const board = h('div', { class: 'c48' });
    const cells = Array.from({ length: N * N }, () => { const c = h('div', { class: 'c48c' }); board.append(c); return c; });
    const target = h('div', { class: 'c48goal' });
    const tile = (i) => cells[i].firstElementChild;
    const draw = () => {
      cells.forEach((c, i) => { c.innerHTML = ''; if (g[i]) c.append(h('b', { class: 'c48t v' + Math.min(g[i], 9) }, LET[g[i] - 1])); });
      const best = Math.max(...g);
      target.innerHTML = '';
      for (let v = 1; v <= s.goal; v++) target.append(h('span', { class: 'v' + Math.min(v, 9) + (v <= best ? ' got' : '') }, LET[v - 1]));
    };
    const slide = (dir) => {
      if (ended) return;
      const ng = g.slice(); let moved = false; const merged = [], from = {}; // from: de qué casillas viene cada ficha
      for (let k = 0; k < N; k++) {
        const idx = Array.from({ length: N }, (_, i) => (dir === 'L' ? k * N + i : dir === 'R' ? k * N + (N - 1 - i) : dir === 'U' ? i * N + k : (N - 1 - i) * N + k));
        const src = idx.filter((p) => ng[p]), vals = src.map((p) => ng[p]);
        const out = [];
        for (let i = 0; i < vals.length; i++) {
          if (i + 1 < vals.length && vals[i] === vals[i + 1]) { out.push(vals[i] + 1); merged.push(idx[out.length - 1]); from[idx[out.length - 1]] = [src[i], src[i + 1]]; i++; }
          else { out.push(vals[i]); from[idx[out.length - 1]] = [src[i]]; }
        }
        idx.forEach((p, i) => { const v = out[i] || 0; if (ng[p] !== v) moved = true; ng[p] = v; });
      }
      if (!moved) { shake(board); return; }
      // Las que se juntan viajan como copias; el resto se desliza a su casilla y la nueva aparece al final
      merged.forEach((p) => from[p].forEach((q) => ghostFly(tile(q), cells[p], { ms: 140 })));
      prev = g; g = ng; moves++; const born = spawn(); draw();
      for (const [p, q] of Object.entries(from)) if (q.length === 1 && q[0] !== +p) flyIn(tile(p), cells[q[0]], { ms: 140, arc: .01 });
      merged.forEach((p) => { anim(tile(p), [{ opacity: 0, scale: .9 }, { opacity: 0, scale: .9, offset: .4 }, { opacity: 1, scale: 1.16, offset: .68 }, { opacity: 1, scale: 1 }], { duration: 330 }); if (g[p] >= 4) burst(tile(p), { n: 8, spread: 34, delay: 140 }); });
      if (born >= 0) pop(tile(born), { from: .2, ms: 180, delay: 130 });
      if (Math.max(...g) >= s.goal) { ended = true; setTimeout(() => done({ score: 1, text: `¡Has llegado a la ${LET[s.goal - 1]} en ${moves} movimientos!` }), 600); return; }
      const canMove = g.some((v, i) => !v || (i % N < N - 1 && g[i + 1] === v) || (i + N < N * N && g[i + N] === v));
      if (!canMove) toast('No quedan movimientos. Puedes deshacer el último o terminar.');
    };
    let sx = 0, sy = 0, down = false;
    board.addEventListener('pointerdown', (e) => { down = true; sx = e.clientX; sy = e.clientY; try { board.setPointerCapture(e.pointerId); } catch (err) {} });
    board.addEventListener('pointerup', (e) => {
      if (!down) return; down = false;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
      slide(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'R' : 'L') : (dy > 0 ? 'D' : 'U'));
    });
    const arrow = (d, path, label) => { const b = h('button', { class: 'arrow', type: 'button', 'aria-label': label, html: `<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>` }); tap(b, () => slide(d), 90); return b; };
    const pad = h('div', { class: 'arrows' }, arrow('L', 'M15 6l-6 6 6 6', 'Izquierda'), arrow('U', 'M6 15l6-6 6 6', 'Arriba'), arrow('D', 'M6 9l6 6 6-6', 'Abajo'), arrow('R', 'M9 6l6 6-6 6', 'Derecha'));
    el.append(target, fit(board, 1, 200, 440), pad, gbar(gbtn('Deshacer', () => { if (ended || !prev) return; g = prev; prev = null; draw(); cells.forEach((c, i) => tile(i) && pop(tile(i), { from: .85, ms: 160 })); }), gbtn('Terminar', () => { if (ended) return; ended = true; const best = Math.max(...g); done({ score: clamp((best - 1) / (s.goal - 1), 0, 1) * 0.8, text: `Has llegado hasta la ${LET[best - 1]}.` }); })));
    draw(); deal(target.children, { step: 30 }); deal(cells.map((c) => c.firstElementChild), { from: 'crece', step: 120, delay: 200 });
  },
};

// ======================================================================
// Bloques que encajan: llenar el tablero con todas las piezas
// ======================================================================
function partition(w, hgt, minS, maxS) {
  for (let t = 0; t < 300; t++) {
    const N = w * hgt;
    const own = Array(N).fill(-1);
    const sizes = [];
    let k = 0;
    const nb = (p) => { const r = Math.floor(p / w), c = p % w; return [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < hgt && b < w).map(([a, b]) => a * w + b); };
    let ok = true;
    while (own.includes(-1)) {
      const start = own.indexOf(-1);
      const target = minS + rnd(maxS - minS + 1);
      const cells = [start]; own[start] = k;
      while (cells.length < target) {
        const fr = shuffle(cells.flatMap(nb).filter((q) => own[q] === -1));
        if (!fr.length) break;
        own[fr[0]] = k; cells.push(fr[0]);
      }
      sizes.push(cells.length); k++;
    }
    // Las piezas de 1 casilla se unen a una vecina
    for (let i = 0; i < k; i++) {
      if (sizes[i] >= Math.max(2, minS - 1)) continue;
      const cells = own.map((o, p) => (o === i ? p : -1)).filter((p) => p >= 0);
      const nbOwn = cells.flatMap(nb).map((q) => own[q]).filter((o) => o !== i && sizes[o] + sizes[i] <= maxS + 1);
      if (!nbOwn.length) { ok = false; break; }
      const to = nbOwn[0]; cells.forEach((p) => (own[p] = to)); sizes[to] += sizes[i]; sizes[i] = 0;
    }
    if (!ok) continue;
    const ids = [...new Set(own)];
    return ids.map((id) => own.map((o, p) => (o === id ? p : -1)).filter((p) => p >= 0));
  }
  return null;
}
const normShape = (cells) => { const mr = Math.min(...cells.map((c) => c[0])), mc = Math.min(...cells.map((c) => c[1])); return cells.map(([r, c]) => [r - mr, c - mc]).sort((a, b) => a[0] - b[0] || a[1] - b[1]); };
const rot = (cells) => normShape(cells.map(([r, c]) => [c, -r]));
const bloques = {
  id: 'bloques', fam: 'coord', name: 'Bloques que encajan', themed: false, game: true,
  gen({ lv }) {
    const [w, hg] = tier(lv, [[4, 4], [5, 4], [5, 4], [5, 5], [5, 5], [6, 5], [6, 5], [6, 6], [6, 6], [7, 6]]);
    const [mn, mx] = lv <= 1 ? [3, 4] : [3, 5];
    const parts = partition(w, hg, mn, mx);
    if (!parts) return null;
    const rotate = lv >= 3;
    const pieces = parts.map((cells, i) => {
      let shape = normShape(cells.map((p) => [Math.floor(p / w), p % w]));
      const home = cells.map((p) => [Math.floor(p / w), p % w]);
      if (rotate) { const k = rnd(4); for (let j = 0; j < k; j++) shape = rot(shape); }
      return { shape, home: normShape(home), at: [Math.min(...home.map((x) => x[0])), Math.min(...home.map((x) => x[1]))], color: PAL[i % PAL.length] };
    });
    return { w, h: hg, pieces: shuffle(pieces), rotate, items: [] };
  },
  mount(el, s, done) {
    rules(el, 'Encaja todas las piezas en el tablero', `Arrastra cada pieza a su sitio, o tócala y toca después la casilla de su cuadro marcado.${s.rotate ? ' Con «Girar» le das la vuelta.' : ''} Toca una pieza colocada para quitarla.`);
    const { w } = s, H = s.h;
    const pcs = s.pieces.map((p, i) => ({ ...p, i, cur: p.shape.map((x) => x.slice()), pos: null }));
    let sel = null, hints = 0, ended = false;
    const board = h('div', { class: 'blk', style: { gridTemplateColumns: `repeat(${w},1fr)` } });
    const cells = Array.from({ length: w * H }, (_, p) => { const c = h('button', { class: 'bcell', type: 'button', 'aria-label': `Casilla ${p + 1}` }); tap(c, () => clickCell(p), 80); c.addEventListener('pointerdown', (e) => { const o = occ()[p]; if (o >= 0) grab(pcs[o], e); }); board.append(c); return c; });
    const tray = h('div', { class: 'tray' });
    const occ = () => { const o = Array(w * H).fill(-1); pcs.forEach((p) => { if (p.pos) p.cur.forEach(([r, c]) => (o[(p.pos[0] + r) * w + p.pos[1] + c] = p.i)); }); return o; };
    const draw = () => {
      const o = occ();
      cells.forEach((c, p) => { const pi = o[p]; c.style.background = pi >= 0 ? pcs[pi].color : ''; c.classList.toggle('filled', pi >= 0); });
      tray.innerHTML = '';
      pcs.filter((p) => !p.pos).forEach((p) => {
        const R = Math.max(...p.cur.map((x) => x[0])) + 1, Cc = Math.max(...p.cur.map((x) => x[1])) + 1;
        const m = h('button', { class: 'bpiece' + (sel === p ? ' sel' : ''), type: 'button', 'data-k': p.i, style: { gridTemplateColumns: `repeat(${Cc},18px)`, gridTemplateRows: `repeat(${R},18px)` } });
        p.cur.forEach(([r, c], k) => m.append(h('i', { style: { gridRow: r + 1, gridColumn: c + 1, background: p.color }, class: k === 0 ? 'anchor' : '' })));
        tap(m, () => { sel = sel === p ? null : p; draw(); if (sel) pop(trayEl(p), { to: 1.08 }); }, 80);
        m.addEventListener('pointerdown', (e) => grab(p, e));
        tray.append(m);
      });
      rotBtn.disabled = !sel;
    };
    const fitsAt = (p, r0, c0) => { const o = occ(); return p.cur.every(([r, c]) => { const rr = r0 + r, cc = c0 + c; return rr >= 0 && cc >= 0 && rr < H && cc < w && o[rr * w + cc] < 0; }); };
    const trayEl = (p) => [...tray.children].find((m) => m.dataset.k === String(p.i));
    const cellsOf = (p) => p.cur.map(([r, c]) => cells[(p.pos[0] + r) * w + p.pos[1] + c]);
    // Rectángulo que ocupa la pieza ya colocada
    const spot = (p) => { const rs = cellsOf(p).map((c) => c.getBoundingClientRect()), l = Math.min(...rs.map((r) => r.left)), t = Math.min(...rs.map((r) => r.top)); return { left: l, top: t, width: Math.max(...rs.map((r) => r.right)) - l, height: Math.max(...rs.map((r) => r.bottom)) - t }; };
    // Las piezas de la bandeja se recolocan deslizándose
    const redraw = () => flip(() => tray.children, draw, { ms: 220 });
    const settle = (p) => { cellsOf(p).forEach((c, k) => pop(c, { to: 1.07, delay: k * 18 })); };
    const allIn = () => {
      if (!pcs.every((x) => x.pos)) return;
      ended = true; wave(cells, { step: 14, up: 6, delay: 200 }); burst(board, { n: 22, spread: 130, delay: 200 });
      setTimeout(() => done({ score: Math.max(0.4, 1 - 0.1 * hints), text: '¡Todas las piezas encajadas!' }), 700);
    };
    // Arrastrar: la pieza sigue al dedo (un poco por encima, para verla) y el tablero enseña dónde caería
    function grab(p, e0) {
      if (ended || (e0.button || 0) > 0) return;
      const x0 = e0.clientX, y0 = e0.clientY, id = e0.pointerId, touchy = e0.pointerType !== 'mouse';
      let g = null, at = null, pitch = 0, W = 0, HH = 0;
      const clear = () => cells.forEach((c) => c.classList.remove('drop'));
      const start = () => {
        pitch = cells[1].offsetLeft - cells[0].offsetLeft;
        const size = cells[0].offsetWidth, R = Math.max(...p.cur.map((x) => x[0])) + 1, Cc = Math.max(...p.cur.map((x) => x[1])) + 1;
        W = Cc * pitch - (pitch - size); HH = R * pitch - (pitch - size);
        // Sin volver a dibujar la bandeja: si se quita la pieza que se está tocando, algunos móviles pierden el dedo
        const placed = p.pos; p.pos = null; sel = null;
        if (placed) draw(); else { tray.querySelectorAll('.sel').forEach((x) => x.classList.remove('sel')); rotBtn.disabled = true; }
        g = h('div', { class: 'bghost', style: { gridTemplateColumns: `repeat(${Cc},${size}px)`, gridTemplateRows: `repeat(${R},${size}px)`, gap: (pitch - size) + 'px' } }, ...p.cur.map(([r, c]) => h('i', { style: { gridRow: r + 1, gridColumn: c + 1, background: p.color } })));
        document.body.append(g); pop(g, { from: .5, ms: 160 });
        const m = trayEl(p); if (m) m.style.opacity = .25;
      };
      const move = (e) => {
        if (e.pointerId !== id) return;
        if (!g) { if (Math.hypot(e.clientX - x0, e.clientY - y0) < 9) return; start(); }
        e.preventDefault();
        const left = e.clientX - W / 2, top = touchy ? e.clientY - HH - 26 : e.clientY - HH / 2;
        g.style.left = left + 'px'; g.style.top = top + 'px';
        const b = cells[0].getBoundingClientRect(), c = Math.round((left - b.left) / pitch), r = Math.round((top - b.top) / pitch);
        clear(); at = fitsAt(p, r, c) ? [r, c] : null;
        if (at) p.cur.forEach(([rr, cc]) => cells[(r + rr) * w + c + cc].classList.add('drop'));
      };
      const drop = (e) => {
        if (e.pointerId !== id) return;
        document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', drop); document.removeEventListener('pointercancel', drop);
        if (!g) return;
        clear();
        const from = g.getBoundingClientRect(); g.remove();
        if (at && e.type === 'pointerup') { p.pos = at; touch(); redraw(); settle(p); allIn(); }
        else { draw(); flyIn(trayEl(p), from); }
      };
      document.addEventListener('pointermove', move, { passive: false }); document.addEventListener('pointerup', drop); document.addEventListener('pointercancel', drop);
    }
    function clickCell(p) {
      if (ended) return;
      const o = occ();
      if (o[p] >= 0 && !sel) { const x = pcs[o[p]], from = spot(x); x.pos = null; redraw(); flyIn(trayEl(x), from); return; }
      if (o[p] >= 0 && sel) { pcs[o[p]].pos = null; }
      if (!sel) { toast('Primero toca una pieza de abajo.'); return; }
      const r = Math.floor(p / w), c = p % w;
      const [ar, ac] = sel.cur[0];
      if (!fitsAt(sel, r - ar, c - ac)) { shake(board); toast('No cabe ahí.'); draw(); return; }
      const x = sel; x.pos = [r - ar, c - ac]; sel = null;
      ghostFly(trayEl(x), spot(x), { ms: 220 }); redraw(); settle(x); allIn();
    }
    const rotBtn = gbtn('Girar', () => { if (!sel) return; sel.cur = rot(sel.cur); draw(); anim(trayEl(sel), [{ rotate: '-90deg' }, { rotate: '0deg' }], { duration: 260 }); }, 'sec');
    const hint = gbtn('Pista', () => {
      if (ended) return;
      const p = pcs.find((x) => !x.pos);
      if (!p) return;
      const o = occ();
      const homeCells = p.home.map(([r, c]) => (p.at[0] + r) * w + p.at[1] + c);
      if (homeCells.some((q) => o[q] >= 0)) { toast('Quita alguna pieza para recibir una pista.'); return; }
      p.cur = p.home.map((x) => x.slice()); p.pos = p.at.slice(); hints++; sel = null;
      ghostFly(trayEl(p), spot(p), { ms: 320 }); redraw(); settle(p); allIn();
    });
    el.append(fit(board, w / H, 170, w * 72), tray, gbar(s.rotate ? rotBtn : null, hint, gbtn('Quitar todas', () => { const from = pcs.filter((p) => p.pos).map((p) => [p, spot(p)]); pcs.forEach((p) => (p.pos = null)); sel = null; draw(); from.forEach(([p, r]) => flyIn(trayEl(p), r)); })));
    draw(); deal(cells, { from: 'crece', step: 12 }); deal(tray.children, { step: 60, delay: 200 });
  },
};

// ======================================================================
// Azulejos en hilera: intercambiar azulejos vecinos para alinear tres o más
// ======================================================================
const AZ = [
  { c: '#1F3A68', d: '<path d="M50 14c7 12 7 24 0 36-7-12-7-24 0-36zM50 86c-7-12-7-24 0-36 7 12 7 24 0 36zM14 50c12-7 24-7 36 0-12 7-24 7-36 0zM86 50c-12 7-24 7-36 0 12-7 24-7 36 0z"/><circle cx="50" cy="50" r="7" fill="#fff"/>' },
  { c: '#0B5D3B', d: '<path d="M50 12l9 26h27l-22 16 8 26-22-16-22 16 8-26-22-16h27z"/>' },
  { c: '#B7832A', d: '<circle cx="50" cy="50" r="20"/><g stroke="currentColor" stroke-width="7" stroke-linecap="round"><path d="M50 10v12M50 78v12M10 50h12M78 50h12M22 22l8 8M70 70l8 8M78 22l-8 8M22 78l8-8"/></g>' },
  { c: '#A8443A', d: '<path d="M50 10l36 40-36 40-36-40z"/><path d="M50 32l16 18-16 18-16-18z" fill="#fff"/>' },
  { c: '#6B3A63', d: '<path d="M50 84S16 62 16 38a17 17 0 0 1 34-4 17 17 0 0 1 34 4c0 24-34 46-34 46z"/>' },
  { c: '#2E7D86', d: '<path d="M12 40c10-12 20-12 30 0s20 12 30 0 14-8 16-6v14c-2-2-6 6-16 6s-20-12-30 0-20 12-30 0z"/><path d="M12 64c10-12 20-12 30 0s20 12 30 0 14-8 16-6v12c-2-2-6 6-16 6s-20-12-30 0-20 12-30 0z"/>' },
];
export const azSvg = (t) => `<svg viewBox="0 0 100 100" fill="currentColor" style="color:${AZ[t].c}">${AZ[t].d}</svg>`;
export function runs(g, n) {
  const kill = new Set();
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const v = g[r * n + c]; if (v < 0) continue;
    if (c <= n - 3 && g[r * n + c + 1] === v && g[r * n + c + 2] === v) { let k = c; while (k < n && g[r * n + k] === v) kill.add(r * n + k++); }
    if (r <= n - 3 && g[(r + 1) * n + c] === v && g[(r + 2) * n + c] === v) { let k = r; while (k < n && g[k * n + c] === v) kill.add(k++ * n + c); }
  }
  return kill;
}
export function findSwap(g, n) {
  for (let p = 0; p < n * n; p++) for (const q of [p + 1, p + n]) {
    if (q >= n * n || (q === p + 1 && q % n === 0)) continue;
    const t = g.slice(); [t[p], t[q]] = [t[q], t[p]];
    if (runs(t, n).size) return [p, q];
  }
  return null;
}
const hilera = {
  id: 'hilera', fam: 'coord', name: 'Azulejos en hilera', themed: false, game: true, long: true,
  gen({ lv, mode }) {
    const n = 7;
    const types = lv <= 3 ? 5 : 6;
    const goals = lv <= 1 ? [[rnd(types), 14]] : sample([...Array(types).keys()], lv >= 8 ? 3 : 2).map((t) => [t, tier(lv, [0, 12, 12, 14, 15, 16, 18, 14, 15, 16])]);
    if (mode === 'mission') { goals.splice(2); goals.forEach((g) => (g[1] = Math.min(g[1], 12))); }
    return { n, types, goals, par: goals.reduce((a, g) => a + g[1], 0) / (lv <= 4 ? 2.2 : lv <= 7 ? 2.5 : 2.8), items: [] };
  },
  mount(el, s, done) {
    const { n, types } = s;
    rules(el, 'Cambia de sitio dos azulejos vecinos para alinear tres iguales', 'Toca un azulejo y después uno de al lado, o desliza el dedo. Sin prisa: no hay límite de movimientos.');
    const rand = () => rnd(types);
    let g = Array(n * n).fill(-1);
    for (let p = 0; p < n * n; p++) { let v; do { v = rand(); } while ((p % n >= 2 && g[p - 1] === v && g[p - 2] === v) || (p >= 2 * n && g[p - n] === v && g[p - 2 * n] === v)); g[p] = v; }
    if (!findSwap(g, n)) g = shuffle(g);
    const got = Object.fromEntries(s.goals.map(([t]) => [t, 0]));
    let moves = 0, busy = false, sel = -1, ended = false, hints = 0;
    const goalBox = h('div', { class: 'azgoals' });
    const board = h('div', { class: 'az', style: { gridTemplateColumns: `repeat(${n},1fr)` } });
    const cells = Array.from({ length: n * n }, (_, p) => { const c = h('div', { class: 'azc', 'data-p': p }); board.append(c); return c; });
    const movesEl = h('div', { class: 'count' });
    const draw = (gone = new Set()) => {
      cells.forEach((c, p) => { c.innerHTML = g[p] >= 0 ? azSvg(g[p]) : ''; c.classList.toggle('sel', p === sel); c.classList.toggle('gone', gone.has(p)); });
      goalBox.innerHTML = '';
      s.goals.forEach(([t, need]) => goalBox.append(h('div', { class: 'azgoal' + (got[t] >= need ? ' ok' : '') }, h('span', { html: azSvg(t) }), h('b', {}, `${Math.min(got[t], need)} / ${need}`))));
      movesEl.textContent = `Movimientos: ${moves}`;
    };
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const resolve = async () => {
      let kill = runs(g, n);
      while (kill.size) {
        [...kill].forEach((p, k) => {
          if (got[g[p]] != null) { got[g[p]]++; ghostFly(cells[p], goalBox.children[s.goals.findIndex(([t]) => t === g[p])].firstElementChild, { ms: 420, delay: 60 + k * 26, arc: 20 }); }
          else if (!(k % 2)) burst(cells[p], { n: 6, spread: 26 });
        });
        draw(kill); await wait(260);
        for (const p of kill) g[p] = -1;
        const drop = []; // cuántas filas cae cada azulejo
        for (let c = 0; c < n; c++) {
          const col = [];
          for (let r = n - 1; r >= 0; r--) if (g[r * n + c] >= 0) col.push([g[r * n + c], r]);
          const fresh = n - col.length;
          for (let r = n - 1, k = 0; r >= 0; r--, k++) { const p = r * n + c; if (k < col.length) { g[p] = col[k][0]; drop[p] = r - col[k][1]; } else { g[p] = rand(); drop[p] = fresh; } }
        }
        draw(); const ph = cells[n].offsetTop - cells[0].offsetTop;
        drop.forEach((d, p) => fall(cells[p], d * ph, { delay: (p % n) * 14 }));
        await wait(still() ? 200 : 380);
        kill = runs(g, n);
      }
      if (s.goals.every(([t, need]) => got[t] >= need)) {
        ended = true;
        const sc = moves <= s.par ? 1 : Math.max(0.6, s.par / moves);
        setTimeout(() => done({ score: Math.max(0.4, sc - 0.05 * hints), text: `¡Objetivo cumplido en ${moves} movimientos!` }), 400);
        return;
      }
      if (!findSwap(g, n)) { do { g = shuffle(g); } while (runs(g, n).size || !findSwap(g, n)); toast('No quedaban jugadas: he mezclado los azulejos.'); draw(); deal(cells, { from: 'crece', step: 8 }); }
    };
    const cross = (a, b) => { flyIn(cells[a], cells[b].getBoundingClientRect(), { ms: 190 }); flyIn(cells[b], cells[a].getBoundingClientRect(), { ms: 190 }); };
    const trySwap = async (a, b) => {
      if (busy || ended) return;
      const ra = Math.floor(a / n), rb = Math.floor(b / n);
      if (!((Math.abs(a - b) === 1 && ra === rb) || Math.abs(a - b) === n)) { sel = b; draw(); return; }
      busy = true; sel = -1; cells.forEach((c) => c.classList.remove('hintme'));
      touch();
      [g[a], g[b]] = [g[b], g[a]]; draw(); cross(a, b); await wait(200);
      if (!runs(g, n).size) { [g[a], g[b]] = [g[b], g[a]]; draw(); cross(a, b); await wait(200); busy = false; return; }
      moves++; await resolve(); busy = false; draw();
    };
    let downP = null, sx = 0, sy = 0;
    const cellAt = (e) => { const t = document.elementFromPoint(e.clientX, e.clientY); const c = t && t.closest ? t.closest('.azc') : null; return c ? +c.dataset.p : null; };
    board.addEventListener('pointerdown', (e) => { if (busy || ended) return; const tc = e.target && e.target.closest ? e.target.closest('.azc') : null; downP = tc ? +tc.dataset.p : cellAt(e); sx = e.clientX; sy = e.clientY; });
    // Al deslizar, el cambio se hace en cuanto se ve hacia dónde va el dedo, sin esperar a que se levante
    const swipe = (e) => {
      const p = downP, dx = e.clientX - sx, dy = e.clientY - sy;
      if (p == null || Math.max(Math.abs(dx), Math.abs(dy)) <= 22) return false;
      downP = null;
      const q = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? (p % n < n - 1 ? p + 1 : -1) : (p % n > 0 ? p - 1 : -1)) : (dy > 0 ? (p + n < n * n ? p + n : -1) : (p - n >= 0 ? p - n : -1));
      if (q >= 0) trySwap(p, q);
      return true;
    };
    board.addEventListener('pointermove', swipe);
    board.addEventListener('pointercancel', () => { downP = null; });
    board.addEventListener('pointerup', (e) => {
      if (swipe(e) || downP == null) return;
      const p = downP; downP = null;
      if (sel < 0) { sel = p; draw(); } else if (sel === p) { sel = -1; draw(); } else trySwap(sel, p);
    });
    const giveUp = () => { if (ended) return; ended = true; const prog = s.goals.reduce((a, [t, need]) => a + Math.min(1, got[t] / need), 0) / s.goals.length; done({ score: 0.8 * prog, text: 'Partida terminada. ¡Otra vez será!' }); };
    el.append(goalBox, fit(board, 1, 200, 460), movesEl, gbar(gbtn('Pista', () => { if (busy || ended) return; const sw = findSwap(g, n); if (!sw) return; hints++; sw.forEach((p) => cells[p].classList.add('hintme')); }), gbtn('Terminar', giveUp)));
    draw();
    requestAnimationFrame(() => { const ph = cells[n].offsetTop - cells[0].offsetTop; cells.forEach((c, p) => fall(c, ph * n, { delay: (p % n) * 30 + (n - 1 - Math.floor(p / n)) * 18 })); });
  },
};

export default [gemelas, sudoku, nonograma, caminos, solitario, combinar, bloques, hilera];
