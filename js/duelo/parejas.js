// Parejas y Parejas de sonidos entre varios, por turnos: quien encuentra una pareja suma un punto y sigue jugando.
import { h, tap, img, fit } from '../ui.js';
import { zoomable } from '../zoom.js';
import { sample, shuffle, pick } from '../util.js';
import { pop, wave, wiggle, burst, deal, noteUp } from '../anim.js';
import { C } from '../content.js';
import * as S from '../sonido.js';
import { IC, elegirMusica, cargarMusica, sonar, tokenLabel, tokenTitle } from '../ex/musica.js';
import { reparte } from '../mio-musica.js';
import { distintas } from '../mio.js';
import { SITIOS, copia, nuevo, sigue, turno, jugadas, fin, marco, suyo, tarde, dura } from './comun.js';

// ---------------- Reglas ----------------
// Jugadas: { c: carta que se destapa } · { t: 'tarde' }. Cada turno son dos cartas, y cada carta es una jugada
// e.open: la primera, mientras se busca la otra · e.de: de quién es cada carta ya encontrada, o -1 · e.vista: en qué turno se vio cada una
// por última vez, o -1 (lo usan los vecinos para acordarse) · e.vez: qué turno es · e.last: { i, t, a, b, si: eran iguales }
const quedan = (e) => e.de.filter((x) => x < 0).length / 2;
export const reglas = {
  id: 'parejas', sv: 1, turno, jugadas, fin,
  crea: ({ n, opts }, azar) => nuevo(n, opts, { cards: opts.s.cards, de: opts.s.cards.map(() => -1), open: [], vista: opts.s.cards.map(() => -1), vez: 0, sal: azar(1e9), last: null }),
  aplica(e0, j) {
    if (e0.fin || (j.t !== 'tarde' && !(e0.de[j.c] < 0 && !e0.open.includes(j.c)))) return null;
    const e = copia(e0), i = e.t;
    if (j.t === 'tarde') { e.last = { i, t: 'tarde' }; e.open = []; e.vez++; e.t = sigue(e); return e; }
    e.vista[j.c] = e.vez; e.open.push(j.c); e.last = null;
    if (e.open.length < 2) return e;
    const [a, b] = e.open, si = e.cards[a] === e.cards[b]; e.open = []; e.vez++; e.last = { i, a, b, si };
    if (si) { e.de[a] = e.de[b] = i; e.pts[i]++; if (!quedan(e)) e.fin = true; } else e.t = sigue(e);
    return e;
  },
};
const KEEP = [0.3, 0.5, 0.72, 0.9, 1];     // probabilidad de quedarse con una carta que se ve
const FORGET = [0.3, 0.2, 0.1, 0.03, 0];   // probabilidad de olvidar cada carta en cada turno que pasa
const RIVAL = [
  'Se olvida enseguida de casi todas las cartas.',
  'Recuerda más o menos la mitad de las cartas.',
  'Tiene buena memoria, pero algunas se le escapan.',
  'Recuerda casi todo lo que se ha visto.',
  'No olvida ninguna carta.',
];
// Si el vecino que juega se acuerda de una carta. Sale siempre lo mismo para el mismo turno, así que no se le olvida entre una carta y otra
const suerte = (...l) => { let x = 2166136261; for (const v of l) x = Math.imul(x ^ v, 16777619) ^ (x >>> 13); return ((Math.imul(x ^ (x >>> 15), 2246822519) ^ (x >>> 11)) >>> 0) / 4294967296; };
const sabe = (e, c, lv) => e.open.includes(c) || (e.vista[c] >= 0 && suerte(e.sal, c, e.vista[c], e.t, 1) < KEEP[lv - 1] && suerte(e.sal, c, e.vista[c], e.t, 2) < (1 - FORGET[lv - 1]) ** (e.vez - e.vista[c]));
function piensa(e, lv) {
  const libres = e.cards.map((_, c) => c).filter((c) => e.de[c] < 0 && !e.open.includes(c)), sabidas = libres.filter((c) => sabe(e, c, lv)), otras = libres.filter((c) => !sabidas.includes(c));
  const par = e.open.length ? sabidas.find((c) => e.cards[c] === e.cards[e.open[0]]) : sabidas.find((c) => sabidas.some((x) => x !== c && e.cards[x] === e.cards[c]));
  return { c: par ?? pick(otras.length ? otras : libres) };
}

