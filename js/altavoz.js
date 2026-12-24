// Salida de audio que comparten la música de fondo y los efectos. Los juegos de música (sonido.js) y el pueblo (ambiente.js)
// tienen la suya. Se apaga sola cuando nadie la usa, para no gastar batería.
let AC = null, reloj = 0;
const usan = new Set();
const Ctor = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);

export const altavoz = () => AC;
// Hay que llamarla después de un toque: antes, los navegadores no dejan sonar nada
export function enciende() {
  if (!Ctor) return null;
  if (!AC) {
    aDiscrecion();
    try { AC = new Ctor({ latencyHint: 'interactive' }); } catch (e) { return null; }
  }
  if (AC.state !== 'running') AC.resume().catch(() => {});
  apaga();
  return AC;
}
// En iPhone: que respete el interruptor de silencio y no corte lo que esté sonando en otra app
export function aDiscrecion() { try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch (e) { /* no lo tiene */ } }
// quien: 'musica'… Mientras alguien lo tenga ocupado, no se apaga
export function ocupa(quien, si) { if (si) usan.add(quien); else usan.delete(quien); apaga(); }
function apaga() {
  clearTimeout(reloj);
  if (!usan.size) reloj = setTimeout(() => { if (AC && AC.state === 'running' && !usan.size) AC.suspend().catch(() => {}); }, 15000);
}
