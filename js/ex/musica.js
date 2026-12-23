// Familia: juegos de música (con sonido). Se escucha y se compara o se repite:
// nunca hace falta saber música ni adivinar canciones.
import { h, tap, rules } from '../ui.js';
import { gbar, gbtn, borrar } from '../botones.js';
import { tier, shuffle, sample, pick, rnd, clamp, sleep, esc } from '../util.js';
import { orderScore, SHAPES } from './common.js';
import { noteUp, ripple, pop, wave, wiggle, burst, deal, flip as slide, touch as tick } from '../anim.js';
import * as S from '../sonido.js';
import { INSTR, PERC } from '../sintes.js';
import { MELODIAS, parse, notesOnly, phrases, credit } from '../melodias.js';
import { GRABACIONES, grabacion } from '../grabaciones.js';
import { reparte, suya, nombre, fila, cartel } from '../mio-musica.js';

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
export const ECO_COL = ['#0B5D3B', '#1F4E9C', '#B7832A', '#A8443A', '#6B3A63', '#2E7D86', '#6F7F2A', '#59616B'];
const MARKS = ['circle', 'tri', 'square', 'diamond', 'star', 'hex', 'heart'];
const markSvg = (k) => `<svg viewBox="0 0 100 100" class="mk">${SHAPES[MARKS[k % MARKS.length]]}</svg>`;

const alive = (el) => el.isConnected;
const flash = (el, cls = 'on', ms = 380) => { el.classList.add(cls); setTimeout(() => el.classList.remove(cls), ms); };

