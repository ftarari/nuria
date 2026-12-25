// La música que Nuria carga en el piano bar: canciones enteras y listas de reproducción. Se guardan en este dispositivo (IndexedDB) y
// solo salen de él, cifradas, para llegar a los otros que haya unido (union/cosas.js); no van en la copia de seguridad, porque pesan
// mucho. De aquí las toman el piano bar y el karaoke. No hay nada de pantalla ni del pueblo.
//   canciones: una ficha por canción   { id: 'pb-…', titulo, autor, dur (segundos), peso, tipo, vol, huella, t, coro (1, si la canta el coro del pueblo) }
//   audios: el archivo entero, tal como lo cargó, con el id de su ficha
//   listas: { id: 'li-…', nombre, ids, t }; en una lista caben también las piezas de la casa ('casa-…')
import { quien, sonoridad, cuadro, descodifica } from '../mio-sonido.js';
import { toca, apuntaQuitadas } from '../union/avisos.js';

const BASE = 'nuria-piano', MAX = 600, TOPE = 160e6; // canciones que caben; lo que puede pesar una
let bd = null, falla = false; const fichas = new Map(), LISTAS = new Map();

const espera = (r) => new Promise((ok, mal) => { r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error); });
const fin = (t) => new Promise((ok, mal) => { t.oncomplete = () => ok(); t.onerror = t.onabort = () => mal(t.error || new Error('no se ha podido guardar')); });
function abre() {
  if (bd) return Promise.resolve(bd);
  return new Promise((ok, mal) => {
    const r = indexedDB.open(BASE, 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('canciones', { keyPath: 'id' }); r.result.createObjectStore('audios'); r.result.createObjectStore('listas', { keyPath: 'id' }); };
    r.onsuccess = () => { bd = r.result; bd.onversionchange = () => { bd.close(); bd = null; }; bd.onclose = () => { bd = null; }; ok(bd); };
    r.onerror = () => mal(r.error); r.onblocked = () => mal(new Error('ocupada'));
  });
}
const porFecha = (l) => l.sort((x, y) => x.t - y.t || (x.id < y.id ? -1 : 1));
let leido = null;
export function carga() {
  return leido || (leido = (async () => {
    try {
      const b = await abre(), t = b.transaction(['canciones', 'listas']), [c, l] = await Promise.all([espera(t.objectStore('canciones').getAll()), espera(t.objectStore('listas').getAll())]);
      porFecha(c).forEach((f) => fichas.set(f.id, f)); porFecha(l).forEach((x) => LISTAS.set(x.id, x));
    } catch (e) { falla = true; console.warn('piano bar', e); }
  })());
}
export const disponible = () => !falla && typeof indexedDB !== 'undefined';

// Quien enseña las canciones se entera de lo que cambia: { nuevas: [id…] }, { quitadas: [id…] }, { cambiada: id }, { listas: true } o { cola }
const oyen = new Set(); const avisa = (q) => { for (const f of [...oyen]) f(q); };
export const alCambiar = (f) => { oyen.add(f); return () => { oyen.delete(f); }; };

let serie = 0;
const nuevoId = (p) => `${p}-${Date.now().toString(36)}${(serie++ % 1296).toString(36).padStart(2, '0')}${Math.floor(Math.random() * 1296).toString(36).padStart(2, '0')}`;

