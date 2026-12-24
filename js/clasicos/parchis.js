// Parchís: el tablero, las fichas y el dado. Las reglas y los rivales están en parchis-reglas.js; lo común a todos los juegos de
// mesa (sitios, turnos, tiempo, partida a medias, final), en nucleo.js.
import { h, tap, fit } from '../ui.js';
import { zoomable } from '../zoom.js';
import { esc } from '../util.js';
import { anim, burst, pop } from '../anim.js';
import { suenaFicha, efecto } from '../efectos.js';
import { reglas, casilla, COLORES, SALIDA, SEGUROS, PASILLO, META, haLlegado } from './parchis-reglas.js';
import { dadosDe } from './dado.js';
import { recorre } from './salta.js';

const NOMBRES = ['Amarillo', 'Azul', 'Rojo', 'Verde'];
const COLOR = [{ c: '#E9AC1C', t: '#3A2A06' }, { c: '#2C6CC0', t: '#fff' }, { c: '#CB3A35', t: '#fff' }, { c: '#2A8C54', t: '#fff' }];

// ---------------- El tablero ----------------
// En unidades del dibujo: casillas de 16 × 10, casas de 70 × 70 y 188 de lado. Se dibuja el brazo de abajo (de la 60 a la 8, con el
// pasillo amarillo) y los otros tres son el mismo, girado un cuarto de vuelta cada vez hacia la derecha del que juega
const L = 188, M = L / 2, A = 16, B = 10, X = [70, 86, 102];
const gira = ([x, y], q) => { for (let i = 0; i < q; i++) [x, y] = [y, L - x]; return [x, y]; };
const abajo = (fila) => L - B * (fila + 1) + B / 2; // altura del centro de cada fila, desde el borde
// Centro de una casilla del brazo de abajo: m de -8 (la 60) a 8, y 0 la 68
const centroBrazo = (m) => (m === 0 ? [M, abajo(0)] : m > 0 ? (m === 8 ? [X[2] + 4.6, 113.4] : [X[2] + A / 2, abajo(m - 1)]) : (m === -8 ? [X[0] + 11.4, 113.4] : [X[0] + A / 2, abajo(-m - 1)]));
const partes = (n) => { const q = Math.floor(((n + 8) % 68) / 17), m = ((n + 8) % 68) - 17 * q - 8; return [q, m]; };
export const centro = (n) => { const [q, m] = partes(n); return gira(centroBrazo(m), q); };
const CASAS = [[153, 153], [153, 35], [35, 35], [35, 153]];
const HUECOS = { 2: [[-11, 0], [11, 0]], 4: [[-10.5, -10.5], [10.5, -10.5], [-10.5, 10.5], [10.5, 10.5]] };
// Dónde se dibuja la ficha k del color c cuando va por el punto p. par: 0 si está sola, -1 o 1 si comparte la casilla
function sitio(c, k, p, fichas, par = 0, puesto = 0) {
  if (p === 0) { const [x, y] = CASAS[c], [dx, dy] = HUECOS[fichas][k]; return [x + dx, y + dy, 1]; }
  if (p === META) { const [dx, dy] = [[-6.6, 11.4], [6.6, 11.4], [0, 11.4], [0, 5.6]][puesto]; const [x, y] = gira([M + dx, M + dy], c); return [x, y, .58]; }
  const enPasillo = p >= PASILLO, q = enPasillo ? c : partes(casilla(c, p))[0];
  const [x, y] = enPasillo ? gira([M, abajo(p - PASILLO + 1)], c) : centro(casilla(c, p));
  const d = par * 4.2;
  return [x + (q % 2 ? 0 : d), y + (q % 2 ? d : 0), 1];
}

