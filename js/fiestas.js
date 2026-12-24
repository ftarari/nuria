// Qué fiesta celebra el pueblo. Por defecto manda el calendario; en los ajustes del pueblo se puede elegir otra o ninguna.
// Aquí solo se decide cuál toca: lo que se ve está en js/pueblo-fiestas.js, js/pueblo-navidad.js, js/pueblo-reyes.js y js/pueblo-semana.js.
import { get, set } from './store.js';
import { pascua, HERMANDADES, hermandad, deEseDia, porSemana } from './semana-santa.js';

const dia = (a, m, d, h = 0) => new Date(a, m - 1, d, h), suma = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
// de(a), a(a): cuándo empieza y cuándo acaba la que empieza en el año a. que: lo que se ve en el pueblo · aviso: al entrar la
// primera vez · ver: adónde lleva el botón de la estrella
export const FIESTAS = [
  { id: 'navidad', nombre: 'Navidad', aviso: 'Ya es Navidad en el pueblo', ver: 'el belén', que: 'Luces en las calles, un belén, un coro de villancicos y los vecinos abrigados.', de: (a) => dia(a, 12, 8), a: (a) => dia(a + 1, 1, 5, 18) },
  { id: 'reyes', nombre: 'Noche de Reyes', aviso: 'Ya llegan los Reyes Magos', ver: 'la cabalgata', que: 'Los Reyes Magos recorren las calles en sus carrozas y tiran caramelos.', de: (a) => dia(a, 1, 5, 18), a: (a) => dia(a, 1, 7) }, // y todo el día 6
  { id: 'semana', nombre: 'Semana Santa', aviso: 'Ya es Semana Santa en el pueblo', ver: 'la procesión', que: 'Cada día sale una hermandad, con sus nazarenos, sus pasos y su banda.', de: (a) => suma(pascua(a), -7), a: (a) => suma(pascua(a), 1) },
];
const porId = Object.fromEntries(FIESTAS.map((f) => [f.id, f]));

// La que toca por calendario en esa fecha, con cuándo acaba
function toca(fecha) { const y = fecha.getFullYear(); for (const f of FIESTAS) for (const a of [y - 1, y]) if (fecha >= f.de(a) && fecha < f.a(a)) return { f, fin: f.a(a), a }; return null; }
export const fiesta = (fecha = new Date()) => { const t = toca(fecha); return t && t.f.id; };

// ---------------- Lo que se ha elegido ----------------
// auto: la del calendario · no: ninguna · o el nombre de una, sea la fecha que sea
export const elegida = () => { const e = get('puebloFiesta', 'auto'); return e === 'no' || porId[e] ? e : 'auto'; };
export const elige = (e) => set('puebloFiesta', e);
// Lo que se ve ahora en el pueblo. En Semana Santa lleva detrás la hermandad, y «montada» si ese día solo se ven sus pasos: 'semana:verdes'
export const deHoy = (fecha = new Date()) => { const e = elegida(), f = e === 'auto' ? fiesta(fecha) : e === 'no' ? null : e; return f === 'semana' ? `semana:${quienSale(fecha).join(':')}` : f; };
export const verDe = (id) => { const [f, , montada] = String(id).split(':'); return montada ? 'Ver los pasos' : porId[f] ? `Ver ${porId[f].ver}` : ''; };
// Elegida a mano, sale cada día una o siempre la misma
export const saleSiempre = () => { const h = get('puebloHermandad', 'auto'); return hermandad(h) ? h : 'auto'; };
export const eligeHermandad = (h) => set('puebloHermandad', h);
export const LAS_HERMANDADES = HERMANDADES.map((h) => [h.id, h.nombre]);
function quienSale(fecha) { if (elegida() === 'auto') { const q = deEseDia(fecha); if (q) return q.sale ? [q.id] : [q.id, 'montada']; } const h = saleSiempre(); return [h === 'auto' ? porSemana(fecha) : h]; }
const hoySale = (fecha) => { const [id, montada] = quienSale(fecha), h = hermandad(id); return montada ? 'Hoy no sale ninguna hermandad: se ven montados los pasos del Miércoles Santo.' : elegida() === 'auto' ? `${h.dia}. ${h.que}` : h.que; };

const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'], pon = (d) => `${d.getDate()} de ${MES[d.getMonth()]}`;
// Una frase con lo que hay puesto y hasta cuándo, para los ajustes
export function explica(fecha = new Date()) {
  const e = elegida(); if (e === 'no') return 'El pueblo no celebra ninguna fiesta.'; if (e !== 'auto') return `${porId[e].que} ${e === 'semana' ? `${hoySale(fecha)} ` : ''}Se queda así hasta que lo cambies.`;
  const t = toca(fecha); if (t) { const u = new Date(t.fin - 1), hoy = u.getDate() === fecha.getDate() && u.getMonth() === fecha.getMonth(); return `Hoy toca ${t.f.nombre}, hasta ${hoy ? (t.fin.getHours() ? 'esta tarde' : 'esta noche') : `el ${pon(u)}`}. ${t.f.id === 'semana' ? hoySale(fecha) : t.f.que}`; }
  const s = proxima(fecha); return `Hoy no hay ninguna. La próxima es ${s.f.nombre}, desde el ${pon(s.de)}.`;
}
function proxima(fecha) { const y = fecha.getFullYear(); let m = null; for (const f of FIESTAS) for (const a of [y, y + 1]) { const de = f.de(a); if (de > fecha && (!m || de < m.de)) m = { f, de }; } return m; }

// El aviso al entrar en el pueblo, una vez por fiesta y año (en Semana Santa, una por hermandad). Solo si la pone el calendario
export function novedad(fecha = new Date()) {
  const t = elegida() === 'auto' && toca(fecha); if (!t) return null; const [h, montada] = t.f.id === 'semana' ? quienSale(fecha) : [], k = `${t.f.id}-${t.a}${h ? `-${h}${montada ? '-m' : ''}` : ''}`; if (get('puebloFiestaVista', '') === k) return null;
  return { ...t.f, aviso: h && !montada ? `${hermandad(h).dia}: ${hermandad(h).nombre}` : t.f.aviso, visto: () => set('puebloFiestaVista', k) };
}
// El Niño no está en el pesebre hasta la noche del 24
export const haNacido = (fecha = new Date()) => { const m = fecha.getMonth(), d = fecha.getDate(); return m === 0 || (m === 11 && (d > 24 || (d === 24 && fecha.getHours() >= 20))) || fiesta(fecha) == null; };
