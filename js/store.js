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
};
export const FAMS = {
  lang: { name: 'Lenguaje' },
  mem: { name: 'Memoria y percepción' },
  razon: { name: 'Atención y razonamiento' },
  coord: { name: 'Coordinación' },
};

const DEFAULTS = {
  themes: { guadalcanal: 2, semanasanta: 2, betis: 2, pintura: 2, cine: 2 },
  fams: { lang: 2, mem: 2, razon: 2, coord: 2 },
  memTime: 'libre',  // 'libre' (tú decides) | 'auto' (pasa solo, sin cuenta atrás)
  showTimer: false,
  confirm: false,
  textSize: 1,
  reduceMotion: false,
  missionLen: 10,
};
export function settings() {
  const s = get('settings', {});
  return { ...DEFAULTS, ...s, themes: { ...DEFAULTS.themes, ...(s.themes || {}) }, fams: { ...DEFAULTS.fams, ...(s.fams || {}) } };
}
export function saveSettings(s) { set('settings', s); }

// Estado del día: el nivel se reinicia cada día
export function day() {
  const k = dayKey();
  let d = get('day', null);
  if (!d || d.date !== k) {
    d = { date: k, level: 1, lowRun: 0, mission: { idx: 0, results: [], done: false }, free: 0, lastEx: [], lastTheme: [], lastFam: [] };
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
