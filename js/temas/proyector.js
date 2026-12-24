// El proyector de los cines del pueblo: pasa una película en un dibujo que se pega en una pantalla en 3D, con su cartón de título y su «Fin».
// Los archivos se piden enteros y solo cuando hacen falta; el service worker (sw.js) los guarda para la próxima vez, también sin conexión.
import * as THREE from '../lib/three.min.js';
import { fuerza } from '../ambiente-volumen.js';
import { letras } from '../visitas/laminas.js';
import { vaPor, escucha, enVela } from './mia.js';

const raiz = new URL('../../', import.meta.url).href;
export const fotoDe = (id) => `${raiz}pelis/${id}.jpg`;
export const peliDe = (id) => `${raiz}pelis/${id}.mp4`;
export const cantoDe = (id) => `${raiz}funciones/${id}.mp3`;
// Un archivo de sonido o de vídeo, listo para usar. En memoria quedan los dos últimos
const HAY = new Map();
export function trae(url) {
  if (HAY.has(url)) { const p = HAY.get(url); HAY.delete(url); HAY.set(url, p); return p; }
  const p = fetch(url).then((r) => { if (!r.ok) throw new Error(`${url}: ${r.status}`); return r.blob(); }).then((b) => URL.createObjectURL(b)); HAY.set(url, p); p.catch(() => { if (HAY.get(url) === p) HAY.delete(url); });
  if (HAY.size > 2) { const [u, q] = HAY.entries().next().value; HAY.delete(u); q.then((x) => setTimeout(() => URL.revokeObjectURL(x), 4000)).catch(() => {}); } return p;
}
// Mientras hay un visor abierto, las pantallas del pueblo se callan
export const visor = { abierto: false };
export const imagen = (u) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = u; });
// Una foto de la película, para su cartel. La de una propia (mia.js) sale del mismo vídeo
export const fotoPeli = (p) => (p.propia ? p.foto : imagen(fotoDe(p.id)));

export const W = 480, H = 360; const SERIF = 'Fraunces,Georgia,serif';
// Un cartón como los del cine mudo
export function carton(g, L, w = W, h = H) {
  g.save(); g.scale(w / W, h / H); g.fillStyle = '#100E0D'; g.fillRect(0, 0, W, H); g.strokeStyle = '#D8CDB4'; g.lineWidth = 2; g.strokeRect(20, 20, W - 40, H - 40); g.lineWidth = 1; g.strokeRect(26, 26, W - 52, H - 52);
  for (const [x, y, a] of [[26, 26, 0], [W - 26, 26, 1], [W - 26, H - 26, 2], [26, H - 26, 3]]) { g.save(); g.translate(x, y); g.rotate((a * Math.PI) / 2); g.beginPath(); g.moveTo(0, 34); g.bezierCurveTo(26, 34, 30, 30, 30, 0); g.moveTo(0, 22); g.bezierCurveTo(14, 22, 20, 18, 20, 0); g.stroke(); g.beginPath(); g.arc(11, 11, 3, 0, 7); g.fillStyle = '#D8CDB4'; g.fill(); g.restore(); }
  L.forEach(([s, y, alto, peso = 600]) => letras(g, s, W / 2, y, alto, 0xF1E9D6, { fuente: SERIF, peso, ancho: W - 90 })); g.restore();
}
// Un título largo, en dos renglones
const parte = (s) => { if (s.length < 22 || !s.includes(' ')) return [s]; let m = 0; for (let i = 0; i < s.length; i++) if (s[i] === ' ' && Math.abs(i - s.length / 2) < Math.abs(m - s.length / 2)) m = i; return [s.slice(0, m), s.slice(m + 1)]; };
export const titulo = (p) => { if (!p.propia) return [[p.titulo, 156, 40, 700], [`de ${p.de}`, 210, 19, 500], [String(p.anyo), 246, 19, 500]]; const L = parte(p.titulo); return [['Sesión especial', 108, 19, 500], ...L.map((s, i) => [s, 176 + (i - (L.length - 1) / 2) * 44, 38, 700]), ['Una película de Nuria', 250, 19, 500]]; };

