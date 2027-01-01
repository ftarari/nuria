// Mosaico escondido (nonograma): al resolverlo sale un dibujo, uno de los azulejos.
// Se apunta con cuatro herramientas: «Pintar» (la misma casilla pasa de pintada a cruz y de cruz a nada), «Cruz», «Punto» (u otra señal
// pequeña) y «Goma». Al arrastrar se marca una línea recta y se dice cuántas casillas van. Con el ratón, el botón derecho pone la cruz.
// Los números se van tachando según aparecen sus grupos, y una línea que ya no puede cuadrar se pone en rojo.
// Las ayudas: «Pista» rellena lo que se sabe de una línea entera, y en «Ayudas» están las demás y cómo se tachan los números.
import { h, tap, toast, sinToast, fit, rules, openSheet, hideSheet } from '../ui.js';
import { zoomable } from '../zoom.js';
import { gbar, gbtn, borrar, terminar, dudosas, BI } from '../botones.js';
import { pick, esFacil } from '../util.js';
import { settings, saveSettings } from '../store.js';
import { motivo } from '../motivos.js';
import { dibujo, hayDibujos } from './mosaico-banco.js';
import { clueOf, lineOf, mira, hechos, numeros } from './mosaico-lineas.js';
import { NIVELES, resuelto, apunta } from './mosaico-galeria.js';
import { peldano } from '../niveles.js';
import { deal, pop, wave, burst, touch, wiggle } from '../anim.js';

const TINTAS = ['#1F4E8C', '#0B6B45', '#A8443A', '#6B3A63', '#1F3A68', '#8A5A2B']; // color de las casillas mientras se resuelve
const mayus = (t) => t[0].toUpperCase() + t.slice(1);
const plural = (k, uno, varios) => `${k} ${k === 1 ? uno : varios}`;
const SI = 1, NO = 2, SENAL = 3; // de SENAL en adelante, una de estas señales, que no cuentan para nada
const SENALES = ['·', '?', '!', 'A', 'B', 'C', '←', '→', '↑', '↓'];
const PINTAR = 0, CRUZ = 1, PUNTO = 2, GOMA = 3;
const PULSADO = 480;
const PISTAS = 15; // por dibujo
// Cómo quiere cada cual las ayudas. num: quién tacha los números ('solos', 'mano' o 'no'); cruces: al completar una línea, lo que queda
// se llena de cruces; rojo: avisar de las líneas que ya no pueden cuadrar; obvias: empezar con las líneas evidentes puestas
const gustos = () => ({ num: 'solos', cruces: true, rojo: true, obvias: false, ...(settings().mosaico || {}) });

// Los dibujos de un tamaño, de más a menos fácil
const listas = {}, porReto = (n) => listas[n] || (listas[n] = Array.from({ length: hayDibujos(n) }, (_, i) => dibujo(n, i)).map((d) => [numeros(d).reto, d]).sort((a, b) => a[0] - b[0]).map(([, d]) => d));

