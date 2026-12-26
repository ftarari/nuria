// «Lo mío»: fotos y canciones que añade Nuria desde su móvil. Se guardan en el propio móvil (IndexedDB) y solo salen de él en el
// archivo de la copia de seguridad, si ella quiere, y cifradas, para llegar a sus otros dispositivos, si los ha unido
// (union/cosas.js). Aquí solo está el almacén; cómo se preparan los archivos al añadirlos está en mio-entrada.js, y las pantallas,
// en mio-pantalla.js.
//   cosas: una ficha por foto o canción, con su miniatura   { id, tipo: 'foto' | 'cancion', nombre, t, huella, … }
//     Una foto puede ser de un tema de la app (tema: 'betis'): entonces sale con las de ese tema, y no en «Lo mío»
//   datos: lo que pesa: la foto (con el id de la ficha) y los fragmentos de cada canción (id-0, id-1, id-2)
import { get, set, THEMES } from './store.js';
import { toca, apuntaQuitadas } from './union/avisos.js';
const BASE = 'nuria-lomio';
let bd = null;                // base abierta
const fichas = new Map();     // id -> ficha, en el orden en que se han añadido
const fotos = new Map();      // id -> foto (Blob)
const urls = new Map();       // id -> dirección con la que se enseña
let falla = false;            // el móvil no deja guardar (navegación privada, por ejemplo)

const espera = (r) => new Promise((ok, mal) => { r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error); });
const fin = (t) => new Promise((ok, mal) => { t.oncomplete = () => ok(); t.onerror = t.onabort = () => mal(t.error || new Error('no se ha podido guardar')); });
function abre() {
  if (bd) return Promise.resolve(bd);
  return new Promise((ok, mal) => {
    const r = indexedDB.open(BASE, 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('cosas', { keyPath: 'id' }); r.result.createObjectStore('datos'); };
    r.onsuccess = () => { bd = r.result; bd.onversionchange = () => { bd.close(); bd = null; }; bd.onclose = () => { bd = null; }; ok(bd); };
    r.onerror = () => mal(r.error); r.onblocked = () => mal(new Error('ocupada'));
  });
}
// Lee las fichas y, después, las fotos. Se hace una vez, al abrir la app; la promesa se cumple con las fichas ya leídas.
let leido = null;
export function carga() {
  return leido || (leido = (async () => {
    try {
      const b = await abre(), l = await espera(b.transaction('cosas').objectStore('cosas').getAll());
      l.sort((x, y) => x.t - y.t || (x.id < y.id ? -1 : 1)).forEach((f) => fichas.set(f.id, f));
      const s = b.transaction('datos').objectStore('datos');
      await Promise.all(l.filter((f) => f.tipo === 'foto').map((f) => espera(s.get(f.id)).then((x) => { if (x) fotos.set(f.id, x); })));
    } catch (e) { falla = true; console.warn('lo mío', e); }
  })());
}
export const disponible = () => !falla && typeof indexedDB !== 'undefined';
// Quien las enseña se entera de las que llegan de otro dispositivo o se quitan en él
const oyen = new Set(), avisa = () => { for (const f of [...oyen]) f(); };
export const alCambiar = (f) => { oyen.add(f); return () => { oyen.delete(f); }; };
const enOrden = () => { const l = [...fichas.values()].sort((x, y) => x.t - y.t || (x.id < y.id ? -1 : 1)); fichas.clear(); l.forEach((f) => fichas.set(f.id, f)); };

const de = (tipo) => [...fichas.values()].filter((f) => f.tipo === tipo);
export const lasFotos = () => de('foto');
export const lasCanciones = () => de('cancion');
// Una foto que estaba repetida en dos dispositivos se queda con un solo nombre: los cuadros de la casa pueden tener aún el otro
const buena = (id) => { if (fichas.has(id)) return id; const o = get('mioOtras', {})[id]; return o && fichas.has(o) ? o : id; };
export const ficha = (id) => fichas.get(buena(id));
export const huellas = () => new Set([...fichas.values()].map((f) => f.huella));
export const pesa = () => [...fichas.values()].reduce((a, f) => a + (f.peso || 0), 0);

