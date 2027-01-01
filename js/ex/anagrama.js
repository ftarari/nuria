// Letras desordenadas: varias palabras revueltas a la vez. Las letras que caen en las casillas marcadas forman, otra vez revueltas,
// una última palabra. En los niveles altos las definiciones son rebuscadas y, al final, solo salen si se piden.
import { h, tap } from '../ui.js';
import { pick, sample, shuffle, esc, listaY } from '../util.js';
import { escalera, peldano, entre } from '../niveles.js';
import { deal, pop, wave, wiggle, flyIn, ghostFly, touch } from '../anim.js';
import { gbar, gbtn, borrar, terminar, setLab } from '../botones.js';
import { plain } from '../content.js';
import { delBanco, deTema } from './crucigrama.js';
import { LARGAS } from './letras-banco.js';
import { arrastra } from '../arrastre.js';

const VALE = /^[a-zñ]{4,11}$/;
let corrientes = null;
// Mapa de palabra a { shown, facil: [definiciones], dura: [definiciones] }
function banco() {
  if (corrientes) return corrientes;
  corrientes = new Map([...delBanco()].filter(([w]) => VALE.test(w)).map(([w, o]) => [w, { ...o, facil: [...o.facil], dura: [...o.dura] }]));
  for (const l of LARGAS.split('\n').filter(Boolean)) {
    const [shown, d] = l.split('|'), w = plain(shown), o = corrientes.get(w);
    if (o) o.dura.push(d); else corrientes.set(w, { shown, facil: [d], dura: [] });
  }
  return corrientes;
}
// Con las mismas letras no puede salir otra palabra: habría dos soluciones
let claves = null;
const clave = (w) => [...w].sort().join('');
function unica(C, w) {
  if (!claves) { claves = new Map(); for (const x of C.dict().all) { const k = clave(x); claves.set(k, (claves.get(k) || 0) + 1); } }
  return (claves.get(clave(w)) || 0) <= 1;
}
// Revueltas de verdad: ni la palabra ni un principio que la descubra
function revuelve(w) {
  let m = shuffle([...w]);
  for (let t = 0; t < 60 && (m.join('') === w || m.slice(0, 3).join('') === w.slice(0, 3) || m.filter((c, i) => c === w[i]).length > w.length / 3); t++) m = shuffle([...w]);
  return m;
}
// Reparte las letras de la última palabra entre las demás: una casilla marcada para cada una, y al menos una por palabra
function reparte(final, palabras) {
  const tope = Math.ceil(final.length / palabras.length) + 1;
  for (let t = 0; t < 14; t++) {
    const marcas = palabras.map(() => []);
    const ok = shuffle([...final]).every((c) => {
      const op = palabras.flatMap((w, i) => (marcas[i].length < tope ? [...w].map((x, j) => (x === c && !marcas[i].includes(j) ? [i, j] : null)).filter(Boolean) : []));
      if (!op.length) return false;
      const min = Math.min(...op.map(([i]) => marcas[i].length)), [i, j] = pick(op.filter(([k]) => marcas[k].length === min)); marcas[i].push(j); return true;
    });
    if (ok && marcas.every((m) => m.length)) return marcas;
  }
  return null;
}

// n: palabras · l: letras que suman entre todas · f: letras de la última · d: definiciones rebuscadas, contando la de la última · t: palabras con la
// definición tapada, que hay que pedir
export const NIVELES = escalera({ n: 3, l: 13, f: 4, d: 0, t: 0 }, `
  l f l l l      n,l=20 l d f l    d l d l l      f d l d l      l l f t l
  n,l=32 d l l l   l t l t l       t l f t l      t l l l l      l f l l`);

