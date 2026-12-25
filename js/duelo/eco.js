// Eco de campanas entre varios: por turnos, cada uno repite todo el toque, que cada vez es más largo.
// Con una melodía de verdad la app añade la nota siguiente; a gusto de cada uno, la añade quien acaba de repetirlo.
import { h, tap } from '../ui.js';
import { rnd, pick, clamp, shuffle } from '../util.js';
import { pop, wave } from '../anim.js';
import * as S from '../sonido.js';
import { IC, towerOf, toque, ecoTimes, ecoEvents, ecoAll } from '../ex/musica.js';
import { MELODIAS, credit } from '../melodias.js';
import { gbar } from '../botones.js';
import { chance, SITIOS, copia, nuevo, sigue, turno, jugadas, fin, marco, suyo, dura } from './comun.js';

// Afinadas en escala pentatónica: suene lo que suene, queda bien
const NOTES = { 4: [62, 67, 69, 74], 5: [62, 64, 67, 69, 74], 6: [62, 64, 67, 69, 71, 74] };
const SPAN = [4, 5.5, 7.5, 10, 14]; // largo del toque en el que un vecino falla la mitad de las veces
const HELP = 2; // veces que cada persona puede volver a escuchar el toque en toda la partida
const START = 3; // campanadas con las que empieza una melodía
const STEP = 0.6;
const CAMPANA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4a5.500 5.500 0 0 0-5.500 5.500V14L4.500 17h15l-2-3V9.500A5.500 5.500 0 0 0 12 4zM10.300 20a2 2 0 0 0 3.400 0"/></svg>';
const veces = (n) => (n === 1 ? 'la campanada' : `las ${n} campanadas`);
// Cuesta recordar los cambios de campana, no las repeticiones
const largo = (chain) => 1 + chain.filter((b, i) => i && b !== chain[i - 1]).length;

// ---------------- Reglas ----------------
// Jugadas: { s: campanas tocadas, hasta el fallo si lo hay, c: veces que se ha vuelto a escuchar }. A gusto de cada uno, la última es la que añade
// e.last: { i, k: en qué campanada ha fallado, de cuántas (n) y en qué ronda (r) } · { i, mas: la que se añade } · { i, toda: ronda de la melodía completada }
const mel = (e, r = e.round) => (e.mels ? e.mels[r % e.mels.length] : null);
const empezada = (e) => (e.mels ? mel(e).seq.slice(0, START) : []);
export const reglas = {
  id: 'eco', sv: 3, turno, jugadas, fin,
  crea({ n, opts }) { const e = nuevo(n, opts, { meta: opts.meta, mels: opts.s.mels, campanas: opts.n, round: 0, help: Array(n).fill(HELP), last: null }); e.chain = empezada(e); return e; },
  aplica(e0, j) {
    const L = e0.chain.length, k = e0.fin || !j.s ? -1 : j.s.findIndex((x, q) => q < L && x !== e0.chain[q]);
    if (e0.fin || !j.s || j.s.length !== (k >= 0 ? k + 1 : e0.mels ? L : L + 1)) return null;
    const e = copia(e0), i = e.t, ronda = () => { e.round++; e.chain = empezada(e); };
    e.help[i] = Math.max(0, e.help[i] - (j.c || 0));
    if (k >= 0) { // un punto para cada uno de los demás, y empieza la ronda quien ha perdido la anterior
      e.last = { i, k, n: L, r: e.round }; for (const x of e.j) if (x !== i) e.pts[x]++;
      if (e.j.some((x) => e.pts[x] >= e.meta)) { e.fin = true; return e; }
      ronda(); return e;
    }
    if (!e.mels) { e.chain = j.s.slice(); e.last = { i, mas: j.s[L] }; }
    else if (L === mel(e).seq.length) { e.last = { i, toda: e.round }; ronda(); }
    else { const b = mel(e).seq[L]; e.chain.push(b); e.last = { i, mas: b }; }
    e.t = sigue(e); return e;
  },
};

// Melodías largas que se pueden tocar con n campanas
function melodias(n) {
  const out = [], tres = (x) => Math.round(x * 1000) / 1000;
  for (const m of MELODIAS) for (let k = 19; k >= 9; k--) {
    const t = toque(m, 0, n, k);
    if (t && t.notes.length >= n - 1 && t.seq.length > START + 5) { out.push({ id: m.id, notes: t.notes, seq: t.seq, durs: t.durs.map(tres), sh: t.sh }); break; }
  }
  return shuffle(out);
}

