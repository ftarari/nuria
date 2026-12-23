// Sopa de letras por turnos: cada palabra encontrada vale tantos puntos como letras tiene.
import { h, fit } from '../ui.js';
import { zoomable } from '../zoom.js';
import { anim, wave, ghostFly, pop, burst, deal, trail } from '../anim.js';
import { exercise } from '../engine.js';
import { UP, gbar, gbtn, pickByLevel, chance, pts } from './comun.js';

const MISS = [0.4, 0.25, 0.12, 0.03, 0]; // veces que el rival no ve ninguna y pasa

export const sopa = {
  desc: 'Las largas valen más',
  rival: [
    'Encuentra las palabras cortas y a menudo no ve ninguna.',
    'Prefiere las cortas y a veces tiene que pasar.',
    'Encuentra palabras de cualquier largo.',
    'Casi siempre da con las largas.',
    'Se lleva siempre la palabra más larga que quede.',
  ],
  rules: () => [
    'Por turnos, busca <b>una palabra de la lista</b>. Vale la que quieras.',
    'Suma <b>1 punto por letra</b>, así que las largas valen más.',
    'Toca la primera letra y después la última, o arrastra el dedo. Si te equivocas, puedes volver a probar.',
    'Si no ves ninguna, pulsa «Pasar». La partida acaba cuando están todas, o si los dos pasáis dos veces seguidas.',
  ],
  secs: (o) => ({ 4: 130, 6: 180, 10: 300 })[o.lv],
  tiempo: [30, 45, 90],
  fin: () => 'Al acabarse pasa el turno, como al pulsar «Pasar».',
  opts: [{ key: 'lv', title: 'Partida', def: 6, values: [[4, 'Corta', '7 palabras'], [6, 'Normal', '8 palabras'], [10, 'Larga', '12 palabras']] }],
  gen({ theme, mix, C, opts, recent }) {
    const x = exercise('sopa').gen({ lv: opts.lv, theme, mix, C, recent, s: {} });
    return x && { n: x.n, grid: x.grid, words: x.words.map((w) => ({ w: w.w, shown: w.shown, cells: w.cells })) };
  },
  mount(el, s, g, st0) {
    const st = st0 || { found: {}, pass: 0 };
    const n = s.n;
    let start = null, down = null, lastP = null, on = false;
    const board = h('div', { class: 'sgrid', style: { gridTemplateColumns: `repeat(${n},1fr)` } });
    const zoom = zoomable(board, { pan: () => false }); // con dos dedos; con uno se marcan palabras
    const cells = s.grid.map((ch, p) => { const c = h('div', { class: 'scell', 'data-p': p }, UP(ch)); board.append(c); return c; });
    const list = h('div', { class: 'swords' });
    const wEls = s.words.map((w) => { const x = h('span', { class: 'sw' }, UP(w.shown), h('small', {}, String(w.w.length))); list.append(x); return x; });
    const rope = trail(board);
    const paint = (wi, ln, who) => { ln.forEach((p) => { cells[p].classList.remove('p0', 'p1'); cells[p].classList.add('found', 'p' + who); }); wEls[wi].classList.add('done', 'p' + who); };
    for (const [wi, [who, ln]] of Object.entries(st.found)) paint(+wi, ln, who);
    const left = () => s.words.map((_, i) => i).filter((i) => !st.found[i]);
    const line = (a, b) => {
      const ra = Math.floor(a / n), ca = a % n, rb = Math.floor(b / n), cb = b % n;
      if (!(ra === rb || ca === cb || Math.abs(rb - ra) === Math.abs(cb - ca))) return null;
      const dr = Math.sign(rb - ra), dc = Math.sign(cb - ca), len = Math.max(Math.abs(rb - ra), Math.abs(cb - ca));
      return Array.from({ length: len + 1 }, (_, i) => (ra + dr * i) * n + ca + dc * i);
    };
    async function mark(wi, ln) {
      const p = g.cur, w = s.words[wi]; on = false;
      st.found[wi] = [p, ln]; st.pass = 0;
      paint(wi, ln, p);
      wave(ln.map((q) => cells[q]), { step: 38, up: 7 });
      ln.forEach((q, k) => ghostFly(cells[q], wEls[wi], { delay: 60 + k * 30, scale: .5, fade: true, ms: 420 }));
      burst(cells[ln[Math.floor(ln.length / 2)]], { delay: 160 }); pop(wEls[wi], { delay: 380 });
      g.add(p, w.w.length, cells[ln[Math.floor(ln.length / 2)]]);
      st.last = `${g.bot(p) ? 'El móvil' : `<b>${g.name(p)}</b>`}: ${UP(w.shown)}, ${pts(w.w.length)}.`;
      if (!left().length) { g.say(st.last); g.finish(); return; }
      await g.wait(g.bot(p) ? 900 : 650);
      g.next();
    }
    function tryPair(a, b) {
      const ln = line(a, b);
      cells.forEach((c) => c.classList.remove('start'));
      if (!ln) { g.say('Las letras tienen que estar en línea recta.', 'warn'); return; }
      const tx = ln.map((p) => s.grid[p]).join(''), rev = [...tx].reverse().join('');
      const wi = left().find((i) => s.words[i].w === tx || s.words[i].w === rev);
      if (wi == null) { g.shake(zoom); if (ln.length > 2) g.say(`${UP(tx)} no está en la lista. Prueba otra vez.`, 'warn'); return; }
      mark(wi, ln);
    }
    const mine = () => on && !g.bot(g.cur);
    const cellAt = (e) => { const t = document.elementFromPoint(e.clientX, e.clientY); return t && t.dataset && t.dataset.p != null ? +t.dataset.p : null; };
    const thick = () => cells[0].offsetWidth * .86;
    board.addEventListener('pointerdown', (e) => { if (!mine()) return; down = cellAt(e); if (down != null) { cells[down].classList.add('press'); rope.set([cells[down]], thick()); } });
    board.addEventListener('pointermove', (e) => { if (!mine() || down == null) return; const p = cellAt(e); if (p == null || p === lastP) return; lastP = p; if (line(down, p)) rope.set([cells[down], cells[p]], thick()); });
    const clean = () => { rope.clear(); lastP = null; cells.forEach((c) => c.classList.remove('press')); };
    board.addEventListener('pointerup', (e) => {
      clean(); if (!mine()) { down = null; return; }
      const up = cellAt(e), d = down; down = null;
      if (d == null || up == null) return;
      if (up !== d) { start = null; tryPair(d, up); }
      else if (start == null) { start = up; cells[up].classList.add('start'); }
      else if (start === up) { start = null; cells[up].classList.remove('start'); }
      else { const a = start; start = null; tryPair(a, up); }
    });
    board.addEventListener('pointercancel', () => { clean(); down = null; });
    const doPass = async (tarde = false) => {
      const p = g.cur; on = false; st.pass++;
      st.last = tarde ? g.tarde(p) : `${g.bot(p) ? 'El móvil no ve ninguna y' : `<b>${g.name(p)}</b>`} pasa.`;
      if (st.pass >= 4) { left().forEach((i) => s.words[i].cells.forEach((q) => cells[q].classList.add('miss'))); g.finish('Las palabras que faltaban están marcadas en el tablero.'); return; }
      g.next();
    };
    const pass = gbtn('Pasar', () => { if (mine()) doPass(); }, 'ghost', 'pasar');
    async function bot() {
      await g.think(1.5);
      const l = left();
      if (chance(MISS[g.lv - 1])) { doPass(); return; }
      const wi = pickByLevel(l, (i) => s.words[i].w.length, g.lv), ln = s.words[wi].cells;
      cells[ln[0]].classList.add('start'); await g.wait(450); cells[ln[0]].classList.remove('start');
      mark(wi, ln);
    }
    el.append(fit(zoom, 1, 200, 480), list, gbar(pass));
    deal(wEls, { step: 30, delay: 80 });
    anim(board, [{ opacity: 0, scale: .96 }, { opacity: 1, scale: 1 }], { duration: 320 });
    return {
      state: () => st,
      espera: () => on,
      agotado() { clean(); down = null; doPass(true); },
      turn(i) {
        zoom.reset(); on = true; start = null; cells.forEach((c) => c.classList.remove('start'));
        const k = left().length;
        g.mid(String(k), k === 1 ? 'palabra' : 'palabras');
        pass.disabled = g.bot(i);
        g.say(`${st.last ? st.last + ' ' : ''}${g.bot(i) ? 'Busca el móvil.' : `Te toca, <b>${g.name(i)}</b>.`}`);
        if (g.bot(i)) bot();
      },
    };
  },
};
