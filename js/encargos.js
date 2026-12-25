// Los encargos de los vecinos: Nuria es la alcaldesa y le piden cosas. Aquí están las reglas; los textos, en encargos-datos.js,
// y lo que se ve, en encargos-pantalla.js.
//   · Solo piden los vecinos a los que ya se ha encontrado (mision.js). Al dar con uno, cuenta enseguida lo que necesita.
//   · Hay dos o tres abiertos a la vez, cada uno de un vecino distinto. No caducan ni se pierde nada por no hacerlos.
//   · Unos son de construir (se cumplen al construir lo que piden) y otros de jugar (al terminar ese juego ganando monedas).
//   · La recompensa se fija al proponerlo y se da cuando el vecino da las gracias, en el pueblo.
//   · Además, el primer encargo que se le hace a cada vecino abre el juego que guarda (candados.js).
//   · Los juegos de música solo se piden cuando las lecciones hechas llegan a ellos (solfeo/alcance.js). Lo ya aceptado no se quita por eso.
// Van dentro de cada pueblo (t.encargos), así que cada uno tiene los suyos y entran solos en la copia de seguridad:
//   { v:1, l: abiertos, vistos: los que ya han salido, por orden, por: {vecino: hechos}, hechos, hoy: { d, n: propuestos hoy }, reg: regalos dados, enc y mis: los encontrados y la misión de hoy (mision.js) }
//   Lo que se construye por un encargo lleva en el pueblo q: el vecino que lo pidió.
//   abierto = { i: cuál, e: 0 sin leer · 1 leído · 2 cumplido, m: monedas, r: regalo [mueble, color], b: cuántos había al leerlo, j: junto a qué }
import { plazasDe, town, saveTown, byId, cola, population, statusOf, price, cells, canPlace, terrain, objDims, deTipo, STREETS, N, landPrice, landLeft } from './pueblo-datos.js';
import { settings, get, juegoDe, nivelJuego } from './store.js';
import { dayKey, clamp } from './util.js';
import { worth, allPlus } from './monedas.js';
import { hogar, mueble } from './casa-datos.js';
import { cerrados, leQuedan, abreJuego } from './candados.js';
import { alcanza } from './solfeo/alcance.js';
import { conocidos, conoce, porVer, porPoner, avanza, apunta, dondeEsta, tarea, quienEsta, alAire } from './mision.js';
import { SITIO } from './mision-datos.js';
import * as Coro from './coro/encargo.js';
import { VECINOS, RANGOS, LUGAR, DE_CONSTRUIR, DE_JUGAR, CON_SONIDO } from './encargos-datos.js';

// Lo que pagan, en tanto por ciento: de lo que vale el juego (aparte de lo que ya da él) o de lo que cuesta la obra
export const PAGA = { juego: 50, minJuego: 15, obra: 25, minObra: 30, maxObra: 250 };
export const POR_DIA = 6, TOPE = 5, CERCA = 3; // propuestos al día como mucho · abiertos a la vez, contando los que se piden desde Juegos · a cuántas casillas se considera «junto a»
const TODOS = Object.fromEntries([...DE_CONSTRUIR, ...DE_JUGAR].map((x) => [x.i, x]));
export const deQue = (e) => TODOS[e.i];
export const vecinoDe = (e) => VECINOS[TODOS[e.i].q];
export const esJuego = (e) => !!TODOS[e.i].juega;
const al = (l) => l[Math.floor(Math.random() * l.length)];
const de5 = (n) => Math.max(5, Math.round(n / 5) * 5);

