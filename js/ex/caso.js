// ¿Quién ha sido?: un plano con habitaciones, unos sospechosos y unas pistas. Hay una sola ficha en cada fila y en cada columna, y en la
// habitación de lo que ha desaparecido hay una persona nada más: esa ha sido. Los planos y las pistas se inventan en el momento
// (caso-motor.js) y salen siempre razonando; los sitios, los muebles y la gente están en caso-datos.js.
import { h, tap, toast, fit, rules } from '../ui.js';
import { zoomable } from '../zoom.js';
import { arrastra } from '../arrastre.js';
import { gbar, gbtn, borrar, terminar, dudosas } from '../botones.js';
import { deal, pop, wave, burst, wiggle } from '../anim.js';
import { pick, sample, esFacil, cap, norm, esc } from '../util.js';
import { peldano } from '../niveles.js';
import { crea, siguiente, cumple, deQuien, nombra } from './caso-motor.js';
import { MUEBLES, OBJETOS, SUELOS, ELENCO, CARAS, UNICOS, SITIOS } from './caso-datos.js';

// ---------------- Niveles ----------------
// n: casillas de lado y fichas · k: habitaciones · pesos: qué pistas salen y cuánto · lo demás, en crea() (caso-motor.js)
const BASE = { fila: 2, col: 2, con: 1.5, solo: 1.5, vacia: 1, hay: 1 };
const CLASES = [
  { n: 4, k: [3, 4], pesos: { zona: 3, sobre: 3, junto: 3, borde: 2 }, tec: 1, v: [1, 4], dos: 1, sueltas: 0, cosa: 1, lleno: 0.34 },
  { n: 5, k: [4, 4], pesos: { zona: 3, sobre: 3, junto: 4, borde: 2, fila: 1, col: 1 }, tec: 1, v: [2, 5], dos: 1, sueltas: 0, cosa: 1, lleno: 0.36 },
  { n: 5, k: [4, 5], pesos: { zona: 2, noz: 1, sobre: 3, junto: 4, borde: 2, fila: 2, col: 2, con: 1 }, tec: 1, v: [3, 6], dos: 1, sueltas: 1, cosa: 1, lleno: 0.36 },
  { n: 6, k: [4, 5], pesos: { ...BASE, zona: 1.5, noz: 1, oz: 1, sobre: 3, junto: 4, borde: 2, con: 1, solo: 1, hay: 0 }, tec: 1, v: [3, 7], dos: 2, sueltas: 1, lleno: 0.38 },
  { n: 6, k: [5, 6], pesos: { ...BASE, zona: 0.6, noz: 1, oz: 1, sobre: 3, junto: 4, nojunto: 0.6, unico: 1, borde: 1.5, sube: 1, izq: 1, con: 1 }, tec: 1, v: [4, 9], dos: 2, sueltas: 1, lleno: 0.38 },
  { n: 7, k: [5, 6], pesos: { ...BASE, zona: 0.5, noz: 1, oz: 1.5, sobre: 3, junto: 4, nojunto: 0.6, unico: 1.5, borde: 1.5, sube: 1, izq: 1, nadie: 0.6 }, tec: 2, v: [5, 11], dos: 3, sueltas: 2, lleno: 0.4 },
  { n: 7, k: [5, 7], pesos: { ...BASE, zona: 0.3, noz: 1, oz: 1.5, sobre: 2.5, junto: 4, nojunto: 0.8, unico: 1.5, borde: 1, esq: 0.6, sube: 1.5, izq: 1.5, sin: 0.5, nadie: 0.8, lejos: 0.8 }, tec: 2, v: [7, 14], dos: 3, sueltas: 2, lleno: 0.4 },
  { n: 8, k: [6, 7], pesos: { ...BASE, zona: 0.2, noz: 1, oz: 1.5, sobre: 2.5, junto: 4, nojunto: 0.8, unico: 1.5, borde: 1, esq: 0.6, sube: 1.5, izq: 1.5, sin: 0.5, nadie: 0.8, lejos: 0.8 }, tec: 2, v: [8, 17], dos: 4, sueltas: 2, lleno: 0.4 },
  { n: 8, k: [6, 8], pesos: { ...BASE, fila: 1.5, col: 1.5, noz: 1, oz: 1.5, sobre: 2, junto: 4, nojunto: 1, unico: 1.5, borde: 0.8, esq: 0.6, sube: 2, izq: 2, sin: 0.7, nadie: 0.8, lejos: 0.8 }, tec: 3, v: [10, 22], dos: 4, sueltas: 2, lleno: 0.4 },
  { n: 9, k: [7, 8], pesos: { ...BASE, fila: 1.5, col: 1.5, noz: 1, oz: 1.5, sobre: 2, junto: 4, nojunto: 1, unico: 1.5, borde: 0.8, esq: 0.6, sube: 2, izq: 2, sin: 0.7, nadie: 0.8, lejos: 0.8 }, tec: 3, v: [12, 28], dos: 5, sueltas: 3, lleno: 0.4 },
];
// Cinco niveles por cada una: los mismos plano y pistas, con cada vez más vueltas que darles (v), de las pocas a las muchas
export const NIVELES = CLASES.flatMap((N) => [0, 1, 2, 3, 4].map((i) => { const [a, b] = N.v, p = (b - a) / 6; return { ...N, v: [a + p * i, a + p * (i + 2)] }; }));

