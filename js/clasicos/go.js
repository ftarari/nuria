// El go: el tablero de madera con su cuadrícula, las fichas negras y blancas y el recuento del terreno. Las reglas están en go-reglas.js;
// tocar, poner y animar, en tablero.js.
import { h } from '../ui.js';
import { esc } from '../util.js';
import { reglas, KOMI, enPuntos } from './go-reglas.js';
import { tablero, dosBandos } from './tablero.js';

const BANDOS = [{ c: '#2E2F38', t: '#fff' }, { c: '#F3EFE4', t: '#2B2620' }], C = 100, PUNTOS = { 7: [[3, 3]], 9: [[2, 2], [6, 2], [2, 6], [6, 6], [4, 4]], 13: [[3, 3], [9, 3], [3, 9], [9, 9], [6, 6], [3, 6], [9, 6], [6, 3], [6, 9]] };
function madera(n) {
  const L = (n + .35) * C, a = C * .675, b = a + (n - 1) * C, s = [`<defs><linearGradient id="go-m" x2=".25" y2="1"><stop offset="0" stop-color="#F2CE86"/><stop offset=".55" stop-color="#E3B563"/><stop offset="1" stop-color="#CC9645"/></linearGradient></defs><rect width="${L}" height="${L}" rx="${C * .2}" fill="#8F5F22"/><rect x="${C * .04}" y="${C * .03}" width="${L - C * .08}" height="${L - C * .1}" rx="${C * .17}" fill="url(#go-m)"/>`];
  for (let i = 0; i < n * 2; i++) { const x = (i + .6) * L / (n * 2), t = (i * 37 % 11 - 5) * C * .05; s.push(`<path d="M${x.toFixed(1)} ${C * .06}C${(x + t).toFixed(1)} ${L * .35} ${(x - t).toFixed(1)} ${L * .65} ${(x + t * .4).toFixed(1)} ${L - C * .1}" fill="none" stroke="#A8722B" stroke-width="${C * (.012 + (i % 3) * .008)}" opacity=".3"/>`); }
  for (let i = 0; i < n; i++) { const p = a + i * C, g = i === 0 || i === n - 1 ? 4.5 : 2.6; s.push(`<path d="M${a} ${p}H${b}M${p} ${a}V${b}" stroke="#4E3312" stroke-width="${g}" stroke-linecap="square"/>`); }
  for (const [x, y] of PUNTOS[n]) s.push(`<circle cx="${a + x * C}" cy="${a + y * C}" r="10" fill="#4E3312"/>`);
  return s.join('');
}
const ficha = (c) => (c
  ? '<svg viewBox="0 0 100 100" aria-hidden="true"><defs><radialGradient id="go-1" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#F4F1E8"/><stop offset="1" stop-color="#CFC8B6"/></radialGradient></defs><ellipse cx="54" cy="58" rx="45" ry="43" fill="rgb(50 25 0 / .38)"/><circle cx="50" cy="50" r="45" fill="url(#go-1)" stroke="#B9B09A" stroke-width="1.500"/><path d="M20 40Q48 22 82 38M15 54Q48 38 87 52M20 69Q50 55 82 66" fill="none" stroke="#DDD6C5" stroke-width="2" opacity=".8"/></svg>'
  : '<svg viewBox="0 0 100 100" aria-hidden="true"><defs><radialGradient id="go-0" cx=".36" cy=".28" r=".85"><stop offset="0" stop-color="#7C7F8C"/><stop offset=".35" stop-color="#3A3C46"/><stop offset="1" stop-color="#121318"/></radialGradient></defs><ellipse cx="54" cy="58" rx="45" ry="43" fill="rgb(50 25 0 / .42)"/><circle cx="50" cy="50" r="45" fill="url(#go-0)"/><ellipse cx="36" cy="28" rx="16" ry="9" fill="#fff" opacity=".28" transform="rotate(-30 36 28)"/></svg>');
const quien = (g, i) => `<b>${esc(g.nombre(i))}</b>`;

