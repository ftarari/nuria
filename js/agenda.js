// Lo que cuenta la Agenda: qué hay hoy en el pueblo y dónde, qué hay un día cualquiera y qué fiestas vienen, con lo que hace falta tener construido.
// Solo lee: lo que toca cada día lo deciden temas/programa.js, fiestas.js y coro/encargo.js, y los actos que convoca ella están en actos.js.
// La pantalla está en agenda-pantalla.js.
import { byId, llamado, statusOf, ERMITA } from './pueblo-datos.js';
import { dayKey, cap, DIAS, MESES } from './util.js';
import { FIESTAS, deHoy, elegida, fiesta, verDe, lasQueVienen, enEseDia, granDe, granHoy } from './fiestas.js';
import { hoy, toca, hayPartido, esDomingo, numeroDeDia, PELIS_DE } from './temas/programa.js';
import { PELIS, FUNCIONES, EXPOS } from './temas/cartelera.js';
import { el } from './mision.js';
import * as Coro from './coro/encargo.js';
import { CLASES, delDia, estado, reloj, minuto } from './actos.js';

const en = (o) => (o.n ? `En «${o.n}»` : `En ${el(o.b)}`), donde = (t, b) => t.objs.findIndex((o) => o.b === b), DIA = 864e5;
const medianoche = (f) => new Date(f.getFullYear(), f.getMonth(), f.getDate()), dias = (a, b) => Math.round((medianoche(b) - medianoche(a)) / DIA);
export const corta = (f) => `${f.getDate()} de ${MESES[f.getMonth()]}`;
// «hoy», «mañana», «el domingo» o «el 5 de enero»
export function cuando(f, hoyEs = new Date()) { const n = dias(hoyEs, f); return n === 0 ? 'hoy' : n === 1 ? 'mañana' : n > 1 && n < 7 ? `el ${DIAS[f.getDay()]}` : `el ${corta(f)}`; }
export const faltan = (n) => (n <= 0 ? 'Hoy' : n === 1 ? 'Mañana' : `Faltan ${n} días`);

// ---------------- Lo recién hecho ----------------
// Cada día, una cosa de una tienda o de un bar de los que haya, de las que se pueden pedir allí (visitas/pedidos.js)
const RECIEN = {
  horno: ['Hogazas recién salidas del horno', 'Molletes tiernos', 'Tortas de aceite con ajonjolí'], churreria: ['Chocolate con churros', 'Churros recién hechos'], confiteria: ['Pestiños del día', 'Cajas de dulces surtidos'], bar: ['Tapa de tortilla recién hecha', 'Tostadas con aceite del pueblo'],
  abastos: ['Boquerones de esta mañana', 'Naranjas dulces, de zumo', 'Avío para el puchero'], mercado: ['Naranjas dulces, de zumo', 'Queso de cabra bien curado'], tienda: ['Queso de cabra bien curado', 'Aceite de la última molienda'], almazara: ['Pan con aceite de la última molienda'], bodega: ['Vino de la tierra y jamón'],
  restaurante: ['Jamón cortado al momento'], merceria: ['Ovillos de lana, para una bufanda'], libreria: ['Ha llegado una novela nueva'], convento: ['Dulces de almendra de las monjas'], estanco: ['El periódico, con su crucigrama'], azulejos: ['Azulejos pintados a mano'], pena: ['Café y tertulia bética'],
};
function recien(t, n) { const l = Object.keys(RECIEN).filter((b) => donde(t, b) >= 0); if (!l.length) return null; const b = l[n % l.length], q = RECIEN[b], k = donde(t, b); return { id: 'recien', ic: 'cesta', tit: q[Math.floor(n / l.length) % q.length], sub: `${en(t.objs[k])}. Acércate y pide`, va: { k } }; }

