// El backgammon: el tablero, las fichas y los dados. Las reglas están en backgammon-reglas.js y el marco de los juegos de dos, en tablero.js.
import { h, tap } from '../ui.js';
import { esc } from '../util.js';
import { pop, burst } from '../anim.js';
import { suenaFicha, efecto } from '../efectos.js';
import { reglas } from './backgammon-reglas.js';
import { recorre } from './salta.js';
import { dadosDe } from './dado.js';
import { marco, dosBandos } from './tablero.js';

const BANDOS = [{ c: '#EFE0BD', t: '#3B2A12' }, { c: '#8E2336', t: '#fff' }];
// Medidas con el tablero tumbado: marco, seis casillas, barra, seis casillas y el cajón de las fichas sacadas. En el móvil se pone de pie
// (se cambian x e y), para que las fichas salgan bastante más grandes. La casa de quien mira queda siempre abajo a la derecha.
const C = 78, F = 74, BORDE = 24, BARRA = 82, CAJON = 92, ALTO = 5 * F, HUECO = 62;
const W = BORDE * 3 + 12 * C + BARRA + CAJON, H = BORDE * 2 + 2 * ALTO + HUECO, XB = BORDE + 6 * C + BARRA / 2, XC = W - BORDE - CAJON / 2;
const colX = (k) => BORDE + (k + .5) * C + (k > 5 ? BARRA : 0);
// Dónde va la ficha k de las n que hay en la casilla q del sitio de abajo (o del de arriba, en espejo)
function sitio(abajo, q, k, n) {
  const A = abajo ? q : 25 - q, y = (a) => (abajo ? a : H - a);
  if (q === 0) return [XC, y(H - BORDE - 13 - k * (ALTO - 26) / 14)];
  if (q === 25) return [XB, y(H / 2 + 52 + k * Math.min(F * .72, 250 / n))];
  const bajo = A < 13, x = colX(bajo ? 12 - A : A - 13), d = F / 2 + k * Math.min(F, (ALTO - F) / Math.max(1, n - 1));
  return [x, bajo ? H - BORDE - d : BORDE + d];
}
function tablero(pie, tonos) {
  const g = (x, y) => (pie ? `${y.toFixed(1)} ${x.toFixed(1)}` : `${x.toFixed(1)} ${y.toFixed(1)}`), caja = (x, y, w, a, mas) => `<rect ${pie ? `x="${y}" y="${x}" width="${a}" height="${w}"` : `x="${x}" y="${y}" width="${w}" height="${a}"`} ${mas}/>`;
  const s = [`<defs><linearGradient id="bk-m" x2=".4" y2="1"><stop offset="0" stop-color="#8A5530"/><stop offset=".5" stop-color="#6D3F20"/><stop offset="1" stop-color="#542D13"/></linearGradient><linearGradient id="bk-p" x2="1" y2="1"><stop offset="0" stop-color="#23614C"/><stop offset="1" stop-color="#184838"/></linearGradient></defs>`, caja(0, 0, W, H, 'rx="26" fill="#3F210C"'), caja(4, 3, W - 8, H - 10, 'rx="23" fill="url(#bk-m)"')];
  for (const x of [BORDE, BORDE + 6 * C + BARRA]) s.push(caja(x - 3, BORDE - 3, 6 * C + 6, H - 2 * BORDE + 6, 'rx="7" fill="#2A1405"'), caja(x, BORDE, 6 * C, H - 2 * BORDE, 'rx="5" fill="url(#bk-p)"'));
  // Las casillas: triángulos de dos colores, con un filete
  for (let k = 0; k < 12; k++) for (const arr of [0, 1]) {
    const x = colX(k), b = arr ? BORDE : H - BORDE, p = arr ? BORDE + ALTO * .97 : H - BORDE - ALTO * .97, claro = (k + arr) % 2;
    s.push(`<path d="M${g(x - C / 2 + 3, b)}L${g(x, p)}L${g(x + C / 2 - 3, b)}Z" fill="${claro ? '#E3C685' : '#C4703A'}" stroke="${claro ? '#A98638' : '#7E3E17'}" stroke-width="2" stroke-linejoin="round"/>`);
  }
  // Las casas, señaladas en el borde con el color de cada uno
  for (const [arr, t] of [[1, tonos[1]], [0, tonos[0]]]) { const y = arr ? 9 : H - 17; s.push(caja(BORDE + 6 * C + BARRA + 6, y, 6 * C - 12, 8, `rx="4" fill="${t}"`), caja(W - BORDE - CAJON, arr ? BORDE : H - BORDE - ALTO, CAJON, ALTO, 'rx="9" fill="#2A1405"'), caja(W - BORDE - CAJON + 4, (arr ? BORDE : H - BORDE - ALTO) + 4, CAJON - 8, ALTO - 8, `rx="6" fill="#5B3315" stroke="${t}" stroke-opacity=".55" stroke-width="2.500"`)); }
  s.push(caja(BORDE + 6 * C + 8, BORDE - 3, BARRA - 16, H - 2 * BORDE + 6, 'rx="9" fill="#4A270F" opacity=".75"'), caja(XB - 1.5, BORDE + 8, 3, H - 2 * BORDE - 16, 'rx="1.500" fill="#2A1405" opacity=".8"'));
  return s.join('');
}
const quien = (g, i) => `<b>${esc(g.nombre(i))}</b>`;