const pol = (l) => l.map(([x, y]) => `${+x.toFixed(2)},${+y.toFixed(2)}`).join(' ');
const estrella = (cx, cy, r, k = .62) => pol(Array.from({ length: 16 }, (_, i) => { const a = Math.PI / 8 * i, q = i % 2 ? r * k : r; return [cx + q * Math.sin(a), cy - q * Math.cos(a)]; }));
function tablero(juegan, fichas) {
  const s = [], ESQ = [[118, 118], [118, 0], [0, 0], [0, 118]];
  s.push('<defs>', COLOR.map((x, i) => `<radialGradient id="pa-g${i}" cx=".35" cy=".28" r="1.05"><stop offset="0" stop-color="var(--l${i})"/><stop offset=".62" stop-color="var(--c${i})"/><stop offset="1" stop-color="var(--d${i})"/></radialGradient>`).join(''), '</defs>');
  s.push(`<rect class="pa-suelo" width="${L}" height="${L}" rx="7"/>`);
  // Las casas: azulejo del color, con lacería, y un patio blanco para las fichas
  ESQ.forEach(([x, y], c) => {
    const [cx, cy] = CASAS[c];
    s.push(`<g class="pa-casa c${c}${juegan.includes(c) ? '' : ' vacia'}"><rect x="${x + 2.2}" y="${y + 2.2}" width="65.6" height="65.6" rx="7" fill="url(#pa-g${c})"/><g class="pa-lac">`);
    for (const [dx, dy] of [[-26, -26], [26, -26], [-26, 26], [26, 26]]) s.push(`<polygon points="${estrella(cx + dx, cy + dy, 5.6)}"/><circle cx="${cx + dx}" cy="${cy + dy}" r="1.500"/>`);
    s.push(`<circle cx="${cx}" cy="${cy}" r="28.600"/></g><circle class="pa-patio" cx="${cx}" cy="${cy}" r="26"/><circle class="pa-aro" cx="${cx}" cy="${cy}" r="23.600"/>${juegan.includes(c) ? HUECOS[fichas].map(([dx, dy]) => `<circle class="pa-hueco" cx="${cx + dx}" cy="${cy + dy}" r="6.200"/>`).join('') : ''}</g>`);
  });
  // Las casillas
  for (let n = 1; n <= 68; n++) {
    const [q, m] = partes(n), f = Math.abs(m) - 1;
    const p = m === 0 ? [[X[1], L], [X[2], L], [X[2], L - B], [X[1], L - B]]
      : m === 8 ? [[X[2], 118], [118, 118], [108, 108], [X[2], 108]] : m === -8 ? [[X[1], 118], [70, 118], [80, 108], [X[1], 108]]
        : (() => { const x = m > 0 ? X[2] : X[0], y = L - B * f; return [[x, y], [x + A, y], [x + A, y - B], [x, y - B]]; })();
    const sal = SALIDA.indexOf(n), [cx, cy] = centro(n);
    s.push(`<polygon class="pa-c${sal >= 0 ? ' c' + sal : ''}" points="${pol(p.map((x) => gira(x, q)))}"/>`);
    if (SEGUROS.has(n)) s.push(`<circle class="pa-seg${sal >= 0 ? ' sal' : ''}" cx="${cx}" cy="${cy}" r="3.700"/>`);
    else if (!(Math.abs(m) === 8)) s.push(`<text class="pa-n" x="${cx}" y="${cy + 1.45}">${n}</text>`);
    else s.push(`<text class="pa-n" x="${cx}" y="${cy + 1.45}">${n}</text>`);
  }
  // Los pasillos y la meta
  for (let c = 0; c < 4; c++) {
    for (let f = 1; f <= 7; f++) { const y = L - B * f; s.push(`<polygon class="pa-c c${c}" points="${pol([[X[1], y], [X[2], y], [X[2], y - B], [X[1], y - B]].map((x) => gira(x, c)))}"/>`); }
    s.push(`<polygon class="pa-meta c${c}" points="${pol([[80, 108], [108, 108], [M, M]].map((x) => gira(x, c)))}"/>`);
  }
  s.push(`<polygon class="pa-sol" points="${estrella(M, M, 4.600, .56)}"/><rect class="pa-borde" x=".6" y=".6" width="${L - 1.2}" height="${L - 1.2}" rx="6.500"/>`);
  return `<svg class="pa-svg" viewBox="0 0 ${L} ${L}" aria-hidden="true">${s.join('')}</svg>`;
}
const FICHA = (c) => `<svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12.300" cy="14.600" rx="10.200" ry="8.600" fill="rgb(30 20 10 / .28)"/><circle cx="12" cy="12.800" r="10" fill="var(--d${c})"/><circle cx="12" cy="11.300" r="10" fill="url(#pa-g${c})"/><circle cx="12" cy="11.300" r="6.100" fill="none" stroke="rgb(255 255 255 / .55)" stroke-width="1.300"/><path d="M5.200 7.900a7.800 7.800 0 0 1 6.300-4.300" fill="none" stroke="rgb(255 255 255 / .8)" stroke-width="1.500" stroke-linecap="round"/></svg>`;

