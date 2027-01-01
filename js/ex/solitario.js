// Solitario: el clásico de siete columnas, con baraja francesa. Se comprueba al repartir que la partida tiene solución.
import { h, toast, rules } from '../ui.js';
import { gbar, gbtn, terminar } from '../botones.js';
import { shuffle } from '../util.js';
import { escalera, peldano } from '../niveles.js';
import { still, burst, wave, wiggle, touch } from '../anim.js';

const S = ['picas', 'corazones', 'tréboles', 'diamantes'], ROJO = [0, 1, 0, 1];
const R = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const NOMBRE = ['as', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'jota', 'reina', 'rey'];
// Carta: número de 0 a 51, palo × 13 + valor
const suit = (c) => Math.floor(c / 13), rank = (c) => c % 13, red = (c) => ROJO[suit(c)];
const fits = (c, on) => red(c) !== red(on) && rank(c) === rank(on) - 1;

// ---------- Estado y jugadas ----------
// cols: siete columnas, { d: tapadas, u: descubiertas } · stock: mazo (se saca del final) · waste: descubiertas del mazo · f: hasta qué valor va cada palo
const copy = (s) => ({ cols: s.cols.map((x) => ({ d: x.d.slice(), u: x.u.slice() })), stock: s.stock.slice(), waste: s.waste.slice(), f: s.f.slice() });
export function deal0(deck, from) {
  const d = deck.slice(), cols = [];
  for (let i = 0; i < 7; i++) { const x = d.splice(0, i + 1); cols.push({ u: [x.pop()], d: x }); }
  return { cols, stock: d, waste: [], f: S.map(() => from) };
}
const flipCol = (x) => { if (!x.u.length && x.d.length) x.u.push(x.d.pop()); };
const up = (s, c) => s.f[suit(c)] === rank(c);
const won = (s) => s.f.every((x) => x === 13);
// Se puede subir sin que luego haga falta abajo
const safe = (s, c) => rank(c) <= 1 || S.every((_, k) => ROJO[k] === red(c) || s.f[k] >= rank(c));

// Partidas de prueba para saber si un reparto sale: juega con sentido y algo de azar
function playout(s0, draw) {
  const s = copy(s0);
  let idle = 0;
  for (let n = 0; n < 400; n++) {
    if (won(s)) return true;
    let moved = false;
    // Subir lo que se pueda (lo que no estorba, siempre; lo demás, casi siempre)
    for (const x of s.cols) while (x.u.length && up(s, x.u[x.u.length - 1]) && (safe(s, x.u[x.u.length - 1]) || Math.random() < 0.8)) { s.f[suit(x.u.pop())]++; flipCol(x); moved = true; }
    // Mover una columna descubierta entera encima de otra: destapa carta o deja hueco para un rey
    const opts = [];
    s.cols.forEach((x, i) => {
      if (!x.u.length) return;
      const c = x.u[0];
      s.cols.forEach((y, j) => { if (i === j) return; if (y.u.length ? fits(c, y.u[y.u.length - 1]) : rank(c) === 12 && x.d.length) if (x.d.length || rank(c) !== 12) opts.push([x.d.length * 2 + Math.random() * 3, x, y]); });
    });
    if (opts.length) { opts.sort((a, b) => b[0] - a[0]); const [, x, y] = opts[0]; if (x.d.length || Math.random() < 0.4) { y.u.push(...x.u.splice(0)); flipCol(x); moved = true; } }
    if (moved) { idle = 0; continue; }
    // Del mazo
    if (!s.waste.length || idle || Math.random() < 0.1) {
      if (!s.stock.length) { if (!s.waste.length) { if (idle++ > 2) return false; continue; } s.stock = s.waste.reverse(); s.waste = []; if (idle++ > 3) return false; }
      for (let k = 0; k < draw && s.stock.length; k++) s.waste.push(s.stock.pop());
    }
    const c = s.waste[s.waste.length - 1];
    if (c == null) continue;
    if (up(s, c) && (safe(s, c) || Math.random() < 0.85)) { s.f[suit(c)]++; s.waste.pop(); idle = 0; continue; }
    const to = s.cols.filter((y) => (y.u.length ? fits(c, y.u[y.u.length - 1]) : rank(c) === 12));
    if (to.length && Math.random() < 0.88) { to[Math.floor(Math.random() * to.length)].u.push(c); s.waste.pop(); idle = 0; continue; }
    // Nada con esta carta: sacar otra
    if (s.stock.length) { for (let k = 0; k < draw && s.stock.length; k++) s.waste.push(s.stock.pop()); idle += 0.02; } else { s.stock = s.waste.reverse(); s.waste = []; if (++idle > 3) return false; }
  }
  return won(s);
}
// De cada n partidas de prueba, qué parte sale
function ease(s, draw, n) { let w = 0; for (let i = 0; i < n; i++) if (playout(s, draw)) w++; return w / n; }
// Cartas que se sacan cada vez y lo fácil que tiene que ser el reparto (parte de las partidas de prueba que salen)
// r: cartas que da el mazo cada vez · s: de cada cien partidas jugadas con sentido y algo de azar, cuántas salen con ese reparto
export const NIVELES = escalera({ r: 1, s: 88 }, `
  s-3 s-3 s-3 s-3 s-4    s-4 s-5 s-4 s-5 s-4       s-3 s-3 s-3 s-3 s-3    s-4 s-4 s-3 s-4 s-3    s-2 s-2 s-2 s-2 r=3,s=67
  s-5 s-5 s-5 s-5 s-5    s-3 s-3 s-3 s-3 s-3       s-3 s-3 s-3 s-3 s-2    s-2 s-2 s-2 s- s-      s- s- s- s-`);
