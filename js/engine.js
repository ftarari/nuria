// Motor: elige el siguiente reto, ajusta la dificultad del día
import LANG from './ex/lang.js';
import MEM from './ex/mem.js';
import RAZON from './ex/razon.js';
import COORD from './ex/coord.js';
import PALABRAS from './ex/palabras.js';
import TABLERO from './ex/tablero.js';
import IMAGEN from './ex/imagen.js';
import MESA from './ex/mesa.js';
import MUSICA from './ex/musica.js';
import { C } from './content.js';
import { settings, recentSet, THEMES } from './store.js';
import { weighted, clamp, pick } from './util.js';

export const EXERCISES = [...LANG, ...PALABRAS, ...MESA, ...MEM, ...IMAGEN, ...RAZON, ...TABLERO, ...COORD, ...MUSICA];
const byId = Object.fromEntries(EXERCISES.map((e) => [e.id, e]));
export const exercise = (id) => byId[id];

// Nivel entero para un reto: redondeo aleatorio del nivel continuo del día
export function levelFor(level) { const f = Math.floor(level); return clamp(f + (Math.random() < level - f ? 1 : 0), 1, 10); }

// Ajuste de dificultad tras cada reto (sirve para el nivel del día, el del modo libre y el de cada juego)
// Sube deprisa cuando sale muy bien y baja con suavidad cuando cuesta
export function updateLevel(o, score, key = 'level') {
  let L = o[key];
  if (score >= 0.85) { L += L < 5 ? 1 : 0.7; o.lowRun = 0; }
  else if (score >= 0.6) { L += 0.35; o.lowRun = 0; }
  else { o.lowRun = (o.lowRun || 0) + 1; L -= o.lowRun >= 2 ? 1 : 0.5; }
  o[key] = clamp(L, 1, 10);
  return o[key];
}

// Plan de familias para la misión diaria (equilibrado y sin repetir seguidas)
export function missionPlan(len) {
  const s = settings();
  const fams = ['lang', 'mem', 'razon', 'coord'];
  const base = [];
  // Cada familia al menos dos veces; lenguaje y memoria (visual) algo más
  const extra = ['lang', 'mem', 'razon', 'lang', 'mem', 'coord'];
  for (const f of fams) if (s.fams[f] > 0) base.push(f, f);
  let i = 0;
  while (base.length < len) { const f = extra[i++ % extra.length]; if (s.fams[f] > 0) base.push(f); }
  // Mezcla sin repeticiones consecutivas
  for (let t = 0; t < 50; t++) {
    const sh = base.slice(0, len).sort(() => Math.random() - 0.5);
    if (sh.every((f, k) => k === 0 || f !== sh[k - 1])) return sh;
  }
  return base.slice(0, len);
}

function themeWeights(day) {
  const s = settings();
  const avail = new Set(C.themes());
  return Object.keys(THEMES).filter((t) => avail.has(t) && s.themes[t] > 0).map((t) => {
    const recentIdx = day.lastTheme.lastIndexOf(t);
    const since = recentIdx < 0 ? 99 : day.lastTheme.length - recentIdx;
    const w = s.themes[t] * (since <= 1 ? 0.15 : since <= 2 ? 0.5 : since <= 4 ? 0.85 : 1.2);
    return [t, w];
  });
}

// Elige y genera el siguiente reto
// noSound: sin retos de música (ajuste «Sin sonido» o «Ahora no puedo oírlo» en esta sesión)
export function nextChallenge(day, famWanted, mode = 'free', level = day.level, noSound = false) {
  const s = settings();
  const recent = recentSet();
  const tw = themeWeights(day);
  for (let attempt = 0; attempt < 30; attempt++) {
    let fam = famWanted;
    if (!fam || attempt > 15) {
      const fams = Object.keys(s.fams).filter((f) => s.fams[f] > 0);
      fam = weighted(fams, (f) => s.fams[f] * (day.lastFam[day.lastFam.length - 1] === f ? 0.2 : 1));
    }
    const quiet = noSound || s.sound === false;
    const pool = EXERCISES.filter((e) => e.fam === fam && !(quiet && e.sound));
    const ex = weighted(pool, (e) => {
      const idx = day.lastEx.lastIndexOf(e.id);
      const since = idx < 0 ? 99 : day.lastEx.length - idx;
      const base = since <= 1 ? 0.02 : since <= 3 ? 0.3 : since <= 6 ? 0.7 : 1.3;
      return base * (e.long ? (mode === 'mission' ? 0.35 : 0.6) : 1) * (e.sound ? 0.75 : 1);
    });
    let theme = null;
    if (ex.themed) {
      const cands = tw.filter(([t]) => !ex.needsImages || C.img(t).length >= 8);
      if (cands.length) theme = weighted(cands, ([, w]) => w)[0];
      else if (ex.themed === true) continue;
    }
    const lv = levelFor(level);
    let spec = null;
    try { spec = ex.gen({ lv, theme, C, recent, s, mode }); } catch (e) { console.warn('gen', ex.id, e); }
    if (!spec) continue;
    return { ex, spec, lv, theme, fam: ex.fam };
  }
  // Último recurso: un reto sin tema
  const ex = byId.series;
  const lv = levelFor(level);
  return { ex, spec: ex.gen({ lv, C, recent, s }), lv, theme: null, fam: ex.fam };
}

// Partida de un juego elegido desde «Juegos»
export function gameChallenge(id, lv, themePref) {
  const s = settings();
  const ex = byId[id];
  const recent = recentSet();
  const avail = new Set(C.themes());
  for (let attempt = 0; attempt < 25; attempt++) {
    let theme = null;
    if (ex.themed) {
      let cands = Object.keys(THEMES).filter((t) => avail.has(t) && (!ex.needsImages || C.img(t).length >= 8));
      const liked = cands.filter((t) => s.themes[t] > 0);
      if (liked.length) cands = liked;
      if (themePref && cands.includes(themePref) && attempt < 8) theme = themePref;
      else if (cands.length) theme = weighted(cands, (t) => Math.max(0.5, s.themes[t] || 0));
      if (!theme && ex.themed === true) return null;
    }
    const L = clamp(Math.round(lv) - (attempt > 12 ? 1 : 0), 1, 10);
    let spec = null;
    try { spec = ex.gen({ lv: L, theme, C, recent, s, mode: 'game' }); } catch (e) { console.warn('gen', id, e); }
    if (spec) return { ex, spec, lv: L, theme, fam: ex.fam };
  }
  return null;
}

export function noteChoice(day, ch) {
  day.lastEx.push(ch.ex.id); day.lastEx = day.lastEx.slice(-12);
  day.lastFam.push(ch.fam); day.lastFam = day.lastFam.slice(-6);
  if (ch.theme) { day.lastTheme.push(ch.theme); day.lastTheme = day.lastTheme.slice(-8); }
}

const GOOD = ['¡Muy bien!', '¡Perfecto!', '¡Eso es!', '¡Bravo!', '¡Exacto!', '¡Estupendo!'];
const MID = ['Bien hecho', 'Buen trabajo', 'Casi perfecto'];
const LOW = ['No pasa nada', 'Casi', 'Seguimos', 'La próxima saldrá'];
export function verdict(score) { return score >= 0.85 ? pick(GOOD) : score >= 0.6 ? pick(MID) : pick(LOW); }
