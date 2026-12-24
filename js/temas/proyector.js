// El proyector de los cines del pueblo: pasa una película en un dibujo que se pega en una pantalla en 3D, con su cartón de título y su «Fin».
// Los archivos se piden enteros y solo cuando hacen falta; el service worker (sw.js) los guarda para la próxima vez, también sin conexión.
import * as THREE from '../lib/three.min.js';
import { fuerza } from '../ambiente-volumen.js';
import { letras } from '../visitas/laminas.js';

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

export const W = 480, H = 360; const SERIF = 'Fraunces,Georgia,serif';
// Un cartón como los del cine mudo
export function carton(g, L, w = W, h = H) {
  g.save(); g.scale(w / W, h / H); g.fillStyle = '#100E0D'; g.fillRect(0, 0, W, H); g.strokeStyle = '#D8CDB4'; g.lineWidth = 2; g.strokeRect(20, 20, W - 40, H - 40); g.lineWidth = 1; g.strokeRect(26, 26, W - 52, H - 52);
  for (const [x, y, a] of [[26, 26, 0], [W - 26, 26, 1], [W - 26, H - 26, 2], [26, H - 26, 3]]) { g.save(); g.translate(x, y); g.rotate((a * Math.PI) / 2); g.beginPath(); g.moveTo(0, 34); g.bezierCurveTo(26, 34, 30, 30, 30, 0); g.moveTo(0, 22); g.bezierCurveTo(14, 22, 20, 18, 20, 0); g.stroke(); g.beginPath(); g.arc(11, 11, 3, 0, 7); g.fillStyle = '#D8CDB4'; g.fill(); g.restore(); }
  L.forEach(([s, y, alto, peso = 600]) => letras(g, s, W / 2, y, alto, 0xF1E9D6, { fuente: SERIF, peso, ancho: W - 90 })); g.restore();
}
const titulo = (p) => [[p.titulo, 156, 40, 700], [`de ${p.de}`, 210, 19, 500], [String(p.anyo), 246, 19, 500]];

// peli: de js/temas/cartelera.js · quieto: sin movimiento, solo una foto
export function crearProyector({ peli, quieto = false, rotulo = 4.5 }) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = tex.magFilter = THREE.LinearFilter;
  let P = null, v = null, foto = null, fase = '', t = 0, turno = 0, ultimo = -1, vivo = true, vol = 0, nueva = false, pide = false;
  const pinta = (im) => { const e = Math.max(W / (im.videoWidth || im.width), H / (im.videoHeight || im.height)), a = W / e, b = H / e; g.drawImage(im, ((im.videoWidth || im.width) - a) / 2, ((im.videoHeight || im.height) - b) / 2, a, b, 0, 0, W, H); tex.needsUpdate = nueva = true; }, escribe = (L) => { carton(g, L); tex.needsUpdate = nueva = true; };
  const quita = () => { if (!v) return; v.pause(); v.removeAttribute('src'); v.load(); v = null; };
  function pon(p) {
    const n = ++turno; P = p; quita(); fase = 'rotulo'; t = 0; ultimo = -1; foto = null; pide = false; escribe(titulo(p)); imagen(fotoDe(p.id)).then((im) => { if (n !== turno || !vivo || !im) return; foto = im; if (quieto || fase === 'foto') { fase = 'foto'; pinta(im); } });
  }
  // La película entera se pide al empezar a verla, no antes
  function busca() { if (pide || quieto) return; pide = true; const n = turno; trae(peliDe(P.id)).then((u) => { if (n !== turno || !vivo) return; v = document.createElement('video'); v.playsInline = true; v.muted = true; v.preload = 'auto'; v.src = u; v.onerror = () => { if (n === turno && vivo) falla(); }; }).catch(() => { if (n === turno && vivo) falla(); }); }
  function falla() { quita(); fase = 'foto'; if (foto) pinta(foto); }
  const echa = () => { const p = v.play(); if (p) p.catch(() => { if (v && !v.muted) { v.muted = true; v.play().catch(() => {}); } }); };
  const suena = () => { if (!v) return; const f = visor.abierto ? 0 : Math.min(1, vol * fuerza()); if (f > 0.004) { v.volume = f; if (v.muted) { v.muted = false; if (fase === 'peli' && v.paused) echa(); } } else if (!v.muted) v.muted = true; };
  const alVer = () => { if (v && fase === 'peli') { if (document.hidden) v.pause(); else echa(); } }; document.addEventListener('visibilitychange', alVer);
  pon(peli);
  return {
    tex, get peli() { return P; }, get fase() { return fase; }, pon,
    // dt: segundos · volumen: de 0 a 1, según lo cerca que se esté. Devuelve true si hay imagen nueva
    paso(dt, volumen = 0) {
      nueva = false; vol = volumen; if (quieto) return false; t += dt; busca(); suena();
      if (fase === 'rotulo' && t > rotulo && v && v.readyState >= 2) { fase = 'peli'; ultimo = -1; echa(); }
      else if (fase === 'peli' && v) { if (v.ended) { fase = 'fin'; t = 0; escribe([['Fin', 184, 62, 700]]); } else if (v.readyState >= 2 && Math.abs(v.currentTime - ultimo) > 0.045) { ultimo = v.currentTime; pinta(v); } }
      else if (fase === 'fin' && t > 4) { fase = 'rotulo'; t = 0; escribe(titulo(P)); v.currentTime = 0; }
      return nueva;
    },
    calla() { vol = 0; suena(); }, suelta() { vivo = false; turno++; quita(); document.removeEventListener('visibilitychange', alVer); tex.dispose(); },
  };
}