const COMO = (que) => ({ juegan }) => [
  `Por turnos, se destapan <b>dos ${que}</b>.`,
  'Si son iguales, es <b>1 punto</b> y se sigue jugando. Si no, se vuelven a tapar y pasa el turno.',
  ...(juegan.length > 2 ? ['Fíjate también en las cartas que destapan los demás.'] : []),
  'Gana quien tenga más parejas cuando no quede ninguna.',
];
const alAgotar = () => 'Al acabarse pasa el turno. Con cada pareja vuelve a empezar.';

// cara(c): lo que se ve al destapar la carta c · suena(c): la carta suena (promesa que acaba con la música; calla() la corta).
// Con sonido no hay que esperar al final: se puede destapar la segunda carta enseguida, y si no son pareja, un toque pasa el turno
function memoria(el, e0, g, { cara, cls = '', grid: gcls = '', suena = null, calla = null, ar = 0.8, label = null, titulo = null }) {
  const n = e0.cards.length, M = marco(el, g, e0);
  let st = e0, on = false, salta = null;
  const grid = h('div', { class: 'cards du-cards' + gcls });
  const els = e0.cards.map((k, c) => {
    const card = h('button', { class: 'mcard' + cls, type: 'button', 'aria-label': `Carta ${c + 1}` }, h('div', { class: 'in' }, ...cara(c)));
    tap(card, () => { if (salta) salta(); else if (on && st.de[c] < 0 && !st.open.includes(c)) g.juega({ c }); }, 120);
    grid.append(card); return card;
  });
  const gana = (c, i) => { els[c].classList.add('up', 'won'); els[c].style.setProperty('--pc', g.color(i).c); if (label) label(els[c], e0.cards[c]); };
  st.de.forEach((i, c) => { if (i >= 0) gana(c, i); }); st.open.forEach((c) => els[c].classList.add('up'));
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
  const cuantas = () => M.queda(quedan(st), 'pareja', 'parejas');
  cuantas();
  function empieza(i, est, mio) {
    if (!M.nuevo(i, est)) return;
    st = est; on = mio; cuantas();
    const x = st.last, antes = !x ? '' : x.t === 'tarde' ? tarde(g, x.i) : x.si ? `¡Pareja!${titulo ? ` ${titulo(st.cards[x.a])}.` : ''}` : '';
    M.toca(i, antes, { mio, haz: `${g.solo == null ? `${suyo(g, i)}, destapa` : 'Destapa'} ${st.open.length ? 'otra carta' : x && x.si ? 'dos más' : 'dos cartas'}.` });
    if (mio && !st.open.length) g.empieza();
  }
  return {
    async pinta(antes, j, e) {
      const i = antes.t, mia = g.personas.includes(i), x = e.last; on = false; st = e;
      if (j.t === 'tarde') { if (antes.open.length) { if (suena) calla(els); els[antes.open[0]].classList.remove('up'); } g.di(tarde(g, i)); await g.pausa(400); return; }
      els[j.c].classList.add('up');
      const segunda = !!antes.open.length;
      if (suena) {
        const acaba = suena(j.c, els);
        if (!segunda) await g.pausa(mia ? 200 : 2600);
        else if (x.si) await g.pausa(1100);
        else {
          await g.pausa(900);
          g.di('No son iguales. Toca una carta para seguir.');
          await Promise.race([acaba, g.pausa(7000), new Promise((ok) => { salta = ok; })]);
          salta = null;
        }
      } else await g.pausa(segunda ? 520 : mia ? 60 : 900);
      if (!segunda) return;
      const { a, b } = x;
      if (x.si) {
        for (const c of [a, b]) { gana(c, i); pop(els[c], { to: 1.1, ms: 320 }); burst(els[c], { n: 9 }); }
        M.puntos(e, i, els[b]); cuantas();
        const que = titulo ? ` ${titulo(e.cards[a])}.` : '';
        if (e.fin) { g.di(`Última pareja para ${suyo(g, i)}.${que}`); wave(els, { step: 25, delay: 250 }); await g.pausa(700); return; }
        g.di(`¡Pareja! ${suyo(g, i)} sigue.${que}`);
        await g.pausa(titulo ? (mia ? 900 : 2600) : 500);
      } else {
        if (suena) calla(els); else await g.pausa(950);
        wiggle(els[a], 4); wiggle(els[b], 4);
        els[a].classList.remove('up'); els[b].classList.remove('up');
        await g.pausa(260);
      }
    },
    activa(i, est) { if (i == null) { M.nuevo(); on = false; } else empieza(i, est, true); },
    mira: (i, est) => empieza(i, est, false),
    espera: () => on,
    agotado: () => ({ t: 'tarde' }),
  };
}

