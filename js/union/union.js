// Los aparatos unidos: lo que se hace en uno sale en los demás. En la nube hay una sola caja con todo el progreso (caja.js); cada
// aparato lee lo que han hecho los otros, lo junta con lo suyo (mezcla.js) y guarda el resultado.
//
// Para juntar sin perder ni contar dos veces hay que saber cómo estaba todo la última vez que este aparato y la nube eran iguales (la
// base). Cada vez que se guarda en la nube, lo guardado lleva una marca nueva (u) y dice cuál es la última que llegó de cada aparato
// (de): así, si se corta la conexión y no se sabe si algo llegó, se ve al leer. Sin base, no se suma: se queda la cuenta mayor.
//
// Lo de los demás solo se pone en las pantallas tranquilas (las de las pestañas): nunca en medio de un juego ni con el pueblo abierto.
// Lo de aquí se puede mandar en cualquier momento.
//
// Se queda en el aparato: «Lo mío» (fotos, canciones y las partidas a medias con ellas), los ajustes que dependen de la pantalla o del
// altavoz (DE_CADA_UNO), las jugadas sin enviar de las partidas a distancia y todo lo que no va en la copia de seguridad.
//
// En nuria.union: { s: la llave, n: por qué número va la caja, b: marca de la base, y: última de este aparato que llegó, e: las que se
//   han mandado sin saber si llegaron, q: los aparatos, h: última vez al día, nuevo: aún no se ha juntado nunca, vieja: versión que hace falta }
// En nuria.unionAntes, lo mismo al separarlo: si se vuelve a unir a la misma caja, se junta con aquella base y no se pierde ni se dobla nada
import { get, set, del, BACKUP_KEYS, alFormato, exportProgress, importProgress } from '../store.js';
import { normalize } from '../pueblo-datos.js';
import { nueva } from '../casa-datos.js';
import { VERSION } from '../version.js';
import { marca } from '../juntos/red.js';
import { mezcla, igual, DE_CADA_UNO, DE_CADA_ATRIL } from './mezcla.js';
import * as caja from './caja.js';
import * as bd from './bd.js';

const FORMATO = 1;
const lo = () => get('union', null), pon = (x) => { const st = { ...lo(), ...x }; for (const k in st) if (st[k] === undefined) delete st[k]; return set('union', st); };
export const unido = () => !!lo();
const aparato = () => { const a = get('aparato', ''); if (a) return marca(a); set('aparato', marca()); return marca(); };
// Qué aparato es, para los nombres: por cómo se toca y lo que mide
export const queAparato = () => (!matchMedia('(pointer:coarse)').matches ? 'Ordenador' : Math.min(screen.width, screen.height) >= 600 ? 'Tableta' : 'Móvil');

// ---------------- Lo que viaja ----------------
const DE_LO_MIO = /mio-[fc]-/, conLoMio = (p) => DE_LO_MIO.test(JSON.stringify((p && p.opts) || null));
const repasa = (t) => normalize(t) || t;
function limpio(d) {
  const x = {}; for (const k of BACKUP_KEYS) if (d[k] !== undefined) x[k] = d[k];
  if (x.settings) { x.settings = { ...x.settings }; for (const k of DE_CADA_UNO) delete x.settings[k]; }
  if (x.solfeo) { x.solfeo = { ...x.solfeo }; for (const k of DE_CADA_ATRIL) delete x.solfeo[k]; }
  if (x.recent) x.recent = x.recent.filter(([id]) => !DE_LO_MIO.test(id));
  if (x.juntos) x.juntos = { ...x.juntos, l: (x.juntos.l || []).map(({ cola, ...f }) => f) };
  if (x.pueblo) x.pueblo = repasa(x.pueblo); if (x.pueblos) x.pueblos = x.pueblos.map(repasa);
  return x;
}
// Lo de este aparato, listo para mandar. Una partida a medias con fotos o canciones propias no viaja, y en su sitio va la que hubiera
// en la nube: si no, parecería que se ha borrado
function saca(base) {
  const x = limpio(exportProgress().data), g = x.clasicos && x.clasicos.save, suyas = (base && base.clasicos && base.clasicos.save) || {};
  if (g) for (const id of Object.keys(g)) if (conLoMio(g[id])) { if (suyas[id]) g[id] = suyas[id]; else delete g[id]; }
  return x;
}
const leido = (d) => limpio(alFormato(JSON.parse(JSON.stringify(d))));

