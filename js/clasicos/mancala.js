// El mancala: el tablero de madera, con sus hoyos, y las semillas, que se siembran de una en una. Las reglas están en mancala-reglas.js y
// el marco de los juegos de dos, en tablero.js.
import { h, tap } from '../ui.js';
import { esc } from '../util.js';
import { pop, still } from '../anim.js';
import { efecto } from '../efectos.js';
import { reglas } from './mancala-reglas.js';
import { recorre } from './salta.js';
import { marco, dosBandos } from './tablero.js';

const BANDOS = [{ c: '#1E8A6E', t: '#fff' }, { c: '#C2571F', t: '#fff' }];
const W = 1000, H = 600, granero = (p) => p === 6 || p === 13;
const punto = (p) => (p === 6 ? [W - 78, H / 2] : p === 13 ? [78, H / 2] : p < 6 ? [205 + p * 118, H * .7] : [205 + (12 - p) * 118, H * .3]);
// Dónde cae la semilla k de un hueco: en espiral, para que se cuenten bien
const hueco = (p, k) => { const [x, y] = punto(p), g = granero(p), n = g ? 26 : 11, r = Math.sqrt(((k % n) + .6) / n), a = k * 2.4 + p; return [x + r * (g ? 34 : 32) * Math.cos(a), y + r * (g ? 170 : 62) * Math.sin(a)]; };
function madera() {
  const s = [`<defs><linearGradient id="mk-m" x2=".3" y2="1"><stop offset="0" stop-color="#B97A40"/><stop offset=".5" stop-color="#9A5F2C"/><stop offset="1" stop-color="#7A451B"/></linearGradient><radialGradient id="mk-h" cy=".35" r=".75"><stop offset="0" stop-color="#4A270D"/><stop offset=".7" stop-color="#633817"/><stop offset="1" stop-color="#85501F"/></radialGradient></defs><rect width="${W}" height="${H}" rx="90" fill="#54300F"/><rect x="5" y="3" width="${W - 10}" height="${H - 14}" rx="86" fill="url(#mk-m)"/>`];
  for (let i = 0; i < 11; i++) { const y = 34 + i * 52; s.push(`<path d="M30 ${y}C250 ${y - 22 + (i % 3) * 14} 520 ${y + 22 - (i % 4) * 9} 970 ${y - 6}" fill="none" stroke="#5E3411" stroke-width="${2 + (i % 3)}" opacity=".2"/>`); }
  for (let p = 0; p < 14; p++) { const [x, y] = punto(p), g = granero(p), a = g ? 53 : 51, b = g ? 205 : 88; s.push(`<rect x="${x - a}" y="${y - b + 3}" width="${2 * a}" height="${2 * b}" rx="${a}" fill="#D59A5C" opacity=".55"/><rect x="${x - a}" y="${y - b}" width="${2 * a}" height="${2 * b}" rx="${a}" fill="url(#mk-h)"/><rect x="${x - a + 2}" y="${y - b + 2}" width="${2 * a - 4}" height="${2 * b - 4}" rx="${a - 2}" fill="none" stroke="#2E1705" stroke-width="4" opacity=".5"/>`); }
  // Un hilo de taracea separa los dos lados
  s.push(`<path d="M150 ${H / 2}H${W - 150}" stroke="#E2B36A" stroke-width="4"/>${Array.from({ length: 15 }, (_, i) => `<path d="M${164 + i * 48} ${H / 2 - 8}l8 8-8 8-8-8z" fill="${i % 2 ? '#1E8A6E' : '#F0D08A'}"/>`).join('')}`);
  return s.join('');
}
// Cuentas de vidrio de cinco colores
const COLOR = [['#A6F0D8', '#1FA482', '#0B5B47'], ['#FFD9A0', '#EE9A2B', '#9A5406'], ['#BFDCFF', '#3E83D6', '#163F7C'], ['#FFC1C1', '#DB4B4B', '#7F1717'], ['#FFF7C7', '#EFCB3A', '#94730A']];
const semilla = (k) => { const [a, b, c] = COLOR[k % 5]; return `<svg viewBox="0 0 40 40" aria-hidden="true"><defs><radialGradient id="mk-${k % 5}" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="${a}"/><stop offset=".5" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></radialGradient></defs><ellipse cx="22" cy="24" rx="16" ry="15" fill="rgb(20 8 0 / .4)"/><circle cx="20" cy="20" r="16.500" fill="url(#mk-${k % 5})" stroke="${c}" stroke-width="1"/><ellipse cx="14.500" cy="13" rx="5" ry="3.400" fill="#fff" opacity=".8" transform="rotate(-35 14.500 13)"/></svg>`; };
const quien = (g, i) => `<b>${esc(g.nombre(i))}</b>`, V = (n) => `${n} ${n === 1 ? 'semilla' : 'semillas'}`;