// Antes de empezar: aviso de volumen y un toque (los navegadores solo dejan sonar tras un toque)
function startPanel(el, { text, label = 'Empezar', prep = [], load = null }, onStart, game) {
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
    if (load) { b.textContent = 'Cargando la música…'; await load(); }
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
// El toque no es al azar: es el comienzo de una melodía de verdad, con una campana por cada nota distinta.
// Frases por las que puede empezar cada melodía, además de la primera
const ECO_FROM = { alegria: [0, 2], cascabeles: [0, 2], nochepaz: [0, 4], habanera: [0, 4], toreador: [0, 4], largo: [0, 2], klinget: [0], vapensiero: [0, 2], addio: [0, 1] };
// Nota de la melodía → nota de campana: se lleva a una altura en la que las campanas suenan claras
const ecoShift = (ms) => { const mid = (Math.min(...ms) + Math.max(...ms)) / 2; return Math.round(70 - mid); };
// Las primeras notas de una melodía que se pueden tocar con N campanas como mucho. cambios: cuántas veces se pasa de una
// campana a otra (repetir la misma no cuesta memoria); mide lo difícil que es recordar el toque
export function toque(mel, from, N, cambios) {
  const ns = notesOnly(phrases(mel).slice(from).flat());
  const set = new Set(), cut = []; // cut: finales posibles, con los cambios que llevan
  let ch = 0;
  for (let i = 0; i < ns.length && i < 20; i++) {
    if (!set.has(ns[i].m) && set.size === N) break;
    set.add(ns[i].m);
    if (i && ns[i].m !== ns[i - 1].m) ch++;
    const nx = ns[i + 1];
    if (nx && nx.m === ns[i].m && nx.ph === ns[i].ph) continue; // no se corta entre dos notas iguales
    cut.push({ n: i + 1, ch, fin: !nx || nx.ph !== ns[i].ph });
  }
  // Mejor acabar donde acaba una frase, si no se aparta mucho de lo pedido
  const best = cut.filter((c) => c.n > 3 && Math.abs(c.ch - cambios) <= 1).sort((x, y) => (y.fin - x.fin) * 2 + Math.abs(x.ch - cambios) - Math.abs(y.ch - cambios))[0];
  if (!best) return null;
  const seg = ns.slice(0, best.n), pitches = [...new Set(seg.map((x) => x.m))].sort((x, y) => x - y);
  if (pitches.length < 3) return null;
  const sh = ecoShift(pitches);
  return { notes: pitches.map((m) => m + sh), seq: seg.map((x) => pitches.indexOf(x.m)), durs: seg.map((x, i) => (ns[i + 1] ? ns[i + 1].t - x.t : x.d)), sh };
}
// Todos los toques que salen con unas condiciones: [{ id, from, ...toque }]
export function toques(N, cambios, minN = 3) {
  const out = [];
  for (const mel of MELODIAS) for (const from of ECO_FROM[mel.id] || [0]) {
    const t = toque(mel, from, N, cambios);
    if (t && t.notes.length >= minN) out.push({ id: mel.id, from, ...t });
  }
  return out;
}
// Lo que dura cada campanada: el ritmo de la melodía, sin notas demasiado cortas ni demasiado largas. step: duración media
export const ecoTimes = (durs, step) => {
  const mean = durs.reduce((a, x) => a + x, 0) / durs.length;
  return durs.map((d) => clamp((d / mean) * step, step * 0.55, step * 1.9));
};
export const ecoEvents = (notes, seq, times) => { let t = 0; return seq.map((b, k) => { const e = { inst: 'campana', m: notes[b], t, d: times[k] + 0.7, vel: 0.8 }; t += times[k]; return e; }); };
// Al completar el toque, la melodía entera (hasta unos quince segundos), con la campana que haya para cada nota
export function ecoAll(id, from, sh, spb, secs = 15) {
  const mel = MELODIAS.find((m) => m.id === id), ph = phrases(mel).slice(from);
  const ns = []; let t0 = null;
  for (const p of ph) { const x = notesOnly(p); if (!x.length) continue; if (t0 == null) t0 = x[0].t; const end = x[x.length - 1]; if (ns.length && (end.t + end.d - t0) * spb > secs) break; ns.push(...x); }
  return ns.map((n) => ({ inst: 'campana', m: n.m + sh, t: (n.t - t0) * spb, d: n.d * spb + 0.6, vel: 0.8 }));
}
const eco = {
  id: 'eco', fam: 'mem', name: 'Eco de campanas', themed: false, game: true, sound: true,
  gen({ lv, recent }) {
    const [N, min] = tier(lv, [[3, 3], [4, 3], [4, 4], [5, 4], [5, 4], [6, 5], [6, 5], [7, 6], [8, 6], [8, 7]]);
    const K = tier(lv, [3, 4, 5, 6, 7, 8, 9, 10, 11, 13]);
    let pool = toques(N, K, min);
    const fresh = pool.filter((x) => !(recent && recent.has('mel-' + x.id)));
    if (fresh.length) pool = fresh;
    if (!pool.length) return null;
    const q = pick(pool), T = q.seq.length;
    // De cuántas en cuántas crece: unas cuatro o cinco rondas, y la última es el toque completo
    const lens = [];
    for (let l = T, by = Math.max(1, Math.round(T / 6)); l >= 2 && lens.length < tier(lv, [3, 3, 4, 4, 4, 4, 5, 5, 5, 5]); l -= by) lens.unshift(l);
    return { mel: q.id, from: q.from, sh: q.sh, n: q.notes.length, notes: q.notes, seq: q.seq, durs: q.durs, lens, step: tier(lv, [0.8, 0.76, 0.72, 0.68, 0.64, 0.6, 0.57, 0.54, 0.52, 0.5]), items: ['mel-' + q.id] };
  },
  mount(el, s, done) {
    const T = s.seq.length;
    rules(el, 'Escucha las campanas y repite el toque', `Cada vez sonará un trozo más largo, hasta ${T} campanadas.`);
    const tower = towerOf(s.notes, (i) => press(i));
    const { bells } = tower;
    const status = h('div', { class: 'mu-status' }, '');
    const dots = h('div', { class: 'mu-count' });
    const again = roundBtn('Escuchar otra vez'); again.hidden = true;
    const times = ecoTimes(s.durs, s.step);
    let r = 0, pos = 0, listening = false, best = 0, retried = false, replays = 0;
    const len = () => s.lens[r];
    const drawDots = () => { dots.innerHTML = ''; for (let k = 0; k < len(); k++) dots.append(h('i', { class: k < pos ? 'on' : '' })); };
    async function playRound() {
      listening = false; again.hidden = true; pos = 0; drawDots();
      status.textContent = 'Escucha…';
      await sleep(450);
      if (!alive(el)) return;
      const ok = await S.seq(ecoEvents(s.notes, s.seq.slice(0, len()), times), { onNote: (k) => tower.light(s.seq[k], times[k] * 750) });
      if (!ok || !alive(el)) return;
      listening = true; status.textContent = 'Ahora tú';
      again.hidden = replays >= 1;
    }
    async function press(i) {
      if (!listening) return;
      tower.ring(i);
      if (i === s.seq[pos]) {
        pos++; drawDots(); pop(dots.children[pos - 1], { to: 1.5 });
        if (pos === len()) {
          listening = false; best = len(); wave(dots.children, { up: 5, delay: 160 });
          if (r === s.lens.length - 1) { status.textContent = '¡Completo!'; wave(bells, { up: 12, delay: 250 }); burst(tower.el, { n: 18, spread: 120, delay: 250 }); await sleep(1100); await playAll(); finish(); return; }
          status.textContent = '¡Bien!'; r++; replays = 0;
          await sleep(1000); if (alive(el)) playRound();
        }
      } else {
        listening = false;
        bells[i].classList.add('bad'); setTimeout(() => bells[i].classList.remove('bad'), 600);
        if (!retried) { retried = true; status.textContent = 'Casi. Escucha otra vez.'; await sleep(1100); if (alive(el)) playRound(); }
        else { status.textContent = ''; await sleep(500); finish(); }
      }
    }
    // El premio: se oye la melodía entera con las campanas
    async function playAll() {
      if (!alive(el)) return;
      status.textContent = 'Y así sigue la melodía…'; again.hidden = true; skip.hidden = false;
      const mean = s.durs.reduce((a, x) => a + x, 0) / s.durs.length;
      const ev = ecoAll(s.mel, s.from, s.sh, s.step / mean);
      await S.prepare(ev.map((e) => ['campana', e.m]));
      if (!alive(el)) return;
      await S.seq(ev, { onNote: (k) => tower.light(s.notes.indexOf(ev[k].m), 320) });
    }
    tap(again, () => { if (!listening) return; replays++; playRound(); });
    const skip = h('button', { class: 'btn ghost small mu-again', type: 'button', hidden: true }, 'Ver el resultado');
    tap(skip, () => { S.stopAll(); finish(); });
    let over = false;
    function finish() {
      if (over || !alive(el)) return;
      over = true;
      const mel = MELODIAS.find((m) => m.id === s.mel);
      const score = best === T ? (retried ? 0.85 : 1) : Math.min(0.8, 0.9 * best / T);
      done({ score, text: `${best === T ? `Has repetido las ${T} campanadas${retried ? ' (con un segundo intento)' : ''}.` : best ? `Has llegado a repetir ${best} campanadas seguidas de ${T}.` : 'Esta vez no ha salido. Prueba otra vez con calma.'}<br><br>Era ${credit(mel)}. ${mel.info}` });
    }
    const game = h('div', { class: 'mu-game' }, h('div', { class: 'grow' }), tower.el, dots, status, h('div', { class: 'grow' }), again, skip);
    el.append(game);
    startPanel(el, { prep: s.notes.map((m) => ['campana', m]) }, playRound, game);
  },
};
// La torre: una campana por nota, de la más grave (y más grande) a la más aguda
export function towerOf(notes, onPress) {
  const tower = h('div', { class: 'mu-tower n' + notes.length });
  const lo = notes[0], hi = notes[notes.length - 1];
  const bells = notes.map((m, i) => {
    const b = h('button', { class: 'mu-bell', type: 'button', style: { '--c': ECO_COL[i], '--z': (1 - 0.3 * (m - lo) / Math.max(7, hi - lo)).toFixed(3) }, 'aria-label': `Campana ${i + 1}`, html: BELL });
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); onPress(i); });
    b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPress(i); } });
    tower.append(b); return b;
  });
  const light = (i, ms = 420) => { if (i < 0) return; flash(bells[i], 'on', ms); noteUp(bells[i], ECO_COL[i]); };
  return { el: tower, bells, light, ring: (i) => { S.play('campana', notes[i], { vel: 0.8, dur: 1.5 }); light(i); } };
}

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
    const listen = gbtn('Escuchar', () => playMine(), 'ghost', 'escuchar');
    const check = h('button', { class: 'btn small main', type: 'button', disabled: true }, 'Enviar');
    const hist = []; // campanas colocadas, de la primera a la última
    // Vuelven a la bandeja las colocadas a partir de la número k
    const takeBack = (k) => {
      const out = locked ? [] : hist.splice(k); if (!out.length) return;
      S.stopAll(); tick();
      slide(out.map((b) => bells[b]), () => out.forEach((b) => { where[b] = -1; tray.children[s.tray.indexOf(b)].append(bells[b]); }), { ms: 280 });
      sel = -1; bells.forEach((b) => b.classList.remove('sel')); full();
    };
    const full = () => { slots.forEach((sl, x) => sl.classList.toggle('full', where.includes(x))); check.disabled = where.some((w) => w < 0); };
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
          else { where[occupant] = -1; hist.splice(hist.indexOf(occupant), 1); tray.children[s.tray.indexOf(occupant)].append(bells[occupant]); }
        }
        where[b] = j; slots[j].append(bells[b]);
        if (hist.includes(b)) hist.splice(hist.indexOf(b), 1);
        hist.push(b);
      }, { ms: 280 });
      bells[sel].classList.remove('sel'); sel = -1;
      full();
    }
    async function playMine() {
      if (locked) return;
      S.stopAll();
      const order = slots.map((_, j) => where.indexOf(j)).filter((b) => b >= 0);
      if (!order.length) { ring(s.tray[0]); return; }
      await S.seq(order.map((b, x) => ({ inst: 'campanilla', m: s.notes[b], t: x * 0.6, d: 0.6, ring: true })), { onNote: (x) => { flash(bells[order[x]], 'on', 450); noteUp(bells[order[x]], 'var(--gold)'); } });
    }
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
    const game = h('div', { class: 'mu-game' }, tray, ladder, ends, h('div', { class: 'grow' }), gbar(borrar(() => takeBack(-1), () => takeBack(0)), listen, check));
    el.append(game);
    startPanel(el, { prep: s.notes.map((m) => ['campanilla', m]) }, () => {}, game);
  },
};

