// La letra de las canciones de Nuria: entenderla cuando la pega (un verso por renglón, o un archivo .lrc con sus tiempos), buscarla
// dentro de la propia canción y guardarla. Va en una base aparte (nuria-karaoke), por el identificador que cada canción tiene en el piano bar.
import { toca } from '../union/avisos.js';
const BASE = 'nuria-karaoke'; let bd = null;
const espera = (r) => new Promise((ok, mal) => { r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error); });
function abre() {
  if (bd) return Promise.resolve(bd);
  return new Promise((ok, mal) => {
    const r = indexedDB.open(BASE, 1); r.onupgradeneeded = () => r.result.createObjectStore('letras', { keyPath: 'id' });
    r.onsuccess = () => { bd = r.result; bd.onversionchange = () => { bd.close(); bd = null; }; bd.onclose = () => { bd = null; }; ok(bd); }; r.onerror = () => mal(r.error); r.onblocked = () => mal(new Error('ocupada'));
  });
}
// Una letra guardada: { id, versos: [{ texto, estrofa, t (segundos, o null si falta marcarlo), sil }], ajuste (segundos), sin (si la canta sin letra) }
export const leeTodas = async () => { const b = await abre(); return espera(b.transaction('letras').objectStore('letras').getAll()); }; // falla si no se puede leer
export const todas = () => leeTodas().catch(() => []);
export const letraDe = async (id) => { const b = await abre(); return espera(b.transaction('letras').objectStore('letras').get(id)); };
const cambia = async (fn) => { const b = await abre(), t = b.transaction('letras', 'readwrite'); fn(t.objectStore('letras')); await new Promise((ok, mal) => { t.oncomplete = ok; t.onerror = t.onabort = () => mal(t.error || new Error('sin sitio')); }); };
export const guardaLetra = async (l) => { await cambia((s) => s.put(l)); toca(); };
export const quitaLetras = (ids) => cambia((s) => ids.forEach((id) => s.delete(id)));
export const marcada = (l) => !!l && (l.sin || (l.versos.length > 0 && l.versos.every((v) => v.t != null)));

