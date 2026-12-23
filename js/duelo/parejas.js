// Parejas y Parejas de sonidos por turnos: quien encuentra una pareja suma un punto y sigue jugando.
import { h, tap, img, fit } from '../ui.js';
import { zoomable } from '../zoom.js';
import { sample, shuffle, pick, clamp } from '../util.js';
import { pop, wave, wiggle, burst, deal, noteUp } from '../anim.js';
import * as S from '../sonido.js';
import { IC, elegirMusica, cargarMusica, sonar, tokenLabel, tokenTitle } from '../ex/musica.js';
import { reparte } from '../mio-musica.js';
import { distintas } from '../mio.js';
import { chance } from './comun.js';

const KEEP = [0.3, 0.5, 0.72, 0.9, 1];     // probabilidad de quedarse con una carta que ve
const FORGET = [0.3, 0.2, 0.1, 0.03, 0];   // probabilidad de olvidar cada carta en cada turno suyo
const RIVAL = [
  'Se olvida enseguida de casi todas las cartas.',
  'Recuerda más o menos la mitad de las cartas.',
  'Tiene buena memoria, pero algunas se le escapan.',
  'Recuerda casi todo lo que se ha visto.',
  'No olvida ninguna carta.',
];
const RULES = (que) => () => [
  `Por turnos, se destapan <b>dos ${que}</b>.`,
  'Si son iguales, es <b>1 punto</b> y se sigue jugando. Si no, se vuelven a tapar y pasa el turno.',
  'Gana quien tenga más parejas cuando no quede ninguna.',
];
const FIN = () => 'Al acabarse pasa el turno. Con cada pareja vuelve a empezar.';

// face(i): lo que se ve al destapar la carta i · sound(i): la carta suena (promesa que acaba con la música; stop() la corta).
// Con sonido no hay que esperar al final: se puede destapar la segunda carta enseguida, y si no son pareja, un toque pasa el turno
function memory(el, s, g, st0, { face, cls = '', grid: gcls = '', sound = null, stop = null, ar = 0.8, label = null, title = null }) {
  const n = s.cards.length;
  const st = st0 || { owner: Array(n).fill(-1), mem: {} };
  const grid = h('div', { class: 'cards du-cards' + gcls });
  const els = s.cards.map((k, i) => {
    const card = h('button', { class: 'mcard' + cls, type: 'button', 'aria-label': `Carta ${i + 1}` }, h('div', { class: 'in' }, ...face(i)));
    tap(card, () => { if (skip) skip(); else if (!g.bot(g.cur)) flip(i); }, 120);
    grid.append(card); return card;
  });
  const own = (i, w) => { els[i].classList.add('up', 'won', 'o' + w); if (label) label(els[i], s.cards[i]); };
  st.owner.forEach((w, i) => { if (w >= 0) own(i, w); });
  const box = fit(cls ? grid : zoomable(grid), 1, 220);
  el.append(box);
  // Las columnas que dan las cartas más grandes en el hueco que queda
  const R = box.getBoundingClientRect(), W = R.width || 328, H = R.height || 420;
  let best = null;
  for (const c of [3, 4, 5, 6]) { const r = Math.ceil(n / c), cw = Math.min((W - 8 * (c - 1)) / c, ((H - 8 * (r - 1)) / r) * ar) - (n % c ? 4 : 0); if (!best || cw > best.cw) best = { c, r, cw }; }
  grid.style.gridTemplateColumns = `repeat(${best.c},minmax(0,1fr))`;
  grid.style.setProperty('--car', String(ar));
  box.style.setProperty('--ar', String((best.c * best.cw + 8 * (best.c - 1)) / (best.r * best.cw / ar + 8 * (best.r - 1))));
  deal(els, { from: 'crece', step: 22 });

  let open = [], busy = true, skip = null, nota = '';
  const left = () => st.owner.filter((x) => x < 0).length / 2;
  const mid = () => g.mid(String(left()), left() === 1 ? 'pareja' : 'parejas');
  // El rival se fija en todas las cartas que se destapan, también en las de la otra persona
  const see = (i) => { if (g.vs) { if (chance(KEEP[g.lv - 1])) st.mem[i] = s.cards[i]; } };
  async function flip(i) {
    if (busy || st.owner[i] >= 0 || open.includes(i)) return;
    busy = true;
    els[i].classList.add('up'); open.push(i); see(i);
    const p = g.cur, second = open.length === 2;
    const match = second && s.cards[open[0]] === s.cards[open[1]];
    if (sound) {
      const end = sound(i, els);
      if (!second) await g.wait(g.bot(p) ? 2600 : 200);
      else if (match) await g.wait(1100);
      else {
        await g.wait(900);
        if (!g.alive()) return;
        g.say(`No son iguales. ${g.vs ? 'Toca' : 'Tocad'} una carta para seguir.`);
        await Promise.race([end, g.wait(7000), new Promise((ok) => { skip = ok; })]);
        skip = null;
      }
    } else await g.wait(second ? 520 : 60);
    if (!g.alive()) return;
    if (!second) { busy = false; if (!g.bot(p)) g.say(`<b>${g.name(p)}</b>: destapa otra carta.`); return; }
    const [a, b] = open;
    if (match) {
      open = [];
      for (const x of [a, b]) { st.owner[x] = p; delete st.mem[x]; own(x, p); pop(els[x], { to: 1.1, ms: 320 }); burst(els[x], { n: 9 }); }
      g.add(p, 1, els[b]); mid();
      if (!left()) { g.say(`Última pareja para ${g.bot(p) ? 'el móvil' : `<b>${g.name(p)}</b>`}.`); wave(els, { step: 25, delay: 250 }); g.finish(); return; }
      const que = title ? ` ${title(s.cards[a])}.` : '';
      g.say((g.bot(p) ? 'El móvil encuentra pareja y sigue.' : `¡Pareja! <b>${g.name(p)}</b> sigue.`) + que);
      await g.wait(title ? (g.bot(p) ? 2600 : 900) : 500);
      g.turn(p, true);
    } else {
      if (sound) stop(els); else await g.wait(950);
      wiggle(els[a], 4); wiggle(els[b], 4);
      els[a].classList.remove('up'); els[b].classList.remove('up'); open = [];
      await g.wait(260);
      g.next();
    }
  }
  async function bot() {
    for (const k of Object.keys(st.mem)) if (chance(FORGET[g.lv - 1])) delete st.mem[k];
    await g.think(0.8);
    const free = s.cards.map((_, i) => i).filter((i) => st.owner[i] < 0);
    const known = free.filter((i) => st.mem[i] != null);
    let a = null, b = null;
    for (const i of known) { const j = known.find((x) => x !== i && st.mem[x] === st.mem[i]); if (j != null) { a = i; b = j; break; } }
    if (a == null) { const unk = free.filter((i) => st.mem[i] == null); a = pick(unk.length ? unk : free); }
    busy = false; await flip(a); if (!g.alive()) return;
    if (b == null) {
      const j = free.find((i) => i !== a && st.mem[i] === s.cards[a]);
      const unk = free.filter((i) => i !== a && st.mem[i] == null);
      b = j != null ? j : pick(unk.length ? unk : free.filter((i) => i !== a));
    }
    await g.wait(480);
    busy = false; flip(b);
  }
  return {
    state: () => st,
    espera: () => !busy,
    async agotado(i) {
      busy = true; nota = g.tarde(i) + ' ';
      if (open.length) { if (sound) stop(els); els[open[0]].classList.remove('up'); open = []; await g.wait(260); }
      g.next();
    },
    turn(i) {
      mid(); open = [];
      if (g.bot(i)) { if (nota) { g.say(nota + 'Le toca al móvil.'); nota = ''; } busy = true; bot(); } else { busy = false; g.say(`${nota}<b>${g.name(i)}</b>: destapa dos cartas.`); nota = ''; }
    },
  };
}

