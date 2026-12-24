// La oca: el tablero, las fichas y los dados. Las reglas están en oca-reglas.js; lo común a los juegos de mesa, en nucleo.js.
// El tablero es un caracol de azulejos: las casillas corrientes llevan los dibujos de los temas (js/motivos.js) y las que hacen
// algo, su dibujo y su color.
import { h, tap, fit } from '../ui.js';
import { zoomable } from '../zoom.js';
import { esc } from '../util.js';
import { burst, pop } from '../anim.js';
import { efecto } from '../efectos.js';
import { motivo } from '../motivos.js';
import { reglas, META, OCAS, PUENTES, DADOS, POSADA, POZO, LABERINTO, CARCEL, CALAVERA } from './oca-reglas.js';
import { parchis } from './parchis.js';
import { dadosDe } from './dado.js';
import { recorre } from './salta.js';

// ---------------- El tablero ----------------
// Ocho por ocho azulejos de 100 unidades, con un marco. Se entra por abajo a la izquierda y se da la vuelta hacia dentro; la 63 ocupa dos
const BORDE = 26, L = 800 + BORDE * 2;
const CELDAS = (() => {
  const l = [null]; let a = 0, b = 7, c = 0, d = 7; // columnas de a a b, filas de c a d
  const mete = (x, y) => l.push([x, y]);
  while (l.length <= META) {
    for (let x = a; x <= b; x++) mete(x, d); d--;
    for (let y = d; y >= c; y--) mete(b, y); b--;
    for (let x = b; x >= a; x--) mete(x, c); c++;
    for (let y = c; y <= d; y++) mete(a, y); a++;
  }
  return l.slice(0, META + 1);
})();
const ancho = (n) => (n === META ? 2 : 1);
const X0 = (n) => (n === META ? Math.min(CELDAS[n][0], 3) : CELDAS[n][0]);
export const centro = (n) => [BORDE + X0(n) * 100 + 50 * ancho(n), BORDE + CELDAS[n][1] * 100 + 50];

