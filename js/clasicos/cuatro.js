// El cuatro en raya: el panel con sus huecos y las fichas, que caen por detrás. Las reglas están en cuatro-reglas.js y lo demás, en tablero.js.
import { h } from '../ui.js';
import { esc } from '../util.js';
import { anim, still } from '../anim.js';
import { reglas } from './cuatro-reglas.js';
import { redonda } from './damas.js';
import { tablero, dosBandos } from './tablero.js';
import { puntitos } from './tresraya.js';

const BANDOS = [{ c: '#D23B32', t: '#fff' }, { c: '#F0B41E', t: '#3A2703' }];
const TONO = [{ a: '#FF9A8C', b: '#DB3E33', c: '#9A1D16', d: '#651009', e: '#FFD0C8' }, { a: '#FFEDA6', b: '#F3BA22', c: '#BC7F06', d: '#7A5000', e: '#FFF8DC' }];
const C = 100, M = 30, PIE = 34, W = 7 * C + 2 * M, H = 6 * C + 2 * M + PIE, punto = (p) => [M + (p % 7 + .5) * C, M + (((p / 7) | 0) + .5) * C];
const fondo = () => `<rect x="${M - 12}" y="${M - 12}" width="${7 * C + 24}" height="${6 * C + 24}" rx="26" fill="#D9E4F0"/>`;
// El panel de delante: los huecos son agujeros de verdad, y por ellos se ven las fichas
function panel() {
  const hueco = (p) => { const [x, y] = punto(p); return `M${x - 41} ${y}a41 41 0 1 0 82 0a41 41 0 1 0-82 0z`; }, s = [];
  s.push(`<defs><linearGradient id="cu-p" x2=".35" y2="1"><stop offset="0" stop-color="#3B7BD0"/><stop offset=".55" stop-color="#2560B0"/><stop offset="1" stop-color="#17458A"/></linearGradient></defs><path d="M16 ${H - 6}V${H - 44}H${W - 16}V${H - 6}q0 5-5 5H${W - 70}q-6 0-8-6l-4-14H${82}l-4 14q-2 6-8 6H21q-5 0-5-5z" fill="#123668"/>`);
  s.push(`<path fill-rule="evenodd" d="M34 4H${W - 34}q30 0 30 30V${H - PIE - 34}q0 30-30 30H34q-30 0-30-30V34Q4 4 34 4z${Array.from({ length: 42 }, (_, p) => hueco(p)).join('')}" fill="url(#cu-p)"/><path d="M34 9H${W - 34}q25 0 25 25" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="4" stroke-linecap="round"/>`);
  for (let p = 0; p < 42; p++) { const [x, y] = punto(p); s.push(`<circle cx="${x}" cy="${y}" r="42" fill="none" stroke="#123E7C" stroke-width="4"/><path d="M${x - 31} ${y + 33}A45 45 0 0 0 ${x + 40} ${y + 20}" fill="none" stroke="#8DBBF2" stroke-width="3" stroke-linecap="round" opacity=".75"/>`); }
  for (let y = 0; y < 5; y++) for (let x = 0; x < 6; x++) s.push(`<path d="M${M + (x + 1) * C} ${M + (y + 1) * C - 9}l9 9-9 9-9-9z" fill="#F2C94C" opacity=".9"/>`);
  return `<svg class="cu-panel" viewBox="0 0 ${W} ${H}" aria-hidden="true">${s.join('')}</svg>`;
}
const quien = (g, i) => `<b>${esc(g.nombre(i))}</b>`;

export const cuatro = {
  reglas, aparte: true, sitios: dosBandos(['Rojas', 'Amarillas'], BANDOS),
  rival: ['Deja caer casi al tuntún. Bueno para empezar.', 'Tapa la raya que ya se ve venir.', 'Prepara las suyas y ve bastantes de las tuyas.', 'Piensa seis jugadas por delante.', 'Se adelanta a casi todo. Muy difícil de ganar.'],
  opciones: [{ key: 'meta', titulo: 'Gana quien haga', def: 2, valores: [[1, '1 ronda'], [2, '2 rondas'], [3, '3 rondas']] }],
  tiempo: [15, 30, 60],
  segundos: ({ opts, personas }) => (opts.meta || 2) * 1.4 * (personas === 2 ? 130 : 80),
  como: ({ opts }) => [
    'Toca una <b>columna</b> y tu ficha cae hasta el primer hueco libre.',
    'Gana la ronda quien ponga <b>cuatro seguidas</b>: en horizontal, en vertical o en diagonal.',
    opts.meta > 1 ? `Gana la partida quien haga antes <b>${opts.meta} rondas</b>. Cada una la empieza uno.` : 'Se juega a una sola ronda.',
    'Consejo: el centro da más posibilidades, y lo mejor es amenazar dos rayas a la vez, porque el otro solo puede tapar una.',
  ],
  monta(escena, est, g) {
    const B = tablero(escena, est, g, {
      w: W, h: H, tam: 90, derecho: true, svg: fondo, punto, zona: (x, y, p) => Math.abs(x - punto(p)[0]), radio: 60,
      pieza: (c) => redonda('cu' + c, TONO[c], `<path d="M50 28 56 43 72 44 60 54 64 70 50 61 36 70 40 54 28 44 44 43Z" fill="${TONO[c].e}" opacity=".75"/>`),
      fichas: (e) => e.b.flatMap((v, p) => (v ? [{ p, c: v > 0 ? 0 : 1, k: 1 }] : [])),
      de: () => null, a: (j) => j.p,
      pide: (e, i) => `${quien(g, i)}: elige una columna.`,
      nota: (e, i) => `${e.tantos[i]} de ${e.meta} ${e.meta === 1 ? 'ronda' : 'rondas'}${puntitos(e.tantos[i], BANDOS[i].c)}`,
      // Cae desde lo alto, cada vez más deprisa, y rebota un poco
      async cae(el, p) { if (still()) return; const u = B.tab.clientWidth / W, y = punto(p)[1] * u, f = Math.max(.5, g.ritmo()); await anim(el, [{ translate: `0 ${-y}px`, easing: 'cubic-bezier(.45,0,.9,.55)' }, { translate: '0 0', offset: .7, easing: 'cubic-bezier(.1,.6,.4,1)' }, { translate: `0 ${-y * .05}px`, offset: .85, easing: 'cubic-bezier(.6,0,.9,.4)' }, { translate: '0 0' }], { duration: (260 + 240 * Math.sqrt(p / 42)) * f }); },
      async paso(q, p) {
        if (q === 'otra') { g.di(`Otra ronda. Empieza ${quien(g, p)}.`, 'aviso'); await g.pausa(700); }
        else if (q === 'tablas') { g.di('Se ha llenado: esta ronda queda en tablas.', 'aviso'); await g.pausa(900); }
      },
    });
    B.tab.append(h('div', { class: 'cu-delante', html: panel() }));
    return B;
  },
};
