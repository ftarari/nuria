// Familia: juegos de música (con sonido). Se escucha y se compara o se repite:
// nunca hace falta saber música ni adivinar canciones.
import { h, tap, rules } from '../ui.js';
import { tier, shuffle, sample, pick, rnd, clamp, sleep } from '../util.js';
import { orderScore, SHAPES } from './common.js';
import { noteUp, ripple, pop, wave, wiggle, burst, deal, flip as slide, touch as tick } from '../anim.js';
import * as S from '../sonido.js';
import { INSTR, PERC } from '../sintes.js';
import { MELODIAS, parse, notesOnly, phrases, credit } from '../melodias.js';

// ---------- Piezas comunes ----------
export const IC = {
  vol: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" fill-opacity=".14"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l10.5-6.5z"/></svg>',
  again: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4.5v4h4"/></svg>',
  note: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M9 17.5V6l10-2.5v11.5" fill="none" stroke="currentColor" stroke-width="2"/><ellipse cx="6.6" cy="17.6" rx="2.9" ry="2.3"/><ellipse cx="16.6" cy="15.1" rx="2.9" ry="2.3"/></svg>',
  wave: '<svg viewBox="0 0 48 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M4 12v0M10 8v8M16 4v16M22 9v6M28 2v20M34 7v10M40 10v4M46 12v0"/></svg>',
  hands: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M22 52c-6-4-10-11-10-19V20a3 3 0 0 1 6 0v9M18 24V13a3 3 0 0 1 6 0v14M24 15v-3a3 3 0 0 1 6 0v15M30 16a3 3 0 0 1 6 0v17c0 9-4 16-10 19"/><path d="M44 14l3-5M50 20l5-3M47 27h6" stroke-width="2.2"/></svg>',
};
export const BELL = '<svg viewBox="0 0 64 72" aria-hidden="true"><path class="yoke" d="M24 7h16" stroke-width="5" stroke-linecap="round"/><path class="body" d="M32 9c-9.5 0-16 7.6-16 18.5V40c0 6-3.2 9.8-7.4 12.6-1.3.9-.7 2.9.9 2.9h45c1.6 0 2.2-2 .9-2.9C51.2 49.8 48 46 48 40V27.5C48 16.6 41.5 9 32 9z"/><path class="band" d="M14 46.5h36" stroke-width="2.4"/><path class="shine" d="M23 18c-2.5 3-3.6 7-3.6 11v9" stroke-width="2.6" stroke-linecap="round" fill="none"/><circle class="clap" cx="32" cy="61" r="5.2"/></svg>';
const HANDBELL = '<svg viewBox="0 0 48 64" aria-hidden="true"><rect class="handle" x="20" y="3" width="8" height="17" rx="3.5"/><path class="body" d="M24 19c-8 0-13 6-13 14.5v9.5c0 4-2.2 6.6-5 8.4-1 .7-.5 2.1.7 2.1h34.6c1.2 0 1.7-1.4.7-2.1-2.8-1.8-5-4.4-5-8.4v-9.5C37 25 32 19 24 19z"/><circle class="clap" cx="24" cy="58" r="3.6"/></svg>';
export const ECO_COL = ['#0B5D3B', '#1F4E9C', '#B7832A', '#A8443A', '#6B3A63', '#2E7D86'];
const MARKS = ['circle', 'tri', 'square', 'diamond', 'star', 'hex', 'heart'];
const markSvg = (k) => `<svg viewBox="0 0 100 100" class="mk">${SHAPES[MARKS[k % MARKS.length]]}</svg>`;

const alive = (el) => el.isConnected;
const flash = (el, cls = 'on', ms = 380) => { el.classList.add(cls); setTimeout(() => el.classList.remove(cls), ms); };

// Antes de empezar: aviso de volumen y un toque (los navegadores solo dejan sonar tras un toque)
function startPanel(el, { text, label = 'Empezar', prep = [] }, onStart, game) {
  const b = h('button', { class: 'btn', type: 'button' }, h('span', { class: 'ic', html: IC.play }), label);
  const box = h('div', { class: 'mu-start' },
    h('span', { class: 'mu-volic', html: IC.vol }),
    h('div', {}, h('b', {}, 'Este juego tiene sonido'), h('span', {}, text || 'Sube el volumen del móvil o ponte los auriculares.')),
  );
  const wrap = h('div', { class: 'mu-startwrap' }, box, b);
  tap(b, async () => {
    b.disabled = true;
    if (!S.begin()) { box.querySelector('span:last-child').textContent = 'Este móvil no permite reproducir sonido aquí.'; return; }
    S.screen(true);
    await S.prepare(prep);
    if (!alive(el)) return;
    wrap.remove();
    if (game) { game.classList.remove('mu-wait'); deal(game.querySelectorAll('.mu-bell,.mu-hb,.mu-sc,.mu-ver'), { step: 40 }); }
    onStart();
  }, 500);
  if (game) { game.classList.add('mu-wait'); el.insertBefore(wrap, game); } else el.append(wrap);
  return wrap;
}
const roundBtn = (label, icon = IC.again, cls = '') => h('button', { class: 'btn ghost small mu-again ' + cls, type: 'button' }, h('span', { class: 'ic', html: icon }), label);

