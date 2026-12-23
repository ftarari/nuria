// Juegos de fichas y lógica. Aquí están Caminos de colores y Escalera de letras; los demás tienen su propio archivo.
// Diseños y nombres propios; ninguno tiene cuenta atrás ni se puede «perder» de golpe.
import { h, tap, toast, fit, rules } from '../ui.js';
import { zoomable } from '../zoom.js';
import { gbar, gbtn, borrar, terminar } from '../botones.js';
import { pick, shuffle, tier, clamp } from '../util.js';
import { gemelas } from './gemelas.js';
import { hilera } from './hilera.js';
import { solitario } from './solitario.js';
import { sudoku } from './sudoku.js';
import { nonograma } from './nonograma.js';
import { bloques } from './bloques.js';
import { still, anim, deal, flyIn, ghostFly, pop, wave, burst, touch } from '../anim.js';

const shake = (el) => { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); };
// Paleta sobria compartida
export const PAL = ['#0B5D3B', '#1F3A68', '#B7832A', '#A8443A', '#6B3A63', '#2E7D86', '#6C7A2C', '#8A5A2B'];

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
    let cur = -1, ended = false, united = false, before = null;
    const order = []; // caminos dibujados, del más antiguo al más reciente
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
      if (!paths.every((_, i) => connected(i))) { if (united) { united = false; endBtn.classList.replace('sec', 'ghost'); } return; }
      const full = cells.every((_, p) => owner(p) >= 0);
      if (full) { ended = true; wave(cells, { step: 9, up: 6 }); burst(grid, { n: 22, spread: 130 }); setTimeout(() => done({ score: 1, text: '¡Todo unido y el tablero lleno!' }), 700); return; }
      if (!united) { united = true; endBtn.classList.replace('ghost', 'sec'); pop(endBtn, { to: 1.08, delay: 250 }); toast('¡Todas unidas! Si puedes, llena también las casillas vacías. Si no, pulsa «Terminar».', 4200); }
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
    const up = () => { if (cur < 0) return; const k = order.indexOf(cur); if (k >= 0) order.splice(k, 1); order.push(cur); cur = -1; draw(); check(); };
    grid.addEventListener('pointerup', up);
    // Toque anulado (por ejemplo, al apoyar otro dedo para ampliar): los caminos se quedan como estaban
    grid.addEventListener('pointercancel', () => { if (cur < 0) return; paths.forEach((_, i) => { paths[i] = before[i]; }); up(); });
    const undo = () => { if (ended) return; let i; do i = order.pop(); while (i != null && paths[i].length < 2); if (i == null) return; paths[i].length = 0; draw(); check(); };
    const clear = () => { if (ended) return; paths.forEach((p) => (p.length = 0)); order.length = 0; draw(); check(); };
    // Con todas las parejas unidas ya no falta más que llenar huecos; si no, se enseña una solución
    const endBtn = terminar(() => { if (ended) return; ended = true; if (united) { done({ score: 0.8, text: 'Todas las parejas unidas. La próxima vez, intenta llenar también todo el tablero.' }); return; } s.sol.forEach((sg, i) => (paths[i] = sg.slice())); draw(); trace(); setTimeout(() => done({ score: 0.3, text: 'Esta es una forma de resolverlo.' }), 1200); }, { ready: () => united });
    el.append(gbar(borrar(undo, clear, { ask: 'Se quitan todos los caminos que has dibujado.' }), endBtn));
    draw(); deal(dots(), { from: 'crece', step: 40 });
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
    el.append(target, fit(board, 1, 200, 440), pad, gbar(gbtn('Deshacer', () => { if (ended || !prev) return; g = prev; prev = null; draw(); cells.forEach((c, i) => tile(i) && pop(tile(i), { from: .85, ms: 160 })); }, 'ghost', 'deshacer'), terminar(() => { if (ended) return; ended = true; const best = Math.max(...g); done({ score: clamp((best - 1) / (s.goal - 1), 0, 1) * 0.8, text: `Has llegado hasta la ${LET[best - 1]}.` }); })));
    draw(); deal(target.children, { step: 30 }); deal(cells.map((c) => c.firstElementChild), { from: 'crece', step: 120, delay: 200 });
  },
};

export default [gemelas, sudoku, nonograma, caminos, solitario, combinar, bloques, hilera];
