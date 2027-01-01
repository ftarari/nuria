// Palabra intrusa: cinco rondas. Todas las palabras parecen encajar; hay que dar con la que sobra. Al subir de nivel hay más palabras, más de
// una que sobra, grupos con más trampa y más rondas en las que hay que decir también qué tienen en común las demás.
import { h, tap, options, markAnswer } from '../ui.js';
import { gbar, gbtn } from '../botones.js';
import { pick, sample, shuffle, esc } from '../util.js';
import { escalera, peldano, entre } from '../niveles.js';
import { deal, pop, burst, wiggle } from '../anim.js';
import { plain } from '../content.js';
import { BANCO } from './intrusa-banco.js';

const lista = (t) => t.split(',').map((x) => x.trim());
// «palabra: por qué», separadas por punto y coma
const pares = (t) => (t || '').split(';').filter((x) => x.trim()).map((x) => { const i = x.indexOf(':'); return [x.slice(0, i).trim(), x.slice(i + 1).trim()]; });
const GRUPOS = BANCO.trim().split('\n').map((l) => { const [t, bien, sobra, une, falsa, nota] = l.split('|'); return { t: +t, bien: lista(bien), sobra: pares(sobra), une, falsa, nota: pares(nota) }; });

// Otras razones, de las que se comprueban mirando las letras: [razón, a cuántas de estas palabras les pasa]
const a = (f) => (l) => l.filter((w) => f(plain(w), w)).length, iguales = (f) => (l) => { const n = {}; l.forEach((w) => { const c = f(plain(w)); n[c] = (n[c] || 0) + 1; }); return Math.max(...Object.values(n)); };
const FORMAS = [
  ['Llevan las cinco vocales', a((w) => [...'aeiou'].every((v) => w.includes(v)))], ['Se leen igual del derecho y del revés', a((w) => w === [...w].reverse().join(''))],
  ['Empiezan por una nota musical', a((w) => /^(do|re|mi|fa|sol|la|si)/.test(w))], ['Acaban en vocal', a((w) => /[aeiou]$/.test(w))], ['Llevan tilde', a((w, t) => /[áéíóú]/.test(t))],
  ['Tienen el mismo número de letras', iguales((w) => w.length)], ['Empiezan por la misma letra', iguales((w) => w[0])],
  ['Tienen alguna letra repetida', a((w) => new Set(w).size < w.length)], ['No llevan la letra «e»', a((w) => !w.includes('e'))], ['Llevan la letra «a»', a((w) => w.includes('a'))], ['Llevan la letra «o»', a((w) => w.includes('o'))],
];
// La que más tienta: una que cumplen casi todas las palabras que van juntas, pero no todas
const casi = (bien, menos) => pick(FORMAS.map(([x, f]) => [x, f(bien)]).filter(([x, n]) => n < bien.length && !menos.includes(x)).sort((p, q) => q[1] - p[1]).slice(0, 2))[0];
// Entre las cinco rondas: p, palabras · s, cuántas de ellas sobran · m y d, rondas con un grupo de los de trampa y de los de mucha · r, rondas en
// las que se pregunta también la razón · z, en cuántas de ellas hay cuatro razones en vez de tres
export const RONDAS = 5;
export const NIVELES = escalera({ p: 25, s: 5, m: 0, d: 0, r: 0, z: 0 }, `
  p p r p p            p+2 m p+2 r m         p+2 m r p+2 m,r       r,s s,p s,m s,p s    p+2 d,m- p+2 p p
  p d,m- p+2 p d,m-    s d,m- s+2 d,m- s+2   p p p+2 p p           p p z p+2 p          z z z z`);
