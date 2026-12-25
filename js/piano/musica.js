// Lo que suena en el piano bar del pueblo: una canción detrás de otra, de la casa, de las de Nuria o de una de sus listas. Solo hay un
// aparato de música, que comparten la sala (js/piano/sala.js) y el panel donde se elige (js/piano/panel.js); suena mientras lo pida alguno.
import { settings } from '../store.js';
import { fuerza } from '../ambiente-volumen.js';
import { CASA, deCasa } from './casa.js';
import * as A from './almacen.js';

export const pieza = (id) => (String(id).startsWith('casa-') ? deCasa(id) : A.cancion(id));
// Las canciones de un sitio: 'casa', 'mias' o el id de una lista
export const idsDe = (de) => (de === 'casa' ? CASA.map((p) => p.id) : de === 'mias' ? A.canciones().map((p) => p.id) : ((A.lista(de) || {}).ids || []).filter(pieza));
export const nombreDe = (de) => (de === 'casa' ? 'La música de la casa' : de === 'mias' ? 'Todas tus canciones' : (A.lista(de) || {}).nombre || '');

// ---------- Por dónde iba ----------
// En este aparato y fuera de la copia de seguridad, como los audios
const SITIO = 'nuria-piano', E = { de: 'casa', id: CASA[0].id, t: 0, azar: false, una: false };
try { const x = JSON.parse(localStorage.getItem(SITIO)); if (x && typeof x.id === 'string' && typeof x.de === 'string') Object.assign(E, { de: x.de, id: x.id, t: +x.t || 0, azar: !!x.azar, una: !!x.una }); } catch (e) {}
let dicho = 0; const guarda = (ya) => { if (!ya && Math.abs(E.t - dicho) < 5) return; dicho = E.t; try { localStorage.setItem(SITIO, JSON.stringify({ ...E, t: Math.round(E.t) })); } catch (e) {} };

// ---------- El aparato ----------
let a = null, url = '', puesta = '', pedida = 0, quiere = true, espera = false, aviso = '', fallos = 0, sala = 0, orden = []; const pide = new Set(), oyen = new Set();
const dice = (q = {}) => { for (const f of [...oyen]) f(q); };
export const alCambiar = (f) => { oyen.add(f); return () => { oyen.delete(f); }; };
const debe = () => pide.size > 0 && quiere && !document.hidden;
const nivel = () => { const p = pieza(E.id); return Math.max(0, Math.min(1, (p && p.vol != null ? p.vol : 0.5) * fuerza() * (pide.has('panel') ? Math.max(0.8, sala) : sala))); };
export const callada = () => settings().sound === false || fuerza() === 0;
export const estado = () => ({ ...E, pieza: pieza(E.id), quiere: quiere && pide.size > 0, suena: !!a && !a.paused && puesta === E.id, espera, aviso, t: a && puesta === E.id ? a.currentTime : E.t, dur: (a && puesta === E.id && Number.isFinite(a.duration) && a.duration) || (pieza(E.id) || {}).dur || 0 });

function crea() {
  a = new Audio(); a.preload = 'auto';
  a.addEventListener('ended', () => { dice({ acaba: true }); if (E.una) { a.currentTime = 0; toca(); } else sigue(1); });
  a.addEventListener('timeupdate', () => { if (puesta !== E.id || a.paused) return; E.t = a.currentTime; guarda(); });
  for (const e of ['playing', 'pause', 'durationchange']) a.addEventListener(e, () => dice());
  a.addEventListener('error', () => { if (a.getAttribute('src')) falla('Esta canción no se puede poner en este dispositivo.'); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (!a.paused) a.pause(); guarda(true); } else toca(); });
}
const suelta = () => { if (url.startsWith('blob:')) { const u = url; setTimeout(() => URL.revokeObjectURL(u), 3000); } url = ''; };
// Los navegadores no dejan sonar nada hasta que se toca la pantalla: si no ha podido, lo intenta con el toque siguiente
let otra = false; const conToque = () => { if (otra) return; otra = true; document.addEventListener('pointerdown', () => { otra = false; toca(); }, { once: true, capture: true }); };
function toca() {
  if (!debe()) { if (a && !a.paused) a.pause(); return; }
  if (puesta !== E.id) return void pon();
  if (!url) return; a.volume = nivel();
  if (a.paused) a.play().then(() => { fallos = 0; aviso = ''; }).catch((e) => { if (e && e.name === 'NotAllowedError') conToque(); });
}
// Busca el audio de la que toca y la pone
async function pon() {
  if (!a) crea(); const p = pieza(E.id), n = ++pedida; if (!p) return void (idsDe(E.de).length ? sigue(1) : cambia('casa', CASA[0].id));
  a.pause(); suelta(); puesta = E.id; espera = true; dice();
  try {
    const b = p.casa ? await fetch(p.url).then((r) => { if (!r.ok) throw new Error(`${p.url}: ${r.status}`); return r.blob(); }) : await A.audio(p.id); if (n !== pedida) return;
    url = URL.createObjectURL(b); a.src = url; const t = E.t; if (t > 3 && t < (p.dur || 0) - 8) a.addEventListener('loadedmetadata', () => { if (n === pedida) a.currentTime = t; }, { once: true });
    espera = false; toca(); dice(); titula(p);
  } catch (e) { if (n === pedida) falla(p.casa ? 'La música de la casa se descarga la primera vez que suena, y ahora no hay conexión.' : 'Esta canción no se ha podido abrir.'); }
}
// Si una no se puede poner, pasa a la siguiente; si no se puede ninguna, lo dice
function falla(por) { espera = false; aviso = por; fallos++; puesta = ''; suelta(); dice(); if (fallos < Math.min(12, idsDe(E.de).length)) setTimeout(() => { if (debe()) sigue(1); }, 400); else { fallos = 0; quiere = false; dice(); } }
function cambia(de, id, t = 0) { if (de !== E.de) orden = []; Object.assign(E, { de, id, t }); guarda(true); if (pide.size) toca(); dice(); }