export const parejas = {
  reglas: { ...reglas, piensa }, sitios: SITIOS, tema: true, calma: 1.5, rival: RIVAL, como: COMO('cartas'),
  segundos: ({ opts, juegan }) => dura(11 * opts.n, juegan), tiempo: [15, 30, 60], alAgotar,
  opciones: [{ key: 'n', titulo: 'Partida', def: 10, valores: [[8, 'Corta', '16 cartas'], [10, 'Normal', '20 cartas'], [12, 'Larga', '24 cartas']] }],
  tengo: (opts, C) => (opts.s.ids.every((id) => C.byId(id)) ? true : 'A NurIA le faltan en este dispositivo imágenes de esa partida. Ábrela con conexión, espera un momento y vuelve a entrar.'),
  prepara({ theme, C, opts, recent, lejos }) {
    let pool = lejos ? C.imgDeCasa(theme) : C.img(theme), n = opts.n; // a distancia, solo las de la app, que están en los dos
    if (pool.some((x) => x.suya)) { pool = distintas(shuffle(pool)); n = Math.min(n, pool.length); } // si tiene pocas, una partida más corta
    if (pool.length < n || n < 4) return null;
    const fresh = pool.filter((x) => !recent.has(x.id));
    if (fresh.length >= n) pool = fresh;
    const ids = sample(pool, n).map((x) => x.id);
    return { ids, cards: shuffle([...ids.keys(), ...ids.keys()]) };
  },
  monta: (el, e, g) => memoria(el, e, g, { cara: (c) => [h('div', { class: 'f' }), h('div', { class: 'b' }, img(C.byId(g.opts.s.ids[e.cards[c]])))] }),
};

export const parejasSon = {
  reglas: { ...reglas, id: 'parejas_son', piensa }, sitios: SITIOS, tema: true, calma: 1.5, rival: RIVAL,
  como: ({ opts, juegan }) => [COMO('cartas para escucharlas')({ juegan })[0], 'Si suena la misma música, es <b>1 punto</b> y se sigue jugando. Si no, se vuelven a tapar y pasa el turno.', `${(opts.th || opts.tema) === 'mio' ? 'Son trozos de tus canciones' : 'Son grabaciones de ópera y zarzuela'}. No hay que esperar a que acaben.`, 'Gana quien tenga más parejas cuando no quede ninguna.'],
  segundos: ({ opts, juegan }) => dura(20 * opts.n, juegan), tiempo: [30, 45, 90], alAgotar,
  opciones: [{ key: 'n', titulo: 'Partida', def: 6, valores: [[6, 'Corta', '12 cartas'], [8, 'Larga', '16 cartas']] }],
  tengo: () => (S.soundOn() ? true : 'Este juego es de escuchar, y en este dispositivo NurIA está sin sonido. Actívalo en «Ajustes».'),
  prepara({ opts, theme, lejos }) {
    const niv = [opts.n, 3, 4], toks = lejos ? elegirMusica(niv) : reparte(niv, theme, elegirMusica);
    return toks && { toks, cards: shuffle([...toks.keys(), ...toks.keys()]) };
  },
  monta(el, e, g) {
    const { toks } = g.opts.s; S.begin(); S.screen(true);
    const ready = cargarMusica(toks), calla = (els) => { S.stopAll(); els.forEach((x) => x.classList.remove('playing')); };
    const api = memoria(el, e, g, {
      cls: ' mu-sc', grid: ' mu-cards', ar: 0.86, calla,
      label: (card, k) => { card.querySelector('.lab').textContent = tokenLabel(toks[k]); },
      titulo: (k) => tokenTitle(toks[k]),
      cara: () => [h('div', { class: 'f', html: IC.note }), h('div', { class: 'b' }, h('span', { class: 'w', html: IC.wave }), h('span', { class: 'lab' }, ''))],
      suena: async (c, els) => {
        calla(els); els[c].classList.add('playing'); noteUp(els[c], 'var(--gold)');
        const yo = S.generation();
        await ready;
        if (yo !== S.generation()) return false;
        const ok = await sonar(toks[e.cards[c]]);
        if (ok) els[c].classList.remove('playing');
        return ok;
      },
    });
    return { ...api, quita: () => { S.stopAll(); S.end(); } };
  },
};