// ---------- 1. Eco de campanas (memoria, tipo «Simón») ----------
const ECO_NOTES = { 3: [60, 64, 67], 4: [60, 64, 67, 72], 5: [60, 62, 64, 67, 69], 6: [60, 62, 64, 67, 69, 72] };
const eco = {
  id: 'eco', fam: 'mem', name: 'Eco de campanas', themed: false, game: true, sound: true,
  gen({ lv }) {
    const n = tier(lv, [3, 3, 4, 4, 4, 5, 5, 5, 6, 6]);
    const T = tier(lv, [3, 4, 4, 5, 5, 6, 7, 7, 8, 9]);
    const seq = [];
    for (let i = 0; i < T; i++) { let x; do { x = rnd(n); } while (i >= 2 && x === seq[i - 1] && x === seq[i - 2]); seq.push(x); }
    return { n, seq, L0: Math.max(2, T - 4), step: tier(lv, [0.85, 0.8, 0.74, 0.68, 0.62, 0.58, 0.54, 0.5, 0.47, 0.44]), notes: ECO_NOTES[n], items: [] };
  },
  mount(el, s, done) {
    const T = s.seq.length;
    rules(el, 'Escucha las campanas y repite el toque', `Cada vez sonará una campanada más, hasta ${T}.`);
    const tower = h('div', { class: 'mu-tower n' + s.n });
    const bells = s.notes.map((m, i) => {
      const b = h('button', { class: 'mu-bell', type: 'button', style: { '--c': ECO_COL[i] }, 'aria-label': `Campana ${i + 1}`, html: BELL });
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); press(i); });
      b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); press(i); } });
      tower.append(b); return b;
    });
    const status = h('div', { class: 'mu-status' }, '');
    const dots = h('div', { class: 'mu-count' });
    const again = roundBtn('Escuchar otra vez'); again.hidden = true;
    let len = s.L0, pos = 0, listening = false, best = 0, retried = false, replays = 0;
    const ring = (i, vel = 0.8) => { S.play('campana', s.notes[i], { vel, ring: true }); flash(bells[i], 'on', 420); noteUp(bells[i], ECO_COL[i]); };
    const drawDots = () => { dots.innerHTML = ''; for (let k = 0; k < len; k++) dots.append(h('i', { class: k < pos ? 'on' : '' })); };
    async function playRound() {
      listening = false; again.hidden = true; pos = 0; drawDots();
      status.textContent = 'Escucha…';
      await sleep(450);
      if (!alive(el)) return;
      const ev = s.seq.slice(0, len).map((b, k) => ({ inst: 'campana', m: s.notes[b], t: k * s.step, d: s.step, ring: true, vel: 0.8 }));
      const ok = await S.seq(ev, { onNote: (k) => { flash(bells[s.seq[k]], 'on', s.step * 750); noteUp(bells[s.seq[k]], ECO_COL[s.seq[k]]); } });
      if (!ok || !alive(el)) return;
      listening = true; status.textContent = 'Ahora tú';
      again.hidden = replays >= 1;
    }
    async function press(i) {
      if (!listening) return;
      ring(i);
      if (i === s.seq[pos]) {
        pos++; drawDots(); pop(dots.children[pos - 1], { to: 1.5 });
        if (pos === len) {
          listening = false; best = len; wave(dots.children, { up: 5, delay: 160 });
          if (len === T) { status.textContent = '¡Completo!'; wave(bells, { up: 12, delay: 250 }); burst(tower, { n: 18, spread: 120, delay: 250 }); await sleep(900); finish(); return; }
          status.textContent = '¡Bien!'; len++; replays = 0;
          await sleep(900); if (alive(el)) playRound();
        }
      } else {
        listening = false;
        bells[i].classList.add('bad'); setTimeout(() => bells[i].classList.remove('bad'), 600);
        if (!retried) { retried = true; status.textContent = 'Casi. Escucha otra vez.'; await sleep(1100); if (alive(el)) playRound(); }
        else { status.textContent = ''; await sleep(500); finish(); }
      }
    }
    tap(again, () => { if (!listening) return; replays++; playRound(); });
    function finish() {
      const score = best === T ? (retried ? 0.85 : 1) : Math.min(0.8, 0.9 * best / T);
      done({ score, text: best === T ? `Has repetido las ${T} campanadas${retried ? ' (con un segundo intento)' : ''}.` : best ? `Has llegado a repetir ${best} campanadas seguidas de ${T}.` : 'Esta vez no ha salido. Prueba otra vez con calma.' });
    }
    const game = h('div', { class: 'mu-game' }, tower, dots, status, h('div', { class: 'grow' }), again);
    el.append(game);
    startPanel(el, { prep: s.notes.map((m) => ['campana', m]) }, playRound, game);
  },
};

