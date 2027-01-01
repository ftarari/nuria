// Motor: elige el siguiente reto y lo genera en el nivel que se lleva en ese juego (niveles.js)
import INTRUSA from './ex/intrusa.js';
import SINONIMOS from './ex/sinonimos.js';
import ANAGRAMA from './ex/anagrama.js';
import ANALOGIAS from './ex/analogias.js';
import MEM from './ex/mem.js';
import LOGICA from './ex/logica.js';
import CASO from './ex/caso.js';
import PUZLE from './ex/puzle.js';
import PALABRAS from './ex/palabras.js';
import LETRAS from './ex/letras.js';
import CRUCI from './ex/crucigrama.js';
import TABLERO from './ex/tablero.js';
import IMAGEN from './ex/imagen.js';
import MESA from './ex/mesa.js';
import LECTURA from './ex/lectura.js';
import CAMPANAS from './ex/campanas.js';
import PAREJAS from './ex/parejas.js';
import { C } from './content.js';
import { settings, recentSet, THEMES, nivelJuego } from './store.js';
import { weighted, pick, shuffle } from './util.js';
import { TOPE, BIEN, MUY_BIEN } from './niveles.js';
import * as mio from './mio.js';
import { CLASICO } from './clasicos/fichas.js';
import { cerrados } from './candados.js';
import { alcance } from './solfeo/alcance.js';

export const EXERCISES = [...INTRUSA, ...SINONIMOS, ...ANAGRAMA, ...ANALOGIAS, ...PALABRAS, ...LETRAS, ...CRUCI, ...MESA, ...PAREJAS, ...MEM, ...IMAGEN, ...LOGICA, ...CASO, ...TABLERO, PUZLE, ...LECTURA, ...CAMPANAS];
// Un juego con opciones (modos) es una ficha por cada una: se llaman igual y tienen el mismo id, que es con el que van los favoritos, las
// estadísticas y las monedas por variar, pero cada una tiene su nivel, su reloj y sus instrucciones, que se guardan con su clave: la de la
// primera es el id, y la de las demás, «id:opción»
const opciones = (e) => (e.modos ? Object.entries(e.modos).map(([m, x], i) => Object.assign(i ? Object.create(e) : e, x, { modo: m, clave: i ? `${e.id}:${m}` : e.id })) : [Object.assign(e, { clave: e.id })]);
const FICHAS = Object.fromEntries(EXERCISES.map((e) => [e.id, opciones(e)]));
export const opcionesDe = (id) => FICHAS[id] || [];
const byId = Object.fromEntries(Object.values(FICHAS).flat().map((e) => [e.clave, e]));
byId.parejas_son = byId['parejas:sonidos']; // así se llama entre varios (js/duelo/juegos.js)
// id: un juego o la clave de una de sus opciones. Los juegos de mesa clásicos no son retos: no están en EXERCISES, pero se abren y se llaman igual (con clasico: true)
export const exercise = (id) => byId[id] || CLASICO[id];

// En qué nivel sale un juego. En la misión, los que a partir de un nivel se hacen largos llevan un tope (cabe): si se va por uno más alto,
// sale abreviado, más fácil de lo que toca, que no dice nada del nivel y no lo mueve. El solitario allí va siempre abreviado
function aNivel(ex, mode) {
  const suyo = nivelJuego(ex.clave).n; if (mode !== 'mission') return { lv: suyo, corto: false };
  const lv = Math.min(suyo, ex.cabe || TOPE); return { lv, corto: !!ex.corto || lv < suyo };
}

