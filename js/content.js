// Carga y actualización del contenido (paquetes JSON + imágenes)
import { get, set, settings } from './store.js';
import * as mio from './mio.js';
import { VERSION } from './version.js';

const CC = 'nuria-content';   // caché de paquetes
const IC = 'nuria-img';       // caché de imágenes
const MAN = 'content/manifest.json';
const hasCache = typeof caches !== 'undefined';
let DB = null;
let DICT = null;
let saved = null; // índice de lo que hay guardado en el móvil. Si no es el de DB, ha llegado contenido que aún no se está usando
// Paquetes que no se leen al abrir (los textos de los artículos, por meses): ver lazyPack
const lazyMem = {};
// Versión mínima del contenido que necesita esta versión de la aplicación
const NEED = '2026.12.23';

async function cachedJSON(url, { fresh = false } = {}) {
  if (hasCache && !fresh) {
    try {
      const c = await caches.open(CC);
      const r = await c.match(url);
      if (r) { const txt = await r.text(); return { data: JSON.parse(txt), txt, fromCache: true }; }
    } catch (e) {}
  }
  const r = await fetch(url + (fresh ? (url.includes('?') ? '&' : '?') + 't=' + Date.now() : ''), { cache: fresh ? 'no-store' : 'default' });
  if (!r.ok) throw new Error(`No se pudo descargar ${url} (${r.status})`);
  const txt = await r.text();
  return { data: JSON.parse(txt), txt, fromCache: false };
}

function validItem(it) {
  return it && typeof it.id === 'string' && typeof it.label === 'string' && it.label.length > 0;
}
function validatePack(p) {
  if (!p || typeof p.id !== 'string' || typeof p.version !== 'number') throw new Error('Paquete sin identificador');
  if (p.items) p.items = p.items.filter(validItem);
  return p;
}

function build(packs, manifest) {
  const db = { manifest, packs: {}, items: [], byId: {}, byImg: {}, byTheme: {}, lang: null, dict: null, words: {}, cards: {} };
  for (const p of packs) {
    db.packs[p.id] = p;
    if (p.id === 'lenguaje') { db.lang = p; continue; }
    if (p.id === 'diccionario') { db.dict = p; continue; }
    const th = p.theme;
    if (!th) continue;
    db.byTheme[th] = db.byTheme[th] || [];
    for (const it of p.items || []) {
      if (db.byId[it.id]) continue; // sin duplicados
      it.theme = th;
      db.byId[it.id] = it; db.items.push(it); db.byTheme[th].push(it);
      if (it.img) db.byImg[it.img] = it;
    }
    for (const k of ['words', 'cards']) db[k][th] = (db[k][th] || []).concat(p[k] || []);
  }
  DICT = null;
  return db;
}

// Índice publicado. Dice desde qué versión de la app se entiende su contenido: el que es para otra más nueva llegará con ella
const older = (a, b) => { const [x, y] = [a, b].map((v) => String(v).split('.').map(Number)); return x[0] - y[0] || (x[1] || 0) - (y[1] || 0); };
async function published() {
  const m = await cachedJSON(MAN, { fresh: true });
  if (!m.data || !Array.isArray(m.data.packs)) throw new Error('El índice de contenido no es válido.');
  return m.data.app && older(VERSION, m.data.app) < 0 ? null : m;
}

// Lee el contenido guardado (o lo descarga, la primera vez) y lo pone en uso. ready: se mira justo antes de ponerlo; si ya no
// es buen momento, se deja como estaba y devuelve null
export async function loadContent({ ready = () => true } = {}) {
  let m = await cachedJSON(MAN);
  // Tras actualizar la aplicación, el contenido guardado puede ser de una versión anterior
  if (m.fromCache && String(m.data.version || '') < NEED) {
    try { m = await published() || m; } catch (e) { /* sin conexión: se usa lo guardado */ }
  }
  const man = m.data, packs = [], have = [];
  for (const p of man.packs) {
    if (p.lazy) { have.push(p); continue; }
    const url = `content/packs/${p.file}`;
    try {
      let pk = await cachedJSON(url);
      if (pk.data.version !== p.version) { try { pk = await cachedJSON(url, { fresh: true }); } catch (e) { /* sin conexión: vale el que haya */ } }
      if (!pk.fromCache) await store(CC, url, pk.txt);
      packs.push(validatePack(pk.data)); have.push({ ...p, version: pk.data.version });
    } catch (e) { console.warn(e); }
  }
  // En el índice se apunta lo que hay de verdad: lo que no haya llegado se vuelve a pedir en la comprobación siguiente
  const real = JSON.stringify(have);
  if (!m.fromCache || real !== JSON.stringify(man.packs)) { man.packs = have; await store(CC, MAN, JSON.stringify(man)); }
  if (!ready()) return null;
  DB = build(packs, saved = man);
  set('contentVersion', man.version);
  return DB;
}

