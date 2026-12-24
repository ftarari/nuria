// El zorro y las gallinas: el corral y las piezas. Las reglas están en zorro-reglas.js; tocar, mover y animar, en tablero.js.
import { esc } from '../util.js';
import { reglas, PUNTO, LINEAS, MINIMO, GALLINAS, RODEOS } from './zorro-reglas.js';
import { tablero, dosBandos } from './tablero.js';

const BANDOS = [{ c: '#F2E3BC', t: '#3E2E0C' }, { c: '#D9681D', t: '#fff' }];
const L = 780, punto = (p) => [L / 2 + (PUNTO[p][0] - 3) * 110, L / 2 + (PUNTO[p][1] - 3) * 110];
function corral(e, vuelta) {
  let r = 11; const az = () => (r = (r * 16807) % 2147483647) / 2147483647;
  const s = [`<defs><radialGradient id="zo-h" r=".8"><stop offset="0" stop-color="#9CC56B"/><stop offset="1" stop-color="#6E9F47"/></radialGradient></defs><rect width="${L}" height="${L}" rx="30" fill="#8A5A2E"/><rect x="10" y="10" width="${L - 20}" height="${L - 20}" rx="22" fill="url(#zo-h)"/>`];
  for (let i = 0; i < 90; i++) { const x = Math.round(24 + az() * (L - 48)), y = Math.round(28 + az() * (L - 50)); s.push(`<path d="M${x} ${y}q-2-8-5-10M${x} ${y}q0-9 1-13M${x} ${y}q3-7 6-9" stroke="#4F7F33" stroke-width="2.500" fill="none" opacity=".5" stroke-linecap="round"/>`); }
  for (const [x, y, c] of [[84, 690, '#fff'], [150, 640, '#F7D154'], [690, 96, '#fff'], [640, 150, '#F08BA9'], [96, 150, '#F7D154'], [700, 640, '#fff']]) s.push(`<g transform="translate(${x} ${y})">${[0, 72, 144, 216, 288].map((a) => `<circle cx="0" cy="-7" r="5" fill="${c}" transform="rotate(${a})"/>`).join('')}<circle r="4" fill="#E0A021"/></g>`);
  // El gallinero, del lado de las gallinas, y la madriguera, enfrente
  s.push(`<g transform="translate(${vuelta ? '662 686' : '118 78'})">`, '<path d="M-52 74V10H52V74Z" fill="#C98B4B" stroke="#6B3F18" stroke-width="5"/><path d="M-66 14 0-40 66 14Z" fill="#B8402B" stroke="#6E1F12" stroke-width="5" stroke-linejoin="round"/><path d="M-18 74V42Q0 22 18 42V74Z" fill="#4A2A10"/><path d="M-52 32H-22M22 32H52M-52 54H-20M20 54H52" stroke="#8F5A28" stroke-width="3"/></g>');
  s.push(`<g transform="translate(${vuelta ? '116 104' : '664 690'})">`, '<path d="M-74 46Q-70-34 4-38 70-34 74 46Z" fill="#9A7242" stroke="#5E3F1B" stroke-width="5"/><path d="M-32 46Q-30-6 2-8 32-6 34 46Z" fill="#2E1C0A"/><circle cx="-50" cy="18" r="7" fill="#C9A36B"/><circle cx="50" cy="4" r="6" fill="#C9A36B"/></g>');
  const d = LINEAS.map(([a, b]) => `M${punto(a).join(' ')}L${punto(b).join(' ')}`).join('');
  s.push(`<path d="${d}" stroke="#7B5A2C" stroke-width="17" stroke-linecap="round" opacity=".55" transform="translate(0 3)"/><path d="${d}" stroke="#EBD6A6" stroke-width="14" stroke-linecap="round"/>`);
  PUNTO.forEach((_, p) => { const [x, y] = punto(p); s.push(`<circle cx="${x}" cy="${y}" r="24" fill="#EBD6A6" stroke="#B08C52" stroke-width="4"/>`); });
  return s.join('');
}
const GALLINA = (() => {
  const t = 'stroke="#7A5A34" stroke-width="3" stroke-linejoin="round"';
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><ellipse cx="50" cy="90" rx="30" ry="7" fill="rgb(20 30 4 / .3)"/><path d="M42 78V89M36 90H46M58 78V89M52 90H62" stroke="#E08A17" stroke-width="4.500" stroke-linecap="round" fill="none"/><path d="M34 40C36 22 40 14 46 12 56 10 62 18 61 30 66 40 74 42 80 38 86 32 92 34 92 40 93 62 80 80 56 80 34 80 26 66 28 54Z" fill="#FFFDF5" ${t}/><path d="M50 50C56 66 72 66 80 54" fill="none" stroke="#D9C49A" stroke-width="4" stroke-linecap="round"/><path d="M37 15C34 9 39 4 43 8 45 2 52 3 51 9 57 6 60 12 56 17Q46 11 37 15Z" fill="#D93A2B" stroke="#8C1D12" stroke-width="2.500"/><path d="M36 26 22 32 36 37Z" fill="#F0A81E" stroke="#99600A" stroke-width="2.500" stroke-linejoin="round"/><path d="M37 38Q34 48 40 48 44 44 42 38Z" fill="#D93A2B"/><circle cx="45" cy="26" r="3.600" fill="#2A1C08"/></svg>`;
})();
const ZORRO = '<svg viewBox="0 0 100 100" aria-hidden="true"><ellipse cx="51" cy="88" rx="34" ry="8" fill="rgb(20 30 4 / .32)"/><path d="M17 10 38 26H62L83 10C92 34 90 56 72 72L50 91 28 72C10 56 8 34 17 10Z" fill="#E8741F" stroke="#7E3408" stroke-width="3.500" stroke-linejoin="round"/><path d="M21 19 34 29 22 41Q18 30 21 19ZM79 19 66 29 78 41Q82 30 79 19Z" fill="#5A2508"/><path d="M12 47C24 45 38 52 50 78 62 52 76 45 88 47 86 58 80 65 72 72L50 91 28 72C20 65 14 58 12 47Z" fill="#FFF6E4"/><ellipse cx="50" cy="83" rx="7.500" ry="6" fill="#2A1508"/><path d="M29 47Q35 41 41 48M59 48Q65 41 71 47" stroke="#2A1508" stroke-width="4.500" stroke-linecap="round" fill="none"/><circle cx="35.500" cy="49" r="4" fill="#2A1508"/><circle cx="64.500" cy="49" r="4" fill="#2A1508"/></svg>';
const quien = (g, i) => `<b>${esc(g.nombre(i))}</b>`;

export const zorro = {
  reglas, cambiaColor: true, sitios: dosBandos(['Gallinas', 'Zorro'], BANDOS),
  rival: ['Se despista a menudo. Bueno para empezar.', 'Ve lo que puede pasar en la jugada siguiente.', 'No deja huecos por los que colarse.', 'Mira varias jugadas por delante.', 'Calcula lejos: con las gallinas casi siempre encierra al zorro.'],
  tiempo: [20, 45, 90],
  segundos: ({ personas }) => (personas === 2 ? 540 : 330),
  como: () => [
    'Uno lleva las <b>trece gallinas</b> y otro, el <b>zorro</b>. Empiezan las gallinas y en la revancha se cambian los papeles.',
    'Las gallinas van de punto en punto, hacia delante o de lado, pero <b>nunca hacia atrás</b>.',
    'El zorro va en cualquier dirección y come saltando por encima de una gallina si detrás hay sitio. Puede encadenar varios saltos. No está obligado a comer.',
    'Las gallinas ganan si dejan al zorro <b>sin poder moverse</b>. El truco es avanzar juntas, sin dejar huecos detrás.',
    `El zorro gana si deja menos de <b>${MINIMO} gallinas</b>, o si ellas ya no pueden avanzar.`,
    `Con ${RODEOS} jugadas seguidas de lado, sin avanzar ninguna, también gana el zorro.`,
  ],
  monta: (escena, est, g) => tablero(escena, est, g, {
    w: L, h: L, tam: 96, radio: 66, gira: true, derecho: true, svg: corral, punto,
    pieza: (c) => (c ? ZORRO : GALLINA),
    fichas: (e) => [...e.b.flatMap((v, p) => (v ? [{ p, c: 0, k: 1 }] : [])), { p: e.z, c: 1, k: 1 }],
    de: (j) => j.p[0], a: (j) => j.p[j.p.length - 1], halo: () => false,
    pide: (e, i) => (i ? `${quien(g, i)}: mueve el zorro.` : e.lado >= RODEOS - 4 ? `${quien(g, i)}: avanza ya con alguna. Te quedan ${RODEOS - e.lado} de lado.` : `${quien(g, i)}: mueve una gallina.`),
    nota: (e, i) => (i ? `Ha comido ${GALLINAS - reglas.quedan(e)} de ${GALLINAS - MINIMO + 1}` : `${reglas.quedan(e)} gallinas`),
  }),
};