// ---------------- Cómo se dice cada cosa ----------------
const contrae = (t) => t.replace(/\b([Aa]) el /g, '$1l ').replace(/\b([Dd])e el /g, '$1el ');
const POR_NOMBRE = {}; for (const i in MUEBLES) POR_NOMBRE[MUEBLES[i][1]] = MUEBLES[i];
const UN = { m: 'un', f: 'una', mp: 'unos', fp: 'unas' }, EL = { m: 'el', f: 'la', mp: 'los', fp: 'las' };
const zonaDe = ([rotulo, art]) => (/^(el|la|los|las)$/.test(art) ? `${art} ${rotulo.toLowerCase()}` : art);
const NUM = ['', 'una', 'dos', 'tres', 'cuatro'];
// Una pista: [«estaba»…, lo demás]. Las que no son de nadie, la frase entera
function dice(x, s) {
  const [t, a, b, c] = x, { gente, zonas, M } = s, V = M.n - 1, z = (i) => zonaDe(zonas[i]), cuantos = (m) => M.obj.filter((o) => o && o.t === m).length;
  const mue = (m) => { const g = POR_NOMBRE[m][0]; return `${(cuantos(m) > 1 || g.length > 1 ? UN : EL)[g]} ${m}`; }, elm = (m) => `${EL[POR_NOMBRE[m][0]]} ${m}`, quien = (f) => (f === V ? s.cosa.con : gente[f].n), o = a < V && !gente[a].ella ? 'o' : a === V && s.cosa.o ? s.cosa.o : 'a';
  const sobre = (m, o, hay = mue(m)) => { const k = POR_NOMBRE[m][2]; return k === 'de pie' || o == null ? `sobre ${hay}` : `${k}${o} en ${hay}`; }, ningun = (m) => ({ m: 'ningún ', f: 'ninguna ', mp: '', fp: '' })[POR_NOMBRE[m][0]] + m, pasos = (n, q) => `${NUM[Math.abs(n)]} ${q}${Math.abs(n) > 1 ? 's' : ''} más`;
  switch (t) {
    case 'zona': return ['si', `en ${z(b)}`];
    case 'noz': return ['no', c == null ? `en ${z(b)}` : `en ${z(b)} ni en ${z(c)}`];
    case 'oz': return ['si', `en ${z(b)} o en ${z(c)}`];
    case 'sobre': return ['si', sobre(b, a === V && !s.cosa.persona ? null : o)];
    case 'junto': return ['si', `junto a ${mue(b)}`];
    case 'nojunto': return cuantos(b) > 1 ? ['otro', `no tenía ${ningun(b)} al lado`] : ['no', `junto a ${elm(b)}`];
    case 'unico': return ['otro', `era la única persona junto a ${mue(b)}`];
    case 'borde': return ['si', `en la ${['fila de arriba', 'fila de abajo', 'columna de la izquierda', 'columna de la derecha'][b]}`];
    case 'esq': return ['si', 'en una esquina del plano'];
    case 'fila': return ['si', `${pasos(c, 'fila')} ${c > 0 ? 'abajo' : 'arriba'} que ${quien(b)}`];
    case 'col': return ['si', `${pasos(c, 'columna')} a la ${c > 0 ? 'derecha' : 'izquierda'} que ${quien(b)}`];
    case 'sube': return ['si', `más arriba que ${quien(b)}`];
    case 'izq': return ['si', `más a la izquierda que ${quien(b)}`];
    case 'con': return ['si', `en la misma zona que ${quien(b)}`];
    case 'sin': return ['no', `en la misma zona que ${quien(b)}`];
    case 'solo': return ['si', 'a solas en su zona'];
    case 'vacia': return `En ${z(a)} no había nadie.`;
    case 'hay': return `En ${z(a)} había ${NUM[b]} personas.`;
    case 'nadie': return `Nadie estaba ${sobre(a, 'o', cuantos(a) > 1 ? ningun(a) : elm(a))}.`;
    default: return `Nadie estaba junto a ${cuantos(a) > 1 && ningun(a) !== a ? ningun(a) : elm(a)}.`;
  }
}
// Las pistas de una misma ficha, en una frase: «Estaba en la cocina y no tenía ninguna planta al lado.»
function frase(l, s, plural) {
  const d = l.map((x) => dice(x, s)), si = d.filter((x) => x[0] === 'si').map((x) => x[1]), no = d.filter((x) => x[0] === 'no').map((x) => x[1]), otro = d.filter((x) => x[0] === 'otro').map((x) => x[1]), est = plural ? 'estaban' : 'estaba';
  const t = [si.length ? `${est} ${si.join(/ o en /.test(si[0]) ? ', y ' : ' y ')}` : '', no.length ? `no ${est} ${no.join(' ni ')}` : '', ...otro].filter(Boolean);
  return cap(contrae(t.length > 1 ? `${t.slice(0, -1).join(', ')} y ${t[t.length - 1]}` : t[0])) + '.';
}

