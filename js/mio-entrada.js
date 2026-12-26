// Añadir a «Lo mío»: se eligen muchas fotos y canciones de una vez, y aquí se preparan de una en una mientras se sigue usando
// la app. De cada foto se guarda una copia reducida (sin la fecha ni el lugar que lleve dentro) y su miniatura.
import * as mio from './mio.js';
import { clara } from './laminas.js';
import { enEste } from './util.js';

const LADO = 1280, MINI = 260, MAXF = 1000, MAXC = 300;
const FOTO = /\.(jpe?g|png|webp|gif|bmp|avif|heic|heif)$/i, SON = /\.(mp3|m4a|aac|ogg|oga|opus|wav|flac|weba|amr|wma|mka)$/i;
export const tipoDe = (f) => (/^image\//.test(f.type) || FOTO.test(f.name) ? 'foto' : /^audio\/|^application\/ogg/.test(f.type) || SON.test(f.name) ? 'cancion' : null);

// Para no guardar dos veces lo mismo: el tamaño y una huella del principio y del final del archivo
async function huella(f) {
  const b = await new Blob([f.slice(0, 65536), f.slice(Math.max(0, f.size - 65536))]).arrayBuffer();
  const d = crypto.subtle ? new Uint8Array(await crypto.subtle.digest('SHA-256', b)) : new Uint8Array(b).slice(-32);
  return `${f.size}-${[...d.slice(0, 16)].map((x) => x.toString(16).padStart(2, '0')).join('')}`;
}
// El nombre del archivo solo sirve si lo ha puesto una persona («Boda de Ana.jpg»), no la cámara («IMG_2034.jpg») ni la página de
// donde se ha bajado («images (3).jpg»). Los únicos números largos que se admiten son años («Copa del Rey 1977», «Temporada 1976-77»)
const DE_NADIE = /^(img|dsc|dcim|pxl|mvimg|screenshot|captura|received|snapchat|burst|pano|descarga|download|unnamed|sin t[ií]tulo)\b|whatsapp|^(photo|images?|im[aá]gen(es)?|fotos?|picture|oip)[\s\d]*$/i;
const DE_CAMARA = /^[A-Z]{2,4} ?\d+$/, FECHA = /\d{4} \d\d? \d\d?\b|\b\d\d? \d\d? \d{4}/, ANO = /\b(1[89]\d\d|20[0-3]\d)(\/(\d\d){1,2})?\b/g;
export function nombreFoto(n) {
  const s = n.normalize('NFC').replace(/\.[a-z0-9]{2,5}$/i, '').replace(/_+/g, ' ').replace(/\b((?:1[89]|20)\d\d)-(\d{4}|\d\d)(?![\d-])/g, '$1/$2').replace(/-+/g, ' ').replace(/\s+/g, ' ').replace(/\s*\(\d+\)$/, '').trim();
  const sinAno = s.replace(ANO, ' ');
  if (DE_NADIE.test(s) || DE_CAMARA.test(s) || FECHA.test(s) || /\d{3}/.test(sinAno) || !/[a-záéíóúñü]{3}/i.test(sinAno) || s.length > 40) return '';
  return s[0].toUpperCase() + s.slice(1);
}

const lienzo = (w, h) => (typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h }));
const jpeg = (c, q) => (c.convertToBlob ? c.convertToBlob({ type: 'image/jpeg', quality: q }) : new Promise((ok, mal) => c.toBlob((b) => (b ? ok(b) : mal(new Error('sin foto'))), 'image/jpeg', q)));
async function abreFoto(f) {
  try { return await createImageBitmap(f, { imageOrientation: 'from-image' }); }
  catch (e) { // algún formato que el navegador solo abre como imagen
    const u = URL.createObjectURL(f), im = new Image();
    try { await new Promise((ok, mal) => { im.onload = ok; im.onerror = mal; im.src = u; }); return im; } finally { setTimeout(() => URL.revokeObjectURL(u), 1000); }
  }
}
// Un resumen de 64 bits de cómo es la foto (si cada punto es más claro que el de al lado, en 9 × 8), para reconocer las que
// son casi iguales, como las de una ráfaga: salen todas, pero nunca dos en la misma partida
function resumen(im) {
  const c = lienzo(9, 8), x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, 9, 8);
  const d = x.getImageData(0, 0, 9, 8).data, g = (i) => .3 * d[i * 4] + .59 * d[i * 4 + 1] + .11 * d[i * 4 + 2]; let s = '';
  for (let r = 0; r < 8; r++) { let b = 0; for (let q = 0; q < 8; q++) b = b * 2 + (g(r * 9 + q) > g(r * 9 + q + 1) ? 1 : 0); s += b.toString(16).padStart(2, '0'); }
  return s;
}
async function foto(f, h) {
  let im;
  try { im = await abreFoto(f); } catch (e) { throw new Error(enEste('formato que este móvil no puede leer')); }
  const W = im.naturalWidth || im.width, H = im.naturalHeight || im.height, reduce = async (max, q) => {
    const k = Math.min(1, max(W, H)), c = lienzo(Math.max(1, Math.round(W * k)), Math.max(1, Math.round(H * k))), x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); // los PNG transparentes, sobre blanco
    x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height);
    return { b: await jpeg(c, q), w: c.width, h: c.height };
  };
  if (Math.max(W, H) < 300) { im.close && im.close(); throw Object.assign(new Error('pequeña'), { pequena: true }); }
  const g = await reduce((a, b) => LADO / Math.max(a, b), 0.84), m = await reduce((a, b) => MINI / Math.min(a, b), 0.76), luz = clara(im) ? 1 : 0, ve = resumen(im);
  im.close && im.close();
  const id = mio.nuevoId('foto');
  await mio.guarda({ id, tipo: 'foto', nombre: nombreFoto(f.name || ''), t: Date.now(), huella: h, w: g.w, h: g.h, luz, ve, mini: m.b, peso: g.b.size + m.b.size }, [[id, g.b]]);
  return id;
}
async function cancion(f, h) {
  const S = await import('./mio-sonido.js'), c = await S.prepara(f), id = mio.nuevoId('cancion');
  await mio.guarda({ id, tipo: 'cancion', nombre: (c.titulo && c.titulo[0].toUpperCase() + c.titulo.slice(1)) || `Canción ${mio.lasCanciones().length + 1}`, autor: c.autor, dur: c.dur, iguales: c.iguales, frag: c.ini.map((x) => Math.round(x)), t: Date.now(), huella: h, peso: c.blobs.reduce((a, b) => a + b.size, 0) }, c.blobs.map((b, i) => [`${id}-${i}`, b]));
}