// ---------- El orden ----------
const baraja = (l) => { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
function cola() {
  const l = idsDe(E.de); if (!E.azar) return l; const hay = new Set(l);
  orden = orden.filter((x) => hay.has(x)); const ya = new Set(orden), faltan = l.filter((x) => !ya.has(x));
  if (faltan.length) orden = orden.length ? [...orden, ...baraja(faltan)] : [...(hay.has(E.id) ? [E.id] : []), ...baraja(faltan.filter((x) => x !== E.id))]; return orden;
}
function sigue(d) { const l = cola(); if (!l.length) return void cambia('casa', CASA[0].id); const i = l.indexOf(E.id); if (l.length === 1 && i === 0) { if (puesta === E.id && a) { a.currentTime = 0; E.t = 0; toca(); } else cambia(E.de, l[0]); return; } cambia(E.de, l[i < 0 ? 0 : (i + d + l.length) % l.length]); }

// ---------- Los mandos ----------
// Pone una canción y, detrás, las demás del mismo sitio
export function ponla(id, de) { fallos = 0; aviso = ''; quiere = true; if (id === E.id && de === E.de && puesta === id && url) { toca(); dice(); return; } cambia(de, id); }
export function ponEntera(de) { const l = idsDe(de); if (!l.length) return; if (E.azar) { E.de = de; E.id = ''; orden = []; } ponla(E.azar ? l[Math.floor(Math.random() * l.length)] : l[0], de); }
export function alterna() { if (quiere && a && !a.paused) { quiere = false; a.pause(); guarda(true); } else { quiere = true; fallos = 0; aviso = ''; toca(); } dice(); }
export const siguiente = () => { quiere = true; fallos = 0; sigue(1); };
export const anterior = () => { quiere = true; fallos = 0; if (a && puesta === E.id && a.currentTime > 4) { a.currentTime = 0; E.t = 0; toca(); dice(); } else sigue(-1); };
export function salta(t) { E.t = t; if (a && puesta === E.id && url) { a.currentTime = t; dice(); } }
export function azar(si = !E.azar) { E.azar = si; orden = []; guarda(true); dice(); }
export function repite(si = !E.una) { E.una = si; guarda(true); dice(); }

// quien: 'sala' o 'panel'. En la sala empieza a sonar sola al entrar; en el panel, abierto desde fuera, solo si se elige algo
export async function empieza(quien) { if (quien === 'panel' && !pide.size) quiere = false; if (quien === 'sala') quiere = true; pide.add(quien); await A.carga(); if (!pide.has(quien)) return; if (!pieza(E.id)) { const l = idsDe(E.de); if (l.length) E.id = l[0]; else Object.assign(E, { de: 'casa', id: CASA[0].id }); E.t = 0; } toca(); dice(); }
export function acaba(quien) { pide.delete(quien); if (!pide.size) { if (a) a.pause(); guarda(true); if ('mediaSession' in navigator) navigator.mediaSession.metadata = null; } else toca(); dice(); }
// Lo fuerte que se oye en la sala, según lo cerca que se esté del piano
export function oido(v) { sala = v; if (a && !a.paused) { const n = nivel(); if (Math.abs(a.volume - n) > 0.004) a.volume = n; } }
A.alCambiar((q) => { if (q.quitadas && q.quitadas.includes(E.id)) { if (pide.size && quiere) sigue(1); else { const l = idsDe(E.de); E.t = 0; if (l.length) E.id = l[0]; else Object.assign(E, { de: 'casa', id: CASA[0].id }); puesta = ''; if (a) a.pause(); suelta(); guarda(true); } } dice(); });

// El título y los mandos en el aviso del móvil, y en las teclas de música del ordenador
function titula(p) {
  if (!('mediaSession' in navigator) || !window.MediaMetadata) return; try {
    navigator.mediaSession.metadata = new MediaMetadata({ title: p.titulo, artist: p.autor || '', album: 'Piano bar', artwork: [{ src: new URL('../../icons/icon-192.png', import.meta.url).href, sizes: '192x192', type: 'image/png' }] });
    for (const [k, f] of [['play', () => { if (!quiere) alterna(); }], ['pause', () => { if (quiere) alterna(); }], ['nexttrack', siguiente], ['previoustrack', anterior]]) navigator.mediaSession.setActionHandler(k, f);
  } catch (e) {}
}
