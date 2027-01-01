// Sinónimos y antónimos: dos tableros de palabras revueltas. En el primero hay que emparejar las que significan lo mismo y en el segundo,
// las contrarias. Casi siempre sobran algunas, puestas para despistar.
import { h, tap } from '../ui.js';
import { pick, sample, shuffle } from '../util.js';
import { escalera, peldano, entre } from '../niveles.js';
import { deal, pop, flip, flyIn, wiggle, burst, touch } from '../anim.js';
import { gbar, terminar } from '../botones.js';
import { BANCO, PARIENTES } from './sinonimos-banco.js';

const lista = (t) => t.split(',').map((x) => x.trim()).filter(Boolean);
const GRUPOS = BANCO.split('\n').filter(Boolean).map((l) => { const [t, sin, ant, otras] = l.split('|'); return { t: +t, id: lista(sin)[0], sin: lista(sin), ant: lista(ant), otras: lista(otras) }; });
GRUPOS.forEach((g) => { g.todas = new Set([...g.sin, ...g.ant, ...g.otras]); g.lejos = new Set(); });
for (const l of PARIENTES.split('\n').filter(Boolean).map(lista)) for (const g of GRUPOS) if (l.includes(g.id)) l.forEach((x) => g.lejos.add(x));
// ¿Pueden salir juntos dos grupos? No, si tratan de lo mismo o comparten una palabra
const juntos = (a, b) => !a.lejos.has(b.id) && ![...a.todas].some((w) => b.todas.has(w));

// Entre los dos tableros: p, parejas · s, palabras que sobran · m y d, parejas de palabras menos corrientes y de las raras · f, fallos que se permiten
export const NIVELES = escalera({ p: 8, s: 0, m: 0, d: 0, f: 10 }, `
  p s p s m                   p m p m m                   s m m s m+2                 s m+2 f- m+2,s f-           p,m d,m- p,m d,m- d,m-
  d,m- d,m- d,m- d,m- s       d,m- d,m- s d,m- d,m-       p,m d,m- d,m- p,m d,m-      f- d,m- d,m- f- s           s f- s f-`);
// ts: la dificultad de cada pareja del tablero
function tablero(modo, [n, d, ts, vidas], fuera, recent) {
  const elegidos = [];
  for (let t = 0; t < 600 && elegidos.length < n; t++) {
    const dif = ts[elegidos.length], l = GRUPOS.filter((g) => g.t === dif && !fuera.has(g.id) && !elegidos.includes(g) && elegidos.every((x) => juntos(x, g))), frescos = l.filter((g) => !recent.has('sa:' + g.id));
    if (l.length) elegidos.push(pick(frescos.length ? frescos : l));
  }
  if (elegidos.length < n) return null;
  const parejas = elegidos.map((g) => (modo === 'igual' ? sample(g.sin, 2) : [pick(g.sin), pick(g.ant)]));
  // Las que sobran son del mismo asunto que alguna pareja; entre sinónimos, también valen los contrarios
  const sobran = sample(elegidos, d).map((g) => pick(modo === 'igual' && Math.random() < 0.55 ? g.ant : g.otras));
  const fichas = shuffle([...parejas.flat(), ...sobran]);
  if (new Set(fichas).size < fichas.length || cruces(modo, fichas) !== n) return null;
  return { modo, parejas, sobran, vidas, fichas, ids: elegidos.map((g) => g.id) };
}
// Cuántas parejas buenas se pueden hacer con esas palabras, mirando todos los grupos: tienen que ser justo las previstas
function cruces(modo, fichas) {
  let n = 0;
  for (let i = 0; i < fichas.length; i++) for (let j = i + 1; j < fichas.length; j++) {
    const a = fichas[i], b = fichas[j];
    if (GRUPOS.some((g) => (modo === 'igual' ? g.sin.includes(a) && g.sin.includes(b) : (g.sin.includes(a) && g.ant.includes(b)) || (g.sin.includes(b) && g.ant.includes(a))))) n++;
  }
  return n;
}

