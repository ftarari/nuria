// Qué fiesta celebra el pueblo. Por defecto manda el calendario; en los ajustes del pueblo se puede elegir otra o ninguna.
// Aquí solo se decide cuál toca: lo que se ve está en js/pueblo-fiestas.js y js/pueblo-navidad.js.
import { get, set } from './store.js';

const dia = (a, m, d, h = 0) => new Date(a, m - 1, d, h);
// de(a), a(a): cuándo empieza y cuándo acaba la que empieza en el año a. que: lo que se ve en el pueblo · aviso: al entrar la
// primera vez · ver: adónde lleva el botón de la estrella
export const FIESTAS = [
  { id: 'navidad', nombre: 'Navidad', aviso: 'Ya es Navidad en el pueblo', ver: 'el belén', que: 'Luces en las calles, un belén, un coro de villancicos y los vecinos abrigados.', de: (a) => dia(a, 12, 8), a: (a) => dia(a + 1, 1, 5, 18) },
  { id: 'reyes', nombre: 'Noche de Reyes', aviso: 'Ya llegan los Reyes Magos', ver: 'la cabalgata', que: 'Los Reyes Magos recorren las calles en sus carrozas y tiran caramelos.', de: (a) => dia(a, 1, 5, 18), a: (a) => dia(a, 1, 7) }, // y todo el día 6
];
const porId = Object.fromEntries(FIESTAS.map((f) => [f.id, f]));

// La que toca por calendario en esa fecha, con cuándo acaba
function toca(fecha) { const y = fecha.getFullYear(); for (const f of FIESTAS) for (const a of [y - 1, y]) if (fecha >= f.de(a) && fecha < f.a(a)) return { f, fin: f.a(a), a }; return null; }
export const fiesta = (fecha = new Date()) => { const t = toca(fecha); return t && t.f.id; };

// ---------------- Lo que se ha elegido ----------------
// auto: la del calendario · no: ninguna · o el nombre de una, sea la fecha que sea
export const elegida = () => { const e = get('puebloFiesta', 'auto'); return e === 'no' || porId[e] ? e : 'auto'; };
export const elige = (e) => set('puebloFiesta', e);
export const deHoy = (fecha = new Date()) => { const e = elegida(); return e === 'auto' ? fiesta(fecha) : e === 'no' ? null : e; };
export const verDe = (id) => (porId[id] ? `Ver ${porId[id].ver}` : '');

const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'], pon = (d) => `${d.getDate()} de ${MES[d.getMonth()]}`;
// Una frase con lo que hay puesto y hasta cuándo, para los ajustes
export function explica(fecha = new Date()) {
  const e = elegida(); if (e === 'no') return 'El pueblo no celebra ninguna fiesta.'; if (e !== 'auto') return `${porId[e].que} Se queda así hasta que lo cambies.`;
  const t = toca(fecha); if (t) { const u = new Date(t.fin - 1), hoy = u.getDate() === fecha.getDate() && u.getMonth() === fecha.getMonth(); return `Hoy toca ${t.f.nombre}, hasta ${hoy ? (t.fin.getHours() ? 'esta tarde' : 'esta noche') : `el ${pon(u)}`}. ${t.f.que}`; }
  const s = proxima(fecha); return `Hoy no hay ninguna. La próxima es ${s.f.nombre}, desde el ${pon(s.de)}.`;
}
function proxima(fecha) { const y = fecha.getFullYear(); let m = null; for (const f of FIESTAS) for (const a of [y, y + 1]) { const de = f.de(a); if (de > fecha && (!m || de < m.de)) m = { f, de }; } return m; }

// El aviso al entrar en el pueblo, una vez por fiesta y año. Solo si la pone el calendario
export function novedad(fecha = new Date()) {
  const t = elegida() === 'auto' && toca(fecha); if (!t) return null; const k = `${t.f.id}-${t.a}`; if (get('puebloFiestaVista', '') === k) return null;
  return { ...t.f, visto: () => set('puebloFiestaVista', k) };
}
// El Niño no está en el pesebre hasta la noche del 24
export const haNacido = (fecha = new Date()) => { const m = fecha.getMonth(), d = fecha.getDate(); return m === 0 || (m === 11 && (d > 24 || (d === 24 && fecha.getHours() >= 20))) || fiesta(fecha) == null; };