// Cuánto cuesta cada juego, de 0 a 1, para que salga un poco más a menudo en la misión. Hace falta haber jugado unas cuantas veces: que se
// juegue poco no es que cueste. Cuesta si su nivel va por debajo del de los demás o si salen mal bastantes de las últimas, y menos cuantas
// más salgan muy bien, porque entonces ya está subiendo solo
const YA = 5, ULTIMAS = 8, ENTERO = 15; // partidas para opinar · cuántas se miran · niveles por debajo que ya son el máximo
function cuestan() {
  const con = Object.values(FICHAS).flat().map((f) => ({ clave: f.clave, e: nivelJuego(f.clave) })).filter((x) => x.e.h.length >= YA), N = con.map((x) => x.e.n).sort((a, b) => a - b), medio = N.length ? N[N.length >> 1] : 0;
  return Object.fromEntries(con.map(({ clave, e }) => {
    const l = e.h.slice(-ULTIMAS).map((p) => p[2] / 100), de = (f) => l.filter(f).length / l.length;
    return [clave, Math.min(1, Math.max(0, medio - e.n) / ENTERO + de((a) => a < BIEN)) * (1 - de((a) => a >= MUY_BIEN))];
  }));
}
const CUESTA = 0.4, EMPUJE = 1.5, HASTA = 2; // desde cuánto cuenta como de los que cuestan · cuánto más sale el que más · cuántos así trae cada misión

// Los juegos que pueden salir solos, en la misión o al azar: sin los que aún guardan los vecinos, sin los quitados en Ajustes y, de los de
// música, solo los que ya se pueden resolver con las lecciones hechas (solfeo/alcance.js), o ninguno si no se puede oír. A la misión, además,
// no va nada de los tipos de ejercicio que se han puesto en «Nunca». vale: si una opción de un juego (una ficha) sirve
function disponibles(mode, noSound) {
  const s = settings(), quiet = noSound || s.sound === false, cerr = cerrados(s);
  const vale = (f) => !(f.sound && (quiet || !alcance(f.clave)));
  const heard = EXERCISES.filter((e) => !cerr.has(e.id) && FICHAS[e.id].some(vale)), kept = heard.filter((e) => !s.off[e.id]);
  let from = kept.length ? kept : heard;
  if (mode === 'mission') { const on = from.filter((e) => s.fams[e.fam] > 0); if (on.length) from = on; }
  return { from, vale };
}

// Plan de familias para la misión diaria: equilibrado, sin repetir seguidas y sin pedirle a ninguna más juegos distintos de los que tiene.
// Si entre todas no llegan a len, la misión es más corta: nunca trae dos veces el mismo juego
export function missionPlan(len) {
  const caben = {}, base = []; for (const e of disponibles('mission').from) caben[e.fam] = (caben[e.fam] || 0) + 1;
  // Todas las familias las mismas veces y, si sobra sitio, una más de algunas, al azar
  for (let l; base.length < len && (l = Object.keys(caben).filter((f) => caben[f] > 0)).length;) for (const f of shuffle(l).slice(0, len - base.length)) { base.push(f); caben[f]--; }
  // Mezcla sin repeticiones consecutivas
  for (let t = 0; t < 50; t++) {
    const sh = base.slice().sort(() => Math.random() - 0.5);
    if (sh.every((f, k) => k === 0 || f !== sh[k - 1])) return sh;
  }
  return base;
}
// Lo que ya ha salido hoy en la misión no vuelve a salir. juegos: los jugados, uno por reto; vistos: todos, también los que se han cambiado por
// otro o se han dejado a medias, que solo vuelven si ya no queda ninguno sin estrenar. Una misión empezada antes de la 10.3 no los lleva
// apuntados: se toma lo último que ha salido en el día
function sinRepetir(from, day) {
  const m = day.mission, juegos = m.juegos || [], vistos = [...(m.vistos || []), ...(m.idx > juegos.length ? day.lastEx : [])];
  const quedan = from.filter((e) => !juegos.includes(e.id)), nuevos = quedan.filter((e) => !vistos.includes(e.id));
  return nuevos.length ? nuevos : quedan;
}

// Cuánto toca una temática: lo que le gusta, y menos si acaba de salir
const peso = (day, t) => { const i = day.lastTheme.lastIndexOf(t), hace = i < 0 ? 99 : day.lastTheme.length - i; return settings().themes[t] * (hace <= 1 ? 0.15 : hace <= 2 ? 0.5 : hace <= 4 ? 0.85 : 1.2); };
function themeWeights(day) {
  const s = settings();
  const avail = new Set(C.themes());
  return Object.keys(THEMES).filter((t) => avail.has(t) && s.themes[t] > 0).map((t) => [t, peso(day, t)]);
}