// ---------- 2. Campanas en orden (percepción: de grave a aguda) ----------
const escalera = {
  id: 'escalera', fam: 'mem', name: 'Campanas en orden', themed: false, game: true, sound: true,
  gen({ lv }) {
    const k = tier(lv, [3, 3, 4, 4, 5, 5, 6, 6, 7, 7]);
    const gap = tier(lv, [5, 4, 4, 3, 3, 2, 2, 2, 1, 1]);
    const extra = lv <= 4 ? 3 : 2;
    for (let a = 0; a < 40; a++) {
      const notes = [62 + rnd(5)];
      for (let i = 1; i < k; i++) notes.push(notes[i - 1] + gap + rnd(extra));
      if (notes[k - 1] > 88) continue;
      let tray;
      do { tray = shuffle(notes.map((_, i) => i)); } while (tray.every((x, i) => x === i) || tray.every((x, i) => x === k - 1 - i));
      return { notes, tray, items: [] };
    }
    return null;
  },
  mount(el, s, done) {
    const k = s.notes.length;
    rules(el, 'Ordena las campanas de la más grave a la más aguda', 'Toca una campana para oírla y después toca su sitio en la escalera.');
    const tray = h('div', { class: 'mu-tray' });
    const ladder = h('div', { class: 'mu-ladder', style: { '--k': k } });
    const slots = [], where = new Array(k).fill(-1); // where[bell] = hueco (-1 = en la bandeja)
    let sel = -1, locked = false;
    const bells = s.notes.map((m, i) => {
      const b = h('button', { class: 'mu-hb', type: 'button', 'aria-label': `Campana ${i + 1}`, html: HANDBELL + markSvg(s.tray.indexOf(i)) });
      tap(b, () => pickBell(i), 90);
      return b;
    });
    s.tray.forEach((i) => tray.append(h('div', { class: 'mu-cell' }, bells[i])));
    for (let j = 0; j < k; j++) {
      const sl = h('button', { class: 'mu-slot', type: 'button', style: { '--h': (0.42 + 0.58 * j / Math.max(1, k - 1)).toFixed(3) }, 'aria-label': `Peldaño ${j + 1}` }, h('span', { class: 'n' }, String(j + 1)));
      tap(sl, () => place(j), 90);
      slots.push(sl); ladder.append(sl);
    }
    const ends = h('div', { class: 'mu-ends' }, h('span', {}, 'Más grave'), h('span', {}, 'Más aguda'));
    const listen = roundBtn('Escuchar', IC.play);
    const check = h('button', { class: 'btn small main', type: 'button', disabled: true }, 'Enviar');
    const ring = (i) => { S.play('campanilla', s.notes[i], { vel: 0.85, ring: true }); flash(bells[i], 'on', 420); noteUp(bells[i], 'var(--gold)'); };
    function pickBell(i) {
      if (locked) return;
      S.stopAll(); ring(i);
      sel = sel === i ? -1 : i;
      bells.forEach((b, x) => b.classList.toggle('sel', x === sel));
    }
    function place(j) {
      if (locked) return;
      const occupant = where.indexOf(j);
      if (sel < 0) { if (occupant >= 0) pickBell(occupant); return; }
      if (occupant === sel) { sel = -1; bells.forEach((b) => b.classList.remove('sel')); return; }
      const from = where[sel], b = sel;
      tick();
      slide([bells[b], ...(occupant >= 0 ? [bells[occupant]] : [])], () => {
        if (occupant >= 0) { // intercambio
          if (from >= 0) { where[occupant] = from; slots[from].append(bells[occupant]); }
          else { where[occupant] = -1; tray.children[s.tray.indexOf(occupant)].append(bells[occupant]); }
        }
        where[b] = j; slots[j].append(bells[b]);
      }, { ms: 280 });
      bells[sel].classList.remove('sel'); sel = -1;
      slots.forEach((sl, x) => sl.classList.toggle('full', where.includes(x)));
      check.disabled = where.some((w) => w < 0);
    }
    tap(listen, async () => {
      if (locked) return;
      S.stopAll();
      const order = slots.map((_, j) => where.indexOf(j)).filter((b) => b >= 0);
      if (!order.length) { ring(s.tray[0]); return; }
      await S.seq(order.map((b, x) => ({ inst: 'campanilla', m: s.notes[b], t: x * 0.6, d: 0.6, ring: true })), { onNote: (x) => { flash(bells[order[x]], 'on', 450); noteUp(bells[order[x]], 'var(--gold)'); } });
    });
    tap(check, async () => {
      if (locked || where.some((w) => w < 0)) return;
      locked = true; S.stopAll();
      const seq = slots.map((_, j) => where.indexOf(j));
      let right = 0;
      seq.forEach((b, j) => { const ok = b === j; if (ok) right++; slots[j].classList.add(ok ? 'ok' : 'bad'); });
      if (right === k) burst(ladder, { n: 18, spread: 120 }); else slots.forEach((sl) => { if (sl.classList.contains('bad')) wiggle(sl, 4); });
      const score = orderScore(seq, s.notes.map((_, i) => i));
      check.disabled = true; listen.disabled = true;
      // Cada campana va a su peldaño y se escucha la escalera bien ordenada
      if (right < k) { await sleep(500); if (!alive(el)) return; slide(bells, () => bells.forEach((b, i) => slots[i].append(b)), { ms: 420, step: 40 }); await sleep(450); if (!alive(el)) return; }
      const ok = await S.seq(s.notes.map((m, x) => ({ inst: 'campanilla', m, t: x * 0.5, d: 0.5, ring: true })), { onNote: (x) => { flash(bells[x], 'on', 400); noteUp(bells[x], 'var(--gold)'); } });
      if (!ok || !alive(el)) return;
      await sleep(400);
      done({ score, text: right === k ? `Las ${k} campanas están en su sitio.` : `${right} de ${k} campanas en su sitio. Así sonaba la escalera bien ordenada.` });
    });
    const game = h('div', { class: 'mu-game' }, tray, ladder, ends, h('div', { class: 'grow' }), h('div', { class: 'gbar' }, listen, check));
    el.append(game);
    startPanel(el, { prep: s.notes.map((m) => ['campanilla', m]) }, () => {}, game);
  },
};