// ---------- La cola ----------
// Solo hay una; si se añaden más mientras trabaja, se ponen al final
export const cola = { activa: false, hechas: 0, total: 0, ahora: null };
let espera = [], parar = false, res = null;
const oyen = new Set();
export const alCambiar = (f) => { oyen.add(f); return () => oyen.delete(f); };
const avisa = (fin = null) => { for (const f of [...oyen]) f(cola, fin); };
export function para() { parar = true; espera = []; }

export async function anade(files) {
  const l = [...files].filter((f) => tipoDe(f) && !/(^|\/)\./.test(f.webkitRelativePath || f.name));
  const otros = files.length - l.length;
  espera.push(...l); cola.total += l.length;
  if (cola.activa) { res.otros += otros; avisa(); return; }
  if (!l.length) { avisa({ fotos: 0, canciones: 0, repetidas: 0, pequenas: 0, malas: [], otros, llena: false, parada: false, nuevas: [] }); return; }
  Object.assign(cola, { activa: true, hechas: 0, total: l.length }); parar = false;
  res = { fotos: 0, canciones: 0, repetidas: 0, pequenas: 0, malas: [], otros, llena: false, parada: false, nuevas: [] };
  let luz = null; // que no se apague la pantalla mientras tanto
  try { luz = await navigator.wakeLock.request('screen'); } catch (e) {}
  const ya = mio.huellas();
  while (espera.length && !parar) {
    const f = espera.shift(), t = tipoDe(f);
    cola.ahora = t; avisa();
    try {
      if (t === 'foto' ? mio.lasFotos().length >= MAXF : mio.lasCanciones().length >= MAXC) { res.tope = t; cola.hechas++; continue; }
      let h; try { h = await huella(f); } catch (e) { throw new Error('no se ha podido abrir'); }
      if (ya.has(h)) res.repetidas++;
      else if (t === 'foto') { res.nuevas.push(await foto(f, h)); ya.add(h); res.fotos++; } else { await cancion(f, h); ya.add(h); res.canciones++; }
    } catch (e) {
      if (e && e.name === 'QuotaExceededError') { res.llena = true; espera = []; break; }
      if (e && e.pequena) res.pequenas++; else { console.warn('lo mío', f.name, e); res.malas.push([f.name || 'Sin nombre', (e && e.message) || 'no se ha podido abrir']); }
    }
    cola.hechas++; avisa();
    await new Promise((r) => setTimeout(r));
  }
  try { luz && luz.release(); } catch (e) {}
  res.parada = parar;
  const fin = res; Object.assign(cola, { activa: false, hechas: 0, total: 0, ahora: null }); res = null;
  avisa(fin);
}
// «12 fotos y 3 canciones»
export const cuantas = (f, c) => [f && `${f} ${f === 1 ? 'foto' : 'fotos'}`, c && `${c} ${c === 1 ? 'canción' : 'canciones'}`].filter(Boolean).join(' y ') || 'nada';
