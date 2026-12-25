// Aspecto de la app: paleta, claro u oscuro, tipografía, dibujo del azulejo y cantidad de movimiento.
// Todo se aplica con atributos en <html>; los colores de cada paleta están en css/temas.css.
import { settings } from './store.js';
import { enEste } from './util.js';

// [id, nombre, de dónde sale, colores de la muestra (principal, secundario, acento), color de la barra del móvil claro/oscuro]
export const PALETAS = [
  ['olivar', 'Olivar', 'Verde y marfil', ['#0B5D3B', '#1B2945', '#D9AC55'], ['#FCF9F2', '#141B17']],
  ['azulejo', 'Azulejo', 'Azul cobalto', ['#1C4E8C', '#1A2C4E', '#E0A24A'], ['#F7F9FC', '#161A1F']],
  ['rio', 'Río', 'El azul verdoso del Guadalquivir', ['#0D6870', '#16323F', '#DB9C5C'], ['#F6FAFA', '#121B1C']],
  ['albero', 'Albero', 'Tierra y ocre', ['#9A4B17', '#3E2A1E', '#E0B04A'], ['#FEF8EE', '#1F1814']],
  ['terciopelo', 'Terciopelo', 'Burdeos y oro', ['#7E1F33', '#3A1B2A', '#D9AC55'], ['#FEF7F6', '#1F1718']],
  ['nazareno', 'Nazareno', 'Morado y oro', ['#5E2F78', '#2A1D45', '#D2A752'], ['#FAF8FB', '#1B181E']],
  ['buganvilla', 'Buganvilla', 'Rosa intenso', ['#A62A66', '#43203F', '#E3A352'], ['#FDF7FA', '#1F171A']],
  ['celuloide', 'Celuloide', 'Blanco y negro', ['#363B43', '#1F2328', '#BB9C60'], ['#FAF9F7', '#151A1F']],
];
export const MODOS = [['claro', 'Claro'], ['oscuro', 'Oscuro'], ['auto', enEste('Como el móvil')]];
// [id, nombre, descripción, familia de los títulos, familia del texto]
export const LETRAS = [
  ['clasica', 'Clásica', 'La de siempre en NurIA', 'Fraunces', 'Figtree'],
  ['moderna', 'Moderna', 'Títulos limpios y geométricos', 'Outfit', 'Figtree'],
  ['amable', 'Amable', 'De formas redondas', 'Nunito', 'Nunito'],
  ['cartel', 'De cartel', 'Títulos elegantes, como los de un teatro', 'Playfair Display', 'Figtree'],
  ['libro', 'De libro', 'Pensada para leer textos largos', 'Literata', 'Literata'],
  ['clara', 'Muy clara', 'Letras anchas y separadas, fáciles de leer', 'Lexend', 'Lexend'],
];
export const DIBUJOS = [['laceria', 'Lacería'], ['azahar', 'Azahar'], ['abanicos', 'Abanicos'], ['lunares', 'Lunares'], ['liso', 'Liso']];
export const MOVIMIENTOS = [
  ['vivo', 'Mucho', 'Con saltos, chispas y confeti'],
  ['normal', 'Normal', 'Las piezas se deslizan y encajan'],
  ['poco', 'Sin movimiento', 'Todo cambia al momento'],
];

const mq = (q) => { try { return matchMedia(q); } catch (e) { return { matches: false }; } };
const mReduce = mq('(prefers-reduced-motion: reduce)'), mDark = mq('(prefers-color-scheme: dark)');
export const systemReduced = () => mReduce.matches;

// Movimiento que toca: el elegido en Ajustes o, si no se ha elegido, normal (ninguno si el móvil pide reducirlo)
export function motion(s = settings()) {
  if (MOVIMIENTOS.some(([k]) => k === s.motion)) return s.motion;
  return s.reduceMotion || mReduce.matches ? 'poco' : 'normal';
}
export const isDark = (s = settings()) => s.mode === 'oscuro' || (s.mode === 'auto' && mDark.matches);

export function applyTheme(s = settings()) {
  const r = document.documentElement;
  const pal = PALETAS.find(([k]) => k === s.palette) || PALETAS[0];
  const dark = isDark(s);
  r.dataset.paleta = pal[0];
  if (dark) r.dataset.oscuro = ''; else delete r.dataset.oscuro;
  r.dataset.letra = LETRAS.some(([k]) => k === s.font) ? s.font : 'clasica';
  r.dataset.dibujo = DIBUJOS.some(([k]) => k === s.pattern) ? s.pattern : 'laceria';
  const m = motion(s);
  r.dataset.mov = m;
  r.classList.toggle('rm', m === 'poco');
  r.classList.toggle('ts2', s.textSize === 2);
  r.classList.toggle('ts3', s.textSize === 3);
  const meta = document.querySelector('meta[name=theme-color]');
  if (meta) meta.content = pal[4][dark ? 1 : 0];
}
// Si el móvil cambia entre claro y oscuro (o pide menos movimiento) con la app abierta
for (const q of [mReduce, mDark]) if (q.addEventListener) q.addEventListener('change', () => applyTheme());
