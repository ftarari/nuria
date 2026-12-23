// Cuatro grupos: dieciséis palabras y cuatro grupos de cuatro. Las palabras se eligen a propósito para que muchas parezcan
// de varios grupos; el ordenador comprueba, con el banco entero, que solo hay una forma de repartirlas.
import { h, tap, toast, rules } from '../ui.js';
import { gbar, gbtn, borrar, terminar } from '../botones.js';
import { shuffle, pick, tier, weighted } from '../util.js';
import { anim, deal, flip, ghostFly, pop, burst } from '../anim.js';
import B, { JUEGOS, YO } from './grupos-banco.js';

const split = (s) => s.split(' ').filter(Boolean);
let G = null, DE = null, LIGA = null; // grupos; de qué grupos es cada palabra (2, claramente; 1, dudosa); cuántas palabras comparten dos grupos
function banco() {
  if (G) return;
  const raw = Object.fromEntries(B.map((b) => [b[0], split(b[3])]));
  G = [...B.map(([id, name, t, w, f]) => ({ id, name, t, words: split(w), weak: new Set(split(f).flatMap((x) => (x[0] === '@' ? raw[x.slice(1)] : [x]))) })),
    { id: 'yo', name: 'Van detrás de «yo»', t: 3, words: split(YO[0]), weak: new Set(split(YO[1])) },
    ...JUEGOS.map((g) => ({ id: g.id, name: g.name, t: 3, words: split(g.words), es: g.es, quiza: g.quiza, weak: new Set() }))];
  DE = new Map();
  for (const w of new Set(G.flatMap((g) => g.words))) DE.set(w, G.map((g) => (g.words.includes(w) || (g.es && g.es(w)) ? 2 : g.weak.has(w) || (g.quiza && g.quiza(w)) ? 1 : 0)));
  // Con los juegos de letras coinciden palabras por pura casualidad: ahí el parecido cuenta poco
  LIGA = G.map((a, i) => G.map((b, j) => (i === j ? 0 : (a.es || b.es ? 0.3 : 1) * (a.words.filter((w) => DE.get(w)[j]).length + b.words.filter((w) => DE.get(w)[i]).length))));
}
const PESO = (g, k) => (k === 2 ? 1 : 0.7) * (G[g].es ? 0.4 : 1); // cuánto engaña una palabra que también podría ser del grupo g
// Formas de repartir las 16 palabras en los cuatro grupos, de cuatro en cuatro (se deja de contar en 2)
function repartos(ws, four) {
  const can = ws.map((w) => four.map((g) => DE.get(w)[g] > 0)).sort((a, b) => a.filter(Boolean).length - b.filter(Boolean).length), left = [4, 4, 4, 4];
  let n = 0;
  const go = (k) => { if (k === 16) { n++; return; } for (let g = 0; g < 4 && n < 2; g++) if (can[k][g] && left[g]) { left[g]--; go(k + 1); left[g]++; } };
  go(0); return n;
}
const TEMA = { semanasanta: ['procesion', 'iglesia', 'clero'], betis: ['futbol', 'puestos'], pintura: ['taller2', 'cuadros', 'colores'], cine: ['cine', 'teatro', 'tele'], musica: ['instrumentos', 'partitura', 'figuras', 'voces', 'flamenco', 'guitarra', 'bailes'], guadalcanal: ['olivar', 'arboles', 'relieve', 'vias', 'calle', 'aves'] };
// Por nivel: cuántos grupos de cada dificultad (1, 2 y 3) y cuánto tienen que engañar las palabras
export const nivelGru = (lv) => tier(lv, [[4, 0, 0, 0], [3, 1, 0, 1.5], [2, 2, 0, 3], [2, 1, 1, 4.5], [1, 2, 1, 6], [1, 2, 1, 7.5], [1, 1, 2, 9], [0, 2, 2, 10.5], [0, 2, 2, 12], [0, 1, 3, 13.5]]);
const cap = (w) => w[0].toUpperCase() + w.slice(1);
const LIMITE = 260; // milisegundos que se dedican, como mucho, a buscar un tablero mejor
let ultimos = [], vistas = []; // grupos y palabras de los últimos tableros, para no repetir