export const nivelSol = (lv) => { const { r, s } = peldano(lv, NIVELES), x = s / 100; return { draw: r, min: x * 0.8, max: x * 1.2 + 0.03 }; };

// ---------- Dibujo de las cartas ----------
const PALO = [
  '<path d="M50 6C62 30 90 42 90 64c0 13-10 21-21 21-7 0-12-3-15-7 1 8 4 13 9 17H37c5-4 8-9 9-17-3 4-8 7-15 7-11 0-21-8-21-21C10 42 38 30 50 6z"/>',
  '<path d="M50 92C40 76 8 58 8 33 8 19 18 10 30 10c9 0 16 5 20 13 4-8 11-13 20-13 12 0 22 9 22 23 0 25-32 43-42 59z"/>',
  '<path d="M50 6a21 21 0 0 1 19 30 21 21 0 1 1-14 34c1 11 3 18 9 24H36c6-6 8-13 9-24a21 21 0 1 1-14-34A21 21 0 0 1 50 6z"/>',
  '<path d="M50 4C58 22 72 38 86 50 72 62 58 78 50 96 42 78 28 62 14 50 28 38 42 22 50 4z"/>',
];
export const paloSvg = (k, cls = '') => `<svg class="${cls}" viewBox="0 0 100 100" fill="currentColor" aria-hidden="true">${PALO[k]}</svg>`;
// Figuras: busto con la ropa del color del palo. Jota con gorra y pluma, reina con diadema y clavel, rey con corona y barba
const face = (y = 40) => `<path d="M36 ${y - 12}h28v16a14 14 0 0 1-28 0z" fill="#F7D7B8"/><circle cx="44" cy="${y - 2}" r="2.3" fill="#2A2C36"/><circle cx="56" cy="${y - 2}" r="2.3" fill="#2A2C36"/>`;
const body = (a, b, extra = '') => `<path d="M8 100c0-26 16-40 42-40s42 14 42 40z" fill="${a}"/><path d="M50 60c26 0 42 14 42 40H50z" fill="${b}"/><path d="M36 61l14 20 14-20 4 2-18 28L32 63z" fill="#F3C75F"/>${extra}`;
const FIG = [
  (a, b) => body(a, b) + `<path d="M31 30c-3 14-1 24 5 26l3-28zM69 30c3 14 1 24-5 26l-3-28z" fill="#B0702F"/>` + face(38) + `<path d="M46 45q4 3 8 0" stroke="#A8443A" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M26 28c0-16 12-21 26-21 14 0 23 7 24 19-14-4-34-4-50 2z" fill="${a}"/><path d="M26 28c16-6 36-6 50-2l-1 6c-16-4-32-4-48 1z" fill="#F3C75F"/><path d="M70 16C76 4 88 2 94 6 90 16 82 22 72 22z" fill="#fff" stroke="${b}" stroke-width="2"/>`,
  (a, b) => `<path d="M26 34C24 12 76 12 74 34c4 18 6 30 0 38H26c-6-8-4-20 0-38z" fill="#5A3218"/>` + body(a, b) + face(40) + `<path d="M34 34c4-8 28-8 32 0l1-10c-6-10-28-10-34 0z" fill="#5A3218"/><path d="M45 47q5 5 10 0-5-2-10 0z" fill="#C2382E"/><path d="M28 20l6-14 8 9 8-13 8 13 8-9 6 14c-12-5-32-5-44 0z" fill="#F0BE45"/><circle cx="50" cy="13" r="3.4" fill="#C2382E"/><g fill="#E0457B"><circle cx="73" cy="34" r="5"/><circle cx="79" cy="39" r="5"/><circle cx="72" cy="42" r="5"/></g><circle cx="75" cy="38" r="3" fill="#F8C7D8"/>`,
  (a, b) => body(a, b) + `<path d="M31 30c-4 12-3 22 2 30h34c5-8 6-18 2-30z" fill="#8793A1"/>` + face(36) + `<path d="M34 38c4 4 10 3 16 1 6 2 12 3 16-1 3 18-4 32-16 34-12-2-19-16-16-34z" fill="#CBD3DB"/><path d="M45 46q5 3 10 0" stroke="#A8443A" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M26 28V6l12 10L50 2l12 14L74 6v22c-14-4-34-4-48 0z" fill="#F0BE45"/><path d="M26 28c14-4 34-4 48 0v-6c-14-4-34-4-48 0z" fill="#D2952A"/><circle cx="50" cy="21" r="3.4" fill="#C2382E"/><circle cx="37" cy="22" r="2.6" fill="#2F74B5"/><circle cx="63" cy="22" r="2.6" fill="#2F74B5"/>`,
];
const TELA = [['#2C3E6B', '#1F2C50'], ['#C94A40', '#A5342B']];
function naipe(c) {
  const k = suit(c), r = rank(c);
  return h('div', { class: 'naipe' + (red(c) ? ' rojo' : ''), 'aria-label': `${NOMBRE[r]} de ${S[k]}` },
    h('div', { class: 'cara' + (r > 9 ? ' fig' : ''), html: `<b>${R[r]}</b>${paloSvg(k, 'pq')}${r > 9 ? `<svg class="gr" viewBox="0 0 100 100" aria-hidden="true">${FIG[r - 10](...TELA[red(c)])}</svg>` : paloSvg(k, 'gr')}` }), h('div', { class: 'dorso' }));
}

