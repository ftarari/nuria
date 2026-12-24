// El tres en raya: el tablero, de azulejo, y las fichas. Las reglas están en tresraya-reglas.js; tocar, mover y animar, en tablero.js.
import { esc } from '../util.js';
import { reglas, RAYAS } from './tresraya-reglas.js';
import { redonda } from './damas.js';
import { tablero, dosBandos } from './tablero.js';

const BANDOS = [{ c: '#D2452F', t: '#fff' }, { c: '#E9A916', t: '#3A2703' }];
const TONO = [{ a: '#FF9C84', b: '#D9452E', c: '#9C2413', d: '#611206', e: '#FFD9CC' }, { a: '#FFE58F', b: '#EFB21D', c: '#B97806', d: '#6E4500', e: '#FFF6D6' }];
const L = 640, E = 120, PASO = 200, punto = (p) => [E + (p % 3) * PASO, E + ((p / 3) | 0) * PASO];
// Azulejo sevillano: cenefa azul, estrellas en las esquinas y las líneas vidriadas
function azulejo() {
  const A = '#1F57A4', C = '#7FB2E5', s = [`<defs><linearGradient id="tr-v" x2="1" y2="1"><stop offset="0" stop-color="#FFFEF9"/><stop offset="1" stop-color="#EDE9DC"/></linearGradient></defs><rect width="${L}" height="${L}" rx="30" fill="#17407C"/><rect x="9" y="9" width="${L - 18}" height="${L - 18}" rx="22" fill="url(#tr-v)"/><rect x="50" y="50" width="${L - 100}" height="${L - 100}" rx="10" fill="none" stroke="${A}" stroke-width="5"/>`];
  for (let i = 0; i < 13; i++) { const t = 50 + i * 45; for (const [x, y] of [[t, 30], [t, L - 30], [30, t], [L - 30, t]]) if (t > 60 && t < L - 60) s.push(i % 2 ? `<path d="M${x} ${y - 13}l13 13-13 13-13-13z" fill="${A}"/><circle cx="${x}" cy="${y}" r="4" fill="#F2B632"/>` : `<circle cx="${x}" cy="${y}" r="8" fill="${C}"/><circle cx="${x}" cy="${y}" r="3.500" fill="${A}"/>`); }
  for (const [x, y] of [[30, 30], [L - 30, 30], [30, L - 30], [L - 30, L - 30]]) s.push(`<g transform="translate(${x} ${y})" fill="#E0A021"><rect x="-10" y="-10" width="20" height="20"/><rect x="-10" y="-10" width="20" height="20" transform="rotate(45)"/><circle r="5" fill="${A}"/></g>`);
  // Hojas entre las líneas
  for (const [x, y, r] of [[220, 150, 0], [420, 150, 0], [220, 490, 180], [420, 490, 180], [150, 220, -90], [150, 420, -90], [490, 220, 90], [490, 420, 90]]) s.push(`<g transform="translate(${x} ${y}) rotate(${r})"><path d="M0 34C-15 18-15-2 0-14 15-2 15 18 0 34z" fill="${C}" opacity=".55"/><path d="M0 30V-8" stroke="${A}" stroke-width="2.500" opacity=".6"/></g>`);
  const d = RAYAS.map((l) => { const [a, b] = punto(l[0]), [c, e] = punto(l[2]); return `M${a} ${b}L${c} ${e}`; }).join('');
  s.push(`<path d="${d}" stroke="${A}" stroke-width="15" stroke-linecap="round"/><path d="${d}" stroke="${C}" stroke-width="5" stroke-linecap="round"/>`);
  for (let p = 0; p < 9; p++) { const [x, y] = punto(p); s.push(`<circle cx="${x}" cy="${y}" r="37" fill="#FFFDF6" stroke="${A}" stroke-width="7"/><circle cx="${x}" cy="${y}" r="24" fill="none" stroke="${C}" stroke-width="3"/>`); }
  return s.join('');
}
const quien = (g, i) => `<b>${esc(g.nombre(i))}</b>`;
export const puntitos = (n, c) => (n ? `<span class="tb-pts">${`<i style="background:${c}"></i>`.repeat(n)}</span>` : '');

export const tresraya = {
  reglas, sitios: dosBandos(['Rojas', 'Amarillas'], BANDOS),
  rival: ['Pone casi al tuntún. Bueno para empezar.', 'Ve cuándo puede hacer raya.', 'Ve también cuándo vas a hacerla tú.', 'Piensa varias jugadas por delante.', 'Casi no se equivoca: ganarle una es para celebrarlo.'],
  opciones: [{ key: 'meta', titulo: 'Gana quien haga', def: 3, valores: [[1, '1 raya'], [3, '3 rayas'], [5, '5 rayas']] }],
  tiempo: [15, 30, 60],
  segundos: ({ opts, personas }) => ({ 1: 45, 3: 120, 5: 200 }[opts.meta] || 120) * (personas === 2 ? 1.5 : 1),
  como: ({ opts }) => [
    'Cada uno pone por turno sus <b>tres fichas</b>. La primera de cada mano no puede ir al centro.',
    'Cuando están las seis, se <b>mueven</b>: una cada vez, a un punto libre de al lado, siguiendo las líneas.',
    'Hace raya quien pone sus tres en línea: en horizontal, en vertical o en diagonal.',
    opts.meta > 1 ? `Gana la partida quien haga antes <b>${opts.meta} rayas</b>. Cada mano la empieza uno.` : 'Gana quien haga antes una raya.',
  ],
  monta: (escena, est, g) => tablero(escena, est, g, {
    w: L, h: L, tam: 112, radio: 95, derecho: true, svg: azulejo, punto,
    pieza: (c) => redonda('tr' + c, TONO[c], `<path d="M50 30 55 43 68 48 55 53 50 66 45 53 32 48 45 43Z" fill="${TONO[c].e}" opacity=".85"/>`),
    fichas: (e) => e.b.flatMap((v, p) => (v ? [{ p, c: v > 0 ? 0 : 1, k: 1 }] : [])),
    de: (j) => (j.t === 'pon' ? null : j.p), a: (j) => (j.t === 'pon' ? j.p : j.q),
    pide: (e, i) => (e.n < 6 ? `${quien(g, i)}: pon una ficha.` : `${quien(g, i)}: mueve una de las tuyas.`),
    nota: (e, i) => { const puestas = e.b.filter((v) => (i ? v < 0 : v > 0)).length; return `${e.tantos[i]} de ${e.meta} ${e.meta === 1 ? 'raya' : 'rayas'}${e.n < 6 && e.gana === null ? puntitos(3 - puestas, BANDOS[i].c) : ''}`; },
    async paso(q, p) {
      if (q === 'otra') { g.di(`Otra mano. Empieza ${quien(g, p)}.`, 'aviso'); await g.pausa(700); }
      else if (q === 'tablas') { g.di('Esta mano queda en tablas.', 'aviso'); await g.pausa(900); }
      else if (q === 'pasa') { g.di(`${quien(g, p)} no puede mover y pasa.`, 'aviso'); await g.pausa(900); }
    },
  }),
};
