// Las canciones de «Lo mío» en «Parejas de sonidos» (js/ex/musica.js), a solas y entre varios.
import * as mio from './mio.js';
import { settings } from './store.js';
import { shuffle, pick } from './util.js';

let ultimos = []; // los trozos de la partida anterior, para no repetirlos si hay más
// n trozos distintos. juntas: cuántos puede haber como mucho de la misma canción (en los niveles altos, varios: es lo más difícil)
function trozos(n, juntas = 1) {
  const canc = shuffle(mio.lasCanciones()).map((f) => { const l = mio.trozosDe(f), v = l.filter((x) => !ultimos.includes(x)); return [...shuffle(v), ...shuffle(l.filter((x) => !v.includes(x)))]; });
  // Primero las canciones que no han salido en la partida anterior
  const nuevas = (l) => !l.some((x) => ultimos.includes(x));
  canc.sort((a, b) => nuevas(b) - nuevas(a));
  const out = [], cabe = Math.max(juntas, Math.ceil(n / Math.max(1, canc.length)));
  if (juntas > 1) for (const l of canc) { for (const x of l.slice(0, cabe)) if (out.length < n) out.push(x); }
  else for (let v = 0; v < 3 && out.length < n; v++) for (const l of canc) if (l[v] && out.length < n) out.push(l[v]);
  return out;
}
// Las parejas de una partida. niv: [parejas, máximo de cada grupo, grupos]; catalogo(niv): las que elige musica.js de la ópera y
// la zarzuela. Con la temática «Lo mío», todas suyas y, si no llegan, se completa; sin elegirla, se cuela alguna
export function reparte(niv, theme, catalogo) {
  const [p, max, grupos] = niv, hay = mio.nTrozos();
  let k = 0, l = [];
  if (theme === 'mio') { k = Math.min(p, hay); l = trozos(k, grupos === 1 ? 2 : 1); }
  else if (hay && settings().themes.mio > 0) {
    const gusto = settings().themes.mio;
    // En los últimos niveles todas tienen que parecerse: o son todas suyas, o ninguna
    if (grupos === 1) { if (hay >= p && Math.random() < gusto * .12) l = trozos(p, 2); }
    else { k = Math.min(Math.max(1, Math.round((p * gusto) / 6)), max + 1, mio.lasCanciones().length); l = trozos(pick(gusto > 1 ? [k, k, k - 1] : [k, k - 1])); }
  }
  let otras = l.length < p ? catalogo([p - l.length, max, Math.min(4, Math.max(grupos, 2))]) : [];
  if (!otras) { otras = catalogo(niv); l = []; }
  if (!otras) return null;
  if (l.length) ultimos = l;
  return shuffle([...l.map((clip) => ({ clip })), ...otras]);
}
export const suya = (tok) => !!tok.clip && mio.esMia(tok.clip);
const minuto = (clip) => { const s = mio.cancionDe(clip).frag[+clip.slice(-1)] || 0; return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
export const nombre = (clip) => (mio.cancionDe(clip) || { nombre: 'Una canción tuya' }).nombre;
// Fila del final: título y, debajo, quién canta y de qué momento es el trozo
export const fila = (clip) => { const f = mio.cancionDe(clip); return { id: clip, t: nombre(clip), s: f ? [f.autor, f.frag.length > 1 ? (f.autor ? 'minuto ' : 'Minuto ') + minuto(clip) : ''].filter(Boolean).join(', ') || 'Canción tuya' : '' }; };
export const cartel = (toks) => { const n = toks.filter(suya).length; return n === toks.length ? 'Son trozos de tus canciones.' : n ? 'Hay ópera, zarzuela y trozos de tus canciones.' : 'Son grabaciones de ópera y zarzuela.'; };