function tablero(lv, theme) {
  banco();
  const [a, b, c, goal] = nivelGru(lv), want = [...Array(a).fill(1), ...Array(b).fill(2), ...Array(c).fill(3)], t0 = Date.now(), wish = theme && Math.random() < 0.5 ? TEMA[theme] : null;
  let best = null, bv = 1e9;
  for (let k = 0; k < 400 && bv > 0.6 && !(best && Date.now() - t0 > LIMITE); k++) {
    // Los cuatro grupos: en los niveles altos, que compartan palabras; en el primero, que no se parezcan
    const four = [], ts = shuffle(want);
    if (wish) { const id = pick(wish), g = G.findIndex((x) => x.id === id), at = g < 0 ? -1 : ts.findIndex((t) => t >= G[g].t); if (at >= 0) { four.push(g); ts.splice(at, 1); } }
    for (const t of ts) {
      const l = [...G.keys()].filter((g) => G[g].t === t && !four.includes(g) && !(G[g].es && four.some((o) => G[o].es)) && !ultimos.includes(G[g].id)), w = (g) => { const x = four.reduce((s, o) => s + LIGA[g][o], 0), alone = four.some((o) => !LIGA[g][o]); return lv <= 1 ? (x > 1 ? 0.001 : 1) : !four.length ? 1 : (Math.min(x, goal * 1.6) + 0.15) * (alone && lv > 4 ? 0.4 : 1); };
      four.push(weighted(l, w));
    }
    for (let q = 0; q < 14; q++) {
      const used = new Set(), sets = [null, null, null, null];
      for (const i of shuffle([0, 1, 2, 3])) {
        const l = G[four[i]].words.filter((w) => !used.has(w)), got = [];
        while (got.length < 4 && l.length) {
          const w = weighted(l, (x) => { const de = DE.get(x), n = four.reduce((s, g, j) => s + (j === i || !de[g] ? 0 : PESO(g, de[g])), 0); return lv <= 1 ? (n ? 0.0001 : 1) : (0.12 + n * goal * 0.35) * (vistas.includes(x) ? 0.25 : 1); });
          l.splice(l.indexOf(w), 1); got.push(w); used.add(w);
        }
        sets[i] = got;
      }
      if (sets.some((x) => x.length < 4)) continue;
      const ws = sets.flat(); if (repartos(ws, four) !== 1) continue;
      // Un quinto grupo del banco no puede valer también. Si solo tiene tres palabras en el tablero, es un buen engaño
      let v = 0, bad = false, tied = [0, 0, 0, 0];
      ws.forEach((w, n) => { const de = DE.get(w), m = Math.floor(n / 4); let s = 0; four.forEach((g, j) => { if (j !== m && de[g]) { s = Math.max(s, PESO(g, de[g])); tied[j] = 1; } }); v += s; });
      for (let g = 0; g < G.length && !bad; g++) if (!four.includes(g)) {
        const at = ws.map((w, n) => (DE.get(w)[g] === 2 ? Math.floor(n / 4) : -1)).filter((x) => x >= 0);
        if (at.length >= 4 && new Set(at).size > 1) bad = true; else if (at.length === 3 && new Set(at).size > 1 && !G[g].es) v += 0.9;
      }
      if (bad) continue;
      const d = Math.abs(v - goal) + (lv >= 5 ? 1.5 * tied.filter((x) => !x).length : 0);
      if (d < bv) { bv = d; best = { four, sets, v }; }
    }
  }
  if (!best) return null;
  ultimos = [...best.four.map((g) => G[g].id), ...ultimos].slice(0, 20); vistas = [...best.sets.flat(), ...vistas].slice(0, 160);
  const groups = best.four.map((g, i) => ({ name: G[g].name, t: G[g].t, id: G[g].id, words: best.sets[i].map(cap) }));
  return { groups, tiles: shuffle(groups.flatMap((g, gi) => g.words.map((w) => ({ w, g: gi })))), v: best.v, items: [] };
}

