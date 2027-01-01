// Azulejos en hilera: cambiar de sitio dos azulejos vecinos para alinear tres o más iguales.
// Cada partida estrena silueta, juego de azulejos (de una temática) y encargo: reunir unos cuantos, limpiar la cal o las dos cosas.
import { h, toast, fit, rules } from '../ui.js';
import { gbar, gbtn, terminar } from '../botones.js';
import { pick, sample, shuffle, rnd } from '../util.js';
import { escalera, peldano } from '../niveles.js';
import { still, burst, fall, flyIn, ghostFly, deal, touch, pop, wave, wiggle } from '../anim.js';
import { ESTRELLA, NADA, dib, poder, silueta, juegoDe, azulejo, tablero, hileras, quitar, cambios, caer, repartir, mezclar, vecinas, dedos } from './hilera-motor.js';

const CAL = '<svg viewBox="0 0 100 100"><rect x="12" y="12" width="76" height="76" rx="14" fill="#F4EFE2" stroke="#B9AD92" stroke-width="7"/><path d="M34 14l12 24-14 16 20 30M46 38l26-12M32 54L14 60M52 60l34 8" fill="none" stroke="#B9AD92" stroke-width="5"/></svg>';
// Cómo se reparte la cal por el tablero
const REPARTOS = [
  (c, r, W, H) => r >= H / 2, (c, r, W, H) => Math.abs(c - (W - 1) / 2) <= 1.5, (c, r) => (c + r) % 2 === 0, (c, r, W, H) => r < 2 || r >= H - 2,
  (c, r, W, H) => Math.abs(c - (W - 1) / 2) / W + Math.abs(r - (H - 1) / 2) / H < 0.34, (c, r, W) => c < 2 || c >= W - 2, (c, r) => r % 2 === 1, () => true,
];
// a: dibujos distintos · t: tamaño del tablero · r: cuántos azulejos hay que reunir, y de k dibujos · c: cal que hay que limpiar · d: de cada cien
// trozos de cal, cuántos son dobles
export const NIVELES = escalera({ a: 5, t: 1, r: 14, k: 1, c: 0, d: 0 }, `
  r r+2 r+2 k=2,r=12 r+2      r r t=2,r=15 c=8 r,c+2             c+2 r c+2 r c+2                 c+2 r c+2 a=6 r,c+2                 c+2 r k=3,r=19 c+2 r
  c+2 r c+2 r c+2,d=10        r c+2,d+5 c+2 r,d+5 t=3,c+2        c+2,d+5 r c+3 r c+3              r,c+3 c+4 r,c+5 c+6 r,c+6           r,c+4 c+4 r,c+4 c+4`);
export const encargo = (lv) => { const { a, t, r, k, c, d } = peldano(lv, NIVELES); return { tipos: a, tam: ['', 'chicas', 'medias', 'grandes'][t], de: r, cuantos: k, cal: c, doble: d / 100 }; };

// Movimientos con los que se da por perfecto (medido jugando siempre la mejor jugada a la vista, con algo de margen)
function parDe(goals, cal) {
  const a = goals.reduce((x, g) => x + g[1], 0) / [1, 1, 1.75, 2.3][goals.length], b = cal ? cal * 0.95 + 4 : 0;
  return Math.round(Math.max(a, b) + Math.min(a, b) * 0.35);
}

