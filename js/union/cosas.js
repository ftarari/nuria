// Las fotos, la música y las partituras de los dispositivos unidos: lo que se añade en uno llega a los demás. El progreso va aparte
// (union.js); esto usa su misma llave. Todo va cifrado, y a la nube no se le dice qué es.
//
// En la nube hay un índice (indice.js), en una caja con número, como la del progreso, y los trozos de lo que contienen (trozos.js).
// Cada vuelta: se lee el índice, se junta con lo de aquí, se guarda si ha cambiado, y se baja lo que falta y se sube lo que les falta a
// los demás, por tandas. Se puede cortar en cualquier momento: al volver se sigue por el trozo en que se quedó.
//
// Añadir algo que llega no molesta a nadie; quitar o cambiar, sí: eso espera a una pantalla tranquila, como el progreso.
import { get, set } from '../store.js';
import { VERSION } from '../version.js';
import { marca, direccion } from '../juntos/red.js';
import { pasan, alTocar } from './avisos.js';
import { igual } from './mezcla.js';
import { creaBase } from './bd.js';
import * as caja from './caja.js';
import * as T from './trozos.js';
import * as I from './indice.js';
import * as estantes from './estantes.js';
import { queAparato } from '../util.js';

const lo = () => get('cosas', {}), pon = (x) => { const v = { ...lo(), ...x }; for (const k in v) if (v[k] === undefined) delete v[k]; set('cosas', v); };
const llave = () => { const u = get('union', null); return u && !u.nuevo ? u.s : ''; };
const B = creaBase('nuria-cosas', ['una', 'trozos']); // una: { base: { s: de qué caja, m: { id: { f, u } } } }   trozos: lo que se ha bajado de una cosa que aún no está entera
const TANDA = 30e6, MUCHAS = 40; // lo que se pasa antes de volver a apuntarlo en el índice
const AL_MES = 4.5e9; // bytes que recibe cada dispositivo, como mucho: el plan gratuito da 10 GB para todos

let casa = { calma: () => true, suave: () => false, refresca: () => {} }; // lo pone main.js
let mem = null; // el índice, como está en la nube: { s, n, j }
let base = null, aqui = null, seran = new Set(), sucio = true, leido = 0; // lo de este dispositivo, y si hay que volver a mirarlo
let quedan = false; // hay algo que cambiar aquí cuando se pueda
let sinGuardar = false; // base ha cambiado
let subidas = {}, rotas = {}; const malas = new Set(); // malas: no se han podido leer aquí
let que = '', va = null, datos = false; // cómo ha ido; { que: 'baja' | 'sube', hechas, total }; se ha dicho que se use la conexión del móvil
const oyen = new Set(), di = () => oyen.forEach((f) => f());
export const alCambiar = (f) => { oyen.add(f); return () => oyen.delete(f); };
const mal = (q) => Object.assign(new Error(q), { que: q });

const poco = () => { const r = navigator.connection || {}; return !datos && (!!r.saveData || r.type === 'cellular'); };
const mes = () => new Date().toISOString().slice(0, 7), bajado = () => (lo().mes === mes() ? lo().bajado || 0 : 0);
const mucho = () => bajado() > AL_MES;

// ---------------- El índice ----------------
async function indice(s) {
  const n = await caja.numero(s, 'indice'); if (mem && mem.s === s && mem.n === n) return mem;
  const r = n ? await caja.lee(s, 'indice') : null; if (r && r.c.f > I.FORMATO) throw mal('vieja');
  return (mem = { s, n: r ? r.n : 0, j: r ? r.c : null });
}
async function leeBase(s) {
  const { id } = await caja.llaves(s); if (base && base.s === id) return;
  const x = await B.lee('una', 'base').catch(() => null); base = x && x.s === id ? x : { s: id, m: {} };
}
async function miraAqui() { if (!sucio && aqui && Date.now() - leido < 6e5) return; sucio = false; aqui = await estantes.mira(); leido = Date.now(); }