// ---------- 3. Parejas de sonidos (memoria) ----------
// Cada pareja es un fragmento de una grabación real de ópera o de zarzuela (ver grabaciones.js).
// Con el nivel hay más parejas y, sobre todo, se parecen más entre sí: al principio cada una es de un tipo
// (un tenor, un coro, una banda…); al final son todas tenores, o todas orquestas.
const GRUPO = { tenor: 'hombre', barítono: 'hombre', bajo: 'hombre', soprano: 'mujer', mezzo: 'mujer', contralto: 'mujer', dúo: 'juntos', conjunto: 'juntos', coro: 'juntos', orquesta: 'orquesta', banda: 'orquesta' };
const GRAVES = (g) => g.tipo === 'barítono' || g.tipo === 'bajo';
// En los últimos niveles, todas las parejas salen de uno de estos montones
const PARECIDAS = [(g) => g.tipo === 'tenor', GRAVES, (g) => GRUPO[g.tipo] === 'mujer', (g) => GRUPO[g.tipo] === 'juntos', (g) => GRUPO[g.tipo] === 'orquesta'];
// Por nivel: [parejas, de cada grupo como mucho, grupos distintos]
export const PAREJAS = [[3, 1, 4], [4, 1, 4], [4, 2, 4], [5, 2, 4], [5, 2, 3], [6, 3, 3], [6, 3, 2], [7, 4, 2], [7, 7, 1], [8, 8, 1]];
// Las que mejor suenan salen más a menudo. De zarzuela solo hay discos antiguos: su peso hace que salgan una o dos por partida
const PESO = { 1: 1, 2: 3, 3: 6 }, peso = (g) => (g.gen === 'z' ? 2 : PESO[g.cal]);
const alAzar = (l) => l.map((g) => [Math.random() ** (1 / peso(g)), g]).sort((a, b) => b[0] - a[0]).map((x) => x[1]);
let ultimas = []; // las de la partida anterior no se repiten
export function elegirMusica([p, max, grupos]) {
  const bolsa = GRABACIONES.filter((g) => !ultimas.includes(g.id));
  // Un solo fragmento de cada obra, para que no haya cuatro cartas con el mismo nombre
  const una = (l) => { const v = new Set(); return alAzar(l).filter((g) => !v.has(g.obra) && v.add(g.obra)); };
  let sel = null;
  for (let a = 0; a < 200; a++) {
    if (grupos === 1) {
      const pool = una(bolsa.filter(pick(PARECIDAS)));
      if (pool.length < p) continue;
      sel = pool.slice(0, p);
    } else {
      const gs = sample(['hombre', 'mujer', 'juntos', 'orquesta'], grupos), n = {};
      sel = [];
      for (const g of una(bolsa)) { const k = GRUPO[g.tipo]; if (sel.length < p && gs.includes(k) && (n[k] || 0) < max) { n[k] = (n[k] || 0) + 1; sel.push(g); } }
      if (sel.length < p) continue;
    }
    // Que haya de las dos cosas: ópera y zarzuela
    const z = sel.filter((g) => g.gen === 'z').length;
    if (a > 60 || (z && z < p)) break;
  }
  if (!sel || sel.length < p) return null;
  ultimas = sel.map((g) => g.id);
  return sel.map((g) => ({ clip: g.id }));
}
// Sin conexión suenan las grabaciones que ya estén guardadas en el móvil y, si no llegan, instrumentos
const SUPLENTES = ['piano', 'violin', 'campana', 'guitarra', 'flauta', 'trompeta', 'marimba', 'organo', 'arpa', 'clarinete', 'xilofono', 'campanilla'];
// Prepara la música de una partida. Devuelve cuántas parejas se han quedado en instrumento
export async function cargarMusica(toks) {
  const ids = () => toks.filter((t) => t.clip).map((t) => t.clip);
  let mal = await S.prepareClips(ids());
  if (mal.length) {
    const otras = shuffle(await S.savedClips(GRABACIONES.map((g) => g.id).filter((id) => !ids().includes(id))));
    toks.forEach((t, k) => { if (mal.includes(t.clip) && otras.length) toks[k] = { clip: otras.pop() }; });
    mal = await S.prepareClips(ids());
    toks.forEach((t, k) => { if (mal.includes(t.clip)) toks[k] = { inst: SUPLENTES[k % SUPLENTES.length] }; });
  } else S.saveClips(GRABACIONES.map((g) => g.id));
  for (const t of toks) if (t.inst) await S.prepare(tokenEvents(t).map((e) => [e.inst, e.m]));
  return mal.length;
}
export function tokenEvents(tok) {
  if (PERC[tok.inst]) return [0, 0.22, 0.44].map((t, i) => ({ inst: tok.inst, m: null, t, d: 0.3, vel: i === 2 ? 0.9 : 0.75, ring: true }));
  const mel = tok.notes || [60, 64, 67];
  const st = tok.notes ? 0.3 : 0.22;
  return mel.map((m, i) => ({ inst: tok.inst, m, t: i * st, d: i === mel.length - 1 ? 0.7 : st, vel: 0.8 }));
}
// Suena la carta. Promesa: true si llega al final
export const sonar = (tok) => (tok.clip ? S.clip(tok.clip) : S.seq(tokenEvents(tok), { lead: 0.04 }));
// Lo que se lee en la carta encontrada y debajo del tablero
export const tokenLabel = (tok) => (suya(tok) ? nombre(tok.clip) : tok.clip ? grabacion[tok.clip].obra.replace('Lammermoor', 'Lammer\u00admoor') : (INSTR[tok.inst] || PERC[tok.inst]).name);
export const tokenTitle = (tok) => { if (suya(tok)) return `<b>${esc(nombre(tok.clip))}</b>`; if (!tok.clip) return tokenLabel(tok); const g = grabacion[tok.clip]; return g.titulo ? `<b>${g.titulo}</b>, de ${g.obra}` : `<b>${g.obra}</b>, de ${g.autor}`; };
const parejasSon = {
  id: 'parejas_son', fam: 'mem', name: 'Parejas de sonidos', themed: 'elegida', game: true, sound: true, mioSon: 3,
  sirve: (C, t) => t === 'mio', // la única temática que se puede elegir son sus canciones
  gen({ lv, theme }) {
    const toks = reparte(PAREJAS[lv - 1], theme, elegirMusica);
    if (!toks) return null;
    return { toks, cards: shuffle([...toks.keys(), ...toks.keys()]), pairs: toks.length, items: [] };
  },
  mount(el, s, done) {
    rules(el, 'Encuentra las parejas de sonidos', 'Toca dos cartas para escucharlas. Si suena la misma música, son pareja.');
    const n = s.cards.length, c = n <= 6 ? 3 : 4;
    const g = h('div', { class: 'cards mu-cards n' + n, style: { gridTemplateColumns: `repeat(${c},minmax(0,1fr))` } });
    const status = h('p', { class: 'mu-status mu-st2', 'aria-live': 'polite' });
    const say = (t) => { status.innerHTML = t; };
    let open = [], found = 0, tries = 0, turno = 0, over = false;
    const els = s.cards.map((t, i) => {
      const card = h('button', { class: 'mcard mu-sc', type: 'button', 'aria-label': 'Carta ' + (i + 1) },
        h('div', { class: 'in' }, h('div', { class: 'f', html: IC.note }), h('div', { class: 'b' }, h('span', { class: 'w', html: IC.wave }), h('span', { class: 'lab' }, ''))));
      tap(card, () => flip(i), 120);
      g.append(card); return card;
    });
    const play = (i) => {
      S.stopAll(); els.forEach((e) => e.classList.remove('playing'));
      els[i].classList.add('playing'); noteUp(els[i], 'var(--gold)');
      return sonar(s.toks[s.cards[i]]).then((ok) => { if (ok) els[i].classList.remove('playing'); return ok; });
    };
    const cerrar = () => { for (const x of open) els[x].classList.remove('up'); open = []; };
    // No hace falta esperar a que acabe la música: se puede tocar otra carta en cuanto se quiera
    async function flip(i) {
      if (over) return;
      if (els[i].classList.contains('found')) { if (open.length !== 1) { cerrar(); turno++; play(i); say(tokenTitle(s.toks[s.cards[i]])); } return; }
      if (open.length === 1 && open[0] === i) { play(i); return; } // la misma carta: se oye otra vez
      if (open.length === 2) cerrar();
      const yo = ++turno;
      els[i].classList.add('up'); open.push(i);
      const sound = play(i);
      if (open.length === 1) { say('Ahora busca la que suena igual.'); return; }
      tries++;
      const [a, b] = open;
      if (s.cards[a] === s.cards[b]) {
        open = []; found++;
        for (const x of [a, b]) els[x].classList.add('found');
        if (found === s.pairs) over = true;
        await sleep(900); // que dé tiempo a reconocerla
        if (!alive(el)) return;
        const tok = s.toks[s.cards[a]];
        for (const x of [a, b]) { els[x].querySelector('.lab').textContent = tokenLabel(tok); pop(els[x], { to: 1.09 }); burst(els[x], { n: 8 }); }
        if (turno === yo) say('¡Pareja! ' + tokenTitle(tok));
        if (over) { wave(els, { step: 35, delay: 200 }); await Promise.race([sound, sleep(3500)]); if (alive(el)) programa(); }
        return;
      }
      await sleep(900);
      if (!alive(el) || turno !== yo) return;
      say('No son iguales. Toca otra carta.');
      const ok = await sound;
      if (!alive(el) || turno !== yo || !ok) return;
      await sleep(500);
      if (!alive(el) || turno !== yo) return;
      wiggle(els[a], 4); wiggle(els[b], 4); cerrar(); say('Toca una carta.');
    }
    // Al acabar, el programa de mano: qué se ha escuchado, y se puede volver a oír
    function programa() {
      S.stopAll();
      // Con memoria perfecta hacen falta más intentos que parejas: ese margen no resta
      const extra = Math.max(0, tries - Math.round(s.pairs * 1.5));
      const res = () => { S.stopAll(); done({ score: Math.max(0.3, 1 - extra / (s.pairs * 2.5)), text: `Lo has conseguido en ${tries} intentos con ${s.pairs} parejas.` }); };
      const discos = s.toks.filter((t) => t.clip).map((t) => { if (suya(t)) return fila(t.clip); const d = grabacion[t.clip]; return { id: d.id, t: d.titulo || d.obra, s: `${d.titulo ? d.obra + ', de ' : 'De '}${d.autor}. ${d.quien}, ${d.anyo}` }; });
      if (!discos.length) { res(); return; }
      let cur = null;
      const rows = discos.map((d) => {
        const r = h('button', { class: 'mu-disco', type: 'button' }, h('span', { class: 'ic', html: IC.play }), h('span', {}, h('b', {}, d.t), h('small', {}, d.s)));
        tap(r, () => {
          S.stopAll(); if (cur) cur.classList.remove('on');
          if (cur === r) { cur = null; return; }
          cur = r; r.classList.add('on');
          S.clip(d.id).then((ok) => { if (ok && cur === r) { r.classList.remove('on'); cur = null; } });
        }, 200);
        return r;
      });
      const fin = h('button', { class: 'btn', type: 'button' }, 'Ver el resultado');
      tap(fin, res);
      const box = h('div', { class: 'mu-game mu-prog n' + rows.length }, h('p', { class: 'mu-rhead' }, 'Lo que has escuchado'), ...rows, s.toks.every((t) => !t.clip || suya(t)) ? null : h('p', { class: 'mu-cred' }, 'De dónde sale cada una: Ajustes, Créditos'), h('div', { class: 'grow' }), fin);
      game.replaceWith(box);
      deal(rows, { step: 40 });
    }
    const game = h('div', { class: 'mu-game' }, h('div', { class: 'grow' }), g, status, h('div', { class: 'grow' }));
    el.append(game);
    say('Toca una carta.');
    startPanel(el, { text: `${cartel(s.toks)} Sube el volumen del móvil.`, load: async () => { if (await cargarMusica(s.toks)) say('Sin conexión: esta vez suenan instrumentos.'); } }, () => {}, game);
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
    let pool = MELODIAS.filter((m) => !m.eco && m.d <= maxD && m.d >= minD);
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
    const again = gbtn('Escuchar otra vez', () => { if (heard) listen(); }, 'ghost', 'escuchar');
    // Un ritmo a medias no se puede retomar: aquí «Borrar» quita siempre el intento entero
    const wipe = () => { if (!listening) return; taps = []; drawCount(); drawUser([]); };
    const redo = borrar(wipe, wipe);
    const nextB = h('button', { class: 'btn mt', type: 'button', hidden: true }, 'Siguiente ritmo');
    const tools = h('div', { class: 'gbar mu-tools' }, redo, again);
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
    head.textContent = `Ritmo 1 de ${s.rounds.length}`;
    const game = h('div', { class: 'mu-game' }, head, viz, status, pad, count, tools, nextB);
    game.classList.add('mu-fill');
    el.append(game);
    drawTarget(s.show !== 'nunca'); drawCount();
    startPanel(el, { prep: [['palmas', null], ['cajon2', null]] }, listen, game);
  },
};

