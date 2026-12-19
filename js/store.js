// Almacenamiento local (solo en el móvil). Nada sale del dispositivo.
import { dayKey, addDays } from './util.js';

const P = 'nuria.';
const mem = {};
export function get(k, def) {
  try { const v = localStorage.getItem(P + k); return v == null ? (k in mem ? mem[k] : def) : JSON.parse(v); }
  catch (e) { return k in mem ? mem[k] : def; }
}
export function set(k, v) {
  mem[k] = v;
  try { localStorage.setItem(P + k, JSON.stringify(v)); } catch (e) { /* sin almacenamiento: seguimos en memoria */ }
}
export function del(k) { delete mem[k]; try { localStorage.removeItem(P + k); } catch (e) {} }

export const THEMES = {
  guadalcanal: { name: 'Guadalcanal', short: 'Guadalcanal' },
  semanasanta: { name: 'Semana Santa de Sevilla', short: 'Semana Santa' },
  betis: { name: 'Real Betis', short: 'Betis' },
  pintura: { name: 'Pintura española e italiana', short: 'Pintura' },
  cine: { name: 'Cine clásico', short: 'Cine' },
  musica: { name: 'Música', short: 'Música' },
};
export const FAMS = {
  lang: { name: 'Lenguaje' },
  mem: { name: 'Memoria y percepción' },
  razon: { name: 'Atención y razonamiento' },
  coord: { name: 'Coordinación' },
};

const DEFAULTS = {
  themes: { guadalcanal: 2, semanasanta: 2, betis: 2, pintura: 2, cine: 2, musica: 2 },
  fams: { lang: 2, mem: 2, razon: 2, coord: 2 },
  memTime: 'libre',  // 'libre' (tú decides) | 'auto' (pasa solo, sin cuenta atrás)
  showTimer: false,
  confirm: false,
  textSize: 1,
  reduceMotion: false,
  missionLen: 10,
  sound: true,       // con «Sin sonido» los juegos de música no salen en la misión ni en el modo libre
};
export function settings() {
  const s = get('settings', {});
  return { ...DEFAULTS, ...s, themes: { ...DEFAULTS.themes, ...(s.themes || {}) }, fams: { ...DEFAULTS.fams, ...(s.fams || {}) } };
}
export function saveSettings(s) { set('settings', s); }

// Estado del día. Cada día se empieza con un calentamiento: dos niveles por debajo
// del más alto que salió bien la última vez (entre 2 y 7), y desde ahí sube deprisa.
export function day() {
  const k = dayKey();
  let d = get('day', null);
  if (!d || d.date !== k) {
    const ref = d ? (d.top || d.ref || Math.floor(d.level || 1) + 1) : 0;
    const start = ref ? Math.min(7, Math.max(2, ref - 2)) : 2;
    d = { date: k, level: start, ref, top: 0, lowRun: 0, mission: { idx: 0, results: [], done: false }, free: 0, lastEx: [], lastTheme: [], lastFam: [] };
    set('day', d);
  }
  return d;
}
export function saveDay(d) { set('day', d); }