// Junta el índice con lo de aquí y lo guarda. Devuelve false si se ha dejado de unir entre medias
async function cuadra(empiezo = {}, limpias = []) {
  for (let i = 0; i < 8; i++) {
    const s = llave(); if (!s || !pasan()) return false;
    const m = await indice(s); await leeBase(s); await miraAqui();
    const quitadas = get('quitadas', {}), huellas = {}; if (aqui.p) for (const id of aqui.p.keys()) if (!(m.j && m.j.c[id])) huellas[id] = await estantes.firma(id);
    if (llave() !== s || !pasan()) return false;
    const r = I.cuadra({ nube: m.j, aqui, base: base.m, quitadas, yo: marca(), nombre: queAparato(), version: VERSION, ahora: Date.now(), subidas, empiezo, rotas, limpias, huellas });
    if (r.cambia) {
      try { await caja.pon(s, m.n + 1, r.j, false, 'indice'); } catch (e) { mem = null; if (e.que === 'no') continue; throw e; }
      mem = { s, n: m.n + 1, j: r.j };
    }
    subidas = {}; rotas = {}; seran = r.seran;
    // Lo quitado ya consta, si se ha podido mirar esa clase
    const c = r.j.c, ya = get('quitadas', {}), quedanQ = {}; for (const id in ya) if (ya[id] !== quitadas[id] || (c[id] && !c[id].x && !aqui[c[id].k])) quedanQ[id] = ya[id];
    if (!igual(ya, quedanQ)) set('quitadas', quedanQ);
    await haz(r.hacer, c); await apunta(c); return true;
  }
  throw mal('red'); // los demás no paran de guardar
}
// Lo que hay que cambiar aquí porque ha cambiado en otro
async function haz(l, c) {
  quedan = false; const tocadas = new Set();
  while (l.length) {
    if (!casa.calma()) { quedan = true; break; }
    const o = l.shift(), ids = [o.id]; if (o.que === 'quita') while (l.length && l[0].que === 'quita' && l[0].k === o.k) ids.push(l.shift().id);
    try {
      if (o.que === 'quita') await estantes.quita(o.k, ids); else if (o.que === 'cambia') await estantes.cambia(o.k, o.id, o.por, c[o.por].f, aqui); else await estantes.ponFicha(o.k, o.id, o.f);
    } catch (e) { console.warn('dispositivos', o.que, o.id, e); if (e.name === 'QuotaExceededError') throw mal('sitio'); continue; }
    tocadas.add(o.k); sucio = true;
    sinGuardar = true; for (const id of ids) if (o.que === 'pon' || o.que === 'ficha') base.m[id] = { f: o.f, u: c[id].u }; else delete base.m[id];
  }
  if (tocadas.size) { await miraAqui(); seran = new Set(l.filter((o) => o.que === 'cambia').map((o) => o.por)); casa.refresca(tocadas); }
}
// Cómo queda todo, para saber la próxima vez qué ha cambiado aquí
async function apunta(c) {
  const m = {}, pones = (id, f) => { const e = c[id]; if (e && !e.x && igual(f, e.f)) m[id] = { f: e.f, u: e.u }; else if (base.m[id]) m[id] = base.m[id]; };
  for (const k in aqui) { if (aqui[k]) for (const [id, f] of aqui[k]) pones(k === 't' ? I.idLetra(id) : id, f); else for (const id in base.m) if (c[id] && c[id].k === k) m[id] = base.m[id]; }
  if (!sinGuardar && igual(m, base.m)) return;
  base = { s: base.s, m }; sinGuardar = false; await B.cambia('una', (s) => s.put(base, 'base')).catch((e) => console.warn('dispositivos', e));
}

