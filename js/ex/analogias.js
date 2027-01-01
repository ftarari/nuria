// Analogías: varias a la vez, con un hueco cada una, y debajo las palabras que faltan mezcladas con otras que tientan.
import { h, tap } from '../ui.js';
import { pick, rnd, shuffle, esc } from '../util.js';
import { escalera, peldano, azar } from '../niveles.js';
import { deal, pop, wiggle, flyIn, touch } from '../anim.js';
import { gbar, gbtn, borrar, terminar } from '../botones.js';
import { BANCO } from './analogias-banco.js';
import { arrastra } from '../arrastre.js';

const FILAS = BANCO.split('\n').filter(Boolean).map((l) => { const [t, a, b, c, d, tientan, une] = l.split('|'); const x = { t: +t, a, b, c, d, tientan: tientan.split(',').map((w) => w.trim()), une }; x.todas = [a, b, c, d, ...x.tientan]; return x; });
// n: comparaciones · s: palabras que sobran · m y d: comparaciones menos corrientes y rebuscadas · g: las que pueden venir dadas la vuelta · v: veces
// que se puede enviar. Con decimales, unas partidas traen una más que otras
export const NIVELES = escalera({ n: 3, s: 1, m: 0, d: 0, g: 0, v: 3 }, `
  s g+.5 g+.5 m+.5 g+.5                       n m+.5 g+.5 m+.5 g                          s m+.5 g v- m+.5                m+.5 m+.25 m+.25 m+.25 m+.25    n,g m+.25 m+.25 m+.25 m+.25
  d+.35,m-.35 d+.35,m-.35 d+.35,m-.35 d+.35,m-.35 d+.35,m-.35     s d+.4,m-.4 d+.4,m-.4 d+.4,m-.4 d+.4,m-.4       d+.4,m-.4 d+.4,m-.4 d+.4,m-.4 d+.4,m-.4 d=5,m=0
  s+.5 s+.5 s+.5 s+.5 v-,s-2                  s+.5 s+.5 s+.5 s+.5`);
// La misma relación se puede contar de cuatro maneras, y el hueco cambia de sitio. null es el hueco
const FORMAS = [(x) => [x.a, x.b, x.c, null], (x) => [x.c, null, x.a, x.b], (x) => [x.b, x.a, null, x.c], (x) => [null, x.c, x.b, x.a]];

