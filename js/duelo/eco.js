// Eco de campanas a dos: por turnos, cada uno repite todo el toque, que cada vez es más largo.
// Con una melodía de verdad la app añade la nota siguiente; a gusto de cada uno, la añade quien acaba de repetirlo.
import { h, tap } from '../ui.js';
import { rnd, pick, clamp, shuffle } from '../util.js';
import { pop, wave } from '../anim.js';
import * as S from '../sonido.js';
import { IC, towerOf, toque, ecoTimes, ecoEvents, ecoAll } from '../ex/musica.js';
import { MELODIAS, credit } from '../melodias.js';
import { gbar } from '../botones.js';
import { chance } from './comun.js';

// Afinadas en escala pentatónica: suene lo que suene, queda bien
const NOTES = { 4: [62, 67, 69, 74], 5: [62, 64, 67, 69, 74], 6: [62, 64, 67, 69, 71, 74] };
const SPAN = [4, 5.5, 7.5, 10, 14]; // largo del toque en el que el rival falla la mitad de las veces
const HELP = 2; // veces que cada persona puede volver a escuchar el toque en toda la partida
const START = 3; // campanadas con las que empieza una melodía
const STEP = 0.6;
const veces = (n) => (n === 1 ? 'la campanada' : `las ${n} campanadas`);
// Cuesta recordar los cambios de campana, no las repeticiones
const largo = (chain) => 1 + chain.filter((b, i) => i && b !== chain[i - 1]).length;

// Melodías largas que se pueden tocar con n campanas
function melodias(n) {
  const out = [];
  for (const mel of MELODIAS) for (let k = 19; k >= 9; k--) {
    const t = toque(mel, 0, n, k);
    if (t && t.notes.length >= n - 1 && t.seq.length > START + 5) { out.push({ id: mel.id, notes: t.notes, seq: t.seq, durs: t.durs, sh: t.sh }); break; }
  }
  return shuffle(out);
}