// Dibujos de las casillas que hacen algo, en 100 × 100
const oca = (x, y, k = 1, vuelta = false) => `<g transform="translate(${x} ${y}) scale(${vuelta ? -k : k} ${k})"><path d="M-30 14C-34 2-24-4-14-3-6-2 0 0 6-4 10-8 8-16 7-24 6-35 13-41 21-40 28-39 32-33 31-27 30-20 24-18 23-10 22-2 27 6 25 16 22 29 8 34-6 33-20 32-28 25-30 14Z" fill="#fff" stroke="#7D93A8" stroke-width="2.600" stroke-linejoin="round"/><path d="M-22 12C-14 6-2 8 4 14 0 24-14 25-22 12Z" fill="#DCE7F0"/><path d="M-30 14-41 3-26 3Z" fill="#fff" stroke="#7D93A8" stroke-width="2.600" stroke-linejoin="round"/><path d="M30-32 43-28 30-24Z" fill="#EF8B2C"/><circle cx="24" cy="-31" r="2.500" fill="#22303C"/><path d="M-6 33V41M-12 42H-1M8 32V41M2 42H13" stroke="#EF8B2C" stroke-width="3.600" stroke-linecap="round" fill="none"/></g>`;
const DADITO = (x, y, g, p) => `<g transform="translate(${x} ${y}) rotate(${g})"><rect x="-17" y="-17" width="34" height="34" rx="8" fill="#fff" stroke="#A0503F" stroke-width="2.500"/>${p.map(([a, b]) => `<circle cx="${a * 8.500}" cy="${b * 8.500}" r="3.700" fill="#2A2C36"/>`).join('')}</g>`;
const DIBUJO = {
  oca: oca(51, 57, .92),
  puente: '<path d="M6 82Q18 76 30 82T54 82 78 82 96 82V94H6Z" fill="#5FA9CF"/><path d="M4 50Q50 20 96 50V76H84Q80 56 66 56T48 76H44Q42 56 30 56T14 76H4Z" fill="#C99A62"/><path d="M4 50Q50 20 96 50" fill="none" stroke="#8A6233" stroke-width="6" stroke-linecap="round"/><path d="M24 62V54M50 56V46M76 62V54M36 48 38 42M64 48 62 42" stroke="#8A6233" stroke-width="3" stroke-linecap="round"/>',
  dados: DADITO(37, 42, -12, [[-1, -1], [1, 1], [0, 0], [1, -1], [-1, 1]]) + DADITO(65, 66, 14, [[-1, -1], [1, 1], [0, 0]]),
  posada: '<path d="M20 46H80V88H20Z" fill="#FFF7E3"/><path d="M12 48 50 20 88 48Z" fill="#C2472F"/><path d="M42 88V66Q50 56 58 66V88Z" fill="#7A4A22"/><rect x="26" y="56" width="11" height="13" rx="1.500" fill="#F3C75F" stroke="#7A4A22" stroke-width="2"/><rect x="63" y="56" width="11" height="13" rx="1.500" fill="#F3C75F" stroke="#7A4A22" stroke-width="2"/><path d="M82 10A12 12 0 1 0 92 28 14 14 0 0 1 82 10Z" fill="#F3C75F"/>',
  pozo: '<path d="M26 60V32M74 60V32" stroke="#7A4A22" stroke-width="6" stroke-linecap="round"/><path d="M14 34 50 14 86 34Z" fill="#C2472F"/><path d="M50 34V48" stroke="#8793A1" stroke-width="3"/><path d="M43 47H57L55 58H45Z" fill="#8A6233"/><path d="M18 60H82V84Q50 96 18 84Z" fill="#A9B4C0"/><ellipse cx="50" cy="60" rx="32" ry="8" fill="#2F6E93" stroke="#7D8996" stroke-width="4"/><path d="M20 74Q50 84 80 74M36 78V90M62 78V90" stroke="#7D8996" stroke-width="2.500" fill="none"/>',
  laberinto: '<rect x="14" y="16" width="72" height="72" rx="6" fill="#E9F3DB"/><path d="M50 88H18V20H82V88H62V74H34V34H68V60H48V48" fill="none" stroke="#3E9E62" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"/>',
  carcel: '<path d="M18 90V42Q18 14 50 14T82 42V90Z" fill="#B9A894"/><path d="M28 82V44Q28 24 50 24T72 44V82Z" fill="#2F3540"/><path d="M39 27V82M50 24V82M61 27V82M28 54H72" stroke="#C9D1DA" stroke-width="5"/>',
  calavera: '<path d="M50 16C28 16 18 32 20 48 21 58 28 62 30 66 32 72 32 80 38 82H62C68 80 68 72 70 66 72 62 79 58 80 48 82 32 72 16 50 16Z" fill="#fff" stroke="#8A7A99" stroke-width="2.600"/><circle cx="37" cy="48" r="8.500" fill="#4B3A5E"/><circle cx="63" cy="48" r="8.500" fill="#4B3A5E"/><path d="M50 56 45 65H55Z" fill="#4B3A5E"/><path d="M43 73V82M50 73V82M57 73V82" stroke="#8A7A99" stroke-width="2.600"/>',
};
const FONDO = { oca: '#BFE1F2', puente: '#CDE9E0', dados: '#F7D3C8', posada: '#FBE3AE', pozo: '#D3DEEA', laberinto: '#CBE5B8', carcel: '#E3DACC', calavera: '#DCCBEA', meta: '#A9D9A0' };
const queEs = (n) => (n === META ? 'meta' : OCAS.includes(n) ? 'oca' : PUENTES.includes(n) ? 'puente' : DADOS.includes(n) ? 'dados' : { [POSADA]: 'posada', [POZO]: 'pozo', [LABERINTO]: 'laberinto', [CARCEL]: 'carcel', [CALAVERA]: 'calavera' }[n] || null);
// Un dibujo distinto para cada casilla corriente, alternando los temas
const CORRIENTES = 'guadalcanal:7 pintura:7 musica:0 semanasanta:3 guadalcanal:2 cine:2 betis:0 pintura:5 guadalcanal:9 musica:7 semanasanta:6 guadalcanal:5 cine:0 betis:1 pintura:0 guadalcanal:6 musica:4 semanasanta:9 guadalcanal:1 cine:5 pintura:2 musica:1 betis:3 semanasanta:4 guadalcanal:3 cine:7 pintura:6 musica:5 guadalcanal:4 semanasanta:2 betis:6 cine:3 pintura:1 musica:8 guadalcanal:0 semanasanta:7 cine:6 musica:3 betis:9 pintura:9'.split(' ');