// ---------------- Los trozos ----------------
let obrero = null, serie = 0; const esperan = new Map();
const sinObrero = () => { if (obrero) obrero.terminate(); obrero = false; for (const { que: q, x, ok, no } of esperan.values()) T[q](x).then(ok, no); esperan.clear(); };
function pide(q, x) {
  if (obrero === null) try {
    obrero = new Worker(new URL('./trozos-obrero.js', import.meta.url), { type: 'module' }); obrero.onerror = sinObrero; obrero.onmessageerror = sinObrero;
    obrero.onmessage = ({ data: d }) => { const p = esperan.get(d.n); if (!p) return; esperan.delete(d.n); if (d.mal) p.no(Object.assign(new Error(d.dice), { que: d.mal })); else p.ok(d.r); };
  } catch (e) { obrero = false; }
  if (!obrero) return T[q](x);
  return new Promise((ok, no) => { const n = ++serie; esperan.set(n, { que: q, x, ok, no }); obrero.postMessage({ n, que: q, x }); });
}
const duerme = (ms) => new Promise((ok) => setTimeout(ok, ms));
async function trozo(q, v, i, blob) {
  const s = llave(); if (!s || !pasan()) throw mal('fuera');
  const { ruta, sello, clave } = await caja.sitio(s, v, i), x = { url: direccion(ruta), clave, sello, blob };
  for (let k = 0; ; k++) try { return await pide(q, x); } catch (e) { if (e.que !== 'red' || k > 1 || navigator.onLine === false) throw e; await duerme(k ? 5000 : 1500); }
}
// Varios a la vez, menos con el pueblo o un juego abiertos. Si uno falla, no se empieza ninguno más
async function aLaVez(l, f) {
  let i = 0, fallo = null; const uno = async () => { while (i < l.length && !fallo) { const x = l[i++]; try { await f(x); } catch (e) { fallo = fallo || e; } if (casa.suave()) await duerme(300); } };
  await Promise.all(Array.from({ length: casa.suave() ? 1 : 4 }, uno)); if (fallo) throw fallo;
}
const tanda = (l, id = (x) => x) => { const t = []; let n = 0; for (const x of l) { const p = I.pesa(mem.j.c[id(x)]); if (t.length && (n + p > TANDA || t.length >= MUCHAS)) break; t.push(x); n += p; } return t; };

const HUECO = 40e6; // lo que se deja libre
let lleno = false; // no cabe algo de lo que falta
const sitioLibre = async () => { try { const e = await navigator.storage.estimate(); return e.quota - e.usage; } catch (e) { return Infinity; } };
async function baja(ids) {
  const libre = await sitioLibre(), ya = new Set(await B.claves('trozos')), tocadas = new Set(), l = []; let n = 0;
  for (const id of ids) {
    const e = mem.j.c[id], m = I.pesa(e) * (e.n > 1 ? 2 : 1); if (n + m + HUECO > libre) { lleno = true; continue; } n += m;
    const x = { id, e, faltan: e.n, partes: [] }; for (let i = 0; i < e.n; i++) l.push({ x, i });
  }
  const entera = async (x) => {
    const { id, e } = x, blobs = []; for (let i = 0; i < e.n; i++) blobs.push(x.partes[i] || await B.lee('trozos', `${e.v}/${i}`));
    const todo = new Blob(blobs); if (todo.size !== I.pesa(e)) { rotas[id] = e.v; } else {
      const partes = []; let de = 0; for (const [tam, tipo] of e.p) { partes.push(todo.slice(de, de + tam, tipo)); de += tam; }
      const ahora = mem.j.c[id]; if (ahora && !ahora.x) {
        try { await estantes.mete(e.k, id, ahora.f, partes); } catch (x) { if (x.name === 'QuotaExceededError') throw x; console.warn('dispositivos', id, x); malas.add(id); return; }
        base.m[id] = { f: ahora.f, u: ahora.u }; sinGuardar = sucio = true; tocadas.add(e.k);
      }
    }
    if (e.n > 1) await B.cambia('trozos', (s) => { for (let i = 0; i < e.n; i++) s.delete(`${e.v}/${i}`); });
    va.hechas++; di();
  };
  try {
    await aLaVez(l, async ({ x, i }) => {
      const k = `${x.e.v}/${i}`; if (rotas[x.id]) return;
      if (!ya.has(k)) {
        const b = await trozo('trae', x.e.v, i).catch((e) => { if (e.que === 'red' || e.que === 'fuera') throw e; return null; });
        if (!b) { rotas[x.id] = x.e.v; return; } // no está, o no se entiende: que se suba otra vez
        pon({ mes: mes(), bajado: bajado() + Math.round(b.byteLength * 1.34) });
        const bl = new Blob([b]); if (x.e.n > 1) await B.cambia('trozos', (s) => s.put(bl, k)); else x.partes[i] = bl;
      }
      if (!--x.faltan) await entera(x);
    });
  } catch (e) { if (!e || e.name !== 'QuotaExceededError') throw e; lleno = true; } finally { if (tocadas.size) casa.refresca(tocadas); }
}

