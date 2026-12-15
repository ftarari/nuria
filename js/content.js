// Carga y actualización del contenido (paquetes JSON + imágenes)
import { get, set } from './store.js';

const CC = 'nuria-content';   // caché de paquetes
const IC = 'nuria-img';       // caché de imágenes
const hasCache = typeof caches !== 'undefined';
let DB = null;
let DICT = null;
// Versión mínima del contenido que necesita esta versión de la aplicación
const NEED = '2026.12.15';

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
  const db = { manifest, packs: {}, items: [], byId: {}, byImg: {}, byTheme: {}, lang: null, dict: null, classify: {}, chrono: {}, words: {}, sentences: {}, texts: {}, cards: {} };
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
    for (const k of ['classify', 'chrono', 'words', 'sentences', 'texts', 'cards']) db[k][th] = (db[k][th] || []).concat(p[k] || []);
  }
  DICT = null;
  return db;
}

export async function loadContent() {
  let m = await cachedJSON('content/manifest.json');
  // Tras actualizar la aplicación, el contenido guardado puede ser de una versión anterior
  if (m.fromCache && String(m.data.version || '') < NEED) {
    try { m = await cachedJSON('content/manifest.json', { fresh: true }); } catch (e) { /* sin conexión: se usa lo guardado */ }
  }
  if (!m.fromCache) await store(CC, 'content/manifest.json', m.txt);
  const man = m.data;
  const fresh = !m.fromCache;
  const packs = [];
  for (const p of man.packs) {
    const url = `content/packs/${p.file}`;
    try {
      let pk = await cachedJSON(url);
      if (pk.fromCache && fresh && pk.data.version !== p.version) pk = await cachedJSON(url, { fresh: true });
      if (!pk.fromCache) await store(CC, url, pk.txt);
      packs.push(validatePack(pk.data));
    } catch (e) { console.warn(e); }
  }
  DB = build(packs, man);
  set('contentVersion', man.version);
  return { db: DB, firstRun: !m.fromCache };
}

async function store(cacheName, url, body) {
  if (!hasCache) return;
  try { const c = await caches.open(cacheName); await c.put(url, new Response(body, { headers: { 'Content-Type': 'application/json' } })); } catch (e) {}
}

export const C = {
  get db() { return DB; },
  items(theme, f = () => true) { return (DB.byTheme[theme] || []).filter(f); },
  all(f = () => true) { return DB.items.filter(f); },
  img(theme, f = () => true) { const b = get('broken', {}); return C.items(theme, (x) => !!x.img && !b[x.id] && f(x)); },
  allImg(f = () => true) { const b = get('broken', {}); return DB.items.filter((x) => !!x.img && !b[x.id] && f(x)); },
  byId(id) { return DB.byId[id]; },
  classify(theme) { return DB.classify[theme] || []; },
  chrono(theme) { return DB.chrono[theme] || []; },
  words(theme) { return DB.words[theme] || []; },
  allWords() { return Object.values(DB.words).flat(); },
  sentences(theme) { return DB.sentences[theme] || []; },
  texts(theme) { return DB.texts[theme] || []; },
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
      let pre = null;
      DICT = {
        all, common, has: (w) => all.has(w),
        prefixes() { if (!pre) { pre = new Set(); for (const w of all) for (let i = 1; i <= w.length; i++) pre.add(w.slice(0, i)); } return pre; },
      };
    }
    return DICT;
  },
  themes() { return Object.keys(DB.byTheme); },
  imageUrls() { const b = get('broken', {}); return [...new Set(DB.items.filter((x) => x.img && !b[x.id]).map((x) => x.img))]; },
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
  const grab = async (u) => { try { return await fetch(u, { mode: 'cors', credentials: 'omit' }); } catch (e) { return null; } };
  let i = 0, ok = 0, fail = 0;
  async function worker() {
    while (i < urls.length) {
      const u = urls[i++];
      const r = await grab(u);
      let saved = false;
      if (r && r.ok) { await c.put(u, r); saved = true; }
      else if (r && r.status >= 400 && r.status !== 429 && r.status !== 503) {
        const it = DB && DB.byImg[u];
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

// ---- Botón «Actualizar contenido» ----
// Descarga el índice publicado, valida cada paquete y solo entonces lo guarda.
// Si algo falla, se conserva lo que había.
export async function updateContent(onProgress) {
  const report = { newPacks: [], updated: [], errors: [], images: { ok: 0, fail: 0 }, version: null };
  let man;
  try { man = (await cachedJSON('content/manifest.json', { fresh: true })); }
  catch (e) { throw new Error('No hay conexión o el servidor no responde. Tu contenido sigue igual.'); }
  const manifest = man.data;
  if (!manifest || !Array.isArray(manifest.packs)) throw new Error('El índice de contenido no es válido. Tu contenido sigue igual.');
  const oldMan = DB ? DB.manifest : { packs: [] };
  const oldV = Object.fromEntries((oldMan.packs || []).map((p) => [p.id, p.version]));
  const fresh = [];
  for (const p of manifest.packs) {
    const url = `content/packs/${p.file}`;
    if (oldV[p.id] === p.version) continue;
    try {
      const pk = await cachedJSON(url, { fresh: true });
      validatePack(pk.data);
      fresh.push({ url, txt: pk.txt, p });
      (oldV[p.id] == null ? report.newPacks : report.updated).push(p.title || p.id);
    } catch (e) {
      report.errors.push(`${p.title || p.id}: ${e.message}`);
    }
  }
  // Guardar solo los paquetes válidos; si uno falla se conserva su versión anterior
  for (const f of fresh) await store(CC, f.url, f.txt);
  const kept = [];
  for (const p of manifest.packs) {
    if (oldV[p.id] === p.version || fresh.find((f) => f.p.id === p.id)) kept.push(p);
    else { const o = (oldMan.packs || []).find((x) => x.id === p.id); if (o) kept.push(o); }
  }
  const merged = { ...manifest, packs: kept };
  await store(CC, 'content/manifest.json', JSON.stringify(merged));
  const { db } = await loadContent();
  report.version = merged.version;
  const miss = await missingImages(C.imageUrls());
  if (miss.length) report.images = await precacheImages(miss, onProgress);
  report.total = db.items.length;
  return report;
}