// ---------- Las canciones ----------
export const canciones = () => [...fichas.values()];
export const cancion = (id) => fichas.get(id);
export const pesa = () => canciones().reduce((a, f) => a + (f.peso || 0), 0);
export async function audio(id) {
  const b = await abre(), x = await espera(b.transaction('audios').objectStore('audios').get(id));
  if (!x) throw new Error('no está ' + id);
  return x;
}
export async function nombra(id, { titulo, autor }) {
  const f = fichas.get(id); if (!f) return;
  const g = { ...f }; if (titulo !== undefined && titulo.trim()) g.titulo = titulo.trim().slice(0, 60); if (autor !== undefined) g.autor = autor.trim().slice(0, 60);
  const b = await abre(), t = b.transaction('canciones', 'readwrite'); t.objectStore('canciones').put(g); await fin(t);
  Object.assign(f, g); avisa({ cambiada: id }); toca();
}
// Lo que se apunta de unas canciones para otro sitio de la app: { coro: 1 } es que las canta también el coro del pueblo (js/coro/suyas.js)
export async function apunta(ids, x) {
  const l = [ids].flat().map((id) => fichas.get(id)).filter((f) => f && Object.entries(x).some(([k, v]) => (f[k] || 0) !== v)); if (!l.length) return;
  const b = await abre(), t = b.transaction('canciones', 'readwrite'); for (const f of l) t.objectStore('canciones').put({ ...f, ...x }); await fin(t);
  for (const f of l) { Object.assign(f, x); avisa({ cambiada: f.id }); } toca();
}
// deFuera: se ha quitado en otro dispositivo
export async function quita(ids, deFuera = false) {
  ids = [ids].flat().filter((id) => fichas.has(id)); if (!ids.length) return;
  const fuera = new Set(ids), tocadas = listas().filter((l) => l.ids.some((id) => fuera.has(id))).map((l) => ({ ...l, ids: l.ids.filter((id) => !fuera.has(id)) }));
  const b = await abre(), t = b.transaction(['canciones', 'audios', 'listas'], 'readwrite');
  for (const id of ids) { t.objectStore('canciones').delete(id); t.objectStore('audios').delete(id); }
  for (const l of tocadas) t.objectStore('listas').put(l);
  await fin(t);
  for (const id of ids) fichas.delete(id); for (const l of tocadas) LISTAS.set(l.id, l);
  if (!deFuera) apuntaQuitadas(ids); avisa({ quitadas: ids }); if (tocadas.length) avisa({ listas: true });
}

// ---------- Las listas ----------
export const listas = () => [...LISTAS.values()];
export const lista = (id) => LISTAS.get(id);
// Sin id, hace una nueva. Devuelve su id. Las canciones de la lista que aún no han llegado de otro dispositivo no se ven, pero siguen en ella
export async function guardaLista({ id, nombre, ids }) {
  const v = LISTAS.get(id), esperan = v && ids ? v.ids.filter((x) => x.startsWith('pb-') && !fichas.has(x)) : [], l = { id: v ? id : nuevoId('li'), nombre: ((nombre ?? (v && v.nombre)) || '').trim().slice(0, 40) || `Lista ${LISTAS.size + 1}`, ids: [...new Set([...(ids ?? (v ? v.ids : [])), ...esperan])], t: v ? v.t : Date.now() };
  const b = await abre(), t = b.transaction('listas', 'readwrite'); t.objectStore('listas').put(l); await fin(t);
  LISTAS.set(l.id, l); avisa({ listas: true }); toca(); return l.id;
}
export async function quitaLista(id, deFuera = false) { const b = await abre(), t = b.transaction('listas', 'readwrite'); t.objectStore('listas').delete(id); await fin(t); LISTAS.delete(id); if (!deFuera) apuntaQuitadas([id]); avisa({ listas: true }); }