// ---------- 3. Parejas de sonidos (memoria) ----------
const TIMBRES = ['piano', 'guitarra', 'campana', 'organo', 'flauta', 'violin', 'marimba', 'trompeta', 'arpa', 'clarinete', 'xilofono', 'campanilla'];
const GOLPES = ['palmas', 'castanuelas', 'pandereta', 'cajon', 'tambor', 'triangulo'];
const NAMES = { ...Object.fromEntries(Object.entries(INSTR).map(([k, v]) => [k, v.name])), ...Object.fromEntries(Object.entries(PERC).map(([k, v]) => [k, v.name])) };
const SCALE = [60, 62, 64, 65, 67, 69, 71, 72];
function motifs(n, len, similar) {
  const out = [], seen = new Set();
  const first = pick([60, 64, 67]);
  for (let a = 0; out.length < n && a < 400; a++) {
    const m = [similar ? first : pick(SCALE)];
    for (let i = 1; i < len; i++) { let x; do { x = pick(SCALE); } while (x === m[i - 1]); m.push(x); }
    const k = m.join(',');
    if (!seen.has(k)) { seen.add(k); out.push(m); }
  }
  return out;
}
export function tokenEvents(tok) {
  if (PERC[tok.inst]) return [0, 0.22, 0.44].map((t, i) => ({ inst: tok.inst, m: null, t, d: 0.3, vel: i === 2 ? 0.9 : 0.75, ring: true }));
  const mel = tok.notes || [60, 64, 67];
  const st = tok.notes ? 0.3 : 0.22;
  return mel.map((m, i) => ({ inst: tok.inst, m, t: i * st, d: i === mel.length - 1 ? 0.7 : st, vel: 0.8 }));
}
const parejasSon = {
  id: 'parejas_son', fam: 'mem', name: 'Parejas de sonidos', themed: false, game: true, sound: true,
  gen({ lv }) {
    const p = tier(lv, [3, 4, 4, 5, 5, 6, 6, 7, 8, 8]);
    let toks;
    if (lv <= 4) {
      const nPerc = lv <= 2 ? 1 : 2;
      toks = [...sample(TIMBRES, p - nPerc).map((inst) => ({ inst })), ...sample(GOLPES, nPerc).map((inst) => ({ inst }))];
    } else if (lv <= 7) {
      const nInst = Math.ceil(p / 2);
      const base = pick(['piano', 'marimba', 'guitarra']);
      toks = [...sample(TIMBRES.filter((x) => x !== base), nInst).map((inst) => ({ inst })), ...motifs(p - nInst, 3, false).map((notes) => ({ inst: base, notes }))];
    } else {
      const base = pick(['piano', 'marimba', 'arpa']);
      toks = motifs(p, lv >= 10 ? 4 : 3, true).map((notes) => ({ inst: base, notes }));
    }
    if (toks.length < p) return null;
    const cards = shuffle([...toks.keys(), ...toks.keys()]);
    return { toks, cards, pairs: p, items: [] };
  },
  mount(el, s, done) {
    rules(el, 'Encuentra las parejas de sonidos', 'Toca dos cartas para escucharlas. Si suenan igual, son pareja.');
    const n = s.cards.length;
    const c = n <= 6 ? 3 : n <= 12 ? 4 : 4;
    const g = h('div', { class: 'cards mu-cards', style: { gridTemplateColumns: `repeat(${c},minmax(0,1fr))` } });
    let open = [], found = 0, tries = 0, busy = false;
    let melN = 0; const melLabel = {};
    const els = s.cards.map((t, i) => {
      const card = h('button', { class: 'mcard mu-sc', type: 'button', 'aria-label': 'Carta ' + (i + 1) },
        h('div', { class: 'in' }, h('div', { class: 'f', html: IC.note }), h('div', { class: 'b' }, h('span', { class: 'w', html: IC.wave }), h('span', { class: 'lab' }, ''))));
      tap(card, () => flip(i), 120);
      g.append(card); return card;
    });
    const play = (i) => {
      const card = els[i];
      card.classList.add('playing');
      const ev = tokenEvents(s.toks[s.cards[i]]);
      noteUp(card, 'var(--gold)');
      const end = ev.reduce((a, e) => Math.max(a, e.t + e.d), 0);
      return S.seq(ev, { lead: 0.04 }).then((ok) => { card.classList.remove('playing'); return ok && end; });
    };
    async function flip(i) {
      if (busy || els[i].classList.contains('up')) return;
      if (open.length === 1) busy = true;
      S.stopAll(); els.forEach((e) => e.classList.remove('playing'));
      els[i].classList.add('up'); open.push(i);
      const second = open.length === 2;
      const ok = await play(i);
      if (!alive(el) || !second) return;
      tries++;
      const [a, b] = open;
      if (s.cards[a] === s.cards[b]) {
        open = []; found++;
        const t = s.toks[s.cards[a]];
        const lab = t.notes ? (melLabel[s.cards[a]] ||= `Melodía ${++melN}`) : NAMES[t.inst];
        for (const x of [a, b]) { els[x].classList.add('found'); els[x].querySelector('.lab').textContent = lab; pop(els[x], { to: 1.09 }); burst(els[x], { n: 8 }); }
        busy = false;
        if (found === s.pairs) {
          wave(els, { step: 35, delay: 200 });
          const extra = tries - s.pairs;
          const score = Math.max(0.3, Math.min(1, 1 - extra / (s.pairs * 2.5)));
          setTimeout(() => done({ score, text: `Lo has conseguido en ${tries} intentos (el mínimo era ${s.pairs}).` }), 600);
        }
      } else {
        await sleep(ok === false ? 0 : 650);
        wiggle(els[a], 4); wiggle(els[b], 4);
        els[a].classList.remove('up'); els[b].classList.remove('up'); open = []; busy = false;
      }
    }
    const game = h('div', { class: 'mu-game' }, g);
    el.append(game);
    const prep = [];
    for (const t of s.toks) for (const e of tokenEvents(t)) prep.push([e.inst, e.m]);
    startPanel(el, { prep }, () => {}, game);
  },
};

