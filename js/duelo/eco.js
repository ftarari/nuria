// Eco de campanas a dos: cada uno repite todo el toque y le añade una campanada.
import { h, tap } from '../ui.js';
import { rnd, pick, clamp } from '../util.js';
import { pop, wave, noteUp } from '../anim.js';
import * as S from '../sonido.js';
import { BELL, ECO_COL, IC } from '../ex/musica.js';
import { gbar, chance } from './comun.js';

const NOTES = { 4: [60, 64, 67, 72], 5: [60, 62, 64, 67, 69], 6: [60, 62, 64, 67, 69, 72] };
const SPAN = [4, 5.5, 7.5, 10, 14]; // largo del toque en el que el rival falla la mitad de las veces
const HELP = 2; // veces que cada persona puede volver a escuchar el toque en toda la partida
const veces = (n) => (n === 1 ? 'la campanada' : `las ${n} campanadas`);

export const eco = {
  desc: 'Repite el toque y añade una',
  rival: [
    'Se pierde en cuanto el toque pasa de tres o cuatro campanadas.',
    'Suele aguantar hasta cinco campanadas.',
    'Llega con soltura a seis o siete campanadas.',
    'Solo falla cuando el toque es largo, de nueve o diez.',
    'Casi no se equivoca: para ganarle hay que pasar de doce.',
  ],
  rules: () => [
    'Por turnos, cada uno <b>repite todo el toque</b>, en el mismo orden, y <b>añade una campanada</b> más a su gusto.',
    'Quien se equivoca pierde la ronda y la otra parte suma <b>1 punto</b>. La siguiente ronda empieza de cero.',
    `Cada persona puede pedir <b>${HELP} veces</b> por partida que el toque suene otra vez.`,
    'Sube el volumen del móvil.',
  ],
  secs: (o) => 40 * o.meta,
  opts: [
    { key: 'meta', title: 'Partida', def: 3, values: [[2, 'Corta', 'a 2 puntos'], [3, 'Normal', 'a 3 puntos'], [5, 'Larga', 'a 5 puntos']] },
    { key: 'n', title: 'Campanas', def: 4, values: [[4, '4'], [5, '5'], [6, '6']] },
  ],
  gen: ({ opts }) => ({ n: opts.n }),
  mount(el, s, g, st0) {
    const st = st0 || { chain: [], help: [HELP, HELP] };
    const notes = NOTES[s.n];
    S.begin(); S.screen(true); S.prepare(notes.map((m) => ['campana', m]));
    const tower = h('div', { class: 'mu-tower n' + s.n });
    const flash = (b, cls, ms) => { b.classList.add(cls); setTimeout(() => b.classList.remove(cls), ms); };
    const bells = notes.map((m, i) => {
      const b = h('button', { class: 'mu-bell', type: 'button', style: { '--c': ECO_COL[i] }, 'aria-label': `Campana ${i + 1}`, html: BELL });
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); if (!g.bot(g.cur)) press(i); });
      b.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !g.bot(g.cur)) { e.preventDefault(); press(i); } });
      tower.append(b); return b;
    });
    const dots = h('div', { class: 'mu-count du-dots' });
    const again = h('button', { class: 'btn ghost small mu-again', type: 'button' }, h('span', { class: 'ic', html: IC.again }), h('span', { class: 'tx' }, ''));
    el.append(h('div', { class: 'grow' }), tower, dots, h('div', { class: 'grow' }), gbar(again));
    let pos = 0, on = false;
    const ring = (i) => { S.play('campana', notes[i], { vel: 0.8, ring: true }); flash(bells[i], 'on', 420); noteUp(bells[i], ECO_COL[i]); };
    const draw = () => {
      dots.innerHTML = '';
      st.chain.forEach((_, k) => dots.append(h('i', { class: k < pos ? 'on' : '' })));
      dots.append(h('i', { class: 'plus' }, '+'));
      const n = st.help[g.cur];
      again.lastChild.textContent = `Escuchar otra vez (${n})`;
      again.disabled = !on || !n || !st.chain.length || pos > 0;
    };
    async function press(i) {
      if (!on) return;
      ring(i);
      const p = g.cur;
      if (pos === st.chain.length) { // la campanada nueva
        on = false; st.chain.push(i); pos = 0;
        draw(); pop(dots.children[st.chain.length - 1], { to: 1.6 });
        await g.wait(g.bot(p) ? 750 : 620);
        g.next(); return;
      }
      if (i === st.chain[pos]) { pos++; draw(); pop(dots.children[pos - 1], { to: 1.5 }); if (pos === st.chain.length && !g.bot(p)) { wave([...dots.children].slice(0, -1), { up: 5 }); g.say('¡Bien! Ahora añade una campanada.'); } return; }
      // Fallo: punto para la otra parte y ronda nueva
      on = false; again.disabled = true;
      flash(bells[i], 'bad', 600);
      const o = 1 - p, len = st.chain.length;
      g.add(o, 1, g.card(o));
      g.say(`${g.bot(p) ? 'El móvil se ha equivocado' : `<b>${g.name(p)}</b> se ha equivocado`} en la campanada ${pos + 1} de ${len}. Punto ${g.bot(o) ? 'para el móvil' : `para <b>${g.name(o)}</b>`}.`);
      await g.wait(1900);
      st.chain = []; pos = 0;
      if (g.P[o].score >= g.opts.meta) { g.finish(); return; }
      g.turn(p); // empieza quien ha perdido la ronda
    }
    tap(again, async () => {
      if (!on || !st.help[g.cur] || pos) return;
      on = false; st.help[g.cur]--; draw();
      await S.seq(st.chain.map((b, k) => ({ inst: 'campana', m: notes[b], t: k * 0.62, d: 0.62, ring: true, vel: 0.8 })), { onNote: (k) => { flash(bells[st.chain[k]], 'on', 460); noteUp(bells[st.chain[k]], ECO_COL[st.chain[k]]); } });
      if (!g.alive()) return;
      on = true; draw();
    });
    async function bot() {
      await g.think(0.9);
      const L = st.chain.length;
      const miss = L && chance(1 / (1 + Math.exp((SPAN[g.lv - 1] - L) / 0.9))) ? clamp(L - 1 - rnd(3), 0, L - 1) : -1;
      on = true;
      for (let k = 0; k <= L; k++) {
        if (k === miss) { press(pick(notes.map((_, i) => i).filter((i) => i !== st.chain[k]))); return; }
        if (k === L) { await g.wait(260); press(rnd(notes.length)); return; }
        press(st.chain[k]);
        await g.wait(520);
      }
    }
    return {
      state: () => st,
      turn(i) {
        pos = 0; on = !g.bot(i);
        g.mid(`a ${g.opts.meta}`, 'puntos');
        draw();
        again.hidden = g.vs && g.bot(i);
        const n = st.chain.length;
        g.say(g.bot(i) ? (n ? `El móvil repite ${veces(n)} y añade una.` : 'Empieza el móvil.') : n ? `<b>${g.name(i)}</b>: repite ${veces(n)} y añade una.` : `<b>${g.name(i)}</b>: empieza tú. Toca la campana que quieras.`);
        if (g.bot(i)) bot();
      },
    };
  },
};