async function store(cacheName, url, body) {
  if (!hasCache) return;
  try { const c = await caches.open(cacheName); await c.put(url, new Response(body, { headers: { 'Content-Type': 'application/json' } })); } catch (e) {}
}

// Paquete que se pide la primera vez que hace falta y queda guardado para leerlo sin conexión
export async function lazyPack(id) {
  const e = DB.manifest.packs.find((p) => p.id === id);
  if (!e) throw new Error('No existe el paquete ' + id);
  if (lazyMem[id] && lazyMem[id].version === e.version) return lazyMem[id];
  const url = `content/packs/${e.file}`;
  let pk = await cachedJSON(url);
  if (pk.data.version !== e.version) { try { pk = await cachedJSON(url, { fresh: true }); } catch (err) { /* sin conexión: vale el guardado */ } }
  if (!pk.fromCache) await store(CC, url, pk.txt);
  return (lazyMem[id] = validatePack(pk.data));
}
const pickTheme = (o, theme) => (!o ? [] : theme ? o[theme] || [] : Object.values(o).flat());
// Lista comprimida por prefijos (tools/expandir_rla.py): una cifra, las letras que comparte con la anterior, y el resto
function unfront(z = '') {
  const out = [];
  for (let i = 0, prev = ''; i < z.length;) {
    let j = i + 1;
    while (j < z.length && z.charCodeAt(j) > 57) j++; // hasta la cifra siguiente
    out.push(prev = prev.slice(0, z.charCodeAt(i) - 48) + z.slice(i + 1, j));
    i = j;
  }
  return out;
}
const startsOf = (words) => { const pre = new Set(); for (const w of words) for (let i = 1; i <= w.length; i++) pre.add(w.slice(0, i)); return pre; };
// Palabras que solo se admiten al escribirlas, en un único texto « una otra … »: buscar en él es inmediato y ocupa
// mucha menos memoria que un conjunto de 180 000 palabras.
function extraWords(d) {
  const seen = new Set();
  for (const it of DB.items) for (const v of [it.label, it.caption, ...Object.values(it.attrs || {})]) {
    if (typeof v === 'string') for (const w of plain(v).split(/[^a-zñ]+/)) if (w.length >= 3 && w.length <= 10) seen.add(w);
  }
  for (const c of C.lang.categories || []) for (const w of c.words) { const n = plain(w); if (/^[a-zñ]{3,10}$/.test(n)) seen.add(n); }
  for (const o of [d.temas, d.nombres]) for (const z of Object.values(o || {})) for (const w of unfront(z)) seen.add(w);
  return ` ${unfront(d.mas).join(' ')} ${[...seen].join(' ')} `;
}
// Diccionario de una temática: sus palabras del diccionario («cirio») y su jerga («chicotá»), con plurales y verbos
function themeDict(d, theme) {
  const all = new Set(unfront((d.temas || {})[theme]));
  for (const o of C.words(theme).concat(C.terms(theme))) { const n = plain(o.w); if (/^[a-zñ]{3,10}$/.test(n)) all.add(n); }
  // Sus nombres propios. De la lista larga se dejan fuera los que son además palabras corrientes (Juan de Mesa, «mesa»)
  const own = new Set(unfront((d.nombres || {})[theme]).filter((w) => !C.dict().has(w)).concat(C.names(theme).map((o) => plain(o.w))));
  let pre = null;
  return {
    all, common: [...all], has: (w) => all.has(w),
    accepts: (w) => all.has(w) || own.has(w), // ¿es de esta temática?
    prefixes() { return pre || (pre = startsOf(all)); },
  };
}

