// La película propia: un vídeo de este aparato que se pone en el cine del pueblo.
// Se abre directamente de su archivo: no se copia, no se guarda y no se manda a ningún sitio. Al cerrar la app se olvida, y otro día se vuelve a elegir.
// De una vez para otra solo queda por dónde iba, con un número en lugar del nombre, y fuera de la copia de seguridad.
import { h, toast, sinToast } from '../ui.js';

let P = null, n = 0; const PUESTA = new Set(); // en qué cines está puesta: 'peli' es la sala, y 'verano', el de verano
export const mia = () => P;
export const miaEn = (que) => (P && PUESTA.has(que) ? P : null);
export const ponMia = (que) => { if (P) PUESTA.add(que); };
export const quitaMia = (que) => { PUESTA.delete(que); };

// ---------- Elegirla ----------
// En Android, pidiendo solo vídeos se abre la galería, donde no salen las películas descargadas; con otro tipo más, el selector de archivos
const TIPOS = /Android/.test(navigator.userAgent) ? 'video/*,application/octet-stream' : 'video/*,.mkv,.m4v';
const pide = () => new Promise((ok) => {
  document.querySelectorAll('input.ct-in').forEach((x) => x.remove()); const i = h('input', { type: 'file', class: 'ct-in', hidden: true, accept: TIPOS }), ya = (f) => { i.remove(); ok(f || null); };
  i.addEventListener('change', () => ya(i.files[0])); i.addEventListener('cancel', () => ya(null)); document.body.append(i); i.click();
});
const espera = (v, bien, seg) => new Promise((ok) => { let t = 0; const fin = (r) => { clearTimeout(t); v.removeEventListener(bien, si); v.removeEventListener('error', no); ok(r); }, si = () => fin('bien'), no = () => fin('mal'); v.addEventListener(bien, si); v.addEventListener('error', no); t = setTimeout(() => fin('tarde'), seg * 1000); });
const MAL = 'Este dispositivo no sabe abrir ese vídeo. Prueba con uno en formato MP4, que es el de los vídeos del móvil.', TARDE = 'Ese vídeo tarda demasiado en abrirse. Si está en la nube, descárgalo antes en este dispositivo.', CANCION = 'Eso es una canción o una grabación, no un vídeo.';

// Abre el selector y comprueba que el vídeo se ve, no solo que su archivo se entiende. Devuelve null si no se elige nada, { mal: por qué no se puede } o { peli }
export async function eligeMia() {
  const f = await pide(); if (!f) return null; const reloj = setTimeout(() => toast('Abriendo la película…', 6000), 900), v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto';
  // Hay formatos que el navegador sabe abrir, pero no se atreve por el nombre: a la segunda se le dice que es un MP4 (es el mismo archivo, sin copiarlo)
  let url = '', r = 'mal'; for (const q of [f, f.slice(0, f.size, 'video/mp4')]) { url = URL.createObjectURL(q); v.src = url; r = await espera(v, 'loadedmetadata', 25); if (r === 'bien' && v.videoWidth && v.readyState < 2 && await espera(v, 'loadeddata', 5) === 'mal') r = 'mal'; if (r !== 'mal') break; URL.revokeObjectURL(url); }
  clearTimeout(reloj); sinToast(); const vale = r === 'bien' && v.videoWidth > 0; if (!vale) { v.removeAttribute('src'); v.load(); URL.revokeObjectURL(url); return { mal: r === 'tarde' ? TARDE : /^audio/.test(f.type) || (r === 'bien' && /\.(mp3|m4a|ogg|opus|wav|flac)$/i.test(f.name)) ? CANCION : MAL }; }
  const dur = Number.isFinite(v.duration) ? v.duration : 0, vieja = P, clave = huella(f), t = recuerdo(clave); if (vieja) setTimeout(() => URL.revokeObjectURL(vieja.url), 4000);
  P = { id: `mia-${++n}`, propia: true, titulo: tituloDe(f.name), url, dur, r: Math.min(3, Math.max(0.4, v.videoWidth / v.videoHeight)), tinta: 0x2E3F63, clave, t: dur && t < dur - 20 ? t : 0 };
  P.foto = retrata(v, dur).catch(() => null).finally(() => { v.removeAttribute('src'); v.load(); }); return { peli: P };
}