// ---------------- Hoy ----------------
// Una fila: { id, ic: su icono, cartel: lo que se pinta en pequeño, tit, sub, ya: si es ahora mismo, horas, va: adónde lleva «Ir», boton }
// va: { k } el edificio · { fiesta: 1 } · { coro: 1 } · { acto } · { ajustes: 1 }
export function deUnActo(t, a, f = new Date()) {
  const c = CLASES[a.k], es = estado(a, f), p = a.k === 'peli' && PELIS_DE(a.q), k = a.k === 'partido' ? donde(t, 'futbol') : a.k === 'peli' ? donde(t, a.s) : -1, plaza = a.k === 'verbena' || a.k === 'concierto', hay = plaza ? Coro.hayPlaza(t) : k >= 0;
  const sitio = plaza ? 'En la plaza' : k >= 0 ? en(t.objs[k]) : a.k === 'partido' ? 'En el campo' : 'En el cine';
  return { id: a.id, acto: a, ic: a.k, cartel: p ? { que: 'peli', x: p } : null, tit: p ? p.titulo : c.n, sub: `${es === 'ya' ? `Ahora, hasta las ${reloj(a.h + c.dura)}` : es === 'fue' ? `Fue a las ${reloj(a.h)}` : `A las ${reloj(a.h)}`} · ${sitio.toLowerCase()}`, suyo: true, ya: es === 'ya', es, va: es === 'ya' && hay ? { acto: a, k } : null };
}
export function hoyEn(t, f = new Date()) {
  const L = [], n = numeroDeDia(f), si = (b, fn) => { const k = donde(t, b); if (k >= 0) L.push(fn(k, en(t.objs[k]))); };
  const mios = delDia(dayKey(f), t).map((a) => deUnActo(t, a, f)), ayer = delDia(dayKey(new Date(f - DIA)), t).filter((a) => estado(a, f) === 'ya').map((a) => deUnActo(t, a, f)); L.push(...ayer, ...mios.filter((a) => a.es !== 'fue'));
  // La fiesta, si es una de las que conoce
  const que = String(deHoy(f) || '').split(':')[0], F = FIESTAS.find((x) => x.id === que), cal = fiesta(f), e = elegida();
  const G = granHoy(f), g = F && (e === 'auto' || e === cal) && granDe(que); if (G && !G.ya) L.push({ id: 'gran', ic: G.ic, tit: G.nombre, sub: `Hoy ${G.hora}, ${G.donde}`, gran: true, ...(G.falta ? { sub: FIESTAS.find((x) => x.id === G.id).sin, pide: FIESTAS.find((x) => x.id === G.id).pide } : {}) }); // sale hoy, pero más tarde
  if (g) L.push({ id: 'fiesta', ic: g.ic, tit: G ? g.nombre : g.sigue[0], sub: G ? `${g.ahora || 'Ahora'}, ${g.donde}` : g.sigue[1], ya: true, gran: true, va: { fiesta: 1 }, boton: g.verla });
  else if (F) { const q = lasQueVienen(f).find((x) => x.id === que && x.ya), ult = q && new Date(q.a - 1); L.push({ id: 'fiesta', ic: 'fiesta', tit: F.nombre, sub: (e === 'auto' || e === cal) && ult ? (dias(f, ult) ? `Hasta ${cuando(ult, f)}. ${F.que}` : F.que) : 'La has elegido tú en los ajustes del pueblo', va: { fiesta: 1 }, boton: verDe(deHoy(f)) }); }
  else if (cal && e === 'auto') { const x = FIESTAS.find((q) => q.id === cal); L.push({ id: 'fiesta', ic: 'fiesta', tit: x.nombre, sub: x.sin, pide: x.pide }); }
  else if (cal && e === 'no') L.push({ id: 'fiesta', ic: 'fiesta', tit: `Es ${FIESTAS.find((q) => q.id === cal).nombre}`, sub: 'El pueblo no la celebra: lo has elegido en sus ajustes', va: { ajustes: 1 }, boton: 'Cambiarlo' });
  if (Coro.enNavidad(f) && Coro.hayPlaza(t) && Coro.fase(t) !== 'busca') { const ya = Coro.enHora(f); L.push({ id: 'coro', ic: 'concierto', tit: Coro.nombre(t), sub: Coro.mudo() ? 'Elige qué canta y empieza' : `En la plaza. ${Coro.horario(f).dice}`, ya, horas: Coro.mudo() ? null : Coro.horario(f).horas, va: { coro: 1 }, boton: ya ? 'Ir' : Coro.mudo() ? 'Elegir' : 'Empezar' }); }
  if (hayPartido(f)) si('futbol', (k, d) => ({ id: 'partido', ic: 'partido', tit: 'Guadalcanal - Betis', sub: `${d}. ${esDomingo(f) ? 'Como todos los domingos' : 'Hoy hay partido'}`, va: { k } }));
  si('cine', (k, d) => { const p = hoy('peli'); return { id: 'cine', ic: 'peli', cartel: { que: 'peli', x: p }, tit: p.titulo, sub: `${d}. ${p.propia ? 'Sesión especial' : `De ${p.de}`}`, va: { k } }; });
  si('cineverano', (k, d) => { const p = hoy('verano'); return { id: 'verano', ic: 'peli', cartel: { que: 'peli', x: p }, tit: p.titulo, sub: `${d}, al aire libre`, va: { k } }; });
  si('teatro', (k, d) => { const p = hoy('funcion'); return { id: 'teatro', ic: 'teatro', cartel: { que: 'funcion', x: p }, tit: p.titulo, sub: `${d}. ${p.gen} de ${p.de}`, va: { k } }; });
  si('museo', (k, d) => { const p = hoy('expo'), q = new Date(f); q.setDate(q.getDate() + 6 - (n % 7)); return { id: 'museo', ic: 'museo', cartel: { que: 'expo', x: p }, tit: p.titulo, sub: `${d}. Hasta ${cuando(q, f)}`, va: { k } }; });
  si('pianobar', (k, d) => ({ id: 'piano', ic: 'concierto', tit: 'Música de piano', sub: `${d}. La que haya puesta, o la que tú pidas`, va: { k } }));
  const r = recien(t, n); if (r) L.push(r); return L;
}