// ---- Las fotos de Nuria en los temas de la app ----
// Con menos de estas, los juegos se repetirían o no podrían salir: se completa con algunas de la app, siempre las mismas
export const LLENO = 20;
const revuelto = (id) => { let n = 7; for (let i = 0; i < id.length; i++) n = (n * 31 + id.charCodeAt(i)) % 1000003; return n; };
const nombreDe = (x) => plain(x.label).replace(/[^a-z0-9ñ]+/g, ' ').trim();
function conLasSuyas(theme, casa) {
  if (!theme || theme === 'mio') return casa;
  const suyas = mio.items(theme); if (!suyas.length) return casa;
  // Si una de la app se llama igual, se queda la suya: dos con el mismo nombre confundirían
  const nom = new Set(suyas.filter((x) => !x.sinNombre).map(nombreDe)), otras = casa.filter((x) => !nom.has(nombreDe(x)));
  if (!settings().mias[theme]) return [...otras, ...suyas];
  const n = mio.distintas(suyas, LLENO).length;
  return n >= LLENO ? suyas : [...suyas, ...otras.map((x) => [revuelto(x.id), x]).sort((a, b) => a[0] - b[0]).slice(0, LLENO - n).map(([, x]) => x)];
}
// ¿Salen solo las suyas en este tema?
export const soloSuyas = (theme) => !!settings().mias[theme] && mio.items(theme).length > 0;

export const C = {
  get db() { return DB; },
  // «Lo mío» son las fotos de Nuria: no están en los paquetes ni en all(), solo si se pide su tema
  items(theme, f = () => true) { return (theme === 'mio' ? mio.items() : DB.byTheme[theme] || []).filter(f); },
  all(f = () => true) { return DB.items.filter(f); },
  // Las de un tema, para jugar: las de la app y las que Nuria haya puesto en él o, si lo ha pedido, solo las suyas
  img(theme, f = () => true) { return conLasSuyas(theme, C.imgDeCasa(theme)).filter(f); },
  // Solo las de la app: a distancia, el otro dispositivo no tiene las suyas
  imgDeCasa(theme, f = () => true) { const b = get('broken', {}); return C.items(theme, (x) => !!x.img && !b[x.id] && f(x)); },
  byId(id) { return DB.byId[id] || mio.item(id); },
  words(theme) { return DB.words[theme] || []; },
  allWords() { return Object.values(DB.words).flat(); },
  // Vocabulario específico de un tema (o de todos): términos propios y nombres propios, con definición
  terms(theme) { return pickTheme(DB.dict && DB.dict.lexico, theme); },
  names(theme) { return pickTheme(DB.dict && DB.dict.propios, theme); },
  // Palabras corrientes del diccionario relacionadas con un tema, sin definición
  related(theme) { return DB.dict && DB.dict.base && DB.dict.base[theme] ? DB.dict.base[theme].split(' ').map((w) => ({ w })) : []; },
  cards(theme) { return DB.cards[theme] || []; },
  get lang() { return DB.lang || {}; },
  // Diccionario de los juegos de palabras (palabras sin tildes, con ñ)
  dict() {
    if (!DICT) {
      const d = DB.dict || { all: '', common: '' };
      const all = new Set(d.all ? d.all.split(' ') : []);
      const common = d.common ? d.common.split(' ') : [];
      for (const w of common) all.add(w);
      for (const o of C.allWords()) { const n = plain(o.w); if (/^[a-zñ]{3,10}$/.test(n)) all.add(n); }
      for (const o of C.terms()) { const n = plain(o.w); if (/^[a-zñ]{3,10}$/.test(n)) all.add(n); }
      let pre = null, more = null;
      const themes = {};
      const dict = DICT = {
        all, common, has: (w) => all.has(w),
        // ¿Se da por buena si la escribe Nuria? Más amplio que has(): todo el diccionario RLA-ES, nombres propios
        // y jerga de los temas, y cualquier palabra de las fichas de contenido. El juego nunca propone estas palabras.
        accepts(w) { return all.has(w) || dict.more().includes(` ${w} `); },
        more() { if (more === null) more = extraWords(d); return more; },
        prefixes() { return pre || (pre = startsOf(all)); },
        // Solo las palabras de una temática (sin temática, este mismo diccionario)
        of(theme) { return !theme ? dict : themes[theme] || (themes[theme] = themeDict(d, theme)); },
        // Temáticas a las que pertenece una palabra: «cirio» → semanasanta
        themesOf: (w) => Object.keys(d.temas || {}).filter((t) => dict.of(t).accepts(w)),
      };
      // Se prepara en un momento libre para que la primera palabra no espere
      (window.requestIdleCallback || ((f) => setTimeout(f, 900)))(() => dict.more());
    }
    return DICT;
  },
  themes() { return Object.keys(DB.byTheme); },
  // Índice de los artículos del día, por fecha de estreno
  get arts() { const p = DB.packs.articulos; return (p && p.arts) || []; },
  imageUrls() { const b = get('broken', {}), cu = (DB.packs.cuadros || {}).cuadros || []; return [...new Set([...cu.flatMap((c) => [c.img, c.par]), ...[...C.arts, ...DB.items].filter((x) => x.img && !b[x.id]).map((x) => x.img)])]; },
};
// Quita tildes y diéresis pero conserva la ñ
export function plain(w) { return String(w).toLowerCase().replace(/ñ/g, '\u0001').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\u0001/g, 'ñ'); }

