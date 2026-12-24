// Memoria con imágenes: Parejas y ¿Qué recuerdas?, que va por rondas y pregunta por cualquiera de las cosas que se han visto
import { h, tap, img, instr, markAnswer, memorize, rules } from '../ui.js';
import { gbar, gbtn } from '../botones.js';
import { sample, shuffle, tier, uniqBy, norm } from '../util.js';
import { zoomable } from '../zoom.js';
import { orderPicker, orderScore } from './common.js';
import { anim, flyIn, pop, wave, wiggle, burst } from '../anim.js';
import { distintas, nDistintas } from '../mio.js';
// Aciertos y fallos de un tablero, marcados a la vez
const react = (els) => els.forEach((b, i) => { if (b.classList.contains('ok')) { pop(b, { to: 1.06, delay: i * 25 }); burst(b, { n: 7, spread: 30, delay: i * 25 }); } else if (b.classList.contains('bad')) wiggle(b); });

// n imágenes de un mismo tipo o autor o, si no hay bastantes, de los menos posibles
function parecidas(pool, n) {
  const g = {}; for (const x of shuffle(pool)) (g[x.group || x.kind] ||= []).push(x);
  const l = shuffle(Object.values(g)), solo = l.find((x) => x.length >= n);
  return solo ? solo.slice(0, n) : l.sort((a, b) => b.length - a.length).flat().slice(0, n);
}
// Elige imágenes de un tema; en niveles altos, parecidas entre sí (mismo tipo o autor)
function pickImages(C, theme, n, lv, recent, similar = false) {
  let pool = C.img(theme);
  if (pool.length < n) return null;
  const fresh = pool.filter((x) => !recent.has(x.id));
  if (theme === 'mio') { // primero las no vistas hace poco, y nunca dos casi iguales
    const l = distintas([...shuffle(fresh), ...shuffle(pool.filter((x) => recent.has(x.id)))], n);
    return l.length < n ? null : shuffle(l);
  }
  if (fresh.length >= n * 1.5) pool = fresh;
  return similar && lv >= 4 ? parecidas(pool, n) : sample(pool, n);
}
// Cuántas imágenes distintas hay para repartir
const hay = (C, t) => (t === 'mio' ? nDistintas() : C.img(t).length);
const cols = (n) => (n <= 4 ? 2 : n <= 9 ? 3 : 4);
// Cuadrícula de n imágenes en c columnas. --f: filas; --ca y --ra: columnas y filas en pantalla ancha (css/ancho.css)
const cuadricula = (n, c, f = n <= 6 ? 1 : n <= 16 ? 2 : 3) => ({ gridTemplateColumns: `repeat(${c},minmax(0,1fr))`, '--ca': Math.ceil(n / f), '--ra': f, '--f': Math.ceil(n / c) });