function tablero() {
  const s = [`<rect class="oc-marco" width="${L}" height="${L}" rx="30"/>`];
  // En el marco, un rosario de estrellas
  for (let i = 0; i < 17; i++) { const a = BORDE + 25 + i * 50 - (i === 16 ? 25 : 0); if (i < 16) for (const [x, y] of [[a, BORDE / 2], [a, L - BORDE / 2], [BORDE / 2, a], [L - BORDE / 2, a]]) s.push(`<path class="oc-perla" d="M${x} ${y - 6.500}L${x + 6.500} ${y} ${x} ${y + 6.500} ${x - 6.500} ${y}Z"/>`); }
  s.push(`<rect class="oc-suelo" x="${BORDE}" y="${BORDE}" width="800" height="800"/>`);
  let k = 0;
  for (let n = 1; n <= META; n++) {
    const q = queEs(n), x = BORDE + X0(n) * 100, y = BORDE + CELDAS[n][1] * 100, w = 100 * ancho(n);
    s.push(`<g transform="translate(${x} ${y})"><rect class="oc-c" x="2.500" y="2.500" width="${w - 5}" height="95" rx="11" fill="${FONDO[q] || (n === 1 ? '#CFE8B9' : '#FFFBF0')}"/>`);
    if (n === 1) s.push('<path d="M18 66H70M54 48 74 66 54 84" fill="none" stroke="#2F8A4E" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>');
    else if (n === META) s.push(`<path d="M3 72Q60 56 110 70T197 66V84Q197 97 186 97H14Q3 97 3 84Z" fill="#6DBD6A"/><ellipse cx="104" cy="80" rx="62" ry="11" fill="#7CC4E6"/>${oca(78, 50, .92)}${oca(134, 55, .74, true)}<g fill="#fff"><circle cx="22" cy="80" r="4.500"/><circle cx="182" cy="79" r="4.500"/><circle cx="35" cy="89" r="3.500"/></g><g fill="#E8705A"><circle cx="16" cy="88" r="4"/><circle cx="188" cy="89" r="4"/></g>`);
    else if (q) s.push(DIBUJO[q]);
    else s.push(`<g transform="translate(24 25) scale(.68)">${motivo(CORRIENTES[k++ % CORRIENTES.length]).d}</g>`);
    s.push(`<text class="oc-n" x="9" y="26">${n}</text></g>`);
  }
  // La tapia que separa una vuelta de la siguiente: donde dos casillas se tocan sin ser seguidas
  const de = {}; for (let n = 1; n <= META; n++) for (let i = 0; i < ancho(n); i++) de[`${X0(n) + i},${CELDAS[n][1]}`] = n;
  const tapia = [];
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const a = de[`${x},${y}`], b = de[`${x + 1},${y}`], c = de[`${x},${y + 1}`];
    if (b && Math.abs(a - b) > 1) tapia.push(`M${BORDE + x * 100 + 100} ${BORDE + y * 100}v100`);
    if (c && Math.abs(a - c) > 1) tapia.push(`M${BORDE + x * 100} ${BORDE + y * 100 + 100}h100`);
  }
  s.push(`<path class="oc-tapia" d="${tapia.join('')}"/>`);
  return `<svg class="oc-svg" viewBox="0 0 ${L} ${L}" aria-hidden="true">${s.join('')}</svg>`;
}
// Un peón de madera pintada
const PEON = (c) => `<svg viewBox="0 0 40 52" aria-hidden="true"><ellipse cx="21" cy="46" rx="16" ry="5" fill="rgb(20 14 6 / .3)"/><g stroke="#fff" stroke-width="5" stroke-linejoin="round" fill="#fff"><path d="M5 44C5 36 14 34 15 25H25C26 34 35 36 35 44 35 49 5 49 5 44Z"/><circle cx="20" cy="15" r="11"/></g><path d="M5 44C5 36 14 34 15 25H25C26 34 35 36 35 44 35 49 5 49 5 44Z" fill="var(--c${c})"/><path d="M27 33C31 36 35 38 35 44 35 47 27 48 20 48 28 46 30 40 27 33Z" fill="var(--d${c})" opacity=".55"/><ellipse cx="20" cy="25.500" rx="8" ry="2.600" fill="var(--d${c})"/><circle cx="20" cy="15" r="11" fill="var(--c${c})"/><path d="M29.500 9.500A11 11 0 0 1 14 24.200 12 12 0 0 0 29.500 9.500Z" fill="var(--d${c})" opacity=".55"/><ellipse cx="16" cy="10.500" rx="4" ry="3" fill="var(--l${c})" transform="rotate(-30 16 10.500)"/></svg>`;
// Cómo se reparten las fichas que están en la misma casilla
const PUESTOS = [[], [[0, 8]], [[-21, 8], [21, 8]], [[-24, -4], [24, -4], [0, 24]], [[-23, -8], [23, -8], [-23, 26], [23, 26]]];