// ---------------- El caso ----------------
function gen({ lv, theme, recent }) {
  const N = peldano(lv, NIVELES), l = SITIOS.filter((x) => x.tema === theme), suyos = (l.length ? l : SITIOS).flatMap((sitio) => sitio.casos.map((caso) => ({ sitio, caso })));
  const frescos = suyos.filter((x) => !recent || !recent.has('cs:' + x.caso.id)), { sitio, caso } = pick(frescos.length ? frescos : suyos);
  const ajuar = (k) => { const I = sample([...sitio.zonas.keys()], k); return Object.assign(I.map((z) => sitio.zonas[z][3].split(' ').map((i) => ({ t: MUEBLES[i][1], i, si: !!MUEBLES[i][2], uno: UNICOS.has(i) }))), { zonas: I }); };
  const g = crea(N, ajuar); if (!g) return null;
  // Los sospechosos, del elenco de la temática y por orden alfabético. Si a quien le ha pasado algo es uno de ellos, no está entre los sospechosos
  const n = N.n, [dib, art, nom, corto] = caso.cosa, persona = CARAS.includes(dib);
  const gente = sample(ELENCO[sitio.tema].filter(([x]) => x !== dib), n - 1).sort((a, b) => a[0].localeCompare(b[0], 'es')).map(([x, papel]) => ({ n: x, ella: papel.startsWith('la '), cara: CARAS.indexOf(x), papel }));
  const cosa = { dib, nom: cap(corto || nom), con: `${art} ${nom}`, persona, plural: /s$/.test(art), o: art === 'la' ? 'a' : art === 'el' ? 'o' : art.slice(0, 2) === 'la' ? 'as' : 'os', cara: CARAS.indexOf(dib) };
  const s = { M: g.M, pos: g.pos, pistas: g.pistas, gente, cosa, zonas: g.ajuar.zonas.map((i) => sitio.zonas[i]), en: sitio.en, t: caso.t, de: caso.de, fin: caso.fin, tenue: esFacil(lv), items: ['cs:' + caso.id] };
  s.textos = [...Array(n).keys()].map((f) => { const l = g.pistas.filter((x) => deQuien(x) === f); return l.length ? frase(l, s, f === n - 1 && cosa.plural) : ''; });
  s.sueltas = g.pistas.map((x, i) => [i, x]).filter(([, x]) => deQuien(x) < 0).map(([i, x]) => [i, contrae(dice(x, s))]);
  return s;
}

// ---------------- Dibujos: cada uno, un trozo de su lámina ----------------
const LAM = [...Object.keys(MUEBLES), ...OBJETOS], LFIL = Math.ceil(LAM.length / 10), CFIL = Math.ceil(CARAS.length / 8);
const mueble = (i, cls = 'qh-m') => { const k = LAM.indexOf(i); return h('i', { class: cls, style: { backgroundPosition: `${(k % 10) / 9 * 100}% ${Math.floor(k / 10) / (LFIL - 1) * 100}%` } }); };
const cara = (k) => h('i', { class: 'qh-cara', style: { backgroundSize: `800% ${CFIL * 100}%`, backgroundPosition: `${(k % 8) / 7 * 100}% ${Math.floor(k / 8) / (CFIL - 1) * 100}%` } });