export const eco = {
  reglas: { ...reglas, piensa(e, lv) {
    const L = e.chain.length, n = e.mels ? mel(e).notes.length : e.campanas;
    if (L && chance(1 / (1 + Math.exp((SPAN[lv - 1] - largo(e.chain)) / 0.9)))) { const k = clamp(L - 1 - rnd(3), 0, L - 1); return { s: [...e.chain.slice(0, k), pick([...Array(n).keys()].filter((i) => i !== e.chain[k]))] }; }
    if (e.mels) return { s: e.chain.slice() };
    // Su campanada: casi siempre una cercana a la última, para que el toque tenga línea
    const last = L ? e.chain[L - 1] : rnd(n), near = [-2, -1, 1, 2].map((d) => last + d).filter((i) => i >= 0 && i < n);
    return { s: [...e.chain, chance(0.8) ? pick(near) : rnd(n)] };
  } },
  sitios: SITIOS, calma: 1.6,
  rival: [
    'Se pierde en cuanto el toque pasa de tres o cuatro campanadas.',
    'Suele aguantar hasta cinco campanadas.',
    'Llega con soltura a seis o siete campanadas.',
    'Solo falla cuando el toque es largo, de nueve o diez.',
    'Casi no se equivoca: para ganarle hay que pasar de doce.',
  ],
  como: ({ opts, juegan }) => [
    ...(opts.toque === 'mel'
      ? ['Suenan las primeras notas de una melodía. Por turnos, cada uno <b>repite todo el toque</b>, en el mismo orden.', 'Cuando sale bien, suena <b>una nota más</b> y le toca al siguiente.']
      : ['Por turnos, cada uno <b>repite todo el toque</b>, en el mismo orden, y <b>añade una campanada</b> más a su gusto.']),
    `Quien se equivoca pierde la ronda y ${juegan.length > 2 ? 'los demás suman' : 'el otro suma'} <b>1 punto</b>. La siguiente ronda empieza de cero.`,
    `Cada persona puede pedir <b>${HELP} veces</b> por partida que el toque suene otra vez.`,
    'Sube el volumen.',
  ],
  segundos: ({ opts, juegan }) => dura(40 * opts.meta, juegan),
  opciones: [
    { key: 'toque', titulo: 'Qué suena', def: 'mel', valores: [['mel', 'Una melodía', 'crece nota a nota'], ['libre', 'A vuestro gusto', 'cada uno añade una']] },
    { key: 'meta', titulo: 'Partida', def: 3, valores: [[2, 'Corta', 'a 2 puntos'], [3, 'Normal', 'a 3 puntos'], [5, 'Larga', 'a 5 puntos']] },
    { key: 'n', titulo: 'Campanas', def: 4, fila: CAMPANA, valores: [[4, '4'], [5, '5'], [6, '6']] },
  ],
  tengo: () => (S.soundOn() ? true : 'Este juego es de escuchar, y en este dispositivo NurIA está sin sonido. Actívalo en «Ajustes».'),
  prepara: ({ opts }) => ({ mels: opts.toque === 'mel' ? melodias(opts.n).slice(0, 10) : null }),
  monta(el, e0, g) {
    S.begin(); S.screen(true);
    const M = marco(el, g, e0), nombreDe = (m) => { const x = MELODIAS.find((y) => y.id === m.id); return x ? credit(x) : ''; };
    let st = e0, notes, tower, times, puesta = -1, sonada = -1, pos = 0, on = false, usadas = 0, vuelta = 0;
    const place = h('div', { class: 'du-tower' }), dots = h('div', { class: 'mu-count du-dots' });
    const again = h('button', { class: 'btn ghost small mu-again', type: 'button' }, h('span', { class: 'ic', html: IC.again }), h('span', { class: 'tx' }, ''));
    el.append(h('div', { class: 'grow' }), place, dots, h('div', { class: 'grow' }), gbar(again));
    // En cada ronda, las campanas de su melodía
    function setup(e) {
      const m = mel(e); puesta = e.round;
      notes = m ? m.notes : NOTES[e.campanas]; times = m ? ecoTimes(m.durs, STEP) : null;
      S.prepare(notes.map((x) => ['campana', x]));
      tower = towerOf(notes, (i) => { if (on) toca(i); });
      place.replaceChildren(tower.el);
    }
    const draw = () => {
      dots.replaceChildren(...st.chain.map((_, k) => h('i', { class: k < pos ? 'on' : '' })), ...(st.mels || st.fin ? [] : [h('i', { class: 'plus' }, '+')]));
      const n = (st.help[on ? st.t : g.solo ?? st.t] ?? 0) - (on ? usadas : 0);
      again.lastChild.textContent = `Escuchar otra vez (${n})`; again.disabled = !on || n <= 0 || !st.chain.length || pos > 0;
    };
    const suena = () => S.seq(ecoEvents(notes, st.chain, times || st.chain.map(() => STEP)), { onNote: (k) => tower.light(st.chain[k], 440) });
    const manda = (s) => { on = false; g.juega({ s, ...(usadas ? { c: usadas } : {}) }); };
    function toca(i) {
      const L = st.chain.length; tower.ring(i);
      if (pos === L || i !== st.chain[pos]) { manda([...st.chain.slice(0, pos), i]); return; } // la nueva, a gusto de quien juega, o un fallo
      pos++; draw(); pop(dots.children[pos - 1], { to: 1.5 });
      if (pos < L) return;
      wave([...dots.children].slice(0, L), { up: 5 });
      if (st.mels) manda(st.chain.slice()); else g.di('¡Bien! Ahora añade una campanada.');
    }
    tap(again, async () => {
      if (!on || again.disabled) return;
      const v = vuelta; on = false; usadas++; draw(); again.disabled = true;
      await suena();
      if (!g.viva() || v !== vuelta) return;
      on = true; draw();
    });
    const cuantos = () => M.queda(`a ${st.meta}`, 'puntos', 'puntos');
    async function empieza(i, est, mio) {
      if (!M.nuevo(i, est)) return;
      const v = ++vuelta; st = est; pos = 0; on = false; usadas = 0; cuantos();
      if (puesta !== st.round) setup(st);
      draw();
      // Ronda nueva: suenan las primeras notas. Y al volver a una partida, todo el toque, que nadie se acuerda ya
      if (sonada !== st.round && st.chain.length) {
        const corta = st.mels && st.chain.length === START; sonada = st.round;
        g.di(corta ? `Escucha cómo empieza la melodía ${st.round + 1}.` : 'Escucha cómo va el toque.');
        await g.pausa(1100); if (!g.viva() || v !== vuelta) return;
        await suena(); if (!g.viva() || v !== vuelta) return;
        await g.pausa(250); if (v !== vuelta) return;
      }
      sonada = st.round;
      const n = st.chain.length; on = mio; draw();
      const que = n ? `repite ${veces(n)}${st.mels ? '' : ' y añade una'}` : 'empieza por la campana que quieras';
      if (mio) M.toca(i, '', { mio, haz: g.solo == null ? `${suyo(g, i)}: ${que}.` : `Te toca: ${que}.` });
      else g.di(n ? `${suyo(g, i)} ${que}.` : `Empieza ${suyo(g, i)}.`);
    }
    setup(st); draw(); cuantos();
    return {
      async pinta(antes, j, e) {
        const i = antes.t, mia = g.personas.includes(i), x = e.last; vuelta++; on = false; again.disabled = true;
        if (puesta !== antes.round) { st = antes; setup(antes); }
        if (!mia) { // se oye lo que ha tocado
          st = antes; pos = 0; draw(); g.di(`${suyo(g, i)} repite ${veces(antes.chain.length)}.`); if (!antes.chain.length) g.di(`Empieza ${suyo(g, i)}.`);
          await g.pausa(500);
          const T = times || antes.chain.map(() => .52);
          for (let k = 0; k < j.s.length; k++) {
            tower.ring(j.s[k]);
            if (k < antes.chain.length && j.s[k] === antes.chain[k]) { pos++; draw(); pop(dots.children[pos - 1], { to: 1.5 }); }
            if (k < j.s.length - 1) await g.pausa((T[k] || .52) * 900);
          }
        }
        if (x.k != null) { // un fallo: punto para los demás y ronda nueva
          const mal = tower.bells[j.s[x.k]], m = mel(antes), nom = m && nombreDe(m), otros = g.juegan.filter((q) => q !== i);
          mal.classList.add('bad'); setTimeout(() => mal.classList.remove('bad'), 600);
          M.puntos(e);
          g.di(`${suyo(g, i)} se ha equivocado en la campanada ${x.k + 1} de ${x.n}. Punto para ${otros.length > 1 ? 'los demás' : suyo(g, otros[0])}.${nom ? ` Era ${nom}.` : ''}`);
          await g.pausa(nom ? 3200 : 1900); st = e; return;
        }
        if (x.toda != null) { // nadie se ha equivocado hasta el final: se oye entera, sin puntos, y se pasa a otra
          const m = mel(antes), media = m.durs.reduce((a, d) => a + d, 0) / m.durs.length, v = vuelta;
          await g.pausa(700); g.di(`¡Melodía completa! Era ${nombreDe(m)}. Nadie ha fallado: seguimos con otra.`);
          const ev = ecoAll(m.id, 0, m.sh, STEP * 0.85 / media, 10);
          await S.seq(ev, { onNote: (k) => tower.light(notes.indexOf(ev[k].m), 320) }); if (!g.viva() || v !== vuelta) return;
          await g.pausa(500); st = e; return;
        }
        st = e; sonada = e.round;
        if (e.mels) { await g.pausa(900); pos = 0; draw(); pop(dots.children[e.chain.length - 1], { to: 1.6 }); g.di('Una nota más…'); tower.ring(x.mas); await g.pausa(950); }
        else { pos = 0; draw(); pop(dots.children[e.chain.length - 1], { to: 1.6 }); await g.pausa(mia ? 620 : 750); }
      },
      activa(i, est) { if (i == null) { M.nuevo(); vuelta++; on = false; again.disabled = true; } else empieza(i, est, true); },
      mira: (i, est) => { empieza(i, est, false); },
      espera: () => on,
      quita: () => { vuelta++; S.stopAll(); S.end(); },
    };
  },
};
