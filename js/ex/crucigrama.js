// Crucigrama: rejilla simétrica con casillas negras, en la que todas las letras pertenecen a dos palabras.
// El nivel cambia el tamaño y lo rebuscadas que son las definiciones. Con una temática elegida, las suyas se colocan primero, en los
// huecos largos, y luego se rehacen trozos buscando que haya más: salen entre un tercio y la mitad. No hay para llenar un cuadro entero.
import { h, tap, toast, fit, openSheet, hideSheet, rules } from '../ui.js';
import { zoomable } from '../zoom.js';
import { gbar, gbtn, terminar } from '../botones.js';
import { esc, pick, shuffle } from '../util.js';
import { escalera, peldano } from '../niveles.js';
import { aMedias } from '../medias.js';
import { plain } from '../content.js';
import { deal, pop, wave, burst } from '../anim.js';
import { keyboard } from './palabras.js';
import { bank } from './vocab.js';
import { THEMES, set, del } from '../store.js';
import { BANCO } from './crucigrama-banco.js';
import { TEMAS } from './crucigrama-temas.js';
import { banco, huecos, rellena, rejilla } from './crucigrama-motor.js';

const UP = (w) => w.toUpperCase();
const flecha = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
// t: letras del cuadro · d: de cada cien definiciones, cuántas son rebuscadas · p: letras que están ya puestas al empezar
export const NIVELES = escalera({ t: 21, d: 0, p: 2 }, `
  p- p- t=23 t=24 t=26,d=5      t=37,p=9 p-3 p-2 t=42 p-2         t=45 p- t=47,d=15 p- t=50,d=20    d=25 t=51 d=30 t=52 d=35         t=54 d=40 t=57 d=45 t=60
  d=50 t=62 d=55 t=64 d=60      t=67 d=65 t=70 d=70 d=75          t=71 d=80 t=72 d=85 t=74          t=76 d=90 t=77 d=95 t=80         t=83 d=100 t=86 t=88`);

let corrientes = null;
export function delBanco() {
  if (!corrientes) {
    corrientes = new Map(BANCO.trim().split('\n').map((l) => {
      const [shown, facil, dura] = l.split('|');
      return [plain(shown), { shown, facil: facil.split('/'), dura: dura ? dura.split('/') : [] }];
    }));
  }
  return corrientes;
}
const MAXTEMA = 4;
const VALE = /^[a-zñ]{3,11}$/;
// Vocabulario y jerga de un tema (de todos, si no se dice cuál), con su definición; y, con un tema elegido, las palabras corrientes
// que tienen una definición pensada para él. Mapa de palabra a { shown, d: [definiciones] }
export function deTema(C, theme) {
  const m = new Map(bank([...(theme ? C.words(theme) : C.allWords()), ...C.terms(theme)], (o) => o.d && VALE.test(o.w)).map((o) => [o.w, { shown: o.shown, d: [o.d] }]));
  for (const l of (TEMAS[theme] || '').trim().split('\n').filter(Boolean)) {
    const [shown, d] = l.split('|'), w = plain(shown), o = m.get(w);
    if (o) o.d.push(d); else m.set(w, { shown, d: [d] });
  }
  return m;
}
// Dos formas de la misma palabra no van juntas: amigo y amiga, ojo y ojos, asar y asado
const FAMILIA = {};
`ama amo amas amos amar amor amado amante,asa aso asar asado asador,ata ato ate atar,ore orar,olor oler olores aroma,oir oye oyo oido oidos,usa uso usos usar usado,une unir union,era eras eres eran ser soy,dan dar doy,van vas voy ven venir,lee lea leo leer lector,rio rie reir risa risas,ido ida idas irse,roe roa,osar osado,loco loca locura,cena cenar,caza cazar,robo robar ladron,cantar canta canto cante cancion,baile bailar,coser cose,creer cree credo,curar cura,ver vista mira mirar mirada,saltar salto,pasar pase paso pases,llorar llora llanto,vivir vivo viva,volar vuelo,nevar nieve,llover lluvia,sudar sudor,rima rimar,rezo rezar,toca tocar tocan toque,tapa tapar tapas,una uno unos unas,mal mala malo malos`
  .split(',').forEach((f, i) => f.trim().split(' ').forEach((w) => { FAMILIA[w] = FAMILIA[w] || i + 1; }));