export const solitario = {
  id: 'solitario', fam: 'razon', name: 'Solitario', themed: false, long: true, corto: true, cabe: 24,
  gen({ lv, mode }) {
    const N = nivelSol(lv), from = mode === 'mission' ? 4 : 0; // en la misión, con las cuatro primeras de cada palo ya subidas
    const cards = Array.from({ length: 52 }, (_, i) => i).filter((c) => rank(c) >= from), t0 = Date.now();
    let best = null, far = 9;
    while (Date.now() - t0 < 450) {
      const deck = shuffle(cards), s = deal0(deck, from);
      let e = ease(s, N.draw, 12);
      if (e >= N.min - 0.15 && e <= N.max + 0.15) e = (e * 12 + ease(s, N.draw, 48) * 48) / 60;
      if (!e) continue; // sin saber si sale, no se usa
      const d = e < N.min ? N.min - e : e > N.max ? e - N.max : 0;
      if (d < far) { far = d; best = deck; }
      if (!d) break;
    }
    return best && { deck: best, from, draw: N.draw, items: [] };
  },
  mount(el, s, done) {
    rules(el, 'Sube las cartas a sus cuatro montones, del as al rey', '');
    let st = deal0(s.deck, s.from), past = [], hints = 0, undos = 0, ended = false, auto = false, drag = null, L = null;
    const total = s.deck.length, home = () => st.f.reduce((a, x) => a + x, 0) - 4 * s.from;
    const table = h('div', { class: 'kl' });
    const holes = [...'mwffff'].map((x, i) => { const e = h('div', { class: 'hueco ' + (x === 'm' ? 'mazo' : x === 'w' ? 'nada' : ''), html: x === 'f' ? paloSvg(i - 2) : x === 'm' ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12a7 7 0 1 1-2.2-5.1"/><path d="M19.500 3.500v4.500h-4.500"/></svg>' : '' }); table.append(e); return e; });
    const pits = Array.from({ length: 7 }, () => { const e = h('div', { class: 'hueco col' }); table.append(e); return e; });
    const els = {}; s.deck.forEach((c) => { els[c] = naipe(c); table.append(els[c]); });
    // Las ya subidas al empezar (misión)
    const pre = []; for (let k = 0; k < 4; k++) if (s.from) { const e = naipe(k * 13 + s.from - 1); e.classList.add('vista', 'fija'); table.append(e); pre.push(e); }
    const rest = h('span'), info = h('div', { class: 'count' }, rest);

    // ---------- Colocación ----------
    const measure = () => {
      const W = table.clientWidth, H = table.clientHeight; if (!W || !H) return;
      const gap = Math.max(3, W * 0.012), w = Math.min((W - 6 * gap) / 7, H * 0.17), hh = w * 1.42, x0 = (W - 7 * w - 6 * gap) / 2;
      L = { W, H, gap, w, hh, x: (i) => x0 + i * (w + gap), top: hh + Math.max(8, hh * 0.16) };
      table.style.setProperty('--w', w + 'px');
    };
    const at = (e, x, y, z) => { e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; e.style.zIndex = z; };
    function layout() {
      if (!L) return;
      holes.forEach((e, i) => at(e, L.x(i < 2 ? i : i + 1), 0, 0)); pits.forEach((e, i) => at(e, L.x(i), L.top, 0));
      const show = (c, x, y, z, vista) => { const e = els[c]; e.classList.toggle('vista', vista); e.classList.remove('tapa', 'hondo'); at(e, x, y, z); };
      st.stock.forEach((c, i) => show(c, L.x(0) - Math.min(i, 3) * 0.6, -Math.min(i, 3) * 0.6, 1 + i, false)); st.stock.slice(0, -2).forEach((c) => els[c].classList.add('hondo'));
      const fan = s.draw === 3 ? Math.min(3, st.waste.length) : 1, n = st.waste.length;
      st.waste.forEach((c, i) => { const k = Math.max(0, i - (n - fan)); show(c, L.x(1) + k * (L.w + L.gap) * 0.42, 0, 60 + i, true); if (i < n - 3) els[c].classList.add('hondo'); });
      for (let k = 0; k < 4; k++) for (let r = s.from; r < st.f[k]; r++) show(k * 13 + r, L.x(3 + k), 0, 1 + r, true), els[k * 13 + r].classList.toggle('hondo', r < st.f[k] - 2);
      pre.forEach((e, k) => at(e, L.x(3 + k), 0, 1));
      st.cols.forEach((x, i) => {
        let a = L.hh * 0.16, b = L.hh * 0.42; const room = L.H - L.top - L.hh - 2, need = x.d.length * a + Math.max(0, x.u.length - 1) * b;
        if (need > room) { const f = room / need; a *= f; b *= f; }
        x.d.forEach((c, k) => show(c, L.x(i), L.top + k * a, 100 + k, false));
        x.u.forEach((c, k) => { show(c, L.x(i), L.top + x.d.length * a + k * b, 100 + x.d.length + k, true); els[c].classList.toggle('tapa', k < x.u.length - 1); });
        x.y = L.top + x.d.length * a + Math.max(0, x.u.length - 1) * b;
      });
      const left = total - home(); rest.textContent = left ? `Quedan ${left} cartas por subir` : '';
      undoBtn.disabled = !past.length;
      holes[0].classList.toggle('fin', !st.stock.length && !st.waste.length);
    }
    // ---------- Jugadas ----------
    const where = (c) => {
      if (st.waste[st.waste.length - 1] === c) return { t: 'w' };
      if (st.stock[st.stock.length - 1] === c) return { t: 's' };
      const k = suit(c); if (st.f[k] - 1 === rank(c) && rank(c) >= s.from) return { t: 'f', k };
      for (let i = 0; i < 7; i++) { const k2 = st.cols[i].u.indexOf(c); if (k2 >= 0) return { t: 'c', i, k: k2 }; }
      return null;
    };
    const runOf = (w, c) => (w.t === 'c' ? st.cols[w.i].u.slice(w.k) : [c]);
    const canUp = (w, c) => w.t !== 'f' && runOf(w, c).length === 1 && up(st, c);
    const canCol = (w, c, j) => !(w.t === 'c' && w.i === j) && (st.cols[j].u.length ? fits(c, st.cols[j].u[st.cols[j].u.length - 1]) : !st.cols[j].d.length && rank(c) === 12);
    const save = () => { past.push(JSON.stringify(st)); if (past.length > 400) past.shift(); unhint(); };
    function take(w, c) { if (w.t === 'w') return [st.waste.pop()]; if (w.t === 'f') { st.f[w.k]--; return [c]; } const x = st.cols[w.i], r = x.u.splice(w.k); flipCol(x); return r; }
    const lift = (l) => l.forEach((c, i) => { const e = els[c]; e.classList.add('vuela'); e.style.setProperty('--z', i); setTimeout(() => e.classList.remove('vuela'), 260); });
    function toUp(c) { const w = where(c); save(); take(w, c); st.f[suit(c)]++; lift([c]); layout(); after(); if (!still()) setTimeout(() => burst(els[c], { n: 6, spread: 26 }), 200); }
    function toCol(c, j) { const w = where(c); save(); const r = take(w, c); st.cols[j].u.push(...r); lift(r); layout(); after(); }
    function drawCards() {
      if (ended || auto) return;
      if (!st.stock.length && !st.waste.length) return;
      save(); touch();
      if (!st.stock.length) { st.stock = st.waste.reverse(); st.waste = []; } else for (let k = 0; k < s.draw && st.stock.length; k++) st.waste.push(st.stock.pop());
      layout(); after();
    }
    function after() {
      if (won(st)) { finish(); return; }
      // Todo a la vista y sin mazo: lo que queda sale solo
      if (!auto && !st.stock.length && !st.waste.length && st.cols.every((x) => !x.d.length)) { auto = true; undoBtn.disabled = true; setTimeout(autoUp, 350); return; }
      if (!st.stock.length && !auto && !useful()) toast('No veo más jugadas útiles. Puedes deshacer o terminar.', 3200);
    }
    function autoUp() {
      if (ended) return;
      const c = st.cols.map((x) => x.u[x.u.length - 1]).find((x) => x != null && up(st, x));
      if (c == null) { auto = false; layout(); return; }
      const x = st.cols[where(c).i]; x.u.pop(); st.f[suit(c)]++; lift([c]); layout();
      if (won(st)) finish(); else setTimeout(autoUp, still() ? 60 : 110);
    }
    function finish() {
      if (ended) return; ended = true;
      const tops = S.map((_, k) => els[k * 13 + 12]); setTimeout(() => { wave(tops, { step: 90, up: 14 }); tops.forEach((e, i) => burst(e, { n: 14, spread: 80, delay: i * 90 })); }, 260);
      setTimeout(() => done({ score: Math.max(0.6, 1 - 0.03 * hints - 0.01 * Math.max(0, undos - 3)), text: '¡Solitario resuelto!' }), 1300);
    }
    // Un toque: la carta va a su mejor sitio. Primero a los montones; si no, a otra columna
    function send(c) {
      const w = where(c); if (!w || ended || auto) return;
      if (w.t === 's') { drawCards(); return; }
      if (canUp(w, c)) { toUp(c); return; }
      const js = [0, 1, 2, 3, 4, 5, 6].filter((j) => canCol(w, c, j) && (st.cols[j].u.length || w.t !== 'c' || w.k || st.cols[w.i].d.length));
      if (js.length) { toCol(c, js.sort((a, b) => st.cols[b].d.length - st.cols[a].d.length)[0]); return; }
      if (w.t === 'f') return;
      runOf(w, c).forEach((x) => wiggle(els[x], 3));
    }
    // ---------- Arrastrar ----------
    const cardAt = (e) => { const n = e.target.closest && e.target.closest('.naipe:not(.fija)'); return n ? +Object.keys(els).find((c) => els[c] === n) : null; };
    table.addEventListener('pointerdown', (e) => {
      if (ended || auto || drag || e.button > 0) return;
      if (e.target.closest('.mazo')) { drag = { mazo: true, id: e.pointerId }; return; }
      const c = cardAt(e); if (c == null) return;
      const w = where(c); if (!w) { const i = st.cols.findIndex((x) => x.d.includes(c)); drag = { nada: true, id: e.pointerId, i }; return; }
      drag = { id: e.pointerId, c, w, x: e.clientX, y: e.clientY, on: false, run: w.t === 's' ? [] : runOf(w, c) };
      try { table.setPointerCapture(e.pointerId); } catch (err) { /* sin captura */ }
    });
    table.addEventListener('pointermove', (e) => {
      if (!drag || drag.id !== e.pointerId || !drag.run || !drag.run.length) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.on) { if (Math.hypot(dx, dy) < 8) return; drag.on = true; drag.from = drag.run.map((c) => { const m = els[c].style.transform.match(/-?[\d.]+/g).map(Number); return [m[0], m[1]]; }); drag.run.forEach((c, i) => { els[c].classList.add('lleva'); els[c].style.zIndex = 900 + i; }); unhint(); }
      drag.run.forEach((c, i) => { els[c].style.transform = `translate(${drag.from[i][0] + dx}px,${drag.from[i][1] + dy}px)`; });
      drag.dx = dx; drag.dy = dy;
      const t = target(); [...holes, ...pits, ...Object.values(els)].forEach((n) => n.classList.remove('aqui')); if (t) t.e.classList.add('aqui');
    });
    // Sitio válido que más cubre la carta que se lleva
    function target() {
      const { w, c } = drag, x = drag.from[0][0] + drag.dx, y = drag.from[0][1] + drag.dy, out = [];
      const over = (tx, ty, th) => Math.max(0, Math.min(x, tx) + L.w - Math.max(x, tx)) * Math.max(0, Math.min(y + L.hh, ty + th) - Math.max(y, ty));
      if (canUp(w, c)) { const k = suit(c); let a = 0; for (let i = 0; i < 4; i++) a = Math.max(a, over(L.x(3 + i), 0, L.hh)); out.push([a, { up: true, e: st.f[k] > s.from ? els[k * 13 + st.f[k] - 1] : holes[2 + k] }]); }
      for (let j = 0; j < 7; j++) if (canCol(w, c, j)) { const u = st.cols[j].u; out.push([over(L.x(j), L.top, Math.max(L.hh, L.H - L.top)), { j, e: u.length ? els[u[u.length - 1]] : pits[j] }]); }
      const b = out.sort((p, q) => q[0] - p[0])[0];
      return b && b[0] > L.w * L.hh * 0.12 ? b[1] : null;
    }
    const drop = (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      const d = drag;
      const t = d.on && e.type === 'pointerup' ? target() : null; drag = null;
      [...holes, ...pits, ...Object.values(els)].forEach((n) => n.classList.remove('aqui'));
      if (d.on) { d.run.forEach((c) => els[c].classList.remove('lleva')); if (t && t.up) { touch(); toUp(d.c); } else if (t) { touch(); toCol(d.c, t.j); } else { lift(d.run); layout(); } return; }
      if (e.type !== 'pointerup') return;
      if (d.mazo) drawCards(); else if (d.c != null) send(d.c);
    };
    table.addEventListener('pointerup', drop); table.addEventListener('pointercancel', drop);
    // ---------- Pista ----------
    const unhint = () => table.querySelectorAll('.pista').forEach((x) => x.classList.remove('pista', 'dest'));
    // Jugada que hace avanzar: [carta, destino] o 'mazo'. deep: mirar también lo que saldrá del mazo
    function useful() {
      const tops = [...st.cols.map((x) => x.u[x.u.length - 1]), st.waste[st.waste.length - 1]].filter((c) => c != null);
      const u = tops.find((c) => up(st, c)); if (u != null) return [u, st.f[suit(u)] > s.from ? els[suit(u) * 13 + st.f[suit(u)] - 1] : holes[2 + suit(u)]];
      const dest = (w, c) => [0, 1, 2, 3, 4, 5, 6].find((j) => canCol(w, c, j));
      const endOf = (j) => (st.cols[j].u.length ? els[st.cols[j].u[st.cols[j].u.length - 1]] : pits[j]);
      const byDown = [...st.cols.keys()].filter((i) => st.cols[i].u.length).sort((a, b) => st.cols[b].d.length - st.cols[a].d.length);
      for (const i of byDown) { const c = st.cols[i].u[0]; if (!st.cols[i].d.length && rank(c) === 12) continue; const j = dest({ t: 'c', i, k: 0 }, c); if (j != null && (st.cols[i].d.length || (tops.concat(st.stock, st.waste).some((x) => rank(x) === 12)))) return [c, endOf(j)]; }
      const w = st.waste[st.waste.length - 1]; if (w != null) { const j = dest({ t: 'w' }, w); if (j != null) return [w, endOf(j)]; }
      // Mover parte de una columna para poder subir la carta de debajo
      for (const i of byDown) for (let k = 1; k < st.cols[i].u.length; k++) if (up(st, st.cols[i].u[k - 1])) { const j = dest({ t: 'c', i, k }, st.cols[i].u[k]); if (j != null) return [st.cols[i].u[k], endOf(j)]; }
      // Lo que se puede alcanzar pasando el mazo entero
      const seen = []; let a = st.stock.slice(), b = st.waste.slice();
      for (let v = 0; v < 2; v++) { while (a.length) { for (let k = 0; k < s.draw && a.length; k++) b.push(a.pop()); seen.push(b[b.length - 1]); } a = b.reverse(); b = []; }
      return seen.some((c) => up(st, c) || dest({ t: 'w' }, c) != null) ? 'mazo' : null;
    }
    const hint = () => {
      if (ended || auto) return;
      const m = useful(); unhint();
      if (!m) { toast('No encuentro ninguna jugada útil. Prueba a deshacer.'); return; }
      hints++;
      if (m === 'mazo') { const e = st.stock.length ? els[st.stock[st.stock.length - 1]] : holes[0]; e.classList.add('pista'); return; }
      const w = where(m[0]); runOf(w, m[0]).forEach((c) => els[c].classList.add('pista')); m[1].classList.add('pista', 'dest');
    };
    const undoBtn = gbtn('Deshacer', () => { if (ended || auto || !past.length) return; undos++; unhint(); st = JSON.parse(past.pop()); layout(); }, 'ghost', 'deshacer');
    const give = () => { if (ended) return; ended = true; const n = home(); done({ score: 0.8 * n / total, text: `Has subido ${n} de ${total} cartas.` }); };
    el.append(info, h('div', { class: 'tapete kmat' }, table), gbar(undoBtn, gbtn('Pista', hint, 'ghost', 'pista'), terminar(give)));
    // Reparto: todas salen del mazo
    table.classList.add('quieta');
    const start = () => {
      measure(); if (!L) { requestAnimationFrame(start); return; }
      s.deck.forEach((c, i) => at(els[c], L.x(0), 0, 52 - i));
      void table.offsetWidth; table.classList.remove('quieta');
      if (still()) { layout(); return; }
      const order = []; for (let k = 0; k < 7; k++) for (let i = k; i < 7; i++) order.push(k < i ? st.cols[i].d[k] : st.cols[i].u[0]);
      order.forEach((c, i) => { els[c].style.transitionDelay = i * 22 + 'ms'; }); layout();
      setTimeout(() => order.forEach((c) => { els[c].style.transitionDelay = ''; }), 1000);
    };
    requestAnimationFrame(start);
    if (typeof ResizeObserver !== 'undefined') { const ro = new ResizeObserver(() => { if (!table.isConnected) { ro.disconnect(); return; } const w = L && L.W, hh = L && L.H; if (w === table.clientWidth && hh === table.clientHeight) return; measure(); if (w && !drag) { table.classList.add('quieta'); layout(); void table.offsetWidth; table.classList.remove('quieta'); } }); ro.observe(table); }
  },
};