// ---------- De un dispositivo a otro (union/estantes.js) ----------
const enOrden = (m) => { const l = porFecha([...m.values()]); m.clear(); l.forEach((x) => m.set(x.id, x)); };
export async function llega(id, f, blob) {
  const c = { id, ...f }, b = await abre(), t = b.transaction(['canciones', 'audios'], 'readwrite'); t.objectStore('canciones').put(c); t.objectStore('audios').put(blob, id); await fin(t);
  fichas.set(id, c); enOrden(fichas); avisa({ nuevas: [id] });
}
export async function cambiaFicha(id, f) {
  const c = { id, ...f }, b = await abre(), t = b.transaction('canciones', 'readwrite'); t.objectStore('canciones').put(c); await fin(t);
  Object.assign(fichas.get(id) || {}, c); avisa({ cambiada: id });
}
export async function ponLista(id, f) { const l = { id, ...f }, b = await abre(), t = b.transaction('listas', 'readwrite'); t.objectStore('listas').put(l); await fin(t); LISTAS.set(id, l); enOrden(LISTAS); avisa({ listas: true }); }
// Si en otra ventana de la app se ha añadido o quitado algo, se pone al día
export async function repasa() {
  await carga(); if (falla) return;
  const t = (await abre()).transaction(['canciones', 'listas']), de = async (caja, m) => { const l = await espera(t.objectStore(caja).getAll()), son = new Set(l.map((x) => x.id)); if (l.length === m.size && l.every((x) => m.has(x.id))) return false; for (const id of [...m.keys()]) if (!son.has(id)) m.delete(id); for (const x of l) if (!m.has(x.id)) m.set(x.id, x); enOrden(m); return true; };
  const [a, b] = await Promise.all([de('canciones', fichas), de('listas', LISTAS)]); if (a || b) avisa({ listas: true });
}