// ---------- 4. Toca la melodía (coordinación, sin prisa) ----------
const SOLFEO = ['Do', '', 'Re', '', 'Mi', 'Fa', '', 'Sol', '', 'La', '', 'Si'];
const isBlack = (m) => [1, 3, 6, 8, 10].includes(((m % 12) + 12) % 12);
function keyboard(lo, hi, onKey) {
  // Rango ampliado a teclas blancas y con un mínimo de 8 blancas
  let a = lo, b = hi;
  if (isBlack(a)) a--;
  if (isBlack(b)) b++;
  const whites = () => { let n = 0; for (let m = a; m <= b; m++) if (!isBlack(m)) n++; return n; };
  let side = 0;
  while (whites() < 8) { if (side++ % 2) { a--; if (isBlack(a)) a--; } else { b++; if (isBlack(b)) b++; } }
  const kb = h('div', { class: 'mu-kb' });
  const keys = {};
  const W = whites();
  let wi = 0;
  for (let m = a; m <= b; m++) {
    if (isBlack(m)) continue;
    const k = h('button', { class: 'mu-w', type: 'button', 'aria-label': SOLFEO[m % 12], 'data-m': m }, h('span', {}, SOLFEO[m % 12]));
    keys[m] = k; kb.append(k); wi++;
  }
  // Teclas negras encima, entre dos blancas
  wi = 0;
  for (let m = a; m <= b; m++) {
    if (!isBlack(m)) { wi++; continue; }
    const k = h('button', { class: 'mu-b', type: 'button', 'aria-label': 'Tecla negra', 'data-m': m, style: { left: `calc(${(wi / W) * 100}% - ${(0.62 / W) * 50}%)`, width: `${(0.62 / W) * 100}%` } });
    keys[m] = k; kb.append(k);
  }
  for (const [m, k] of Object.entries(keys)) {
    k.addEventListener('pointerdown', (e) => { e.preventDefault(); onKey(+m); });
    k.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onKey(+m); } });
  }
  return { kb, keys };
}
const melodia = {
  id: 'melodia', fam: 'coord', name: 'Toca la melodía', themed: false, game: true, long: true, sound: true,
  gen({ lv, recent }) {
    const maxD = lv <= 2 ? 1 : lv <= 5 ? 2 : 3;
    const minD = lv >= 8 ? 2 : 1;
    let pool = MELODIAS.filter((m) => m.d <= maxD && m.d >= minD);
    const fresh = pool.filter((m) => !recent.has('mel-' + m.id));
    if (fresh.length) pool = fresh;
    const mel = pick(pool);
    const ph = phrases(mel);
    const maxNotes = tier(lv, [10, 14, 18, 24, 30, 36, 24, 32, 40, 48]);
    let to = 0, cnt = 0;
    while (to < ph.length && cnt + notesOnly(ph[to]).length <= maxNotes) { cnt += notesOnly(ph[to]).length; to++; }
    if (to === 0) to = 1;
    const mode = lv >= 7 ? 'memoria' : 'guia';
    return { id: mel.id, ph: to, mode, items: ['mel-' + mel.id] };
  },
  mount(el, s, done) {
    const mel = MELODIAS.find((m) => m.id === s.id);
    const all = phrases(mel).slice(0, s.ph);
    const flat = all.flat();
    const notes = notesOnly(flat);
    const inst = mel.inst || 'piano';
    const spb = 60 / mel.bpm;
    const lo = Math.min(...notes.map((n) => n.m)), hi = Math.max(...notes.map((n) => n.m));
    rules(el, s.mode === 'guia' ? 'Toca la tecla que se ilumina' : 'Escucha cada trozo y tócalo de memoria',
      s.mode === 'guia' ? 'A tu ritmo, sin prisa. Al final oirás cómo ha quedado.' : 'Si te equivocas, se iluminará la tecla buena.');
    const status = h('div', { class: 'mu-status' }, '');
    const prog = h('div', { class: 'mu-mprog' }, h('i'));
    const { kb, keys } = keyboard(lo, hi, onKey);
    const again = roundBtn('Escuchar otra vez'); again.hidden = true;
    let pos = 0, errors = 0, errHere = false, listening = false;
    // Trozos para el modo de memoria: frases (las muy cortas se juntan con la siguiente)
    const chunks = [];
    if (s.mode === 'memoria') {
      let cur = [];
      for (const p of all) { cur = cur.concat(notesOnly(p)); if (cur.length >= 4) { chunks.push(cur); cur = []; } }
      if (cur.length) { if (chunks.length) chunks[chunks.length - 1] = chunks[chunks.length - 1].concat(cur); else chunks.push(cur); }
    }
    let ci = 0, cStart = 0;
    const setNext = () => { Object.values(keys).forEach((k) => k.classList.remove('next')); if (s.mode === 'guia' && pos < notes.length) keys[notes[pos].m].classList.add('next'); };
    const setProg = () => { prog.firstChild.style.width = `${Math.round(100 * pos / notes.length)}%`; };
    const evs = (arr, base) => arr.map((n) => ({ inst, m: n.m, t: (n.t - base) * spb, d: Math.max(0.12, n.d * spb * 0.95), vel: 0.8 }));
    async function listenChunk() {
      listening = false; again.hidden = true;
      status.textContent = 'Escucha y mira…';
      const ch = chunks[ci];
      await sleep(350);
      if (!alive(el)) return;
      const ok = await S.seq(evs(ch, ch[0].t), { onNote: (x) => { flash(keys[ch[x].m], 'down', 260); noteUp(keys[ch[x].m]); } });
      if (!ok || !alive(el)) return;
      listening = true; status.textContent = 'Ahora tú'; again.hidden = false;
    }
    function onKey(m) {
      if (!listening) return;
      const target = notes[pos];
      S.play(inst, m, { vel: m === target.m ? 0.85 : 0.5, dur: 0.6 });
      flash(keys[m], 'down', 200);
      if (m !== target.m) {
        if (!errHere) { errors++; errHere = true; }
        flash(keys[m], 'wrong', 450);
        if (s.mode === 'memoria') { keys[target.m].classList.add('next'); }
        return;
      }
      errHere = false; noteUp(keys[m]);
      keys[target.m].classList.remove('next');
      pos++; setProg(); setNext();
      if (s.mode === 'memoria' && pos - cStart === chunks[ci].length && pos < notes.length) {
        ci++; cStart = pos; listening = false;
        status.textContent = '¡Bien!'; pop(status, { to: 1.2 });
        setTimeout(() => { if (alive(el)) listenChunk(); }, 700);
      }
      if (pos === notes.length) { burst(prog, { n: 16, spread: 90 }); finish(); }
    }
    let started = false;
    tap(again, () => { if (listening && s.mode === 'memoria') { S.stopAll(); listenChunk(); } });
    async function finish() {
      listening = false; again.hidden = true;
      Object.values(keys).forEach((k) => k.classList.remove('next'));
      status.textContent = 'Escucha cómo ha quedado…';
      await sleep(600);
      if (!alive(el)) return;
      const ok = await S.seq(evs(flat.filter((n) => n.m != null), flat[0].t), { onNote: (x, ev) => { flash(keys[ev.m], 'down', 220); noteUp(keys[ev.m]); } });
      if (!ok || !alive(el)) return;
      const score = clamp(1 - errors / notes.length * 1.5, 0, 1);
      done({ score, text: `Has tocado ${notes.length} notas${errors ? ` con ${errors} ${errors === 1 ? 'fallo' : 'fallos'}` : ' sin ningún fallo'}.<br><br>Era ${credit(mel)}. ${mel.info}` });
    }
    const game = h('div', { class: 'mu-game' }, prog, status, kb, h('div', { class: 'grow' }), again);
    el.append(game);
    const prep = [...new Set(notes.map((n) => n.m))].map((m) => [inst, m]);
    for (let m = lo - 3; m <= hi + 3; m++) prep.push([inst, m]);
    startPanel(el, { prep }, async () => {
      started = true;
      if (s.mode === 'guia') {
        // Primero se escucha entera, con las teclas iluminándose
        status.textContent = 'Primero, escúchala…';
        await sleep(300);
        const ok = await S.seq(evs(flat.filter((n) => n.m != null), flat[0].t), { onNote: (x, ev) => { flash(keys[ev.m], 'down', 220); noteUp(keys[ev.m]); } });
        if (!ok || !alive(el)) return;
        status.textContent = 'Ahora tú: toca la tecla que brilla';
        listening = true; setNext();
      } else listenChunk();
    }, game);
  },
};

