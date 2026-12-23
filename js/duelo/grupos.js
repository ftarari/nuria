// Cuatro grupos por turnos: un intento cada vez y un punto por grupo encontrado.
import { h, tap } from '../ui.js';
import { shuffle, sample } from '../util.js';
import { anim, burst, deal, flip, ghostFly, pop } from '../anim.js';
import { exercise } from '../engine.js';
import { gbar, gbtn, borrar, chance } from './comun.js';

const HIT = [0.12, 0.28, 0.48, 0.72, 0.93]; // probabilidad de que el rival acierte un grupo con los cuatro sin resolver
const key = (ws) => ws.slice().sort().join('|');

export const grupos = {
  desc: 'Un intento por turno',
  rival: [
    'Prueba casi al azar: acierta pocas veces.',
    'Encuentra algún grupo cuando ya quedan pocas palabras.',
    'Acierta más o menos la mitad de sus intentos.',
    'Suele encontrar un grupo a la primera.',
    'Falla muy pocas veces.',
  ],
  rules: ({ opts }) => [
    'Hay dieciséis palabras que forman <b>cuatro grupos de cuatro</b>.',
    'Por turnos, elige cuatro palabras que tengan algo en común y pulsa «Enviar». <b>Un intento por turno</b>, acierte o no.',
    'Cada grupo encontrado es <b>1 punto</b>. El último sale solo y no cuenta.',
    ...(opts.b > 1 ? [`Se juegan <b>${opts.b} tableros</b> y gana quien sume más.`] : []),
  ],
  secs: (o) => 110 * o.b,
  tiempo: [60, 90, 180],
  fin: () => 'Al acabarse se envían las cuatro palabras, si ya están elegidas; si no, pasa el turno.',
  opts: [
    { key: 'b', title: 'Partida', def: 3, values: [[1, 'Corta', '1 tablero'], [3, 'Normal', '3 tableros'], [5, 'Larga', '5 tableros']] },
    { key: 'd', title: 'Grupos', def: 4, values: [[2, 'Fáciles'], [4, 'Normales'], [8, 'Difíciles']] },
  ],
  gen({ theme, C, opts, recent }) {
    const boards = [], used = new Set();
    for (let t = 0; t < 60 && boards.length < opts.b; t++) {
      const x = exercise('grupos').gen({ lv: opts.d, theme, C, recent, s: {} });
      if (!x || x.groups.filter((y) => used.has(y.name)).length > (t > 40 ? 4 : 0)) continue;
      x.groups.forEach((y) => used.add(y.name));
      boards.push({ groups: x.groups, tiles: x.tiles });
    }
    return boards.length === opts.b ? { boards } : null;
  },
  mount(el, s, g, st0) {
    const st = st0 || { b: 0, solved: [], tried: [], order: null };
    let sel = new Set(), busy = true, B = null, tiles = [];
    const bands = h('div', { class: 'gsolved' }), grid = h('div', { class: 'ggrid' });
    const check = h('button', { class: 'btn', type: 'button', disabled: true }, 'Enviar');
    const mix = gbtn('Mezclar', () => flip(() => grid.children, () => { tiles = shuffle(tiles); draw(); }, { ms: 420, step: 10 }), 'ghost', 'mezclar');
    const none = borrar(() => { sel.delete([...sel].pop()); draw(); }, () => { sel = new Set(); draw(); });
    const pass = gbtn('Pasar', () => { if (busy) return; sel = new Set(); st.last = `<b>${g.name(g.cur)}</b> pasa.`; g.next(); }, 'ghost', 'pasar');
    el.append(bands, grid, h('div', { class: 'grow' }), check, gbar(none, mix, pass));
    const tileFor = (t) => grid.children[tiles.indexOf(t)];
    const band = (gi, who) => h('div', { class: 'gband ' + (who < 0 ? 'none' : 'p' + who) }, h('b', {}, B.groups[gi].name[0].toUpperCase() + B.groups[gi].name.slice(1)), h('span', {}, B.groups[gi].words.join(' · ')));
    const draw = () => {
      grid.innerHTML = '';
      const mine = !busy && !g.bot(g.cur);
      tiles.forEach((t) => {
        const b = h('button', { class: 'gtile' + (sel.has(t) ? ' sel' : '') + (t.w.length > 7 ? ' long' : '') + (t.w.length > 9 ? ' xlong' : ''), type: 'button', 'data-k': t.w }, t.w);
        tap(b, () => { if (busy || g.bot(g.cur)) return; if (sel.has(t)) sel.delete(t); else if (sel.size < 4) sel.add(t); draw(); pop(tileFor(t), { to: 1.05, ms: 170 }); }, 60);
        grid.append(b);
      });
      check.disabled = !mine || sel.size !== 4; pass.disabled = !mine; none.disabled = !mine;
    };
    const board = () => {
      B = s.boards[st.b]; bands.innerHTML = '';
      st.solved.forEach(([gi, who]) => bands.append(band(gi, who)));
      tiles = B.tiles.filter((t) => !st.solved.some(([gi]) => gi === t.g));
      grid.classList.toggle('narrow', Math.max(...B.tiles.map((t) => t.w.length)) > 12);
      draw();
    };
    const reveal = (gi, who) => {
      const going = tiles.filter((t) => t.g === gi).map((t) => { const b = tileFor(t); return [b, b.getBoundingClientRect()]; });
      st.solved.push([gi, who]);
      const x = band(gi, who);
      flip(() => grid.children, () => {
        bands.append(x);
        going.forEach(([b, from], k) => ghostFly(b, x, { from, delay: k * 35, scale: .7, fade: true, ms: 360 }));
        tiles = tiles.filter((t) => t.g !== gi); draw();
      }, { ms: 340, enter: false });
      anim(x, [{ opacity: 0, scale: .9 }, { opacity: 1, scale: 1 }], { duration: 300, delay: 160 });
      if (who >= 0) burst(x, { delay: 260, n: 16 });
    };
    async function attempt() {
      const p = g.cur, chosen = [...sel], who = g.bot(p) ? 'El móvil' : `<b>${g.name(p)}</b>`;
      busy = true;
      const cnt = {}; chosen.forEach((t) => (cnt[t.g] = (cnt[t.g] || 0) + 1));
      const best = Math.max(...Object.values(cnt));
      if (best === 4) {
        const gi = chosen[0].g; sel = new Set();
        reveal(gi, p); g.add(p, 1, bands.lastChild);
        st.last = `${who} encuentra «${B.groups[gi].name}».`;
        if (st.solved.length < 3) { await g.wait(900); g.next(); return; }
        g.say(st.last); await g.wait(900);
        reveal(tiles[0].g, -1);
        if (st.b + 1 >= s.boards.length) { g.finish(); return; }
        // Tablero nuevo: se da tiempo a mirar cómo ha quedado este
        g.say(`Tablero ${st.b + 1} terminado.`); check.disabled = false; check.textContent = 'Siguiente tablero';
        await new Promise((res) => { cont = res; });
        cont = null; check.textContent = 'Enviar';
        st.b++; st.solved = []; st.tried = []; st.last = '';
        board(); deal(grid.children, { from: 'crece', step: 26 });
        g.turn((g.first + st.b) % 2); return;
      }
      st.tried.push([key(chosen.map((t) => t.w)), best]);
      g.shake(grid);
      st.last = `${who}: ${chosen.map((t) => t.w).join(', ')}. ${best === 3 ? 'Casi: tres son del mismo grupo.' : 'No forman grupo.'}`;
      if (g.bot(p)) { g.say(st.last); await g.wait(1300); } else await g.wait(700);
      sel = new Set(); g.next();
    }
    let cont = null;
    tap(check, () => { if (cont) { cont(); return; } if (!busy && sel.size === 4) attempt(); });
    async function bot() {
      await g.think(1.2);
      const gs = [...new Set(tiles.map((t) => t.g))], of = (gi) => tiles.filter((t) => t.g === gi);
      const p = HIT[g.lv - 1] + (4 - gs.length) * 0.16 + (st.tried.some((x) => x[1] === 3) ? 0.1 : 0);
      let want = null;
      if (chance(p)) want = of(shuffle(gs)[0]);
      else for (let k = 0; k < 40; k++) { // un fallo verosímil: tres de un grupo y una de otro, o dos y dos
        const [a, b] = shuffle(gs), three = chance(0.55);
        const w = [...sample(of(a), three ? 3 : 2), ...sample(of(b), three ? 1 : 2)];
        want = w; if (!st.tried.some((x) => x[0] === key(w.map((t) => t.w)))) break;
      }
      for (const t of want) { sel.add(t); draw(); pop(tileFor(t), { to: 1.05, ms: 170 }); await g.wait(330); }
      await g.wait(400);
      attempt();
    }
    board(); deal(grid.children, { from: 'crece', step: 26 });
    return {
      state: () => st,
      espera: () => !busy,
      agotado(i) { if (sel.size === 4) { attempt(); return; } sel = new Set(); st.last = g.tarde(i); g.next(); },
      turn(i) {
        busy = g.bot(i); sel = new Set(); draw();
        g.mid(s.boards.length > 1 ? `${st.b + 1} de ${s.boards.length}` : String(4 - st.solved.length), s.boards.length > 1 ? 'tableros' : 'grupos');
        g.say(`${st.last ? st.last + ' ' : ''}${g.bot(i) ? 'Juega el móvil.' : `Te toca, <b>${g.name(i)}</b>.`}`);
        if (g.bot(i)) bot();
      },
    };
  },
};
