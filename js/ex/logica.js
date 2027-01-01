// Problema lógico: la cuadrícula lógica de toda la vida («Ana tiene un perro y vive en Sevilla»). Se dan unas pistas y hay que rellenar
// una tabla con lo que le toca a cada persona. Los problemas se inventan en el momento (logica-motor.js) y siempre salen razonando.
import { h, tap, toast, rules } from '../ui.js';
import { gbar, gbtn, borrar, terminar, dudosas } from '../botones.js';
import { arrastra } from '../arrastre.js';
import { deal, pop, wave, burst, wiggle } from '../anim.js';
import { pick, sample, shuffle, esFacil, esc, norm, rnd, cap } from '../util.js';
import { escalera, peldano } from '../niveles.js';
import { crea, siguiente, cumple } from './logica-motor.js';
import { CASOS, PERSONAS } from './logica-datos.js';

// ---------------- Cómo se dice cada cosa ----------------
const ART = { '': ['un', 'el'], f: ['una', 'la'], p: ['unos', 'los'], fp: ['unas', 'las'] };
const leeValor = (t) => { // «f:Tortuga=tortuga», «L|Lunes=lunes», «Sevilla»
  const [, g = '', , sig, lab, x] = /^(?:(fp|f|p):)?((.+?)\|)?([^=]+)(?:=(.+))?$/.exec(t);
  return { art: ART[g], sig: sig || lab[0], lab, x: x || lab };
};
const une = (a, b, y = 'o') => `${a} ${y === 'o' && /^h?[oó]/i.test(b) ? 'u' : y === 'y' && /^h?[ií](?![aeoá])/i.test(b) ? 'e' : y} ${b}`;
const contrae = (t) => t.replace(/\ba el /g, 'al ').replace(/\bde el /g, 'del ');
// El complemento con un valor. def: con el artículo determinado
function trozos(cat, v, def) {
  const { art, x } = cat.v[v], [pre, resto] = cat.como.includes('|') ? cat.como.split('|') : ['', cat.como], [a, z] = resto.split('{x}');
  const pon = (t) => { t = t.replace('{un}', def ? art[1] : art[0]).replace('{el}', art[1]); return def ? t.replace(/^un /, 'el ').replace(/^una /, 'la ') : t; };
  return [pon(pre), pon(a) + x, z];
}
const comp = (cat, v, def) => trozos(cat, v, def).join('');
const hace = (cat, v) => `${cat.verbo} ${comp(cat, v)}`;
// Una pista en palabras. Una «cosa» es categoría × n + valor; la categoría 0 son las personas
function frase(p, { n, gente, cats }) {
  let [t, a, b, c, d] = p; const cat = (x) => cats[Math.floor(x / n) - 1], per = (x) => x < n, val = (x) => x % n;
  const quien = (x) => (per(x) ? gente[x].n : `quien ${cat(x).verbo} ${comp(cat(x), val(x), true)}`);
  const nada = (x) => `no ${cat(x).verbo} ${comp(cat(x), val(x), true)}`;
  if ((t === 'ni' || t === 'o') && cat(b) === cat(c) && cat(b).orden && b > c) [b, c] = [c, b]; // «el lunes o el jueves», no al revés
  if (t === 'si') { const [x, y] = per(b) ? [b, a] : [a, b]; return `${quien(x)} ${hace(cat(y), val(y))}`; }
  if (t === 'no') { const [x, y] = per(b) ? [b, a] : [a, b]; return `${quien(x)} ${nada(y)}`; }
  if (t === 'ni') {
    const k = cat(b), junto = k.como.includes('|'), [pre, x, z] = trozos(k, val(b), !junto), y = trozos(k, val(c), !junto)[1];
    return `${quien(a)} no ${k.verbo} ${junto ? pre + x : 'ni ' + x} ni ${y}${z}`;
  }
  if (t === 'o') {
    if (cat(b) === cat(c)) { const [pre, x, z] = trozos(cat(b), val(b)), y = trozos(cat(c), val(c))[1]; return `${quien(a)} ${cat(b).verbo} ${pre}${une(x, y)}${z}`; }
    return `${quien(a)} ${une(hace(cat(b), val(b)), hace(cat(c), val(c)))}, pero no las dos cosas`;
  }
  if (t === 'uno') { const ella = gente[a].ella && gente[b].ella; return `de ${une(gente[a].n, gente[b].n, 'y')}, ${ella ? 'una' : 'uno'} ${hace(cat(c), val(c))} y ${ella ? 'la otra' : 'el otro'} ${hace(cat(d), val(d))}`; }
  // En orden: de las dos formas de decirlo, mejor la que empieza por una persona
  const ord = cats[c - 1].orden, alReves = per(a) === per(b) ? Math.random() < 0.5 : per(b), [x, y] = alReves ? [b, a] : [a, b];
  return `${quien(x)} ${ord[t === 'junto' ? 4 : (t === 'justo' ? 2 : 0) + (alReves ? 1 : 0)].replace('{b}', quien(y))}`;
}
const pista = (p, prob) => cap(contrae(frase(p, prob))) + '.';
// «Ana tiene un perro y vive en Sevilla.»
function resumen(i, { gente, cats }, de) {
  const l = []; let dos = false;
  cats.forEach((k, c) => {
    const v = de[c + 1][i]; if (!c || cats[c - 1].verbo !== k.verbo || dos === c - 1) { l.push(hace(k, v)); return; }
    l.push(une(l.pop(), comp(k, v), 'y')); dos = c; // «tiene 50 años y un gato, y vive en Lugo»
  });
  const z = l.pop(); return contrae(`${gente[i].n} ${l.length ? une(l.join(', ') + (dos !== false ? ',' : ''), z, 'y') : z}.`);
}