// ---------- 5. Palmas a compás (coordinación) ----------
// Ritmos como instantes de cada palmada, en tiempos (negras). [nivel mínimo, instantes]
const RITMOS = [
  [1, [0, 1, 2, 3]], [1, [0, 1, 2]], [1, [0, 2, 3]], [1, [0, 1, 1.5, 2]], [1, [0, 0.5, 1, 2]],
  [2, [0, 1, 2, 2.5, 3]], [2, [0, 0.5, 1, 1.5, 2]], [2, [0, 1, 1.5, 2, 3]], [2, [0, 2, 2.5, 3]],
  [3, [0, 1.5, 2, 3]], [3, [0, 0.5, 1, 2, 2.5, 3]], [3, [0, 1, 2, 3, 3.5, 4]], [3, [0, 0.5, 1.5, 2, 3]],
  [4, [0, 1.5, 2, 2.5, 3]], [4, [0, 1, 1.5, 2.5, 3]], [4, [0, 0.75, 1, 2, 3]], [4, [0, 0.75, 1, 1.5]],
  [5, [0, 1, 2, 3, 3.5, 4, 5]], [5, [0, 0.5, 1.5, 2, 3, 3.5, 4]], [5, [0, 1.5, 2, 3, 3.5, 4]], [5, [0, 0.75, 1.5, 2, 3]],
  [6, [0, 0.5, 1, 1.5, 2, 3, 3.5, 4]], [6, [0, 1, 1.5, 2.5, 3, 4, 4.5, 5]], [6, [0, 0.75, 1, 1.5, 2, 2.75, 3, 3.5]],
  [7, [0, 1.5, 2, 2.5, 3.5, 4, 5]], [7, [0, 0.5, 1.5, 2.5, 3, 4]], [7, [0, 0.75, 1.5, 2, 2.5, 3.25, 4]],
  [8, [0, 0.5, 1, 1.75, 2, 3, 3.5, 4.25, 4.5]], [8, [0, 1, 1.5, 2, 3, 3.75, 4, 5, 5.5, 6]],
];
const palmas = {
  id: 'palmas', fam: 'coord', name: 'Palmas a compás', themed: false, game: true, sound: true,
  gen({ lv }) {
    const R = tier(lv, [2, 2, 3, 3, 3, 3, 3, 4, 4, 4]);
    const lvR = Math.max(1, Math.min(8, Math.round(lv * 0.85)));
    const pool = RITMOS.filter(([l]) => l <= lvR && l >= lvR - 2).map(([, r]) => r);
    const rounds = sample(pool, Math.min(R, pool.length));
    const bpm = tier(lv, [84, 88, 90, 92, 96, 100, 104, 106, 108, 112]);
    return { rounds, bpm, show: lv <= 4 ? 'siempre' : lv <= 7 ? 'escuchar' : 'nunca', tol: tier(lv, [0.42, 0.4, 0.37, 0.34, 0.31, 0.29, 0.27, 0.25, 0.23, 0.21]), items: [] };
  },
  mount(el, s, done) {
    rules(el, 'Escucha el ritmo y repítelo con palmas', 'Toca el recuadro grande. Puedes ir a tu velocidad: lo que cuenta es la forma del ritmo.');
    const head = h('div', { class: 'mu-rhead' });
    const rowT = h('div', { class: 'mu-row mu-tgt' }), rowU = h('div', { class: 'mu-row mu-usr' });
    const lab = (t) => h('span', { class: 'mu-rlab' }, t);
    const viz = h('div', { class: 'mu-rviz' }, lab('Ritmo'), rowT, lab('Tú'), rowU);
    const status = h('div', { class: 'mu-status' }, '');
    const pad = h('button', { class: 'mu-pad', type: 'button', 'aria-label': 'Dar una palmada', html: IC.hands });
    const count = h('div', { class: 'mu-taps' });
    const again = roundBtn('Escuchar otra vez');
    const redo = h('button', { class: 'btn ghost small', type: 'button' }, 'Empezar de nuevo');
    const nextB = h('button', { class: 'btn mt', type: 'button', hidden: true }, 'Siguiente ritmo');
    const tools = h('div', { class: 'mu-tools' }, again, redo);
    let r = 0, taps = [], listening = false, scores = [], heard = false;
    const sound = () => (r % 2 ? 'cajon2' : 'palmas');
    const pat = () => s.rounds[r];
    function drawTarget(visible) {
      rowT.innerHTML = '';
      const p = pat(), span = p[p.length - 1] || 1;
      p.forEach((t) => rowT.append(h('i', { style: { left: `${(t / span) * 100}%` } })));
      viz.classList.toggle('hideT', !visible);
    }
    function drawUser(pos, cls = []) { rowU.innerHTML = ''; pos.forEach((x, k) => rowU.append(h('i', { class: cls[k] || '', style: { left: `${x * 100}%` } }))); }
    const drawCount = () => { count.innerHTML = ''; pat().forEach((_, k) => count.append(h('i', { class: k < taps.length ? 'on' : '' }))); };
    async function listen() {
      listening = false; S.stopAll(); taps = []; drawCount(); drawUser([]);
      drawTarget(s.show !== 'nunca');
      status.textContent = 'Escucha…';
      const spb = 60 / s.bpm;
      await sleep(300);
      if (!alive(el)) return;
      const ok = await S.seq(pat().map((t, k) => ({ inst: sound(), m: null, t: t * spb, d: 0.25, ring: true, vel: k === 0 ? 0.95 : 0.8 })), { onNote: (k) => { const d = rowT.children[k]; if (d) flash(d, 'on', 250); flash(pad, 'pulse', 160); ripple(pad); } });
      if (!ok || !alive(el)) return;
      heard = true;
      if (s.show === 'escuchar') viz.classList.add('hideT');
      listening = true; status.textContent = 'Ahora tú';
    }
    pad.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (!listening) return;
      S.play(sound(), null, { ring: true, vel: 0.85 });
      flash(pad, 'hit', 120);
      taps.push(performance.now() / 1000);
      drawCount(); ripple(pad); pop(count.children[taps.length - 1], { to: 1.5 });
      const p = pat(), t0 = taps[0], span = p[p.length - 1] / (s.bpm / 60);
      drawUser(taps.map((x) => Math.min(1, (x - t0) / Math.max(0.3, span))));
      if (taps.length === p.length) { listening = false; setTimeout(evaluate, 350); }
    });
    function evaluate() {
      const p = pat();
      const T = p[p.length - 1] - p[0], U = taps[taps.length - 1] - taps[0];
      let good = 0;
      const cls = [''];
      for (let k = 1; k < p.length; k++) {
        const t = (p[k] - p[k - 1]) / T, u = (taps[k] - taps[k - 1]) / Math.max(1e-3, U);
        const ok = Math.abs(u - t) / t <= s.tol;
        if (ok) good++;
        cls.push(ok ? 'ok' : 'bad');
      }
      cls[0] = cls[1] || 'ok';
      const sc = good / (p.length - 1);
      scores.push(sc);
      drawTarget(true);
      drawUser(taps.map((x) => (x - taps[0]) / Math.max(1e-3, U)), cls);
      wave(rowU.children, { up: 6 }); if (sc >= 0.99) burst(viz, { n: 14, spread: 90 });
      status.textContent = sc >= 0.99 ? '¡Exacto!' : sc >= 0.6 ? 'Muy parecido' : 'Se parece un poco; el ritmo era el de arriba';
      again.hidden = true; redo.hidden = true;
      nextB.textContent = r + 1 < s.rounds.length ? 'Siguiente ritmo' : 'Terminar';
      nextB.hidden = false;
    }
    tap(nextB, () => {
      nextB.hidden = true; again.hidden = false; redo.hidden = false;
      r++;
      if (r >= s.rounds.length) {
        const sc = scores.reduce((a, x) => a + x, 0) / scores.length;
        done({ score: sc, text: `${scores.filter((x) => x >= 0.6).length} de ${scores.length} ritmos repetidos con buen compás.` });
        return;
      }
      head.textContent = `Ritmo ${r + 1} de ${s.rounds.length}`;
      listen();
    });
    tap(again, () => { if (heard) listen(); });
    tap(redo, () => { if (!listening) return; taps = []; drawCount(); drawUser([]); });
    head.textContent = `Ritmo 1 de ${s.rounds.length}`;
    const game = h('div', { class: 'mu-game' }, head, viz, status, pad, count, tools, nextB);
    game.classList.add('mu-fill');
    el.append(game);
    drawTarget(s.show !== 'nunca'); drawCount();
    startPanel(el, { prep: [['palmas', null], ['cajon2', null]] }, listen, game);
  },
};