// ---------------- Lo guardado ----------------
export function estado(t) {
  let s = t.encargos;
  if (!s || typeof s !== 'object' || !Array.isArray(s.l)) s = t.encargos = { v: 1, l: [] };
  s.l = s.l.filter((e) => e && TODOS[e.i]); // si en otra versión se quita alguno, no estorba
  for (const k of ['vistos', 'reg']) if (!Array.isArray(s[k])) s[k] = [];
  if (!s.por || typeof s.por !== 'object') s.por = {};
  if (!s.enc || typeof s.enc !== 'object') { s.enc = {}; for (const q in s.por) if (s.por[q] > 0) s.enc[q] = dayKey(); for (const e of s.l) if (e.e) s.enc[TODOS[e.i].q] = dayKey(); } // un pueblo de antes de la 10.0
  s.hechos = s.hechos || 0;
  if (!s.hoy || s.hoy.d !== dayKey()) s.hoy = { d: dayKey(), n: 0 };
  return s;
}
const aLaVez = (t) => (population(t) < 8 ? 2 : 3);
export const quedanHoy = (t) => Math.max(0, POR_DIA - estado(t).hoy.n);
export const abiertos = (t) => estado(t).l.filter((e) => e.e < 2);
export const cumplidos = (t) => estado(t).l.filter((e) => e.e === 2);
// Para las señales sobre los vecinos: número del vecino → 'nuevo', 'sigue' o 'gracias'
export function avisos(t) {
  const m = new Map(estado(t).l.map((e) => [TODOS[e.i].q, ['nuevo', 'sigue', 'gracias'][e.e]])); for (const q of porVer(t)) if (alAire(t, q)) m.set(q, 'busca'); // los que están al aire libre y no se conocen
  const c = Coro.fase(t); if (c && c !== 'hecho') m.set(Coro.ELENA, c); m.tambien = c && c !== 'busca' ? [Coro.ELENA] : []; // Elena, la directora del coro: desde que se la conoce, anda por el pueblo
  m.van = conocidos(t); return m;
}
export const delVecino = (t, q) => estado(t).l.find((e) => TODOS[e.i].q === q);

// ---------------- Lo que piden ----------------
const hueco = (a, b) => { const [w, d] = objDims(a), [W, D] = objDims(b); return Math.max(a.x - (b.x + W), b.x - (a.x + w), a.y - (b.y + D), b.y - (a.y + d), 0); };
const obras = (t) => (t.calles ? [...t.objs, ...plazasDe(t)] : t.objs);
// Lo que hay ahora de lo que se pide
function cuenta(t, x, j) {
  if (x.calle) return STREETS.reduce((a, k) => a + (x.calle.includes(k) ? deTipo(t, k) : 0), 0);
  if (x.tierra) return Object.keys(t.land).length;
  return obras(t).filter((o) => sirve(t, { i: x.i, j }, o)).length;
}
export const progreso = (t, e) => { const x = TODOS[e.i]; return { hay: x.juega || !e.e ? 0 : clamp(cuenta(t, x, e.j) - (e.b || 0), 0, x.n), de: x.n || 1 }; };
export const alLado = (e) => { const l = LUGAR[e.j]; return l ? `junto a ${l}`.replace('junto a el ', 'junto al ') : ''; };
// Las casas sin cuadrícula valen por las de siempre que se les parezcan
const LIBRES = { casita: () => true, casa: () => true, hilera: (L) => !L.suelta, patio: (L) => !!L.pat && L.pat !== 'no', casa2: (L) => L.pl > 1, casona: (L) => L.pl > 1 };
// ¿Vale para el encargo este edificio, puesto o por poner? o: { b, x, y, r }
export const sirve = (t, e, o) => (TODOS[e.i].pon || []).some((id) => id === o.b || (o.L && LIBRES[id] && LIBRES[id](o.L))) && (!e.j || obras(t).some((c) => c.b === e.j && c !== o && hueco(o, c) < CERCA));
const hay = (t, l) => obras(t).some((o) => l.includes(o.b));
// Lo que se puede construir ya de lo que vale para este encargo (desbloqueado y sin llegar al tope)
const posibles = (t, x) => (x.pon || x.calle).filter((id) => { const s = statusOf(byId[id], t); return !s.lock && !s.full; });
export function coste(t, x) {
  if (x.tierra) return landPrice(t, x.n);
  return Math.min(...posibles(t, x).map((id) => price(byId[id], t))) * x.n;
}
// Un hueco libre junto a un edificio de los que dice el encargo: el más pegado, y mejor delante que detrás
function huecoJunto(t, m, b, j) {
  let best = null;
  obras(t).forEach((o) => {
    if (o.b !== j) return;
    const [W, D] = objDims(o), [w, d] = [b.w, b.d];
    for (let y = o.y - d - 1; y <= o.y + D + 1; y++) for (let x = o.x - w - 1; x <= o.x + W + 1; x++) {
      const h = hueco({ x, y, r: 0, b: b.id }, o), s = h * 2 + Math.hypot(x + w / 2 - o.x - W / 2, y + d / 2 - o.y - D / 2) * 0.3 + (y >= o.y + D ? 0 : 0.8);
      if (best && s >= best.s) continue;
      for (const r of [0, 1, 2, 3]) if ((r % 2 === 0 || w === d) && canPlace(t, m, b, x, y, r).ok) { best = { x, y, r, s }; break; }
    }
  });
  return best;
}
// ¿Queda algún sitio en todo el pueblo donde quepa? Al primero que encuentra, se para
function cabeAlgo(t, m, b) {
  const { mine } = terrain(t);
  for (const r of b.w === b.d ? [0] : [0, 1]) for (let i = 0; i < N * N; i++) if (!m[i]) { const x = i % N, y = (i - x) / N; if (mine(x, y) && canPlace(t, m, b, x, y, r).ok) return true; }
  return false;
}
// Lo que se propone construir para este encargo, y dónde: { b, x, y, r } (sin x si da igual el sitio)
export function propuesta(t, e, m = cells(t)) {
  const x = TODOS[e.i], l = posibles(t, x); if (!l.length) return null;
  for (const id of l) { if (!e.j) return { b: id }; const s = huecoJunto(t, m, byId[id], e.j); if (s) return { b: id, x: s.x, y: s.y, r: s.r }; }
  return { b: l[0] };
}
const yaElena = (t, x) => x.pon === 'plaza' && /^(busca|sigue)$/.test(Coro.fase(t) || ''); // la plaza la está pidiendo Elena, la del coro: no la piden dos a la vez
// ¿Se puede pedir ahora? Lo que cuesta poco comprobar
function vale(t, x, off, mudo, con, cerr) {
  if (!con.has(x.q)) return false;
  if (x.juega) return !cerr.has(juegoDe(x.juega)) && !off[juegoDe(x.juega)] && !(mudo && CON_SONIDO.includes(x.juega)) && alcanza(x.juega);
  if (x.sin && (hay(t, x.sin) || yaElena(t, x))) return false;
  if (x.con && !hay(t, x.con)) return false;
  if (x.junto && !hay(t, x.junto)) return false;
  if (x.tierra ? landLeft(t) < x.n : !posibles(t, x).length) return false;
  return coste(t, x) <= t.plata * 1.2 + 100; // nada que quede lejísimos de lo que tiene
}
const junto = (t, m, x) => { const l = x.junto.filter((j) => hay(t, [j])).sort(() => Math.random() - 0.5); return l.find((j) => x.pon.some((id) => posibles(t, x).includes(id) && huecoJunto(t, m, byId[id], j))); };