// ---------------- Un día cualquiera ----------------
export function enElDia(t, d, f = new Date()) {
  if (dayKey(d) === dayKey(f)) return hoyEn(t, f); const L = delDia(dayKey(d), t).map((a) => deUnActo(t, a, f)), si = (b, fn) => { const k = donde(t, b); if (k >= 0) L.push(fn(en(t.objs[k]))); }, ayer = d < f; 
  for (const x of enEseDia(d)) if (x.gran) L.push(x.suDia ? { id: x.id, ic: x.gran.ic, tit: x.gran.nombre, sub: `${cap(x.gran.hora)}, ${x.gran.donde}`, gran: true } : { id: x.id, ic: x.gran.ic, tit: x.gran.sigue[0], sub: x.gran.sigue[1] }); else L.push({ id: x.id, ic: 'fiesta', tit: x.nombre, sub: dias(d, x.de) === 0 ? 'Empieza este día' : dias(d, new Date(x.a - 1)) === 0 ? 'Es el último día' : `Hasta el ${corta(new Date(x.a - 1))}` });
  if (ayer) return L; const m = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12);
  if (enEseDia(d).some((x) => x.id === 'navidad' || x.id === 'reyes') && Coro.hayPlaza(t) && Coro.conocida(t)) L.push({ id: 'coro', ic: 'concierto', tit: Coro.nombre(t), sub: `En la plaza, ${Coro.LAS_HORAS}` });
  if (esDomingo(d)) si('futbol', (s) => ({ id: 'partido', ic: 'partido', tit: 'Guadalcanal - Betis', sub: s }));
  si('cine', (s) => { const p = toca(PELIS, 'peli', 1, 0, m); return { id: 'cine', ic: 'peli', cartel: { que: 'peli', x: p }, tit: p.titulo, sub: s }; });
  si('cineverano', (s) => { const p = toca(PELIS, 'verano', 1, 4, m); return { id: 'verano', ic: 'peli', cartel: { que: 'peli', x: p }, tit: p.titulo, sub: s }; });
  si('teatro', (s) => { const p = toca(FUNCIONES, 'funcion', 1, 0, m); return { id: 'teatro', ic: 'teatro', cartel: { que: 'funcion', x: p }, tit: p.titulo, sub: `${s}. ${p.gen}` }; });
  si('museo', (s) => { const p = toca(EXPOS, 'expo', 7, 0, m); return { id: 'museo', ic: 'museo', cartel: { que: 'expo', x: p }, tit: p.titulo, sub: s }; }); return L;
}
// Las casillas de un mes, de lunes a domingo: { d: día o null, k: su clave, hoy, fue, fiesta: su id, gran: el gran acto de ese día, acto: cuántos ha convocado, partido }
export function mes(t, a, m, f = new Date()) {
  const n = new Date(a, m + 1, 0).getDate(), hueco = (new Date(a, m, 1).getDay() + 6) % 7, h0 = dayKey(f), campo = donde(t, 'futbol') >= 0;
  return [...Array(hueco).fill(null), ...Array.from({ length: n }, (_, i) => { const d = new Date(a, m, i + 1), k = dayKey(d), q = enEseDia(d); return { d, k, n: i + 1, hoy: k === h0, fue: k < h0, fiesta: q.length ? q[q.length - 1].id : null, gran: (q.find((x) => x.suDia) || { gran: { nombre: '' } }).gran.nombre, acto: delDia(k).length, partido: campo && d.getDay() === 0 }; })];
}

