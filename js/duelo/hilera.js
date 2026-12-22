// Azulejos en hilera por turnos: un tablero para los dos y tantos puntos como azulejos se quiten.
import { h, fit } from '../ui.js';
import { rnd, shuffle, pick } from '../util.js';
import { still, burst, fall, flyIn, deal, touch } from '../anim.js';
import { azSvg, runs, findSwap } from '../ex/tablero.js';
import { gbar, gbtn, pickByLevel, pts } from './comun.js';

const N = 7;
// Puede haber premio de «otro turno»: cuatro o más en línea
function longRun(g) {
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    const v = g[r * N + c]; if (v < 0) continue;
    if (c <= N - 4 && [1, 2, 3].every((k) => g[r * N + c + k] === v)) return true;
    if (r <= N - 4 && [1, 2, 3].every((k) => g[(r + k) * N + c] === v)) return true;
  }
  return false;
}
// Lo que se ve venir de un cambio: lo que se quita y lo que cae después, sin contar los azulejos nuevos
function foresee(g0, a, b) {
  const g = g0.slice(); [g[a], g[b]] = [g[b], g[a]];
  let kill = runs(g, N), total = 0;
  const extra = kill.size && longRun(g);
  while (kill.size) {
    total += kill.size;
    for (const p of kill) g[p] = -1;
    for (let c = 0; c < N; c++) { const col = []; for (let r = N - 1; r >= 0; r--) if (g[r * N + c] >= 0) col.push(g[r * N + c]); for (let r = N - 1, k = 0; r >= 0; r--, k++) g[r * N + c] = k < col.length ? col[k] : -1; }
    kill = runs(g, N);
  }
  return { total, extra, g };
}
const swaps = (g) => { const o = []; for (let p = 0; p < N * N; p++) for (const q of [p + 1, p + N]) { if (q >= N * N || (q === p + 1 && q % N === 0)) continue; const f = foresee(g, p, q); if (f.total) o.push({ p, q, ...f }); } return o; };