// «Lo mío»: solo en los juegos que dicen cuántas fotos necesitan (ex.mio) o que pueden sonar con sus canciones (ex.mioSon,
// en fragmentos), y si ya hay bastantes. Con pocas sale menos en la misión, para que no se repitan siempre las mismas.
const mioVale = (ex) => (ex.mio ? mio.nDistintas() >= ex.mio && (!ex.sirve || ex.sirve(C, 'mio')) : ex.mioSon ? mio.nTrozos() >= ex.mioSon : false);
const mioPeso = (ex, day) => (ex.mio && ex.themed === true && settings().themes.mio > 0 && mioVale(ex) ? [['mio', peso(day, 'mio') * Math.min(1, mio.nDistintas() / 24)]] : []);

// Temática que se enseña y se cuenta en las estadísticas: solo si de verdad condiciona el reto.
// En los juegos de palabras y en los que se dibujan los azulejos (themed: 'elegida') no hay tema salvo que se elija uno: en
// automático valen todas las palabras y todos los dibujos.
// En los «ambient» el tema solo da algo de color (un grupo de los cuatro), así que no se dice; y con spec.plain el reto ha salido sin nada del tema.
// spec.tema: el juego sigue una partida a medias que era de otro tema
const themeOf = (ex, spec, theme) => (ex.themed && !spec.plain ? spec.tema || theme : null);

// Elige y genera el siguiente reto
// noSound: sin retos de música (ajuste «Sin sonido» o «Ahora no puedo oírlo» en esta sesión)
// En la misión devuelve null si ya han salido todos los juegos que puede haber hoy
export function nextChallenge(day, famWanted, mode = 'free', noSound = false) {
  const s = settings();
  const recent = recentSet();
  const tw = themeWeights(day);
  const mision = mode === 'mission', { from: todos, vale } = disponibles(mode, noSound), from = mision ? sinRepetir(todos, day) : todos, has = (f) => from.some((e) => e.fam === f);
  if (!from.length) return null;
  const cuesta = mision ? cuestan() : {}, ya = mision ? (day.mission.juegos || []).filter((id) => opcionesDe(id).some((f) => cuesta[f.clave] >= CUESTA)).length : 0;
  const empuje = (e) => (ya >= HASTA ? 1 : 1 + EMPUJE * Math.max(0, ...FICHAS[e.id].filter(vale).map((f) => cuesta[f.clave] || 0)));
  for (let attempt = 0; attempt < 30; attempt++) {
    let fam = famWanted;
    if (!fam || !has(fam) || attempt > 15) {
      const all = Object.keys(s.fams).filter(has), on = all.filter((f) => s.fams[f] > 0), fams = on.length ? on : all;
      fam = weighted(fams, (f) => (s.fams[f] || 1) * (day.lastFam[day.lastFam.length - 1] === f ? 0.2 : 1));
    }
    let ex = weighted(from.filter((e) => e.fam === fam), (e) => {
      const idx = day.lastEx.lastIndexOf(e.id);
      const since = idx < 0 ? 99 : day.lastEx.length - idx;
      const base = since <= 1 ? 0.02 : since <= 3 ? 0.3 : since <= 6 ? 0.7 : 1.3;
      return base * (e.long ? (mode === 'mission' ? 0.35 : 0.6) : 1) * (e.sound ? 0.75 : 1) * empuje(e);
    });
    if (ex.modos) ex = pick(FICHAS[ex.id].filter(vale));
    let theme = null;
    if (ex.themed !== 'elegida' && (ex.themed || ex.ambient)) {
      const cands = tw.filter(([t]) => !ex.needsImages || C.img(t).length >= 8).concat(mioPeso(ex, day));
      if (cands.length) theme = weighted(cands, ([, w]) => w)[0];
      else if (ex.themed === true) continue;
    }
    const { lv, corto } = aNivel(ex, mode);
    let spec = null;
    try { spec = ex.gen({ lv, theme, mix: tw, C, recent, s, mode }); } catch (e) { console.warn('gen', ex.id, e); }
    if (!spec) continue;
    return { ex, spec, lv, corto, theme: themeOf(ex, spec, theme), fam: ex.fam };
  }
  // Último recurso: un reto sin tema
  const ex = ['sudoku', 'solitario', 'hilera'].map((id) => byId[id]).find((e) => !mision || !(day.mission.juegos || []).includes(e.id)); if (!ex) return null;
  const { lv, corto } = aNivel(ex, mode);
  return { ex, spec: ex.gen({ lv, C, recent, s, mode }), lv, corto, theme: null, fam: ex.fam };
}