// Pone lo juntado y devuelve qué ha cambiado. Todo o nada: si no cabe, se deja como estaba
function aplica(data) {
  const aqui = exportProgress().data, x = { ...data };
  if (x.settings || aqui.settings) { x.settings = { ...x.settings }; for (const k of DE_CADA_UNO) if (aqui.settings && k in aqui.settings) x.settings[k] = aqui.settings[k]; }
  if (x.solfeo && aqui.solfeo) { x.solfeo = { ...x.solfeo }; for (const k of DE_CADA_ATRIL) if (k in aqui.solfeo) x.solfeo[k] = aqui.solfeo[k]; }
  const mias = (aqui.recent || []).filter(([id]) => DE_LO_MIO.test(id)); if (mias.length) x.recent = [...(x.recent || []), ...mias].sort((a, b) => a[1] - b[1]).slice(-600);
  const colas = ((aqui.juntos && aqui.juntos.l) || []).filter((f) => f.cola && f.cola.length); if (colas.length) x.juntos = { ...x.juntos, l: ((x.juntos && x.juntos.l) || []).map((f) => { const c = colas.find((y) => y.codigo === f.codigo); return c ? { ...f, cola: c.cola } : f; }) };
  for (const [id, p] of Object.entries((aqui.clasicos && aqui.clasicos.save) || {})) if (conLoMio(p)) x.clasicos = { ...x.clasicos, save: { ...(x.clasicos || {}).save, [id]: p } };
  const cambia = BACKUP_KEYS.filter((k) => !igual(x[k], aqui[k])), deja = (d, l) => l.map((k) => (d[k] === undefined ? (del(k), true) : set(k, d[k]))).every(Boolean);
  if (!deja(x, cambia)) { deja(aqui, cambia); throw Object.assign(new Error('no cabe'), { que: 'sitio' }); }
  if (cambia.includes('pueblo') && (aqui.pueblo || {}).id !== (x.pueblo || {}).id) del('puebloFoto'); // la foto de Inicio era de otro pueblo
  return cambia;
}

// Lo que se ha hecho en total: al unirse, en lo que no puede haber dos (el pueblo abierto, los colores) manda quien tenga más
const peso = (d) => [d.pueblo, ...(d.pueblos || [])].reduce((a, t) => a + (t ? (t.total || 0) + (t.objs || []).length : 0), 0) + Object.values(d.days || {}).reduce((a, x) => a + 5 * (x.n || 0), 0);
// «Guadalcanal (tableta)»: el pueblo que se guarda aparte lleva el nombre del aparato de donde viene
const LARGO = 24; // el de los nombres de los pueblos (pueblo-datos.js)
const nombra = (otro) => (t, usados, mio) => { const de = mio ? queAparato() : otro; for (let i = 1; ; i++) { const fin = ` (${de.toLowerCase()}${i > 1 ? ' ' + i : ''})`, n = String(t.name || 'Pueblo').slice(0, LARGO - fin.length).trim() + fin; if (!usados.includes(n)) return n; } };
const mayor = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };

// ---------------- Al día ----------------
let casa = { calma: () => true, refresca: () => {}, dobles: () => {}, vuelve: () => {}, otra: () => {} }; // lo pone main.js
let uniendo = null; // mientras se une, con su hoja delante: lo que habría que enseñar al acabar
let hay = false; // se sabe que hay algo nuevo en la nube y no se ha podido poner todavía
let mirado = 0, intento = 0; // cuándo se preguntó a la nube por última vez, con respuesta y sin contarla
let que = ''; // cómo ha ido: '' bien · 'red' · 'vieja' · 'grande' · 'sitio' · 'mal'
let memoria = null; // la base, para no leerla cada vez: { u, data, de, dob }
const oyen = new Set();
const di = () => oyen.forEach((f) => f());
export const alCambiar = (f) => { oyen.add(f); return () => oyen.delete(f); };
export const como = () => { const st = lo() || {}; return { q: st.q || [], yo: aparato(), h: st.h || 0, que: st.vieja ? 'vieja' : que, vieja: st.vieja, nuevo: !!st.nuevo, ocupado: !!corre }; };

