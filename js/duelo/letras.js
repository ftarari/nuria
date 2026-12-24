// Formar palabras por turnos: una palabra cada vez y un punto por letra, con fichas sueltas o con un cuadro de letras que se tocan.
import { h, tap } from '../ui.js';
import { shuffle } from '../util.js';
import { burst } from '../anim.js';
import { fichas, cuadro, camino, sacaFichas, sacaCuadro, subWords } from '../ex/letras.js';
import { UP, pts, gbar, gbtn, borrar, botWord, wordLists } from './comun.js';

const TIEMPO = [30, 60, 120], FIN = () => 'Al acabarse se envía la palabra que haya formada, si vale; si no, pasa el turno.';
const MIN = 3, PREMIO = 5; // letras como mínimo, y puntos de más por usar todas las fichas o encontrar la palabra escondida
const VECES = 3; // palabras de cada uno con las mismas letras
const RIVAL = [
  'Palabras cortas y corrientes, de tres o cuatro letras.',
  'Palabras corrientes, de cinco letras como mucho.',
  'Conoce las palabras de uso común y suele elegir bien.',
  'Conoce todo el diccionario y casi siempre encuentra una larga.',
  'Encuentra siempre la palabra que más puntos da.',
];

// Turno de escribir una palabra. board: { word(), clear(), lock(on), write(w) } (write: el rival la forma pieza a pieza)
function wordTurn(g, st, board, { value, can, star = () => false, lists, candidates, after }) {
  const who = (p) => (g.bot(p) ? 'El móvil' : `<b>${g.name(p)}</b>`);
  let busy = true;
  async function score(p, w) {
    busy = true; board.lock(true);
    const v = value(w), s = star(w);
    st.found.push([p, w]);
    board.fly(lists.add(p, w, s));
    g.add(p, v, board.box);
    st.last = `${who(p)}: ${UP(w)}, ${pts(v)}${s ? ' con el premio' : ''}.`;
    if (s) burst(board.box, { n: 18, spread: 90 });
    g.say(st.last);
    await g.wait(g.bot(p) ? 1000 : 700);
    board.clear(); after(p);
  }
  return {
    accept() {
      if (busy || g.bot(g.cur)) return;
      const w = board.word();
      if (!w) { g.say('Primero forma una palabra.', 'warn'); return; }
      if (w.length < MIN) { g.say(`Tiene que tener al menos ${MIN} letras.`, 'warn'); return; }
      if (st.found.some((x) => x[1] === w)) { g.say(`${UP(w)} ya ha salido. Busca otra.`, 'warn'); board.clear(); return; }
      if (!can(w)) { g.shake(board.box); g.say(`${UP(w)} no está en el diccionario del juego. Prueba otra.`, 'warn'); return; }
      score(g.cur, w);
    },
    async pass(tarde = false) {
      if (busy) return;
      const p = g.cur; busy = true; board.clear(); board.lock(true);
      st.last = tarde ? g.tarde(p) : `${g.bot(p) ? 'El móvil no encuentra ninguna y' : who(p)} pasa.`; g.say(st.last);
      await g.wait(500); after(p);
    },
    espera: () => !busy,
    // Se acaba el tiempo: vale la palabra que haya formada
    agotado(p) {
      const w = board.word();
      if (w.length >= MIN && !st.found.some((x) => x[1] === w) && can(w)) score(p, w); else this.pass(true);
    },
    async start(p) {
      busy = g.bot(p); board.clear(); board.lock(busy);
      g.say(`${st.last ? st.last + ' ' : ''}${g.bot(p) ? 'Piensa el móvil.' : `Te toca, <b>${g.name(p)}</b>.`}`);
      if (!g.bot(p)) return;
      await g.think(1.4);
      const l = candidates().filter((w) => !st.found.some((x) => x[1] === w));
      const w = botWord(l, g.lv, value);
      if (!w) { busy = false; this.pass(); return; }
      await board.write(w); await g.wait(450);
      score(p, w);
    },
    stop() { busy = true; board.lock(true); },
  };
}