export const hilera = {
  id: 'hilera', fam: 'coord', name: 'Azulejos en hilera', themed: 'elegida', long: true, cabe: 24,
  gen({ lv, theme, mode }) {
    const E = encargo(lv), b = silueta(E.tam), tipos = juegoDe(theme, E.tipos);
    let clase = !E.cal ? 'reunir' : pick(['reunir', 'cal', 'mixto', 'mixto']);
    if (mode === 'mission' && clase === 'mixto') clase = 'cal';
    const goals = clase === 'cal' ? [] : sample([...tipos.keys()], clase === 'mixto' ? Math.max(1, E.cuantos - 1) : E.cuantos).map((t) => [t, clase === 'mixto' || mode === 'mission' ? Math.round(E.de * 0.75) : E.de]);
    let cal = null;
    if (clase !== 'reunir') {
      const todas = b.vale.map((ok, p) => p).filter((p) => b.vale[p]), f = pick(REPARTOS), want = Math.min(todas.length, clase === 'mixto' ? Math.round(E.cal * 0.75) : E.cal);
      const si = shuffle(todas.filter((p) => f(p % b.W, Math.floor(p / b.W), b.W, b.H))), no = shuffle(todas.filter((p) => !si.includes(p)));
      const donde = [...si, ...no].slice(0, Math.max(want, Math.min(si.length, want + 4)));
      cal = b.vale.map(() => 0); donde.forEach((p) => (cal[p] = Math.random() < E.doble ? 2 : 1));
    }
    const grid = repartir(b, E.tipos); if (!grid) return null;
    const total = cal ? cal.reduce((a, x) => a + x, 0) : 0;
    return { ...b, tipos, goals, cal, grid, par: parDe(goals, total), items: [] };
  },
  mount(el, s, done) {
    rules(el, 'Cambia de sitio dos azulejos vecinos para alinear tres iguales', 'Toca un azulejo y después uno de al lado, o desliza el dedo. Sin prisa: no hay límite de movimientos.');
    const b = s, g = s.grid.slice(), cal = s.cal ? s.cal.slice() : null, calTot = cal ? cal.reduce((a, x) => a + x, 0) : 0;
    const rand = () => rnd(s.tipos.length), left = () => cal.reduce((a, x) => a + x, 0);
    const got = Object.fromEntries(s.goals.map(([t]) => [t, 0]));
    let moves = 0, busy = false, sel = -1, ended = false, hints = 0, told = false;
    const goalBox = h('div', { class: 'azgoals' }), { board, cells } = tablero(b), movesEl = h('div', { class: 'count' });
    const goalEls = s.goals.map(([t]) => { const x = h('div', { class: 'azgoal' }, h('span', {}, azulejo(t, s.tipos)), h('b', {})); goalBox.append(x); return x; });
    const calEl = cal ? h('div', { class: 'azgoal' }, h('span', { html: CAL }), h('b', {})) : null; if (calEl) goalBox.append(calEl);
    const tile = (p) => cells[p].firstElementChild;
    const put = (p) => cells[p].replaceChildren(...(g[p] >= 0 ? [azulejo(g[p], s.tipos)] : []));
    const status = () => {
      s.goals.forEach(([t, need], i) => { goalEls[i].lastChild.textContent = `${Math.min(got[t], need)} / ${need}`; goalEls[i].classList.toggle('ok', got[t] >= need); });
      if (cal) { const l = left(); calEl.lastChild.textContent = `${calTot - l} / ${calTot}`; calEl.classList.toggle('ok', !l); }
      movesEl.textContent = `Movimientos: ${moves}`;
    };
    const draw = () => { cells.forEach((c, p) => { if (!b.vale[p]) return; put(p); c.classList.toggle('sel', p === sel); if (cal) { c.classList.toggle('conc', cal[p] === 1); c.classList.toggle('conc2', cal[p] === 2); } }); status(); };
    const mark = () => cells.forEach((c, p) => c.classList.toggle('sel', p === sel));
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const unhint = () => cells.forEach((c) => c.classList.remove('hintme'));
    // Los poderes que se van arrastran a otros
    function spread(kill, type = -1) {
      const todo = [...kill];
      const add = (p) => { if (p >= 0 && p < g.length && b.vale[p] && g[p] !== NADA && !kill.has(p)) { kill.add(p); todo.push(p); } };
      while (todo.length) {
        const p = todo.pop(), r = Math.floor(p / b.W), c = p % b.W, k = poder(g[p]);
        if (k === 1) { ray(p, true); for (let i = 0; i < b.W; i++) add(r * b.W + i); }
        else if (k === 2) { ray(p, false); for (let i = 0; i < b.H; i++) add(i * b.W + c); }
        else if (k === 3) { burst(cells[p], { n: 16, spread: 70 }); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if (c + j >= 0 && c + j < b.W) add((r + i) * b.W + c + j); }
        else if (g[p] === ESTRELLA) { const t = type >= 0 ? type : rand(); g.forEach((v, q) => { if (dib(v) === t) add(q); }); }
      }
      return kill;
    }
    function ray(p, horiz) {
      if (still()) return;
      const x = h('i', { class: 'azray' + (horiz ? ' h' : ' v') }), c = cells[p];
      Object.assign(x.style, horiz ? { top: c.offsetTop + c.offsetHeight / 2 + 'px' } : { left: c.offsetLeft + c.offsetWidth / 2 + 'px' });
      board.append(x); setTimeout(() => x.remove(), 420);
    }
    // Una hilera de cuatro deja un azulejo que quita su fila o su columna; un cruce, uno que quita los de alrededor; cinco, la estrella
    function born(runsL, at) {
      const out = [], used = new Set();
      runsL.forEach((x, i) => {
        if (used.has(i)) return;
        const cross = runsL.findIndex((y, j) => j !== i && !used.has(j) && y.horiz !== x.horiz && y.p.some((p) => x.p.includes(p)));
        const p5 = x.p.length >= 5, all = cross >= 0 ? [...x.p, ...runsL[cross].p] : x.p;
        const here = at.find((p) => all.includes(p));
        if (p5) out.push([here ?? x.p[2], ESTRELLA]);
        else if (cross >= 0) out.push([here ?? x.p.find((p) => runsL[cross].p.includes(p)), dib(g[x.p[0]]) + 30]);
        else if (x.p.length === 4) out.push([here ?? pick(x.p.slice(1, 3)), dib(g[x.p[0]]) + (x.horiz ? 20 : 10)]);
        used.add(i); if (cross >= 0) used.add(cross);
      });
      return out;
    }
    async function resolve(first = null, at = []) {
      let kill = first, nuevos = [];
      if (!kill) { const l = hileras(g, b); nuevos = born(l, at); kill = spread(new Set(l.flatMap((x) => x.p))); }
      while (kill.size) {
        let k = 0;
        for (const p of kill) {
          const t = dib(g[p]); k++;
          if (got[t] != null) { got[t]++; const i = s.goals.findIndex(([x]) => x === t); if (got[t] <= s.goals[i][1] + 3) ghostFly(tile(p), goalEls[i].firstElementChild, { ms: 420, delay: 40 + Math.min(k, 14) * 24, arc: 20 }); }
          else if (k % 2) burst(cells[p], { n: 6, spread: 26 });
          if (cal && cal[p]) { cal[p]--; cells[p].classList.toggle('conc', cal[p] === 1); cells[p].classList.toggle('conc2', false); burst(cells[p], { n: 5, spread: 22 }); }
          tile(p).classList.add('gone');
        }
        status(); await wait(still() ? 160 : 270);
        for (const p of kill) g[p] = NADA;
        for (const [p, v] of nuevos) { g[p] = v; put(p); pop(tile(p), { from: .3, ms: 260 }); if (!told) { told = true; toast(v === ESTRELLA ? 'Has hecho una estrella: cámbiala por cualquiera y se van todos los que son como él.' : 'Has hecho un azulejo especial: al juntarlo con otros iguales, quita muchos más.', 3600); } }
        if (nuevos.length) await wait(still() ? 60 : 160);
        const drop = caer(g, b, rand);
        draw();
        const ph = pitch();
        drop.forEach((d, p) => { if (d) fall(tile(p), d * ph, { delay: (p % b.W) * 12 }); });
        await wait(still() ? 200 : 390);
        const l = hileras(g, b); nuevos = born(l, []); kill = spread(new Set(l.flatMap((x) => x.p)));
      }
      if (s.goals.every(([t, need]) => got[t] >= need) && (!cal || !left())) {
        ended = true; wave(cells.filter((c, p) => b.vale[p]), { step: 9, up: 6 }); burst(board, { n: 24, spread: 130 });
        const sc = moves <= s.par ? 1 : Math.max(0.6, s.par / moves);
        setTimeout(() => done({ score: Math.max(0.4, sc - 0.05 * hints), text: `¡Encargo terminado en ${moves} movimientos!` }), 700);
        return;
      }
      if (!cambios(g, b).length) { if (!mezclar(g, b)) { const n = repartir(b, s.tipos.length); n.forEach((v, p) => (g[p] = v)); } toast('No quedaban jugadas: he mezclado los azulejos.'); draw(); deal(cells.filter((c, p) => b.vale[p]).map((c) => c.firstElementChild), { from: 'crece', step: 8 }); }
    }
    const pitch = () => cells[b.W].offsetTop - cells[0].offsetTop;
    const cross = (x, y) => { flyIn(tile(x), cells[y].getBoundingClientRect(), { ms: 190 }); flyIn(tile(y), cells[x].getBoundingClientRect(), { ms: 190 }); };
    const swap = (x, y) => { [g[x], g[y]] = [g[y], g[x]]; put(x); put(y); cross(x, y); };
    async function trySwap(x, y) {
      if (busy || ended) return;
      if (!vecinas(b, x, y)) { sel = y; mark(); return; }
      busy = true; sel = -1; mark(); unhint(); touch();
      swap(x, y); await wait(205);
      // Estrella con otro: todos los de su dibujo. Dos especiales juntos: los dos a la vez, y dos estrellas, todo
      const [u, v] = [g[x], g[y]]; let first = null;
      if (u === ESTRELLA && v === ESTRELLA) first = new Set(cells.map((_, p) => p).filter((p) => b.vale[p]));
      else if (u === ESTRELLA || v === ESTRELLA) { const o = u === ESTRELLA ? v : u, t = dib(o); if (poder(o)) g.forEach((w, p) => { if (dib(w) === t && w < 10) { g[p] = t + 10 * (poder(o) === 3 ? 3 : 1 + rnd(2)); put(p); } }); first = spread(new Set([u === ESTRELLA ? x : y]), t); }
      else if (poder(u) && poder(v)) first = spread(new Set([x, y]));
      else if (!quitar(g, b).size) { swap(x, y); await wait(205); busy = false; return; }
      moves++; await resolve(first, [y, x]); busy = false; if (!ended) draw();
    }
    dedos(board, b, { libre: () => !busy && !ended, cambiar: trySwap, elegir: (p) => { if (sel < 0) { sel = p; mark(); } else if (sel === p) { sel = -1; mark(); } else trySwap(sel, p); } });
    const giveUp = () => {
      if (ended || busy) return; ended = true;
      const parts = s.goals.map(([t, need]) => Math.min(1, got[t] / need)); if (cal) parts.push(1 - left() / calTot);
      const txt = [s.goals.length ? `has reunido ${s.goals.reduce((a, [t, need]) => a + Math.min(need, got[t]), 0)} de ${s.goals.reduce((a, [, need]) => a + need, 0)} azulejos` : null, cal ? `has limpiado ${calTot - left()} de ${calTot} capas de cal` : null].filter(Boolean).join(' y ');
      done({ score: 0.8 * parts.reduce((a, x) => a + x, 0) / parts.length, text: txt[0].toUpperCase() + txt.slice(1) + '.' });
    };
    const mat = fit(board, b.W / b.H, 220, b.W * 62); mat.classList.add('tapete');
    el.append(goalBox, mat, movesEl, gbar(gbtn('Pista', () => {
      if (busy || ended) return;
      // De las posibles, una que ayude al encargo
      const l = cambios(g, b), val = ([x, y]) => { const t = g.slice(); [t[x], t[y]] = [t[y], t[x]]; return [...quitar(t, b)].reduce((a, p) => a + 1 + (got[dib(t[p])] != null ? 2 : 0) + (cal && cal[p] ? 2 : 0), 0); };
      const m = shuffle(l).sort((x, y) => val(y) - val(x))[0]; if (!m) return;
      hints++; unhint(); m.forEach((p) => cells[p].classList.add('hintme')); wiggle(tile(m[0]), 3);
    }, 'ghost', 'pista'), terminar(giveUp)));
    draw();
    requestAnimationFrame(() => { const ph = pitch(); cells.forEach((c, p) => { if (b.vale[p]) fall(tile(p), ph * b.H, { delay: (p % b.W) * 28 + (b.H - 1 - Math.floor(p / b.W)) * 18 }); }); });
  },
};