// ---------- Entender lo que se pega ----------
const MARCA = /\[(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?\]/g, seg = (m, s, f) => +m * 60 + +s + (f ? +f / 10 ** f.length : 0);
export function deTexto(txt) {
  txt = String(txt || '').replace(/\r\n?/g, '\n').replace(/[\u200b\ufeff]/g, '');
  const conTiempos = (txt.match(MARCA) || []).length >= 2, l = []; let estrofa = 0, vacia = true;
  const des = +((/\[offset:\s*([+-]?\d+)\s*\]/i.exec(txt) || [])[1] || 0) / 1000;
  for (const cruda of txt.split('\n')) {
    const ts = [...cruda.matchAll(MARCA)].map((m) => Math.max(0, seg(m[1], m[2], m[3]) - des)); let t = cruda.replace(MARCA, '').trim();
    // «[Estribillo]», «[ar: …]»: no se cantan
    if (/^\[[^\]]*\]$/.test(t) || /^\((bis|estribillo|x\s?\d|\d\s?x)\)$/i.test(t)) t = '';
    const sueltas = [...t.matchAll(/<(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?>\s*([^<]*)/g)].map((m) => ({ t: seg(m[1], m[2], m[3]) - des, txt: m[4] })).filter((x) => x.txt.trim()); t = t.replace(/<\d[\d:.]*>/g, '').replace(/\s+/g, ' ').trim();
    if (!t) { if (!vacia) estrofa++; vacia = true; if (conTiempos && ts.length) l.push({ corte: ts[0] }); continue; }
    if (conTiempos && !ts.length) continue; vacia = false;
    for (const x of conTiempos ? ts : [null]) l.push({ texto: t, estrofa, t: x, ...(sueltas.length > 1 && ts.length === 1 ? { pal: sueltas } : {}) });
  }
  if (!conTiempos) return l;
  l.sort((a, b) => (a.t ?? a.corte) - (b.t ?? b.corte));
  // Un tiempo sin texto dice dónde acaba el verso de antes. Las repeticiones de estribillo se quedan en su sitio: las estrofas se cuentan otra vez
  const v = []; for (const x of l) { if (x.texto) v.push(x); else if (v.length) v[v.length - 1].fin = x.corte; }
  let e = 0; v.forEach((x, i) => { if (i && (x.estrofa !== v[i - 1].estrofaDe || (v[i - 1].fin && x.t - v[i - 1].fin > 3))) e++; x.estrofaDe = x.estrofa; x.estrofa = e; }); v.forEach((x) => { delete x.estrofaDe; });
  return v;
}
// Lo que necesita el escenario: cada verso con lo que dura. Entre verso y verso, lo que se tarda más o menos en cantarlo
export function paraCantar(versos, dur) {
  return versos.map((v, i) => {
    const sig = i < versos.length - 1 ? versos[i + 1].t : dur || v.t + 8, tope = Math.max(0.3, sig - v.t), d = Math.min(tope, v.fin ? v.fin - v.t : 1.2 + v.texto.length * 0.14), o = { t: v.t, d, texto: v.texto, estrofa: v.estrofa, quien: '', sil: null };
    if (v.pal) o.sil = v.pal.map((p, k) => ({ t: p.t, d: Math.max(0.08, (k < v.pal.length - 1 ? v.pal[k + 1].t : Math.min(sig, p.t + 1.2)) - p.t), txt: p.txt.replace(/\s+$/, ' ') })); return o;
  });
}

// ---------- La letra que algunas canciones llevan dentro ----------
const cadena = (u, cod) => new TextDecoder(cod === 0 ? 'windows-1252' : cod === 2 ? 'utf-16be' : cod === 3 ? 'utf-8' : u[0] === 0xFE && u[1] === 0xFF ? 'utf-16be' : 'utf-16le').decode(u).replace(/^\ufeff/, '');
const corta = (u, i, cod) => { if (cod === 1 || cod === 2) { while (i + 1 < u.length && (u[i] || u[i + 1])) i += 2; return [i, i + 2]; } while (i < u.length && u[i]) i++; return [i, i + 1]; };
const tiempo = (s) => `[${String(Math.floor(s / 60)).padStart(2, '0')}:${(s % 60).toFixed(2).padStart(5, '0')}]`;
async function deMp3(blob) { // ID3v2: el cuadro USLT es la letra y el SYLT, la letra con sus tiempos
  const c = new Uint8Array(await blob.slice(0, 10).arrayBuffer()); if (c[0] !== 0x49 || c[1] !== 0x44 || c[2] !== 0x33 || c[3] < 3) return '';
  const sin = (u, i) => (u[i] << 21) | (u[i + 1] << 14) | (u[i + 2] << 7) | u[i + 3], u = new Uint8Array(await blob.slice(10, 10 + Math.min(sin(c, 6), 12e6)).arrayBuffer()), v = new DataView(u.buffer); let p = 0, llana = '', con = '';
  if (c[5] & 0x40) p = c[3] === 4 ? sin(u, 0) : v.getUint32(0) + 4;
  while (p + 10 < u.length && u[p]) {
    const id = String.fromCharCode(...u.subarray(p, p + 4)), n = c[3] === 4 ? sin(u, p + 4) : v.getUint32(p + 4), x = u.subarray(p + 10, p + 10 + n); p += 10 + n; if (n <= 0) break;
    if (id === 'USLT') { const [, de] = corta(x, 4, x[0]); llana = cadena(x.subarray(de), x[0]).replace(/\0+$/, ''); }
    if (id === 'SYLT' && x[4] === 2) { let i = corta(x, 6, x[0])[1], t = ''; const w = new DataView(x.buffer, x.byteOffset, x.byteLength); while (i < x.length - 4) { const [a, z] = corta(x, i, x[0]), q = cadena(x.subarray(i, a), x[0]); if (z + 4 > x.length) break; t += tiempo(w.getUint32(z) / 1000) + q.trim() + '\n'; i = z + 4; } if (t.split('\n').length > 5) con = t; }
  }
  return con || llana;
}
async function deMp4(blob) { // moov › udta › meta › ilst › ©lyr › data
  const lee = async (de, n) => new DataView(await blob.slice(de, de + n).arrayBuffer()), nom = (v, i) => String.fromCharCode(v.getUint8(i), v.getUint8(i + 1), v.getUint8(i + 2), v.getUint8(i + 3));
  let p = 0, mo = null; for (let k = 0; k < 40 && p + 8 < blob.size; k++) { const v = await lee(p, 16); let n = v.getUint32(0); if (n === 1) n = Number(v.getBigUint64(8)); if (n < 8) break; if (nom(v, 4) === 'moov') { mo = [p, Math.min(n, 30e6)]; break; } p += n; }
  if (!mo) return ''; const v = await lee(...mo);
  const busca = (de, fin, camino) => { let i = de; while (i + 8 <= fin) { const n = v.getUint32(i); if (n < 8) return ''; if (nom(v, i + 4) === camino[0]) { if (camino.length === 1) return new TextDecoder().decode(new Uint8Array(v.buffer, i + 16, n - 16)); const r = busca(i + 8 + (camino[0] === 'meta' ? 4 : 0), Math.min(fin, i + n), camino.slice(1)); if (r) return r; } i += n; } return ''; };
  return busca(8, v.byteLength, ['udta', 'meta', 'ilst', '\u00a9lyr', 'data']);
}
export async function incrustada(blob) {
  try { const c = new Uint8Array(await blob.slice(0, 12).arrayBuffer()), t = c[0] === 0x49 && c[1] === 0x44 ? await deMp3(blob) : String.fromCharCode(...c.slice(4, 8)) === 'ftyp' ? await deMp4(blob) : ''; return t.split('\n').filter((x) => x.trim()).length > 3 ? t : ''; } catch (e) { return ''; }
}