// ---------- Parejas ----------
export const PAREJAS_IMG = [[6, 0], [8, 0], [9, 2], [10, 0], [11, 2], [11, 3], [12, 1], [14, 2], [13, 4], [16, 3]]; // parejas y cartas sueltas
const parejas = {
  id: 'parejas', fam: 'mem', name: 'Parejas', themed: true, needsImages: true, mio: 8,
  gen({ lv, theme, C, recent, mode }) {
    let [p, u] = tier(mode === 'mission' ? Math.min(lv, 4) : lv, PAREJAS_IMG); const av = hay(C, theme);
    if (p + u > av) { const t = 2 * p + u; u = Math.max(0, Math.min(u, av - 6)); p = Math.min(Math.floor((t - u) / 2), av - u); }
    const its = pickImages(C, theme, p + u, lv, recent, true);
    if (!its) return null;
    const dos = its.slice(0, p), cards = shuffle([...its, ...dos].map((x) => x.id));
    return { cards, pairs: p, items: its.map((x) => x.id) };
  },
  mount(el, s, done, { C }) {
    const sueltas = s.cards.length - 2 * s.pairs;
    rules(el, 'Encuentra las parejas', 'Toca dos cartas para darles la vuelta.', { info: sueltas ? (sueltas === 1 ? 'Hay una carta sin pareja' : `Hay ${sueltas} cartas sin pareja`) : null });
    const c = s.cards.length <= 24 ? 4 : 5;
    const g = h('div', { class: 'cards' + (c > 4 ? ' cinco' : ''), style: cuadricula(s.cards.length, c) });
    let open = [], found = 0, tries = 0, busy = false;
    const els = s.cards.map((id, i) => {
      const card = h('button', { class: 'mcard', type: 'button', 'aria-label': 'Carta' },
        h('div', { class: 'in' }, h('div', { class: 'f' }), h('div', { class: 'b' }, img(C.byId(id)))));
      tap(card, () => flip(i), 120);
      g.append(card); return card;
    });
    function flip(i) {
      if (busy || found === s.pairs || els[i].classList.contains('up')) return;
      els[i].classList.add('up'); open.push(i);
      if (open.length === 2) {
        tries++;
        const [a, b] = open;
        if (s.cards[a] === s.cards[b]) {
          open = []; found++;
          for (const x of [a, b]) { pop(els[x], { to: 1.1, delay: 330, ms: 320 }); burst(els[x], { n: 9, delay: 380 }); }
          if (found === s.pairs) {
            wave(els, { step: 25, delay: 500 }); setTimeout(() => els.forEach((x) => x.classList.add('up')), 600);
            // Con buena memoria hacen falta algunos intentos más que parejas hay: esos no cuentan
            const extra = Math.max(0, tries - s.pairs * 1.2 - sueltas * 0.6);
            const score = Math.max(0.3, Math.min(1, 1 - extra / (s.pairs * 2)));
            setTimeout(() => done({ score, text: `Lo has conseguido en ${tries} intentos, con ${s.pairs} parejas.` }), 1100);
          }
        } else {
          busy = true;
          setTimeout(() => { els[a].classList.remove('up'); els[b].classList.remove('up'); open = []; busy = false; }, 1000);
        }
      }
    }
    el.append(zoomable(g));
  },
};

