// Azulejos en hilera entre varios, por turnos: un tablero para todos y tantos puntos como azulejos se quiten.
import { h, fit } from '../ui.js';
import { pick } from '../util.js';
import { still, burst, fall, flyIn, deal, touch } from '../anim.js';
import { NADA, silueta, juegoDe, azulejo, tablero, hileras, quitar, cambios, caer, repartir, mezclar, vecinas, dedos } from '../ex/hilera-motor.js';
import { gbar, gbtn, pickByLevel, pts, SITIOS, copia, nuevo, sigue, turno, jugadas, fin, marco, suyo, tarde, dura } from './comun.js';

const TIPOS = 6;
// Aquí no hay azulejos con poderes: el premio por alinear cuatro o más es jugar otra vez
const larga = (g, b) => hileras(g, b).some((x) => x.p.length >= 4);
// Lo que se ve venir de un cambio: lo que se quita y lo que cae después, sin contar los azulejos nuevos
function foresee(g0, b, x, y) {
  const g = g0.slice(); [g[x], g[y]] = [g[y], g[x]];
  let kill = quitar(g, b), total = 0;
  const extra = kill.size && larga(g, b);
  while (kill.size) { total += kill.size; for (const p of kill) g[p] = NADA; caer(g, b, null); kill = quitar(g, b); }
  return { total, extra, g };
}
const swaps = (g, b) => cambios(g, b).map(([p, q]) => ({ p, q, ...foresee(g, b, p, q) }));

// ---------------- Reglas ----------------
// Jugadas: { p, q }, las dos casillas que se cambian · { t: 'tarde' }
// e.last: lo último que ha pasado { i, p, q, v: puntos, otra: juega otra vez, pasos: [[casillas que se quitan], [filas que cae cada
// azulejo], [tablero después]], mezcla: el tablero nuevo si no quedaban jugadas }
export const reglas = {
  id: 'hilera', sv: 3, turno, jugadas, fin,
  crea: ({ n, opts }) => nuevo(n, opts, { b: { W: opts.s.W, H: opts.s.H, vale: [...opts.s.vale].map(Number) }, g: opts.s.grid.slice(), left: Array.from({ length: n }, () => opts.t), last: null }),
  aplica(e0, j, azar) {
    if (e0.fin) return null;
    const e = copia(e0), i = e.t, b = e.b, g = e.g;
    if (j.t === 'tarde') e.last = { i, t: 'tarde' };
    else {
      if (!vecinas(b, j.p, j.q)) return null;
      [g[j.p], g[j.q]] = [g[j.q], g[j.p]];
      let kill = quitar(g, b), v = 0; if (!kill.size) return null;
      const otra = larga(g, b), pasos = [];
      while (kill.size) {
        v += kill.size; for (const p of kill) g[p] = NADA;
        const cae = caer(g, b, () => azar(TIPOS)); pasos.push([[...kill], Array.from(cae, (x) => x || 0), g.slice()]); kill = quitar(g, b);
      }
      e.last = { i, p: j.p, q: j.q, v, otra, pasos }; e.pts[i] += v;
      if (!cambios(g, b).length) { if (!mezclar(g, b, azar.baraja)) e.g = repartir(b, TIPOS, azar); e.last.mezcla = e.g.slice(); }
      if (otra) return e;
    }
    e.left[i]--;
    if (e.j.every((k) => !e.left[k])) e.fin = true; else do e.t = sigue(e); while (!e.left[e.t]);
    return e;
  },
};