// ---------------- El problema ----------------
// Personas, categorías, y cómo son las pistas: cuáles salen y con qué peso, cuántas dan una respuesta hecha, cuántas en total
// y cuántas vueltas hay que darles
// CLASES: cómo son las pistas, de más a menos directas, y cuántas hay como mucho
const CLASES = [
  [{ si: 3, no: 3, o: 1 }, 4], [{ si: 3, no: 3, o: 2 }, 6], [{ si: 2, no: 3, ni: 2, o: 2 }, 6], [{ si: 3, no: 3, ni: 2, o: 2 }, 7],
  [{ si: 3, no: 2, ni: 2, o: 2, antes: 3, justo: 2 }, 7], [{ si: 4, no: 2, ni: 2, o: 2, antes: 2, justo: 3, junto: 1 }, 9],
  [{ si: 3, no: 1, ni: 2, o: 3, uno: 1, antes: 2, justo: 3, junto: 2 }, 8], [{ si: 1, ni: 2, o: 3, uno: 2, antes: 2, justo: 3, junto: 3 }, 8],
  [{ si: 3, no: 1, ni: 2, o: 3, uno: 1, antes: 2, justo: 3, junto: 2 }, 10], [{ si: 1, ni: 2, o: 3, uno: 2, antes: 2, justo: 3, junto: 3 }, 10],
];
// f: clase de pistas · n: personas · c: cosas de cada una · d: pistas que dan una respuesta hecha, como mucho · v: vueltas que hay que darles
const NIVELES = escalera({ f: 1, n: 3, c: 2, d: 3, v: 1 }, `
  d- d- v d- f=2,c=3,d=3,v=2           d- d- v d- f=3,n=4,c=2,d=2         d- v d- f=4,c=3,d=4,v=2 d-     v d- d- v f=5,d=3,v=3     d- v d- v f=6,c=4,d=4,v=3
  v d- d- v f=7,n=5,c=3,d=3,v=3        v d- v d- f=8,d=2,v=4              d- v v d- f=9,c=4,d=4,v=4      d- v d- d- f=10,d=2,v=4    d- v v d-`);
