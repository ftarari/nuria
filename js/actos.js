// Los actos que convoca la alcaldesa desde la Agenda: un concierto, un partido, una película o una verbena, el día y a la hora que ella diga.
// Aquí están las reglas y lo que se guarda. La pantalla está en agenda-pantalla.js; lo que se ve en la plaza, en pueblo-actos.js; y quién acude, en gente.js.
//   · No cuestan ni dan monedas. Si no va, no pasa nada.
//   · Solo hay uno a la vez. La app no avisa cerrada: lo dice al abrir el pueblo, y si ya está dentro, cuando empieza.
// Van en t.encargos.actos: { id: { k, d: 'AAAA-MM-DD', h: el minuto del día en que empieza, q: la película, s: el cine donde se echa, f: 1 si ha ido } }
// Van dentro de t.encargos, y no sueltos en el pueblo, porque al juntar dos dispositivos lo de ahí se une sin duplicar el pueblo (union/mezcla.js)
import { town, saveTown } from './pueblo-datos.js';
import { dayKey } from './util.js';

// dura: minutos · antes: con cuántos minutos se empieza a preparar · horas: las que se proponen · uno, el: cómo se dice en una frase
export const CLASES = {
  verbena: { n: 'Verbena', uno: 'una verbena', el: 'la verbena', empieza: 'Empieza la verbena', dura: 180, antes: 20, horas: [1260, 1320, 1200, 780], que: 'Farolillos, un tablao con guitarra y los vecinos bailando en la plaza.' },
  concierto: { n: 'Concierto del coro', uno: 'un concierto del coro', el: 'el concierto del coro', empieza: 'Empieza el concierto', dura: 30, antes: 15, horas: [1140, 1200, 1230, 720], que: 'El coro sube a las gradas de la plaza y canta lo que haya en su programa.' },
  partido: { n: 'Partido', uno: 'un partido', el: 'el partido', empieza: 'Empieza el partido', dura: 60, antes: 10, horas: [1020, 1080, 1200, 720], que: 'Partido de liga en el campo, con la grada llena.' },
  peli: { n: 'Película', uno: 'una película', el: 'la película', empieza: 'Empieza la película', dura: 120, antes: 10, horas: [1320, 1200, 1080, 990], que: 'La que tú elijas, y los vecinos en las butacas.' },
};
export const ORDEN = ['verbena', 'concierto', 'peli', 'partido'], GUARDA = 60; // GUARDA: los días que se recuerdan los que ya han pasado

export const reloj = (m) => `${Math.floor(m / 60) % 24}:${String(m % 60).padStart(2, '0')}`;
export const minuto = (f = new Date()) => f.getHours() * 60 + f.getMinutes();
const fecha = (d, m = 0) => { const [a, b, c] = d.split('-').map(Number); return new Date(a, b - 1, c, 0, m); };
const vale = (a) => a && typeof a === 'object' && CLASES[a.k] && /^\d{4}-\d\d-\d\d$/.test(a.d) && a.h >= 0 && a.h < 1440;
const listo = (id, a) => ({ ...a, id, de: fecha(a.d, a.h), a: fecha(a.d, a.h + CLASES[a.k].dura) });

// Se pregunta a cada momento (el coro, en cada cuadro) y leer un pueblo grande cuesta: se guarda un par de segundos
let caja = null, leida = -1e9;
const ahora = () => (typeof performance === 'undefined' ? Date.now() : performance.now());
export const olvida = () => { caja = null; };
// Los de este pueblo, por orden
export function actos(t = null) {
  if (!t && caja && ahora() - leida < 2000) return caja;
  const q = ((t || town()).encargos || {}).actos, l = Object.entries(q && typeof q === 'object' ? q : {}).filter(([, a]) => vale(a)).map(([id, a]) => listo(id, a)).sort((x, y) => x.de - y.de || (x.id < y.id ? -1 : 1));
  if (!t) { caja = l; leida = ahora(); } return l;
}
// El que hay ahora mismo, de esa clase o de cualquiera. antes: contando también lo que se tarda en prepararlo
export const enMarcha = (f = new Date(), k = null, antes = false) => actos().find((a) => (!k || a.k === k) && f >= (antes ? a.de - CLASES[a.k].antes * 60000 : a.de) && f < a.a) || null;
export const proximo = (f = new Date()) => actos().find((a) => a.de > f) || null;
export const delDia = (d, t = null) => actos(t).filter((a) => a.d === d);
export const estado = (a, f = new Date()) => (f >= a.a ? 'fue' : f >= a.de ? 'ya' : 'viene');

// ¿Coincide con otro? El que estorba, o null
export function choca({ k, d, h }, t = null) { const de = fecha(d, h), a = fecha(d, h + CLASES[k].dura); return actos(t).find((x) => de < x.a && a > x.de) || null; }
const guarda = (t, l) => { if (!t.encargos) t.encargos = { v: 1, l: [] }; t.encargos.actos = l; saveTown(t); olvida(); };
// Convoca uno: { k, d, h, q, s }. Devuelve cómo ha quedado, o null si ya no puede ser. margen: los minutos que puede llevar empezado, para «ahora mismo»
export function convoca(x, f = new Date(), margen = 2) {
  const t = town(); if (!vale(x) || fecha(x.d, x.h + margen) < f || choca(x, t)) return null; const viejo = dayKey(new Date(f.getFullYear(), f.getMonth(), f.getDate() - GUARDA));
  const l = Object.fromEntries(Object.entries((t.encargos && t.encargos.actos) || {}).filter(([, a]) => vale(a) && a.d >= viejo)), id = `${x.d.replace(/-/g, '')}${String(x.h).padStart(4, '0')}${Math.floor(Math.random() * 1296).toString(36).padStart(2, '0')}`;
  const a = { k: x.k, d: x.d, h: x.h }; if (x.k === 'peli') { a.q = x.q; a.s = x.s; } l[id] = a; guarda(t, l); return listo(id, a);
}
export function quita(id) { const t = town(), l = { ...((t.encargos && t.encargos.actos) || {}) }; if (!l[id]) return false; delete l[id]; guarda(t, l); return true; }
// Ha ido a él
export function vaya(id) { const t = town(), l = (t.encargos && t.encargos.actos) || {}; if (!l[id] || l[id].f) return; guarda(t, { ...l, [id]: { ...l[id], f: 1 } }); }
