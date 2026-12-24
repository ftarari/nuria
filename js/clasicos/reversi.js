// El reversi: el tapete, el marco y las fichas de dos caras. Las reglas están en reversi-reglas.js; tocar, poner y animar, en tablero.js.
import { esc } from '../util.js';
import { reglas } from './reversi-reglas.js';
import { redonda } from './damas.js';
import { tablero, dosBandos } from './tablero.js';

const BANDOS = [{ c: '#23303A', t: '#fff' }, { c: '#F2EEE2', t: '#2B2620' }], TONO = [{ a: '#5E6E7B', b: '#26323B', c: '#0F161B', d: '#05090C', e: '#7E909E' }, { a: '#FFFFFF', b: '#F4EFE2', c: '#CFC6B0', d: '#8D8468', e: '#C9BE9F' }];
const M = 34, C = 100, L = 800 + M * 2, punto = (p) => [M + (p % 8 + .5) * C, M + ((p >> 3) + .5) * C];
function tapete() {
  const s = [`<defs><linearGradient id="rv-m" x2=".5" y2="1"><stop offset="0" stop-color="#7B3F22"/><stop offset="1" stop-color="#4A2110"/></linearGradient><radialGradient id="rv-t" cx=".4" cy=".3" r=".95"><stop offset="0" stop-color="#2F9566"/><stop offset="1" stop-color="#17633F"/></radialGradient></defs><rect width="${L}" height="${L}" rx="30" fill="#35160A"/><rect x="4" y="3" width="${L - 8}" height="${L - 10}" rx="27" fill="url(#rv-m)"/><rect x="${M - 8}" y="${M - 8}" width="${816}" height="816" rx="10" fill="#E2B24A"/><rect x="${M - 4}" y="${M - 4}" width="808" height="808" rx="7" fill="#12492F"/>`];
  for (let p = 0; p < 64; p++) { const x = M + p % 8 * C, y = M + (p >> 3) * C; s.push(`<rect x="${x + 2}" y="${y + 2}" width="96" height="96" rx="7" fill="url(#rv-t)"/><path d="M${x + 6} ${y + 92}V${y + 9}q0-4 4-4H${x + 92}" fill="none" stroke="#fff" stroke-opacity=".13" stroke-width="3"/>`); }
  for (const [x, y] of [[2, 2], [6, 2], [2, 6], [6, 6]]) s.push(`<circle cx="${M + x * C}" cy="${M + y * C}" r="8" fill="#E2B24A"/>`);
  return s.join('');
}
const quien = (g, i) => `<b>${esc(g.nombre(i))}</b>`;

export const reversi = {
  reglas, aparte: true, cambiaColor: true, sitios: dosBandos(['Negras', 'Blancas'], BANDOS),
  rival: ['Coge las que puede, sin mirar más. Bueno para empezar.', 'Sabe que las esquinas valen mucho.', 'Se fija también en lo que harás tú.', 'Te deja sin jugadas y remata bien.', 'Calcula el final entero. Muy difícil de ganar.'],
  opciones: [{ key: 'ver', titulo: 'Señalar dónde se puede poner', def: 1, valores: [[1, 'Sí'], [0, 'No']] }],
  tiempo: [15, 30, 60],
  segundos: ({ personas }) => (personas === 2 ? 480 : 270),
  como: () => [
    'Cada ficha tiene dos caras. Al poner una, todas las del otro que queden <b>encerradas</b> en línea recta entre ella y otra tuya <b>se dan la vuelta</b> y pasan a ser tuyas.',
    'Vale en cualquier dirección: en horizontal, en vertical y en diagonal, y en varias a la vez.',
    'Solo se puede poner donde se dé la vuelta al menos a una. Si no puedes, pasas.',
    'Al final gana quien tenga <b>más fichas</b> de su color.',
    'Consejo: las <b>esquinas</b> no cambian nunca de color. Intenta llegar tú, y no pongas a su lado antes de tiempo.',
  ],
  monta: (escena, est, g) => tablero(escena, est, g, {
    w: L, h: L, tam: 88, radio: 60, derecho: true, svg: tapete, punto,
    pieza: (c) => redonda('rv' + c, TONO[c], `<circle cx="50" cy="50" r="25" fill="none" stroke="${TONO[c].e}" stroke-width="2.500" opacity=".5"/>`),
    fichas: (e) => e.b.flatMap((v, p) => (v ? [{ p, c: v > 0 ? 0 : 1, k: 1 }] : [])),
    de: () => null, a: (j) => j.p, halo: () => g.opts.ver !== 0,
    pide: (e, i) => `${quien(g, i)}: pon una ficha.`,
    nota: (e, i) => `${reglas.tiene(e, i)} fichas`,
    async paso(q, p) { if (q === 'pasa') { g.di(`${quien(g, p)} no puede poner y pasa.`, 'aviso'); await g.pausa(1000); } },
  }),
};
