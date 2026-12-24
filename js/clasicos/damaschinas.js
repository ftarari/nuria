// Las damas chinas: la estrella y las canicas. Las reglas están en damaschinas-reglas.js; tocar, mover y animar, en tablero.js.
import { esc } from '../util.js';
import { reglas, HOYO } from './damaschinas-reglas.js';
import { parchis } from './parchis.js';
import { tablero } from './tablero.js';

const L = 960, U = 62, COLOR = parchis.sitios.colores;
const punto = (p) => { const [x, , z] = HOYO[p]; return [L / 2 + (x + z / 2) * U, L / 2 + z * U * .866]; };
const VIDRIO = [['#FFF1B0', '#F2B41C', '#94660A'], ['#BAD6FF', '#2F72CF', '#133A78'], ['#FFC2B8', '#D9402C', '#7C150A'], ['#BDEFC9', '#279152', '#0D4D27']];
function estrella() {
  const c = L / 2, r = 8 * U * .866, pico = (a) => [c + r * Math.sin(a), c - r * Math.cos(a)], g = Math.PI / 3, s = [`<defs><radialGradient id="dc-m" cx=".4" cy=".32" r=".8"><stop offset="0" stop-color="#F0D3A0"/><stop offset=".7" stop-color="#D9B071"/><stop offset="1" stop-color="#B98A49"/></radialGradient></defs><circle cx="${c}" cy="${c}" r="${c - 4}" fill="#6E4620"/><circle cx="${c}" cy="${c - 3}" r="${c - 12}" fill="url(#dc-m)"/><circle cx="${c}" cy="${c}" r="${c - 26}" fill="none" stroke="#8C5B2A" stroke-width="3" opacity=".6"/>`];
  // Las puntas: 1 a la derecha arriba, 2 a la derecha abajo, 4 a la izquierda abajo, 5 a la izquierda arriba; 0 y 3 no son de nadie
  const DE = { 1: 1, 2: 0, 4: 3, 5: 2 }, ir = r / Math.sqrt(3), dentro = (a) => [c + ir * Math.sin(a), c - ir * Math.cos(a)];
  for (let i = 0; i < 6; i++) { const a = i * g; s.push(`<path d="M${[pico(a), dentro(a + g / 2), dentro(a - g / 2)].map((q) => q.map((v) => v.toFixed(1)).join(' ')).join('L')}Z" fill="${i in DE ? COLOR[DE[i]].c : '#FFF6E0'}" opacity="${i in DE ? .5 : .55}" stroke="#7A4C1F" stroke-width="4" stroke-linejoin="round"/>`); }
  s.push(`<path d="M${Array.from({ length: 6 }, (_, i) => dentro(i * g + g / 2).map((v) => v.toFixed(1)).join(' ')).join('L')}Z" fill="#FFF6E0" opacity=".6"/>`);
  HOYO.forEach((_, p) => { const [x, y] = punto(p).map((v) => +v.toFixed(1)); s.push(`<circle cx="${x}" cy="${y}" r="21" fill="#8A5C2E"/><circle cx="${x}" cy="${y + 2.5}" r="18" fill="#B98A52"/>`); });
  return s.join('');
}
const canica = (c) => { const [a, b, d] = VIDRIO[c]; return `<svg viewBox="0 0 100 100" aria-hidden="true"><defs><radialGradient id="dc-${c}" cx=".35" cy=".28" r=".9"><stop offset="0" stop-color="${a}"/><stop offset=".45" stop-color="${b}"/><stop offset="1" stop-color="${d}"/></radialGradient></defs><ellipse cx="55" cy="62" rx="42" ry="38" fill="rgb(20 8 0 / .4)"/><circle cx="50" cy="50" r="42" fill="url(#dc-${c})" stroke="${d}" stroke-width="2"/><path d="M26 66Q46 84 72 68Q52 74 26 66Z" fill="#fff" opacity=".35"/><ellipse cx="36" cy="31" rx="13" ry="8.500" fill="#fff" opacity=".85" transform="rotate(-35 36 31)"/></svg>`; };
const quien = (g, i) => `<b>${esc(g.nombre(i))}</b>`;

export const damaschinas = {
  reglas, sitios: parchis.sitios,
  rival: ['Mueve sin mirar mucho. Bueno para empezar.', 'Avanza siempre que puede.', 'Busca los saltos más largos.', 'Prepara el salto siguiente y no deja ninguna atrás.', 'Se hace puentes y aprovecha los tuyos.'],
  opciones: [{ key: 'n', titulo: 'Canicas de cada uno', def: 10, valores: [[6, '6', 'Partida corta.'], [10, '10', 'La de siempre.']] }],
  tiempo: [20, 45, 90],
  segundos: ({ opts, juegan, personas }) => (opts.n === 6 ? 150 : 280) + 40 * juegan.length + 90 * personas,
  como: ({ opts }) => [
    `Hay que llevar tus <b>${opts.n === 6 ? 'seis' : 'diez'} canicas</b> a la punta de enfrente. Gana quien llegue antes con todas.`,
    'En cada turno mueves una: a un hoyo de al lado, o <b>saltando</b> por encima de una sola canica, tuya o de otro, al hoyo de detrás.',
    'Los saltos se <b>encadenan</b>: al tocar una canica se marcan todos los hoyos a los que puede llegar.',
    'No se come a nadie. Lo bueno es hacer puentes para saltar lejos, y no dejar canicas atrás.',
    'Las que llegan a su punta ya no salen de ella. En las puntas de los demás no te puedes quedar.',
  ],
  monta: (escena, est, g) => tablero(escena, est, g, {
    cuatro: true, w: L, h: L, tam: 50, radio: 34, svg: estrella, punto, pieza: canica, halo: () => false,
    fichas: (e) => e.b.flatMap((v, p) => (v >= 0 ? [{ p, c: v, k: 1 }] : [])),
    de: (j) => j.p, a: (j) => j.q,
    pide: (e, i) => `${quien(g, i)}: mueve una canica.`,
    nota: (e, i) => `Meta: ${reglas.llegadas(e, i)} de ${e.n}`,
  }),
};