// ---------- ¿Qué recuerdas? ----------
// Salen unas imágenes de una en una, cada una con su nombre, y se quedan en su sitio de un tablero. Luego se pregunta, sin saber antes por
// qué: cuáles eran, dónde estaban, en qué orden han salido o cómo se llamaban.
// En cada nivel: imágenes por ronda, rondas y preguntas en cada ronda
export const MEMORIA = [[4, 3, 1], [5, 3, 1], [6, 3, 1], [6, 4, 1], [8, 4, 1], [8, 3, 2], [9, 3, 2], [10, 3, 2], [12, 3, 2], [12, 4, 2]];
// Y en cada pregunta: imágenes nuevas entre las que hay que reconocer las vistas, sitios que se preguntan, imágenes que hay que
// ordenar, nombres que se preguntan y respuestas que hay para cada nombre
const DE = [[3, 2, 4, 2, 4], [3, 2, 4, 2, 4], [4, 3, 4, 3, 5], [4, 3, 5, 3, 6], [5, 3, 5, 3, 6], [5, 3, 5, 3, 6], [6, 3, 6, 3, 8], [7, 4, 6, 4, 8], [8, 4, 6, 4, 8], [8, 5, 6, 4, 10]];
export const callaCuantas = (lv) => lv >= 6; // no se dice cuántas eran
const casillas = (n) => (n <= 4 ? [2, 2] : n <= 6 ? [3, 2] : n <= 9 ? [3, 3] : [4, 3]);
// Las que tienen nombre: a las fotos de Nuria no se lo pone nadie si no se lo pone ella
const conNombre = (l) => l.filter((x) => x.label.length <= 42 && !x.sinNombre);
const TIPOS = ['cuales', 'donde', 'orden', 'nombre'];
// Qué se pregunta en cada ronda: de tres clases por lo menos, y repartidas sin que se pueda adivinar la que falta
function reparto(R, q, tipos) {
  const total = R * q, tope = Math.floor(total / tipos.length) + 1;
  for (;;) {
    const l = Array.from({ length: R }, () => sample(tipos, q)), n = {}; l.flat().forEach((t) => { n[t] = (n[t] || 0) + 1; });
    // «Cuáles eran» va antes que las demás, que ya enseñan alguna
    if (Object.keys(n).length >= Math.min(3, total) && Math.max(...Object.values(n)) <= tope) return l.map((x) => x.sort((a, b) => (b === 'cuales') - (a === 'cuales')));
  }
}
const memoria = {
  id: 'memoria', fam: 'mem', name: '¿Qué recuerdas?', themed: true, needsImages: true, mio: 8,
  gen({ lv, theme, C, recent, mode }) {
    let [n, R, q] = tier(lv, MEMORIA); const [nuevas, sitios, orden, nombres, resp] = tier(lv, DE), todas = C.img(theme), av = hay(C, theme);
    if (av < 6) return null;
    if (mode === 'mission') R = Math.min(R, q > 1 ? 2 : 3);
    n = Math.min(n, Math.max(4, Math.floor(av * 0.62)));
    const m = Math.min(nuevas, av - n), vistas = new Set(), hayNombres = uniqBy(conNombre(todas), (x) => norm(x.label));
    // Las de cada ronda son otras, mientras queden; y a ser posible, de las que hace tiempo que no salen
    const coge = (k) => {
      const orden3 = (x) => (vistas.has(x.id) ? 2 : recent.has(x.id) ? 1 : 0), l = shuffle(todas).sort((a, b) => orden3(a) - orden3(b));
      if (theme === 'mio') return distintas(l, k);
      const nunca = l.filter((x) => orden3(x) === 0), sin = l.filter((x) => orden3(x) < 2), de = nunca.length >= k * 1.4 ? nunca : sin.length >= k ? sin : l.slice(0, k);
      return lv >= 4 ? parecidas(de, k) : sample(de, k);
    };
    const [c, f] = casillas(n), rondas = reparto(R, q, hayNombres.length >= 5 ? TIPOS : TIPOS.slice(0, 3)).map((tipos) => {
      const l = shuffle(coge(n + m)), ids = l.slice(0, n), mas = l.slice(n); ids.forEach((x) => vistas.add(x.id));
      const pos = sample([...Array(c * f).keys()], n), dichas = conNombre(ids);
      if (dichas.length < 2) tipos = tipos.map((t) => (t === 'nombre' ? ['cuales', 'donde', 'orden'].find((x) => !tipos.includes(x)) : t));
      return { ids: ids.map((x) => x.id), pos, preg: tipos.map((t) => {
        if (t === 'cuales') return { t, op: shuffle(l).map((x) => x.id) };
        if (t === 'donde') return { t, de: sample([...ids.keys()], Math.min(sitios, n)) };
        if (t === 'orden') return { t, de: shuffle(sample([...ids.keys()], Math.min(orden, n))) };
        return { t, de: sample(dichas, Math.min(nombres, dichas.length)).map((x, i) => {
          const es = norm(x.label), otras = ids.filter((y) => norm(y.label) !== es);
          // Desde el nivel 4, a veces al revés: se dice el nombre y hay que señalar la imagen
          if (lv >= 4 && i % 3 === 1 && otras.length === ids.length - 1) return { id: x.id, inv: true, op: shuffle([x, ...sample(otras, Math.min(5, otras.length))]).map((y) => y.id) };
          const nv = uniqBy(shuffle([...conNombre(mas), ...hayNombres.filter((y) => !ids.includes(y))]).filter((y) => norm(y.label) !== es), (y) => norm(y.label)), si = uniqBy(shuffle(conNombre(otras)), (y) => norm(y.label)), d = Math.max(1, Math.round(resp / 4));
          const op = uniqBy([x, ...nv.slice(0, d), ...si, ...nv.slice(d)], (y) => norm(y.label)).slice(0, resp);
          return { id: x.id, op: shuffle(op).map((y) => y.id) };
        }) };
      }) };
    });
    return { rondas, c, f, calla: callaCuantas(lv), paso: lv <= 3 ? 2400 : lv <= 6 ? 2000 : 1700, items: [...vistas] };
  },
  mount(el, s, done, { C }) {
    const R = s.rondas.length, puntos = h('div', { class: 'rondas', 'aria-hidden': 'true' }, ...s.rondas.map(() => h('i', {}))), st = h('div', { class: 'phase' }); el.append(puntos, st);
    let k = 0, j = 0, enRonda = 0, total = 0; const cuenta = {}; // por clase de pregunta: [bien, de cuántas]
    const casa = (estilo) => ({ ...cuadricula(s.c * s.f, s.c, s.f), ...estilo });
    // La imagen grande tiene que estar cargada antes de contar el tiempo, para que nunca salga un hueco
    const lista = (e) => (e.tagName !== 'IMG' || e.complete ? Promise.resolve() : new Promise((ok) => { ['load', 'error'].forEach((t) => e.addEventListener(t, ok, { once: true })); setTimeout(ok, 5000); }));

    // ---- Van saliendo ----
    const mira = () => {
      const r = s.rondas[k], n = r.ids.length; let turno = 0, ya = () => {}, corta = null;
      st.replaceChildren(); [...puntos.children].forEach((p, i) => p.classList.toggle('ahora', i === k));
      instr(st, 'Fíjate en todo', 'Cuáles son, dónde, en qué orden y su nombre');
      const cuadro = h('div', { class: 'mm-img' }), pie = h('figcaption', {}), num = h('span', { class: 'mm-n' }), foto = h('figure', { class: 'mm-foto' }, cuadro, num, pie), abajo = h('div', { class: 'mm-b' });
      const huecos = Array.from({ length: s.c * s.f }, (_, p) => { const b = h('button', { class: 'mm-c', type: 'button', disabled: true, 'aria-label': `Casilla ${p + 1}` }); tap(b, () => { const i = r.pos.indexOf(p); if (i >= 0) { ensena(i); num.textContent = ''; } }, 60); return b; });
      const tab = h('div', { class: 'mm-tab', style: { '--c': s.c, '--fi': s.f } }, ...huecos);
      const ensena = (i) => { const it = C.byId(r.ids[i]), e = img(it); cuadro.replaceChildren(e); pie.textContent = it.sinNombre ? '' : it.label; num.textContent = `${i + 1} de ${n}`; huecos.forEach((b, p) => b.classList.toggle('es', p === r.pos[i])); return e; };
      const sale = async () => {
        const yo = ++turno, sigo = () => yo === turno && st.isConnected && foto.isConnected; if (corta) corta.cancel(); corta = null;
        huecos.forEach((b) => { b.replaceChildren(); b.disabled = true; });
        const sig = h('button', { class: 'btn sec', type: 'button' }, 'Siguiente'); tap(sig, () => ya(), 150); abajo.replaceChildren(sig);
        for (let i = 0; i < n && sigo(); i++) {
          const e = ensena(i); await lista(e); if (!sigo()) return;
          anim(cuadro, [{ translate: '34px 0px', opacity: 0 }, { translate: '0px 0px', opacity: 1 }], { duration: 260 });
          await new Promise((ok) => { const t = setTimeout(ok, s.paso); ya = () => { clearTimeout(t); ok(); }; });
          if (!sigo()) return;
          const mini = img(C.byId(r.ids[i])), b = huecos[r.pos[i]]; b.append(mini); flyIn(mini, cuadro, { ms: 380 });
        }
        if (!sigo()) return;
        huecos.forEach((b, p) => { b.disabled = !r.pos.includes(p); }); huecos.forEach((b) => b.classList.remove('es'));
        num.textContent = ''; pie.textContent = 'Toca una imagen para volver a verla'; abajo.replaceChildren();
        corta = memorize(abajo, n * 1300 + 2000, () => { turno++; j = 0; enRonda = 0; pregunta(); });
        abajo.firstChild.prepend(gbtn('Verlas salir', sale, 'ghost', 'girar'));
      };
      st.append(foto, tab, h('div', { class: 'grow' }), abajo); sale();
    };

    // ---- Preguntas ----
    // bien y de: aciertos; nota: de 0 a 1. Se sigue con un botón, para mirar con calma en qué se ha fallado
    const hecho = (bien, de, nota = bien / de) => {
      const r = s.rondas[k], t = r.preg[j].t, x = cuenta[t] ||= [0, 0]; x[0] += bien; x[1] += de; total += nota; enRonda += nota; j++;
      const otra = j < r.preg.length; if (!otra) { const p = puntos.children[k], m = enRonda / r.preg.length; p.className = m > 0.99 ? 'si' : m >= 0.4 ? 'medio' : 'no'; pop(p, { to: 1.5 }); }
      const b = h('button', { class: 'btn', type: 'button' }, otra ? 'Otra pregunta' : k < R - 1 ? 'Siguiente ronda' : 'Ver el resultado');
      tap(b, () => { if (otra) pregunta(); else if (++k < R) mira(); else fin(); }, 200);
      const g = st.querySelector('.gbar'); if (g) g.replaceWith(h('div', { class: 'mm-b' }, b)); else st.append(h('div', { class: 'grow' }), h('div', { class: 'mm-b' }, b));
    };
    const pregunta = () => { st.replaceChildren(); const r = s.rondas[k], q = r.preg[j]; ({ cuales, donde, orden, nombre })[q.t](r, q); };
    function cuales(r, q) {
      const n = r.ids.length, m = q.op.length, sel = new Set(), g = h('div', { class: 'opts', style: cuadricula(m, cols(m)) }); let fuera = false;
      instr(st, s.calla ? '¿Cuáles acabas de ver?' : `¿Cuáles eran las ${n} que acabas de ver?`);
      const btns = q.op.map((id) => {
        const b = h('button', { class: 'opt img', type: 'button' }, img(C.byId(id)));
        tap(b, () => {
          if (fuera) return;
          if (sel.has(id)) sel.delete(id); else if (s.calla || sel.size < n) sel.add(id); else return;
          b.classList.toggle('sel', sel.has(id)); env.disabled = s.calla ? !sel.size : sel.size !== n;
        }, 120);
        g.append(b); return b;
      });
      const env = gbtn('Enviar', () => {
        if (fuera) return; fuera = true; let bien = 0, mal = 0;
        q.op.forEach((id, i) => {
          const era = r.ids.includes(id), dicha = sel.has(id); btns[i].classList.remove('sel'); if (era && dicha) bien++; else if (dicha) mal++;
          btns[i].classList.add(era ? 'ok' : dicha ? 'bad' : 'dim'); if (era && !dicha) btns[i].classList.add('falto');
        });
        react(btns.filter((b) => !b.classList.contains('falto'))); hecho(bien, n, Math.max(0, (bien - (s.calla ? mal : 0)) / n));
      }, '');
      env.disabled = true; st.append(zoomable(g), h('div', { class: 'grow' }), gbar(env));
    }
    function donde(r, q) {
      const cab = h('div', { class: 'instr' }), caja = h('div', { class: 'figure mm-que' }), g = h('div', { class: 'grid mm-sitios', style: casa({ '--c': s.c, '--fi': s.f }) }); let i = 0, bien = 0, quieto = false;
      const pide = () => { quieto = false; cab.replaceChildren('¿Dónde estaba?', h('small', {}, `Imagen ${i + 1} de ${q.de.length}`)); caja.replaceChildren(img(C.byId(r.ids[q.de[i]]))); pop(caja, { from: .9 }); };
      const btns = Array.from({ length: s.c * s.f }, (_, p) => {
        const b = h('button', { class: 'gcell', type: 'button', 'aria-label': `Casilla ${p + 1}` });
        tap(b, () => {
          if (quieto || b.firstChild) return; quieto = true; const a = q.de[i], es = r.pos[a], ok = p === es, sitio = btns[es];
          if (ok) { bien++; burst(b); } else { b.classList.add('bad'); wiggle(b); }
          const e = img(C.byId(r.ids[a])); sitio.append(e); sitio.classList.add(ok ? 'ok' : 'miss'); flyIn(e, caja, { ms: 360, delay: ok ? 0 : 250 });
          setTimeout(() => { b.classList.remove('bad'); if (++i < q.de.length) pide(); else { quieto = true; cab.replaceChildren(`${bien} de ${q.de.length} en su sitio`); hecho(bien, q.de.length); } }, ok ? 650 : 1300);
        }, 200);
        g.append(b); return b;
      });
      st.append(cab, caja, g); pide();
    }
    function orden(r, q) {
      instr(st, q.de.length === r.ids.length ? 'Tócalas en el orden en que han salido' : `¿En qué orden han salido estas ${['', '', '', 'tres', 'cuatro', 'cinco', 'seis'][q.de.length]}?`);
      const van = q.de.slice().sort((a, b) => a - b); // cuál va primero, cuál después…
      orderPicker(st, q.de, { cls: ' fotos' + (q.de.length > 4 ? ' tres' : ''), render: (i) => img(C.byId(r.ids[i])), onDone(seq, btns) {
        let bien = 0; seq.forEach((b, p) => { const ok = q.de[b] === van[p]; if (ok) bien++; btns[b].classList.add(ok ? 'ok' : 'bad'); });
        react(btns); q.de.forEach((v, b) => { btns[b].querySelector('.n').textContent = String(van.indexOf(v) + 1); });
        st.querySelector('.instr').replaceChildren(bien === van.length ? '¡En su orden!' : 'Los números dicen el orden bueno');
        // Una sola fuera de sitio descoloca a las demás: cuenta también si van antes o después unas de otras
        hecho(bien, van.length, Math.max(bien / van.length, 2 * orderScore(seq.map((b) => q.de[b]), van) - 1));
      } });
    }
    function nombre(r, q) {
      let i = 0, bien = 0;
      const pide = () => {
        st.replaceChildren(); const p = q.de[i], it = C.byId(p.id), caja = h('div', { class: 'nomb' + (p.inv ? ' inv' : '') }); let quieto = false;
        instr(st, p.inv ? `¿Cuál era «${it.label}»?` : '¿Cómo se llamaba?', `Imagen ${i + 1} de ${q.de.length}`);
        if (!p.inv) caja.append(zoomable(h('div', { class: 'figure' }, img(it))));
        const op = h('div', { class: 'opts', style: { gridTemplateColumns: `repeat(${p.inv ? 3 : 2},minmax(0,1fr))` } });
        const btns = p.op.map((id) => {
          const x = C.byId(id), b = h('button', { class: 'opt' + (p.inv ? ' img' : x.label.length > 26 ? ' larga' : ''), type: 'button' }, p.inv ? img(x) : x.label);
          tap(b, () => {
            if (quieto) return; quieto = true; const ok = id === p.id; if (ok) bien++; markAnswer(btns, p.op.indexOf(id), p.op.indexOf(p.id)); i++;
            if (i < q.de.length) setTimeout(pide, ok ? 650 : 1500); else hecho(bien, q.de.length);
          }, 200);
          op.append(b); return b;
        });
        caja.append(p.inv ? zoomable(op) : op); st.append(caja);
      };
      pide();
    }
    const DICE = { cuales: 'Cuáles eran', donde: 'Dónde estaban', orden: 'El orden', nombre: 'Los nombres' };
    const fin = () => done({ score: total / s.rondas.reduce((a, r) => a + r.preg.length, 0), text: TIPOS.filter((t) => cuenta[t]).map((t) => `${DICE[t]}: ${cuenta[t][0]} de ${cuenta[t][1]}`).join('.<br>') + '.' });
    mira();
  },
};

export default [parejas, memoria];