export const go = {
  reglas, aparte: true, cambiaColor: true, sitios: dosBandos(['Negras', 'Blancas'], BANDOS),
  rival: ['Pone las fichas casi al tuntún. Bueno para empezar.', 'Se defiende, pero se despista.', 'Ve las capturas y rodea terreno.', 'Piensa miles de finales antes de poner cada ficha.', 'Muy fuerte en tablero pequeño. Difícil de ganar.'],
  opciones: [
    { key: 'n', titulo: 'Tablero', def: 9, valores: [[7, '7 × 7', 'Para aprender.'], [9, '9 × 9', 'Partida corta.'], [13, '13 × 13', 'Partida larga.']] },
    { key: 'av', titulo: 'Avisar de las fichas en peligro', def: 1, valores: [[1, 'Sí', 'Señala las que se pueden comer.'], [0, 'No', 'Hay que verlo.']] },
  ],
  tiempo: [20, 45, 90],
  segundos: ({ opts, personas }) => ({ 7: 200, 9: 360, 13: 800 }[opts.n] || 360) * (personas === 2 ? 1.6 : 1),
  como: ({ opts }) => [
    'Gana quien se queda con <b>más terreno</b>: los cruces que ocupan tus fichas y los vacíos que rodeas con ellas.',
    'Cada uno pone por turno una ficha en un <b>cruce de líneas</b>. Las fichas no se mueven.',
    'Cada ficha respira por los cruces vacíos que toca, y las tuyas que se tocan respiran juntas. Si tapas <b>todos esos cruces</b> a un grupo del otro, te lo comes.',
    'No puedes poner una ficha donde se quede sin respirar, a no ser que así te comas alguna. Y si te comen una sola, no puedes comer esa misma en el acto.',
    'Un grupo con <b>dos huecos</b> separados por dentro ya no se puede comer.',
    `Cuando no quede nada que ganar, toca <b>Pasar</b>. Si pasan los dos, se cuenta el terreno. Las blancas suman ${enPuntos(KOMI[opts.n] || KOMI[9])} por salir segundas.`,
  ],
  monta(escena, est, g) {
    const n = est.n, L = (n + .35) * C, a = C * .675, boton = {};
    const B = tablero(escena, est, g, {
      w: L, h: L, tam: C * .95, radio: C * .6, derecho: true, svg: () => madera(n), punto: (p) => [a + p % n * C, a + ((p / n) | 0) * C], pieza: ficha,
      fichas: (e) => e.b.flatMap((c, p) => (c >= 0 ? [{ p, c, k: 0 }] : [])),
      de: () => null, a: (j) => (j.t === 'pon' ? j.p : null),
      marca: (e) => (g.opts.av === 0 || e.gana !== null ? [] : reglas.apuradas(e)),
      pide: (e, i) => (e.pases ? `${quien(g, 1 - i)} ha pasado. ${quien(g, i)}: si pasas tú también, se cuenta el terreno.` : `${quien(g, i)}: pon una ficha.`),
      nota: (e, i) => (e.cuenta ? enPuntos(e.cuenta.puntos[i]) : e.presas[i] ? `${e.presas[i]} ${e.presas[i] === 1 ? 'comida' : 'comidas'}` : ['Negras', 'Blancas'][i]),
      async paso(q, i, x, e) {
        if (q === 'pasa') { g.di(`${quien(g, i)} pasa.`, 'aviso'); await g.pausa(g.bot(i) ? 700 : 300); }
        else if (q === 'cuenta') { g.di('Se cuenta el terreno.', 'aviso'); terreno(e); await g.pausa(2600); }
      },
    });
    // El terreno de cada uno, con cuadraditos de su color; las fichas sin salvación se ven apagadas
    function terreno(e) { const m = new Set(e.cuenta.muertas); for (const p of m) B.en.get(p)?.classList.add('muerta'); e.cuenta.de.forEach((c, p) => { if (c >= 0 && (e.b[p] < 0 || m.has(p))) B.marca(p, 'go-t c' + c); }); }
    if (est.cuenta) terreno(est);
    for (const i of g.juegan) { const b = h('button', { class: 'go-pasa', type: 'button' }, 'Pasar'); b.addEventListener('click', () => { if (!b.classList.contains('on')) return; apaga(); g.juega({ t: 'pasa' }); }); g.hueco(i).append(b); boton[i] = b; }
    const apaga = () => { for (const i of g.juegan) boton[i].classList.remove('on'); };
    return { ...B, activa(i, e) { apaga(); B.activa(i, e); if (i != null) boton[i].classList.add('on'); }, async pinta(...x) { apaga(); await B.pinta(...x); const e = x[2]; if (e.cuenta) terreno(e); } };
  },
};