// Registro agregado por día (compacto)
export function record(r) {
  const days = get('days', {});
  const k = dayKey();
  const D = days[k] || (days[k] = { n: 0, s: 0, ok: 0, ms: 0, dur: 0, maxL: 0, fam: {}, th: {}, ex: {}, mis: 0, coordMs: 0, coordN: 0 });
  D.n++; D.s += r.score; D.ok += r.score >= 0.6 ? 1 : 0; D.ms += Math.min(r.ms, 180000);
  D.maxL = Math.max(D.maxL, r.level);
  const add = (o, key) => { if (!key) return; const x = o[key] || (o[key] = { n: 0, s: 0, ms: 0, l: 0 }); x.n++; x.s += r.score; x.ms += Math.min(r.ms, 180000); x.l += r.level; };
  add(D.fam, r.fam); add(D.th, r.theme); add(D.ex, r.ex);
  if (r.fam === 'coord') { D.coordMs += Math.min(r.ms, 180000); D.coordN++; }
  set('days', days);
  // Elementos recientes para no repetir
  if (r.items && r.items.length) {
    const rec = get('recent', []);
    const t = Date.now();
    for (const id of r.items) rec.push([id, t]);
    set('recent', rec.slice(-600));
  }
  const best = get('best', {});
  best.maxLevel = Math.max(best.maxLevel || 0, Math.floor(r.level));
  best.mostInDay = Math.max(best.mostInDay || 0, D.n);
  set('best', best);
}
export function addDuration(ms, mode) {
  if (ms < 3000) return;
  const days = get('days', {});
  const k = dayKey();
  const D = days[k] || (days[k] = { n: 0, s: 0, ok: 0, ms: 0, dur: 0, maxL: 0, fam: {}, th: {}, ex: {}, mis: 0, coordMs: 0, coordN: 0 });
  D.dur += Math.min(ms, 3 * 3600000);
  set('days', days);
  const best = get('best', {});
  best.longestSession = Math.max(best.longestSession || 0, ms);
  set('best', best);
}
export function markMission() {
  const days = get('days', {});
  const k = dayKey();
  if (days[k]) { days[k].mis = 1; set('days', days); }
}
export function recentSet(hours = 72) {
  const lim = Date.now() - hours * 3600000;
  return new Set(get('recent', []).filter(([, t]) => t > lim).map(([id]) => id));
}
export function streak() {
  const days = get('days', {});
  let k = dayKey();
  if (!(days[k] && days[k].n > 0)) k = addDays(k, -1);
  let n = 0;
  while (days[k] && days[k].n > 0) { n++; k = addDays(k, -1); }
  const best = get('best', {});
  if (n > (best.bestStreak || 0)) { best.bestStreak = n; set('best', best); }
  return n;
}
export function resetAll() {
  for (const k of ['days', 'recent', 'best', 'day']) del(k);
}

// Copia de seguridad: todo el progreso en un archivo para pasarlo a otro móvil
// Versión 2: el pueblo pasa a 10 × 10 (las copias de versión 1 se siguen pudiendo recuperar)
const BACKUP_KEYS = ['settings', 'days', 'best', 'recent', 'day', 'gameLv', 'pueblo'];
const isObj = (x) => x != null && typeof x === 'object' && !Array.isArray(x);
export function exportProgress() {
  const data = {};
  for (const k of BACKUP_KEYS) { const v = get(k, undefined); if (v !== undefined) data[k] = v; }
  return { app: 'nuria', tipo: 'copia', version: 2, fecha: new Date().toISOString(), data };
}
// Comprueba el archivo antes de tocar nada; devuelve la fecha de la copia
export function checkBackup(obj) {
  if (!isObj(obj) || obj.app !== 'nuria' || obj.tipo !== 'copia' || !isObj(obj.data)) throw new Error('Este archivo no es una copia de NUR iA.');
  if (obj.version > 2) throw new Error('Esta copia es de una versión más nueva de NUR iA. Actualiza la app y vuelve a intentarlo.');
  const d = obj.data;
  for (const k of ['settings', 'days', 'best', 'day', 'gameLv', 'pueblo']) if (k in d && !isObj(d[k])) throw new Error('La copia está dañada y no se puede recuperar.');
  if ('recent' in d && !Array.isArray(d.recent)) throw new Error('La copia está dañada y no se puede recuperar.');
  if (d.pueblo && !(Array.isArray(d.pueblo.grid) && typeof d.pueblo.plata === 'number')) throw new Error('La copia está dañada y no se puede recuperar.');
  const f = new Date(obj.fecha);
  return isNaN(f) ? null : f;
}
// Sustituye el progreso de este móvil por el de la copia
export function importProgress(obj) {
  checkBackup(obj);
  for (const k of BACKUP_KEYS) { if (k in obj.data) set(k, obj.data[k]); else del(k); }
}