export const hilera = {
  reglas: { ...reglas, piensa(e, lv) {
    const val = (x) => x.total + (x.extra ? 5 : 0) - (lv === 5 ? 0.7 * Math.max(0, ...swaps(x.g, e.b).map((y) => y.total + (y.extra ? 5 : 0))) * (x.extra ? 0 : 1) : 0);
    const m = pickByLevel(swaps(e.g, e.b), val, lv); return { p: m.p, q: m.q };
  } },
  sitios: SITIOS, tema: true, calma: 1.8,
  rival: [
    'Junta tres azulejos donde los ve, sin buscar más.',
    'A veces encuentra jugadas de cuatro.',
    'Suele elegir una buena jugada.',
    'Casi siempre busca la jugada que más quita.',
    'Elige la mejor jugada y procura no dejarte ninguna buena.',
  ],
  como: () => [
    'Por turnos, cambia de sitio dos azulejos vecinos para <b>alinear tres o más iguales</b>.',
    'Cada azulejo que se quita es <b>1 punto</b>, también los que caen y se juntan solos.',
    'Si alineas <b>cuatro o más</b>, juegas otra vez.',
    'Fíjate también en lo que dejas preparado para el siguiente.',
  ],
  segundos: ({ opts, juegan }) => dura(15 * opts.t, juegan),
  tiempo: [15, 30, 60],
  alAgotar: () => 'Al acabarse se pierde ese turno, sin puntos.',
  opciones: [{ key: 't', titulo: 'Partida', def: 10, valores: [[6, 'Corta', '6 turnos'], [10, 'Normal', '10 turnos'], [15, 'Larga', '15 turnos']] }],
  prepara: ({ theme }) => { const b = silueta('medias'), grid = repartir(b, TIPOS); return grid && { W: b.W, H: b.H, vale: b.vale.join(''), tipos: juegoDe(theme, TIPOS), grid }; },
  monta(el, e0, g) {
    const { tipos } = g.opts.s, b = e0.b, M = marco(el, g, e0);
    let st = e0, G = e0.g.slice(), on = false, sel = -1, hecho = false; // hecho: el cambio ya se ha visto al tocar
    const { board, cells } = tablero(b), dentro = cells.filter((c, p) => b.vale[p]), tile = (p) => cells[p].firstElementChild;
    const put = (p) => cells[p].replaceChildren(...(G[p] >= 0 ? [azulejo(G[p], tipos)] : []));
    const mark = () => cells.forEach((c, p) => c.classList.toggle('sel', p === sel));
    const draw = () => cells.forEach((c, p) => { if (b.vale[p]) put(p); });
    const calla = () => { sel = -1; mark(); cells.forEach((c) => c.classList.remove('hintme')); };
    const swap = (x, y) => { [G[x], G[y]] = [G[y], G[x]]; put(x); put(y); flyIn(tile(x), cells[y].getBoundingClientRect(), { ms: 190 }); flyIn(tile(y), cells[x].getBoundingClientRect(), { ms: 190 }); };
    async function mueve(x, y) {
      if (!on) return;
      if (!vecinas(b, x, y)) { sel = y; mark(); return; }
      const k = st; on = false; calla(); touch(); swap(x, y); await g.pausa(200);
      if (!g.viva() || g.est !== k) return;
      if (!quitar(G, b).size) { swap(x, y); await g.pausa(200); on = true; g.di('Con ese cambio no se juntan tres. Prueba otro.', 'aviso'); return; }
      hecho = true; g.juega({ p: x, q: y });
    }
    const ultimo = () => { const x = st.last; return !x ? '' : x.t === 'tarde' ? tarde(g, x.i) : `${suyo(g, x.i)}: ${pts(x.v)}${x.otra ? ', y por alinear cuatro juega otra vez' : ''}.`; };
    const cuantos = () => { const n = st.left[st.t]; M.queda(n, 'turno más', 'turnos más'); };
    function empieza(i, est, mio) {
      if (!M.nuevo(i, est)) return;
      st = est; on = mio; hecho = false; calla(); cuantos(); pista.disabled = !mio;
      M.toca(i, ultimo(), { mio }); if (mio) g.empieza();
    }
    dedos(board, b, { libre: () => on, cambiar: mueve, elegir: (p) => { if (sel < 0) { sel = p; mark(); } else if (sel === p) { sel = -1; mark(); } else mueve(sel, p); } });
    const mat = fit(board, b.W / b.H, 200, b.W * 62); mat.classList.add('tapete');
    const pista = gbtn('No encuentro ninguna', () => { if (!on) return; const l = swaps(G, b), m = pick(l.filter((x) => x.total === Math.min(...l.map((y) => y.total)))); calla(); [m.p, m.q].forEach((p) => cells[p].classList.add('hintme')); g.di('Aquí hay una jugada posible, aunque no es la mejor.'); }, 'ghost', 'pista');
    pista.disabled = true; el.append(mat, gbar(pista));
    draw(); cuantos();
    requestAnimationFrame(() => { const ph = cells[b.W].offsetTop - cells[0].offsetTop; cells.forEach((c, p) => { if (b.vale[p] && tile(p)) fall(tile(p), ph * b.H, { delay: (p % b.W) * 30 + (b.H - 1 - Math.floor(p / b.W)) * 18 }); }); });
    return {
      async pinta(antes, j, e) {
        const i = antes.t, mia = g.personas.includes(i), x = e.last; on = false; pista.disabled = true; calla(); st = e;
        if (j.t === 'tarde') { G = antes.g.slice(); draw(); g.di(ultimo()); await g.pausa(500); return; }
        if (!hecho) {
          G = antes.g.slice(); draw();
          if (!mia) { cells[j.p].classList.add('hintme'); cells[j.q].classList.add('hintme'); await g.pausa(650); calla(); }
          swap(j.p, j.q); await g.pausa(200);
        }
        hecho = false;
        const van = antes.pts.slice();
        for (const [kill, cae, luego] of x.pasos) {
          kill.forEach((p, k) => { if (!(k % 2)) burst(cells[p], { n: 6, spread: 26 }); tile(p).classList.add('gone'); });
          van[i] += kill.length; M.puntos({ pts: van }, i, cells[kill[Math.floor(kill.length / 2)]]);
          await g.pausa(260);
          G = luego.slice(); draw();
          const ph = cells[b.W].offsetTop - cells[0].offsetTop;
          cae.forEach((d, p) => { if (d) fall(tile(p), d * ph, { delay: (p % b.W) * 14 }); });
          await g.pausa(still() ? 200 : 380);
        }
        if (x.mezcla) { g.di('No quedaba ninguna jugada: se mezclan los azulejos.'); await g.pausa(700); G = e.g.slice(); draw(); deal(dentro.map((c) => c.firstElementChild), { from: 'crece', step: 8 }); await g.pausa(500); }
        g.di(ultimo()); await g.pausa(x.otra ? 500 : 200);
      },
      activa(i, est) { if (i == null) { M.nuevo(); on = false; pista.disabled = true; } else empieza(i, est, true); },
      mira: (i, est) => empieza(i, est, false),
      espera: () => on,
      agotado: () => { calla(); return { t: 'tarde' }; },
    };
  },
};