export const nonograma = {
  id: 'nonograma', fam: 'razon', name: 'Mosaico escondido', themed: false, galeria: true,
  // pide: el dibujo elegido en la galería, { n, i }
  gen({ lv, recent, pide = null }) {
    const listo = (d) => ({ ...d, ...numeros(d), tenue: esFacil(lv), tinta: pick(TINTAS), items: ['mo:' + d.id] });
    if (pide) return { ...listo(dibujo(pide.n, pide.i)), elegido: true };
    // Uno al azar de los de su tamaño y su dificultad: mejor de los que no han salido hace poco y, de esos, de los que aún no se han resuelto
    const { n, q } = peldano(lv, NIVELES), l = porReto(n), k = Math.max(8, Math.round(l.length / 4)), de = Math.round((l.length - k) * q / 100), menos = (a, f) => { const b = a.filter(f); return b.length ? b : a; };
    return listo(pick(menos(menos(l.slice(de, de + k), (d) => !recent || !recent.has('mo:' + d.id)), (d) => !resuelto(n, d.id))));
  },
  mount(el, s, done) {
    const { n } = s, nn = n * n, m = (n - 1) / 2, F = (p) => Math.floor(p / n), C = (p) => p % n;
    rules(el, 'Descubre el dibujo escondido', '');
    const st = Array(nn).fill(0), dud = Array(nn).fill(false), dadas = new Set(), sinMerito = new Set(); // dadas: las de las pistas; sinMerito: además, las de «evidentes»
    const LIN = [true, false].flatMap((row) => Array.from({ length: n }, (_, k) => ({ row, k, clue: row ? s.rows[k] : s.cols[k], idx: lineOf(n, k, row), mano: new Set(), llena: false, mal: false, tach: [] })));
    const filas = LIN.slice(0, n), colus = LIN.slice(n), deLinea = (l) => `${l.row ? 'Fila' : 'Columna'} ${l.k + 1}`;
    let g = gustos(), hints = 0, ended = false, tool = PINTAR, senal = SENAL, quiza = false, fallos = new Set(), ult = -1;
    const cruce = new Set(); // las casillas de la fila y la columna iluminadas
    const hechas = [], rehacer = []; // cada toque o arrastre: Map de casilla a [marca de antes, dudosa, marca de después, dudosa]

    // ---- El tablero ----
    const grid = h('div', { class: 'nono' + (n >= 10 ? ' chico' : '') + (s.tenue ? ' tenue' : ''), style: { gridTemplateColumns: `auto repeat(${n},1fr)`, gridTemplateRows: `repeat(${n + 1},auto)`, '--tint': s.tinta, '--letra': `${76 / (n + 3)}cqmin`, '--sen': `${62 / (n + 1.5)}cqmin` } });
    const mini = h('canvas', { width: n, height: n, 'aria-hidden': 'true' }), cells = [], cut = 5;
    const numerosDe = (l) => { l.sp = l.clue.map((x) => h('span', {}, String(x))); l.el = h('div', { class: 'nclue ' + (l.row ? 'nr' : 'nc') }, ...l.sp); grid.append(l.el); };
    grid.append(h('div', { class: 'ncorner' }, mini)); colus.forEach(numerosDe);
    filas.forEach((l, r) => {
      numerosDe(l);
      for (let c = 0; c < n; c++) {
        const b = h('button', { class: 'ncell', type: 'button', style: { '--fin': s.col[r * n + c] || 'transparent' } });
        b._p = r * n + c; b._f = (c % cut === 0 && c ? ' cl' : '') + (r % cut === 0 && r ? ' ct' : '');
        b.addEventListener('keydown', (e) => tecla(e, b._p)); cells.push(b); grid.append(b);
      }
    });
    const marco = h('div', { class: 'nmarco', hidden: true }), burb = h('div', { class: 'nburb', 'aria-hidden': 'true' }); grid.append(marco);

    // ---- Qué hay en cada casilla y cómo va cada línea ----
    const cruzSola = (p) => g.cruces && st[p] !== SI && st[p] !== NO && (filas[F(p)].llena || colus[C(p)].llena); // la pone el juego al completar la línea, y se va si deja de estarlo
    const vale = (p) => (st[p] === SI ? 1 : st[p] === NO || cruzSola(p) ? 0 : -1);
    const mide = () => {
      LIN.forEach((l) => { l.llena = clueOf(l.idx.map((p) => (st[p] === SI ? 1 : 0))).join() === l.clue.join(); });
      LIN.forEach((l) => {
        const sabe = l.idx.map(vale), x = mira(l.clue, sabe); l.mal = !x;
        l.tach = g.num === 'solos' ? (l.llena ? l.clue.map(() => true) : hechos(l.clue, sabe, x)) : l.clue.map((_, j) => g.num === 'mano' && l.mano.has(j));
      });
    };
    const NOMBRE = ['vacía', 'pintada', 'con cruz'];
    const casilla = (p) => {
      const b = cells[p], v = st[p], sola = cruzSola(p), sen = v >= SENAL && !sola ? SENALES[v - SENAL] : '';
      const k = 'ncell' + b._f + (v === SI ? ' on' : v === NO || sola ? ' x' : '') + (sola ? ' sola' : '') + (dud[p] ? ' duda' : '') + (sen ? ' sen' : '') + (fallos.has(p) ? ' fallo' : '') + (cruce.has(p) ? ' cur' : '') + (p === ult ? ' ult' : '');
      if (b._k !== k + sen) { b._k = k + sen; b.className = k; if (sen) b.dataset.m = sen; else delete b.dataset.m; b.setAttribute('aria-label', `Fila ${F(p) + 1}, columna ${C(p) + 1}: ${sen ? 'señal ' + sen : NOMBRE[sola ? 2 : v]}${dud[p] ? ', dudosa' : ''}`); }
    };
    const draw = () => {
      cells.forEach((_, p) => casilla(p));
      let faltan = 0;
      for (const l of LIN) {
        if (l.llena && !l.el.classList.contains('ok')) pop(l.el, { to: 1.2 });
        l.el.classList.toggle('ok', l.llena); l.el.classList.toggle('mal', g.rojo && l.mal); l.sp.forEach((x, j) => x.classList.toggle('t', !!l.tach[j] && l.clue[j] > 0));
        if (!l.llena) faltan++;
      }
      const c = mini.getContext('2d'); c.clearRect(0, 0, n, n); c.fillStyle = s.tinta; st.forEach((v, p) => { if (v === SI) { c.globalAlpha = dud[p] ? .45 : 1; c.fillRect(C(p), F(p), 1, 1); } });
      const dudas = !ended && dud.some(Boolean); info.textContent = faltan ? `${faltan === 1 ? 'Falta' : 'Faltan'} ${plural(faltan, 'línea', 'líneas')}` : 'Completo'; info.hidden = dudas; bDud.hidden = !dudas;
      herr.forEach((b, k) => b.setAttribute('aria-pressed', String(k === tool))); herr[PUNTO].firstChild.dataset.m = SENALES[senal - SENAL]; caja.dataset.modo = quiza ? 'quiza' : '';
      bQuiza.classList.toggle('on', quiza); bQuiza.setAttribute('aria-pressed', String(quiza)); num.textContent = String(PISTAS - hints);
    };
    // La fila y la columna por las que se va. Con clases, y la cuenta fuera del tablero: cambiar aquí dentro el estilo de algo a cada
    // casilla hace que el navegador repase la pantalla entera (por los :has de css/ancho.css) y en un móvil lento se nota
    let guiada = null;
    const guia = (p) => {
      if (ended) p = null; if (p === guiada) return; const de = (q) => (q == null ? [] : [filas[F(q)], colus[C(q)]]), a = de(guiada), z = de(p); guiada = p;
      for (const l of a) if (!z.includes(l)) l.el.classList.remove('cur'); for (const l of z) l.el.classList.add('cur');
      const son = new Set(z.flatMap((l) => l.idx)); for (const q of [...cruce]) if (!son.has(q)) { cruce.delete(q); casilla(q); } for (const q of son) if (!cruce.has(q)) { cruce.add(q); casilla(q); }
    };
    const enmarca = (l) => { marco.hidden = !l; if (l) { marco.style.gridArea = l.row ? `${l.k + 2}/1/${l.k + 3}/-1` : `1/${l.k + 2}/-1/${l.k + 3}`; pop(marco, { from: 1.06, ms: 320 }); } };

    // ---- Un toque o un arrastre. Lo decide la primera casilla: qué se pone y en cuáles (las que estaban como ella) ----
    const clase = (p) => (st[p] === SI || st[p] === NO ? st[p] : 0);
    const plan = (k, p0, p1) => {
      const c = clase(p0), sigue = p1 != null && c && !clase(p1); // de una ya marcada a una sin marcar: la quiere alargar, no cambiar
      if (k === GOMA) return [0, () => true];
      if (k === PUNTO) return st[p0] === senal && !(p1 != null && st[p1] !== senal) ? [0, (p) => st[p] === senal] : [senal, (p) => !clase(p) && !cruzSola(p)];
      const T = k === CRUZ ? NO : SI; if (!c || sigue) return [T, (p) => !clase(p)];
      if (dud[p0] && !quiza && c === T) return [T, (p) => st[p] === T && dud[p]]; // sin «Quizá», tocar una dudosa la da por buena
      return [c === SI ? NO : 0, (p) => clase(p) === c];
    };
    let cur = null, espera = 0;
    const empieza = (p, k, id) => { cur = { p0: p, k, id, eje: '', p1: p, prev: new Map() }; enmarca(null); traza(); };
    const quitaTrazo = () => { for (const [p, [v, d]] of cur.prev) { st[p] = v; dud[p] = d; } cur.prev.clear(); };
    const tramo = () => { const { p0, p1, eje } = cur, a = eje === 'c' ? F(p0) : C(p0), z = eje === 'c' ? F(p1) : C(p1), d = Math.sign(z - a), l = [p0]; for (let q = a; q !== z;) { q += d; l.push(eje === 'c' ? q * n + C(p0) : F(p0) * n + q); } return l; };
    const traza = () => {
      const antes = new Set(cur.prev.keys()), ult0 = ult; quitaTrazo(); const l = tramo(), [v, si] = plan(cur.k, cur.p0, l[1]), pon = l.filter((p) => si(p) && (!quiza || dud[p] || !clase(p)));
      for (const p of pon) { cur.prev.set(p, [st[p], dud[p]]); st[p] = v; dud[p] = quiza && (v === SI || v === NO); fallos.delete(p); }
      ult = l[l.length - 1]; for (const p of new Set([...antes, ...pon, ult0, ult])) if (p >= 0) casilla(p); guia(ult); for (const p of pon) if (!antes.has(p)) pop(cells[p], { from: .6, ms: 150 });
      if (l.length < 2) burb.remove(); else { burb.textContent = String(l.length); if (!burb.isConnected) document.body.append(burb); }
    };
    const en = (x, y) => { const e = document.elementFromPoint(x, y), c = e && e.closest('.ncell'); return c && grid.contains(c) ? c._p : null; };
    const hasta = (p) => { // hasta la casilla p, por la fila o la columna por la que se ha empezado a ir
      const f0 = F(cur.p0), c0 = C(cur.p0); if (!cur.eje) { if (p === cur.p0) return; clearTimeout(espera); cur.eje = Math.abs(F(p) - f0) > Math.abs(C(p) - c0) ? 'c' : 'f'; }
      const q = cur.eje === 'f' ? f0 * n + C(p) : F(p) * n + c0; if (q !== cur.p1) { cur.p1 = q; traza(); }
    };
    const sigueDedo = (e) => { const raton = e.pointerType === 'mouse'; burb.style.transform = `translate(${Math.min(innerWidth - 24, Math.max(24, e.clientX + (raton ? 30 : 0)))}px,${Math.max(20, e.clientY - (raton ? 26 : 62))}px) translate(-50%,-50%)`; };
    const acaba = () => {
      clearTimeout(espera); burb.remove(); if (!cur) return; const k = cur; cur = null;
      if (k.prev.size) { touch(); hechas.push(new Map([...k.prev].map(([p, [v, d]]) => [p, [v, d, st[p], dud[p]]]))); rehacer.length = 0; }
      else if (quiza && k.k !== PUNTO && clase(k.p0)) { wiggle(cells[k.p0], 3); toast('Con «Quizá», lo seguro no se toca.', 2400); }
      else if (k.k === PUNTO) wiggle(cells[k.p0], 3);
      mide(); draw(); comprueba();
    };
    const anula = () => { clearTimeout(espera); burb.remove(); if (!cur) return; quitaTrazo(); cur = null; ult = -1; guia(null); draw(); };
    grid.addEventListener('pointerdown', (e) => {
      if (ended || cur || (e.button && e.button !== 2)) return; const p = en(e.clientX, e.clientY); if (p == null) return;
      const raton = e.pointerType === 'mouse', otra = tool === CRUZ ? PINTAR : CRUZ; if (raton) e.preventDefault();
      empieza(p, e.button === 2 ? otra : tool, e.pointerId); sigueDedo(e);
      // Con el dedo quieto en la casilla se pone la cruz (o se pinta, si se tiene la cruz), solo para este trazo
      if (!raton && tool <= CRUZ) espera = setTimeout(() => { if (!cur || cur.eje || !grid.isConnected) return; quitaTrazo(); cur.k = otra; traza(); touch(); }, PULSADO);
    });
    grid.addEventListener('contextmenu', (e) => e.preventDefault());
    grid.addEventListener('pointermove', (e) => {
      if (cur) { if (e.pointerId !== cur.id) return; const p = en(e.clientX, e.clientY); if (p != null) hasta(p); sigueDedo(e); } else if (e.pointerType === 'mouse' && !ended) guia(en(e.clientX, e.clientY));
    });
    grid.addEventListener('pointerleave', (e) => { if (!cur && e.pointerType === 'mouse') guia(null); });
    // Se ha apoyado un segundo dedo para ampliar: lo que se había empezado a marcar no cuenta
    grid.addEventListener('pointercancel', (e) => { if (cur && e.pointerId === cur.id) anula(); });
    addEventListener('pointerup', function up(e) { if (!grid.isConnected) { burb.remove(); removeEventListener('pointerup', up); return; } if (cur && e.pointerId === cur.id) { const dedo = e.pointerType !== 'mouse'; acaba(); if (dedo) guia(null); } });
    // Con el teclado: las flechas llevan de casilla en casilla, Espacio usa la herramienta elegida y X pone la cruz
    const tecla = (e, p) => {
      if (ended || cur || e.ctrlKey || e.metaKey) return; const d = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
      if (d) { e.preventDefault(); const r = F(p) + d[0], c = C(p) + d[1]; if (r >= 0 && c >= 0 && r < n && c < n) { cells[r * n + c].focus(); guia(r * n + c); } return; }
      const k = e.key === 'Enter' || e.key === ' ' ? tool : e.key.toLowerCase() === 'x' ? CRUZ : -1; if (k >= 0 && !e.repeat) { e.preventDefault(); empieza(p, k, -1); acaba(); }
    };
    addEventListener('keydown', function des(e) { if (!grid.isConnected) { removeEventListener('keydown', des); return; } if (!(e.ctrlKey || e.metaKey) || !document.querySelector('#sheet').hidden) return; const k = e.key.toLowerCase(); if (k === 'z' && !e.shiftKey) { e.preventDefault(); atras(); } else if (k === 'y' || k === 'z') { e.preventDefault(); adelante(); } });
    // Los números, tachados a mano: el más cercano al dedo, que son pequeños
    LIN.forEach((l) => l.el.addEventListener('click', (e) => {
      if (ended || cur || g.num !== 'mano' || l.clue[0] === 0) return; const de = (x) => { const r = x.getBoundingClientRect(); return Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2); };
      const j = l.sp.reduce((a, x, i) => (de(x) < de(l.sp[a]) ? i : a), 0); if (!l.mano.delete(j)) l.mano.add(j); touch(); mide(); draw();
    }));

    // ---- Borrar y rehacer ----
    const cambia = (de, a, i, j) => { // el último trazo que aún se note, en un sentido o en el otro
      if (ended || cur) return false;
      for (let t; (t = de.pop());) { a.push(t); const l = [...t].filter(([p, x]) => st[p] === x[i] && dud[p] === x[i + 1] && (x[i] !== x[j] || x[i + 1] !== x[j + 1])); if (l.length) { for (const [p, x] of l) { st[p] = x[j]; dud[p] = x[j + 1]; fallos.delete(p); } ult = l[l.length - 1][0]; enmarca(null); mide(); draw(); comprueba(); return true; } }
      return false;
    };
    const atras = () => cambia(hechas, rehacer, 2, 0), adelante = () => cambia(rehacer, hechas, 0, 2);
    const limpia = () => { if (ended) return; for (let p = 0; p < nn; p++) if (!dadas.has(p)) { st[p] = 0; dud[p] = false; } LIN.forEach((l) => l.mano.clear()); hechas.length = rehacer.length = 0; fallos.clear(); ult = -1; enmarca(null); guia(null); mide(); draw(); };

    // ---- El final ----
    // Las casillas toman los colores del dibujo desde el centro hacia fuera y se convierten en el azulejo del que salen
    const show = () => {
      sinToast(); enmarca(null); ult = -1; fallos.clear(); quiza = false; dud.fill(false); s.sol.forEach((v, p) => (st[p] = v ? SI : 0)); mide(); draw(); guia(null); zoom.reset();
      const far = (p) => Math.hypot(F(p) - m, C(p) - m);
      cells.forEach((b, p) => { b.style.transitionDelay = `${Math.round(far(p) * 45)}ms`; }); grid.classList.add('solved');
      wave([...cells.keys()].filter((p) => s.sol[p]).sort((a, b) => far(a) - far(b)).map((p) => cells[p]), { step: 15, up: 6 }); burst(grid, { n: 22, spread: 130 });
      const dib = h('div', { class: 'ndib', html: `<svg viewBox="${s.caja}" aria-hidden="true">${motivo(s.id).d}</svg>` }); grid.append(dib);
      const nom = h('div', { class: 'nnom' }, mayus(s.nom)); nom.style.minHeight = caja.offsetHeight + 'px'; caja.replaceWith(nom); pop(nom, { from: .7, delay: 900 });
      setTimeout(() => { grid.classList.add('dibujo'); }, 1000);
    };
    const comprueba = () => {
      if (ended || LIN.some((l) => !l.llena)) return; ended = true; show(); const a = apunta(n, s.id);
      const con = hints ? ` Lo has sacado con ${plural(hints, 'pista', 'pistas')}.` : '', van = a.nuevo ? ` Ya tienes ${a.van} de los ${a.de} ${a.grupo}.` : '';
      // Cada pista cuesta algo. Lo que han pintado pesa poco si es una parte pequeña y mucho si es casi todo: resolverlo a base de pistas no vale nada
      const suyo = [...dadas].filter((p) => s.sol[p]).length / s.sol.filter(Boolean).length;
      setTimeout(() => done({ score: Math.max(0.2, 1 - 0.04 * hints - 0.65 * suyo * suyo), text: `Era <b>${s.nom}</b>.${con}${van}` }), 2300);
    };
    const give = () => {
      if (ended) return; ended = true; const tot = s.sol.filter(Boolean).length, suyas = [...st.keys()].filter((p) => st[p] === SI && !sinMerito.has(p)), good = suyas.filter((p) => s.sol[p]).length, bad = suyas.length - good, bien = st.filter((v, p) => v === SI && s.sol[p]).length;
      show(); setTimeout(() => done({ score: Math.max(0, 0.55 * (good - bad) / tot - 0.03 * hints), text: `Era <b>${s.nom}</b>. Tenías bien ${bien} de las ${tot} casillas pintadas.` }), 2300);
    };

    // ---- Las ayudas ----
    const malas = () => [...st.keys()].filter((p) => (st[p] === SI && !s.sol[p]) || (st[p] === NO && s.sol[p]));
    const quedan = () => { if (hints < PISTAS) return true; toast('No te quedan pistas en este dibujo.'); return false; };
    const da = (l, donde) => l.forEach((p, i) => { st[p] = s.sol[p] ? SI : NO; dud[p] = false; fallos.delete(p); sinMerito.add(p); if (donde) donde.add(p); pop(cells[p], { from: .3, ms: 220, delay: 120 + i * 60 }); });
    // Pista: primero corrige una casilla que esté mal; si no hay ninguna, busca la línea de la que más se puede sacar y pone todo lo que ya es seguro en ella
    const pista = () => {
      if (ended || cur || !quedan()) return; const mal = malas(), firmes = mal.filter((p) => !dud[p]); ult = -1;
      if (mal.length) { const p = pick(firmes.length ? firmes : mal); hints++; toast(firmes.length ? 'Esta casilla estaba mal.' : 'Esta dudosa no era.'); da([p], dadas); ult = p; enmarca(null); zoom.reveal(cells[p]); }
      else {
        let mejor = null; for (const l of LIN) { const sabe = l.idx.map(vale), x = mira(l.clue, sabe), l2 = x ? l.idx.filter((_, i) => x.fijo[i] >= 0 && sabe[i] < 0) : [], v = l2.length + 2 * l2.filter((p) => s.sol[p]).length; if (v && (!mejor || v > mejor.v)) mejor = { l, l2, v }; }
        if (!mejor) return; hints++; const { l, l2 } = mejor;
        toast(`${deLinea(l)}: ${l2.length === 1 ? 'ya se sabe esta casilla' : `se saben estas ${l2.length} casillas`}.`, 3400); da(l2, dadas); enmarca(l); zoom.reveal(cells[l2[0]]);
      }
      mide(); draw(); comprueba();
    };
    // Las líneas que salen enteras solo con sus números, sin mirar nada más que las líneas vacías que las cruzan
    const evidentes = () => { const l = [...new Set(LIN.flatMap((x) => { const y = mira(x.clue, (x.row ? colus : filas).map((z) => (z.clue[0] ? -1 : 0))); return y.fijo.every((v) => v >= 0) ? x.idx.filter((p, i) => vale(p) !== y.fijo[i]) : []; }))]; if (l.length) { da(l); mide(); draw(); comprueba(); } return l.length; };
    const revisa = () => {
      const mal = malas(); if (!mal.length) { toast(st.some((v) => v === SI || v === NO) ? 'Todo lo que has puesto está bien.' : 'Aún no has puesto nada.'); return; }
      if (!quedan()) return; hints++; fallos = new Set(mal); draw(); toast(`Hay ${plural(mal.length, 'casilla mal, en rojo', 'casillas mal, en rojo')}.`, 3400);
    };
    const ayudas = () => {
      if (ended) return;
      const fila = (ic, t, sub, fn) => { const b = h('button', { class: 'lrow', type: 'button', disabled: fn ? null : true }, h('span', { class: 'lic', html: BI[ic] }), h('span', { class: 'lt' }, h('b', {}, t), sub ? h('small', {}, sub) : null)); if (fn) tap(b, () => { hideSheet(); fn(); }); return b; };
      const gusta = (k, v) => { g = { ...g, [k]: v }; const x = settings(); x.mosaico = { ...(x.mosaico || {}), [k]: v }; saveSettings(x); mide(); draw(); };
      const llave = (k, t, sub) => { const b = h('button', { class: 'lrow', type: 'button', role: 'switch', 'aria-checked': String(g[k]) }, h('span', { class: 'lt' }, h('b', {}, t), sub ? h('small', {}, sub) : null), h('span', { class: 'switch' }, h('i'))); tap(b, () => { const v = !g[k]; b.setAttribute('aria-checked', String(v)); gusta(k, v); }, 200); return b; };
      const seg = h('div', { class: 'seg', role: 'group', 'aria-label': 'Tachar los números' }, ...[['solos', 'Solos'], ['mano', 'A mano'], ['no', 'No']].map(([v, t]) => { const b = h('button', { type: 'button', 'aria-pressed': String(v === g.num) }, t); tap(b, () => { [...seg.children].forEach((x) => x.setAttribute('aria-pressed', String(x === b))); gusta('num', v); }, 80); return b; }));
      const cierra = h('button', { class: 'btn mt', type: 'button', 'data-back': true }, 'Seguir'); tap(cierra, hideSheet); const sen = st.some((v) => v >= SENAL);
      openSheet(h('div', { class: 'in nayudas' }, h('h3', {}, 'Ayudas'), h('div', { class: 'list' },
        fila('lineas', 'Rellenar las líneas evidentes', 'Las que salen solo con sus números. No gasta pistas.', () => { if (!evidentes()) toast('No queda ninguna línea evidente.'); }),
        fila('fallos', 'Comprobar si hay fallos', 'Gasta una pista solo si los hay.', revisa),
        fila('rehacer', 'Rehacer lo que has borrado', null, rehacer.length ? adelante : null),
        fila('tachar', 'Quitar las señales pequeñas', null, sen ? () => { const t = new Map(); st.forEach((v, p) => { if (v >= SENAL) { t.set(p, [v, false, 0, false]); st[p] = 0; } }); hechas.push(t); rehacer.length = 0; mide(); draw(); } : null)),
      h('div', { class: 'list' }, h('div', { class: 'lrow' }, h('span', { class: 'lt' }, h('b', {}, 'Tachar los números')), seg), llave('cruces', 'Cruces al completar una línea'), llave('rojo', 'Avisar en rojo si una línea no cuadra'), llave('obvias', 'Empezar con las líneas evidentes')), cierra));
    };
    // Qué señal pequeña se pone
    const eligeSenal = () => {
      const l = h('div', { class: 'nsenales' }, ...SENALES.map((t, i) => { const b = h('button', { type: 'button', 'aria-pressed': String(senal === SENAL + i), 'aria-label': i ? t : 'Punto' }, h('i', { class: 'ncell sen', 'data-m': t })); tap(b, () => { senal = SENAL + i; tool = PUNTO; hideSheet(); draw(); }, 60); return b; })), no = h('button', { class: 'btn ghost mt', type: 'button', 'data-back': true }, 'Cancelar'); tap(no, hideSheet);
      openSheet(h('div', { class: 'in' }, h('h3', {}, 'Elige una señal'), h('p', { class: 'ex' }, 'Son para tus apuntes. No cuentan para resolverlo.'), l, no));
    };

    // ---- Lo de alrededor ----
    const herr = [['Pintar', 'on'], ['Cruz', 'x'], ['Punto', 'sen'], ['Goma', '']].map(([t, k], i) => {
      const b = h('button', { type: 'button', class: 'nmark' }, k ? h('i', { class: 'ncell ' + k }) : h('i', { class: 'ngoma', html: BI.goma }), h('span', {}, t));
      tap(b, () => { if (i === PUNTO && tool === PUNTO) { eligeSenal(); return; } tool = i; draw(); pop(b, { to: 1.04 }); }, 60); return b;
    });
    const caja = h('div', { class: 'nmarks', role: 'group', 'aria-label': 'Qué se pone al tocar', style: { '--tint': s.tinta } }, ...herr);
    const info = h('b', {}), bDud = dudosas(() => { if (ended) return; const t = new Map(); dud.forEach((d, p) => { if (d) { t.set(p, [st[p], true, st[p], false]); dud[p] = false; } }); hechas.push(t); rehacer.length = 0; draw(); }, () => { if (ended) return; const t = new Map(); dud.forEach((d, p) => { if (d) { t.set(p, [st[p], true, 0, false]); st[p] = 0; dud[p] = false; } }); hechas.push(t); rehacer.length = 0; ult = -1; mide(); draw(); });
    const bQuiza = gbtn('Quizá', () => { if (ended) return; quiza = !quiza; draw(); if (quiza) toast('Lo que pongas ahora queda como dudoso.', 2600); }, 'ghost', 'quiza');
    const num = h('i', { class: 'npist' }), bPista = gbtn('Pista', pista, 'ghost', 'pista'); bPista.append(num);
    const zoom = zoomable(grid, { pan: () => false });
    const hueco = fit(zoom, 1, 200, 500);
    el.append(h('div', { class: 'sdtop ntop' }, info, bDud), hueco, caja, gbar(borrar(atras, limpia, { ask: 'Se borra todo lo que has puesto. Las casillas de las pistas se quedan.' }), bQuiza, bPista, gbtn('Ayudas', ayudas, 'ghost', 'ayudas'), terminar(give)));
    mide(); draw();
    // Con muchos números en las columnas, el tablero es más alto que ancho: se dice, para que quepa entero
    const forma = grid.offsetWidth / grid.offsetHeight; if (forma && forma < .99) hueco.style.setProperty('--ar', forma.toFixed(3));
    deal(cells, { from: 'crece', step: 9 }); if (g.obvias) evidentes();
  },
};