const quien = (g, i) => `<b>${esc(g.nombre(i))}</b>`;
const NADA = { casa: 'Hace falta un 5 para salir', mueve: 'No puede mover ninguna ficha', premio: 'Ninguna ficha puede contar tantas' };

export const parchis = {
  reglas,
  sitios: { nombres: NOMBRES, colores: COLOR, min: 2, inicio: [0, 2], lado: ['abajo', 'arriba', 'arriba', 'abajo'], orden: [2, 1, 3, 0] },
  rival: [
    'Mueve casi siempre la primera ficha que ve.',
    'Avanza sin fijarse mucho en el peligro.',
    'Come cuando puede y busca los seguros.',
    'Mide el riesgo de cada ficha y cierra el paso con barreras.',
    'Calcula lo que puede pasar en la siguiente vuelta. Los dados, eso sí, son iguales para todos.',
  ],
  opciones: [{ key: 'fichas', titulo: 'Partida', def: 4, valores: [[2, 'Corta', 'Dos fichas cada uno'], [4, 'La de siempre', 'Cuatro fichas cada uno']] }],
  tiempo: [15, 30, 60],
  segundos({ opts, juegan, personas }) {
    const n = juegan.length, tiradas = opts.fichas === 4 ? [0, 0, 180, 264, 357][n] : [0, 0, 95, 128, 167][n];
    return Math.round(tiradas * (personas * 4.200 + (n - personas) * 1.900) / n);
  },
  como: ({ opts }) => [
    `Gana quien lleve antes sus <b>${opts.fichas === 2 ? 'dos' : 'cuatro'} fichas</b> al centro del tablero, dando la vuelta entera y subiendo por el pasillo de su color.`,
    'Para sacar una ficha de casa hace falta un <b>5</b>.',
    'Con un <b>6</b> se vuelve a tirar, y cuenta 7 si no te quedan fichas en casa. Al tercer 6 seguido, la última ficha que has movido vuelve a casa.',
    'Si caes donde hay una ficha de otro color, te la comes: vuelve a su casa y tú cuentas <b>20</b> con la ficha que quieras. En las casillas con un círculo, los seguros, nadie come a nadie.',
    'Dos fichas del mismo color en una casilla forman una <b>barrera</b>: no la pasa nadie. Si es tuya y sacas un 6, tienes que abrirla.',
    'Al meta se llega con la tirada justa, y al llegar cuentas <b>10</b> con otra ficha.'.replace('Al meta', 'A la meta'),
  ],
  monta(escena, est, g) {
    const { fichas, juegan } = est, F = COLORES.map(() => []);
    let puede = null; // las jugadas entre las que puede elegir quien tiene el turno
    const capa = h('div', { class: 'pa-capa' }), tab = h('div', { class: 'pa-tab', html: tablero(juegan, fichas) }, capa);
    const marco = h('div', { class: 'me-tabl' }, fit(zoomable(tab), 1, 200));
    escena.classList.add('me-cuadro');
    escena.append(...juegan.map((i) => g.tarjeta(i)), marco, g.voz());
    if (g.mesa) escena.append(g.voz('arriba'));
    const dados = dadosDe(g, 1, () => g.juega({ t: 'tira' }));
    // Las fichas
    for (const c of juegan) for (let k = 0; k < fichas; k++) {
      const b = h('button', { class: `pa-f c${c}`, type: 'button', tabindex: '-1', 'aria-label': `Ficha ${NOMBRES[c].toLowerCase()} ${k + 1}`, html: FICHA(c) });
      F[c][k] = b; capa.append(b);
    }
    // Se toca una ficha, el sitio al que iría o cerca de cualquiera de los dos: vale lo que quede más próximo al dedo
    tap(tab, (ev) => {
      if (!puede) return;
      const r = tab.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width * L, y = (ev.clientY - r.top) / r.height * L;
      let m = null, min = Math.max(11, 26 / r.width * L);
      for (const j of puede) for (const [px, py] of [j.desde, j.hasta]) { const d = Math.hypot(px - x, py - y); if (d < min) { min = d; m = j; } }
      if (m) elige(m);
    }, 60);
    const elige = (m) => { quitaMarcas(); puede = null; g.juega({ t: 'mueve', f: m.k }); };

    // Dónde va cada ficha en el estado e: [x, y, tamaño]
    function lugares(e) {
      const res = COLORES.map(() => []), hay = {};
      for (const c of juegan) e.p[c].forEach((p, k) => { if (p && p < META) (hay[p >= PASILLO ? `p${c}-${p}` : casilla(c, p)] ||= []).push([c, k]); });
      for (const c of juegan) { let puesto = 0; e.p[c].forEach((p, k) => {
        const l = p && p < META ? hay[p >= PASILLO ? `p${c}-${p}` : casilla(c, p)] : [], par = l.length > 1 ? (l.findIndex(([a, b]) => a === c && b === k) ? 1 : -1) : 0;
        res[c][k] = sitio(c, k, p, fichas, par, p === META ? puesto++ : 0);
      }); }
      return res;
    }
    let donde = lugares(est);
    const pon = (b, [x, y, z]) => { b.style.left = x / L * 100 + '%'; b.style.top = y / L * 100 + '%'; b.style.scale = z === 1 ? '' : String(z); };
    const coloca = (e, menos = null) => { donde = lugares(e); for (const c of juegan) F[c].forEach((b, k) => { if (b !== menos) pon(b, donde[c][k]); }); };
    const notas = (e) => { for (const c of juegan) { const n = haLlegado(e, c); g.nota(c, `<span class="pa-metas" aria-label="${n} de ${fichas} en la meta">${Array.from({ length: fichas }, (_, k) => `<i${k < n ? ' class="ya"' : ''}></i>`).join('')}</span>`); } };
    coloca(est); notas(est);
    if (est.dado) dados.pon(est.va, [est.dado]);

    const quitaMarcas = () => { tab.querySelectorAll('.pa-dest').forEach((x) => x.remove()); tab.querySelectorAll('.pa-f.sel').forEach((x) => x.classList.remove('sel')); tab.classList.remove('eligiendo'); };
    // Salta de casilla en casilla, desde donde se veía
    async function anda(b, c, k, de, a, final, ms) {
      const pasos = de === 0 ? [1] : Array.from({ length: a - de }, (_, i) => de + i + 1), desde = donde[c][k];
      b.classList.add('va'); pon(b, final);
      await recorre(b, [desde, ...pasos.slice(0, -1).map((p) => sitio(c, k, p, fichas)), final], { px: tab.clientWidth / L, ms, ritmo: g.ritmo });
    }

    // Lo que se dice al pedir una jugada
    const pide = (i, e) => (e.fase === 'tira' ? (e.seis ? `${quien(g, i)}: vuelve a tirar.` : `${quien(g, i)}: tira el dado.`)
      : e.fase === 'premio' ? `${quien(g, i)}: cuenta ${e.premio} con la ficha que quieras.`
        : reglas.motivo(e) === 'barrera' ? `${quien(g, i)}: con un 6 hay que abrir la barrera. Elige ficha.` : `${quien(g, i)}: has sacado un ${e.dado}${e.dado === 6 && !e.p[i].includes(0) ? ', que cuenta 7' : ''}. Elige ficha.`);

    return {
      activa(i, e) {
        quitaMarcas(); puede = null;
        dados.pide(i != null && e.fase === 'tira' ? i : null);
        if (i == null) return;
        g.di(pide(i, e));
        if (e.fase === 'tira') return;
        const l = reglas.destinos(e).map((m) => { const f = lugaresTras(e, m); return { ...m, desde: donde[m.c][m.k], hasta: f }; });
        puede = l;
        tab.classList.add('eligiendo');
        for (const m of l) {
          // De dos fichas juntas se marca la de encima
          F[m.c][m.k].classList.add('sel');
          const d = h('span', { class: `pa-dest c${m.c}${m.come ? ' come' : ''}` }); pon(d, m.hasta); capa.prepend(d);
        }
      },
      async pinta(antes, j, e) {
        quitaMarcas();
        const v = JSON.parse(JSON.stringify(antes)); // se va moviendo a la vez que se cuenta
        for (const [q, c, ...x] of e.pasos) {
          if (!g.viva() && e.fase !== 'fin') return;
          if (q === 'dado') { g.di(`${quien(g, c)} tira…`); await dados.tira(c, x, 620 * Math.max(.5, g.ritmo())); g.di(`${quien(g, c)} saca un <b>${x[0]}</b>.`); await g.pausa(g.bot(c) ? 260 : 160); }
          else if (q === 'mueve') await mueve(v, c);
          else if (q === 'premio') { g.di(x[0] === 20 ? `¡${quien(g, c)} come y cuenta <b>20</b>!` : `¡Una ficha de ${quien(g, c)} en la meta! Cuenta <b>10</b>.`); await g.pausa(520); }
          else if (q === 'nada') { g.di(`${quien(g, c)} saca un <b>${e.dado}</b>. ${NADA[x[0]]}.`); await g.pausa(g.bot(c) ? 620 : 1050); }
          else if (q === 'castigo') {
            const [k, de] = x;
            g.di(k < 0 ? `Tercer 6 seguido de ${quien(g, c)}: pierde el turno.` : `Tercer 6 seguido: la última ficha de ${quien(g, c)} vuelve a casa.`, 'aviso');
            await g.pausa(500);
            if (k >= 0 && de) { v.p[c][k] = 0; await aCasa(v, c, k); }
            await g.pausa(900);
          }
        }
        coloca(e); notas(e);
      },
      quita: dados.quita,
    };
    function lugaresTras(e, m) { const x = { p: e.p.map((l) => l.slice()) }; if (m.come) x.p[m.come[0]][m.come[1]] = 0; x.p[m.c][m.k] = m.a; return lugares(x)[m.c][m.k]; }
    async function mueve(v, m) {
      const b = F[m.c][m.k], comida = m.come && F[m.come[0]][m.come[1]];
      v.p[m.c][m.k] = m.a;
      if (m.come) v.p[m.come[0]][m.come[1]] = 0;
      const nuevos = lugares(v);
      // Las que se quedan solas o hacen sitio se recolocan mientras tanto; la comida espera a que lleguen a ella
      for (const c of juegan) F[c].forEach((x, k) => { if (x !== b && x !== comida) pon(x, nuevos[c][k]); });
      await anda(b, m.c, m.k, m.de, m.a, nuevos[m.c][m.k], m.sale ? 340 : 150);
      donde = nuevos;
      if (comida) { burst(b, { n: 12, spread: 40 }); await aCasa(v, ...m.come); }
      if (m.llega) { burst(b, { n: 18, spread: 60 }); pop(g.tarjeta(m.c), { to: 1.05 }); efecto('acierto'); notas(v); }
    }
    async function aCasa(v, c, k) {
      const b = F[c][k], de = donde[c][k], r = tab.clientWidth / L, l = lugares(v), a = l[c][k];
      const x0 = parseFloat(b.style.left) / 100 * L, y0 = parseFloat(b.style.top) / 100 * L;
      b.classList.add('va'); pon(b, a);
      efecto('fallo');
      await anim(b, [{ translate: `${(x0 - a[0]) * r}px ${(y0 - a[1]) * r}px`, scale: '1', rotate: '0deg' }, { translate: `${(x0 - a[0]) * r * .5}px ${(y0 - a[1]) * r * .5 - 26}px`, scale: '1.35', rotate: '200deg', offset: .5 }, { translate: '0px 0px', scale: '1', rotate: '360deg' }], { duration: 560 * Math.max(.5, g.ritmo()), easing: 'ease-in-out' });
      b.classList.remove('va'); suenaFicha();
      donde = l; void de;
    }
  },
};