// ---------------- Próximamente ----------------
const DEL = { iglesia: 'una iglesia', [ERMITA]: 'la ermita' };
// Cada fiesta con lo que falta y lo que pide: { id, nombre, ya, n: días que faltan, fechas, que, pide: { id, n, hay, puede: si ya se puede construir } }
export function proximas(t, f = new Date()) {
  return lasQueVienen(f).map((x) => { const u = new Date(x.a - 1), mismo = x.de.getMonth() === u.getMonth(), que = x.gran ? `${cap(DIAS[x.dia.getDay()])} ${corta(x.dia)}, ${x.gran.hora}` : `Del ${mismo ? x.de.getDate() : corta(x.de)} al ${corta(u)}`;
    return { id: x.id, nombre: x.gran ? x.gran.nombre : x.nombre, gran: x.gran && x.gran.ic, ya: x.ya, n: dias(f, x.de), anyo: x.de.getFullYear(), fechas: que, que: x.que, pide: x.pide && { id: x.pide, n: DEL[x.pide], hay: !x.falta, puede: statusOf(byId[x.pide], t).ok } }; });
}

// ---------------- Convocar ----------------
// Lo que le falta al pueblo para convocar eso: { id: el edificio, txt }, o null si no falta nada
export function leFalta(t, k) {
  if (k === 'partido') return donde(t, 'futbol') < 0 ? { id: 'futbol', txt: 'Para que haya partido hace falta el campo de fútbol.' } : null;
  if (k === 'peli') return cines(t).length ? null : { id: 'cine', txt: 'Para echar una película hace falta un cine, de los de sala o de verano.' };
  return Coro.hayPlaza(t) ? null : { id: 'plaza', txt: k === 'verbena' ? 'Para la verbena hace falta una plaza donde quepa el tablao.' : 'Para el concierto hace falta una plaza donde quepa el coro.' };
}
export const cines = (t) => ['cine', 'cineverano'].filter((b) => donde(t, b) >= 0).map((b) => ({ s: b, n: llamado(t.objs[donde(t, b)]) }));
// Las horas que se proponen para ese día: { h, t: '21:00', no: por qué no puede ser }
export function lasHoras(k, d, f = new Date()) { const hoyEs = dayKey(f) === d, m = minuto(f); return [...CLASES[k].horas].sort((a, b) => a - b).map((h) => ({ h, t: reloj(h), no: hoyEs && h <= m })); }
export const enPalabras = (a, f = new Date()) => `${cuando(a.de, f)}, a las ${reloj(a.h)}`;