const baseDe = async (k) => { if (!k) return null; if (memoria && memoria.u === k) return memoria; const x = await bd.estado(k); return x && x.data ? { ...x, u: k } : null; };

// Lee lo de la nube y lo junta con lo de aquí. false: no es buen momento
async function baja() {
  const antes = lo(), r = await caja.lee(antes.s);
  if (!r) { pon({ n: 0 }); return true; } // alguien ha vaciado la base: se vuelve a guardar lo de aquí
  const c = r.c, yo = aparato();
  if (c.f > FORMATO || mayor(c.v, VERSION)) { pon({ vieja: c.v }); throw Object.assign(new Error('versión'), { que: 'vieja' }); }
  // ¿Qué fue lo último mío que tiene? Lo que se sabía, algo que se mandó sin tener respuesta, o algo que aquí ya no consta (se cerró la
  // app antes de apuntarlo): en ese caso, lo de aquí se ha quedado atrás y no sirve ninguna base
  const u = (c.de || {})[yo], k = u == null || u === antes.y ? antes.b : (antes.e || []).includes(u) ? u : null;
  const b = await baseDe(k), base = b && leido(b.data), suyo = leido(c.data), dob = c.dob || [];
  await bd.ponEstado(c.u, { data: c.data, de: c.de, dob });
  if (!uniendo && !casa.calma()) { hay = true; return false; }
  const l = await bd.copias(); if (antes.nuevo || !l.length || Date.now() - l[0].t > 20 * 36e5) await bd.copia(antes.nuevo ? 'unir' : 'juntar', exportProgress().data).catch(() => {});
  // Desde aquí, de un tirón: nada puede cambiar entre leer lo de este aparato y dejarlo junto
  const st = lo(); if (!st || st.s !== antes.s) return false;
  if (!uniendo && !casa.calma()) { hay = true; return false; }
  const mio = saca(base), quien = (c.q || []).find((x) => x.a === c.a);
  const j = mezcla(base, mio, suyo, { nombra: nombra(quien ? quien.n : 'otro'), llega: !!st.nuevo && peso(suyo) >= peso(mio), unidos: !st.nuevo || u != null, casaNueva: nueva() });
  const cambios = aplica(j.data), vistos = st.vd || [], otros = st.nuevo ? [] : dob.filter((x) => x.a !== yo && !vistos.includes(x.id));
  const mios = j.dobles.map((x) => ({ ...x, a: yo }));
  pon({ n: r.n, b: c.u, y: u, e: undefined, q: c.q, nuevo: undefined, vieja: undefined, vd: dob.map((x) => x.id), dob: mios.length ? [...(st.dob || []), ...mios] : st.dob, ap: (st.ap || 0) + 1 });
  memoria = { u: c.u, data: suyo, de: c.de, dob }; hay = false; bd.dejaEstados([c.u]);
  const avisos = [...mios, ...otros];
  if (uniendo) { uniendo.cambios.push(...cambios); uniendo.dobles.push(...avisos); return true; }
  if (cambios.length) casa.refresca(cambios);
  if (avisos.length) casa.dobles(avisos);
  return true;
}
// Lo guardado, tal cual está escrito: para saber sin gastar nada que no ha cambiado desde la última vez que se miró
const escrito = () => { try { return BACKUP_KEYS.map((k) => localStorage.getItem('nuria.' + k)); } catch (e) { return null; } };
let visto = null; // { u: con qué base, l: lo escrito }
// Guarda lo de aquí, si ha cambiado algo. Devuelve false si otro aparato se ha adelantado
async function sube(rapido = false) {
  let st = lo(); const ahora = escrito(); if (visto && ahora && !st.dob && visto.u === st.b && ahora.every((x, i) => x === visto.l[i])) return true;
  const yo = aparato(), b = await baseDe(st.b), base = b && (memoria === b ? b.data : leido(b.data));
  if (b) memoria = { ...b, data: base };
  const data = saca(base), q = st.q || [], soy = { a: yo, n: queAparato() }, estoy = q.some((x) => x.a === yo && x.n === soy.n);
  if (b && st.n > 0 && estoy && !st.dob && igual(data, base)) { visto = { u: st.b, l: ahora }; return true; }
  const u = caja.marcaNueva(), de = { ...(b && b.de), [yo]: u }, dob = [...((b && b.dob) || []), ...(st.dob || [])].slice(-4), quienes = [...q.filter((x) => x.a !== yo), { ...soy, h: Date.now() }];
  await bd.ponEstado(u, { data, de, dob });
  st = lo(); if (!st) return true;
  pon({ e: [...(st.e || []), u].slice(-8) });
  try { await caja.pon(st.s, st.n + 1, { f: FORMATO, v: VERSION, u, a: yo, de, q: quienes, dob, data }, rapido); } catch (e) { if (e.que === 'no') return false; throw e; }
  if (!lo() || lo().s !== st.s) return true;
  pon({ n: st.n + 1, b: u, y: u, e: undefined, q: quienes, dob: undefined }); memoria = { u, data, de, dob };
  bd.dejaEstados([u]);
  return true;
}
async function pasa() {
  for (let i = 0; i < 6; i++) {
    const st = lo(); if (!st) return '';
    // Si se ha perdido la base (el navegador ha hecho sitio), se vuelve a leer lo de la nube aunque no haya cambiado
    if (((await caja.numero(st.s)) !== st.n || (st.n > 0 && !(await baseDe(st.b)))) && !(await baja())) return que;
    mirado = Date.now(); if (!lo()) return '';
    if (await sube()) { pon({ h: Date.now() }); return ''; }
  }
  return 'red'; // los demás no paran de guardar: en la siguiente vuelta
}
// Se pone al día con la nube. Si ya se está en ello, se espera a lo que haya en marcha
let corre = null;
export function ponAlDia() {
  if (!unido()) return Promise.resolve('');
  if (corre) return corre;
  intento = Date.now();
  corre = pasa().then((x) => x, (e) => { if (!['red', 'vieja', 'grande', 'sitio'].includes(e.que)) console.warn('unión', e); return e.que || 'mal'; }).then((x) => { que = x; corre = null; di(); return x; });
  di(); return corre;
}
// La app se va a cerrar o a quedar detrás: se manda lo último sin preguntar antes
function despide() { const st = lo(); if (!st || corre || hay || st.vieja || st.nuevo || !memoria || memoria.u !== st.b) return; corre = sube(true).catch(() => {}).then(() => { corre = null; }); }