export const mancala = {
  reglas, sitios: dosBandos(['Verde', 'Naranja'], BANDOS),
  rival: ['Siembra casi al tuntún. Bueno para empezar.', 'Aprovecha las semillas que dejas a tiro.', 'Encadena turnos y se fija en lo que harás tú.', 'Mira varias jugadas por delante.', 'Calcula casi hasta el final. Muy difícil de ganar.'],
  opciones: [{ key: 'sem', titulo: 'Semillas en cada hoyo', def: 4, valores: [[3, '3'], [4, '4'], [5, '5']] }],
  tiempo: [20, 45, 90],
  segundos: ({ personas }) => (personas === 2 ? 420 : 240),
  como: ({ opts }) => [
    `Tus hoyos son los seis de tu lado, y tu <b>granero</b>, el hueco alargado de tu derecha. Cada hoyo empieza con ${opts.sem || 4} semillas.`,
    'Al tocar un hoyo tuyo coges sus semillas y las <b>siembras</b> de una en una, hacia la derecha y dando la vuelta. En el granero del otro no se deja ninguna.',
    'Si la última cae en <b>tu granero</b>, vuelves a jugar.',
    'Si la última cae en un hoyo tuyo <b>vacío</b> y enfrente hay semillas, te llevas esa y todas las de enfrente.',
    'La partida acaba cuando un lado se queda vacío: el otro guarda las que le queden. Gana quien tenga <b>más semillas</b> en su granero.',
  ],
  monta(escena, est, g) {
    const { tab, capa, punto: P } = marco(escena, est, g, { w: W, h: H, tam: 40, svg: madera, punto });
    const vuelta = P(0)[0] !== punto(0)[0], H0 = (p, k) => { const [x, y] = hueco(p, k); return vuelta ? [W - x, H - y] : [x, y]; };
    const lugar = (el, [x, y]) => { el.style.left = x / W * 100 + '%'; el.style.top = y / H * 100 + '%'; };
    const hay = Array.from({ length: 14 }, () => []); let id = 0, activo = null;
    // El número de semillas de cada hueco, por fuera del hoyo
    const cuentas = hay.map((_, p) => { const [x, y] = P(p), arr = y < H / 2, el = h('span', { class: 'mk-n' + (granero(p) ? ' gr' : '') + (g.mesa && (p > 6) ? ' girada' : '') }); lugar(el, [x, granero(p) ? (p === 6) === !vuelta ? H - 42 : 42 : arr ? 46 : H - 46]); capa.append(el); return el; });
    const zonas = hay.map((_, p) => { if (granero(p)) return null; const el = h('span', { class: 'mk-z' }); lugar(el, P(p)); capa.append(el); return el; });
    const cuenta = (p) => { cuentas[p].textContent = hay[p].length; };
    const nueva = (p) => { const el = h('span', { class: 'mk-s', html: semilla(id++) }); lugar(el, H0(p, hay[p].length)); hay[p].push(el); capa.append(el); };
    function coloca(e) { e.b.forEach((n, p) => { while (hay[p].length > n) hay[p].pop().remove(); while (hay[p].length < n) nueva(p); hay[p].forEach((el, k) => lugar(el, H0(p, k))); cuenta(p); }); for (const i of g.juegan) g.nota(i, V(reglas.tiene(e, i))); }
    coloca(est);
    const px = () => tab.clientWidth / W;
    // Lleva una semilla de donde está a otro hueco
    function lleva(el, de, a, ms = 230) {
      const fin = H0(a, hay[a].length); hay[a].push(el); lugar(el, fin); el.classList.add('va'); capa.append(el);
      return recorre(el, [[...de, 1], [...fin, 1]], { px: px(), ms, ritmo: () => Math.max(.45, g.ritmo()), alto: 26 }).then(() => { cuenta(a); if (granero(a)) pop(cuentas[a], { to: 1.25, ms: 260 }); });
    }
    const limpia = () => { for (const z of zonas) if (z) z.classList.remove('vale', 'ult'); };
    tap(tab, (ev) => {
      if (!activo) return; const r = tab.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width * W, y = (ev.clientY - r.top) / r.height * H;
      const j = activo.find((q) => { const [a, b] = P(q.p); return Math.abs(a - x) < 59 && Math.abs(b - y) < 118; }); if (j) { activo = null; limpia(); g.juega(j); }
    }, 60);
    return {
      activa(i, e) { activo = null; limpia(); if (i == null) return; activo = g.R.jugadas(e); for (const j of activo) zonas[j.p].classList.add('vale'); g.di(`${quien(g, i)}: elige un hoyo de los tuyos.`); },
      async pinta(antes, j, e) {
        limpia(); const i = g.R.turno(antes), espera = [];
        for (const [q, p, x, y] of e.pasos) {
          if (!g.viva()) return;
          if (q === 'siembra') {
            const l = hay[p].splice(0); cuenta(p); zonas[p].classList.add('ult'); for (const el of l) el.classList.add('alza'); if (!still()) await g.pausa(160);
            for (const a of x) { const el = l.shift(), de = [parseFloat(el.style.left) * W / 100, parseFloat(el.style.top) * H / 100]; el.classList.remove('alza'); espera.push(lleva(el, de, a)); await g.pausa(135); }
            await Promise.all(espera);
          } else if (q === 'caza') {
            g.di(`${quien(g, i)} se lleva ${V(hay[p].length + hay[x].length)}.`, 'aviso'); efecto('acierto'); await g.pausa(260);
            await Promise.all([p, x].flatMap((z) => { const l = hay[z].splice(0); cuenta(z); return l.map((el) => lleva(el, [parseFloat(el.style.left) * W / 100, parseFloat(el.style.top) * H / 100], y, 380)); }));
          } else if (q === 'repite') { g.di(`${quien(g, p)} acaba en su granero y vuelve a jugar.`, 'aviso'); await g.pausa(g.bot(p) ? 620 : 420); }
          else if (q === 'barre') {
            const l = hay.flatMap((s, z) => (granero(z) ? [] : s.splice(0).map((el) => [el, z < 6 ? 6 : 13]))); for (let z = 0; z < 14; z++) cuenta(z);
            if (l.length) { g.di('Se acabaron las semillas de un lado. Las del otro van a su granero.', 'aviso'); await g.pausa(700); await Promise.all(l.map(([el, a]) => lleva(el, [parseFloat(el.style.left) * W / 100, parseFloat(el.style.top) * H / 100], a, 460))); }
            await g.pausa(500);
          }
        }
        for (const s of hay) for (const el of s) el.classList.remove('va'); coloca(e);
        const va = g.R.turno(e); if (va >= 0 && g.bot(va) && va !== i) g.di(`Le toca a ${quien(g, va)}.`);
      },
      quita() {},
    };
  },
};