// ---------------- Formar palabras ----------------
export const formar = {
  desc: 'Mismas letras, palabras distintas', rival: RIVAL,
  rules: ({ opts }) => [
    `Los dos jugáis con <b>las mismas letras</b>. Por turnos, formad una palabra de ${MIN} letras o más. No se puede repetir ninguna.`,
    'Unas veces son <b>fichas sueltas</b>, en el orden que se quiera. Otras, un <b>cuadro</b> en el que se unen letras que se toquen, también en diagonal.',
    `Cada letra vale <b>1 punto</b>. Usar todas las fichas, o encontrar la <b>palabra escondida</b> del cuadro, <b>${PREMIO} puntos más</b>.`,
    `Con cada tanda de letras formáis ${VECES} palabras cada uno, y hay <b>${opts.r} tandas</b>.`,
  ],
  secs: (o) => 100 * o.r, tiempo: TIEMPO, fin: FIN,
  opts: [{ key: 'r', title: 'Partida', def: 4, values: [[2, 'Corta', '2 tandas de letras'], [4, 'Normal', '4 tandas de letras'], [6, 'Larga', '6 tandas de letras']] }],
  gen({ theme, mix, C, opts, recent }) {
    if (C.dict().all.size < 5000) return null;
    const vistas = new Set(recent), tandas = [], sirven = (l) => l.length >= VECES * 2 + 4;
    for (const t of Array.from({ length: opts.r / 2 }, () => shuffle(['fichas', 'cuadro'])).flat()) {
      const o = { C, theme, mix, recent: vistas, minLen: MIN, sirven }, x = t === 'fichas' ? sacaFichas({ ...o, lados: [7, 8] }) : sacaCuadro({ ...o, n: 5, minLen: 4 });
      if (!x) return null;
      x.items.forEach((i) => vistas.add(i)); delete x.nice; tandas.push(x);
    }
    return { tandas };
  },
  mount(el, s, g, st0) {
    const st = st0 || { r: 0, n: 0, found: [] }, dict = g.C.dict(), lists = wordLists();
    let R = null, T = null, words = null, cont = null, locked = true, mios = [], extra = null, pista = null;
    const libre = () => !locked && !cont && !g.bot(g.cur);
    const ok = h('button', { class: 'btn', type: 'button' }, 'Enviar'); tap(ok, () => { if (cont) cont(); else W.accept(); });
    const pass = gbtn('Pasar', () => { if (libre()) W.pass(); }, 'ghost', 'pasar'), mix = gbtn('Mezclar', () => T.mezcla(), 'ghost', 'mezclar'), del = borrar(() => { if (libre()) T.quita(); }, () => { if (libre()) T.devuelve(); });
    const star = (w) => (R.tipo === 'fichas' ? w.length === R.letters.length : w === R.planted);
    const board = {
      get box() { return T.caja; }, word: () => T.palabra(), clear: () => T.vacia(), fly: (chip) => T.vuela(chip), write: (w) => T.escribe(w, g.wait),
      lock(x) { locked = x; ok.disabled = x; pass.disabled = x; del.disabled = x; },
    };
    const visto = () => { if (pista && st.found.some((x) => star(x[1]))) { pista.classList.add('done'); extra.textContent = `Extra conseguido: ${UP(R.plantedShown)}`; } };
    // Pone las letras de la tanda que toca, con las palabras que ya hayan salido
    const pon = () => {
      R = s.tandas[st.r]; words = null; extra = pista = null; T = R.tipo === 'fichas' ? fichas(R.letters, { libre }) : cuadro(R.n, R.grid, { libre, minimo: 150 });
      if (R.planted) { extra = h('b', {}, `Extra de ${PREMIO} puntos: palabra escondida`); pista = h('div', { class: 'hint extra du-hint' }, extra, `${R.planted.length} letras${R.hint ? `. Pista: ${R.hint}` : ''}`); }
      lists.clear(); st.found.forEach(([p, w]) => lists.add(p, w, star(w), true)); visto(); mios.forEach((x) => x.remove());
      ok.className = R.tipo === 'fichas' ? 'btn' : 'btn small main';
      mios = R.tipo === 'fichas' ? [lists.el, h('div', { class: 'grow' }), T.caja, T.piezas, h('div', { class: 'grow' }), ok, gbar(del, mix, pass)] : [lists.el, pista, T.caja, T.piezas, gbar(del, ok, pass)].filter(Boolean);
      el.append(...mios); T.reparte();
    };
    const W = wordTurn(g, st, board, {
      lists, star, value: (w) => w.length + (star(w) ? PREMIO : 0), can: (w) => dict.accepts(w) || w === R.seed || w === R.planted,
      candidates: () => words || (words = R.tipo === 'fichas' ? subWords(R.seed, dict, MIN) : [...R.words, ...[...dict.all].filter((w) => w.length === MIN && camino(R.grid, R.n, w))]),
      async after() {
        visto(); st.n++;
        if (st.n < VECES * 2) { g.next(); return; }
        const clave = R.seed || R.planted, txt = !clave || st.found.some((x) => x[1] === clave) ? '' : R.seed ? `Con todas las fichas se podía formar <b>${UP(R.shown)}</b>.` : `La palabra escondida era <b>${UP(R.plantedShown)}</b>.`;
        if (st.r + 1 >= s.tandas.length) { g.finish(txt); return; }
        g.say(`Tanda ${st.r + 1} terminada. ${txt}`);
        ok.disabled = false; ok.textContent = R.tipo === 'fichas' ? 'Siguientes letras' : 'Siguientes';
        await new Promise((r) => { cont = r; }); cont = null; ok.textContent = 'Enviar';
        st.r++; st.n = 0; st.found = []; st.last = ''; pon();
        g.turn((g.first + st.r) % 2);
      },
    });
    pon();
    return { state: () => st, espera: W.espera, agotado: (i) => W.agotado(i), turn(i) { g.mid(`${st.r + 1} de ${s.tandas.length}`, 'tandas'); W.start(i); } };
  },
};