// ---------- 6. ¿Cuál suena distinto? (atención) ----------
// Varias versiones de un trozo de melodía. Todas dicen lo mismo menos una, que cambia en un solo punto. El cambio no se nota
// por sí solo: la nota nueva es de la misma tonalidad y queda bien, así que hay que comparar. Al subir de nivel, cada versión
// la toca un instrumento distinto y en un tono distinto: lo que hay que reconocer es la melodía, no el sonido.
const VOCES = ['piano', 'marimba', 'flauta', 'guitarra', 'arpa', 'clarinete', 'violin', 'organo', 'trompeta'];
// k: notas · V: versiones · paso: grados de la escala que se mueve la nota · linea: la melodía sube y baja igual que antes ·
// inst: cada versión con su instrumento · tono: hasta cuántos semitonos se mueve cada versión · donde: después hay que decir en
// qué nota cambia · ritmo: probabilidad de que cambie el ritmo y no una nota · oir: veces que se puede volver a escuchar una versión
export const DISTINTO = [
  { R: 3, V: 3, k: 5, paso: [3, 4], linea: false },
  { R: 3, V: 3, k: 6, paso: [2, 3], linea: false },
  { R: 3, V: 3, k: 6, paso: [2, 2], linea: false, inst: true },
  { R: 3, V: 3, k: 7, paso: [1, 2], linea: false, inst: true, donde: true },
  { R: 3, V: 4, k: 7, paso: [1, 2], linea: false, inst: true, donde: true, ritmo: 0.2 },
  { R: 3, V: 4, k: 8, paso: [2, 2], linea: false, inst: true, tono: 3, donde: true, ritmo: 0.2 },
  { R: 3, V: 4, k: 8, paso: [1, 2], linea: true, inst: true, tono: 4, donde: true, ritmo: 0.25 },
  { R: 3, V: 4, k: 9, paso: [1, 1], linea: true, inst: true, tono: 5, donde: true, ritmo: 0.25, oir: 6 },
  { R: 3, V: 5, k: 10, paso: [1, 1], linea: true, inst: true, tono: 6, donde: true, ritmo: 0.3, oir: 5 },
  { R: 3, V: 5, k: 12, paso: [1, 1], linea: true, inst: true, tono: 6, donde: true, ritmo: 0.3, oir: 4 },
];
// La escala de una melodía: la tonalidad que mejor encaja con lo que dura cada nota (perfiles de Krumhansl y Kessler)
const MAYOR = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88], MENOR = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];
export function escala(ns) {
  const w = new Array(12).fill(0);
  for (const n of ns) w[n.m % 12] += n.d;
  const mean = (a) => a.reduce((x, y) => x + y, 0) / 12, mw = mean(w);
  let best = null;
  for (const [prof, set] of [[MAYOR, [0, 2, 4, 5, 7, 9, 11]], [MENOR, [0, 2, 3, 5, 7, 8, 11]]]) {
    const mp = mean(prof);
    for (let t = 0; t < 12; t++) {
      let num = 0, a = 0, b = 0;
      for (let i = 0; i < 12; i++) { const x = w[(i + t) % 12] - mw, y = prof[i] - mp; num += x * y; a += x * x; b += y * y; }
      const r = num / Math.sqrt(a * b || 1);
      if (!best || r > best.r) best = { r, set: new Set(set.map((i) => (i + t) % 12)) };
    }
  }
  return best.set;
}
// Un trozo de k notas que empieza al principio de una frase, en una altura cómoda
function trozo(k) {
  for (let a = 0; a < 80; a++) {
    const mel = pick(MELODIAS.filter((m) => !m.eco));
    const ph = phrases(mel).map(notesOnly), ns = ph.slice(rnd(ph.length)).flat();
    if (ns.length < k) continue;
    const seg = ns.slice(0, k).map((n) => ({ m: n.m, d: clamp(n.d, 0.5, 1.5) }));
    const lo = Math.min(...seg.map((x) => x.m)), hi = Math.max(...seg.map((x) => x.m));
    if (hi - lo > 14 || new Set(seg.map((x) => x.m)).size < 3) continue;
    const sh = 12 * Math.round((70 - (lo + hi) / 2) / 12);
    return { id: mel.id, set: new Set([...escala(notesOnly(parse(mel)))].map((p) => p)), seg: seg.map((x) => ({ m: x.m + sh, d: x.d })) };
  }
  return null;
}
const sgn = Math.sign;
// La versión distinta: { alt, at } con el cambio en la nota at
export function cambio(seg, set, D) {
  const k = seg.length;
  if (Math.random() < (D.ritmo || 0)) {
    // Dos notas seguidas de distinta duración, al revés: larga-corta en vez de corta-larga
    const js = seg.map((_, j) => j).filter((j) => j > 0 && j < k - 1 && Math.max(seg[j].d, seg[j - 1].d) >= 1.5 * Math.min(seg[j].d, seg[j - 1].d));
    if (js.length) { const j = pick(js), alt = seg.map((x) => ({ ...x })); [alt[j].d, alt[j - 1].d] = [alt[j - 1].d, alt[j].d]; return { alt, at: j - 1, ritmo: true }; }
  }
  const inScale = (m) => set.has(((m % 12) + 12) % 12);
  const move = (m, st) => { let x = m; for (let i = 0; i < Math.abs(st); ) { x += sgn(st); if (inScale(x)) i++; } return x; };
  const lo = Math.min(...seg.map((x) => x.m)), hi = Math.max(...seg.map((x) => x.m));
  const opts = [];
  for (let j = 1; j < k; j++) {
    if (!inScale(seg[j].m)) continue; // una nota de adorno alterada se notaría demasiado al quitarla
    for (let st = D.paso[0]; st <= D.paso[1]; st++) for (const dir of [-1, 1]) {
      const m = move(seg[j].m, dir * st), p = seg[j - 1].m, q = j < k - 1 ? seg[j + 1].m : null;
      if (Math.abs(m - p) > 12 || (q != null && Math.abs(m - q) > 12)) continue;
      const same = sgn(m - p) === sgn(seg[j].m - p) && (q == null || sgn(q - m) === sgn(q - seg[j].m));
      if (D.linea && !same) continue;
      // En los niveles altos tampoco se toca la nota más llamativa: ni la más aguda, ni la más grave, ni la última
      if (D.linea && (j === k - 1 || seg[j].m === hi || seg[j].m === lo || m > hi || m < lo)) continue;
      opts.push({ j, m });
    }
  }
  if (!opts.length) return null;
  const o = pick(opts), alt = seg.map((x) => ({ ...x }));
  alt[o.j].m = o.m;
  return { alt, at: o.j, ritmo: false };
}
const distinto = {
  id: 'distinto', fam: 'razon', name: '¿Cuál suena distinto?', themed: false, game: true, sound: true,
  gen({ lv }) {
    const D = DISTINTO[clamp(Math.round(lv), 1, 10) - 1];
    const rounds = [], used = new Set();
    for (let a = 0; rounds.length < D.R && a < 200; a++) {
      const t = trozo(D.k);
      if (!t || used.has(t.id)) continue;
      const c = cambio(t.seg, t.set, D);
      if (!c) continue;
      used.add(t.id);
      const one = pick(VOCES), insts = D.inst ? sample(VOCES, D.V) : new Array(D.V).fill(one);
      // Cada versión en su tono, sin repetir
      const tonos = D.tono ? sample(Array.from({ length: 2 * D.tono + 1 }, (_, i) => i - D.tono), D.V) : new Array(D.V).fill(0);
      rounds.push({ base: t.seg, alt: c.alt, at: c.at, ritmo: c.ritmo, odd: rnd(D.V), insts, tonos });
    }
    if (rounds.length < D.R) return null;
    return { rounds, V: D.V, k: D.k, donde: !!D.donde, tono: !!D.tono, oir: D.oir || 0, bpm: tier(lv, [100, 104, 108, 112, 114, 116, 118, 120, 122, 126]), items: [] };
  },
  mount(el, s, done) {
    rules(el, '¿Cuál de las versiones suena distinta?', `Todas tocan la misma melodía menos una, que cambia ${s.rounds.some((r) => r.ritmo) ? 'una nota o el ritmo' : 'una nota'}.`);
    const head = h('div', { class: 'mu-rhead' });
    const row = h('div', { class: 'mu-vers mu-n' + s.V });
    const notes = h('div', { class: 'mu-notas', style: { '--c': s.k > 7 ? Math.ceil(s.k / 2) : s.k } });
    const status = h('div', { class: 'mu-status mu-two' }, '');
    const all = gbtn('Escuchar todas', () => playAll(), 'ghost', 'escuchar');
    const choose = h('button', { class: 'btn main', type: 'button', disabled: true }, 'Enviar');
    // fase: 'oir' (suenan todas) · 'cual' (elegir versión) · 'donde' (elegir nota) · 'fin' (se enseña la solución)
    let r = 0, sel = -1, nota = -1, fase = 'oir', left = 0, pts = 0, right = 0, exact = 0;
    const R = () => s.rounds[r];
    const cards = Array.from({ length: s.V }, (_, v) => {
      const c = h('button', { class: 'mu-ver', type: 'button', 'aria-label': `Versión ${v + 1}` }, h('b', {}, String(v + 1)), h('span', { class: 'w', html: IC.wave }));
      tap(c, () => tapV(v), 120);
      row.append(c); return c;
    });
    const beads = s.donde ? Array.from({ length: s.k }, (_, j) => {
      const b = h('button', { class: 'mu-nota', type: 'button', disabled: true, 'aria-label': `Nota ${j + 1}` }, String(j + 1));
      tap(b, () => { if (fase !== 'donde') return; nota = j; beads.forEach((x, i) => x.classList.toggle('sel', i === j)); choose.disabled = false; }, 60);
      notes.append(b); return b;
    }) : [];
    const spb = 60 / s.bpm;
    const evs = (v) => { let t = 0; const q = R(); return (v === q.odd ? q.alt : q.base).map((x) => { const e = { inst: q.insts[v], m: x.m + q.tonos[v], t, d: x.d * spb * 0.95, vel: 0.8 }; t += x.d * spb; return e; }); };
    const quedan = (n) => (n === 0 ? 'Ya no quedan escuchas.' : n === 1 ? 'Te queda 1 escucha.' : `Te quedan ${n} escuchas.`);
    const say = () => {
      const t = fase === 'donde' ? '¿En qué nota cambia?' : '¿Cuál es la distinta?';
      status.textContent = `${t} ${s.oir ? quedan(left) : fase === 'donde' ? 'Toca su número.' : 'Toca una para volver a oírla.'}`;
      all.disabled = fase !== 'cual' || (!!s.oir && left < s.V);
    };
    let turn = 0; // cambia con cada escucha: la anterior deja de mandar sobre la pantalla
    async function playV(v) {
      const me = ++turn;
      S.stopAll(); cards.forEach((c) => c.classList.remove('playing')); beads.forEach((b) => b.classList.remove('on'));
      cards[v].classList.add('playing'); noteUp(cards[v]);
      const ok = await S.seq(evs(v), { lead: 0.05, onNote: (j, e) => { if (beads[j]) flash(beads[j], 'on', Math.max(140, e.d * 900)); } });
      if (me === turn) cards[v].classList.remove('playing');
      return ok;
    }
    function tapV(v) {
      if (fase !== 'cual' && fase !== 'donde') return;
      if (fase === 'cual') { sel = v; cards.forEach((x, j) => x.classList.toggle('sel', j === v)); choose.disabled = false; }
      if (s.oir && !left) { wiggle(cards[v], 3); return; }
      if (s.oir) left--;
      say(); playV(v);
    }
    async function playAll(first = false) {
      if (!first) { if (fase !== 'cual') return; if (s.oir) left -= s.V; }
      const back = fase; fase = 'oir'; all.disabled = true; choose.disabled = true; status.textContent = 'Escucha…';
      for (let v = 0; v < s.V; v++) {
        const ok = await playV(v);
        if (!ok || !alive(el)) return;
        await sleep(420);
      }
      if (!alive(el)) return;
      fase = first ? 'cual' : back; choose.disabled = sel < 0; say();
    }
    // Las notas de una ronda; las de la siguiente se van preparando mientras se escucha la actual
    const prepOf = (i) => (s.rounds[i] ? s.rounds[i].insts.flatMap((inst, v) => (v === s.rounds[i].odd ? s.rounds[i].alt : s.rounds[i].base).map((x) => [inst, x.m + s.rounds[i].tonos[v]])) : []);
    function startRound() {
      sel = nota = -1; fase = 'oir'; S.prepare(prepOf(r + 1)); left = s.oir; choose.disabled = true;
      cards.forEach((c) => c.classList.remove('sel', 'ok', 'bad', 'dim', 'playing'));
      beads.forEach((b) => { b.disabled = true; b.classList.remove('sel', 'ok', 'bad', 'on'); });
      notes.classList.remove('live');
      head.textContent = `Ronda ${r + 1} de ${s.rounds.length}`;
      playAll(true);
    }
    // Se oyen seguidas una de las normales y la distinta, para comparar
    async function compare() {
      await sleep(500); if (!alive(el)) return false;
      if (!await playV(R().odd === 0 ? 1 : 0) || !alive(el)) return false;
      await sleep(320); if (!alive(el)) return false;
      return await playV(R().odd) && alive(el);
    }
    tap(choose, async () => {
      if (choose.disabled) return;
      if (fase === 'cual') {
        choose.disabled = all.disabled = true; S.stopAll(); fase = 'fin';
        const ok = sel === R().odd;
        cards.forEach((c, j) => { c.classList.remove('sel', 'playing'); c.classList.add(j === R().odd ? 'ok' : j === sel ? 'bad' : 'dim'); });
        if (ok) { right++; pts += s.donde ? 0.6 : 1; burst(cards[sel]); } else wiggle(cards[sel]);
        pop(cards[R().odd], { to: 1.08, delay: ok ? 0 : 260 });
        status.textContent = ok ? '¡Eso es!' : `Era la ${R().odd + 1}.`;
        if (ok && s.donde) {
          // Segunda parte: el sitio exacto
          status.textContent = '¡Eso es! Compáralas otra vez: ¿en qué nota cambia?';
          if (!await compare()) return;
          fase = 'donde'; left = s.oir ? 3 : 0; notes.classList.add('live'); beads.forEach((b) => { b.disabled = false; }); wave(beads, { up: 6, step: 30 }); say();
          return;
        }
        if (beads.length) solve();
        if (!await compare()) return;
        await next();
        return;
      }
      if (fase !== 'donde' || nota < 0) return;
      fase = 'fin'; choose.disabled = true; S.stopAll();
      const at = R().at, d = R().ritmo && nota === at + 1 ? 0 : Math.abs(nota - at);
      pts += d === 0 ? 0.4 : d === 1 ? 0.2 : 0;
      if (d === 0) { exact++; burst(beads[nota]); } else wiggle(beads[nota], 4);
      status.textContent = d === 0 ? '¡Exacto!' : d === 1 ? `Muy cerca: era la ${at + 1}.` : `Era la nota ${at + 1}.`;
      solve(d ? nota : -1);
      if (d && !await compare()) return;
      await next();
    });
    const solve = (mal = -1) => { notes.classList.remove('live'); beads.forEach((b, j) => { b.disabled = true; b.classList.remove('sel'); b.classList.toggle('ok', j === R().at || (R().ritmo && j === R().at + 1)); b.classList.toggle('bad', j === mal); }); };
    async function next() {
      await sleep(900);
      if (!alive(el)) return;
      r++;
      if (r < s.rounds.length) { startRound(); return; }
      const n = s.rounds.length;
      done({ score: Math.min(1, pts / n), text: `Has encontrado la versión distinta ${right} de ${n} veces${s.donde && right ? `, y ${exact === right ? (right === 1 ? 'también la nota exacta' : 'siempre la nota exacta') : `la nota exacta en ${exact} de ellas`}` : ''}.` });
    }
    const game = h('div', { class: 'mu-game' }, h('div', { class: 'grow' }), head, row, s.donde ? notes : null, status, h('div', { class: 'grow' }), h('div', { class: 'gbar' }, all, choose));
    el.append(game);
    startPanel(el, { prep: prepOf(0) }, startRound, game);
  },
};

export default [eco, escalera, parejasSon, melodia, palmas, distinto];
