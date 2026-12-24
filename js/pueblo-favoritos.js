// Los sitios favoritos de cada pueblo. Se guardan con él, en t.favs: una lista de claves en el orden en que se marcaron (no está si no hay ninguno).
// La clave dice qué sitio es:  e  la ermita del campo · c<id>  una plaza a mano alzada · l<id>  una casa a medida
//   <edificio>@<x>,<y>  un edificio de la cuadrícula, por su casilla · <edificio>@~<X>,<Z>  uno suelto, por su centro en metros
// Las dos últimas cambian al mover el edificio. Por eso, mientras se trabaja con un pueblo se recuerda de qué edificio es cada una (lee) y al
// guardarlo se escriben de nuevo (escribe): así un favorito lo sigue siendo aunque se mueva o se gire, y deja de serlo si se quita.
const MARCAS = new WeakMap(), dec = (v) => Math.round(v * 10) / 10 || 0;

export const claveDe = (t, o) => (o === t.ermita ? 'e' : o.L ? `l${o.L.id}` : !o.b ? `c${o.id}` : o.g != null ? `${o.b}@~${dec(o.X)},${dec(o.Z)}` : `${o.b}@${o.x},${o.y}`);
const todos = (t) => [...t.objs, ...(t.calles || []).filter((c) => c.t === 'plaza'), ...(t.ermita ? [t.ermita] : [])];
// El sitio que tiene esa clave: un edificio de t.objs, la ermita o una plaza de t.calles
export const sitioCon = (t, clave) => todos(t).find((o) => claveDe(t, o) === clave) || null;

// Al leer un pueblo guardado: a qué sitio corresponde cada clave. Las que no son de ninguno se olvidan
export function lee(t) {
  if (!Array.isArray(t.favs)) { delete t.favs; MARCAS.set(t, []); return; }
  const de = new Map(todos(t).map((o) => [claveDe(t, o), o])), L = [...new Set(t.favs)].filter((k) => de.has(k)).map((k) => ({ k, o: de.get(k) })); MARCAS.set(t, L); pon(t, L);
}
function pon(t, L) { t.favs = L.map((m) => m.k); if (!L.length) delete t.favs; }
// Antes de guardarlo: cada clave, como le toca ahora
export function escribe(t) {
  const L = MARCAS.get(t); if (!L || !L.length) { if (L) delete t.favs; return; }
  const hay = new Set(todos(t)), vivos = []; for (const m of L) { const o = hay.has(m.o) ? m.o : sitioCon(t, m.k); if (o && !vivos.some((v) => v.o === o)) vivos.push({ o, k: claveDe(t, o) }); }
  MARCAS.set(t, vivos); pon(t, vivos);
}
export const favoritos = (t) => (MARCAS.get(t) || []).map((m) => m.o);
export const esFavorito = (t, o) => (MARCAS.get(t) || []).some((m) => m.o === o);
// Lo marca, o lo desmarca, y dice cómo queda. Falta guardar el pueblo
export function cambia(t, o) { const L = MARCAS.get(t) || [], si = !L.some((m) => m.o === o), n = si ? [...L, { o, k: claveDe(t, o) }] : L.filter((m) => m.o !== o); MARCAS.set(t, n); pon(t, n); return si; }
