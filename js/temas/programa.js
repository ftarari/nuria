// Qué toca hoy en el pueblo: si hay partido, qué película echan, qué se representa en el teatro y qué exposición hay en el museo.
// Lo decide la fecha, igual para todos; en la ficha de cada edificio se puede cambiar, y el cambio vale para ese día. Mientras dura una película o un
// partido que ha convocado la alcaldesa (js/actos.js), manda lo convocado, salvo que se cambie después a mano.
import { get, set } from '../store.js';
import { crearPartido } from './partido.js';
import { PELIS, FUNCIONES, EXPOS } from './cartelera.js';
import { miaEn, quitaMia } from './mia.js';
import { enMarcha } from '../actos.js';

const cl = (f) => `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, '0')}-${String(f.getDate()).padStart(2, '0')}`;
export const numeroDeDia = (f = new Date()) => Math.floor(Date.UTC(f.getFullYear(), f.getMonth(), f.getDate()) / 864e5);
// Lo elegido a mano para hoy: { d: día, partido, peli, funcion, expo, y en t, cuándo se eligió cada cosa }
const aMano = (f = new Date()) => { const e = get('temasHoy', null); return e && e.d === cl(f) ? e : { d: cl(f) }; };
export const elige = (que, v) => { quitaMia(que); const e = aMano(); set('temasHoy', { ...e, [que]: v, t: { ...e.t, [que]: Date.now() } }); };
const elegido = (f = new Date()) => { const e = aMano(f), a = enMarcha(f), que = !a ? null : a.k === 'partido' ? 'partido' : a.k === 'peli' ? (a.s === 'cine' ? 'peli' : 'verano') : null; return !que || ((e.t && e.t[que]) || 0) > +a.de + 60000 ? e : { ...e, [que]: a.k === 'partido' ? true : a.q }; };
// De una lista, el que toca: el elegido hoy o el que sale por fecha. cada: cuántos días dura · mas: cuántos va por delante
export function toca(lista, que, cada = 1, mas = 0, f = new Date()) { const e = elegido(f)[que], i = e ? lista.findIndex((x) => x.id === e) : -1; return lista[((i < 0 ? Math.floor(numeroDeDia(f) / cada) : i) + mas) % lista.length]; }
export const esElegido = (que) => elegido()[que] != null;
// Lo de hoy en cada sitio. El cine de verano y el de sala no echan lo mismo. Si se ha puesto una película propia (mia.js), hoy es esa
export const QUE = { cine: 'peli', cineverano: 'verano', teatro: 'funcion', museo: 'expo' };
export const LISTA = { peli: PELIS, verano: PELIS, funcion: FUNCIONES, expo: EXPOS };
export const hoy = (que, mas = 0) => (!mas && miaEn(que)) || toca(LISTA[que], que, que === 'expo' ? 7 : 1, mas + (que === 'verano' && !esElegido(que) ? 4 : 0));
export const PELIS_DE = (id) => PELIS.find((p) => p.id === id);
export const siguiente = (que) => { const L = LISTA[que], i = L.indexOf(hoy(que)); return L[(i + 1) % L.length]; };

// ---------------- El partido ----------------
export const esDomingo = (f = new Date()) => f.getDay() === 0;
export const hayPartido = (f = new Date()) => { const e = elegido(f).partido; return e == null ? esDomingo(f) : !!e; };
let P = null, cual = '', visto = 0;
const OTRO = 75; // segundos desde que acaba uno hasta que empieza el siguiente
// El que se está jugando. Si se vuelve al pueblo al rato, ha seguido sin nosotros
export function partido() {
  const que = hayPartido() ? 'liga' : 'amistoso', ya = performance.now(), fuera = visto ? (ya - visto) / 1000 : 0; visto = ya;
  if (!P || cual !== que || (P.acabado() && fuera > OTRO)) { cual = que; P = crearPartido({ amistoso: que === 'amistoso' }); if (que === 'amistoso') P.salta(20); return P; }
  if (fuera > 2) P.salta(Math.min(fuera, 900)); return P;
}
// Se llama mientras se ve: lleva la cuenta de por dónde va y, un rato después del final, saca otro. Devuelve true si hay partido nuevo
export function sigue() { visto = performance.now(); if (!P) return false; if (P.acabado() && !P.apuntado) { P.apuntado = true; apunta(P.goles); } if (P.acabado() && P.desde() > OTRO) { P = null; return true; } return false; }
export const enJuego = () => P;
export const deNuevo = () => { P = null; visto = 0; };
// Los que ha ganado cada uno, y el último
const apunta = (g) => { const h = historial(); set('temasPartidos', { g: h.g + (g[0] > g[1]), e: h.e + (g[0] === g[1]), p: h.p + (g[0] < g[1]), u: [...g] }); };
export const historial = () => { const h = get('temasPartidos', null); return h && typeof h.g === 'number' ? h : { g: 0, e: 0, p: 0, u: null }; };