const NUM = ['', 'una', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete'], letra = (n) => NUM[n][0].toUpperCase() + NUM[n].slice(1);
const enLista = (l) => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} y ${l[l.length - 1]}`;
// La letra encoge según la palabra más larga de cada botón, para que no se corte
const ancha = (t) => { const n = Math.max(...t.split(' ').map((x) => x.length)); return n > 12 ? 'l3' : n > 10 ? 'l2' : n > 8 || t.length > 14 ? 'l1' : ''; };

export const intrusa = {
  id: 'intrusa', fam: 'lang', name: 'Palabra intrusa', themed: false,
  gen({ lv, recent }) {
    const E = peldano(lv, NIVELES), usados = new Set(), N = entre(E.p, RONDAS), K = entre(E.s, RONDAS), rondas = N.map((n, i) => {
      const k = K[i], t = i >= RONDAS - E.d ? 3 : i >= RONDAS - E.d - E.m ? 2 : 1, pide = i >= RONDAS - E.r;
      const l = GRUPOS.filter((g) => g.t === t && !usados.has(g) && g.bien.length >= n - k && g.sobra.length >= k), frescos = l.filter((g) => !recent.has('in:' + g.bien[0])), g = pick(frescos.length ? frescos : l); usados.add(g);
      const bien = sample(g.bien, n - k), sobra = sample(g.sobra, k), palabras = shuffle([...bien, ...sobra.map((x) => x[0])]);
      const otra = casi(bien, [g.une, g.falsa]), razones = shuffle([g.une, g.falsa, otra, ...(pide && i >= RONDAS - E.z ? [casi(bien, [g.une, g.falsa, otra])] : [])]);
      return { palabras, sobra, une: g.une, nota: g.nota.filter(([w]) => bien.includes(w)), pide, razones, okR: razones.indexOf(g.une) };
    });
    return { rondas, items: [...usados].map((g) => 'in:' + g.bien[0]) };
  },
  mount(el, s, done) {
    const puntos = h('div', { class: 'rondas', 'aria-hidden': 'true' }, ...s.rondas.map(() => h('i', {}))), caja = h('div', { class: 'ronda' });
    el.append(puntos, caja); let k = 0, total = 0, bien = 0, razones = 0; const cuantas = s.rondas.reduce((a, r) => a + r.sobra.length, 0), piden = s.rondas.filter((r) => r.pide).length;
    const ronda = () => {
      const r = s.rondas[k], S = r.sobra.map((x) => x[0]), m = S.length, n = r.palabras.length; caja.replaceChildren(); [...puntos.children].forEach((p, i) => p.classList.toggle('ahora', i === k));
      const cab = h('div', { class: 'instr' }, m > 1 ? `Sobran ${NUM[m]} palabras. Las demás tienen algo en común.` : `${letra(n - 1)} de estas palabras tienen algo en común. ¿Cuál sobra?`), abajo = h('div', { class: 'ronda-b' });
      caja.append(cab);
      const cols = n > 8 ? 3 : 2, viste = (btns) => { btns.forEach((b, i) => { const a = ancha(r.palabras[i]); if (a) b.classList.add(a); }); deal(btns, { from: 'crece', step: 30 }); };
      const sigue = (hay) => { bien += hay; total += hay / m * (r.pide ? 0.65 : 1); if (r.pide) setTimeout(() => porque(hay), hay === m ? 450 : 1100); else fin(hay, hay === m); };
      if (m === 1) {
        const ok = r.palabras.indexOf(S[0]), o = options(caja, r.palabras, (i, btns) => { markAnswer(btns, i, ok); sigue(i === ok ? 1 : 0); }, { cols });
        o.wrap.classList.add('intr'); viste(o.btns);
      } else {
        // Varias que sobran: se señalan todas y se mandan juntas
        const sel = new Set(); let mandado = false;
        const btns = r.palabras.map((w, i) => { const b = h('button', { class: 'opt', type: 'button', 'aria-pressed': 'false' }, w); tap(b, () => {
          if (mandado) return; if (sel.has(i)) sel.delete(i); else if (sel.size < m) sel.add(i); else return wiggle(b);
          b.classList.toggle('sel', sel.has(i)); b.setAttribute('aria-pressed', sel.has(i)); env.disabled = sel.size !== m;
        }); return b; });
        const env = gbtn('Enviar', () => {
          if (mandado || sel.size !== m) return; mandado = true; const hay = [...sel].filter((i) => S.includes(r.palabras[i])).length;
          btns.forEach((b, i) => { const es = S.includes(r.palabras[i]), dicha = sel.has(i); b.classList.remove('sel'); b.classList.add(es ? 'ok' : dicha ? 'bad' : 'dim'); if (es && !dicha) b.classList.add('falto'); if (es && dicha) burst(b); else if (dicha) wiggle(b); });
          abajo.replaceChildren(); sigue(hay);
        }, ''); env.disabled = true;
        caja.append(h('div', { class: `opts intr c${cols}` }, ...btns)); viste(btns); abajo.append(gbar(env));
      }
      caja.append(abajo);
      // Segunda pregunta: qué une a las demás
      const porque = (hay) => {
        cab.textContent = hay === m ? `¡${m > 1 ? 'Esas son' : 'Esa es'}! ¿Y qué tienen en común las demás?` : `Sobraba${m > 1 ? 'n' : ''} ${enLista(S.map((w) => `«${w}»`))}. ¿Qué tienen en común las demás?`;
        const q = options(abajo, r.razones, (i, btns) => {
          markAnswer(btns, i, r.okR); if (i === r.okR) { total += 0.35; razones++; }
          setTimeout(() => { abajo.replaceChildren(); fin(hay, i === r.okR); }, i === r.okR ? 650 : 1300);
        });
        q.wrap.classList.add('razones'); deal(q.btns, { step: 40 });
      };
      const fin = (hay, todo) => {
        const p = puntos.children[k]; p.className = todo && hay === m ? 'si' : hay || (r.pide && todo) ? 'medio' : 'no'; pop(p, { to: 1.5 });
        cab.textContent = hay === m ? '¡Eso es!' : m > 1 ? `Has dado con ${hay ? NUM[hay] : 'ninguna'} de las ${NUM[m]}.` : `La que sobraba era «${S[0]}».`;
        const b = h('button', { class: 'btn', type: 'button' }, k < s.rondas.length - 1 ? 'Siguiente' : 'Ver el resultado');
        tap(b, () => { if (++k < s.rondas.length) ronda(); else termina(); });
        const linea = ([w, x]) => `<p><b>${esc(w)}</b>: ${esc(x)}.</p>`;
        const t = h('div', { class: 'explica', html: `<p><b>${esc(r.une)}.</b></p>` + r.sobra.map(linea).join('') + r.nota.map(linea).join('') }); abajo.replaceChildren(t, b); deal([t, b], { step: 60 });
      };
    };
    const termina = () => done({ score: total / s.rondas.length, text: `Has encontrado ${bien} de ${cuantas} intrusas${piden ? ` y has dado con la razón en ${piden > 1 ? `${razones} de ${piden} rondas` : razones ? 'la ronda que la pedía' : 'ninguna ronda'}` : ''}.` });
    ronda();
  },
};
export default [intrusa];
