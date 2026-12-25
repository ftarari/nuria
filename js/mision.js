// La misión de hoy del pueblo y los vecinos que se van encontrando. Aquí están las reglas; los textos y el orden de las tiendas, en
// mision-datos.js; lo que piden los vecinos, en encargos.js, y lo que se ve, en encargos-pantalla.js.
//   · De los vecinos con nombre no se sabe nada hasta que se da con ellos: hay que entrar en su tienda o, si están al aire libre, acercarse.
//   · Las tiendas y los servicios se abren con la misión del pueblo, uno al día como mucho. Las casas, las calles, el campo y los jardines, no.
//   · La misión no caduca: si un día no se juega, sigue ahí. Hecha una, la siguiente no sale hasta el día siguiente.
//   · Lo que ya se podía construir en un pueblo de antes se queda abierto, y quien ya había pedido algo cuenta como encontrado.
// Va dentro de t.encargos, que entra solo en la copia de seguridad (al unir dispositivos: js/union/mezcla.js):
//   enc: { vecino: el día en que se le encontró }
//   mis: { n: cuántas van, d: el día en que salió, m: monedas, abre: el edificio que abre, l: lo que hay que hacer, h: el día en que se cumplió, v: 1 si ya se ha celebrado }
//   cada cosa de l: { k: 'busca', q } · { k: 'gana', n, js: [juegos] } · { k: 'encargo', n, v } · { k: 'planta' o 'casa', n, b: cuántas había } · { k: 'visita', q, v }
import { byId, ERMITA, statusOf, cola } from './pueblo-datos.js';
import { SITIO, SIN_PUERTA, ORDEN, EL } from './mision-datos.js';
import { dayKey, clamp } from './util.js';

export const PREMIO = 100, JUEGOS = 2, PLANTAS = 2, PACO = 1; // monedas por cumplirla · en cuántos juegos hay que ganar · adornos · por quien empieza todo

// ---------------- Los vecinos ----------------
export const conoce = (t, q) => !!(t.encargos && t.encargos.enc && t.encargos.enc[q]);
export const conocidos = (t) => new Set(Object.keys((t.encargos && t.encargos.enc) || {}).map(Number).filter((q) => SITIO[q]));
export const hayDe = (t, id) => (id === ERMITA ? !!t.ermita : t.objs.some((o) => o.b === id));
// En qué edificio está un vecino (su puesto en t.objs), o -1 si todavía no tiene dónde
export function dondeEsta(t, q) { for (const b of SITIO[q].en) { const k = t.objs.findIndex((o) => o.b === b); if (k >= 0) return k; } return -1; }
// Si se le encuentra en la calle, sin entrar en ningún sitio
export const alAire = (t, q) => { if (SITIO[q].al) return true; const k = dondeEsta(t, q); return k >= 0 && SIN_PUERTA.includes(t.objs[k].b); };
// Quién está en ese edificio, o -1
export const quienEsta = (t, k) => (t.objs[k] ? SITIO.findIndex((s, q) => s.en.includes(t.objs[k].b) && dondeEsta(t, q) === k) : -1);
// Los que ya están en el pueblo y no se conocen. Paco no tiene tienda: si se quita la encina, anda por la calle
export const porVer = (t) => SITIO.map((s, q) => q).filter((q) => !conoce(t, q) && (q === PACO || dondeEsta(t, q) >= 0));
// El edificio que se acaba de abrir, o el de alguien a quien no se conoce, que ya se puede construir y no está
export const porPoner = (t) => { const m = t.encargos && t.encargos.mis, mio = (id) => SITIO.some((s, q) => s.en[0] === id && !conoce(t, q) && dondeEsta(t, q) < 0); return ORDEN.filter((id) => !hayDe(t, id) && ((m && m.h && m.abre === id) || mio(id)) && !statusOf(byId[id], t).lock); };

