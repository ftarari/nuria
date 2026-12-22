// Parejas y Parejas de sonidos por turnos: quien encuentra una pareja suma un punto y sigue jugando.
import { h, tap, img, fit } from '../ui.js';
import { sample, shuffle, pick, clamp } from '../util.js';
import { pop, wave, wiggle, burst, deal, noteUp } from '../anim.js';
import { exercise } from '../engine.js';
import * as S from '../sonido.js';
import { INSTR, PERC } from '../sintes.js';
import { IC, tokenEvents } from '../ex/musica.js';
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
const nombre = (inst) => (INSTR[inst] || PERC[inst] || {}).name || '';

// face(i): lo que se ve al destapar la carta i · reveal(i): lo que pasa al destaparla (suena, por ejemplo)
function memory(el, s, g, st0, { face, cls = '', grid: gcls = '', reveal = null, ar = 0.8, label = null }) {
  const n = s.cards.length;
  const st = st0 || { owner: Array(n).fill(-1), mem: {} };
  const grid = h('div', { class: 'cards du-cards' + gcls });
  const els = s.cards.map((k, i) => {
    const card = h('button', { class: 'mcard' + cls, type: 'button', 'aria-label': `Carta ${i + 1}` }, h('div', { class: 'in' }, ...face(i)));
    tap(card, () => { if (!g.bot(g.cur)) flip(i); }, 120);
    grid.append(card); return card;
  });
  const own = (i, w) => { els[i].classList.add('up', 'won', 'o' + w); if (label) label(els[i], s.cards[i]); };
  st.owner.forEach((w, i) => { if (w >= 0) own(i, w); });
  const box = fit(grid, 1, 220);
  el.append(box);
  // Las columnas que dan las cartas más grandes en el hueco que queda
  const R = box.getBoundingClientRect(), W = R.width || 328, H = R.height || 420;
  let best = null;
  for (const c of [3, 4, 5, 6]) { const r = Math.ceil(n / c), cw = Math.min((W - 8 * (c - 1)) / c, ((H - 8 * (r - 1)) / r) * ar) - (n % c ? 4 : 0); if (!best || cw > best.cw) best = { c, r, cw }; }
  grid.style.gridTemplateColumns = `repeat(${best.c},minmax(0,1fr))`;
  grid.style.setProperty('--car', String(ar));
  box.style.setProperty('--ar', String((best.c * best.cw + 8 * (best.c - 1)) / (best.r * best.cw / ar + 8 * (best.r - 1))));
  deal(els, { from: 'crece', step: 22 });

  let open = [], busy = true;
  const left = () => st.owner.filter((x) => x < 0).length / 2;
  const mid = () => g.mid(String(left()), left() === 1 ? 'pareja' : 'parejas');
  // El rival se fija en todas las cartas que se destapan, también en las de la otra persona
  const see = (i) => { if (g.vs) { if (chance(KEEP[g.lv - 1])) st.mem[i] = s.cards[i]; } };
  async function flip(i) {
    if (busy || st.owner[i] >= 0 || open.includes(i)) return;
    busy = true;
    els[i].classList.add('up'); open.push(i); see(i);
    const p = g.cur, second = open.length === 2;
    if (reveal) await reveal(i, els); else await g.wait(second ? 520 : 60);
    if (!g.alive()) return;
    if (!second) { busy = false; if (!g.bot(p)) g.say(`<b>${g.name(p)}</b>: destapa otra carta.`); return; }
    const [a, b] = open;
    if (s.cards[a] === s.cards[b]) {
      open = [];
      for (const x of [a, b]) { st.owner[x] = p; delete st.mem[x]; own(x, p); pop(els[x], { to: 1.1, ms: 320 }); burst(els[x], { n: 9 }); }
      g.add(p, 1, els[b]); mid();
      if (!left()) { g.say(`Última pareja para ${g.bot(p) ? 'el móvil' : `<b>${g.name(p)}</b>`}.`); wave(els, { step: 25, delay: 250 }); g.finish(); return; }
      g.say(g.bot(p) ? 'El móvil ha encontrado una pareja y sigue jugando.' : `¡Pareja! <b>${g.name(p)}</b> sigue jugando.`);
      await g.wait(500);
      g.turn(p, true);
    } else {
      await g.wait(950);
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
    turn(i) {
      mid(); open = [];
      if (g.bot(i)) { busy = true; bot(); } else { busy = false; g.say(`<b>${g.name(i)}</b>: destapa dos cartas.`); }
    },
  };
}

export const parejas = {
  desc: 'Quien encuentra pareja, sigue', rival: RIVAL, rules: RULES('cartas'),
  secs: (o) => 11 * o.n,
  opts: [{ key: 'n', title: 'Partida', def: 10, values: [[8, 'Corta', '16 cartas'], [10, 'Normal', '20 cartas'], [12, 'Larga', '24 cartas']] }],
  gen({ theme, C, opts, recent }) {
    let pool = C.img(theme);
    if (pool.length < opts.n) return null;
    const fresh = pool.filter((x) => !recent.has(x.id));
    if (fresh.length >= opts.n) pool = fresh;
    const its = sample(pool, opts.n).map((x) => x.id);
    return { cards: shuffle([...its, ...its]) };
  },
  mount: (el, s, g, st) => memory(el, s, g, st, { face: (i) => [h('div', { class: 'f' }), h('div', { class: 'b' }, img(g.C.byId(s.cards[i])))] }),
};

export const parejasSon = {
  desc: 'Parejas que se escuchan', rival: RIVAL, rules: () => [...RULES('cartas para escucharlas')().slice(0, 1), 'Si suenan igual, es <b>1 punto</b> y se sigue jugando. Si no, se vuelven a tapar y pasa el turno.', 'Gana quien tenga más parejas cuando no quede ninguna.', 'Sube el volumen del móvil.'],
  secs: (o) => 20 * o.n,
  opts: [{ key: 'n', title: 'Partida', def: 6, values: [[6, 'Corta', '12 cartas'], [8, 'Larga', '16 cartas']] }],
  // Mezcla de instrumentos y melodías cortas; con 16 cartas se juntan dos repartos del juego de siempre
  gen({ opts }) {
    const deck = (lv) => { const x = exercise('parejas_son').gen({ lv }); return x ? x.toks : []; };
    for (let k = 0; k < 30; k++) {
      let toks = deck(6);
      if (opts.n === 8) { const mel = toks.filter((t) => t.notes), rest = deck(4); toks = [...rest.filter((t) => !mel.some((m) => m.inst === t.inst)), ...mel]; }
      if (toks.length === opts.n) return { toks, cards: shuffle([...toks.keys(), ...toks.keys()]) };
    }
    return null;
  },
  mount(el, s, g, st) {
    S.begin(); S.screen(true);
    S.prepare(s.toks.flatMap((t) => tokenEvents(t).map((e) => [e.inst, e.m])));
    const mel = s.toks.filter((t) => t.notes);
    const label = (card, k) => { const t = s.toks[k]; card.querySelector('.lab').textContent = t.notes ? `Melodía ${mel.indexOf(t) + 1}` : nombre(t.inst); };
    return memory(el, s, g, st, {
      cls: ' mu-sc', grid: ' mu-cards', label, ar: 0.86,
      face: () => [h('div', { class: 'f', html: IC.note }), h('div', { class: 'b' }, h('span', { class: 'w', html: IC.wave }), h('span', { class: 'lab' }, ''))],
      reveal: async (i, els) => {
        S.stopAll(); els.forEach((e) => e.classList.remove('playing')); els[i].classList.add('playing'); noteUp(els[i], 'var(--gold)');
        await S.seq(tokenEvents(s.toks[s.cards[i]]), { lead: 0.04 });
        els[i].classList.remove('playing');
      },
    });
  },
};
