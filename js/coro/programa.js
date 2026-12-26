// El programa del coro: qué canta y en qué orden, en el concierto (js/coro/concierto.js) y por su cuenta, a sus horas (js/coro/ronda.js).
// Entra todo lo que haya: delante lo de Nuria (sus partituras y sus grabaciones) y detrás lo que trae la app. Ella quita lo que no quiera, lo
// vuelve a poner y cambia el orden. Va en «concierto», con lo demás que se recuerda de él; no pasa de un dispositivo a otro:
//   fuera: { 'v:noche': 1 }, lo quitado · orden: ['p:…', 'g:…', 'v:…'], si se ha cambiado · nada: 1, si no queda nada, y soloV: 1, si solo queda lo de Navidad (Coro.mudo(), en encargo.js) · va: la última que cantó a sus horas
import { get, set } from '../store.js';
import { cancion } from '../karaoke/canciones.js';
import { REPERTORIO } from './partitura.js';
import * as Suyas from './suyas.js';
import { enNavidad } from './encargo.js';

const lo = () => get('concierto', {}), pon = (x) => set('concierto', { ...lo(), ...x });
export const clave = (p) => `${p.clase}:${p.id}`;
const deNavidad = (p) => p.clase === 'v' || (!p.suya && /Navidad/.test(p.de || '')), fueraDeEpoca = (p) => deNavidad(p) && !enNavidad(); // los villancicos y el Oratorio de Navidad, solo por esas fechas: el resto del año no salen, pero conservan su sitio
const VILLANCICOS = REPERTORIO.map((id) => ({ clase: 'v', id, titulo: cancion(id).titulo, de: cancion(id).de }));

async function todas() {
  const [P, G] = await Promise.all([Suyas.partituras().catch(() => []), Suyas.grabaciones().catch(() => [])]), hojas = P.map((p) => ({ clase: 'p', ...p }));
  const l = [...hojas.filter((p) => p.suya), ...G.map((g) => ({ clase: 'g', suya: true, ...g })), ...VILLANCICOS, ...hojas.filter((p) => !p.suya)], { orden } = lo(); if (!orden) return l;
  // Con el orden cambiado, lo suyo que haya llegado después va delante, y lo de la app, al final
  const n = new Map(orden.map((k, i) => [k, i])), sitio = (p) => n.get(clave(p)) ?? (p.suya ? -1 : n.size); return l.sort((a, b) => sitio(a) - sitio(b));
}
// { dentro, fuera }: lo que se canta y lo que se ha quitado, en su orden. De cada una, { clase: 'v' (villancico), 'p' (partitura) o 'g' (grabación), id, titulo, de, dur, suya }
export async function programa() {
  const l = await todas(), { fuera = {}, nada, soloV } = lo(), dentro = l.filter((p) => !fuera[clave(p)]), v = dentro.length > 0 && dentro.every(deNavidad); if (!nada !== dentro.length > 0 || !!soloV !== v) pon({ nada: dentro.length ? 0 : 1, soloV: v ? 1 : 0 });
  const toca = (p) => !fueraDeEpoca(p); return { dentro: dentro.filter(toca), fuera: l.filter((p) => fuera[clave(p)] && toca(p)) };
}
// Lo que canta el coro por su cuenta empieza otra vez por el principio cuando se cambia algo
export function quita(l) { const fuera = { ...lo().fuera }; for (const p of l) fuera[clave(p)] = 1; pon({ fuera, va: '' }); }
export function devuelve(l) { const fuera = { ...lo().fuera }; for (const p of l) delete fuera[clave(p)]; pon({ fuera, va: '' }); }
// dentro: lo que se canta, en el orden nuevo. Lo quitado se queda en su puesto, por si vuelve
export async function ordena(dentro) { const { fuera = {} } = lo(), nuevo = dentro.map(clave), orden = (await todas()).map((p) => (fuera[clave(p)] || fueraDeEpoca(p) ? clave(p) : nuevo.shift())).filter(Boolean); pon({ orden, va: '' }); }
export const cambiado = () => !!lo().orden;
export function comoAlPrincipio() { pon({ orden: null, va: '' }); }
export const ultima = () => lo().va || '', apunta = (p) => pon({ va: clave(p) });
