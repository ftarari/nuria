// Azulejos en hilera por turnos: un tablero para los dos y tantos puntos como azulejos se quiten.
import { h, fit } from '../ui.js';
import { pick } from '../util.js';
import { still, burst, fall, flyIn, deal, touch } from '../anim.js';
import { NADA, silueta, juegoDe, azulejo, tablero, hileras, quitar, cambios, caer, repartir, mezclar, vecinas, dedos } from '../ex/hilera-motor.js';
import { rnd, gbar, gbtn, pickByLevel, pts } from './comun.js';

// Aquí no hay azulejos con poderes: el premio por alinear cuatro o más es jugar otra vez
const larga = (g, b) => hileras(g, b).some((x) => x.p.length >= 4);
// Lo que se ve venir de un cambio: lo que se quita y lo que cae después, sin contar los azulejos nuevos
function foresee(g0, b, x, y) {
  const g = g0.slice(); [g[x], g[y]] = [g[y], g[x]];
  let kill = quitar(g, b), total = 0;
  const extra = kill.size && larga(g, b);
  while (kill.size) { total += kill.size; for (const p of kill) g[p] = NADA; caer(g, b, null); kill = quitar(g, b); }
  return { total, extra, g };
}
const swaps = (g, b) => cambios(g, b).map(([p, q]) => ({ p, q, ...foresee(g, b, p, q) }));

export const hilera = {
  sv: 2,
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
  tiempo: [15, 30, 60],
  fin: () => 'Al acabarse se pierde ese turno, sin puntos.',
  opts: [{ key: 't', title: 'Partida', def: 10, values: [[6, 'Corta', '6 turnos cada uno'], [10, 'Normal', '10 turnos cada uno'], [15, 'Larga', '15 turnos cada uno']] }],
  gen: ({ theme }) => { const b = silueta('medias'), grid = repartir(b, 6); return grid && { ...b, tipos: juegoDe(theme, 6), grid }; },
  mount(el, s, g, st0) {
    const st = st0 || { grid: s.grid.slice(), left: [g.opts.t, g.opts.t] };
    let busy = true, sel = -1;
    const { board, cells } = tablero(s), dentro = cells.filter((c, p) => s.vale[p]), tile = (p) => cells[p].firstElementChild;
    const put = (p) => cells[p].replaceChildren(...(st.grid[p] >= 0 ? [azulejo(st.grid[p], s.tipos)] : []));
    const mark = () => cells.forEach((c, p) => c.classList.toggle('sel', p === sel));
    const draw = () => { cells.forEach((c, p) => { if (s.vale[p]) put(p); }); mark(); };
    const swap = (a, b) => { const x = st.grid; [x[a], x[b]] = [x[b], x[a]]; put(a); put(b); flyIn(tile(a), cells[b].getBoundingClientRect(), { ms: 190 }); flyIn(tile(b), cells[a].getBoundingClientRect(), { ms: 190 }); };
    async function resolve() {
      let kill = quitar(st.grid, s), sum = 0;
      while (kill.size) {
        const k = [...kill]; sum += k.length;
        k.forEach((p, i) => { if (!(i % 2)) burst(cells[p], { n: 6, spread: 26 }); tile(p).classList.add('gone'); });
        g.add(g.cur, k.length, cells[k[Math.floor(k.length / 2)]]);
        await g.wait(260);
        for (const p of kill) st.grid[p] = NADA;
        const drop = caer(st.grid, s, () => rnd(6)); draw();
        const ph = cells[s.W].offsetTop - cells[0].offsetTop;
        drop.forEach((d, p) => { if (d) fall(tile(p), d * ph, { delay: (p % s.W) * 14 }); });
        await g.wait(still() ? 200 : 380);
        kill = quitar(st.grid, s);
      }
      if (!cambios(st.grid, s).length) { if (!mezclar(st.grid, s)) st.grid = repartir(s, 6); draw(); deal(dentro.map((c) => c.firstElementChild), { from: 'crece', step: 8 }); await g.wait(500); }
      return sum;
    }
    async function move(a, b) {
      if (busy) return;
      if (!vecinas(s, a, b)) { sel = b; mark(); return; }
      busy = true; sel = -1; mark(); cells.forEach((c) => c.classList.remove('hintme'));
      const p = g.cur;
      if (!g.bot(p)) touch();
      swap(a, b); await g.wait(200);
      if (!quitar(st.grid, s).size) { swap(a, b); await g.wait(200); busy = false; g.say('Con ese cambio no se juntan tres. Prueba otro.', 'warn'); return; }
      const extra = larga(st.grid, s);
      const sum = await resolve();
      const who = g.bot(p) ? 'El móvil' : `<b>${g.name(p)}</b>`;
      if (extra) { g.say(`${who}: ${pts(sum)} y, por alinear cuatro, juega otra vez.`); await g.wait(500); g.turn(p, true); return; }
      cierra(p, `${who}: ${pts(sum)}.`);
    }
    function cierra(p, last) {
      st.left[p]--; st.last = last;
      if (!st.left[0] && !st.left[1]) { g.finish(); return; }
      if (!st.left[1 - p]) { g.turn(p); return; }
      g.next();
    }
    async function bot() {
      const l = swaps(st.grid, s);
      await g.think();
      const val = (x) => x.total + (x.extra ? 5 : 0) - (g.lv === 5 ? 0.7 * Math.max(0, ...swaps(x.g, s).map((y) => y.total + (y.extra ? 5 : 0))) * (x.extra ? 0 : 1) : 0);
      const m = pickByLevel(l, val, g.lv);
      cells[m.p].classList.add('hintme'); cells[m.q].classList.add('hintme');
      await g.wait(650);
      busy = false; move(m.p, m.q);
    }
    const mine = () => !busy && !g.bot(g.cur);
    dedos(board, s, { libre: mine, cambiar: move, elegir: (p) => { if (sel < 0) { sel = p; mark(); } else if (sel === p) { sel = -1; mark(); } else move(sel, p); } });
    const mat = fit(board, s.W / s.H, 200, s.W * 62); mat.classList.add('tapete');
    el.append(mat, gbar(gbtn('No encuentro ninguna', () => { if (!mine()) return; const l = swaps(st.grid, s), m = pick(l.filter((x) => x.total === Math.min(...l.map((y) => y.total)))); cells.forEach((c) => c.classList.remove('hintme')); [m.p, m.q].forEach((p) => cells[p].classList.add('hintme')); g.say('Aquí hay una jugada posible, aunque no es la mejor.'); }, 'ghost', 'pista')));
    draw();
    requestAnimationFrame(() => { const ph = cells[s.W].offsetTop - cells[0].offsetTop; cells.forEach((c, p) => { if (s.vale[p]) fall(tile(p), ph * s.H, { delay: (p % s.W) * 30 + (s.H - 1 - Math.floor(p / s.W)) * 18 }); }); });
    return {
      state: () => st,
      espera: () => !busy,
      agotado(i) { busy = true; sel = -1; mark(); cells.forEach((c) => c.classList.remove('hintme')); cierra(i, g.tarde(i)); },
      turn(i) {
        g.mid(String(st.left[i]), st.left[i] === 1 ? 'turno más' : 'turnos más');
        g.say(`${st.last ? st.last + ' ' : ''}${g.bot(i) ? 'Juega el móvil.' : `Te toca, <b>${g.name(i)}</b>.`}`);
        if (g.bot(i)) { busy = true; bot(); } else busy = false;
      },
    };
  },
};