// ---- Fotos en los juegos: con la misma forma que las fichas de contenido ----
const SIN = 'Una foto tuya';
const dir = (clave, blob) => { let u = urls.get(clave); if (!u && blob) urls.set(clave, u = URL.createObjectURL(blob)); return u || ''; };
export const miniatura = (f) => dir('mini-' + f.id, f.mini);
const comoItem = (f) => ({ id: f.id, theme: f.tema || 'mio', kind: 'foto', suya: true, label: f.nombre || SIN, sinNombre: !f.nombre, luz: f.luz, ve: f.ve, img: dir(f.id, fotos.get(f.id)) });
// Las de un tema de la app o, sin decirlo, las que no son de ninguno
export const items = (tema = '') => lasFotos().filter((f) => (f.tema || '') === tema && fotos.has(f.id)).map(comoItem);
export const sueltas = () => lasFotos().filter((f) => !f.tema);
// Cuántas hay de cada tema: { betis: 40, … }
export const porTema = () => lasFotos().reduce((o, f) => { if (f.tema) o[f.tema] = (o[f.tema] || 0) + 1; return o; }, {});
export const item = (id) => { const f = String(id).startsWith('mio-f-') && ficha(id); return f ? comoItem(f) : undefined; };
// Quita las que son casi iguales a otra de la lista (las de una ráfaga): juntas en una partida no se distinguirían
const unos = (v) => { v -= (v >>> 1) & 0x55555555; v = (v & 0x33333333) + ((v >>> 2) & 0x33333333); return (((v + (v >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24; };
export function distintas(l, n = Infinity) {
  const out = [], ya = [];
  for (const x of l) {
    if (out.length >= n) break;
    const a = x.ve ? [parseInt(x.ve.slice(0, 8), 16), parseInt(x.ve.slice(8), 16)] : null;
    if (a && ya.some((b) => unos(a[0] ^ b[0]) + unos(a[1] ^ b[1]) <= 9)) continue;
    out.push(x); if (a) ya.push(a);
  }
  return out;
}
export const nDistintas = (n = 40) => distintas(sueltas(), n).length;
// La foto con la que ha dicho que quiere jugar (puzle, colorear o cuadro deslizante). Vale para una partida
let una = null;
export const elige = (id) => { una = id; };
export const elegida = () => (una && fichas.has(una) ? una : null);

// ---- Canciones en los juegos ----
// Un fragmento se nombra «idDeLaCanción-número»
export const esMia = (clip) => String(clip).startsWith('mio-c-');
export const cancionDe = (clip) => fichas.get(String(clip).replace(/-\d$/, ''));
// Los trozos que pueden ser parejas distintas: de una canción que se repite mucho (el mismo estribillo), solo uno
export const trozosDe = (f) => (f.iguales ? [`${f.id}-0`] : f.frag.map((_, i) => `${f.id}-${i}`));
export const nTrozos = () => lasCanciones().reduce((a, f) => a + trozosDe(f).length, 0);
export async function sonido(clip) {
  const b = await abre(), x = await espera(b.transaction('datos').objectStore('datos').get(clip));
  if (!x) throw new Error('no está ' + clip);
  return x.arrayBuffer();
}

// ---- Cambios ----
// datos: [[clave, Blob]…]. O se guarda todo o no se guarda nada
export async function guarda(f, datos) {
  const b = await abre(), t = b.transaction(['cosas', 'datos'], 'readwrite');
  t.objectStore('cosas').put(f);
  for (const [k, x] of datos) t.objectStore('datos').put(x, k);
  await fin(t);
  fichas.set(f.id, f);
  if (f.tipo === 'foto') fotos.set(f.id, datos[0][1]);
  toca();
}
export async function nombra(id, cambios) {
  const f = fichas.get(id); if (!f) return;
  Object.assign(f, cambios);
  const b = await abre(), t = b.transaction('cosas', 'readwrite');
  t.objectStore('cosas').put(f); await fin(t); toca();
}
// Las pone en un tema (vacío: en ninguno), todas a la vez
export async function ponTema(ids, tema) {
  const l = ids.map((id) => fichas.get(id)).filter((f) => f && f.tipo === 'foto' && (f.tema || '') !== tema); if (!l.length) return;
  const b = await abre(), t = b.transaction('cosas', 'readwrite'), s = t.objectStore('cosas'), nuevas = l.map(({ tema: _, ...f }) => (tema ? { ...f, tema } : f));
  nuevas.forEach((f) => s.put(f)); await fin(t); nuevas.forEach((f) => fichas.set(f.id, f)); toca();
}
// deFuera: se ha quitado en otro dispositivo
export async function quita(ids, deFuera = false) {
  const b = await abre(), t = b.transaction(['cosas', 'datos'], 'readwrite');
  for (const id of ids) {
    const f = fichas.get(id); if (!f) continue;
    t.objectStore('cosas').delete(id);
    if (f.tipo === 'foto') t.objectStore('datos').delete(id); else f.frag.forEach((_, i) => t.objectStore('datos').delete(`${id}-${i}`));
  }
  await fin(t);
  for (const id of ids) {
    fichas.delete(id); fotos.delete(id);
    for (const k of [id, 'mini-' + id]) if (urls.has(k)) { URL.revokeObjectURL(urls.get(k)); urls.delete(k); }
  }
  olvida(ids); if (deFuera) avisa(); else apuntaQuitadas(ids);
}
// Lo que queda a medias con una foto borrada ya no se puede seguir
function olvida(ids) {
  for (const k of ['puzle', 'colorear']) { const g = get(k, null); if (g && ids.includes(g.pic)) set(k, null); }
  const d = get('clasicos', null);
  if (d && d.save) { let n = 0; for (const k of Object.keys(d.save)) { const t = JSON.stringify(d.save[k].opts || {}); if (ids.some((id) => t.includes(id))) { delete d.save[k]; n++; } } if (n) set('clasicos', d); }
}

// ---- De un dispositivo a otro (union/estantes.js) ----
// Lo que contiene, en orden: la miniatura y la foto, o los trozos de la canción
export async function contenido(id) {
  const f = fichas.get(id); if (f.tipo === 'foto') return [f.mini, fotos.get(id)];
  const s = (await abre()).transaction('datos').objectStore('datos'); return Promise.all(f.frag.map((_, i) => espera(s.get(`${id}-${i}`))));
}
export async function mete(id, f, partes) {
  await guarda(f.tipo === 'foto' ? { id, ...f, mini: partes[0] } : { id, ...f }, f.tipo === 'foto' ? [[id, partes[1]]] : partes.map((x, i) => [`${id}-${i}`, x]));
  enOrden(); avisa();
}
// Llega entera: lo que ya no trae (el tema que se le ha quitado) se va
export async function cambiaFicha(id, f) { const y = fichas.get(id); if (y && !f.tema) delete y.tema; await nombra(id, f); avisa(); }
export const enteras = (tipo) => de(tipo).filter((f) => tipo !== 'foto' || fotos.has(f.id));
export const otroNombre = (id, por) => set('mioOtras', { ...get('mioOtras', {}), [id]: por });
// Si en otra ventana de la app se ha añadido o quitado algo, se pone al día
export async function repasa() {
  await carga(); if (falla) return;
  const b = await abre(), hay = await espera(b.transaction('cosas').objectStore('cosas').getAllKeys()), faltan = hay.filter((id) => !fichas.has(id)), son = new Set(hay), sobran = [...fichas.keys()].filter((id) => !son.has(id));
  if (!faltan.length && !sobran.length) return;
  for (const id of sobran) { fichas.delete(id); fotos.delete(id); }
  const t = b.transaction(['cosas', 'datos']);
  await Promise.all(faltan.map(async (id) => { const [f, x] = await Promise.all([espera(t.objectStore('cosas').get(id)), espera(t.objectStore('datos').get(id))]); if (f) fichas.set(id, f); if (x) fotos.set(id, x); }));
  enOrden(); avisa();
}
let serie = 0;
export const nuevoId = (tipo) => `mio-${tipo === 'foto' ? 'f' : 'c'}-${Date.now().toString(36)}${(serie++ % 1296).toString(36).padStart(2, '0')}${Math.floor(Math.random() * 1296).toString(36).padStart(2, '0')}`;

// ---- Copia de seguridad ----
// Cada cosa va en el archivo con su nombre: mio/indice.json, mio/fotos/<id>.jpg, mio/mini/<id>.jpg y mio/canciones/<id>-0.ogg
export async function paraCopia() {
  const b = await abre(), s = () => b.transaction('datos').objectStore('datos'), out = [], ind = [];
  for (const f of fichas.values()) {
    const { mini, ...resto } = f; ind.push(resto);
    if (f.tipo === 'foto') { const x = fotos.get(f.id); if (!x) { ind.pop(); continue; } out.push([`mio/fotos/${f.id}.jpg`, x], [`mio/mini/${f.id}.jpg`, mini]); }
    else for (let i = 0; i < f.frag.length; i++) { const x = await espera(s().get(`${f.id}-${i}`)); if (x) out.push([`mio/canciones/${f.id}-${i}.${x.type === 'audio/wav' ? 'wav' : 'ogg'}`, x]); }
  }
  return [['mio/indice.json', new Blob([JSON.stringify({ version: 1, cosas: ind })], { type: 'application/json' })], ...out];
}
// Lo que trae una copia: solo se da por bueno lo que está completo y tiene la forma esperada
const texto = (x, n) => (typeof x === 'string' ? x.slice(0, n) : '');
const num = (x, d = 0) => (Number.isFinite(x) ? x : d);
const temaDe = (c) => (typeof c.tema === 'string' && c.tema !== 'mio' && Object.hasOwn(THEMES, c.tema) ? { tema: c.tema } : {});
export async function leeCopia(zip) {
  const x = zip.get('mio/indice.json'); if (!x) return [];
  const l = JSON.parse(await x.text()).cosas, out = [];
  if (!Array.isArray(l)) return [];
  for (const c of l) {
    if (!c || typeof c.id !== 'string' || !/^mio-[fc]-[a-z0-9]{4,24}$/.test(c.id)) continue;
    const base = { id: c.id, nombre: texto(c.nombre, 60), t: num(c.t, Date.now()), huella: texto(c.huella, 90), peso: Math.max(0, num(c.peso)) };
    if (c.tipo === 'foto' && c.id[4] === 'f') {
      const f = zip.get(`mio/fotos/${c.id}.jpg`), m = zip.get(`mio/mini/${c.id}.jpg`);
      if (f && m) out.push({ f: { ...base, tipo: 'foto', w: num(c.w), h: num(c.h), luz: c.luz ? 1 : 0, ve: /^[0-9a-f]{16}$/.test(c.ve) ? c.ve : '', ...temaDe(c), mini: m.slice(0, m.size, 'image/jpeg') }, datos: [[c.id, f.slice(0, f.size, 'image/jpeg')]] });
    } else if (c.tipo === 'cancion' && c.id[4] === 'c' && Array.isArray(c.frag) && c.frag.length && c.frag.length <= 3) {
      const d = c.frag.map((_, i) => ['ogg', 'wav'].map((e) => [zip.get(`mio/canciones/${c.id}-${i}.${e}`), e]).find(([z]) => z));
      if (d.every(Boolean)) out.push({ f: { ...base, tipo: 'cancion', autor: texto(c.autor, 60), dur: num(c.dur), iguales: !!c.iguales, frag: c.frag.map((v) => num(v)) }, datos: d.map(([z, e], i) => [`${c.id}-${i}`, z.slice(0, z.size, e === 'wav' ? 'audio/wav' : 'audio/ogg')]) });
    }
  }
  return out;
}
// Añade lo de la copia que no esté ya. Nunca borra nada. Devuelve cuántas cosas ha añadido
export async function recupera(l, avisa = () => {}) {
  let n = 0;
  for (const [i, { f, datos }] of l.entries()) {
    if (!fichas.has(f.id)) {
      // Se leen enteros antes de guardarlos: así no dependen del archivo de la copia
      const suyo = await Promise.all(datos.map(async ([k, x]) => [k, new Blob([await x.arrayBuffer()], { type: x.type })]));
      if (f.mini) f.mini = new Blob([await f.mini.arrayBuffer()], { type: 'image/jpeg' });
      await guarda(f, suyo); n++;
    }
    avisa(i + 1, l.length);
  }
  return n;
}