const quien = (g, i) => `<b>${esc(g.nombre(i))}</b>`;
const DICE = {
  oca: () => '«De oca a oca y tiro porque me toca»',
  puente: () => '«De puente a puente y tiro porque me lleva la corriente»',
  dados: () => '«De dado a dado y tiro porque he ganado»',
  posada: (q) => `${q} se queda a dormir en la posada: un turno sin tirar.`,
  pozo: (q) => `${q} se cae al pozo: dos turnos sin tirar, o hasta que pase otro.`,
  carcel: (q) => `${q} va a la cárcel: dos turnos sin tirar.`,
  laberinto: (q) => `${q} se pierde en el laberinto y vuelve a la 30.`,
  calavera: (q) => `¡La calavera! ${q} vuelve a empezar.`,
};

export const ocaJuego = {
  reglas,
  sitios: parchis.sitios,
  // Con un dado no se decide nada: no hay nivel que elegir
  sinNivel: ({ opts }) => opts.dados === 1,
  rival: [
    'Coge un dado cualquiera.',
    'Suele coger el dado más alto.',
    'Va a la casilla que lo deja más lejos.',
    'Busca las ocas y se aparta del pozo y de la cárcel.',
    'Sabe desde qué casillas se llega antes a la meta.',
  ],
  opciones: [{ key: 'dados', titulo: 'Manera de jugar', def: 1, valores: [[1, 'Con un dado', 'La de siempre: pura suerte'], [2, 'Con dos dados', 'Tiras los dos y eliges uno']] }],
  tiempo: [10, 20, 40],
  segundos({ opts, juegan, personas }) {
    const n = juegan.length, tiradas = opts.dados === 2 ? [0, 0, 16, 20, 24][n] : [0, 0, 29, 36, 44][n];
    return Math.round(tiradas * (personas * (opts.dados === 2 ? 7 : 4.500) + (n - personas) * 3.200) / n);
  },
  como: ({ opts }) => [
    'Gana quien llegue antes al jardín de la oca, la casilla <b>63</b>. Hay que llegar justo: si sobra, se cuenta hacia atrás.',
    ...(opts.dados === 2 ? ['En tu turno tiras <b>dos dados</b> y eliges cuál usas: se marca adónde lleva cada uno, y tocas la casilla que quieras.'] : []),
    'En una <b>oca</b> saltas a la siguiente y vuelves a tirar. Entre los dos <b>puentes</b> y entre los dos <b>dados</b> pasa lo mismo: vas al otro y vuelves a tirar.',
    'La <b>posada</b> te deja un turno sin tirar; la <b>cárcel</b>, dos. En el <b>pozo</b> son dos, pero sales antes si pasa alguien por encima.',
    'El <b>laberinto</b> te devuelve a la 30, y la <b>calavera</b>, al principio.',
  ],
  monta(escena, est, g) {
    const { juegan } = est, F = [];
    let puede = null, donde = [];
    const capa = h('div', { class: 'pa-capa' }), tab = h('div', { class: 'pa-tab oc-tab', html: tablero() }, capa);
    escena.classList.add('me-cuadro', 'dados' + est.modo);
    escena.append(...juegan.map((i) => g.tarjeta(i)), h('div', { class: 'me-tabl' }, fit(zoomable(tab), 1, 200)), g.voz());
    if (g.mesa) escena.append(g.voz('arriba'));
    const dados = dadosDe(g, est.modo, () => g.juega({ t: 'tira' }));
    for (const c of juegan) { F[c] = h('span', { class: `oc-f c${c}`, html: PEON(c) }); capa.append(F[c]); }

    const lugares = (p) => { const hay = {}, l = []; for (const c of juegan) (hay[p[c]] ||= []).push(c); for (const c of juegan) { const j = hay[p[c]], [x, y] = centro(p[c]), [dx, dy] = PUESTOS[j.length][j.indexOf(c)]; l[c] = [x + dx, y + dy, j.length > 1 ? .8 : 1]; } return l; };
    const pon = (b, [x, y, z]) => { b.style.left = x / L * 100 + '%'; b.style.top = y / L * 100 + '%'; b.style.scale = String(z || 1); b.style.zIndex = b.classList.contains('oc-f') ? 2 + Math.round(y / 10) : ''; };
    const coloca = (p, menos = -1) => { const l = lugares(p); for (const c of juegan) if (c !== menos) { pon(F[c], l[c]); donde[c] = l[c]; } return l; };
    const nota = (e) => { for (const c of juegan) g.nota(c, e.pena[c] ? `Espera ${e.pena[c] === 1 ? 'un turno' : 'dos turnos'}` : `En la ${e.p[c]}`); };
    coloca(est.p); nota(est);
    if (est.dados.length) dados.pon(est.va, est.dados);

    const quitaMarcas = () => { tab.querySelectorAll('.oc-dest').forEach((x) => x.remove()); tab.classList.remove('eligiendo'); };
    tap(tab, (ev) => {
      if (!puede) return;
      const r = tab.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width * L, y = (ev.clientY - r.top) / r.height * L;
      let m = null, min = Math.max(75, 32 / r.width * L);
      for (const j of puede) { const [px, py] = centro(j.a), d = Math.hypot(px - x, py - y); if (d < min) { min = d; m = j; } }
      if (m) { quitaMarcas(); puede = null; g.juega({ t: 'mueve', v: m.v }); }
    }, 60);
    const px = () => tab.clientWidth / L;
    async function anda(c, de, a, rebota, p) {
      const paso = []; let n = de, s = 1;
      while (n !== a || (rebota && s > 0)) { if (n === META) s = -1; n += s; paso.push(n); }
      const p1 = p.slice(); p1[c] = a;
      const l = lugares(p1); for (const i of juegan) if (i !== c) { pon(F[i], l[i]); donde[i] = l[i]; }
      F[c].classList.add('va'); pon(F[c], l[c]);
      await recorre(F[c], [donde[c], ...paso.slice(0, -1).map((k) => { const [x, y] = centro(k); return [x, y + 8, 1]; }), l[c]], { px: px(), ms: 190, ritmo: g.ritmo, alto: 9 });
      donde[c] = l[c];
    }
    async function vuela(c, a, p) { // de oca a oca, o a donde mande la casilla: de un salto
      const p1 = p.slice(); p1[c] = a;
      const l = lugares(p1); for (const i of juegan) if (i !== c) { pon(F[i], l[i]); donde[i] = l[i]; }
      F[c].classList.add('va'); pon(F[c], l[c]);
      await recorre(F[c], [donde[c], l[c]], { px: px(), ms: 620, ritmo: () => Math.max(.5, g.ritmo()), alto: 46 });
      donde[c] = l[c];
    }
    return {
      activa(i, e) {
        quitaMarcas(); puede = null;
        dados.pide(i != null && e.fase === 'tira' ? i : null);
        if (i == null) return;
        if (e.fase === 'tira') { g.di(e.otra ? `${quien(g, i)}: vuelve a tirar.` : `${quien(g, i)}: tira ${e.modo === 2 ? 'los dados' : 'el dado'}.`); return; }
        puede = reglas.destinos(e);
        g.di(puede.length > 1 ? `${quien(g, i)}: elige adónde ir, con el <b>${puede[0].v}</b> o con el <b>${puede[1].v}</b>.` : `${quien(g, i)}: doble ${puede[0].v}. Toca la casilla marcada.`);
        tab.classList.add('eligiendo');
        for (const m of puede) { const d = h('span', { class: `oc-dest c${i} toca-aqui` }, h('b', {}, String(m.v))); pon(d, centro(m.a)); capa.append(d); }
      },
      async pinta(antes, j, e) {
        quitaMarcas();
        const p = antes.p.slice();
        for (const [q, c, ...x] of e.pasos) {
          if (!g.viva() && e.fase !== 'fin') return;
          if (q === 'dado') { g.di(`${quien(g, c)} tira…`); await dados.tira(c, x, 620 * Math.max(.5, g.ritmo())); g.di(x.length > 1 ? `${quien(g, c)} saca un <b>${x[0]}</b> y un <b>${x[1]}</b>.` : `${quien(g, c)} saca un <b>${x[0]}</b>.`); await g.pausa(g.bot(c) && x.length > 1 ? 700 : 200); }
          else if (q === 'anda') { await anda(c, x[0], x[1], x[2], p); p[c] = x[1]; await g.pausa(120); }
          else if (q === 'cae') {
            const [en, que, a] = x, bueno = ['oca', 'puente', 'dados'].includes(que);
            g.di(DICE[que](quien(g, c)), bueno ? '' : 'aviso'); efecto(bueno ? 'acierto' : 'fallo');
            if (bueno) burst(F[c], { n: 10, spread: 40 });
            await g.pausa(que === 'oca' ? 350 : 650);
            if (a !== en) { await vuela(c, a, p); p[c] = a; }
            await g.pausa(bueno ? 350 : 900);
          } else if (q === 'libre') { g.di(`${quien(g, x[0])} pasa por el pozo y ${quien(g, c)} sale.`); await g.pausa(900); }
          else if (q === 'espera') { const d = { [POSADA]: 'sigue en la posada', [POZO]: 'sigue en el pozo', [CARCEL]: 'sigue en la cárcel' }[x[1]] || 'espera'; g.di(`${quien(g, c)} ${d} y no tira.`); await g.pausa(800); }
        }
        coloca(e.p); nota(e);
        if (e.fase === 'fin') { burst(F[e.va], { n: 26, spread: 80 }); pop(g.tarjeta(e.va), { to: 1.05 }); }
      },
      quita: dados.quita,
    };
  },
};