// ---------------- La misión ----------------
const cuantos = (t, cat) => t.objs.filter((o) => (o.L ? 'casas' : byId[o.b].cat) === cat).length;
const DE = { planta: 'jardin', casa: 'casas' };
// Lo segundo que se pide cada día, por turnos. Devuelve null si ahora no puede ser
const HAZ = {
  encargo: () => ({ k: 'encargo', n: 1, v: 0 }),
  casa: (t) => (['casita', 'casa', 'vivienda'].some((id) => statusOf(byId[id], t).ok) ? { k: 'casa', n: 1, b: cuantos(t, 'casas') } : null),
  planta: (t) => ({ k: 'planta', n: PLANTAS, b: cuantos(t, 'jardin') }),
  visita: (t, n) => { const l = [...conocidos(t)].filter((q) => !alAire(t, q) && dondeEsta(t, q) >= 0); return l.length ? { k: 'visita', q: l[(n * 7) % l.length], v: 0 } : null; },
};
const TURNO = ['encargo', 'visita', 'planta', 'casa'];
const otra = (t, n, menos) => { for (let i = 0; i < TURNO.length; i++) { const k = TURNO[(n + i) % TURNO.length], x = k !== menos && HAZ[k](t, n); if (x) return x; } return HAZ.encargo(); };
function nueva(t, s) {
  const n = (s.mis ? s.mis.n || 0 : 0) + 1; s.mis = null; // la primera, dar con Paco y hacerle un favor
  s.mis = { n, d: dayKey(), m: PREMIO, abre: cola(t)[0] || null, l: conocidos(t).size ? [{ k: 'gana', n: JUEGOS, js: [] }, otra(t, n)] : [{ k: 'busca', q: PACO }, HAZ.encargo()] };
}
const llevas = (t, x) => (x.k === 'busca' ? +conoce(t, x.q) : x.k === 'gana' ? x.js.length : DE[x.k] ? clamp(cuantos(t, DE[x.k]) - x.b, 0, x.n) : x.v || 0);
export const tarea = (t, x) => { const n = x.n || 1, v = Math.min(n, llevas(t, x)); return { v, n, ok: v >= n }; };
const buena = (x) => !!x && (x.k === 'busca' ? !!SITIO[x.q] : x.k === 'gana' ? Array.isArray(x.js) : x.k === 'visita' ? !!SITIO[x.q] : !!HAZ[x.k]);
// Pone la misión al día. Devuelve true si se acaba de cumplir. s: t.encargos
export function avanza(t, s) {
  const hoy = dayKey(); if (!s.mis || !Array.isArray(s.mis.l) || !s.mis.l.length || !s.mis.l.every(buena) || (s.mis.h && s.mis.h < hoy)) nueva(t, s);
  const m = s.mis; if (m.h) return false;
  m.abre = cola(t)[0] || null; // la de la cola: respeta la que ya se había dicho mientras siga cerrada
  m.l = m.l.map((x) => (x.k === 'visita' && !x.v && dondeEsta(t, x.q) < 0 ? otra(t, m.n, 'visita') : x)); // han quitado la tienda a la que había que ir
  if (!m.l.every((x) => tarea(t, x).ok)) return false;
  m.h = hoy; m.v = 0; if (m.abre && !t.open.includes(m.abre)) t.open.push(m.abre); t.plata += m.m; t.total += m.m; return true;
}
// Lo que pasa y cuenta para la misión: 'gana' (con el juego), 'encargo' o 'visita' (con el vecino). Dice si ha servido de algo
export function apunta(s, k, que) {
  const x = s.mis && !s.mis.h && Array.isArray(s.mis.l) && s.mis.l.find((y) => y.k === k); if (!x) return false;
  if (k === 'gana') { if (x.js.length >= x.n || x.js.includes(que)) return false; x.js.push(que); return true; }
  if (k === 'visita' && x.q !== que) return false; if ((x.v || 0) >= (x.n || 1)) return false; x.v = (x.v || 0) + 1; return true;
}
// Cuánto falta para lo que ocupa ese puesto en la cola
export const cuando = (f) => (f < 10 ? `dentro de ${f + 1} misiones` : 'más adelante');
// Cómo se llaman los sitios: «el horno», «al horno», «del horno»
export const el = (id) => EL[id] || byId[id].name.toLowerCase();
export const al = (id) => `a ${el(id)}`.replace(/^a el /, 'al ');
export const del = (id) => `de ${el(id)}`.replace(/^de el /, 'del ');