// Temáticas con las que se puede jugar a un juego (ninguna si no usa temas)
export function gameThemes(id) {
  const ex = byId[id];
  if (!ex || !ex.themed) return [];
  const avail = new Set(C.themes());
  return Object.keys(THEMES).filter((t) => (t === 'mio' ? mioVale(ex) : avail.has(t)) && (!ex.needsImages || t === 'mio' || C.img(t).length >= 8) && (!ex.sirve || ex.sirve(C, t)));
}

// Partida de un juego elegido desde «Juegos». Con pinned se juega siempre con esa temática;
// si no, va cambiando sola según los gustos de Ajustes y sin repetir la última.
// pide: lo que se ha elegido hacer en la galería del juego, si tiene (en el Mosaico escondido, un dibujo, que lleva su nivel)
// Una partida que estaba a medias vale por el nivel en que se empezó (spec.lv), aunque ya se vaya por otro
export function gameChallenge(id, day, pinned = null, pide = null) {
  const s = settings();
  const ex = byId[id];
  const recent = recentSet();
  const cands = gameThemes(id);
  const liked = themeWeights(day).filter(([t]) => ex.ambient || cands.includes(t)).concat(mioPeso(ex, day));
  if (!cands.includes(pinned)) pinned = null;
  const lv = pide ? pide.lv : nivelJuego(ex.clave).n;
  for (let attempt = 0; attempt < 25; attempt++) {
    const pin = pinned && attempt < 18;
    let theme = null;
    if (ex.themed || ex.ambient) {
      if (pin) theme = pinned;
      else if (ex.themed === 'elegida') theme = null;
      else if (liked.length) theme = weighted(liked, ([, w]) => w)[0];
      else if (cands.length) theme = pick(cands);
      if (!theme && ex.themed === true) return null;
    }
    const L = Math.max(1, lv - (attempt > 12 ? 3 : 0));
    let spec = null;
    try { spec = ex.gen({ lv: L, theme, mix: themeWeights(day), C, recent, s, mode: 'game', pinned, pide }); } catch (e) { console.warn('gen', id, e); }
    if (spec) return { ex, spec, lv: (spec.sigue && spec.lv) || L, theme: themeOf(ex, spec, theme), fam: ex.fam };
  }
  return null;
}

export function noteChoice(day, ch, mode) {
  if (mode === 'mission') (day.mission.vistos ||= []).push(ch.ex.id);
  day.lastEx.push(ch.ex.id); day.lastEx = day.lastEx.slice(-12);
  day.lastFam.push(ch.fam); day.lastFam = day.lastFam.slice(-6);
  if (ch.theme) { day.lastTheme.push(ch.theme); day.lastTheme = day.lastTheme.slice(-8); }
}

const TOP = ['¡Perfecto!', '¡Exacto!', '¡Bravo!'];
const GOOD = ['¡Muy bien!', '¡Eso es!', '¡Estupendo!'];
const MID = ['Bien hecho', 'Buen trabajo'];
const LOW = ['No pasa nada', 'Casi', 'Seguimos', 'La próxima saldrá'];
export function verdict(score) { return score >= 0.995 ? pick(TOP) : score >= 0.85 ? pick(GOOD) : score >= 0.6 ? pick(MID) : pick(LOW); }