export const sinonimos = {
  id: 'sinonimos', fam: 'lang', name: 'Sinónimos y antónimos', themed: false,
  gen({ lv, recent }) {
    const E = peldano(lv, NIVELES), [P, S] = [entre(E.p, 2), entre(E.s, 2)], V = [Math.ceil(E.f / 2), Math.floor(E.f / 2)], ts = shuffle(Array.from({ length: E.p }, (_, i) => (i < E.d ? 3 : i < E.d + E.m ? 2 : 1)));
    const niv = (i) => [P[i], S[i], i ? ts.slice(P[0]) : ts.slice(0, P[0]), V[i]];
    for (let t = 0; t < 60; t++) { const a = tablero('igual', niv(0), new Set(), recent), b = a && (tablero('contrario', niv(1), new Set(a.ids), recent) || tablero('contrario', niv(1), new Set(a.ids), recent)); if (b) return { tableros: [a, b], items: [...a.ids, ...b.ids].map((x) => 'sa:' + x) }; }
    return null;
  },
  mount(el, s, done) {
    let k = 0, puntos = 0, fallosTot = 0, hechasTot = 0; const total = s.tableros.reduce((a, t) => a + t.parejas.length, 0);
    const caja = h('div', { class: 'ronda' }); el.append(caja);
    const monta = () => {
      const t = s.tableros[k], n = t.parejas.length, signo = t.modo === 'igual' ? '=' : '≠'; let sel = null, fallos = 0, hechas = 0, fin = false;
      const pareja = (a, b) => t.parejas.find((p) => p.includes(a) && p.includes(b));
      const vidas = h('span', { class: 'vidas', role: 'img' }), info = h('small', {}, t.sobran.length ? `${n} parejas. ${t.sobran.length === 1 ? 'Sobra una palabra.' : `Sobran ${t.sobran.length} palabras.`}` : `${n} parejas`);
      const cab = h('div', { class: 'instr conv' }, h('div', {}, t.modo === 'igual' ? 'Junta las que significan lo mismo' : 'Junta las que significan lo contrario', info), vidas);
      const pinta = () => { vidas.replaceChildren(...Array.from({ length: t.vidas }, (_, i) => h('i', { class: i < t.vidas - fallos ? 'on' : null }))); vidas.setAttribute('aria-label', `Te quedan ${t.vidas - fallos} fallos`); };
      const grid = h('div', { class: 'pals' }), listas = h('div', { class: 'duos' });
      const fichas = t.fichas.map((w) => { const b = h('button', { class: 'pal' + (w.length > 11 ? ' l2' : w.length > 9 ? ' l1' : ''), type: 'button' }, w); b._w = w; tap(b, () => toca(b), 60); grid.append(b); return b; });
      const duo = (p, cls = '') => h('div', { class: 'duo ' + cls }, h('b', {}, p[0]), h('i', {}, signo), h('b', {}, p[1]));
      function toca(b) {
        if (fin || b.disabled) return;
        if (sel === b) { b.classList.remove('sel'); sel = null; return; }
        if (!sel) { sel = b; b.classList.add('sel'); return; }
        const a = sel; sel = null; a.classList.remove('sel'); const p = pareja(a._w, b._w);
        if (p) {
          touch(); hechas++; hechasTot++; a.disabled = b.disabled = true; const de = a.getBoundingClientRect(); burst(b, { n: 8, spread: 34 });
          const d = duo([a._w, b._w]);
          flip(() => [...grid.children, ...listas.children], () => { a.remove(); b.remove(); listas.append(d); }, { ms: 240, enter: false }); flyIn(d, de, { size: false });
          if (hechas === n) acaba();
        } else {
          fallos++; fallosTot++; pinta(); for (const x of [a, b]) { x.classList.add('mal'); wiggle(x); setTimeout(() => x.classList.remove('mal'), 600); }
          if (fallos >= t.vidas) acaba();
        }
      }
      function acaba() {
        fin = true; puntos += Math.max(0, hechas - fallos * 0.35); bot.remove();
        const quedan = t.parejas.filter((p) => fichas.some((f) => f.isConnected && f._w === p[0]) && fichas.some((f) => f.isConnected && f._w === p[1]));
        setTimeout(() => {
          fichas.forEach((f) => { if (f.isConnected && !t.sobran.includes(f._w)) f.remove(); else if (f.isConnected) { f.disabled = true; f.classList.add('sobra'); } });
          if (!t.sobran.length) grid.remove();
          quedan.forEach((p) => listas.append(duo(p, 'falta'))); info.textContent = t.sobran.length ? `${t.sobran.length === 1 ? 'La que sobraba' : 'Las que sobraban'}:` : '';
          cab.firstElementChild.firstChild.textContent = hechas === n ? '¡Todas las parejas!' : `Se acabaron los intentos: ${hechas} de ${n}`;
          const b = h('button', { class: 'btn mt', type: 'button' }, k < s.tableros.length - 1 ? 'Ahora, los contrarios' : 'Ver el resultado');
          tap(b, () => { if (++k < s.tableros.length) { caja.replaceChildren(); monta(); } else fuera(); }); caja.append(b); pop(b, { from: .9 });
        }, 500);
      }
      const bot = gbar(terminar(() => { if (fin) return; fin = true; fuera(); }));
      caja.append(cab, grid, listas, h('div', { class: 'grow' }), bot); pinta(); deal(fichas, { from: 'crece', step: 18 });
    };
    const fuera = () => done({ score: Math.max(0, puntos / total), text: `Has juntado ${hechasTot} de ${total} parejas${fallosTot ? `, con ${fallosTot} ${fallosTot === 1 ? 'fallo' : 'fallos'}` : ' sin un solo fallo'}.` });
    monta();
  },
};
export default [sinonimos];