export const eco = {
  sv: 2,
  desc: 'Repite un toque cada vez más largo',
  rival: [
    'Se pierde en cuanto el toque pasa de tres o cuatro campanadas.',
    'Suele aguantar hasta cinco campanadas.',
    'Llega con soltura a seis o siete campanadas.',
    'Solo falla cuando el toque es largo, de nueve o diez.',
    'Casi no se equivoca: para ganarle hay que pasar de doce.',
  ],
  rules: ({ opts }) => [
    ...(opts.toque === 'mel'
      ? ['Suenan las primeras notas de una melodía. Por turnos, cada uno <b>repite todo el toque</b>, en el mismo orden.', 'Cuando sale bien, suena <b>una nota más</b> y le toca a la otra parte.']
      : ['Por turnos, cada uno <b>repite todo el toque</b>, en el mismo orden, y <b>añade una campanada</b> más a su gusto.']),
    'Quien se equivoca pierde la ronda y la otra parte suma <b>1 punto</b>. La siguiente ronda empieza de cero.',
    `Cada persona puede pedir <b>${HELP} veces</b> por partida que el toque suene otra vez.`,
    'Sube el volumen del móvil.',
  ],
  secs: (o) => 40 * o.meta,
  opts: [
    { key: 'toque', title: 'Qué suena', def: 'mel', values: [['mel', 'Una melodía', 'crece nota a nota'], ['libre', 'A vuestro gusto', 'cada uno añade una']] },
    { key: 'meta', title: 'Partida', def: 3, values: [[2, 'Corta', 'a 2 puntos'], [3, 'Normal', 'a 3 puntos'], [5, 'Larga', 'a 5 puntos']] },
    { key: 'n', title: 'Campanas', def: 4, values: [[4, '4'], [5, '5'], [6, '6']] },
  ],
  gen: ({ opts }) => ({ n: opts.n, mels: opts.toque === 'mel' ? melodias(opts.n).slice(0, 12) : null }),
  mount(el, s, g, st0) {
    const st = st0 || { chain: [], help: [HELP, HELP], round: 0 };
    S.begin(); S.screen(true);
    const M = () => (s.mels ? s.mels[st.round % s.mels.length] : null);
    let notes, tower, times;
    const place = h('div', { class: 'du-tower' });
    const dots = h('div', { class: 'mu-count du-dots' });
    const again = h('button', { class: 'btn ghost small mu-again', type: 'button' }, h('span', { class: 'ic', html: IC.again }), h('span', { class: 'tx' }, ''));
    el.append(h('div', { class: 'grow' }), place, dots, h('div', { class: 'grow' }), gbar(again));
    // En cada ronda, las campanas de su melodía
    function setup() {
      notes = M() ? M().notes : NOTES[s.n];
      times = M() ? ecoTimes(M().durs, STEP) : null;
      S.prepare(notes.map((m) => ['campana', m]));
      tower = towerOf(notes, (i) => { if (!g.bot(g.cur)) press(i); });
      place.replaceChildren(tower.el);
    }
    setup();
    let pos = 0, on = false;
    const draw = () => {
      dots.innerHTML = '';
      st.chain.forEach((_, k) => dots.append(h('i', { class: k < pos ? 'on' : '' })));
      if (!M()) dots.append(h('i', { class: 'plus' }, '+'));
      const n = st.help[g.cur];
      again.lastChild.textContent = `Escuchar otra vez (${n})`;
      again.disabled = !on || !n || !st.chain.length || pos > 0;
    };
    const playChain = () => S.seq(ecoEvents(notes, st.chain, times || st.chain.map(() => STEP)), { onNote: (k) => tower.light(st.chain[k], 440) });
    async function press(i) {
      if (!on) return;
      tower.ring(i);
      const p = g.cur;
      if (!M() && pos === st.chain.length) { // la campanada nueva, a gusto de quien juega
        on = false; st.chain.push(i); pos = 0;
        draw(); pop(dots.children[st.chain.length - 1], { to: 1.6 });
        await g.wait(g.bot(p) ? 750 : 620);
        g.next(); return;
      }
      if (i === st.chain[pos]) {
        pos++; draw(); pop(dots.children[pos - 1], { to: 1.5 });
        if (pos < st.chain.length) return;
        if (!g.bot(p)) wave([...dots.children].slice(0, st.chain.length), { up: 5 });
        if (!M()) { if (!g.bot(p)) g.say('¡Bien! Ahora añade una campanada.'); return; }
        on = false; again.disabled = true;
        await g.wait(900);
        if (st.chain.length === M().seq.length) { await whole(); return; }
        // Suena la nota siguiente de la melodía
        const b = M().seq[st.chain.length];
        st.chain.push(b); pos = 0; draw(); pop(dots.children[st.chain.length - 1], { to: 1.6 });
        g.say('Una nota más…'); tower.ring(b);
        await g.wait(950);
        g.next(); return;
      }
      // Fallo: punto para la otra parte y ronda nueva
      on = false; again.disabled = true;
      tower.bells[i].classList.add('bad'); setTimeout(() => tower.bells[i] && tower.bells[i].classList.remove('bad'), 600);
      const o = 1 - p, len = st.chain.length;
      g.add(o, 1, g.card(o));
      const mel = M() && MELODIAS.find((x) => x.id === M().id);
      g.say(`${g.bot(p) ? 'El móvil se ha equivocado' : `<b>${g.name(p)}</b> se ha equivocado`} en la campanada ${pos + 1} de ${len}. Punto ${g.bot(o) ? 'para el móvil' : `para <b>${g.name(o)}</b>`}.${mel ? ` Era ${credit(mel)}.` : ''}`);
      await g.wait(mel ? 3200 : 1900);
      const end = g.P[o].score >= g.opts.meta;
      newRound();
      if (end) { g.finish(); return; }
      g.turn(p); // empieza quien ha perdido la ronda
    }
    const newRound = () => { st.chain = []; st.round++; pos = 0; };
    // Nadie se ha equivocado hasta el final: se oye entera, sin puntos, y se pasa a otra
    async function whole() {
      const m = M(), mel = MELODIAS.find((x) => x.id === m.id), mean = m.durs.reduce((a, x) => a + x, 0) / m.durs.length;
      g.say(`¡Melodía completa! Era ${credit(mel)}. Nadie ha fallado: seguimos con otra.`);
      const ev = ecoAll(m.id, 0, m.sh, STEP * 0.85 / mean, 10);
      await S.seq(ev, { onNote: (k) => tower.light(notes.indexOf(ev[k].m), 320) });
      if (!g.alive()) return;
      await g.wait(500);
      newRound(); g.next();
    }
    tap(again, async () => {
      if (!on || !st.help[g.cur] || pos) return;
      on = false; st.help[g.cur]--; draw();
      await playChain();
      if (!g.alive()) return;
      on = true; draw();
    });
    async function bot() {
      await g.think(0.9);
      const L = st.chain.length;
      const miss = L && chance(1 / (1 + Math.exp((SPAN[g.lv - 1] - largo(st.chain)) / 0.9))) ? clamp(L - 1 - rnd(3), 0, L - 1) : -1;
      on = true;
      const T = times || st.chain.map(() => 0.52);
      for (let k = 0; k < L; k++) {
        if (k === miss) { press(pick(notes.map((_, i) => i).filter((i) => i !== st.chain[k]))); return; }
        press(st.chain[k]);
        if (k < L - 1 || !M()) await g.wait(T[k] * 900);
      }
      if (M()) return;
      await g.wait(260);
      // Su campanada: casi siempre una cercana a la última, para que el toque tenga línea
      const last = L ? st.chain[L - 1] : rnd(notes.length);
      const near = [-2, -1, 1, 2].map((d) => last + d).filter((i) => i >= 0 && i < notes.length);
      press(chance(0.8) ? pick(near) : rnd(notes.length));
    }
    async function turn(i) {
      pos = 0; on = false;
      g.mid(`a ${g.opts.meta}`, 'puntos');
      again.hidden = g.vs && g.bot(i);
      if (M() && !st.chain.length) { // ronda nueva: suenan las primeras notas
        setup();
        st.chain = M().seq.slice(0, START); draw();
        g.say(`Escucha cómo empieza la melodía ${st.round + 1}.`);
        await g.wait(g.vs ? 500 : 1300);
        await playChain();
        if (!g.alive()) return;
        await g.wait(250);
      }
      on = !g.bot(i);
      draw();
      const n = st.chain.length;
      if (M()) g.say(g.bot(i) ? `El móvil repite ${veces(n)}.` : `<b>${g.name(i)}</b>: repite ${veces(n)}.`);
      else g.say(g.bot(i) ? (n ? `El móvil repite ${veces(n)} y añade una.` : 'Empieza el móvil.') : n ? `<b>${g.name(i)}</b>: repite ${veces(n)} y añade una.` : `<b>${g.name(i)}</b>: empieza tú. Toca la campana que quieras.`);
      if (g.bot(i)) bot();
    }
    return { state: () => st, turn };
  },
};