export const parejas = {
  desc: 'Quien encuentra pareja, sigue', rival: RIVAL, rules: RULES('cartas'),
  secs: (o) => 11 * o.n, tiempo: [15, 30, 60], fin: FIN,
  opts: [{ key: 'n', title: 'Partida', def: 10, values: [[8, 'Corta', '16 cartas'], [10, 'Normal', '20 cartas'], [12, 'Larga', '24 cartas']] }],
  gen({ theme, C, opts, recent }) {
    let pool = C.img(theme);
    if (theme === 'mio') { pool = distintas(shuffle(pool)); opts = { n: Math.min(opts.n, pool.length) }; } // si tiene pocas, una partida más corta
    if (pool.length < opts.n) return null;
    const fresh = pool.filter((x) => !recent.has(x.id));
    if (fresh.length >= opts.n) pool = fresh;
    const its = sample(pool, opts.n).map((x) => x.id);
    return { cards: shuffle([...its, ...its]) };
  },
  mount: (el, s, g, st) => memory(el, s, g, st, { face: (i) => [h('div', { class: 'f' }), h('div', { class: 'b' }, img(g.C.byId(s.cards[i])))] }),
};

export const parejasSon = {
  desc: 'Parejas que se escuchan', rival: RIVAL,
  rules: ({ theme } = {}) => [...RULES('cartas para escucharlas')().slice(0, 1), 'Si suena la misma música, es <b>1 punto</b> y se sigue jugando. Si no, se vuelven a tapar y pasa el turno.', `${theme === 'mio' ? 'Son trozos de tus canciones' : 'Son grabaciones de ópera y zarzuela'}. No hay que esperar a que acaben.`, 'Gana quien tenga más parejas cuando no quede ninguna.'],
  secs: (o) => 20 * o.n, tiempo: [30, 45, 90], fin: FIN,
  opts: [{ key: 'n', title: 'Partida', def: 6, values: [[6, 'Corta', '12 cartas'], [8, 'Larga', '16 cartas']] }],
  gen({ opts, theme }) {
    const toks = reparte([opts.n, 3, 4], theme, elegirMusica);
    return toks && { toks, cards: shuffle([...toks.keys(), ...toks.keys()]) };
  },
  mount(el, s, g, st) {
    S.begin(); S.screen(true);
    const ready = cargarMusica(s.toks);
    const callar = (els) => { S.stopAll(); els.forEach((e) => e.classList.remove('playing')); };
    return memory(el, s, g, st, {
      cls: ' mu-sc', grid: ' mu-cards', ar: 0.86, stop: callar,
      label: (card, k) => { card.querySelector('.lab').textContent = tokenLabel(s.toks[k]); },
      title: (k) => tokenTitle(s.toks[k]),
      face: () => [h('div', { class: 'f', html: IC.note }), h('div', { class: 'b' }, h('span', { class: 'w', html: IC.wave }), h('span', { class: 'lab' }, ''))],
      sound: async (i, els) => {
        callar(els); els[i].classList.add('playing'); noteUp(els[i], 'var(--gold)');
        const yo = S.generation();
        await ready;
        if (yo !== S.generation()) return false;
        const ok = await sonar(s.toks[s.cards[i]]);
        if (ok) els[i].classList.remove('playing');
        return ok;
      },
    });
  },
};