const gemelas = (a, b) => (FAMILIA[a] && FAMILIA[a] === FAMILIA[b]) || (a.length > 3 && ((a.length === b.length && a.length > 4 && a.slice(0, -1) === b.slice(0, -1)) || (b.length <= a.length && [b + 's', b + 'es'].includes(a))));

function gen({ lv, theme, C, recent, mode, pinned }) {
  // Uno a medias se sigue donde se dejó, salvo que ahora se pida otra temática
  const g = mode === 'game' ? aMedias('crucigrama') : null;
  if (g && (!pinned || g.theme === pinned)) return { ...g.s, sigue: g, tema: g.theme, lv: g.lv, viejo: g.viejo, guarda: true };
  const E = peldano(lv, NIVELES);
  const mio = delBanco(), tema = deTema(C, theme);
  // Del tema elegido son las que tienen una definición suya; algo menos, las del banco que el diccionario relaciona con él
  const suyas = new Set(theme ? tema.keys() : []), cerca = new Set(theme ? C.related(theme).map((o) => plain(o.w)) : []);
  // Las que han salido hace poco se prueban las últimas; las del tema, las primeras
  const peso = (w) => (recent.has('cw:' + w) ? -2 : 0) + (suyas.has(w) ? 3 : cerca.has(w) ? 1 : 0);
  const B = banco([...new Set([...mio.keys(), ...tema.keys()])].map((w) => [w, peso(w)]));
  // Parte de las letras que son de palabras del tema; -1 si hay dos palabras iguales o casi iguales
  const nota = (l) => {
    if (l.some((a, i) => l.some((b, j) => i !== j && (a === b || gemelas(a, b))))) return -1;
    let n = 0, t = 0; for (const w of l) { t += w.length; if (suyas.has(w)) n += w.length; } return n / t;
  };
  const t0 = performance.now();
  let mejor = null;
  for (let k = 0; ; k++) {
    const pasado = performance.now() - t0;
    if (mejor && (!theme || pasado > 200)) break;
    if (pasado > 4000) break;
    const f = rejilla(E.t, pasado > 2500 ? 16 : pasado > 1200 ? 10 : 6);
    // Cuantas más palabras del tema se fijan de antemano, menos veces sale: se prueba desde cuatro hasta ninguna
    const s = rellena(f, B, { fijas: theme ? siembra(f, [...suyas], recent, pasado > 900 ? k % 2 : MAXTEMA - k % (MAXTEMA + 1)) : {} });
    const n = s ? nota(s.palabras) : -1;
    if (n >= 0 && (!mejor || n > mejor.n)) mejor = { f, ...s, n };
  }
  if (!mejor) return null;
  // Con un tema: se borra un trozo que tenga pocas palabras suyas y se vuelve a llenar, y se queda si así hay más
  if (theme) {
    const S = huecos(mejor.f), cruzan = S.map((s, i) => S.flatMap((o, j) => (j !== i && o.some((c) => s.includes(c)) ? [j] : [])));
    for (let k = 0; k < 120 && performance.now() - t0 < 600; k++) {
      const flojas = mejor.palabras.flatMap((w, i) => (suyas.has(w) ? [] : [i])); if (!flojas.length) break;
      const fuera = new Set([pick(flojas)]), n = 5 + Math.floor(Math.random() * 9);
      for (const i of fuera) { for (const j of shuffle(cruzan[i])) if (fuera.size < n) fuera.add(j); }
      const s = rellena(mejor.f, B, { intentos: 30, fijas: Object.fromEntries(mejor.palabras.flatMap((w, i) => (fuera.has(i) ? [] : [[i, w]]))) });
      const m = s ? nota(s.palabras) : -1; if (m >= mejor.n) mejor = { f: mejor.f, ...s, n: m };
    }
  }
  const defs = (w) => {
    const m = mio.get(w), t = tema.get(w), de = theme && t ? THEMES[theme].short : '';
    if (t && (theme || !m)) return { shown: t.shown, de, d: pick(t.d) };
    return { shown: m.shown, d: pick(m.dura.length && Math.random() < E.d / 100 ? m.dura : m.facil) };
  };
    const s = montar(mejor.filas, defs), casillas = [...mejor.filas.join('')].flatMap((c, i) => (c === '#' ? [] : [i]));
  return { ...s, dadas: shuffle(casillas).slice(0, E.p), tema: theme, lv, guarda: mode === 'game' };
}
// Hasta n palabras del tema en los huecos más largos, aunque se crucen, si coinciden en la letra
function siembra(filas, palabras, recent, n) {
  const S = huecos(filas), letra = {}, usadas = new Set(), fijas = {};
  const largos = S.map((s, i) => [i, s.length + Math.random() * 2]).sort((a, b) => b[1] - a[1]).map(([i]) => i);
  for (const i of largos) {
    if (usadas.size >= n) break;
    const l = palabras.filter((w) => w.length === S[i].length && !usadas.has(w) && S[i].every((c, p) => !letra[c] || letra[c] === w[p]));
    if (!l.length) continue;
    const frescas = l.filter((w) => !recent.has('cw:' + w));
    const w = fijas[i] = pick(frescas.length ? frescas : l);
    usadas.add(w); S[i].forEach((c, p) => { letra[c] = w[p]; });
  }
  return fijas;
}