// Un momento de la película que no esté a oscuras, para el cartel
async function retrata(v, dur) {
  const e = 480 / Math.max(v.videoWidth, v.videoHeight), c = document.createElement('canvas'), m = document.createElement('canvas'); c.width = Math.round(v.videoWidth * e); c.height = Math.round(v.videoHeight * e); m.width = m.height = 8; const g = c.getContext('2d'), q = m.getContext('2d', { willReadFrequently: true }); let hay = false;
  for (const x of [0.12, 0.3, 0.5]) { v.currentTime = dur ? dur * x : 1; if (await espera(v, 'seeked', 6) !== 'bien') break; g.drawImage(v, 0, 0, c.width, c.height); hay = true; q.drawImage(c, 0, 0, 8, 8); const d = q.getImageData(0, 0, 8, 8).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] + d[i + 1] + d[i + 2]; if (s / 192 > 38) break; } return hay ? c : null;
}

// ---------- El título, sacado del nombre del archivo ----------
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export function tituloDe(nombre) {
  let s = nombre.replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[._+]+/g, ' ').replace(/[\s([-]*\b(2160p|1080p|1080i|720p|576p|480p|4k|uhd|[xh] ?26[45]|hevc|blu-?ray|b[dr]rip|dvd-?rip|web-?rip|web-?dl|hdtv|hdrip|xvid|divx)\b.*$/i, '').replace(/\[[^\]]*\]/g, ' ').replace(/\s+/g, ' ').replace(/^[\s-]+|[\s-]+$/g, '');
  const camara = /^(vid|mov|img|pxl|dsc|mvi|dji|gopr|video|vídeo|whatsapp video|screen ?recording|record)?[\s-]*[\d\s():-]*(wa\d+|at [\d\s:]+|am|pm|ts|\(\d+\)|~\d+)?$/i, f = /(?:^|\D)(20\d\d)[- ]?([01]\d)[- ]?([0-3]\d)(?!\d{3})/.exec(s);
  if (f && +f[2] >= 1 && +f[2] <= 12 && (/^\d{8}/.test(s) || camara.test(s.replace(/[\d-]{6,}/g, '')))) return `Vídeo del ${+f[3]} de ${MESES[f[2] - 1]} de ${f[1]}`;
  if (!s || /^(vid|mov|img|pxl|dsc|mvi|dji|gopr|video|vídeo|whatsapp video|screen ?recording)[\s-]*[\d\s():-]*$/i.test(s)) return 'Un vídeo tuyo';
  s = s[0].toUpperCase() + s.slice(1); return s.length > 64 ? s.slice(0, 62).replace(/\s+\S*$/, '') + '…' : s;
}
export const dura = (s) => { if (s < 55) return `${Math.max(1, Math.round(s))} s`; const m = Math.max(1, Math.round(s / 60)), q = Math.floor(m / 60); return q ? `${q} h${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`; };

// ---------- Por dónde iba ----------
// [[huella, segundos]…], de las diez últimas
const SITIO = 'nuria-cine', lista = () => { try { const L = JSON.parse(localStorage.getItem(SITIO)); return Array.isArray(L) ? L.filter(Array.isArray) : []; } catch (e) { return []; } }, huella = (f) => { let a = 7; for (const c of `${f.name}|${f.size}`) a = (a * 31 + c.codePointAt(0)) >>> 0; return a; };
const recuerdo = (k) => { const r = lista().find((x) => x[0] === k); return r && r[1] > 20 ? r[1] : 0; }; let dicho = 0;
export function vaPor(p, t) { p.t = t; if (Math.abs(t - dicho) < 5 && t) return; dicho = t; try { localStorage.setItem(SITIO, JSON.stringify([[p.clave, Math.round(t)], ...lista().filter((x) => x[0] !== p.clave)].slice(0, 10))); } catch (e) {} }

// ---------- Mientras se ve ----------
// Hay vídeos que se ven y no se oyen, porque su sonido va en un formato que el navegador no abre: mejor decirlo
export function escucha(p, v) { if (p.oido || v.muted || v.paused || v.currentTime - (p.desde ?? (p.desde = v.currentTime)) < 4) return; p.oido = true; if (v.webkitAudioDecodedByteCount === 0 || v.mozHasAudio === false) toast('No se oye: la película no trae sonido, o este dispositivo no sabe abrirlo.', 7000); }
// Que la pantalla no se apague a mitad de la película
let L = null, quiere = false, pidiendo = false;
export function enVela(si) { quiere = si; if (!si) { if (L) L.release().catch(() => {}); L = null; return; } if (L || pidiendo || !navigator.wakeLock || document.hidden) return; pidiendo = true; navigator.wakeLock.request('screen').then((x) => { pidiendo = false; if (!quiere) return void x.release(); L = x; x.addEventListener('release', () => { if (L === x) L = null; }); }).catch(() => { setTimeout(() => { pidiendo = false; }, 20000); }); }