export const hilera = {
  desc: 'Un tablero, dos rivales',
  rival: [
    'Junta tres azulejos donde los ve, sin buscar más.',
    'A veces encuentra jugadas de cuatro.',
    'Suele elegir una buena jugada.',
    'Casi siempre busca la jugada que más quita.',
    'Elige la mejor jugada y procura no dejarte ninguna buena.',
  ],
  rules: () => [
    'Por turnos, cambia de sitio dos azulejos vecinos para <b>alinear tres o más iguales</b>.',
    'Cada azulejo que se quita es <b>1 punto</b>, también los que caen y se juntan solos.',
    'Si alineas <b>cuatro o más</b>, juegas otra vez.',
    'Fíjate también en lo que dejas preparado para el siguiente.',
  ],
  secs: (o) => 15 * o.t,
  opts: [{ key: 't', title: 'Partida', def: 10, values: [[6, 'Corta', '6 turnos cada uno'], [10, 'Normal', '10 turnos cada uno'], [15, 'Larga', '15 turnos cada uno']] }],
  gen: () => {
    for (;;) {
      const g = [];
      for (let p = 0; p < N * N; p++) { let v; do { v = rnd(6); } while ((p % N >= 2 && g[p - 1] === v && g[p - 2] === v) || (p >= 2 * N && g[p - N] === v && g[p - 2 * N] === v)); g[p] = v; }
      if (findSwap(g, N)) return { grid: g };
    }
  },
  mount(el, s, g, st0) {
    const st = st0 || { grid: s.grid.slice(), left: [g.opts.t, g.opts.t] };
    let busy = true, sel = -1, down = null, sx = 0, sy = 0;
    const board = h('div', { class: 'az', style: { gridTemplateColumns: `repeat(${N},1fr)` } });
    const cells = Array.from({ length: N * N }, (_, p) => { const c = h('div', { class: 'azc', 'data-p': p }); board.append(c); return c; });
    const draw = (gone = new Set()) => cells.forEach((c, p) => { c.innerHTML = st.grid[p] >= 0 ? azSvg(st.grid[p]) : ''; c.classList.toggle('sel', p === sel); c.classList.toggle('gone', gone.has(p)); });
    const cross = (a, b) => { flyIn(cells[a], cells[b].getBoundingClientRect(), { ms: 190 }); flyIn(cells[b], cells[a].getBoundingClientRect(), { ms: 190 }); };
    const near = (a, b) => (Math.abs(a - b) === 1 && Math.floor(a / N) === Math.floor(b / N)) || Math.abs(a - b) === N;
    const swap = (a, b) => { const x = st.grid; [x[a], x[b]] = [x[b], x[a]]; };
    async function resolve() {
      let kill = runs(st.grid, N), sum = 0;
      while (kill.size) {
        const k = [...kill]; sum += k.length;
        k.forEach((p, i) => { if (!(i % 2)) burst(cells[p], { n: 6, spread: 26 }); });
        g.add(g.cur, k.length, cells[k[Math.floor(k.length / 2)]]);
        draw(kill); await g.wait(260);
        for (const p of kill) st.grid[p] = -1;
        const drop = [];
        for (let c = 0; c < N; c++) {
          const col = [];
          for (let r = N - 1; r >= 0; r--) if (st.grid[r * N + c] >= 0) col.push([st.grid[r * N + c], r]);
          const fresh = N - col.length;
          for (let r = N - 1, i = 0; r >= 0; r--, i++) { const p = r * N + c; if (i < col.length) { st.grid[p] = col[i][0]; drop[p] = r - col[i][1]; } else { st.grid[p] = rnd(6); drop[p] = fresh; } }
        }
        draw();
        const ph = cells[N].offsetTop - cells[0].offsetTop;
        drop.forEach((d, p) => fall(cells[p], d * ph, { delay: (p % N) * 14 }));
        await g.wait(still() ? 200 : 380);
        kill = runs(st.grid, N);
      }
      if (!findSwap(st.grid, N)) { do { st.grid = shuffle(st.grid); } while (runs(st.grid, N).size || !findSwap(st.grid, N)); draw(); deal(cells, { from: 'crece', step: 8 }); await g.wait(500); }
      return sum;
    }
    async function move(a, b) {
      if (busy) return;
      if (!near(a, b)) { sel = b; draw(); return; }
      busy = true; sel = -1; cells.forEach((c) => c.classList.remove('hintme'));
      const p = g.cur;
      if (!g.bot(p)) touch();
      swap(a, b); draw(); cross(a, b); await g.wait(200);
      if (!runs(st.grid, N).size) { swap(a, b); draw(); cross(a, b); await g.wait(200); busy = false; g.say('Con ese cambio no se juntan tres. Prueba otro.', 'warn'); return; }
      const extra = longRun(st.grid);
      const sum = await resolve();
      const who = g.bot(p) ? 'El móvil' : `<b>${g.name(p)}</b>`;
      if (extra) { g.say(`${who}: ${pts(sum)} y, por alinear cuatro, juega otra vez.`); await g.wait(500); g.turn(p, true); return; }
      st.left[p]--; st.last = `${who}: ${pts(sum)}.`;
      if (!st.left[0] && !st.left[1]) { g.finish(); return; }
      if (!st.left[1 - p]) { g.turn(p); return; }
      g.next();
    }
    async function bot() {
      const l = swaps(st.grid);
      await g.think();
      const val = (x) => x.total + (x.extra ? 5 : 0) - (g.lv === 5 ? 0.7 * Math.max(0, ...swaps(x.g).map((y) => y.total + (y.extra ? 5 : 0))) * (x.extra ? 0 : 1) : 0);
      const m = pickByLevel(l, val, g.lv);
      cells[m.p].classList.add('hintme'); cells[m.q].classList.add('hintme');
      await g.wait(650);
      busy = false; move(m.p, m.q);
    }
    const mine = () => !busy && !g.bot(g.cur);
    board.addEventListener('pointerdown', (e) => { if (!mine()) return; const c = e.target.closest && e.target.closest('.azc'); down = c ? +c.dataset.p : null; sx = e.clientX; sy = e.clientY; });
    const swipe = (e) => {
      const p = down, dx = e.clientX - sx, dy = e.clientY - sy;
      if (p == null || !mine() || Math.max(Math.abs(dx), Math.abs(dy)) <= 22) return false;
      down = null;
      const q = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? (p % N < N - 1 ? p + 1 : -1) : (p % N > 0 ? p - 1 : -1)) : (dy > 0 ? (p + N < N * N ? p + N : -1) : (p - N >= 0 ? p - N : -1));
      if (q >= 0) move(p, q);
      return true;
    };
    board.addEventListener('pointermove', swipe);
    board.addEventListener('pointercancel', () => { down = null; });
    board.addEventListener('pointerup', (e) => {
      if (!mine() || swipe(e) || down == null) return;
      const p = down; down = null;
      if (sel < 0) { sel = p; draw(); } else if (sel === p) { sel = -1; draw(); } else move(sel, p);
    });
    el.append(fit(board, 1, 200, 460), gbar(gbtn('No encuentro ninguna', () => { if (!mine()) return; const l = swaps(st.grid), m = pick(l.filter((x) => x.total === Math.min(...l.map((y) => y.total)))); cells.forEach((c) => c.classList.remove('hintme')); [m.p, m.q].forEach((p) => cells[p].classList.add('hintme')); g.say('Aquí hay una jugada posible, aunque no es la mejor.'); })));
    draw();
    requestAnimationFrame(() => { const ph = cells[N].offsetTop - cells[0].offsetTop; cells.forEach((c, p) => fall(c, ph * N, { delay: (p % N) * 30 + (N - 1 - Math.floor(p / N)) * 18 })); });
    return {
      state: () => st,
      turn(i) {
        g.mid(String(st.left[i]), st.left[i] === 1 ? 'turno más' : 'turnos más');
        g.say(`${st.last ? st.last + ' ' : ''}${g.bot(i) ? 'Juega el móvil.' : `Te toca, <b>${g.name(i)}</b>.`}`);
        if (g.bot(i)) { busy = true; bot(); } else busy = false;
      },
    };
  },
};
