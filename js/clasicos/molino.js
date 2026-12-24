// El molino: el tablero, labrado en piedra, y las fichas. Las reglas están en molino-reglas.js; tocar, mover y animar, en tablero.js.
import { esc } from '../util.js';
import { reglas, PUNTO, LINEAS } from './molino-reglas.js';
import { redonda, BANDOS } from './damas.js';
import { tablero, dosBandos } from './tablero.js';
import { puntitos } from './tresraya.js';

const TONO = [{ a: '#FFFFFF', b: '#F4EFE2', c: '#CFC4AC', d: '#8A7C60', e: '#B3A686' }, { a: '#6E6A72', b: '#38353D', c: '#1C1A20', d: '#0C0B0E', e: '#8F8A97' }];
const L = 760, punto = (p) => PUNTO[p].map((v) => L / 2 + v * 106);
// Como los que quedan labrados en los poyetes y las gradas de las iglesias
function piedra() {
  let r = 7; const az = () => (r = (r * 16807) % 2147483647) / 2147483647, s = [`<defs><linearGradient id="mo-p" x2="1" y2="1"><stop offset="0" stop-color="#E3D8C0"/><stop offset=".55" stop-color="#D2C3A4"/><stop offset="1" stop-color="#B9A884"/></linearGradient></defs><rect width="${L}" height="${L}" rx="30" fill="#8C7A58"/><rect x="4" y="2" width="${L - 8}" height="${L - 10}" rx="28" fill="url(#mo-p)"/>`];
  for (let i = 0; i < 150; i++) s.push(`<ellipse cx="${Math.round(14 + az() * (L - 28))}" cy="${Math.round(14 + az() * (L - 34))}" rx="${(1 + az() * 4).toFixed(1)}" ry="${(1 + az() * 2.500).toFixed(1)}" fill="${i % 3 ? '#8C7A58' : '#FFF8E6'}" opacity="${(.14 + az() * .22).toFixed(2)}"/>`);
  const d = LINEAS.map(([a, , c]) => `M${punto(a).join(' ')}L${punto(c).join(' ')}`).join('');
  s.push(`<path d="${d}" stroke="#FFF9E9" stroke-width="11" stroke-linecap="round" transform="translate(2.500 3)"/><path d="${d}" stroke="#6B5A3B" stroke-width="10" stroke-linecap="round"/><path d="${d}" stroke="#4F4128" stroke-width="4" stroke-linecap="round" transform="translate(-1.500 -2)"/>`);
  PUNTO.forEach((_, p) => { const [x, y] = punto(p); s.push(`<circle cx="${x + 2}" cy="${y + 3}" r="19" fill="#FFF9E9"/><circle cx="${x}" cy="${y}" r="18" fill="#6B5A3B"/><circle cx="${x - 1}" cy="${y - 2}" r="13" fill="#4F4128"/>`); });
  // La piedra del molino, en el hueco del centro
  s.push(`<g transform="translate(${L / 2} ${L / 2})" fill="none" stroke="#6B5A3B" opacity=".75"><circle r="50" stroke-width="6"/><circle r="13" stroke-width="6"/>${Array.from({ length: 8 }, (_, i) => `<path d="M0-20Q9-33 3-46" stroke-width="4.500" stroke-linecap="round" transform="rotate(${i * 45})"/>`).join('')}</g>`);
  return s.join('');
}
const quien = (g, i) => `<b>${esc(g.nombre(i))}</b>`;

export const molino = {
  reglas, cambiaColor: true, sitios: dosBandos(['Blancas', 'Negras'], BANDOS),
  rival: ['Pone sin mirar mucho lo tuyo. Bueno para empezar.', 'Aprovecha los molinos que le dejas.', 'Tapa los tuyos y prepara los suyos.', 'Mira varias jugadas por delante y te quita sitio.', 'Calcula lejos y te acaba encerrando.'],
  opciones: [{ key: 'vuela', titulo: 'Con solo tres fichas', def: 1, valores: [[1, 'Se vuela', 'Quien se queda con tres puede ir a cualquier punto libre.'], [0, 'No se vuela', 'Se sigue moviendo al punto de al lado.']] }],
  tiempo: [30, 60, 120],
  segundos: ({ personas }) => (personas === 2 ? 600 : 360),
  como: ({ opts }) => [
    'Cada uno tiene <b>nueve fichas</b>. Primero se ponen todas, por turno, en los puntos libres.',
    'Después se mueven: una cada vez, al punto libre de al lado, siguiendo las líneas.',
    'Tres tuyas seguidas en una línea son un <b>molino</b>, y con cada uno quitas una ficha del otro. Las que están en un molino solo se pueden quitar si no hay otras.',
    'Un molino se puede <b>abrir y cerrar</b>: sacas una ficha y, al volver a ponerla, quitas otra.',
    opts.vuela !== 0 ? 'Con solo tres fichas se <b>vuela</b>: puedes ir a cualquier punto libre.' : 'Con solo tres fichas se sigue moviendo igual, al punto de al lado.',
    'Pierde quien se queda con <b>dos</b> o no puede mover.',
  ],
  monta: (escena, est, g) => tablero(escena, est, g, {
    w: L, h: L, tam: 82, radio: 62, derecho: true, svg: piedra, punto,
    pieza: (c) => redonda('mo' + c, TONO[c]),
    fichas: (e) => e.b.flatMap((v, p) => (v ? [{ p, c: v > 0 ? 0 : 1, k: 1 }] : [])),
    de: (j) => (j.t === 'mueve' ? j.p : null), a: (j) => (j.t === 'mueve' ? j.q : j.p),
    pide: (e, i) => (e.quita ? `${quien(g, i)}: ¡molino! Toca la ficha que quitas.` : e.m[i] ? `${quien(g, i)}: pon una ficha.` : `${quien(g, i)}: mueve una de las tuyas.`),
    nota: (e, i) => (e.m[i] ? `Por poner ${puntitos(e.m[i], i ? '#38353D' : '#FFFDF6')}` : `${reglas.quedan(e, i)} fichas`),
    marca: () => [],
  }),
};
