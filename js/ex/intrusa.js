// Palabra intrusa: varias rondas. Todas las palabras parecen encajar; hay que dar con la que sobra y, desde el nivel 4, decir también
// qué tienen en común las demás.
import { h, tap, options, markAnswer } from '../ui.js';
import { pick, sample, shuffle, tier, esc } from '../util.js';
import { deal, pop } from '../anim.js';
import { plain } from '../content.js';
import { BANCO } from './intrusa-banco.js';

const lista = (t) => t.split(',').map((x) => x.trim());
const GRUPOS = BANCO.trim().split('\n').map((l) => { const [t, bien, sobra, une, falsa, porque] = l.split('|'); return { t: +t, bien: lista(bien), sobra: lista(sobra), une, falsa, porque }; });

// Otras razones, de las que se comprueban mirando las letras: [razón, ¿la cumplen todas estas palabras?]
const todas = (f) => (l) => l.every((w) => f(plain(w)));
const FORMAS = [
  ['Llevan las cinco vocales', todas((w) => [...'aeiou'].every((v) => w.includes(v)))], ['Se leen igual del derecho y del revés', todas((w) => w === [...w].reverse().join(''))],
  ['Empiezan por una nota musical', todas((w) => /^(do|re|mi|fa|sol|la|si)/.test(w))], ['Acaban en vocal', todas((w) => /[aeiou]$/.test(w))], ['Llevan tilde', (l) => l.every((w) => /[áéíóú]/.test(w))],
  ['Tienen las mismas letras', (l) => new Set(l.map((w) => w.length)).size === 1], ['Empiezan por la misma letra', (l) => new Set(l.map((w) => plain(w)[0])).size === 1],
  ['Tienen alguna letra repetida', todas((w) => new Set(w).size < w.length)], ['No llevan la letra «e»', todas((w) => !w.includes('e'))], ['Llevan la letra «a»', todas((w) => w.includes('a'))],
];
// De qué dificultad salen los grupos, uno por ronda; cuántas palabras hay en cada uno
const DE = [[1, 1, 1, 1, 1], [1, 1, 1, 1, 1], [1, 1, 1, 2, 2], [1, 2, 2, 2, 2], [2, 2, 2, 2, 2], [2, 2, 2, 2, 3], [2, 2, 3, 3, 3], [2, 3, 3, 3, 3], [3, 3, 3, 3, 3], [3, 3, 3, 3, 3]];
const PALABRAS = [5, 6, 6, 6, 6, 6, 6, 6, 6, 6];
export const conRazon = (lv) => lv >= 4;

export const intrusa = {
  id: 'intrusa', fam: 'lang', name: 'Palabra intrusa', themed: false,
  gen({ lv, recent }) {
    const n = tier(lv, PALABRAS), usados = new Set(), rondas = tier(lv, DE).map((t) => {
      const l = GRUPOS.filter((g) => g.t === t && !usados.has(g) && g.bien.length >= n - 1), frescos = l.filter((g) => !recent.has('in:' + g.bien[0])), g = pick(frescos.length ? frescos : l); usados.add(g);
      const bien = sample(g.bien, n - 1), sobra = pick(g.sobra), palabras = shuffle([...bien, sobra]), forma = pick(FORMAS.filter(([x, f]) => !f(bien) && x !== g.une && x !== g.falsa));
      const razones = shuffle([g.une, g.falsa, forma[0]]);
      return { palabras, ok: palabras.indexOf(sobra), sobra, une: g.une, porque: g.porque, razones, okR: razones.indexOf(g.une) };
    });
    return { rondas, razon: conRazon(lv), items: [...usados].map((g) => 'in:' + g.bien[0]) };
  },
  mount(el, s, done) {
    const puntos = h('div', { class: 'rondas', 'aria-hidden': 'true' }, ...s.rondas.map(() => h('i', {}))), caja = h('div', { class: 'ronda' });
    el.append(puntos, caja); let k = 0, total = 0, bien = 0, razones = 0;
    const NUM = ['', '', '', '', 'Cuatro', 'Cinco', 'Seis'];
    const ronda = () => {
      const r = s.rondas[k]; caja.replaceChildren(); [...puntos.children].forEach((p, i) => p.classList.toggle('ahora', i === k));
      const cab = h('div', { class: 'instr' }, `${NUM[r.palabras.length - 1]} de estas palabras tienen algo en común. ¿Cuál sobra?`), abajo = h('div', { class: 'ronda-b' });
      caja.append(cab);
      const o = options(caja, r.palabras, (i, btns) => {
        markAnswer(btns, i, r.ok); const acierto = i === r.ok; if (acierto) bien++;
        total += acierto ? (s.razon ? 0.65 : 1) : 0;
        if (s.razon) setTimeout(() => porque(acierto), acierto ? 450 : 900); else fin(acierto, acierto);
      }, { cols: 2 });
      o.btns.forEach((b) => { if (b.textContent.length > 14) b.classList.add('larga'); });
      caja.append(abajo); deal(o.btns, { from: 'crece', step: 30 });
      // Segunda pregunta: qué une a las demás
      const porque = (acierto) => {
        cab.textContent = acierto ? '¡Esa es! ¿Y qué tienen en común las demás?' : `Sobraba «${r.sobra}». ¿Qué tienen en común las demás?`;
        const q = options(abajo, r.razones, (i, btns) => {
          markAnswer(btns, i, r.okR); if (i === r.okR) { total += 0.35; razones++; }
          setTimeout(() => { abajo.replaceChildren(); fin(acierto, i === r.okR); }, i === r.okR ? 650 : 1300);
        });
        q.wrap.classList.add('razones'); deal(q.btns, { step: 40 });
      };
      const fin = (acierto, todo) => {
        const p = puntos.children[k]; p.className = todo && acierto ? 'si' : acierto || (s.razon && todo) ? 'medio' : 'no'; pop(p, { to: 1.5 });
        cab.textContent = acierto ? '¡Eso es!' : `La que sobraba era «${r.sobra}».`;
        const b = h('button', { class: 'btn', type: 'button' }, k < s.rondas.length - 1 ? 'Siguiente' : 'Ver el resultado');
        tap(b, () => { if (++k < s.rondas.length) ronda(); else termina(); });
        const t = h('div', { class: 'explica', html: `<b>${esc(r.une)}.</b> ${esc(r.porque)}.` }); abajo.replaceChildren(t, b); deal([t, b], { step: 60 });
      };
    };
    const termina = () => done({ score: total / s.rondas.length, text: `Has encontrado ${bien} de ${s.rondas.length} intrusas${s.razon ? ` y has dado con la razón en ${razones}` : ''}.` });
    ronda();
  },
};
export default [intrusa];