export const analogias = {
  id: 'analogias', fam: 'lang', name: 'Analogías', themed: false,
  gen({ lv, recent }) {
    const E = peldano(lv, NIVELES), { n } = E, sobran = azar(E.s), d = Math.min(n, azar(E.d)), m = Math.min(n - d, azar(E.m)), vueltas = azar(E.g), l = [];
    for (let t = 0; t < 400 && l.length < n; t++) {
      const dif = l.length < d ? 3 : l.length < d + m ? 2 : 1, op = FILAS.filter((x) => x.t === dif && l.every((y) => x.une !== y.une && !x.todas.some((w) => y.todas.includes(w)))), frescas = op.filter((x) => !recent.has('ag:' + x.c));
      if (op.length) l.push(pick(frescas.length ? frescas : op));
    }
    if (l.length < n) return null;
    l.sort(() => Math.random() - 0.5);
    const tientan = l.flatMap((x) => shuffle(x.tientan).slice(0, Math.ceil(sobran / n)));
    return { filas: l.map((x, i) => ({ d: x.d, une: x.une, forma: FORMAS[i < n - vueltas ? 0 : rnd(4)](x) })), veces: E.v, palabras: shuffle([...l.map((x) => x.d), ...shuffle(tientan).slice(0, sobran)]), items: l.map((x) => 'ag:' + x.c) };
  },
  mount(el, s, done) {
    const n = s.filas.length, F = s.filas.map((f) => ({ ...f, k: null, ok: 0 })); let vez = 0, act = 0, fin = false, espera = false;
    const vidas = h('span', { class: 'vidas', role: 'img' }), sub = h('small', {}, `Sobran ${s.palabras.length - n} de las palabras de abajo.`.replace('Sobran 1 de', 'Sobra 1 de'));
    const cab = h('div', { class: 'instr conv' }, h('div', {}, 'Completa las comparaciones', sub), vidas);
    const lista = h('div', { class: 'ans' }), pool = h('div', { class: 'pals' });
    const pal = s.palabras.map((w, k) => { const b = h('button', { class: 'pal' + (w.length > 11 ? ' l2' : w.length > 9 ? ' l1' : ''), type: 'button' }, w); tap(b, () => pon(k), 40); pool.append(b);
      // También se lleva hasta su línea
      return arrastra(b, { que: () => !fin && !espera && !b.disabled, donde: (u) => { const i = F.findIndex((f) => f.el.contains(u)); return i >= 0 && !F[i].ok ? F[i].el : null; }, suelta: (c) => { if (!c) return; act = F.findIndex((f) => f.el === c); F[act].k = null; pon(k, true); } }); });
    F.forEach((f, i) => {
      f.hueco = h('span', { class: 'an-h' }); const p = (w) => (w == null ? f.hueco : h('b', {}, w));
      f.el = h('button', { class: 'an', type: 'button' }, h('span', {}, p(f.forma[0]), ' es a ', p(f.forma[1])), h('span', {}, 'como ', p(f.forma[2]), ' es a ', p(f.forma[3])));
      tap(f.el, () => { if (fin || espera || f.ok) return; f.k = null; act = i; pinta(); }, 60); lista.append(f.el);
    });
    const env = gbtn('Enviar', envia, ''), bBorrar = borrar(() => { const i = F.findLastIndex((f) => !f.ok && f.k != null); if (i >= 0 && !espera) { F[i].k = null; act = i; pinta(); } }, () => { if (espera) return; F.forEach((f) => { if (!f.ok) f.k = null; }); act = F.findIndex((f) => !f.ok); pinta(); });
    const bar = gbar(bBorrar, env, terminar(() => { if (!fin) { fin = true; sale(); } }));
    const dos = h('div', { class: 'an-2' }, lista, pool); el.append(cab, dos, h('div', { class: 'grow' }), bar);

    function pinta() {
      F.forEach((f, i) => { f.hueco.textContent = f.k == null ? '\u00a0' : s.palabras[f.k]; f.el.classList.toggle('on', !fin && i === act && !f.ok); f.el.classList.toggle('ok', !!f.ok); f.el.classList.toggle('con', f.k != null); });
      pal.forEach((b, k) => { const u = F.some((f) => f.k === k); b.disabled = u || fin; b.classList.toggle('ida', u); });
      env.disabled = fin || F.some((f) => f.k == null); vidas.replaceChildren(...Array.from({ length: s.veces }, (_, i) => h('i', { class: i < s.veces - vez ? 'on' : null }))); vidas.setAttribute('aria-label', `Puedes enviar ${s.veces - vez} veces`);
    }
    function pon(k, llevada) {
      if (fin || espera || F.some((f) => f.k === k)) return;
      if (act < 0 || F[act].ok || F[act].k != null) act = F.findIndex((f) => f.k == null);
      if (act < 0) return;
      const f = F[act], de = pal[k].getBoundingClientRect(); f.k = k; const sig = F.findIndex((x) => x.k == null); act = sig; pinta(); if (llevada) pop(f.hueco, { from: 0.8 }); else flyIn(f.hueco, de, { ms: 200, size: false });
    }
    function envia() {
      if (fin || espera || F.some((f) => f.k == null)) return;
      vez++; const mal = [];
      F.forEach((f) => { if (f.ok) return; if (s.palabras[f.k] === f.d) { f.ok = vez; pop(f.el, { to: 1.03 }); } else mal.push(f); });
      if (!mal.length) { touch(); acaba(); return; }
      espera = true; act = -1; pinta(); env.disabled = true; mal.forEach((f) => { f.el.classList.add('mal'); wiggle(f.el, 4); });
      setTimeout(() => {
        espera = false; if (fin) return; if (vez >= s.veces) { acaba(); return; }
        mal.forEach((f) => { f.el.classList.remove('mal'); f.k = null; }); act = F.indexOf(mal[0]); sub.textContent = mal.length === 1 ? 'Queda una por acertar.' : `Quedan ${mal.length} por acertar.`; pinta();
      }, 1300);
    }
    // Al acabar, en lugar de las palabras sale qué tienen en común las dos mitades de cada una
    function acaba() {
      fin = true; pinta(); const bien = F.filter((f) => f.ok).length; cab.firstElementChild.firstChild.textContent = bien === n ? '¡Todas bien!' : `Has acertado ${bien} de ${n}`; sub.textContent = 'Debajo, lo que se parecen las dos mitades:';
      F.forEach((f) => { f.el.classList.remove('mal'); if (!f.ok) { f.el.classList.add('falta'); f.hueco.textContent = f.d; } f.el.append(h('small', {}, f.une)); });
      const b = h('button', { class: 'btn mt', type: 'button' }, 'Ver el resultado'); tap(b, sale); pool.remove(); dos.classList.add('sola'); bar.replaceWith(b); pop(b, { from: .9 });
    }
    const VALE = [0, 1, 0.6, 0.35];
    function sale() {
      const bien = F.filter((f) => f.ok).length, faltan = F.filter((f) => !f.ok);
      done({ score: F.reduce((t, f) => t + VALE[f.ok], 0) / n, text: `Has completado ${bien} de ${n}${bien === n && vez === 1 ? ' a la primera' : ''}.${faltan.length ? ` Faltaba${faltan.length > 1 ? 'n' : ''} ${faltan.map((f) => `«${esc(f.d)}»`).join(', ')}.` : ''}` });
    }
    pinta(); deal([...lista.children, ...pal], { step: 22 });
  },
};
export default [analogias];
