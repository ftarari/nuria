// Sopa de letras entre varios, por turnos: cada palabra encontrada vale tantos puntos como letras tiene.
import { h, fit } from '../ui.js';
import { zoomable } from '../zoom.js';
import { anim, wave, ghostFly, pop, burst, deal, trail } from '../anim.js';
import { exercise } from '../engine.js';
import { UP, gbar, gbtn, pickByLevel, chance, pts, SITIOS, copia, nuevo, sigue, turno, jugadas, fin, marco, suyo, tarde, dura, tiembla } from './comun.js';

const MISS = [0.4, 0.25, 0.12, 0.03, 0]; // veces que un vecino no ve ninguna y pasa
// Cómo es la sopa de cada partida (las medidas, en js/ex/palabras.js)
const MEDIDAS = { 4: { n: 9, p: 7, x: 4, r: 0, f: 0, c: 1 }, 6: { n: 10, p: 8, x: 4, r: 4, f: 0, c: 1 }, 10: { n: 11, p: 12, x: 6, r: 6, f: 0, c: 1 } };
// Las casillas de a hasta b, si están en línea recta
function linea(n, a, b) {
  const ra = Math.floor(a / n), ca = a % n, rb = Math.floor(b / n), cb = b % n;
  if (!(ra === rb || ca === cb || Math.abs(rb - ra) === Math.abs(cb - ca))) return null;
  const dr = Math.sign(rb - ra), dc = Math.sign(cb - ca), len = Math.max(Math.abs(rb - ra), Math.abs(cb - ca));
  return Array.from({ length: len + 1 }, (_, i) => (ra + dr * i) * n + ca + dc * i);
}
const quedan = (e) => e.largo.map((_, i) => i).filter((i) => e.de[i] < 0);

// ---------------- Reglas ----------------
// Jugadas: { t: 've', w: número de la palabra en la lista } · { t: 'pasa' } · { t: 'tarde' }
export const reglas = {
  id: 'sopa', sv: 1, turno, jugadas, fin,
  crea: ({ n, opts }) => nuevo(n, opts, { largo: opts.s.words.map((w) => w.w.length), de: opts.s.words.map(() => -1), pasan: 0, last: null }),
  aplica(e0, j) {
    if (e0.fin || (j.t === 've' && !(e0.de[j.w] < 0))) return null;
    const e = copia(e0), i = e.t;
    if (j.t === 've') { e.de[j.w] = i; e.pts[i] += e.largo[j.w]; e.pasan = 0; } else e.pasan++;
    e.last = { i, ...j };
    if (!quedan(e).length || e.pasan >= 2 * e.j.length) e.fin = true; else e.t = sigue(e);
    return e;
  },
};