// ---------- Añadir ----------
const SON = /\.(mp3|m4a|aac|ogg|oga|opus|wav|flac|weba|amr|mka|mp4|webm|3gp)$/i, OTRO = /^(image|text|font)\/|^application\/(pdf|zip|json|msword|vnd)/;
// Para no guardar dos veces lo mismo: el tamaño y una huella del principio y del final del archivo
async function huella(f) {
  const b = await new Blob([f.slice(0, 65536), f.slice(Math.max(0, f.size - 65536))]).arrayBuffer(), d = crypto.subtle ? new Uint8Array(await crypto.subtle.digest('SHA-256', b)) : new Uint8Array(b).slice(-32);
  return `${f.size}-${[...d.slice(0, 16)].map((x) => x.toString(16).padStart(2, '0')).join('')}`;
}
// Lo que dura, o -1 si este aparato no sabe abrirla. Las grabaciones del navegador no lo llevan escrito: se busca el final
const mide = (f) => new Promise((ok) => {
  const a = new Audio(), u = URL.createObjectURL(f), t = setTimeout(() => ya(0), 9000), ya = (x) => { clearTimeout(t); a.onloadedmetadata = a.ondurationchange = a.onerror = null; a.removeAttribute('src'); a.load(); URL.revokeObjectURL(u); ok(x); };
  const mira = () => { if (Number.isFinite(a.duration)) ya(a.duration); else a.currentTime = 1e7; };
  a.preload = 'metadata'; a.onloadedmetadata = mira; a.ondurationchange = () => { if (Number.isFinite(a.duration) && a.readyState) ya(a.duration); }; a.onerror = () => ya(-1); a.src = u;
});
// Por cuánto se baja para que no suene más fuerte que las demás. De las largas se escucha un trozo de en medio, si es un MP3; si no se puede saber, lo habitual en un disco
const NIVEL = -17, HABITUAL = 0.5;
async function nivel(blob, dur) {
  try {
    let b = null;
    if (dur > 60) { const n = Math.ceil(blob.size * 40 / dur), a = Math.floor((blob.size - n) / 2), x = new Uint8Array(await blob.slice(a, a + n).arrayBuffer()), i = cuadro(x, 0); if (i >= 0) b = x.slice(i).buffer; }
    if (!b) { if (!dur || dur > 420) return HABITUAL; b = await blob.arrayBuffer(); }
    const s = await descodifica(b), n = Math.min(s.length, 48000 * 40), a = Math.floor((s.length - n) / 2), ch = Array.from({ length: Math.min(2, s.numberOfChannels) }, (_, i) => s.getChannelData(i).slice(a, a + n));
    const v = sonoridad(ch.length === 1 ? [ch[0], ch[0]] : ch); if (!Number.isFinite(v) || v < -60) return 1;
    return Math.round(Math.max(0.08, Math.min(1, 10 ** ((NIVEL - v) / 20))) * 1000) / 1000;
  } catch (e) { return HABITUAL; }
}
export const cola = { activa: false, hechas: 0, total: 0 };
let turno = Promise.resolve();
// Guarda los archivos, de uno en uno. Devuelve { nuevas: [id…], repetidas: [id…], malas: [[nombre, por qué]…], llena }
export function anade(files) {
  const l = [...files]; cola.total += l.length; cola.activa = true; avisa({ cola });
  const p = turno.then(() => mete(l)); turno = p.catch(() => {}); return p;
}
async function mete(l) {
  await carga(); const res = { nuevas: [], repetidas: [], malas: [], llena: false }, mala = (f, q) => res.malas.push([f.name || 'Sin nombre', q]);
  let luz = null; try { luz = await navigator.wakeLock.request('screen'); } catch (e) {} // que no se apague la pantalla mientras tanto
  for (const f of l) {
    if (!res.llena) try {
      if (fichas.size >= MAX) { mala(f, `ya hay ${MAX} canciones`); continue; }
      if (OTRO.test(f.type) || (!/^(audio|video)\//.test(f.type) && !/ogg/.test(f.type) && !SON.test(f.name || ''))) { mala(f, 'no es una canción'); continue; }
      if (f.size > TOPE) { mala(f, 'pesa demasiado'); continue; }
      let h, blob; try { h = await huella(f); const ya = canciones().find((x) => x.huella === h); if (ya) { res.repetidas.push(ya.id); continue; } blob = new Blob([await f.arrayBuffer()], { type: /^(audio|video)\//.test(f.type) ? f.type : '' }); } catch (e) { mala(f, 'no se ha podido abrir; si está en la nube, descárgala antes'); continue; }
      const dur = await mide(blob); if (dur < 0) { mala(f, 'este dispositivo no sabe leer ese formato'); continue; } if (dur && dur < 2) { mala(f, 'es demasiado corta'); continue; }
      const q = await quien(f), titulo = q.titulo || `Canción ${fichas.size + 1}`, c = { id: nuevoId('pb'), titulo: titulo[0].toUpperCase() + titulo.slice(1), autor: q.autor, dur: Math.round(dur), peso: blob.size, tipo: blob.type, vol: await nivel(blob, dur), huella: h, t: Date.now() };
      const b = await abre(), t = b.transaction(['canciones', 'audios'], 'readwrite'); t.objectStore('canciones').put(c); t.objectStore('audios').put(blob, c.id); await fin(t);
      fichas.set(c.id, c); res.nuevas.push(c.id); avisa({ nuevas: [c.id] }); toca();
    } catch (e) { if (e && e.name === 'QuotaExceededError') res.llena = true; else { console.warn('piano bar', f.name, e); mala(f, 'no se ha podido guardar'); } }
    finally { cola.hechas++; avisa({ cola }); await new Promise((r) => setTimeout(r)); }
    else cola.hechas++;
  }
  try { luz && luz.release(); } catch (e) {}
  if (cola.hechas >= cola.total) { Object.assign(cola, { activa: false, hechas: 0, total: 0 }); avisa({ cola }); }
  return res;
}
// Abre el selector de archivos (varios a la vez) y guarda lo que se elija; null si no se elige nada. Hay que llamarla desde un toque.
// En Android, pidiendo solo audios se ofrece la grabadora; con otro tipo más se abre el selector de archivos, donde está también Google Drive
const TIPOS = /Android/.test(navigator.userAgent) ? 'audio/*,application/ogg,application/octet-stream' : 'audio/*,.mp3,.m4a,.ogg,.opus,.flac,.wav';
export const elige = () => new Promise((ok, mal) => {
  document.querySelectorAll('input.pb-in').forEach((x) => x.remove());
  const i = Object.assign(document.createElement('input'), { type: 'file', className: 'pb-in', hidden: true, multiple: true, accept: TIPOS });
  i.addEventListener('change', () => { const l = [...i.files]; i.remove(); if (l.length) anade(l).then(ok, mal); else ok(null); }); i.addEventListener('cancel', () => { i.remove(); ok(null); });
  document.body.append(i); i.click();
});
