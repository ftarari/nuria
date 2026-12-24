// Los candados: al principio algunos juegos están cerrados y los abren los vecinos del pueblo, uno por cada encargo que se les hace.
// Qué juego guarda cada vecino está en candados-datos.js; lo que se ve, en candados-pantalla.js, y el encargo que los abre, en encargos.js.
//   · Van por vueltas: cada vecino guarda dos y abre uno en cada vuelta. El segundo, cuando casi todos han abierto ya el primero.
//   · Se ven siempre, con lo que son y quién los abre; lo que no se puede es jugar a ellos, ni salen en la misión, al azar o en otro encargo.
//   · Un juego que se abre no se vuelve a cerrar. Los que ya se habían jugado están abiertos desde el principio (abreLoJugado, en store.js).
//   · «Abrir todos los juegos», en Ajustes, los abre de golpe (settings.todos). Si se quita, vuelven a estar como iban.
// Va en la copia de seguridad («abiertos»; la forma, en store.js) y al unir aparatos se juntan los abiertos en uno y en otro.
import { settings, get, set, juegoDe } from './store.js';
import { dayKey } from './util.js';
import { CANDADOS } from './candados-datos.js';

const REZAGADOS = 3; // cuando ya solo les falta a estos por abrir el suyo, empieza la vuelta siguiente: así no hay que esperar al último
const DE = new Map(CANDADOS.map(([id, q, frase]) => [id, { id, q, frase }]));
const lista = () => { const a = get('abiertos', null); return (a && a.l) || {}; };

// Quién lo guarda y lo que dice de él, o null si no es de los que se cierran
export const guardian = (id) => DE.get(juegoDe(id)) || null;
// Los que están cerrados ahora. Con «Abrir todos los juegos», ninguno
export function cerrados(s = settings()) { if (s.todos) return new Set(); const l = lista(); return new Set([...DE.keys()].filter((id) => !l[id])); }
export const cerrado = (id) => DE.has(juegoDe(id)) && cerrados().has(juegoDe(id));
// Los que faltan por abrir, se vean cerrados o no
export const porAbrir = () => { const l = lista(); return [...DE.keys()].filter((id) => !l[id]); };
// Cómo va la vuelta: «por», los juegos que le quedan a cada vecino; «toca», los que pueden abrir uno ahora; y «faltan», cuántos tienen que
// hacerlo para que empiece la siguiente. No cuentan los que se han quitado en Ajustes, y a quien ya no le queda ninguno no se le espera
function vuelta(off) {
  const l = lista(), por = new Map(), abrio = {}; for (const [id, q] of CANDADOS) { if (l[id]) abrio[q] = (abrio[q] || 0) + 1; else if (!off[id]) por.set(q, [...(por.get(q) || []), id]); }
  const va = Math.min(...[...por.keys()].map((q) => abrio[q] || 0));
  const van = [...por.keys()].filter((q) => (abrio[q] || 0) === va), faltan = Math.max(0, van.length - REZAGADOS);
  return { por, faltan, toca: faltan ? van : [...por.keys()].filter((q) => (abrio[q] || 0) <= va + 1) };
}
// Los que puede abrir ahora un vecino, en el orden en que los abre. Ninguno si ya ha abierto el de esta vuelta
export function leQuedan(q, off = settings().off) { const v = vuelta(off); return v.toca.includes(q) ? v.por.get(q) : []; }
// Los que guarda y abrirá más adelante, y cuántos vecinos tienen que abrir antes el suyo
export function paraLuego(q, off = settings().off) { const v = vuelta(off); return v.toca.includes(q) || !v.por.has(q) ? { l: [], faltan: 0 } : { l: v.por.get(q), faltan: v.faltan }; }

// q: el vecino que lo abre, para que salga como nuevo hasta que se juegue. Sin él, se abre y ya está (una partida a la que han invitado)
export function abreJuego(id, q = null) { const l = lista(); id = juegoDe(id); if (!DE.has(id) || l[id]) return false; l[id] = q == null ? 1 : { q, d: dayKey(), n: 1 }; set('abiertos', { v: 1, l }); return true; }
export const sinEstrenar = () => { const l = lista(); return new Set(Object.keys(l).filter((id) => l[id].n)); };
export function estrena(id) { const l = lista(), x = l[juegoDe(id)]; if (x && x.n) { delete x.n; set('abiertos', { v: 1, l }); } }