// Al llegar a una pantalla tranquila. Como mucho, cada diez segundos
export const llega = () => { if (unido() && (hay || Date.now() - intento > 10000)) ponAlDia(); };
// Antes de abrir el pueblo o la casa conviene tener lo último: ¿hace falta esperar un poco? Si no hay conexión, no
export const falta = () => unido() && navigator.onLine !== false && (hay || Date.now() - mirado > 300000) && Date.now() - espero > (hay ? 10000 : 60000);
let espero = 0;
export const espera = (ms) => { espero = Date.now(); return Promise.race([ponAlDia(), new Promise((ok) => setTimeout(ok, ms))]); };

// h: { calma(): ¿se puede cambiar lo guardado sin estropear lo que se está haciendo?, refresca(claves), dobles(lista), vuelve(): se ha
// vuelto a la app después de un rato fuera y hay algo nuevo, otra(): lo guardado ha cambiado desde otra ventana de la app }
let fuera = 0;
export function inicia(h) {
  casa = h; aparato();
  setInterval(() => { if (unido() && !document.hidden) ponAlDia(); }, 45000);
  document.addEventListener('visibilitychange', () => {
    if (!unido()) return;
    if (document.hidden) { fuera = Date.now(); despide(); return; }
    const rato = Date.now() - fuera; (corre || Promise.resolve()).then(ponAlDia).then(() => { if (hay && rato > 60000) casa.vuelve(); });
  });
  window.addEventListener('online', () => ponAlDia());
  const ap = (x) => { try { return (JSON.parse(x) || {}).ap || 0; } catch (e) { return 0; } };
  window.addEventListener('storage', (e) => { if (e.key === 'nuria.union' && e.newValue && ap(e.newValue) !== ap(e.oldValue)) { memoria = null; casa.otra(); } });
  ponAlDia();
}

