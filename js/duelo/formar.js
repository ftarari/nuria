// Formar palabras entre varios, por turnos: una palabra cada vez y un punto por letra, con fichas sueltas o con un cuadro de letras que se tocan.
import { h, tap } from '../ui.js';
import { shuffle } from '../util.js';
import { burst } from '../anim.js';
import { C } from '../content.js';
import { fichas, cuadro, camino, sacaFichas, sacaCuadro, subWords, boardWords } from '../ex/letras.js';
import { UP, pts, gbar, gbtn, borrar, botWord, wordLists, SITIOS, copia, nuevo, sigue, turno, jugadas, fin, marco, suyo, tarde, dura, tiembla, conPalabras, pasada } from './comun.js';

const MIN = 3, PREMIO = 5; // letras como mínimo, y puntos de más por usar todas las fichas o encontrar la palabra escondida
const veces = (n) => (n > 2 ? 2 : 3); // palabras de cada uno con las mismas letras
const premia = (t, w) => (t.tipo === 'fichas' ? w.length === t.letras.length : w === t.planted);

// ---------------- Reglas ----------------
// Jugadas: { t: 'pon', w } · { t: 'pasa' } · { t: 'tarde' }. Que la palabra exista lo mira la pantalla, que es quien tiene el diccionario
// e.last: lo último { i, t, w, v: puntos, s: con premio } y, si con eso acaba la tanda, otra: la palabra que faltaba por salir, o ''
export const reglas = {
  id: 'formar', sv: 2, turno, jugadas, fin,
  crea: ({ n, opts }) => nuevo(n, opts, { ts: opts.s.tandas, r: 0, n: 0, dichas: [], last: null }),
  aplica(e0, j) {
    if (e0.fin || (j.t === 'pon' && (j.w.length < MIN || e0.dichas.some((x) => x[1] === j.w)))) return null;
    const e = copia(e0), i = e.t, T = e.ts[e.r];
    if (j.t === 'pon') { const s = premia(T, j.w), v = j.w.length + (s ? PREMIO : 0); e.pts[i] += v; e.dichas.push([i, j.w]); e.last = { i, t: 'pon', w: j.w, v, s }; } else e.last = { i, t: j.t };
    if (++e.n < veces(e.j.length) * e.j.length) { e.t = sigue(e); return e; }
    const clave = T.seed || T.planted; e.last.otra = clave && !e.dichas.some((x) => x[1] === clave) ? clave : '';
    if (e.r + 1 >= e.ts.length) { e.fin = true; return e; }
    e.r++; e.n = 0; e.dichas = []; e.t = e.j[(e.j.indexOf(e.p1) + e.r) % e.j.length];
    return e;
  },
};
let salen = null, salenDe = '';
// Las palabras que se pueden formar en una tanda
function posibles(t) {
  const k = t.letras + (t.seed || ''); if (k === salenDe) return salen;
  const dict = C.dict(); salenDe = k;
  salen = t.tipo === 'fichas' ? subWords(t.seed, dict, MIN) : [...boardWords([...t.letras], t.n, dict, MIN + 1), ...[...dict.all].filter((w) => w.length === MIN && camino([...t.letras], t.n, w))];
  return salen;
}