// ---------------- La partida ----------------
function mount(el, s, done) {
  rules(el, '¿Quién ha sido?', 'Coloca a cada cual en su casilla.');
  const { M, pistas, gente, cosa, zonas, tenue } = s, { n, nn, zona, obj, libre } = M, V = n - 1, F = (p) => Math.floor(p / n), C = (p) => p % n, sol = s.pos;
  let pos = Array(n).fill(-1), duda = Array(nn).fill(0), no = Array(nn).fill(0), sel = -1, modo = '', ended = false, ayudas = 0, fallos = 0, probado = '', dicho = false;
  const dado = new Set(), hist = [], nombre = (f) => (f === V ? cosa.nom : gente[f].n), ficha = (f) => h('span', { class: 'qh-f' + (f === V && !cosa.persona ? ' cosa' : '') }, f === V && !cosa.persona ? mueble(cosa.dib, 'qh-o') : cara(f === V ? cosa.cara : gente[f].cara));

  // ---- Las pistas: una tarjeta por persona ----
  const suyas = [...Array(n).keys()].map((f) => pistas.map((x, i) => [i, x]).filter(([, x]) => deQuien(x) === f).map(([i]) => i));
  const tar = [...Array(n).keys()].map((f) => {
    if (f === V && !suyas[V].length) return null;
    const b = h('button', { class: 'qh-p', type: 'button' }, ficha(f), h('span', {}, h('b', {}, nombre(f)), f < V ? h('small', {}, gente[f].papel) : null, h('span', { class: 'qh-t' }, s.textos[f]))); tap(b, () => elige(f), 60); return b;
  });
  const sueltas = s.sueltas.map(([i, t]) => { const b = h('button', { class: 'qh-p suelta', type: 'button' }, h('span', {}, h('span', { class: 'qh-t' }, t))); b.i = i; tap(b, () => { mira = mira === i ? -1 : i; sel = -1; draw(); }, 60); return b; });
  const regla = h('div', { class: 'qh-p qh-regla' }, ficha(V), h('span', {}, h('span', { class: 'qh-t' }, contrae(`Con ${cosa.con} había una sola persona. ¡Esa ha sido!`))));
  let mira = -1;
  const lst = h('div', { class: 'qh-lista' }, h('p', { class: 'qh-de' }, h('b', {}, s.t), ` ${s.en}. ${s.de}`), ...tar.filter(Boolean), ...sueltas, regla), bDud = dudosas(() => { const l = firmes(); if (ended) return; if (!l.length) { toast('Para darlas por buenas, deja a cada cual en una sola casilla.', 3000); return; } apunta(); for (const [f, p] of l) { pos[f] = p; duda.forEach((_, i) => (duda[i] &= ~(1 << f))); } sel = -1; draw(); comprueba(); }, () => { if (ended) return; apunta(); duda.fill(0); draw(); }), caja = h('div', { class: 'qh-pistas' }, lst, bDud);
  const mide = () => { const alto = lst.scrollHeight - (parseFloat(getComputedStyle(lst).paddingBottom) || 0); caja.style.setProperty('--h', alto + 'px'); caja.classList.toggle('sobra', alto > lst.clientHeight + 6); caja.classList.toggle('mas', lst.scrollTop + lst.clientHeight < lst.scrollHeight - 6); };
  lst.addEventListener('scroll', mide, { passive: true });
  const ensena = (b) => { if (b) { const a = b.offsetTop, z = a + b.offsetHeight, y = lst.scrollTop; if (a < y + 4 || z > y + lst.clientHeight - 12) lst.scrollTo({ top: Math.max(0, a - 8), behavior: 'smooth' }); } };
  const tarjeta = (i) => (deQuien(pistas[i]) < 0 ? sueltas.find((b) => b.i === i) : tar[deQuien(pistas[i])]);

  // ---- El plano ----
  const cel = [...Array(nn).keys()].map((p) => {
    const k = SUELOS.indexOf(zonas[zona[p]][2]), o = obj[p], b = h('button', { class: 'qh-c' + (o ? (o.si ? ' si' : ' ocupada') : ''), type: 'button', style: { backgroundPosition: `${(2 * k + C(p) % 2) / (SUELOS.length * 2 - 1) * 100}% ${F(p) % 2 * 100}%` } }, o ? mueble(o.i) : null, h('span', { class: 'qh-n' }));
    tap(b, () => toca(p), 60); return b;
  });
  const plano = h('div', { class: 'qh-plano', style: { '--n': n } }, h('div', { class: 'qh-rej' }, ...cel), h('div', { class: 'qh-muros', html: muros() }), ...rotulos());
  function muros() { // entre habitaciones, gruesos; dentro de cada una, una línea fina
    let fino = '', grueso = ''; for (let p = 0; p < nn; p++) { const r = F(p), c = C(p); if (c < n - 1) { const d = `M${c + 1} ${r}v1`; if (zona[p] === zona[p + 1]) fino += d; else grueso += d; } if (r < n - 1) { const d = `M${c} ${r + 1}h1`; if (zona[p] === zona[p + n]) fino += d; else grueso += d; } }
    return `<svg viewBox="0 0 ${n} ${n}" aria-hidden="true"><path class="fino" d="${fino}"/><path class="grueso" d="${grueso}"/><path class="grueso" d="M0 0h${n}v${n}h${-n}z"/></svg>`;
  }
  function rotulos() { // el nombre de cada habitación, arriba, en la primera fila donde quepa y, si no, donde tenga más sitio
    return zonas.map(([t], z) => {
      const cabe = (t.length * 1.44 + 2.2) * n / 100; let best = [0, 0, 0]; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { let l = 0; while (c + l < n && zona[r * n + c + l] === z) l++; if (l > best[2] && (best[2] < cabe || l > best[2] + 1)) best = [r, c, l]; if (l) c += l; }
      const [r, c, l] = best, ancho = l / n * 100, cq = Math.min(3.3, (ancho - 2.2) / (t.length * 0.6)); // en centésimas del ancho del plano
      for (let i = 0; i < Math.min(l, Math.ceil((t.length * 0.6 + 1) * Math.max(cq, 2.3) / 100 * n - 0.12)); i++) cel[r * n + c + i].classList.add('bajo'); // ahí el mueble va un poco más abajo
      return h('b', { class: 'qh-r', style: { left: `${Math.min(c, n - cabe) / n * 100}%`, top: `${r / n * 100}%`, fontSize: `clamp(${cq < 2.3 ? 7 : 8.5}px,${cq.toFixed(2)}cqw,15px)` } }, t);
    });
  }
  const conQuien = (e) => { const b = e.target.closest && e.target.closest('.qh-c'), p = b ? cel.indexOf(b) : -1; return p < 0 ? -1 : pos.indexOf(p); };
  const zoom = zoomable(plano, { pan: (e) => conQuien(e) < 0 });

  // ---- Las fichas de abajo ----
  const pal = h('div', { class: 'qh-pal', style: { '--n': n } }), fic = [...Array(n).keys()].map((f) => { const b = h('button', { class: 'qh-b', type: 'button', 'aria-label': f < V ? `${gente[f].n}, ${gente[f].papel}` : cosa.nom }, ficha(f), h('small', {}, nombre(f))); tap(b, () => elige(f), 60); pal.append(b); return b; });
  const casilla = (u) => { const b = u.closest && u.closest('.qh-c'), p = b ? cel.indexOf(b) : -1; return p >= 0 && libre[p] ? cel[p] : null; };
  fic.forEach((b, f) => arrastra(b, { que: () => !ended && !dado.has(f), copia: () => b.firstChild, donde: casilla, zoom, coge: () => { sel = f; mira = -1; draw(); }, suelta: (c) => { if (c) usa(f, cel.indexOf(c)); } }));
  // Las que ya están puestas se pueden llevar a otra casilla o sacar del plano
  cel.forEach((b, p) => { const f = () => pos.indexOf(p); let de = -1; arrastra(b, { que: () => !ended && f() >= 0 && !dado.has(f()), copia: () => b.querySelector('.qh-f'), donde: casilla, zoom, coge: () => { de = f(); sel = de; mira = -1; draw(); }, suelta: (c, e) => { if (c && c !== b) pon(de, cel.indexOf(c), modo === 'quiza'); else if (!c && !zoom.contains(document.elementFromPoint(e.clientX, e.clientY))) { apunta(); pos[de] = -1; draw(); } } }); });

  // ---- Lo que se hace ----
  const apunta = () => { hist.push([pos.slice(), duda.slice(), no.slice()]); if (hist.length > 200) hist.shift(); limpia(); };
  const limpia = () => { for (const b of [...tar, ...sueltas]) if (b) b.classList.remove('mal', 'mira'); cel.forEach((b) => b.classList.remove('bad')); };
  const elige = (f) => { if (ended) return; mira = -1; sel = sel === f ? -1 : f; draw(); if (sel >= 0) ensena(tar[f]); };
  const que = (p) => { const o = obj[p]; return `${zonas[zona[p]][0]}${o ? `: ${MUEBLES[o.i][1]}` : ''}`; };
  function toca(p) {
    if (ended) return; const q = pos.indexOf(p);
    if (sel < 0) { if (q >= 0) { elige(q); return; } if (modo === 'no' && libre[p]) { apunta(); no[p] = no[p] === todos ? 0 : todos; duda[p] = 0; draw(); return; } toast(que(p) + (dicho || !libre[p] ? '.' : '. Para poner a alguien, tócalo abajo primero, o arrástralo hasta aquí.'), dicho ? 1500 : 3200); dicho = true; return; }
    if (!libre[p]) { wiggle(cel[p], 3); toast(`${que(p)}. Ahí no se puede poner a nadie.`, 2000); return; }
    usa(sel, p);
  }
  const todos = (1 << n) - 1;
  // Con «Quizá» o «Aquí no» puestos, una marca; si no, la ficha. El mismo toque la quita
  function usa(f, p) { if (modo === 'no') { if (pos[f] === p) return; apunta(); no[p] ^= 1 << f; duda[p] &= ~(1 << f); draw(); } else pon(f, p, modo === 'quiza'); }
  function pon(f, p, quiza) {
    if (dado.has(f)) { wiggle(fic[f], 3); return; } const q = pos.indexOf(p); if (q >= 0 && dado.has(q)) { wiggle(cel[p], 3); return; }
    if (quiza) { if (q >= 0 && q !== f) { wiggle(cel[p], 3); return; } apunta(); if (pos[f] >= 0) { pos[f] = -1; duda[p] |= 1 << f; } else duda[p] ^= 1 << f; no[p] &= ~(1 << f); draw(); const m = cel[p].querySelector(`[data-f="${f}"]`); if (m) pop(m, { from: 0.4, ms: 200 }); comprueba(); return; }
    apunta(); if (pos[f] === p) { pos[f] = -1; draw(); return; }
    if (q >= 0) pos[q] = -1; pos[f] = p; no[p] &= ~(1 << f); for (let i = 0; i < nn; i++) duda[i] &= ~(1 << f); // puesto de verdad, sobran sus dudas
    sel = -1; draw(); pop(cel[p].querySelector('.qh-f'), { from: 0.4, ms: 220 }); comprueba();
  }
  // Dónde está cada cual, contando a quien tenga una sola casilla en duda
  const supuesto = () => { const u = pos.map((p, f) => { if (p >= 0) return p; const l = []; duda.forEach((m, i) => m & (1 << f) && l.push(i)); return l.length === 1 ? l[0] : -1; }); return u.every((p) => p >= 0) && new Set(u.map(F)).size === n && new Set(u.map(C)).size === n ? u : null; };
  const conCosa = (u) => gente.filter((_, f) => zona[u[f]] === zona[u[V]]).length === 1;
  function comprueba() {
    const u = supuesto(); if (!u) { if (pos.every((p) => p >= 0) && probado !== pos.join()) { probado = pos.join(); toast('Están todos, pero hay dos en la misma fila o en la misma columna.', 3200); } return; }
    const mal = pistas.map((x, i) => (cumple(M, x, u) ? -1 : i)).filter((i) => i >= 0), bien = conCosa(u); if (!mal.length && bien) { pos = u; finish(false); return; }
    if (pos.some((p) => p < 0)) { toast('Con las dudosas están todos, pero hay pistas que no se cumplen.', 3200); return; } // son suposiciones: no se corrigen
    if (probado !== u.join()) { probado = u.join(); fallos++; }
    const l = [...new Set(mal.map(tarjeta))]; l.forEach((b) => b.classList.add('mal')); if (!bien) { regla.classList.add('mal'); l.push(regla); } mide(); ensena(l[0]);
    toast(l.length === 1 ? 'Están todos, pero hay una pista que no se cumple: la marcada en rojo.' : 'Están todos, pero hay pistas que no se cumplen: las marcadas en rojo.', 3600);
  }
  // Una pista, con lo que hay puesto: 1 se cumple, -1 no se cumple, 0 aún no se sabe
  function estado(x) {
    const [t, a, b] = x, todosEstan = pos.every((p) => p >= 0);
    if (t === 'vacia' || t === 'nadie' || t === 'lejos') return !cumple(M, x, pos) ? -1 : todosEstan ? 1 : 0;
    if (t === 'hay') { const k = gente.filter((_, f) => pos[f] >= 0 && zona[pos[f]] === a).length; return k > b ? -1 : todosEstan ? (k === b ? 1 : -1) : 0; }
    return nombra(x).some((f) => pos[f] < 0) ? 0 : cumple(M, x, pos) ? 1 : -1;
  }
  // Qué se señala en el plano: las habitaciones y los muebles de la pista elegida
  function senala() { const Z = new Set(), T = new Set(), l = ended ? [] : mira >= 0 ? [mira] : sel >= 0 ? suyas[sel] : []; for (const [t, a, b, c] of l.map((i) => pistas[i])) { if (t === 'zona' || t === 'noz' || t === 'oz') { Z.add(b); if (c != null) Z.add(c); } else if (t === 'vacia' || t === 'hay') Z.add(a); else if (/^(sobre|junto|nojunto|unico)$/.test(t)) T.add(b); else if (t === 'nadie' || t === 'lejos') T.add(a); } return { Z, T }; }

  function draw() {
    const { Z, T } = senala(), fs = new Set(), cs = new Set(); pos.forEach((p) => { if (p >= 0) { fs.add(F(p)); cs.add(C(p)); } });
    const choca = (p) => pos.some((q) => q >= 0 && q !== p && (F(q) === F(p) || C(q) === C(p))); // dos en la misma fila o columna
    cel.forEach((b, p) => {
      const f = pos.indexOf(p), o = obj[p], x = f < 0 && (sel >= 0 ? no[p] & (1 << sel) : no[p] === todos), l = f < 0 ? [...Array(n).keys()].filter((i) => duda[p] & (1 << i)) : [], clave = `${f}|${l}|${x}|${dado.has(f)}`;
      if (b._k !== clave) { b._k = clave; b.lastChild.replaceChildren(...(f >= 0 ? [ficha(f)] : l.length ? l.map((i) => { const m = ficha(i); m.dataset.f = i; m.classList.add('duda'); return m; }) : x ? [h('i', { class: 'qh-x' })] : [])); b.lastChild.className = `qh-n${f >= 0 ? ' una' : l.length ? ` q${Math.min(l.length, 5)}` : ''}`; }
      b.classList.toggle('con', f >= 0); b.classList.toggle('sel', f >= 0 && f === sel); b.classList.toggle('dada', f >= 0 && dado.has(f)); b.classList.toggle('choca', f >= 0 && !ended && choca(p)); b.classList.toggle('fuera', tenue && f < 0 && !ended && (fs.has(F(p)) || cs.has(C(p)))); b.classList.toggle('zona', Z.has(zona[p])); b.classList.toggle('ese', !!o && T.has(o.t));
      b.setAttribute('aria-label', `Fila ${F(p) + 1}, columna ${C(p) + 1}. ${que(p)}${f >= 0 ? `. ${nombre(f)}` : ''}`);
    });
    fic.forEach((b, f) => { b.classList.toggle('on', f === sel); b.classList.toggle('puesta', pos[f] >= 0); b.setAttribute('aria-pressed', String(f === sel)); });
    tar.forEach((b, f) => { if (!b) return; const e = suyas[f].map((i) => estado(pistas[i])); b.classList.toggle('on', f === sel); b.classList.toggle('hecha', tenue && !ended && pos[f] >= 0 && e.every((x) => x === 1)); b.classList.toggle('ojo', tenue && !ended && e.some((x) => x < 0)); });
    sueltas.forEach((b) => { const e = estado(pistas[b.i]); b.classList.toggle('on', b.i === mira); b.classList.toggle('hecha', tenue && !ended && e === 1); b.classList.toggle('ojo', tenue && !ended && e < 0); });
    for (const [b, m] of [[bQuiza, 'quiza'], [bNo, 'no']]) { b.classList.toggle('on', modo === m); b.setAttribute('aria-pressed', String(modo === m)); } plano.dataset.modo = pal.dataset.modo = modo;
    bDud.hidden = ended || !duda.some(Boolean);
  }
  // Las que tienen una sola casilla en duda y caben: se pueden dar por buenas de una vez
  const firmes = () => { const l = []; for (let f = 0; f < n; f++) { if (pos[f] >= 0) continue; const c = []; duda.forEach((m, i) => m & (1 << f) && c.push(i)); if (c.length === 1 && pos.indexOf(c[0]) < 0 && !l.some(([, p]) => p === c[0])) l.push([f, c[0]]); } return l; };

  const finish = (gaveUp) => {
    if (ended) return; const bien = pos.filter((p, f) => p === sol[f] && !dado.has(f)).length, mal = pos.filter((p, f) => p >= 0 && p !== sol[f]).length, malas = new Set(pos.map((p, f) => (p === sol[f] ? -1 : sol[f])).filter((p) => p >= 0)); ended = true; pos = sol.slice(); duda.fill(0); no.fill(0); sel = mira = -1; modo = ''; limpia(); regla.classList.remove('mal'); zoom.reset(); draw();
    malas.forEach((p) => cel[p].classList.add('fixme')); el.classList.add('qh-fin'); pal.hidden = true;
    const z = zona[sol[V]], q = gente.findIndex((_, f) => zona[sol[f]] === z), g = gente[q], c = cel[sol[q]]; cel.forEach((b, p) => b.classList.toggle('crimen', zona[p] === z)); c.classList.add('culpable'); cel[sol[V]].classList.add('culpable');
    wave(sol.map((p) => cel[p].querySelector('.qh-f')), { step: 60, up: 7 }); if (!gaveUp) burst(c, { n: 20, spread: 110 }); mide();
    const sc = gaveUp ? Math.max(0, 0.55 * (bien - mal * 0.5) / n) : Math.max(0.4, 1 - ayudas * 0.08 - fallos * 0.05), quien = `${g.n}, ${g.papel}`;
    const cola = [ayudas ? `${ayudas} ${ayudas === 1 ? 'ayuda' : 'ayudas'}` : '', fallos ? `${fallos} ${fallos === 1 ? 'intento fallido' : 'intentos fallidos'}` : ''].filter(Boolean).join(' y '), im = ficha(q); im.classList.add('qh-fue');
    const txt = `${im.outerHTML}${esc(s.fin.replace('{q}', s.fin.startsWith('{q}') ? quien + ',' : quien).replace('{o}', g.ella ? 'a' : 'o'))}<br><small>${gaveUp ? `Tenías bien ${bien} de ${n} fichas.` : `¡Caso resuelto!${cola ? ` Con ${cola}.` : ''}`}</small>`;
    setTimeout(() => done({ score: sc, text: txt }), gaveUp ? 1300 : 1500);
  };
  const ayuda = gbtn('Pista', () => {
    if (ended) return; limpia(); regla.classList.remove('mal');
    // Primero, lo que está mal: con un error por medio no se puede seguir razonando
    const mal = pos.findIndex((p, f) => p >= 0 && p !== sol[f]);
    if (mal >= 0) { ayudas++; const c = cel[pos[mal]]; sel = mal; draw(); c.classList.add('bad'); zoom.reveal(c); wiggle(c, 4); ensena(tar[mal]); toast(`${nombre(mal)} no ${mal === V && cosa.plural ? 'estaban' : 'estaba'} ahí.`, 3000); return; }
    const t = sol.findIndex((p, f) => pos[f] < 0 && no[p] & (1 << f));
    if (t >= 0) { ayudas++; apunta(); const p = sol[t]; no[p] = no[p] === todos ? 0 : no[p] & ~(1 << t); sel = t; draw(); zoom.reveal(cel[p]); wiggle(cel[p], 4); toast(`Habías marcado «Aquí no» donde sí puede${t === V && cosa.plural ? 'n' : ''} estar ${t === V ? cosa.con : nombre(t)}.`, 3400); return; }
    const r = siguiente(M, pistas, pos.flatMap((p, f) => (p >= 0 ? [[f, p]] : []))); if (!r) return;
    ayudas++; apunta(); pos[r.f] = r.p; for (let i = 0; i < nn; i++) duda[i] &= ~(1 << r.f); dado.add(r.f); hist.length = 0; sel = mira = -1; draw(); zoom.reveal(cel[r.p]); pop(cel[r.p].querySelector('.qh-f'), { from: 1.6 });
    const l = [...new Set(r.con.map(tarjeta))]; l.forEach((b) => b.classList.add('mira')); mide(); ensena(l[0]);
    toast(`${nombre(r.f)}: ${!r.con.length ? 'es la única casilla que quedaba, por lo que ya has puesto.' : r.con.length === 1 ? 'sale de la pista marcada y de lo que ya hay en el plano.' : 'sale de juntar las pistas marcadas.'}`, 3400); comprueba();
  }, 'ghost', 'pista');
  const cambia = (m) => () => { if (ended) return; modo = modo === m ? '' : m; draw(); if (modo) toast(m === 'quiza' ? 'Quizá: marca en pequeño dónde podría estar cada cual.' : 'Aquí no: tacha las casillas donde no puede estar.', 2600); };
  const bNo = gbtn('Aquí no', cambia('no'), 'ghost', 'tachar'), bQuiza = gbtn('Quizá', cambia('quiza'), 'ghost', 'quiza');
  const bBorra = borrar(() => { if (ended) return; if (sel >= 0 && pos[sel] >= 0 && !dado.has(sel)) { apunta(); pos[sel] = -1; draw(); return; } if (!hist.length) return; [pos, duda, no] = hist.pop(); limpia(); draw(); }, () => { if (ended) return; pos = pos.map((p, f) => (dado.has(f) ? p : -1)); duda.fill(0); no.fill(0); hist.length = 0; sel = mira = -1; limpia(); draw(); }, { ask: 'Se quitan todas las fichas y todas las marcas del plano. Lo que te ha dado una pista se queda.' });

  // Con el teclado del ordenador: la inicial elige a alguien
  const tecla = (e) => {
    if (!el.isConnected) { document.removeEventListener('keydown', tecla); return; }
    if (ended || e.ctrlKey || e.metaKey || e.altKey || !document.getElementById('sheet').hidden) return;
    const f = e.key.length === 1 ? gente.findIndex((g) => norm(g.n)[0] === norm(e.key)) : -1; if (f >= 0) elige(f); else if (e.key === 'Escape' && sel >= 0) elige(sel); else if (e.key === 'Backspace') { bBorra.click(); e.preventDefault(); }
  };
  document.addEventListener('keydown', tecla);

  el.append(caja, fit(zoom, 1, 250, 620), pal, gbar(bBorra, bNo, bQuiza, ayuda, terminar(() => finish(true))));
  // Que quepan los nombres: si alguno es largo para su sitio, se encogen todos a la vez
  const nombres = () => { const l = fic.map((b) => b.lastChild); pal.style.removeProperty('--fs'); const k = Math.min(1, ...l.map((x) => (x.clientWidth ? (x.clientWidth - 0.5) / x.scrollWidth : 1))); if (k < 1) pal.style.setProperty('--fs', `${(parseFloat(getComputedStyle(l[0]).fontSize) * Math.max(0.7, k)).toFixed(2)}px`); };
  draw(); mide(); nombres(); if (typeof ResizeObserver === 'function') { new ResizeObserver(nombres).observe(pal); const ro = new ResizeObserver(mide); ro.observe(lst); if (tar[0]) ro.observe(tar[0]); }
  deal(fic, { from: 'abajo', step: 40 }); deal(cel.map((b) => b.querySelector('.qh-m')).filter(Boolean), { from: 'crece', step: 16 });
}

export default [{ id: 'caso', fam: 'razon', name: '¿Quién ha sido?', themed: true, long: true, cabe: 20, sirve: (C, t) => SITIOS.some((x) => x.tema === t), gen, mount }];
export { dice, frase };