export const sopa = {
  reglas: { ...reglas, piensa: (e, lv) => (chance(MISS[lv - 1]) ? { t: 'pasa' } : { t: 've', w: pickByLevel(quedan(e), (i) => e.largo[i], lv) }) },
  sitios: SITIOS, tema: true, calma: 3,
  rival: [
    'Encuentra las palabras cortas y a menudo no ve ninguna.',
    'Prefiere las cortas y a veces tiene que pasar.',
    'Encuentra palabras de cualquier largo.',
    'Casi siempre da con las largas.',
    'Se lleva siempre la palabra más larga que quede.',
  ],
  como: ({ juegan }) => [
    'Por turnos, busca <b>una palabra de la lista</b>. Vale la que quieras.',
    'Suma <b>1 punto por letra</b>, así que las largas valen más.',
    'Toca la primera letra y después la última, o arrastra el dedo. Si te equivocas, puedes volver a probar.',
    `Si no ves ninguna, pulsa «Pasar». La partida acaba cuando están todas, o si ${juegan.length > 2 ? 'todos' : 'los dos'} pasáis dos veces seguidas.`,
  ],
  segundos: ({ opts, juegan }) => dura({ 4: 130, 6: 180, 10: 300 }[opts.p], juegan),
  tiempo: [30, 45, 90],
  alAgotar: () => 'Al acabarse pasa el turno, como al pulsar «Pasar».',
  opciones: [{ key: 'p', titulo: 'Partida', def: 6, valores: [[4, 'Corta', '7 palabras'], [6, 'Normal', '8 palabras'], [10, 'Larga', '12 palabras']] }],
  prepara({ theme, mix, C, opts, recent }) {
    const x = exercise('sopa').haz(MEDIDAS[opts.p], { theme, mix, C, recent });
    return x && { n: x.n, grid: x.grid.join(''), words: x.words.map((w) => ({ w: w.w, shown: w.shown, l: [w.cells[0], w.cells[w.cells.length - 1]] })) };
  },
  monta(el, e0, g) {
    const { n, grid, words } = g.opts.s, letras = [...grid], M = marco(el, g, e0), celdas = (wi) => linea(n, ...words[wi].l);
    let st = e0, start = null, down = null, lastP = null, on = false;
    const board = h('div', { class: 'sgrid', style: { gridTemplateColumns: `repeat(${n},1fr)` } });
    const zoom = zoomable(board, { pan: () => false }); // con dos dedos; con uno se marcan palabras
    const cells = letras.map((ch, p) => { const c = h('div', { class: 'scell', 'data-p': p }, UP(ch)); board.append(c); return c; });
    const list = h('div', { class: 'swords' });
    const wEls = words.map((w) => { const x = h('span', { class: 'sw' }, UP(w.shown), h('small', {}, String(w.w.length))); list.append(x); return x; });
    const rope = trail(board);
    const pinta = (wi, i) => { const c = g.color(i).c; for (const p of celdas(wi)) { cells[p].style.setProperty('--pc', c); cells[p].classList.add('found'); } wEls[wi].style.setProperty('--pc', c); wEls[wi].classList.add('done'); };
    st.de.forEach((i, wi) => { if (i >= 0) pinta(wi, i); });
    const cuantas = () => { const k = quedan(st).length; M.queda(k, 'palabra', 'palabras'); };
    const ultimo = () => { const x = st.last; return !x ? '' : x.t === 've' ? `${suyo(g, x.i)}: ${UP(words[x.w].shown)}, ${pts(st.largo[x.w])}.` : x.t === 'tarde' ? tarde(g, x.i) : `${suyo(g, x.i)} ${g.bot(x.i) ? 'no ve ninguna y pasa' : 'pasa'}.`; };
    function prueba(a, b) {
      const ln = linea(n, a, b);
      cells.forEach((c) => c.classList.remove('start'));
      if (!ln) { g.di('Las letras tienen que estar en línea recta.', 'aviso'); return; }
      const tx = ln.map((p) => letras[p]).join(''), rev = [...tx].reverse().join('');
      const wi = quedan(st).find((i) => words[i].w === tx || words[i].w === rev);
      if (wi == null) { tiembla(zoom); if (ln.length > 2) g.di(`${UP(tx)} no está en la lista. Prueba otra vez.`, 'aviso'); return; }
      g.juega({ t: 've', w: wi });
    }
    const cellAt = (e) => { const t = document.elementFromPoint(e.clientX, e.clientY); return t && t.dataset && t.dataset.p != null ? +t.dataset.p : null; };
    const thick = () => cells[0].offsetWidth * .86;
    const clean = () => { rope.clear(); lastP = null; cells.forEach((c) => c.classList.remove('press')); };
    board.addEventListener('pointerdown', (e) => { if (!on) return; down = cellAt(e); if (down != null) { cells[down].classList.add('press'); rope.set([cells[down]], thick()); } });
    board.addEventListener('pointermove', (e) => { if (!on || down == null) return; const p = cellAt(e); if (p == null || p === lastP) return; lastP = p; if (linea(n, down, p)) rope.set([cells[down], cells[p]], thick()); });
    board.addEventListener('pointerup', (e) => {
      clean(); if (!on) { down = null; return; }
      const up = cellAt(e), d = down; down = null;
      if (d == null || up == null) return;
      if (up !== d) { start = null; prueba(d, up); }
      else if (start == null) { start = up; cells[up].classList.add('start'); }
      else if (start === up) { start = null; cells[up].classList.remove('start'); }
      else { const a = start; start = null; prueba(a, up); }
    });
    board.addEventListener('pointercancel', () => { clean(); down = null; });
    const pass = gbtn('Pasar', () => { if (on) g.juega({ t: 'pasa' }); }, 'ghost', 'pasar'); pass.disabled = true;
    const calla = () => { clean(); start = down = null; cells.forEach((c) => c.classList.remove('start')); };
    function empieza(i, est, mio) {
      if (!M.nuevo(i, est)) return;
      st = est; zoom.reset(); calla(); on = mio; pass.disabled = !mio; cuantas();
      M.toca(i, ultimo(), { mio });
    }
    el.append(fit(zoom, 1, 200, 480), list, gbar(pass));
    cuantas(); deal(wEls, { step: 30, delay: 80 });
    anim(board, [{ opacity: 0, scale: .96 }, { opacity: 1, scale: 1 }], { duration: 320 });
    return {
      async pinta(antes, j, e) {
        const i = antes.t, mia = g.personas.includes(i); calla(); st = e;
        if (j.t !== 've') {
          g.di(ultimo());
          if (e.fin) quedan(e).forEach((wi) => celdas(wi).forEach((q) => cells[q].classList.add('miss')));
          await g.pausa(mia ? 350 : 900); return;
        }
        const ln = celdas(j.w), medio = cells[ln[Math.floor(ln.length / 2)]];
        if (!mia) { cells[ln[0]].classList.add('start'); await g.pausa(450); cells[ln[0]].classList.remove('start'); }
        pinta(j.w, i); cuantas();
        wave(ln.map((q) => cells[q]), { step: 38, up: 7 });
        ln.forEach((q, k) => ghostFly(cells[q], wEls[j.w], { delay: 60 + k * 30, scale: .5, fade: true, ms: 420 }));
        burst(medio, { delay: 160 }); pop(wEls[j.w], { delay: 380 });
        g.di(ultimo()); M.puntos(e, i, medio);
        await g.pausa(mia ? 650 : 900);
      },
      activa(i, est) { if (i == null) { M.nuevo(); on = false; pass.disabled = true; } else empieza(i, est, true); },
      mira: (i, est) => empieza(i, est, false),
      agotado: () => { calla(); return { t: 'tarde' }; },
      epilogo: () => (quedan(st).length ? 'Las palabras que faltaban están marcadas en el tablero.' : ''),
      quita: clean,
    };
  },
};