// n valores con la inicial distinta; los que van en orden, seguidos
function valores(cat, n) {
  const l = cat[3].map(leeValor);
  if (cat[4]) { const i = l[0].sig === '1' ? 0 : rnd(l.length - n + 1); return l.slice(i, i + n); }
  const out = [], hay = new Set();
  for (const x of shuffle(l)) if (out.length < n && !hay.has(norm(x.sig))) { hay.add(norm(x.sig)); out.push(x); }
  return out.length === n ? out.sort((a, b) => a.lab.localeCompare(b.lab, 'es')) : null;
}
function gen({ lv, theme, recent }) {
  const { f, n, c: C, d: max, v } = peldano(lv, NIVELES), [pesos, tope] = CLASES[f - 1], vueltas = [v, v + 1], conOrden = pesos.antes ? (f >= 8 ? 2 : 1) : 0;
  const suyos = CASOS.filter((x) => x.tema === theme), l = suyos.length ? suyos : CASOS;
  const frescos = l.filter((x) => !recent || !recent.has('lg:' + x.de)), caso = pick(frescos.length ? frescos : l);
  const ord = shuffle(caso.c.filter((c) => c[4])), resto = shuffle(caso.c.filter((c) => !c[4])), nOrd = Math.min(ord.length, conOrden || rnd(2));
  const elegidas = [...ord.slice(0, nOrd), ...resto].slice(0, C); for (const c of ord.slice(nOrd)) if (elegidas.length < C) elegidas.push(c);
  const cats = shuffle(elegidas).map((c) => ({ t: c[0], verbo: c[1], como: c[2], v: valores(c, n), orden: c[4] || null }));
  const gente = sample(PERSONAS, n).map((x) => ({ n: x.replace('*', ''), ella: !x.endsWith('*') })).sort((a, b) => a.n.localeCompare(b.n, 'es'));
  const orden = pesos.antes ? cats.map((c, i) => (c.orden ? i + 1 : 0)).filter(Boolean) : [];
  const g = crea({ n, K: C + 1, orden, pesos, max, tope, vueltas }); if (!g) return null;
  const prob = { n, gente, cats };
  return { ...prob, sol: g.sol, pistas: g.pistas, textos: g.pistas.map((p) => pista(p, prob)), de: caso.de, tema: caso.tema, tenue: esFacil(lv), items: ['lg:' + caso.de] };
}