// ---------- 6. ¿Cuál suena distinto? (atención) ----------
const VOCES = ['piano', 'marimba', 'flauta', 'guitarra', 'arpa', 'clarinete', 'violin'];
function frase(k) {
  for (let a = 0; a < 60; a++) {
    const mel = pick(MELODIAS);
    const ns = notesOnly(parse(mel));
    if (ns.length < k + 1) continue;
    const st = rnd(ns.length - k);
    const seg = ns.slice(st, st + k).map((n) => ({ m: n.m, d: clamp(n.d, 0.5, 1.5) }));
    // Llevarla a una altura cómoda (entre do4 y do6)
    const lo = Math.min(...seg.map((x) => x.m)), hi = Math.max(...seg.map((x) => x.m));
    if (hi - lo > 14) continue;
    const sh = lo < 60 ? 12 : hi > 84 ? -12 : 0;
    return seg.map((x) => ({ m: x.m + sh, d: x.d }));
  }
  return null;
}
const distinto = {
  id: 'distinto', fam: 'razon', name: '¿Cuál suena distinto?', themed: false, game: true, sound: true,
  gen({ lv }) {
    const R = tier(lv, [3, 3, 4, 4, 4, 5, 5, 5, 6, 6]);
    const V = lv >= 7 ? 4 : 3;
    const k = tier(lv, [3, 4, 4, 5, 5, 6, 6, 7, 7, 8]);
    const [s1, s2] = tier(lv, [[5, 7], [4, 6], [3, 5], [3, 4], [2, 4], [2, 3], [1, 3], [1, 2], [1, 2], [1, 1]]);
    const rounds = [];
    for (let i = 0; i < R; i++) {
      const base = frase(k);
      if (!base) return null;
      const odd = rnd(V);
      const alt = base.map((x) => ({ ...x }));
      const ritmo = lv >= 6 && Math.random() < 0.3 && base.some((x, j) => j > 0 && x.d !== base[j - 1].d);
      if (ritmo) {
        const js = base.map((_, j) => j).filter((j) => j > 0 && base[j].d !== base[j - 1].d);
        const j = pick(js); [alt[j].d, alt[j - 1].d] = [alt[j - 1].d, alt[j].d];
      } else {
        const j = 1 + rnd(k - 1);
        let m;
        do { m = base[j].m + (Math.random() < 0.5 ? -1 : 1) * (s1 + rnd(s2 - s1 + 1)); } while (m === base[j].m);
        alt[j].m = m;
      }
      rounds.push({ base, alt, odd, inst: pick(VOCES), ritmo });
    }
    return { rounds, V, bpm: tier(lv, [96, 100, 104, 108, 112, 116, 120, 124, 126, 128]), items: [] };
  },
  mount(el, s, done) {
    rules(el, '¿Cuál de las versiones suena distinta?', `Todas son iguales menos una, que cambia ${s.rounds.some((r) => r.ritmo) ? 'una nota o el ritmo' : 'una nota'}. Toca un número para volver a escucharlo.`);
    const head = h('div', { class: 'mu-rhead' });
    const row = h('div', { class: 'mu-vers mu-n' + s.V });
    const status = h('div', { class: 'mu-status' }, '');
    const all = roundBtn('Escuchar todas', IC.play);
    const choose = h('button', { class: 'btn main', type: 'button', disabled: true }, 'Enviar');
    let r = 0, sel = -1, right = 0, locked = true;
    const cards = [];
    for (let v = 0; v < s.V; v++) {
      const c = h('button', { class: 'mu-ver', type: 'button', 'aria-label': `Versión ${v + 1}` }, h('b', {}, String(v + 1)), h('span', { class: 'w', html: IC.wave }));
      tap(c, () => { if (locked) return; sel = v; cards.forEach((x, j) => x.classList.toggle('sel', j === v)); choose.disabled = false; playV(v); }, 120);
      cards.push(c); row.append(c);
    }
    const spb = () => 60 / s.bpm;
    const evs = (ph, inst) => { let t = 0; return ph.map((x) => { const e = { inst, m: x.m, t, d: x.d * spb() * 0.95, vel: 0.8 }; t += x.d * spb(); return e; }); };
    const lenOf = (ph) => ph.reduce((a, x) => a + x.d, 0) * spb();
    async function playV(v) {
      S.stopAll(); cards.forEach((c) => c.classList.remove('playing'));
      const R = s.rounds[r];
      cards[v].classList.add('playing'); noteUp(cards[v]);
      const ok = await S.seq(evs(v === R.odd ? R.alt : R.base, R.inst), { lead: 0.05 });
      if (ok) cards[v].classList.remove('playing');
      return ok;
    }
    async function playAll() {
      locked = true; all.disabled = true; status.textContent = 'Escucha…';
      for (let v = 0; v < s.V; v++) {
        const ok = await playV(v);
        if (!ok || !alive(el)) return;
        await sleep(450);
      }
      if (!alive(el)) return;
      locked = false; all.disabled = false; status.textContent = 'Elige una y pulsa «Enviar»';
    }
    function startRound() {
      sel = -1; choose.disabled = true;
      cards.forEach((c) => c.classList.remove('sel', 'ok', 'bad', 'dim', 'playing'));
      head.textContent = `Ronda ${r + 1} de ${s.rounds.length}`;
      playAll();
    }
    tap(all, () => { if (!all.disabled) playAll(); });
    tap(choose, async () => {
      if (locked || sel < 0) return;
      locked = true; choose.disabled = true; S.stopAll();
      const R = s.rounds[r];
      const ok = sel === R.odd;
      if (ok) right++;
      cards.forEach((c, j) => c.classList.add(j === R.odd ? 'ok' : j === sel ? 'bad' : 'dim'));
      if (ok) burst(cards[sel]); else wiggle(cards[sel]);
      pop(cards[R.odd], { to: 1.08, delay: ok ? 0 : 260 });
      status.textContent = ok ? '¡Eso es!' : `Era la ${R.odd + 1}`;
      // Se escuchan juntas la normal y la distinta para comparar
      const nrm = R.odd === 0 ? 1 : 0;
      await sleep(500);
      if (!alive(el)) return;
      await playV(nrm); await sleep(300); if (!alive(el)) return; await playV(R.odd);
      await sleep(500);
      if (!alive(el)) return;
      r++;
      if (r >= s.rounds.length) { done({ score: right / s.rounds.length, text: `Has encontrado la versión distinta ${right} de ${s.rounds.length} veces.` }); return; }
      startRound();
    });
    const game = h('div', { class: 'mu-game' }, head, row, status, h('div', { class: 'grow' }), h('div', { class: 'gbar' }, all, choose));
    el.append(game);
    const prep = [];
    for (const R of s.rounds) for (const x of [...R.base, ...R.alt]) prep.push([R.inst, x.m]);
    startPanel(el, { prep }, startRound, game);
  },
};

export default [eco, escalera, parejasSon, melodia, palmas, distinto];