async function sube(l) {
  const listas = {}, empiezo = {};
  for (const [id, s] of l) {
    const e = mem.j.c[id]; let partes; try { partes = await estantes.saca(e.k, id); } catch (x) { console.warn('dispositivos', id, x); malas.add(id); continue; }
    const p = partes.map((b) => [b.size, b.type]), n = Math.ceil(p.reduce((a, [x]) => a + x, 0) / T.TROZO), sigue = e.b && e.b.a === marca() && e.b.n === n && e.b.s === s, v = sigue ? e.b.v : caja.marcaNueva();
    empiezo[id] = { v, n, s }; listas[id] = { v, n, s, p, sigue, faltan: n, todo: new Blob(partes) };
  }
  if (!Object.keys(empiezo).length || !await cuadra(empiezo)) return;
  const t = []; for (const id in listas) { const e = mem.j.c[id], x = listas[id]; if (e && !e.x && e.b && e.b.v === x.v) for (let i = 0; i < x.n; i++) t.push({ id, x, i }); }
  await aLaVez(t, async ({ id, x, i }) => {
    if (!x.sigue || !await trozo('esta', x.v, i)) await trozo('manda', x.v, i, x.todo.slice(i * T.TROZO, (i + 1) * T.TROZO));
    if (!--x.faltan) { subidas[id] = { v: x.v, n: x.n, s: x.s, p: x.p }; va.hechas++; di(); }
  });
}
// Lo que sobra en la nube. Primero se quita del índice y después se borra: así nadie empieza a bajarlo
async function limpia() {
  const l = mem.j.z.slice(0, 200), t = l.flatMap(([v, n]) => Array.from({ length: n }, (_, i) => [v, i]));
  await aLaVez(t, ([v, i]) => trozo('tira', v, i)); await cuadra({}, l.map(([v]) => v));
}

// ---------------- Las vueltas ----------------
const toca = () => { const p = I.plan(mem.j, { yo: marca(), aqui, seran, poco: poco(), mucho: mucho(), ahora: Date.now() }); return { baja: p.baja.filter((id) => !malas.has(id)), sube: p.sube.filter(([id]) => !malas.has(id)) }; };
async function vueltas() {
  let bien = await cuadra(); const visto = { baja: 0, sube: 0 }; lleno = false;
  while (bien) {
    const p = toca(); if (lleno) p.baja = [];
    if (p.baja.length) { va = { que: 'baja', hechas: visto.baja, total: visto.baja + p.baja.length }; di(); const t = tanda(p.baja); await baja(t); visto.baja = va.hechas; } else if (p.sube.length) { va = { que: 'sube', hechas: visto.sube, total: visto.sube + p.sube.length }; di(); await sube(tanda(p.sube, ([id]) => id)); visto.sube = va.hechas; } else if (mem.j.z.length) { await limpia(); continue; } else break;
    bien = await cuadra();
  }
  // Lo que se bajó a medias de algo que ya no está
  if (bien && !lleno) { const v = new Set(Object.values(mem.j.c).map((e) => e.v)), l = (await B.claves('trozos').catch(() => [])).filter((k) => !v.has(k.split('/')[0])); if (l.length) await B.cambia('trozos', (s) => l.forEach((k) => s.delete(k))); }
  return lleno ? 'sitio' : '';
}
let corre = null, otra = false, intento = 0;
// Se pone al día. Si ya se está en ello, al acabar se vuelve a mirar
export function ponAlDia() {
  if (!pasan() || !llave()) return Promise.resolve('');
  if (corre) { otra = true; return corre; }
  intento = Date.now();
  const f = () => vueltas().then((x) => x, (e) => { if (!['red', 'vieja', 'grande', 'sitio', 'fuera'].includes(e.que)) console.warn('dispositivos', e); return e.que === 'fuera' ? '' : e.que || 'mal'; });
  corre = (navigator.locks ? navigator.locks.request('nuria-cosas', { ifAvailable: true }, (l) => (l ? f() : '')) : f()).then((x) => { que = x; corre = null; va = null; di(); if (otra) { otra = false; if (!x) return ponAlDia(); } return x; });
  di(); return corre;
}
// ¿Merece la pena una vuelta entera? Preguntar por el número cuesta muy poco
export async function asoma() {
  if (corre || !pasan() || !llave() || (['vieja', 'grande', 'mal', 'sitio'].includes(que) && !sucio && Date.now() - intento < 3e5)) return;
  if (sucio || !mem || que || mem.s !== llave()) { ponAlDia(); return; }
  if (quedan && casa.calma()) { ponAlDia(); return; }
  const p = toca(); if (p.baja.length || p.sube.length || Date.now() - leido > 6e5) { ponAlDia(); return; }
  const n = await caja.numero(mem.s, 'indice').catch(() => null); if (n != null && mem && n !== mem.n) ponAlDia();
}
export const llega = () => { if (quedan) asoma(); };