function recompensa(t, s, x) {
  const lv = clamp(Math.round(nivelJuego(x.juega).level), 1, 10);
  const m = x.juega ? Math.max(PAGA.minJuego, (worth(x.juega, lv) * PAGA.juego) / 100) : clamp((coste(t, x) * PAGA.obra) / 100, PAGA.minObra, PAGA.maxObra); // el plus por variar lo da el juego, no el encargo
  const r = VECINOS[x.q].r.filter(([i]) => mueble[i] && !s.reg.includes(x.q + i));
  // Uno de cada cuatro, un detalle para la casa y la mitad de monedas
  return r.length && s.vistos.length > 1 && Math.random() < 0.25 ? { m: de5(m / 2), r: al(r) } : { m: de5(m) };
}
// Elige un encargo de los que no han salido (o, si ya han salido todos, de los que salieron hace más). juego: de cuál de las dos clases · solo: de ese vecino
function elige(t, s, juego, fuera, solo = null) {
  const st = settings(), mudo = st.sound === false, con = conocidos(t), gente = new Set(s.l.map((e) => TODOS[e.i].q)), cerr = cerrados(st);
  // Quien guarda un juego pide primero jugar a uno que ya esté abierto y no suene: así nunca hay que esperar ni reunir monedas para abrirlo
  if (solo != null && juego && leQuedan(solo, st.off).length) { const x = DE_JUGAR.find((y) => y.q === solo && !CON_SONIDO.includes(y.juega) && !s.vistos.includes(y.i) && vale(t, y, st.off, mudo, con, cerr)); if (x) return { i: x.i }; }
  let l = (juego ? DE_JUGAR : DE_CONSTRUIR).filter((x) => x.i !== fuera && !gente.has(x.q) && (solo == null || x.q === solo) && vale(t, x, st.off, mudo, con, cerr));
  const guardan = st.todos ? [] : [...VECINOS.keys()].filter((q) => leQuedan(q, st.off).length); // los que tienen un juego que abrir ahora
  const viejo = Object.fromEntries(s.vistos.map((i, k) => [i, k])), reciente = s.vistos.length - 25;
  // A los que guardan un juego no se les espera aunque ya hayan contado todos los suyos: vale el que contaron hace más
  const repite = guardan.filter((q) => l.some((x) => x.q === q) && !l.some((x) => x.q === q && !(x.i in viejo))).map((q) => l.filter((x) => x.q === q).sort((a, b) => viejo[a.i] - viejo[b.i])[0]);
  const nuevos = l.filter((x) => !(x.i in viejo) || repite.includes(x));
  let resto = [];
  if (nuevos.length) { resto = l.filter((x) => !nuevos.includes(x)); l = nuevos; } else { l.sort((a, b) => viejo[a.i] - viejo[b.i]); const n = clamp(l.filter((x) => viejo[x.i] < reciente).length, 2, 10); resto = l.slice(n); l = l.slice(0, n); }
  const antes = l.filter((x) => x.antes), menos = Math.min(...l.map((x) => s.por[x.q] || 0));
  // primero lo que corre más prisa; luego, los vecinos que tengan un juego que abrir, para que no haya que esperarlos; y luego, a ser posible, juegos a
  // los que se juegue poco y vecinos a los que se haya ayudado menos
  const plus = juego ? allPlus() : null;
  const orden = l.map((x) => [antes.includes(x) ? -9 : Math.random() + ((s.por[x.q] || 0) - menos) * 0.12 - (plus ? plus(x.juega) / 100 : 0) - (guardan.includes(x.q) ? 2 : 0), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const m = juego ? null : cells(t);
  for (const x of [...orden, ...resto.sort((a, b) => viejo[a.i] - viejo[b.i])]) { // si nada de eso cabe, lo que salió hace más
    if (x.junto) { const j = junto(t, m, x); if (j) return { i: x.i, j }; }
    else if (!x.pon || posibles(t, x).some((id) => cabeAlgo(t, m, byId[id]))) return { i: x.i }; // que haya donde ponerlo sin quitar nada
  }
  return null;
}
function pon(t, s, c) { const x = TODOS[c.i], e = { ...c, e: 0, ...recompensa(t, s, x) }; s.l.push(e); s.vistos = [...s.vistos.filter((i) => i !== x.i), x.i]; return e; }
function propone(t, s, juego, fuera) { const c = elige(t, s, juego, fuera); if (!c) return false; pon(t, s, c); s.hoy.n++; return true; }
// Que a ese vecino se le ocurra algo ahora mismo. No gasta de los del día
function suyo(t, s, q) { const c = elige(t, s, true, null, q) || elige(t, s, false, null, q); return c && pon(t, s, c); }
// Pone al día los encargos: mira cuáles se han cumplido, quita los que ya no tienen sentido y propone otros. Dice si ha cambiado algo
export function repasa(t) {
  const s = estado(t), foto = () => JSON.stringify([s.l, s.mis, s.enc, t.open.length]), antes = foto(), st = settings(), mudo = st.sound === false, con = conocidos(t), cerr = cerrados(st);
  for (const e of s.l) if (e.e === 1 && !esJuego(e) && progreso(t, e).hay >= TODOS[e.i].n) {
    e.e = 2; const l = TODOS[e.i].pon ? t.objs.filter((o) => sirve(t, e, o)).slice(-TODOS[e.i].n) : []; for (const o of l) if (o.q == null) o.q = TODOS[e.i].q; // para que se recuerde quién lo pidió
  }
  s.l = s.l.filter((e) => {
    const x = TODOS[e.i]; if (e.e === 2) return true;
    if (!con.has(x.q)) return false;
    if (e.e === 0 && !alcanza(x.juega)) { s.vistos = s.vistos.filter((i) => i !== e.i); return false; } // sin leer, y todavía no sabría resolverlo: se cambia por otro, y ya saldrá
    if (x.juega) return !cerr.has(juegoDe(x.juega)) && !st.off[juegoDe(x.juega)] && !(mudo && CON_SONIDO.includes(x.juega));
    if (e.e === 0 && x.sin && (hay(t, x.sin) || yaElena(t, x))) return false; // lo ha construido antes de que se lo pidieran
    return !(e.j && !hay(t, [e.j])) && !(x.con && !hay(t, x.con)) && (x.tierra ? landLeft(t) >= 1 : posibles(t, x).length > 0);
  });
  if (!st.todos) for (const q of con) if (abiertos(t).length < TOPE && !s.l.some((e) => TODOS[e.i].q === q) && leQuedan(q, st.off).length) suyo(t, s, q); // a quien guarda un juego no hay que esperarlo
  for (let k = 0; k < 6 && s.hoy.n < POR_DIA; k++) {
    const l = s.l.filter((e) => e.e < 2); if (l.length >= aLaVez(t)) break;
    const j = l.filter(esJuego).length, c = l.length - j, juego = !j ? true : !c ? false : Math.random() < 0.55;
    if (!propone(t, s, juego) && !propone(t, s, !juego)) break;
  }
  avanza(t, s);
  return foto() !== antes;
}
// Lo mismo, leyendo y guardando el pueblo abierto. Devuelve el pueblo
export function alDia() { const t = town(); if (repasa(t)) saveTown(t); return t; }

// ---------------- Lo que se hace con ellos ----------------
const busca = (t, i) => estado(t).l.find((e) => e.i === i);
// Leerlo es quedárselo: desde ahí cuenta lo que se construya
export function lee(i) { const t = town(), e = busca(t, i); if (e && e.e === 0) { e.e = 1; if (!esJuego(e)) e.b = cuenta(t, TODOS[i], e.j); saveTown(t); } return e; }
// Cambiar uno por otro de la misma clase, si queda cupo hoy
export function cambia(i) {
  const t = town(), s = estado(t), e = busca(t, i); if (!e || e.e === 2 || !quedanHoy(t)) return null;
  const k = s.l.indexOf(e); s.l.splice(k, 1);
  if (!propone(t, s, esJuego(e), i) && !propone(t, s, !esJuego(e), i)) { s.l.splice(k, 0, e); return null; }
  s.l.splice(k, 0, s.l.pop()); saveTown(t); return s.l[k];
}
// El juego que abre este encargo al hacerlo, si ese vecino guarda uno todavía, o null
const abrira = (e) => leQuedan(TODOS[e.i].q)[0] || null;
export const ensena = (e) => (settings().todos ? null : abrira(e));
// Preguntarle a un vecino qué necesita: vale el encargo que ya tenga y, si no tiene, se le ocurre uno. Devuelve el encargo, o null si ahora no puede ser
export function pide(q) {
  const t = alDia(), s = estado(t); if (!conoce(t, q)) return null; const ya = delVecino(t, q); if (ya) return ya;
  const e = suyo(t, s, q); if (e) saveTown(t); return e || null;
}
// Se ha dado con un vecino. Devuelve { e: lo que necesita, o null }, o null si ya se conocían
export function encuentra(q) {
  const t = alDia(), s = estado(t); if (!VECINOS[q] || conoce(t, q)) return null;
  s.enc[q] = dayKey(); const e = delVecino(t, q) || suyo(t, s, q); repasa(t); saveTown(t); return { e: e || null };
}
// Se ha entrado en un edificio: vale para la misión si había que ir a ver a quien está ahí. Devuelve quién es, o -1
export function entra(k) { const t = alDia(), q = quienEsta(t, k); if (q >= 0 && apunta(estado(t), 'visita', q)) { avanza(t, estado(t)); saveTown(t); } return q; }
// Ha terminado un juego y ha ganado monedas: si alguien se lo había pedido, cumplido, y cuenta para la misión. Devuelve { e: el encargo o null, mision: lo que lleva en ella, si ha servido, y hecha: si con esto se cumple }
export function jugado(id) {
  const t = alDia(), s = estado(t), e = s.l.find((x) => x.e === 1 && TODOS[x.i].juega === id) || null, si = apunta(s, 'gana', juegoDe(id));
  if (e) e.e = 2; const hecha = avanza(t, s); if (e || si) saveTown(t);
  return { e, mision: si ? tarea(t, s.mis.l.find((x) => x.k === 'gana')) : null, hecha };
}
export const pedido = (id) => { const t = get('pueblo', null); return (t && t.encargos && Array.isArray(t.encargos.l) && t.encargos.l.find((e) => e.e === 1 && TODOS[e.i] && TODOS[e.i].juega === id)) || null; };
// El vecino da las gracias: se paga y se cierra. Las monedas no cuentan para la cosecha, que es de lo que se gana jugando
export function cobra(i) {
  const t = town(), s = estado(t), e = busca(t, i); if (!e || e.e !== 2) return null;
  const q = TODOS[i].q, antes = rango(s.hechos), juego = abrira(e), todos = settings().todos; if (juego) abreJuego(juego, todos ? null : q); apunta(s, 'encargo');
  s.l = s.l.filter((x) => x !== e); s.hechos++; s.por[q] = (s.por[q] || 0) + 1;
  t.plata += e.m; t.total += e.m;
  if (e.r) { regala(t, ...e.r); s.reg.push(q + e.r[0]); }
  const ahora = rango(s.hechos), sube = ahora.k > antes.k ? ahora : null; if (sube && sube.don) regala(t, sube.don);
  repasa(t); saveTown(t);
  return { m: e.m, r: e.r, sube, juego: todos ? null : juego, primera: s.por[q] === 1 };
}
// Un mueble al trastero de su casa. No ha costado nada, así que quitarlo tampoco da monedas
export function regala(t, i, k) { const h = hogar(t); h.g.push({ u: ++h.u, i, k: k || (mueble[i].col || [])[0], c: 0 }); }

// ---------------- La alcaldesa ----------------
export function rango(n) {
  let k = 0; while (RANGOS[k + 1] && n >= RANGOS[k + 1][0]) k++;
  const sig = RANGOS[k + 1]; return { k, desde: RANGOS[k][0], name: RANGOS[k][1], don: RANGOS[k][2], faltan: sig ? sig[0] - n : 0, sig: sig ? sig[1] : '', hasta: sig ? sig[0] : 0 };
}
// Los textos, con el sitio en su lugar: {j} «la fuente», {aj} «a la fuente», «al bar», {dj} «de la fuente», «del bar»
export function texto(e, cual) {
  const l = LUGAR[e.j] || '', a = `a ${l}`.replace(/^a el /, 'al '), d = `de ${l}`.replace(/^de el /, 'del ');
  return TODOS[e.i][cual].replaceAll('{j}', l).replaceAll('{aj}', a).replaceAll('{dj}', d);
}

// ---------------- La guía ----------------
// Lo que hace falta en cada momento, una sola cosa: { k, … }
//   gracias { e } · coro { f: en qué punto está lo de Elena, falta: monedas } · busca { q } · encargo { e } · mision { x: qué falta de ella } · pon { id, faltan: monedas } · manana { id: lo que se abrirá }
export function siguiente(t) {
  const s = estado(t), da = cumplidos(t)[0]; if (da) return { k: 'gracias', e: da };
  const f = Coro.fase(t), coro = f && f !== 'hecho' ? { k: 'coro', f, falta: f === 'sigue' ? Coro.falta(t) : 0 } : null; if (coro && !coro.falta) return coro; // la Navidad se pasa pronto
  const pon = porPoner(t).map((id) => ({ k: 'pon', id, faltan: Math.max(0, price(byId[id], t) - t.plata) })), ya = pon.find((x) => !x.faltan); if (ya) return ya;
  const q = porVer(t)[0]; if (q != null) return { k: 'busca', q };
  const l = abiertos(t).sort((a, b) => alcanza(TODOS[b.i].juega) - alcanza(TODOS[a.i].juega)); // lo que aún no sabría resolver, lo último
  const abre = l.find((e) => ensena(e)); if (abre) return { k: 'encargo', e: abre };
  const x = s.mis && !s.mis.h && s.mis.l.find((y) => !tarea(t, y).ok); if (x && x.k !== 'encargo') return { k: 'mision', x };
  if (x && l[0]) return { k: 'encargo', e: l[0] };
  if (coro) return coro; if (pon.length) return pon.sort((a, b) => a.faltan - b.faltan)[0];
  if (l[0]) return { k: 'encargo', e: l[0] };
  return { k: 'manana', id: cola(t)[0] || null };
}
export const celebra = () => { const t = town(), m = estado(t).mis; if (!m || !m.h || m.v) return null; m.v = 1; saveTown(t); return m; };
export const precio = (t, id) => price(byId[id], t), quien = quienEsta;