export const anagrama = {
  id: 'anagrama', fam: 'lang', name: 'Letras desordenadas', themed: 'elegida',
  gen({ lv, theme, C, recent }) {
    const E = peldano(lv, NIVELES), { n } = E, largos = entre(E.l, n), mn = Math.max(4, largos[0] - 1), mx = largos[n - 1] + 1, com = banco(), tema = theme ? deTema(C, theme) : null;
    const todas = tema ? [...tema].filter(([w]) => VALE.test(w)).map(([w, o]) => ({ w, shown: o.shown, facil: o.d, dura: [] })) : [...com].map(([w, o]) => ({ w, ...o }));
    // De un tema puede haber pocas de un largo: se busca algo más arriba y abajo hasta juntar unas cuantas
    const deLargo = (a, b, min) => { for (let k = 0; ; k++) { const l = todas.filter((o) => o.w.length >= a - k && o.w.length <= b + Math.ceil(k / 2)); if (l.length >= min || k > 5) return l; } };
    const W = deLargo(mn, mx, n * 8), F = deLargo(E.f, E.f, 24), frescas = W.filter((o) => !recent.has('an:' + o.w)), P = frescas.length >= n * 4 ? frescas : W;
    const def = (o, dura) => pick(dura && o.dura.length ? o.dura : o.facil);
    const parecidas = (a, b) => a.slice(0, 4) === b.slice(0, 4);
    for (let t = 0; t < 400; t++) {
      const l = []; for (const o of shuffle(P)) { if (l.length === n) break; if (!l.some((x) => parecidas(x.w, o.w)) && unica(C, o.w)) l.push(o); }
      if (l.length < n) return null;
      // Entre todas, las letras que tocan; si con ese tema no sale, lo más parecido según pasan los intentos
      if (Math.abs(l.reduce((a, o) => a + o.w.length, 0) - E.l) > t / 80) continue;
      l.sort((a, b) => a.w.length - b.w.length);
      for (const f of sample(F, 60)) {
        if (f.w.length < n || l.some((o) => parecidas(o.w, f.w)) || recent.has('an:' + f.w)) continue;
        const m = reparte(f.w, l.map((o) => o.w)); if (!m || !unica(C, f.w)) continue;
        const duras = new Set(shuffle([...l, f]).sort((a, b) => !!b.dura.length - !!a.dura.length).slice(0, E.d)), tapadas = new Set(shuffle(l).slice(0, E.t));
        const hueco = revuelve(f.w), libres = hueco.map((c, i) => i); // a qué casilla de la última va cada letra marcada
        const lineas = l.map((o, i) => ({ w: o.w, shown: o.shown, def: def(o, duras.has(o)), tapada: tapadas.has(o), letras: revuelve(o.w), marcas: Object.fromEntries(m[i].map((j) => { const k = libres.splice(libres.findIndex((x) => hueco[x] === o.w[j]), 1)[0]; return [j, k]; })) }));
        return { lineas, final: { w: f.w, shown: f.shown, def: def(f, duras.has(f)), letras: hueco }, items: [...l, f].map((o) => 'an:' + o.w) };
      }
    }
    return null;
  },
  mount(el, s, done) {
    const UP = (c) => c.toUpperCase();
    const L = [...s.lineas.map((o) => ({ ...o, vista: !o.tapada })), { ...s.final, marcas: {}, vista: true, final: true }].map((o) => ({ ...o, puestas: Array(o.w.length).fill(null), fijas: 0, fallos: 0, pidio: 0, hecha: false }));
    const F = L[L.length - 1]; let a = null, fin = false, espera = false;
    const larga = Math.max(...L.map((o) => o.w.length));
    const caja = h('div', { class: 'ronda ld', style: { '--n': larga } }), filas = h('div', { class: 'ld-f' }), def = h('div', { class: 'ld-d', 'aria-live': 'polite' }), atril = h('div', { class: 'ld-a' });
    const fila = (o) => {
      o.cas = [...o.w].map((_, j) => h('i', { class: j in o.marcas ? 'mk' : null }));
      o.fila = h('button', { class: 'ld-l' + (o.final ? ' fin' : ''), type: 'button' }, h('span', {}, ...o.cas));
      o.fila.addEventListener('click', (e) => { const j = o.cas.indexOf(e.target.closest('i')); if (a === o && j >= 0 && o.puestas[j] != null) quita(j); else elige(o); });
      return o.fila;
    };
    filas.append(...L.slice(0, -1).map(fila)); const pie = h('div', { class: 'ld-z' }, h('small', {}, 'Con las letras marcadas sale otra palabra:'), h('b', {}, F.def), fila(F));
    const bPista = gbtn('Pista', pista, 'ghost', 'pista'), bBorrar = borrar(() => { if (!a || espera) return; const j = a.puestas.findLastIndex((x, k) => x != null && k >= a.fijas); if (j >= 0) quita(j); }, () => { if (a && !espera) { vacia(a); pinta(); } });
    const bar = gbar(bBorrar, bPista, terminar(() => acaba()));
    caja.append(filas, def, atril, h('div', { class: 'grow' }), pie, bar); el.append(caja);

    const lista = () => L.slice(0, -1).every((o) => o.hecha);
    const vacia = (o) => { for (let j = o.fijas; j < o.w.length; j++) o.puestas[j] = null; };
    function pintaFila(o) {
      const abierta = a === o || o.hecha; o.fila.classList.toggle('on', a === o); o.fila.classList.toggle('ok', o.hecha);
      o.cas.forEach((c, j) => {
        const k = o.puestas[j], ganada = !o.final || L.some((x) => x.hecha && Object.values(x.marcas).includes(j));
        c.textContent = k != null ? UP(o.letras[k]) : !abierta && ganada ? UP(o.letras[j]) : ''; c.classList.toggle('sin', k == null && !abierta && ganada); c.classList.toggle('fija', j < o.fijas && !o.hecha);
      });
      o.fila.setAttribute('aria-label', o.hecha ? o.shown : `${o.final ? 'Última palabra' : 'Palabra'} de ${o.w.length} letras`);
    }
    function pinta() {
      L.forEach(pintaFila); bPista.disabled = bBorrar.disabled = !a;
      def.replaceChildren(); atril.replaceChildren(); if (!a) return;
      def.textContent = a.final ? 'Y ahora, con las letras marcadas:' : a.vista ? a.def : `${a.w.length} letras. Si no sale, pide la pista.`; def.classList.toggle('sin', !a.vista); setLab(bPista, a.vista ? 'Una letra' : 'Pista');
      a.letras.forEach((c, k) => { const b = h('button', { class: 'ld-t', type: 'button' }, UP(c)); b._k = k; if (a.puestas.includes(k)) b.classList.add('ida'); b.disabled = a.puestas.includes(k); tap(b, () => pon(k), 30); atril.append(b);
        // También se lleva a la casilla que se quiera de su fila
        arrastra(b, { escala: 0.7, que: () => !fin && !espera && a && !b.disabled, donde: (u) => { if (!a.fila.contains(u)) return null; const j = a.cas.indexOf(u.closest('i')), v = a.puestas.indexOf(null); return j >= a.fijas ? a.cas[j] : j < 0 && v >= 0 ? a.cas[v] : null; }, suelta: (c) => { if (c) pon(k, a.cas.indexOf(c)); } }); });
      atril.style.setProperty('--c', a.letras.length > 6 ? Math.ceil(a.letras.length / 2) : a.letras.length);
    }
    function elige(o) {
      if (fin || espera || o.hecha || a === o) return;
      if (o.final && !lista()) { wiggle(o.fila, 3); return; }
      if (a) vacia(a); a = o; pinta(); deal([...atril.children], { from: 'crece', step: 18 });
    }
    function pon(k, sitio = -1) { // sitio: la casilla en la que se ha soltado; si no, la primera vacía
      if (fin || espera || !a || a.puestas.includes(k)) return;
      const j = sitio >= 0 ? sitio : a.puestas.indexOf(null); if (j < 0) return;
      const t = atril.children[k], de = t.getBoundingClientRect(); a.puestas[j] = k; pinta(); if (sitio >= 0) pop(a.cas[j], { from: 0.8 }); else flyIn(a.cas[j], de, { ms: 170, size: false }); if (!a.puestas.includes(null)) mira();
    }
    function quita(j) { if (fin || espera || j < a.fijas) return; a.puestas[j] = null; pinta(); }
    function mira() {
      const o = a;
      if (o.puestas.map((k) => o.letras[k]).join('') !== o.w) {
        o.fallos++; espera = true; o.fila.classList.add('mal'); wiggle(o.fila); setTimeout(() => { espera = false; o.fila.classList.remove('mal'); vacia(o); if (!fin) pinta(); }, 750); return;
      }
      o.hecha = true; touch(); a = null; pinta(); wave(o.cas, { step: 40 }); def.textContent = o.final ? '' : `«${o.shown}»: ${o.def}`; def.classList.remove('sin');
      for (const j in o.marcas) ghostFly(o.cas[j], F.cas[o.marcas[j]], { ms: 420, delay: 160 });
      if (o.final) { fin = true; setTimeout(sale, 700); return; }
      espera = true; setTimeout(() => { espera = false; if (!fin) elige(lista() ? F : L.find((x) => !x.hecha)); }, 1500);
    }
    function pista() {
      if (fin || espera || !a) return;
      if (!a.vista) { a.vista = true; a.pidio += 0.25; pinta(); pop(def, { from: .9 }); return; }
      vacia(a); const c = a.w[a.fijas], k = a.letras.findIndex((x, i) => x === c && !a.puestas.includes(i)); a.puestas[a.fijas++] = k; a.pidio += 1.5 / a.w.length; pinta(); pop(a.cas[a.fijas - 1]);
      if (!a.puestas.includes(null)) mira();
    }
    // En el ordenador, también con el teclado
    const nace = performance.now(), tecla = (e) => {
      if (!el.isConnected) { if (performance.now() - nace > 5000) document.removeEventListener('keydown', tecla); return; }
      if (e.ctrlKey || e.metaKey || e.altKey || !a || document.querySelector('.scrim')) return;
      if (e.key === 'Backspace') { e.preventDefault(); bBorrar.click(); return; }
      const c = e.key.length === 1 ? plain(e.key) : ''; if (!c) return;
      const k = a.letras.findIndex((x, i) => x === c && !a.puestas.includes(i)); if (k >= 0) { e.preventDefault(); pon(k); }
    };
    document.addEventListener('keydown', tecla);
    function acaba() { if (fin) return; fin = true; sale(); }
    function sale() {
      document.removeEventListener('keydown', tecla);
      const vale = (o) => (o.hecha ? Math.max(o.pidio >= 1 ? 0 : 0.25, 1 - o.pidio - o.fallos * 0.08) : 0), n = L.length - 1, hechas = L.slice(0, -1).filter((o) => o.hecha).length, faltan = L.slice(0, -1).filter((o) => !o.hecha).map((o) => `«${esc(o.shown)}»`);
      done({ score: (L.slice(0, -1).reduce((t, o) => t + vale(o), 0) + 1.5 * vale(F)) / (n + 1.5), text: F.hecha ? `Has ordenado las ${n} palabras y, con ellas, la última: «${esc(F.shown)}».` : `Has ordenado ${hechas} de ${n}${faltan.length ? `. Faltaban ${listaY(faltan)}` : ''}. La última era «${esc(F.shown)}».` });
    }
    deal([...filas.children, pie], { step: 40 }); elige(L[0]);
  },
};
export default [anagrama];