// h: { calma(): se puede quitar o cambiar algo, suave(): hay algo delante que no debe ir a tirones, refresca(clases) }
let puesto = false;
export function inicia(h) {
  casa = h; if (puesto) { ponAlDia(); return; } puesto = true; let t = 0;
  alTocar(() => { sucio = true; clearTimeout(t); t = setTimeout(ponAlDia, 2500); });
  setInterval(() => { if (!document.hidden) asoma(); }, 45000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) asoma(); });
  window.addEventListener('online', () => ponAlDia());
  if (navigator.connection && navigator.connection.addEventListener) navigator.connection.addEventListener('change', () => { datos = false; asoma(); });
  setTimeout(ponAlDia, 3000);
}

// ---------------- Para la pantalla ----------------
// { si: pasan, que: cómo ha ido, va, poco: se espera a la wifi, mucho, hay: lo de cuenta() en indice.js, o null, nombres: { dispositivo: nombre }, otros: cuántos más }
export function como() {
  const j = mem && mem.s === llave() ? mem.j : null, yo = marca();
  return { si: pasan(), que, va, poco: poco(), mucho: mucho(), hay: j && aqui ? I.cuenta(j, { yo, aqui, seran }) : null, nombres: j ? Object.fromEntries(Object.entries(j.q).map(([a, x]) => [a, x.n])) : {}, otros: j ? Object.keys(j.q).filter((a) => a !== yo).length : 0 };
}
export function conDatos() { datos = true; ponAlDia(); }
export async function enciende(si) {
  if (si) { pon({ no: undefined }); sucio = true; await ponAlDia(); return; }
  const s = llave(); pon({ no: 1 }); await sal(s); di();
}
// Este deja de pasar y de recibir. Nada se borra aquí ni en los demás; si era el último, se vacía la nube
export async function sal(s) {
  if (corre) await corre.catch(() => {}); if (!s) return;
  try {
    for (let i = 0; i < 5; i++) {
      const r = await caja.lee(s, 'indice'); if (!r || r.c.f > I.FORMATO || !r.c.q[marca()]) break;
      const j = r.c; delete j.q[marca()]; for (const id in j.c) if (j.c[id].y) j.c[id].y = j.c[id].y.filter((a) => a !== marca());
      if (Object.keys(j.q).length) { try { await caja.pon(s, r.n + 1, j, false, 'indice'); break; } catch (e) { if (e.que === 'no') continue; throw e; } }
      for (const e of [...Object.values(j.c), ...j.z.map(([v, n]) => ({ v, n, s: 1 }))]) for (const x of [e.s ? e : null, e.b]) if (x) for (let k = 0; k < x.n; k++) { const { ruta } = await caja.sitio(s, x.v, k); await T.tira({ url: direccion(ruta) }); }
      await caja.borra(s, 'indice'); break;
    }
  } catch (e) { /* sin conexión: los demás dejan de contar con este al cabo de unos días */ }
  mem = null; que = '';
}