// peli: de js/temas/cartelera.js · quieto: sin movimiento, solo una foto
export function crearProyector({ peli, quieto = false, rotulo = 4.5 }) {
  // Una película propia se ve entera, con franjas negras si hace falta, y con más detalle que las antiguas
  const mide = (p) => { const w = !p.propia ? W : matchMedia('(pointer:coarse)').matches ? 768 : 960; if (c.width !== w) { c.width = w; c.height = (w * H) / W; if (tex) tex.dispose(); } };
  const c = document.createElement('canvas'); let tex = null; c.width = W; c.height = H; const g = c.getContext('2d'); tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = tex.magFilter = THREE.LinearFilter;
  let P = null, v = null, cedida = false, foto = null, fase = '', t = 0, turno = 0, ultimo = -1, vivo = true, vol = 0, nueva = false, pide = false;
  const fija = () => quieto && !P.propia, pinta = (im) => { const x = im.videoWidth || im.width, y = im.videoHeight || im.height, w = c.width, hh = c.height; if (P.propia) { const e = Math.min(w / x, hh / y); g.fillStyle = '#000'; g.fillRect(0, 0, w, hh); g.drawImage(im, (w - x * e) / 2, (hh - y * e) / 2, x * e, y * e); } else { const e = Math.max(w / x, hh / y), a = w / e, b = hh / e; g.drawImage(im, (x - a) / 2, (y - b) / 2, a, b, 0, 0, w, hh); } tex.needsUpdate = nueva = true; }, escribe = (L) => { carton(g, L, c.width, c.height); tex.needsUpdate = nueva = true; };
  const quita = () => { if (!v) return; v.pause(); v.removeAttribute('src'); v.load(); v = null; };
  function pon(p) {
    const n = ++turno; if (P && P.propia) enVela(false); P = p; mide(p); quita(); cedida = false; fase = 'rotulo'; t = 0; ultimo = -1; foto = null; pide = false; escribe(titulo(p)); fotoPeli(p).then((im) => { if (n !== turno || !vivo || !im) return; foto = im; if (fija() || (fase === 'foto' && !p.propia)) { fase = 'foto'; pinta(im); } });
  }
  // La película entera se pide al empezar a verla, no antes
  function busca() { if (pide || fija()) return; pide = true; const n = turno, p = P; (p.propia ? Promise.resolve(p.url) : trae(peliDe(p.id))).then((u) => { if (n !== turno || !vivo) return; v = document.createElement('video'); v.playsInline = true; v.muted = true; v.preload = 'auto'; if (p.propia) v.onloadedmetadata = () => { if (v && p.t > 0) v.currentTime = p.t; }; v.src = u; v.onerror = () => { if (n === turno && vivo) falla(); }; }).catch(() => { if (n === turno && vivo) falla(); }); }
  function falla() { quita(); fase = 'foto'; if (P.propia) { enVela(false); escribe([['La película ya no se puede abrir', 160, 25, 600], ['Vuelve a elegirla', 206, 21, 500]]); } else if (foto) pinta(foto); }
  const echa = () => { const p = v.play(); if (p) p.catch(() => { if (v && !v.muted) { v.muted = true; v.play().catch(() => {}); } }); };
  const suena = () => { if (!v) return; const f = visor.abierto ? 0 : Math.min(1, vol * fuerza()); if (f > 0.004) { v.volume = f; if (v.muted) { v.muted = false; if (fase === 'peli' && v.paused) echa(); } } else if (!v.muted) v.muted = true; };
  const alVer = () => { if (v && fase === 'peli') { if (document.hidden) v.pause(); else echa(); } }; document.addEventListener('visibilitychange', alVer);
  pon(peli);
  return {
    tex, get peli() { return P; }, get fase() { return fase; }, pon,
    // dt: segundos · volumen: de 0 a 1, según lo cerca que se esté. Devuelve true si hay imagen nueva
    paso(dt, volumen = 0) {
      nueva = false; vol = volumen; if (fija()) return false; const propia = P.propia; busca(); suena();
      // La propia se para mientras se ve de cerca (visor.js), y después sigue desde donde se dejó
      if (propia && visor.abierto) { if (v && !v.paused) v.pause(); cedida = true; return false; } t += dt;
      if (cedida && v && v.readyState) { cedida = false; if (fase !== 'fin') v.currentTime = P.t; if (fase === 'peli') echa(); }
      if (fase === 'rotulo' && t > rotulo && v && v.readyState >= 2) { fase = 'peli'; ultimo = -1; echa(); }
      else if (fase === 'peli' && v) { if (propia) { enVela(!v.ended); if (v.ended) vaPor(P, 0); else if (!v.seeking) { vaPor(P, v.currentTime); escucha(P, v); } } if (v.ended) { fase = 'fin'; t = 0; escribe([['Fin', 184, 62, 700]]); } else if (v.readyState >= 2 && Math.abs(v.currentTime - ultimo) > (propia ? 0.03 : 0.045)) { ultimo = v.currentTime; pinta(v); } }
      else if (fase === 'fin' && t > 4) { fase = 'rotulo'; t = 0; escribe(titulo(P)); v.currentTime = 0; }
      return nueva;
    },
    calla() { vol = 0; suena(); }, suelta() { vivo = false; turno++; if (P.propia) enVela(false); quita(); document.removeEventListener('visibilitychange', alVer); tex.dispose(); },
  };
}