// ---------------- Unir y separar ----------------
// Con qué se empieza a unir: si ya había estado unido con esa llave, desde donde se quedó
const principio = (s) => { const a = get('unionAntes', null); return a && a.s === s ? { s, n: 0, b: a.b, y: a.y, e: a.e, nuevo: 1 } : { s, n: 0, b: null, nuevo: 1 }; };
// En el primero: guarda lo suyo en una caja nueva, si no la tenía ya, y enseña el código. Devuelve lo que ofrece() (caja.js) y, si al
// volver a unirlo se ha juntado algo, los pueblos que han quedado dobles
export async function ofrece() {
  let r = null;
  if (!unido()) {
    const s = (get('unionAntes', null) || {}).s || caja.secretoNuevo(); set('union', principio(s)); uniendo = { cambios: [], dobles: [] };
    const x = await ponAlDia(); r = uniendo; uniendo = null; if (!lo() || !lo().n) { del('union'); throw Object.assign(new Error('unir'), { que: x || 'red' }); }
    pon({ nuevo: undefined });
  } else { const x = await ponAlDia(); if (x) throw Object.assign(new Error('unir'), { que: x }); }
  return { ...await caja.ofrece(lo().s, queAparato()), dobles: r ? r.dobles : [] };
}
// En el otro, con el código: { secreto, nombre, suyo: lo que hay en la nube, ya: estaban unidos }. Todavía no cambia nada
export async function mira(codigo) {
  const r = await caja.recibe(codigo, queAparato()), x = await caja.lee(r.secreto); if (!x) throw Object.assign(new Error('vacía'), { que: 'red' });
  if (x.c.f > FORMATO || mayor(x.c.v, VERSION)) throw Object.assign(new Error('versión'), { que: 'vieja', v: x.c.v });
  return { ...r, suyo: x.c.data, ya: unido() && lo().s === r.secreto };
}
// { que: '' si ha ido bien, cambios, dobles }
export async function une(secreto) {
  if (corre) await corre;
  const antes = lo(); set('union', principio(secreto)); memoria = null; hay = false; uniendo = { que: '', cambios: [], dobles: [] };
  const x = await ponAlDia(), r = uniendo; uniendo = null;
  if (!lo() || lo().nuevo) { if (antes) set('union', antes); else del('union'); r.que = x || 'red'; di(); }
  return r;
}
// Este aparato vuelve a ir por su cuenta. No se borra nada, ni aquí ni en los demás
export async function separa() {
  const st = lo(); if (!st) return; if (corre) await corre;
  const x = lo() || st; set('unionAntes', { s: x.s, b: x.b, y: x.y, e: x.e }); del('union'); memoria = null; hay = false; que = '';
  try { const r = await caja.lee(x.s); if (r && !(mayor(r.c.v, VERSION))) await caja.pon(x.s, r.n + 1, { ...r.c, u: caja.marcaNueva(), a: aparato(), q: (r.c.q || []).filter((y) => y.a !== aparato()) }); } catch (e) { /* seguirá saliendo en la lista de los otros */ }
  try { await (await import('./cosas.js')).sal(x.s); } catch (e) { console.warn('unión', e); } // y deja de pasar las fotos, la música y las partituras
  di();
}
export const copias = bd.copias;
// Deja este aparato como estaba en una de las copias de antes de juntar, y separado: si no, volvería a juntarse
export async function vuelveA(c) { await separa(); await bd.copia('volver', exportProgress().data).catch(() => {}); importProgress({ app: 'nuria', tipo: 'copia', version: 4, fecha: new Date(c.t).toISOString(), data: c.data }); }