export const formar = {
  reglas: { ...reglas, piensa(e, lv) {
    const t = e.ts[e.r], w = botWord(posibles(t).filter((x) => !e.dichas.some((y) => y[1] === x)), lv, (x) => x.length + (premia(t, x) ? PREMIO : 0));
    return w ? { t: 'pon', w } : { t: 'pasa' };
  } },
  sitios: SITIOS, tema: true, tengo: conPalabras, calma: 2.8,
  rival: [
    'Palabras cortas y corrientes, de tres o cuatro letras.',
    'Palabras corrientes, de cinco letras como mucho.',
    'Conoce las palabras de uso común y suele elegir bien.',
    'Conoce todo el diccionario y casi siempre encuentra una larga.',
    'Encuentra siempre la palabra que más puntos da.',
  ],
  como: ({ opts, juegan }) => [
    `${juegan.length > 2 ? 'Todos' : 'Los dos'} jugáis con <b>las mismas letras</b>. Por turnos, formad una palabra de ${MIN} letras o más. No se puede repetir ninguna.`,
    'Unas veces son <b>fichas sueltas</b>, en el orden que se quiera. Otras, un <b>cuadro</b> en el que se unen letras que se toquen, también en diagonal.',
    `Cada letra vale <b>1 punto</b>. Usar todas las fichas, o encontrar la <b>palabra escondida</b> del cuadro, <b>${PREMIO} puntos más</b>.`,
    `Con cada tanda de letras formáis ${veces(juegan.length)} palabras cada uno, y hay <b>${opts.r} tandas</b>.`,
  ],
  segundos: ({ opts, juegan }) => dura(100 * opts.r, juegan),
  tiempo: [30, 60, 120],
  alAgotar: () => 'Al acabarse se envía la palabra que haya formada, si vale; si no, pasa el turno.',
  opciones: [{ key: 'r', titulo: 'Partida', def: 4, valores: [[2, 'Corta', '2 tandas'], [4, 'Normal', '4 tandas'], [6, 'Larga', '6 tandas']] }],
  prepara({ theme, mix, C, opts, recent, juegan }) {
    if (C.dict().all.size < 5000) return null;
    const vistas = new Set(recent), tandas = [], sirven = (l) => l.length >= veces(juegan.length) * juegan.length + 4;
    for (const t of Array.from({ length: opts.r / 2 }, () => shuffle(['fichas', 'cuadro'])).flat()) {
      const o = { C, theme, mix, recent: vistas, minLen: MIN, sirven }, x = t === 'fichas' ? sacaFichas({ ...o, lados: [7, 8] }) : sacaCuadro({ ...o, n: 5, minLen: 4 });
      if (!x) return null;
      x.items.forEach((i) => vistas.add(i));
      tandas.push(t === 'fichas' ? { tipo: t, letras: x.letters.join(''), seed: x.seed, shown: x.shown } : { tipo: t, n: x.n, letras: x.grid.join(''), planted: x.planted, shown: x.plantedShown, hint: x.hint });
    }
    return { tandas };
  },
  monta(el, e0, g) {
    const dict = C.dict(), M = marco(el, g, e0), lists = wordLists(g), ts = e0.ts;
    let st = e0, T = null, puesta = -1, on = false, mios = [], extra = null, pista = null;
    const ok = h('button', { class: 'btn', type: 'button', disabled: true }, 'Enviar'), sig = pasada(g, ok); tap(ok, () => { if (!sig.toca() && on) envia(); });
    const libre = () => on;
    const pass = gbtn('Pasar', () => { if (on) g.juega({ t: 'pasa' }); }, 'ghost', 'pasar'), mix = gbtn('Mezclar', () => T.mezcla(), 'ghost', 'mezclar'), del = borrar(() => { if (on) T.quita(); }, () => { if (on) T.devuelve(); });
    const cierra = (x) => { on = !x; ok.disabled = x; pass.disabled = x; del.disabled = x; };
    const vale = (w) => { const t = ts[st.r]; return w.length >= MIN && !st.dichas.some((x) => x[1] === w) && (dict.accepts(w) || w === t.seed || w === t.planted); };
    const visto = (dichas) => { const t = ts[puesta]; if (pista && dichas.some((x) => premia(t, x[1]))) { pista.classList.add('done'); extra.textContent = `Extra conseguido: ${UP(t.shown)}`; } };
    // Pone las letras de la tanda que toca, con las palabras que ya hayan salido
    function pon(e) {
      const t = ts[e.r], suelta = t.tipo === 'fichas'; puesta = e.r; extra = pista = null;
      T = suelta ? fichas([...t.letras], { libre }) : cuadro(t.n, [...t.letras], { libre, minimo: 150 });
      if (t.planted) { extra = h('b', {}, `Extra de ${PREMIO} puntos: palabra escondida`); pista = h('div', { class: 'hint extra du-hint' }, extra, `${t.planted.length} letras${t.hint ? `. Pista: ${t.hint}` : ''}`); }
      lists.clear(); e.dichas.forEach(([i, w]) => lists.add(i, w, premia(t, w), true)); visto(e.dichas); mios.forEach((x) => x.remove());
      ok.className = suelta ? 'btn' : 'btn small main';
      mios = suelta ? [lists.el, h('div', { class: 'grow' }), T.caja, T.piezas, h('div', { class: 'grow' }), ok, gbar(del, mix, pass)] : [lists.el, pista, T.caja, T.piezas, gbar(del, ok, pass)].filter(Boolean);
      el.append(...mios); T.reparte();
    }
    function envia() {
      const w = T.palabra();
      if (!w) { g.di('Primero forma una palabra.', 'aviso'); return; }
      if (w.length < MIN) { g.di(`Tiene que tener al menos ${MIN} letras.`, 'aviso'); return; }
      if (st.dichas.some((x) => x[1] === w)) { g.di(`${UP(w)} ya ha salido. Busca otra.`, 'aviso'); T.vacia(); return; }
      if (!vale(w)) { tiembla(T.caja); g.di(`${UP(w)} no está en el diccionario del juego. Prueba otra.`, 'aviso'); return; }
      g.juega({ t: 'pon', w });
    }
    const ultimo = () => { const x = st.last; return !x ? '' : x.t === 'pon' ? `${suyo(g, x.i)}: ${UP(x.w)}, ${pts(x.v)}${x.s ? ' con el premio' : ''}.` : x.t === 'tarde' ? tarde(g, x.i) : `${suyo(g, x.i)} ${g.bot(x.i) ? 'no encuentra ninguna y pasa' : 'pasa'}.`; };
    const falto = (x, t) => (!x.otra ? '' : t.seed ? `Con todas las fichas se podía formar <b>${UP(t.shown)}</b>.` : `La palabra escondida era <b>${UP(t.shown)}</b>.`);
    const cuantas = () => M.queda(`${st.r + 1} de ${ts.length}`, 'tandas', 'tandas');
    function empieza(i, est, mio) {
      if (!M.nuevo(i, est)) return;
      st = est; if (puesta !== st.r) pon(st);
      T.vacia(); cierra(!mio); cuantas();
      M.toca(i, st.last && st.last.otra != null ? '' : ultimo(), { mio });
    }
    cuantas(); pon(st); cierra(true);
    return {
      async pinta(antes, j, e) {
        const i = antes.t, mia = g.personas.includes(i), x = e.last; cierra(true); st = e;
        if (puesta !== antes.r) pon(antes);
        if (j.t === 'pon') {
          if (T.palabra() !== j.w) { T.vacia(); await T.escribe(j.w, g.pausa); await g.pausa(450); }
          const c = lists.add(i, j.w, x.s); T.vuela(c); M.puntos(e, i, T.caja); if (x.s) burst(T.caja, { n: 18, spread: 90 });
          visto([[i, j.w]]); g.di(ultimo()); await g.pausa(mia ? 700 : 1000); T.vacia();
        } else { T.vacia(); g.di(ultimo()); await g.pausa(mia ? 500 : 900); }
        if (x.otra == null || e.fin) return;
        g.di(`Tanda ${antes.r + 1} terminada. ${falto(x, ts[antes.r])}`);
        await sig.espera(ts[antes.r].tipo === 'fichas' ? 'Siguientes letras' : 'Siguientes'); ok.disabled = true; ok.textContent = 'Enviar';
      },
      activa(i, est) { if (i == null) { M.nuevo(); cierra(true); } else empieza(i, est, true); },
      mira: (i, est) => empieza(i, est, false),
      agotado: () => { const w = T.palabra(); return vale(w) ? { t: 'pon', w } : { t: 'tarde' }; },
      epilogo: () => (st.last && st.last.otra ? falto(st.last, ts[st.r]) : ''),
    };
  },
};