const COLORS = ['g1', 'g2', 'g3', 'g4'];
export const grupos = {
  id: 'grupos', fam: 'lang', name: 'Cuatro grupos', themed: false, ambient: true, game: true,
  gen: ({ lv, theme, mode }) => tablero(mode === 'mission' ? Math.min(lv, 8) : lv, theme),
  mount(el, s, done) {
    rules(el, 'Forma cuatro grupos de cuatro palabras', 'Elige cuatro que tengan algo en común y pulsa «Enviar».');
    const solvedBox = h('div', { class: 'gsolved' }), grid = h('div', { class: 'ggrid' }), info = h('div', { class: 'count ginfo' }, '');
    let tiles = s.tiles.slice(), sel = new Set(), mistakes = 0, hints = 0, solved = [], gaveUp = false, mine = 0;
    const tried = new Set(), told = []; // intentos ya hechos y grupos cuyo nombre se ha dado como pista
    const draw = () => {
      grid.innerHTML = '';
      tiles.forEach((t) => {
        const b = h('button', { class: 'gtile' + (sel.has(t) ? ' sel' : '') + (t.w.length > 7 ? ' long' : '') + (t.w.length > 9 ? ' xlong' : ''), type: 'button', 'data-k': t.w, 'aria-pressed': String(sel.has(t)) }, t.w);
        tap(b, () => { if (sel.has(t)) sel.delete(t); else if (sel.size < 4) sel.add(t); draw(); pop(tileFor(t), { to: 1.05, ms: 170 }); }, 60);
        grid.append(b);
      });
      check.disabled = sel.size !== 4;
      info.textContent = mistakes ? `Intentos fallidos: ${mistakes}` : '';
    };
    const tileFor = (t) => grid.children[tiles.indexOf(t)];
    const tips = h('div', { class: 'gtips' });
    const tipsDraw = () => tips.replaceChildren(...told.filter((g) => !solved.includes(g)).map((g) => h('span', {}, s.groups[g].name)));
    const reveal = (gi) => {
      const g = s.groups[gi], going = tiles.filter((t) => t.g === gi).map((t) => { const b = tileFor(t); return [b, b.getBoundingClientRect()]; });
      solved.push(gi);
      const band = h('div', { class: 'gband ' + COLORS[solved.length - 1] }, h('b', {}, g.name), h('span', {}, g.words.join(' · ')));
      // Las cuatro palabras vuelan a su banda y las demás se recolocan
      flip(() => grid.children, () => {
        solvedBox.append(band); tipsDraw();
        going.forEach(([b, from], k) => ghostFly(b, band, { from, delay: k * 35, scale: .7, fade: true, ms: 360 }));
        tiles = tiles.filter((t) => t.g !== gi); draw();
      }, { ms: 340, enter: false });
      anim(band, [{ opacity: 0, scale: .9 }, { opacity: 1, scale: 1 }], { duration: 300, delay: 160 }); burst(band, { delay: 260, n: 16 });
    };
    const finish = () => {
      const sc = gaveUp ? Math.max(0, 0.18 * mine - 0.03 * hints) : Math.max(0.4, 1 - 0.08 * mistakes - 0.1 * hints), l = [mistakes && `${mistakes} ${mistakes === 1 ? 'intento fallido' : 'intentos fallidos'}`, hints && `${hints} ${hints === 1 ? 'pista' : 'pistas'}`].filter(Boolean);
      setTimeout(() => done({ score: sc, text: gaveUp ? 'Aquí tienes los cuatro grupos.' : l.length ? `¡Resuelto! Con ${l.join(' y ')}.` : '¡Resuelto sin ningún fallo!' }), 1000);
    };
    const check = h('button', { class: 'btn', type: 'button', disabled: true }, 'Enviar');
    tap(check, () => {
      if (sel.size !== 4) return;
      const key = [...sel].map((t) => t.w).sort().join(), cnt = {}; for (const t of sel) cnt[t.g] = (cnt[t.g] || 0) + 1;
      const best = Math.max(...Object.values(cnt));
      if (best === 4) { const gi = [...sel][0].g; sel = new Set(); reveal(gi); if (solved.length === 3) reveal(tiles[0].g); if (solved.length === 4) finish(); return; }
      if (tried.has(key)) { toast('Esas cuatro ya las has probado.'); return; }
      tried.add(key); mistakes++;
      grid.classList.remove('shake'); void grid.offsetWidth; grid.classList.add('shake');
      toast(best === 3 ? '¡Casi! Te falta una.' : 'Esas cuatro no forman grupo.'); draw();
    });
    // Pista: dice qué tiene en común uno de los grupos que faltan, empezando por el más difícil
    const hint = () => {
      if (solved.length === 4) return;
      const g = [0, 1, 2, 3].filter((x) => !solved.includes(x) && !told.includes(x)).sort((x, y) => s.groups[y].t - s.groups[x].t)[0];
      if (g == null) { toast('Ya sabes qué tienen en común todos los grupos que faltan.'); return; }
      told.push(g); hints++; flip(() => grid.children, tipsDraw, { ms: 220, enter: false }); pop(tips.lastElementChild, { from: .7 });
    };
    const give = terminar(() => { if (solved.length === 4) return; gaveUp = true; mine = solved.length; sel = new Set(); for (let gi = 0; gi < 4; gi++) if (!solved.includes(gi)) reveal(gi); finish(); });
    el.append(solvedBox, tips, grid, info, h('div', { class: 'grow' }), check, gbar(borrar(() => { sel.delete([...sel].pop()); draw(); }, () => { sel = new Set(); draw(); }), gbtn('Mezclar', () => flip(() => grid.children, () => { tiles = shuffle(tiles); draw(); }, { ms: 420, step: 10 }), 'ghost', 'mezclar'), gbtn('Pista', hint, 'ghost', 'pista'), give));
    draw(); deal(grid.children, { from: 'crece', step: 26 });
  },
};