export const backgammon = {
  reglas, sitios: dosBandos(['Marfil', 'Granate'], BANDOS), aparte: true,
  rival: ['Mueve casi al tuntún. Bueno para empezar.', 'Corre mucho y se deja fichas sueltas.', 'Se cubre y come cuando puede.', 'Juega bien: hace muros y elige cuándo arriesgar.', 'Piensa en todas tus tiradas. Solo se le gana con suerte y buen juego.'],
  opciones: [{ key: 'n', titulo: 'Partida', def: 15, valores: [[3, 'Rápida', 'Tres fichas cada uno.'], [15, 'Clásica', 'Las quince de siempre.']] }],
  tiempo: [20, 45, 90],
  segundos: ({ opts, personas }) => (opts.n === 3 ? 150 : 420) * (personas === 2 ? 1.6 : 1),
  como: ({ opts }) => [
    'Tus fichas dan la vuelta al tablero hasta <b>tu casa</b>, las seis casillas de abajo a la derecha, y desde allí se sacan. Gana quien saca antes las suyas.',
    'Toca tu tarjeta para tirar los <b>dos dados</b>. Cada dado mueve una ficha, o los dos la misma. Con dobles mueves <b>cuatro veces</b>.',
    'Al tocar una ficha se marca adónde puede ir. No puede caer donde el otro tenga <b>dos o más</b>.',
    'Si el otro tiene una ficha <b>sola</b>, te la comes: va a la barra del centro y tiene que volver a empezar antes de mover ninguna otra.',
    `Cuando ${opts.n === 3 ? 'las tres' : 'las quince'} están en tu casa puedes <b>sacarlas</b>: con el número justo, o con uno mayor si no queda ninguna más atrás.`,
    'Consejo: deja las fichas de dos en dos, y solas solo cuando el otro esté lejos.',
  ],
  monta(escena, est, g) {
    const pie = innerWidth < 600 && innerHeight > innerWidth, gira = ([x, y]) => (pie ? [y, x] : [x, y]), AN = pie ? H : W, AL = pie ? W : H;
    const mira = !g.mesa && g.solo === 1 ? 1 : 0;
    const { tab, capa } = marco(escena, est, g, { w: AN, h: AL, tam: F, derecho: true, svg: () => tablero(pie, [BANDOS[mira].c, BANDOS[1 - mira].c]), punto: () => [0, 0] });
    escena.classList.add('dados2'); tab.classList.toggle('pie', pie);
    const dados = dadosDe(g, 2, () => g.juega({ t: 'tira' })), lugar = (i, q, k, n) => gira(sitio(i === mira, q, k, n));
    const pon = (el, [x, y]) => { el.style.left = x / AN * 100 + '%'; el.style.top = y / AL * 100 + '%'; };
    // Las fichas de cada uno, por casillas; la última de cada montón es la de encima
    const hay = [0, 1].map(() => Array.from({ length: 26 }, () => [])); let ops = null, sel = null;
    const coloca = (i, q) => hay[i][q].forEach((el, k) => { pon(el, lugar(i, q, k, hay[i][q].length)); el.style.zIndex = 3 + k; el.classList.toggle('fuera', q === 0); });
    const cuentas = {}; // el número, cuando se amontonan más de cinco
    const cuenta = (i, q) => { const k = `${i}-${q}`, n = hay[i][q].length; cuentas[k]?.remove(); delete cuentas[k]; if (q && n > 5) { const el = h('b', { class: 'bk-n c' + i }, String(n)); hay[i][q][n - 1].append(el); cuentas[k] = el; } };
    function todo(e) {
      for (const i of [0, 1]) {
        const sobran = []; for (let q = 0; q < 26; q++) while (hay[i][q].length > e.f[i][q]) sobran.push(hay[i][q].pop());
        for (let q = 0; q < 26; q++) { while (hay[i][q].length < e.f[i][q]) { let el = sobran.pop(); if (!el) { el = h('span', { class: 'bk-f c' + i }); capa.append(el); } hay[i][q].push(el); } coloca(i, q); cuenta(i, q); }
        g.nota(i, e.f[i][0] ? `${e.f[i][0]} de ${e.n} fuera` : `Le faltan ${reglas.pasosDe(e, i)}`);
      }
    }
    todo(est);
    // Qué dados se han jugado ya: con dobles, cada uno vale por dos
    const gastados = (e, i) => { const [a, b] = e.dados || []; if (e.fase !== 'mueve' || e.va !== i) return dados.gasta(i, [false, false]); const l = e.quedan, n = l.length; dados.gasta(i, a === b ? [n <= 2, false] : [!l.includes(a), !l.includes(b)]); };
    if (est.dados) dados.pon(est.fase === 'mueve' ? est.va : 1 - est.va, est.dados);
    if (est.fase === 'mueve') gastados(est, est.va);

    // ---- Tocar ----
    const limpia = (c = '.bk-m') => { capa.querySelectorAll(c).forEach((x) => x.remove()); capa.querySelectorAll('.vale,.alza').forEach((x) => x.classList.remove('vale', 'alza')); };
    const marca = (p, cls) => { const m = h('span', { class: 'bk-m ' + cls }); pon(m, p); capa.append(m); return m; };
    const origenes = () => [...new Set(ops.map((o) => o.p))];
    function ofrece(i) {
      limpia('.dest'); sel = null; const l = origenes();
      if (l.length === 1) { escoge(i, l[0]); return; }
      for (const q of l) hay[i][q][hay[i][q].length - 1].classList.add('vale');
    }
    function escoge(i, q0) {
      limpia('.dest'); sel = q0; hay[i][q0][hay[i][q0].length - 1].classList.add('alza');
      for (const o of ops) if (o.p === q0) { const n = hay[i][o.q].length, come = o.q && hay[1 - i][25 - o.q].length === 1; marca(o.q && !come ? lugar(i, o.q, n, n + 1) : o.q ? lugar(1 - i, 25 - o.q, 0, 1) : lugar(i, 0, 7, 15), 'dest' + (come ? ' come' : '') + (o.q ? '' : ' cajon')); }
    }
    tap(tab, (ev) => {
      if (!ops) return; const i = turno, r = tab.getBoundingClientRect(), [x, y] = gira([(ev.clientX - r.left) / r.width * AN, (ev.clientY - r.top) / r.height * AL]), u = AN / r.width;
      // La casilla tocada es la columna entera; si no es de las que valen, la de al lado
      const cerca = (l) => { let m = null, min = Math.max(C * .62, 24 * u); for (const q of l) { const [a, b] = sitio(i === mira, q, 0, 1); if (q !== 25 && (b > H / 2) !== (y > H / 2)) continue; const d = Math.abs(a - x); if (d < min) { min = d; m = q; } } return m; };
      const des = sel == null ? [] : ops.filter((o) => o.p === sel).map((o) => o.q), q = cerca([...des, ...origenes()]);
      if (q != null && des.includes(q)) { const o = ops.find((z) => z.p === sel && z.q === q); ops = null; limpia(); g.juega({ t: 'mueve', p: o.p, d: o.d }); return; }
      if (q == null || q === sel) { if (sel != null && origenes().length > 1) ofrece(i); return; }
      escoge(i, q); suenaFicha();
    }, 60);
    let turno = null;
    const pide = (e, i) => { const n = e.quedan.length; return `${quien(g, i)}: ${e.f[i][25] ? 'mete la ficha de la barra.' : e.dados[0] === e.dados[1] && n > 1 ? `dobles, ${n === 4 ? 'mueves cuatro veces' : `te quedan ${n}`} ${n === 4 ? 'un' : 'de'} ${e.dados[0]}.` : n === 1 ? `te queda un ${e.quedan[0]}.` : 'elige una ficha.'}`; };

    // Lleva la ficha de encima de una casilla a otra
    async function lleva(i, p, q, { ms = 300, alto = .5 } = {}) {
      const de = lugar(i, p, hay[i][p].length - 1, hay[i][p].length), el = hay[i][p].pop(); cuenta(i, p); hay[i][q].push(el); coloca(i, p); coloca(i, q); const n = hay[i][q].length, a = lugar(i, q, n - 1, n);
      el.classList.remove('vale', 'alza'); el.classList.add('va'); el.style.zIndex = 40;
      await recorre(el, [[...de, 1], [...a, 1]], { px: tab.clientWidth / AN, ms, ritmo: () => Math.max(.45, g.ritmo()), alto: F * alto * tab.clientWidth / AN });
      el.classList.remove('va'); el.style.zIndex = 3 + n; cuenta(i, q); return el;
    }
    return {
      activa(i, e) {
        ops = null; limpia(); turno = i; dados.pide(i != null && e.fase === 'tira' ? i : null); tab.classList.toggle('eligiendo', i != null && e.fase !== 'tira');
        if (i == null) return;
        if (e.fase === 'tira') { g.di(`${quien(g, i)}: tira los dados.`); return; }
        ops = reglas.opciones(e); g.di(pide(e, i)); ofrece(i);
      },
      async pinta(antes, j, e) {
        limpia();
        for (const [q, i, x, y] of e.pasos) {
          if (!g.viva() && e.gana === null) return;
          if (q === 'dados') { dados.gasta(i, [false, false]); g.di(`${quien(g, i)} tira…`); await dados.tira(i, x, 600 * Math.max(.5, g.ritmo())); g.di(`${quien(g, i)} saca ${x[0] === x[1] ? `<b>dobles de ${x[0]}</b>` : `<b>${x[0]}</b> y <b>${x[1]}</b>`}.`); await g.pausa(g.bot(i) ? 420 : 140); }
          else if (q === 'va') { if (g.bot(i)) { marca(lugar(i, x, hay[i][x].length - 1, hay[i][x].length), 'ult'); } const el = await lleva(i, x, y); if (!y) { pop(el, { to: 1.2, ms: 260 }); burst(el, { n: 8, spread: 34 }); efecto('acierto'); } if (g.bot(i)) await g.pausa(150); }
          else if (q === 'come') { g.di(`Una ficha de ${quien(g, i)} va a la barra.`, 'aviso'); efecto('fallo'); await lleva(i, x, 25, { ms: 460, alto: 1.1 }); await g.pausa(260); }
          else if (q === 'nada') { g.di(e.pasos.some((z) => z[0] === 'dados') ? `${quien(g, i)} saca ${e.dados.join(' y ')} y no puede mover.` : `${quien(g, i)} no puede mover más.`, 'aviso'); await g.pausa(g.bot(i) ? 900 : 1300); }
        }
        todo(e); for (const i of [0, 1]) gastados(e, i);
        const va = g.R.turno(e); if (va >= 0 && g.bot(va) && va !== g.R.turno(antes)) g.di(`Le toca a ${quien(g, va)}.`);
      },
      quita: dados.quita,
    };
  },
};