// De las filas («mes###gel») salen las palabras, con su sitio y su número en orden de lectura.
// defs: definición de cada palabra; shown: cómo se escribe, con sus tildes
function montar(filas, defs) {
  const H = filas.length, W = filas[0].length, placed = [];
  const negra = (r, c) => r < 0 || c < 0 || r >= H || c >= W || filas[r][c] === '#';
  let n = 0;
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
    if (negra(r, c)) continue;
    const salen = [];
    for (const [dir, dr, dc] of [['h', 0, 1], ['v', 1, 0]]) {
      if (!negra(r - dr, c - dc) || negra(r + dr, c + dc)) continue;
      let w = ''; for (let k = 0; !negra(r + dr * k, c + dc * k); k++) w += filas[r + dr * k][c + dc * k];
      salen.push({ w, r, c, dir, ...defs(w) });
    }
    if (salen.length) { n++; salen.forEach((p) => placed.push({ ...p, n })); }
  }
  return { H, W, placed, items: placed.map((p) => 'cw:' + p.w) };
}

function mount(el, s, done) {
  rules(el, 'Completa el crucigrama', 'Toca una casilla y escribe. Toca otra vez para cambiar de dirección.');
  const { H, W } = s, sol = {}, val = {}, fixed = {}, cellEl = {};
  const words = s.placed.map((p, i) => ({ ...p, i, cells: [...p.w].map((ch, j) => { const id = (p.r + (p.dir === 'v' ? j : 0)) * W + p.c + (p.dir === 'h' ? j : 0); sol[id] = ch; return id; }) }));
  const order = ['h', 'v'].flatMap((dir) => words.filter((w) => w.dir === dir).sort((a, b) => a.n - b.n));
  let sel = order[0], pos = 0, ended = false, hints = 0, checks = 0;
  for (const id of s.dadas || []) { val[id] = sol[id]; fixed[id] = true; }
  if (s.sigue) { Object.assign(val, s.sigue.val); Object.assign(fixed, s.sigue.fixed); hints = s.sigue.hints; checks = s.sigue.checks; }
  const guarda = () => { if (s.guarda && !ended) set('crucigrama', { lv: s.lv, v: s.viejo ? 1 : 2, theme: s.tema, s: { H, W, placed: s.placed, items: s.items }, val, fixed, hints, checks }); };

  const grid = h('div', { class: 'cw', style: { gridTemplateColumns: `repeat(${W},1fr)`, '--w': W } });
  for (let id = 0; id < H * W; id++) {
    if (!sol[id]) { grid.append(h('div', { class: 'cwx' })); continue; }
    const st = words.find((w) => w.cells[0] === id);
    const b = h('button', { class: 'cwc', type: 'button' }, st ? h('i', {}, String(st.n)) : null, h('span', {}, ''));
    tap(b, () => select(id), 60);
    cellEl[id] = b; grid.append(b);
  }
  const allCells = Object.keys(cellEl).map(Number);
  const zoom = zoomable(grid);

  // Definición de la palabra elegida; al tocarla se abre la lista entera
  const clueTxt = h('button', { class: 'cb-txt', type: 'button', 'aria-label': 'Ver todas las definiciones' });
  const prevB = h('button', { class: 'cb-nav', type: 'button', 'aria-label': 'Definición anterior', html: flecha('M14.5 5.5L8 12l6.5 6.5') });
  const nextB = h('button', { class: 'cb-nav', type: 'button', 'aria-label': 'Definición siguiente', html: flecha('M9.5 5.5L16 12l-6.5 6.5') });
  const clueBar = h('div', { class: 'cluebar' }, prevB, clueTxt, nextB);

  const llena = (w) => w.cells.every((id) => val[id]);
  const firstEmpty = (w) => Math.max(0, w.cells.findIndex((id) => !val[id]));
  const go = (w) => { sel = w; pos = firstEmpty(w); draw(); };
  const step = (k) => go(order[(order.indexOf(sel) + k + order.length) % order.length]);
  tap(prevB, () => step(-1), 80); tap(nextB, () => step(1), 80);
  tap(clueTxt, () => {
    const clues = h('div', { class: 'clues' });
    for (const [dir, name] of [['h', 'Horizontales'], ['v', 'Verticales']]) {
      const box = h('div', {}, h('b', {}, name));
      for (const w of order.filter((x) => x.dir === dir)) {
        const li = h('button', { class: 'clue' + (w === sel ? ' on' : '') + (llena(w) ? ' hecha' : ''), type: 'button' }, h('i', {}, String(w.n)),
          h('span', {}, w.d, h('small', {}, w.cells.map((id) => (val[id] ? UP(val[id]) : '·')).join(' '))));
        tap(li, () => { hideSheet(); go(w); }, 80); box.append(li);
      }
      clues.append(box);
    }
    const ok = h('button', { class: 'btn ghost mt', type: 'button', 'data-back': true }, 'Cerrar'); tap(ok, hideSheet);
    openSheet(h('div', { class: 'in' }, h('h3', {}, 'Definiciones'), clues, ok));
  }, 150);

  function select(id) {
    const here = words.filter((w) => w.cells.includes(id));
    if (sel.cells[pos] === id && here.length > 1) sel = here.find((w) => w !== sel);
    else if (!sel.cells.includes(id)) sel = here.find((w) => w.dir === sel.dir) || here[0];
    pos = sel.cells.indexOf(id);
    draw();
  }
  function draw() {
    for (const id of allCells) {
      const b = cellEl[id];
      b.classList.toggle('inword', sel.cells.includes(id));
      b.classList.toggle('cur', sel.cells[pos] === id);
      b.querySelector('span').textContent = val[id] ? UP(val[id]) : '';
    }
    zoom.reveal(cellEl[sel.cells[pos]]);
    const def = h('span', {}, sel.d);
    clueTxt.replaceChildren(h('i', {}, `${sel.n} ${sel.dir === 'h' ? 'horizontal' : 'vertical'} · ${sel.w.length} letras${sel.de ? ' · ' + sel.de : ''}`), def);
    // En dos líneas como mucho, para que el cuadro no cambie de tamaño: si no cabe, letra algo menor
    for (const c of ['larga', 'muy']) if (def.offsetHeight > 2.5 * parseFloat(getComputedStyle(def).lineHeight)) def.className = c;
  }

  const solved = () => allCells.every((id) => val[id] === sol[id]);
  const finish = (gaveUp) => {
    if (ended) return; ended = true; kb.lock(); if (s.guarda) del('crucigrama');
    const good = allCells.filter((id) => val[id] === sol[id]).length;
    const faltan = words.filter((w) => w.cells.some((id) => val[id] !== sol[id])).sort((a, c) => c.w.length - a.w.length); // las más largas primero
    allCells.forEach((id) => { if (val[id] !== sol[id]) { cellEl[id].classList.add('fixme'); val[id] = sol[id]; } });
    draw();
    wave(allCells.slice().sort((a, b) => (Math.floor(a / W) + a % W) - (Math.floor(b / W) + b % W)).map((id) => cellEl[id]), { step: 10, up: 7 });
    if (!gaveUp) burst(grid, { n: 22, spread: 120 });
    const sc = gaveUp ? 0.6 * good / allCells.length : Math.max(0.4, 1 - hints * 0.04 - checks * 0.03);
    setTimeout(() => done({ score: sc, text: gaveUp ? `Tenías bien ${good} de ${allCells.length} casillas.${faltan.length ? `<br>${faltan.length > 8 ? 'Te faltaban, entre otras' : 'Te faltaban'}: ${faltan.slice(0, 8).map((w) => esc(UP(w.shown))).join(', ')}.` : ''}` : '¡Crucigrama completo!' + (hints ? ` Con ${hints} ${hints === 1 ? 'pista' : 'pistas'}.` : '') }), gaveUp ? 900 : 700);
  };
  const kb = keyboard((k) => {
    if (ended) return;
    const id = sel.cells[pos];
    if (k === 'CLEAR') {
      // La palabra elegida entera, menos las letras dadas y las que ya forman parte de otra palabra completa
      const full = new Set(words.filter((w) => w !== sel && llena(w)).flatMap((w) => w.cells));
      sel.cells.forEach((c) => { if (!fixed[c] && !full.has(c)) { delete val[c]; cellEl[c].classList.remove('wrong'); } });
      pos = firstEmpty(sel); draw(); guarda(); return;
    }
    if (k === 'DEL') {
      if (!(val[id] && !fixed[id]) && pos > 0) pos--;
      const c = sel.cells[pos]; if (!fixed[c]) { delete val[c]; cellEl[c].classList.remove('wrong'); }
      draw(); guarda(); return;
    }
    if (!fixed[id]) { val[id] = k; cellEl[id].classList.remove('wrong'); pop(cellEl[id].querySelector('span'), { from: 1.9, ms: 180 }); }
    avanza(); draw(); guarda();
    if (solved()) finish(false);
    else if (allCells.every((c) => val[c])) toast('Está todo lleno, pero alguna letra no encaja. Pulsa «Ver fallos».');
  }, (e) => {
    // Con el teclado del ordenador: flechas para moverse, espacio para cambiar de dirección e Intro o tabulador para otra definición
    if (ended) return false;
    const va = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -W, ArrowDown: W }[e.key], cur = sel.cells[pos];
    if (e.key === ' ') select(cur);
    else if (e.key === 'Enter' || e.key === 'Tab') step(e.shiftKey ? -1 : 1);
    else if (va) {
      let id = cur + va; const dentro = (c) => c >= 0 && c < H * W && (Math.abs(va) > 1 || Math.floor(c / W) === Math.floor(cur / W));
      while (dentro(id) && !sol[id]) id += va;
      if (!dentro(id)) return true;
      const dir = Math.abs(va) > 1 ? 'v' : 'h'; sel = words.find((w) => w.dir === dir && w.cells.includes(id)) || words.find((w) => w.cells.includes(id)); pos = sel.cells.indexOf(id); draw();
    } else return false;
    return true;
  });
  // A la casilla siguiente; al acabar la palabra, a la siguiente definición sin terminar
  function avanza() {
    if (pos < sel.cells.length - 1) { pos++; return; }
    if (!llena(sel)) return;
    const i = order.indexOf(sel), nx = order.slice(i + 1).concat(order.slice(0, i)).find((w) => !llena(w));
    if (nx) { sel = nx; pos = firstEmpty(nx); }
  }
  const check = gbtn('Ver fallos', () => {
    checks++; guarda(); let bad = 0;
    allCells.forEach((id) => { if (val[id] && val[id] !== sol[id]) { cellEl[id].classList.add('wrong'); bad++; } });
    toast(bad ? `Hay ${bad} ${bad === 1 ? 'letra que no encaja' : 'letras que no encajan'} (en rojo).` : 'De momento, todo bien.');
  }, 'ghost', 'fallos');
  const hint = gbtn('Una letra', () => {
    const cur = sel.cells[pos], id = val[cur] !== sol[cur] ? cur : sel.cells.find((c) => val[c] !== sol[c]);
    if (id == null || ended) return;
    val[id] = sol[id]; fixed[id] = 1; hints++; cellEl[id].classList.add('given'); cellEl[id].classList.remove('wrong');
    pos = sel.cells.indexOf(id); avanza(); draw(); guarda(); pop(cellEl[id]); if (solved()) finish(false);
  }, 'ghost', 'pista');
  el.append(fit(zoom, W / H, 150, W * 64), clueBar, kb.el, gbar(check, hint, terminar(() => finish(true))));
  allCells.forEach((id) => { if (fixed[id]) cellEl[id].classList.add('given'); });
  if (s.sigue) { sel = order.find((w) => !llena(w)) || sel; pos = firstEmpty(sel); toast('Sigues donde lo dejaste'); }
  draw(); deal(Object.values(cellEl), { from: 'crece', step: 6 });
}

export default [{ id: 'crucigrama', fam: 'lang', name: 'Crucigrama', themed: 'elegida', long: true, guarda: true, cabe: 6, gen, mount }];
