// Utilidades generales
// Qué dispositivo es, por cómo se toca y lo que mide
export const queAparato = () => (typeof matchMedia !== 'function' ? 'Móvil' : !matchMedia('(pointer:coarse)').matches ? 'Ordenador' : Math.min(screen.width, screen.height) >= 600 ? 'Tableta' : 'Móvil');
// Los textos están escritos para el móvil: enEste('Lo hace el móvil por ti') dice «la tableta» o «el ordenador» donde toca
const EN_ESTE = {
  Tableta: [['del móvil', 'de la tableta'], ['al móvil', 'a la tableta'], ['El móvil', 'La tableta'], ['el móvil', 'la tableta'], ['Este móvil', 'Esta tableta'], ['este móvil', 'esta tableta'], ['demasiado antiguo', 'demasiado antigua'], ['Del móvil', 'De la tableta']],
  Ordenador: [['Pásale el móvil a', 'Déjale el sitio a'], [' o de Google Drive, que está en el menú ☰', ', las que elijas'], ['móvil', 'ordenador']],
};
export const enEste = (t) => (EN_ESTE[queAparato()] || []).reduce((x, [a, b]) => x.replaceAll(a, b), t);
export const rnd = (n) => Math.floor(Math.random() * n);
export const pick = (a) => a[rnd(a.length)];
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
export const sample = (a, n) => shuffle(a).slice(0, n);
export function uniqBy(a, f) { const s = new Set(); return a.filter((x) => { const k = f(x); if (s.has(k)) return false; s.add(k); return true; }); }
// Valor por nivel: lv 1..10 -> interpola entre a (nivel 1) y b (nivel 10)
export const byLevel = (lv, a, b) => Math.round(a + (b - a) * (clamp(lv, 1, 10) - 1) / 9);
// Tabla por nivel: devuelve tabla[lv-1] (con tope)
// Los niveles fáciles: solo en ellos se atenúa lo que ya está completo y bien (sudoku, problema lógico, ¿Quién ha sido?)
export const esFacil = (lv) => Math.round(lv) <= 25;
export const tier = (lv, table) => table[clamp(Math.round(lv), 1, table.length) - 1];
export function weighted(items, w) {
  const ws = items.map(w); const tot = ws.reduce((s, x) => s + x, 0);
  if (tot <= 0) return pick(items);
  let r = Math.random() * tot;
  for (let i = 0; i < items.length; i++) { r -= ws[i]; if (r <= 0) return items[i]; }
  return items[items.length - 1];
}
export function dayKey(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
export function parseDay(k) { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); }
export function addDays(k, n) { const d = parseDay(k); d.setDate(d.getDate() + n); return dayKey(d); }
export const norm = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
export const cap = (s) => s ? s[0].toUpperCase() + s.slice(1) : s;
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
export const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
export const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export function fechaLarga(d = new Date()) { return `${cap(DIAS[d.getDay()])}, ${d.getDate()} de ${MESES[d.getMonth()]}`; }
export function fmtMin(ms) { const m = Math.round(ms / 60000); return m < 1 ? 'menos de 1 min' : `${m} min`; }
export function fmtPct(x) { return `${Math.round(x * 100)}\u00a0%`; }
// Lista natural: "a, b y c"
export function listaY(a) { return a.length <= 1 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' y ' + a[a.length - 1]; }
// Elige n elementos distintos de pool que no sean "excluir" y cumplan f
export function distractors(pool, n, exclude = [], f = () => true) {
  const ex = new Set(exclude.map((x) => norm(x)));
  const c = uniqBy(pool.filter((x) => !ex.has(norm(x)) && f(x)), norm);
  return sample(c, n);
}