// ---- Imágenes sin conexión ----
export async function missingImages(urls) {
  if (!hasCache) return [];
  const c = await caches.open(IC);
  const keys = new Set((await c.keys()).map((r) => r.url));
  return urls.filter((u) => !keys.has(new URL(u, location.href).href));
}
// Si la miniatura falla (p. ej. el original es más pequeño), se guarda el original bajo la misma dirección.
// Si el archivo ya no existe en Wikimedia, la imagen se aparta de los ejercicios.
export async function precacheImages(urls, onProgress, { concurrency = 3 } = {}) {
  if (!hasCache || !urls.length) return { ok: 0, fail: 0 };
  const c = await caches.open(IC);
  const broken = get('broken', {});
  // «#directo»: sw.js no interviene. Con cientos de imágenes pasando por él, no podría cambiarse a una versión nueva hasta el final
  const grab = async (u) => { try { return await fetch(u + '#directo', { mode: 'cors', credentials: 'omit' }); } catch (e) { return null; } };
  let i = 0, ok = 0, fail = 0;
  async function worker() {
    while (i < urls.length) {
      const u = urls[i++];
      const r = await grab(u);
      let saved = false;
      if (r && r.ok) { await c.put(u, r); saved = true; }
      else if (r && r.status >= 400 && r.status !== 429 && r.status !== 503) {
        const it = DB && (DB.byImg[u] || C.arts.find((x) => x.img === u));
        if (it && it.orig) {
          const r2 = await grab(it.orig);
          if (r2 && r2.ok && +(r2.headers.get('content-length') || 0) < 15e6) { await c.put(u, r2); saved = true; }
          else if (r2 && r2.status === 404 && r.status === 404) broken[it.id] = Date.now();
        }
      }
      if (saved) ok++; else fail++;
      onProgress && onProgress(ok + fail, urls.length);
    }
  }
  await Promise.all(Array.from({ length: concurrency }, worker));
  set('broken', broken);
  return { ok, fail };
}

// ---- Contenido nuevo ----
// Mira si se han publicado artículos, retos o imágenes y guarda lo que haya cambiado, paquete a paquete y solo si es válido.
// No cambia lo que se está usando: para eso, loadContent() cuando contentWaiting(). Devuelve los títulos de lo que ha
// llegado y de lo que no. Sin conexión da error, y todo sigue igual.
export async function fetchContent() {
  const m = await published(), news = [], failed = [];
  if (!m) return { news, failed };
  const man = m.data, had = Object.fromEntries(saved.packs.map((p) => [p.id, p]));
  if (man.version === saved.version && man.packs.length === saved.packs.length && man.packs.every((p) => had[p.id] && had[p.id].version === p.version)) return { news, failed };
  const packs = [];
  for (const p of man.packs) {
    const old = had[p.id];
    if (old && old.version === p.version) { packs.push(p); continue; }
    try {
      const url = `content/packs/${p.file}`, pk = await cachedJSON(url, { fresh: true });
      if (validatePack(pk.data).version !== p.version) throw new Error(`${p.file} todavía no es el nuevo`);
      await store(CC, url, pk.txt);
      packs.push(p); news.push(p.title || p.id);
    } catch (e) { console.warn(e); failed.push(p.title || p.id); if (old) packs.push(old); }
  }
  if (failed.length && !news.length) return { news, failed };
  saved = { ...man, version: failed.length ? saved.version : man.version, packs };
  await store(CC, MAN, JSON.stringify(saved));
  return { news, failed };
}
export const contentWaiting = () => !!DB && saved !== DB.manifest;