// ---------------- La partida ----------------
function mount(el, s, done) {
  rules(el, 'Problema lógico', 'Lee las pistas y rellena la tabla.');
  const { n, cats, gente, sol, pistas } = s, C = cats.length;
  const de = sol.map((l) => { const o = []; l.forEach((p, v) => (o[p] = v)); return o; }); // de[c][persona] = valor
  let val = Array(n * C).fill(-1), dud = Array(n * C).fill(false), no = Array(n * C).fill(0), sel = 0, modo = '', ended = false, ayudas = 0, fallos = 0, probado = '';
  const dado = new Set(), hist = [], P = (i) => Math.floor(i / C), Q = (i) => i % C; // casilla = persona × categorías + categoría; dud: puesta con «Quizá»

  const pel = s.textos.map((t, i) => { const b = h('button', { class: 'lg-p', type: 'button', 'aria-pressed': 'false' }, h('i', {}, String(i + 1)), h('span', {}, t)); tap(b, () => { const x = b.classList.toggle('hecha'); b.setAttribute('aria-pressed', String(x)); b.classList.remove('mal', 'mira'); mide(); }, 120); return b; });
  const lst = h('div', { class: 'lg-lista' }, h('p', { class: 'lg-de' }, `${['Tres', 'Cuatro', 'Cinco'][n - 3]} personas que ${s.de}.`), ...pel), bDud = dudosas(() => { if (ended) return; apunta(); dud.fill(false); draw(); comprueba(); }, () => { if (ended) return; apunta(); val = val.map((v, i) => (dud[i] ? -1 : v)); dud.fill(false); draw(); }), caja = h('div', { class: 'lg-pistas' + (pistas.length > 7 ? ' muchas' : '') }, lst, bDud);
  // La lista ocupa lo que haga falta y, si no cabe, se desplaza ella sola: abajo se difumina mientras quede algo por ver
  const mide = () => { const alto = lst.scrollHeight - (parseFloat(getComputedStyle(lst).paddingBottom) || 0); caja.style.setProperty('--h', alto + 'px'); caja.classList.toggle('sobra', alto > lst.clientHeight + 6); caja.classList.toggle('mas', lst.scrollTop + lst.clientHeight < lst.scrollHeight - 6); };
  lst.addEventListener('scroll', mide, { passive: true });

  const largo = (t) => (t.length > 10 ? ' l3' : t.length > 8 ? ' l2' : t.length > 6 ? ' l1' : '');
  const cel = [], tabla = h('div', { class: `lg-tabla n${n}`, style: { '--k': C } }, h('span', {}), ...cats.map((c) => h('b', { class: 'lg-t' + largo(c.t) }, c.t)));
  gente.forEach((g, p) => {
    tabla.append(h('b', { class: 'lg-q' }, g.n));
    cats.forEach((c, q) => { const i = p * C + q, b = h('button', { class: 'lg-c', type: 'button', 'aria-label': `${g.n}: ${c.t}` }); tap(b, () => { sel = i; draw(); }, 60); cel[i] = b; tabla.append(b); });
  });
  const pal = h('div', { class: 'lg-pal', style: { '--n': n } });

  const quienTiene = (q, v) => { for (let p = 0; p < n; p++) if (val[p * C + q] === v) return p; return -1; };
  const puede = (i, v) => { const p = quienTiene(Q(i), v); return !(no[i] & (1 << v)) && (p < 0 || p === P(i)); };
  const lleno = () => val.every((v) => v >= 0);
  const apunta = () => { hist.push([val.slice(), no.slice(), sel, dud.slice()]); if (hist.length > 200) hist.shift(); limpia(); };
  const limpia = () => { pel.forEach((b) => b.classList.remove('mal', 'mira')); cel.forEach((b) => b.classList.remove('bad')); };
  function pon(v) {
    if (ended || dado.has(sel)) return;
    const quiza = modo === 'quiza', ya = val[sel] === v; apunta();
    if (ya && dud[sel] === quiza) val[sel] = -1; // el mismo toque la quita; con «Quizá» cambiado, solo pasa de dudosa a segura, o al revés
    else if (!ya) { const p = quienTiene(Q(sel), v), otra = p * C + Q(sel); if (p >= 0) { if (dado.has(otra)) { hist.pop(); wiggle(cel[otra]); return; } val[otra] = -1; dud[otra] = false; } val[sel] = v; no[sel] &= ~(1 << v); }
    dud[sel] = quiza && val[sel] >= 0; draw(); if (val[sel] === v) pop(cel[sel].firstChild, { from: 1.5, ms: 200 }); comprueba();
  }
  function tacha(v) {
    if (ended || dado.has(sel)) return;
    apunta(); no[sel] ^= 1 << v; if (val[sel] === v) { val[sel] = -1; dud[sel] = false; } draw();
  }
  function comprueba() {
    if (!lleno()) return;
    const quien = (x) => { const c = Math.floor(x / n); return c ? quienTiene(c - 1, x % n) : x; }, lugar = (x, c) => val[quien(x) * C + c - 1];
    const mal = pistas.map((p, i) => (cumple(p, quien, lugar) ? -1 : i)).filter((i) => i >= 0);
    if (!mal.length) return finish(false);
    if (dud.some(Boolean)) { toast('Con las dudosas está todo puesto, pero hay pistas que no se cumplen.', 3200); return; } // son suposiciones: no se corrigen
    if (probado !== val.join()) { probado = val.join(); fallos++; }
    mal.forEach((i) => { pel[i].classList.add('mal'); pel[i].classList.remove('hecha'); }); mide(); ensena(mal[0]);
    toast(mal.length === 1 ? 'Está todo puesto, pero una pista no se cumple: la marcada en rojo.' : `Está todo puesto, pero ${mal.length} pistas no se cumplen: las marcadas en rojo.`, 3600);
  }
  const ensena = (i) => { const b = pel[i]; if (b) lst.scrollTo({ top: Math.max(0, b.offsetTop - 30), behavior: 'smooth' }); };
  // En los niveles fáciles, lo que ya está completo y bien se atenúa. Lo dudoso no cuenta
  const bien = (i) => val[i] >= 0 && !dud[i] && de[Q(i) + 1][P(i)] === val[i], todas = (k, f) => new Set(s.tenue && !ended ? [...Array(k).keys()].filter((x) => cel.every((_, i) => f(i) !== x || bien(i))) : []);
  function draw() {
    const filas = todas(n, P), cols = todas(C, Q);
    cel.forEach((b, i) => {
      const v = val[i], c = cats[Q(i)];
      b.className = `lg-c${i === sel && !ended ? ' sel' : ''}${dud[i] ? ' duda' : ''}${filas.has(P(i)) || cols.has(Q(i)) ? ' ok' : ''}${dado.has(i) ? ' dada' : ''}${b.classList.contains('bad') ? ' bad' : ''}${b.classList.contains('fixme') ? ' fixme' : ''}`;
      b.replaceChildren(v >= 0 ? h('span', { class: 'lg-v' + largo(c.v[v].lab) }, c.v[v].lab) : h('span', { class: 'lg-n' }, ...c.v.map((x, k) => h('i', { class: puede(i, k) ? null : 'no' }, x.sig))));
    });
    tabla.querySelectorAll('.lg-q').forEach((b, p) => { b.classList.toggle('on', p === P(sel) && !ended); b.classList.toggle('ok', filas.has(p)); });
    tabla.querySelectorAll('.lg-t').forEach((b, q) => { b.classList.toggle('on', q === Q(sel) && !ended); b.classList.toggle('ok', cols.has(q)); });
    const c = cats[Q(sel)];
    if (pal.dataset.q !== String(Q(sel))) {
      pal.dataset.q = Q(sel);
      pal.replaceChildren(...c.v.map((x, v) => {
        const b = h('button', { class: 'lg-o', type: 'button' }, h('b', { class: largo(x.lab).trim() || null }, x.lab), h('small', {})); let t = 0, largoYa = false;
        // Un toque pone (o tacha, con «Tachar» puesto); mantener pulsado o el botón derecho tacha siempre
        b.addEventListener('pointerdown', (e) => { largoYa = false; clearTimeout(t); if (!e.button) t = setTimeout(() => { largoYa = true; if (b.isConnected) tacha(v); }, 420); });
        for (const e of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(e, () => clearTimeout(t));
        b.addEventListener('contextmenu', (e) => { e.preventDefault(); clearTimeout(t); if (!largoYa) { largoYa = true; tacha(v); setTimeout(() => (largoYa = false), 60); } });
        b.addEventListener('click', (e) => { if (largoYa) { largoYa = false; e.stopImmediatePropagation(); } }, true);
        const usa = () => (modo === 'no' ? tacha(v) : pon(v)); tap(b, usa, 60);
        // Y se puede llevar hasta la casilla de cualquiera, en su columna
        return arrastra(b, { que: () => !ended && !largoYa, donde: (u) => { const c = u.closest && u.closest('.lg-c'), i = c ? cel.indexOf(c) : -1; return i >= 0 && Q(i) === Q(sel) && !dado.has(i) ? c : null; }, coge: () => { clearTimeout(t); cel.forEach((c, i) => c.classList.toggle('vale', Q(i) === Q(sel) && !dado.has(i))); }, fin: () => cel.forEach((c) => c.classList.remove('vale')), suelta: (c) => { if (!c) return; const i = cel.indexOf(c); sel = i; if (modo !== 'no' && val[i] === v && dud[i] === (modo === 'quiza')) { draw(); return; } usa(); } });
      }));
    }
    [...pal.children].forEach((b, v) => {
      const p = quienTiene(Q(sel), v), otro = p >= 0 && p !== P(sel);
      b.className = `lg-o${val[sel] === v ? ' on' : ''}${otro ? ' de' : ''}${no[sel] & (1 << v) ? ' no' : ''}`; b.lastChild.textContent = otro ? gente[p].n : '';
      b.setAttribute('aria-pressed', String(val[sel] === v));
    });
    for (const [b, m] of [[bTacha, 'no'], [bQuiza, 'quiza']]) { b.classList.toggle('on', modo === m); b.setAttribute('aria-pressed', String(modo === m)); }
    pal.dataset.modo = modo; bDud.hidden = ended || !dud.some(Boolean);
  }

  const finish = (gaveUp) => {
    if (ended) return; ended = true; dud.fill(false);
    const bien = val.filter((v, i) => v >= 0 && de[Q(i) + 1][P(i)] === v).length, mal = val.filter((v) => v >= 0).length - bien, puestas = dado.size;
    cel.forEach((b, i) => { const v = de[Q(i) + 1][P(i)]; b.classList.remove('bad'); if (val[i] !== v) { b.classList.add('fixme'); val[i] = v; } }); limpia(); draw();
    el.classList.add('lg-fin'); pal.hidden = true;
    wave(cel, { step: 26, up: 6 }); if (!gaveUp) burst(tabla, { n: 20, spread: 110 });
    const total = n * C, sc = gaveUp ? Math.max(0, 0.55 * (bien - puestas - mal / (n - 1)) / total) : Math.max(0.4, 1 - ayudas * 0.08 - fallos * 0.05);
    const cola = [ayudas ? `${ayudas} ${ayudas === 1 ? 'ayuda' : 'ayudas'}` : '', fallos ? `${fallos} ${fallos === 1 ? 'intento fallido' : 'intentos fallidos'}` : ''].filter(Boolean).join(' y ');
    const txt = gaveUp ? `Tenías bien ${bien} de ${total} casillas.` : `¡Resuelto!${cola ? ` Con ${cola}.` : ''}`;
    setTimeout(() => done({ score: sc, text: txt + '<br>' + gente.map((g, i) => esc(resumen(i, s, de))).join('<br>') }), gaveUp ? 900 : 800);
  };
  const ayuda = gbtn('Pista', () => {
    if (ended) return;
    limpia();
    // Primero, lo que está mal: con un error por medio no se puede seguir razonando
    const mal = val.findIndex((v, i) => v >= 0 && de[Q(i) + 1][P(i)] !== v);
    if (mal >= 0) { ayudas++; sel = mal; cel[mal].classList.add('bad'); draw(); wiggle(cel[mal]); toast(`${dud[mal] ? 'Este «quizá» no era' : 'Hay algo mal puesto'}: ${gente[P(mal)].n} no ${contrae(cats[Q(mal)].verbo + ' ' + comp(cats[Q(mal)], val[mal], true))}.`, 3200); return; }
    const t = no.findIndex((m, i) => m & (1 << de[Q(i) + 1][P(i)]));
    if (t >= 0) { ayudas++; sel = t; const v = de[Q(t) + 1][P(t)]; apunta(); no[t] &= ~(1 << v); draw(); wiggle(cel[t]); toast(`Habías tachado algo que sí puede ser: ${gente[P(t)].n}, ${cats[Q(t)].v[v].lab}.`, 3200); return; }
    const r = siguiente(n, C + 1, pistas, val.flatMap((v, i) => (v >= 0 ? [[P(i), (Q(i) + 1) * n + v]] : []))); if (!r) return;
    ayudas++; apunta(); sel = r.a * C + Math.floor(r.b / n) - 1; val[sel] = r.b % n; dud[sel] = false; dado.add(sel); hist.length = 0; draw(); pop(cel[sel].firstChild, { from: 1.6 });
    r.con.forEach((i) => { pel[i].classList.add('mira'); pel[i].classList.remove('hecha'); }); mide(); if (r.con.length) ensena(Math.min(...r.con));
    toast(!r.con.length ? 'Es la única que quedaba, por lo que ya has puesto.' : r.con.length === 1 ? 'Sale de la pista marcada y de lo que ya hay en la tabla.' : 'Sale de juntar las pistas marcadas.', 3200);
    comprueba();
  }, 'ghost', 'pista');
  const cambia = (m) => () => { if (ended) return; modo = modo === m ? '' : m; draw(); if (modo === 'quiza') toast('Quizá: lo que pongas ahora queda como dudoso.', 2400); };
  const bTacha = gbtn('Tachar', cambia('no'), 'ghost', 'tachar'), bQuiza = gbtn('Quizá', cambia('quiza'), 'ghost', 'quiza');
  const bBorra = borrar(() => { if (ended || !hist.length) return; [val, no, sel, dud] = hist.pop(); limpia(); draw(); }, () => { if (ended) return; val = val.map((v, i) => (dado.has(i) ? v : -1)); dud.fill(false); no = no.map(() => 0); hist.length = 0; limpia(); draw(); }, { ask: 'Se vacía la tabla entera y se quita lo tachado. Lo que te ha dado una pista se queda.' });

  // Con el teclado del ordenador: flechas para moverse y 1, 2, 3… para poner la respuesta (con mayúsculas, para tacharla)
  const tecla = (e) => {
    if (!el.isConnected) { document.removeEventListener('keydown', tecla); return; }
    if (ended || e.ctrlKey || e.metaKey || e.altKey || !document.getElementById('sheet').hidden) return;
    const va = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -C, ArrowDown: C }[e.key], d = /^Digit([1-5])$/.exec(e.code);
    if (va) { const i = sel + va; if (i >= 0 && i < n * C && (Math.abs(va) > 1 || C === 1 || P(i) === P(sel))) { sel = i; draw(); } e.preventDefault(); } else if (d && +d[1] <= n) { (e.shiftKey ? tacha : pon)(d[1] - 1); e.preventDefault(); } else if (e.key === 'Backspace') { bBorra.click(); e.preventDefault(); }
  };
  document.addEventListener('keydown', tecla);

  el.append(caja, tabla, pal, gbar(bBorra, bTacha, bQuiza, ayuda, terminar(() => finish(true))));
  draw(); mide(); if (typeof ResizeObserver === 'function') { const ro = new ResizeObserver(mide); ro.observe(lst); ro.observe(pel[0]); };
  deal(pel, { from: 'crece', step: 40 }); deal(cel, { from: 'crece', step: 14 });
}

export default [{ id: 'logica', fam: 'razon', name: 'Problema lógico', themed: true, long: true, cabe: 20, sirve: (C, t) => CASOS.some((x) => x.tema === t), gen, mount }];
export { NIVELES, pista, resumen };
