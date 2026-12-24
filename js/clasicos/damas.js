// Las damas: el tablero y las piezas. Las reglas y los rivales están en damas-reglas.js; tocar, mover y animar, en tablero.js.
import { esc } from '../util.js';
import { reglas } from './damas-reglas.js';
import { tablero, dosBandos } from './tablero.js';

export const BANDOS = [{ c: '#D8B36A', t: '#3A2A06' }, { c: '#5A3A2E', t: '#fff' }];
const M = 22, C = 100, L = 800 + M * 2;
// Madera clara y oscura, con veta y marco. Lo usan también el ajedrez y otros tableros de cuadros
export function cuadros({ claro = '#EBCB94', oscuro = '#8E5B34', n = 8, letras = false } = {}) {
  const W = n * C + M * 2, s = [`<defs><linearGradient id="tb-ma" x2="1" y2="1"><stop offset="0" stop-color="#7A4A26"/><stop offset=".5" stop-color="#5C3519"/><stop offset="1" stop-color="#44260F"/></linearGradient></defs><rect width="${W}" height="${W}" rx="26" fill="url(#tb-ma)"/><rect x="${M - 5}" y="${M - 5}" width="${n * C + 10}" height="${n * C + 10}" rx="5" fill="none" stroke="#D9A93A" stroke-width="2.500" opacity=".75"/>`];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const o = (x + y) % 2, k = (x * 7 + y * 13) % 5, X = M + x * C, Y = M + y * C;
    s.push(`<rect x="${X}" y="${Y}" width="${C + .5}" height="${C + .5}" fill="${o ? oscuro : claro}"/><path d="M${X} ${Y + 18 + k * 6}q50 ${k * 4 - 8} 100 0M${X} ${Y + 58 + k * 5}q50 ${8 - k * 3} 100 2" fill="none" stroke="${o ? '#000' : '#7A4A1E'}" stroke-opacity="${o ? .1 : .12}" stroke-width="3"/>`);
  }
  // letras: 0 vistas desde las blancas, 1 desde las negras
  if (letras !== false) for (let i = 0; i < 8; i++) s.push(`<text class="tb-let${i % 2 ? '' : ' o'}" x="${M + i * C + 93}" y="${M + 793}" text-anchor="end">${'abcdefgh'[letras ? 7 - i : i]}</text><text class="tb-let${i % 2 ? ' o' : ''}" x="${M + 7}" y="${M + i * C + 26}">${letras ? i + 1 : 8 - i}</text>`);
  return s.join('');
}
export const casilla = (p) => [M + (p % 8) * C + C / 2, M + (p >> 3) * C + C / 2];
export const LADO = L;

// Una pieza torneada; la dama son dos, una encima de otra, con una corona
const TONO = [{ a: '#FFFDF4', b: '#F1E3C0', c: '#CDAF77', d: '#8F6F3A', e: '#B4904F' }, { a: '#7B5245', b: '#4B2E26', c: '#2D1A15', d: '#170C09', e: '#A97F68' }];
// Una ficha lisa, de barro vidriado, para otros tableros. t: { a, b, c: del brillo a la sombra, d: borde, e: dibujo }
export const redonda = (id, t, dentro = '') => `<svg viewBox="0 0 100 100" aria-hidden="true"><defs><radialGradient id="rd-${id}" cx=".36" cy=".28" r=".95"><stop offset="0" stop-color="${t.a}"/><stop offset=".55" stop-color="${t.b}"/><stop offset="1" stop-color="${t.c}"/></radialGradient></defs><ellipse cx="53" cy="60" rx="43" ry="39" fill="rgb(20 10 4 / .32)"/><ellipse cx="50" cy="55" rx="41" ry="40" fill="${t.d}"/><circle cx="50" cy="48" r="41" fill="url(#rd-${id})" stroke="${t.d}" stroke-width="1.500"/><circle cx="50" cy="48" r="30" fill="none" stroke="${t.e}" stroke-width="3" opacity=".8"/>${dentro}</svg>`;
const disco = (t, y) => `<ellipse cx="50" cy="${y + 7}" rx="41" ry="40" fill="${t.d}"/><circle cx="50" cy="${y}" r="41" fill="url(#da-${t === TONO[0] ? 0 : 1})" stroke="${t.d}" stroke-width="1.500"/><circle cx="50" cy="${y}" r="32" fill="none" stroke="${t.e}" stroke-width="2.500" opacity=".75"/><circle cx="50" cy="${y}" r="22" fill="none" stroke="${t.e}" stroke-width="2.500" opacity=".6"/>`;
function pieza(c, k) {
  const t = TONO[c], g = `<defs><radialGradient id="da-${c}" cx=".36" cy=".28" r=".95"><stop offset="0" stop-color="${t.a}"/><stop offset=".55" stop-color="${t.b}"/><stop offset="1" stop-color="${t.c}"/></radialGradient></defs>`;
  return `<svg viewBox="0 0 100 100" aria-hidden="true">${g}<ellipse cx="53" cy="62" rx="43" ry="38" fill="rgb(20 10 4 / .32)"/>${k === 2 ? disco(t, 54) + disco(t, 42) + '<path d="M31 53 28 33 40 42 50 27 60 42 72 33 69 53Z" fill="#E8B530" stroke="#8A5F10" stroke-width="2" stroke-linejoin="round"/><path d="M32 57H68" stroke="#8A5F10" stroke-width="4" stroke-linecap="round"/>' : disco(t, 48)}</svg>`;
}

const quien = (g, i) => `<b>${esc(g.nombre(i))}</b>`;
export const damas = {
  reglas,
  sitios: dosBandos(['Blancas', 'Negras'], BANDOS), cambiaColor: true,
  rival: [
    'Mueve sin pensar mucho. Buen rival para empezar.',
    'Ve lo que se puede comer en la jugada siguiente.',
    'Mira varias jugadas por delante.',
    'Prepara cambios que le convienen y cuida la última fila.',
    'Calcula lejos y no regala ni una pieza.',
  ],
  tiempo: [30, 60, 120],
  segundos: ({ personas }) => (personas === 2 ? 660 : 420),
  como: () => [
    'Los <b>peones</b> avanzan de casilla en casilla, en diagonal y hacia delante. Mueven primero las blancas.',
    'Se come saltando por encima de una pieza contraria si la casilla de detrás está libre. Si después puedes seguir comiendo, sigues.',
    'Comer es <b>obligatorio</b>, y hay que comer lo más que se pueda. Se marcan solo las piezas que pueden mover.',
    'El peón que llega a la última fila se convierte en <b>dama</b>: se mueve y come en diagonal las casillas que quiera, también hacia atrás.',
    'Gana quien deja al otro sin piezas o sin poder mover.',
  ],
  monta: (escena, est, g) => tablero(escena, est, g, {
    w: L, h: L, tam: 88, svg: () => cuadros(), punto: casilla, pieza,
    fichas: (e) => e.b.flatMap((v, p) => (v ? [{ p, c: v > 0 ? 0 : 1, k: Math.abs(v) }] : [])),
    de: (j) => j.p[0], a: (j) => j.p[j.p.length - 1],
    pide: (e, i) => (reglas.come(e) ? `${quien(g, i)}: te toca comer.` : `${quien(g, i)}: te toca mover.`),
    nota: (e, i) => { const l = e.b.filter((v) => (i ? v < 0 : v > 0)), d = l.filter((v) => Math.abs(v) === 2).length; return `${l.length} ${l.length === 1 ? 'pieza' : 'piezas'}${d ? `, ${d} ${d === 1 ? 'dama' : 'damas'}` : ''}`; },
  }),
};
