// El dominó: las fichas, la mesa y las manos. Las reglas están en domino-reglas.js; dónde va cada ficha, en domino-mesa.js; las manos
// tapadas, en mano.js, y lo común a los juegos de mesa, en nucleo.js.
import { h, tap, openSheet, hideSheet } from '../ui.js';
import { esc, listaY, enEste } from '../util.js';
import { pop, burst, still } from '../anim.js';
import { suenaFicha, efecto } from '../efectos.js';
import { reglas, FICHAS, doble, puede } from './domino-reglas.js';
import { coloca, hueco, medida, topeDe } from './domino-mesa.js';
import { manos } from './mano.js';

// ---------------- Las fichas ----------------
// Marfil con el clavillo de latón y los puntos de un color para cada número, como en muchos dominós: se casan de un vistazo
const PUNTOS = [[], [[0, 0]], [[-1, -1], [1, 1]], [[-1, -1], [0, 0], [1, 1]], [[-1, -1], [1, -1], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], [[-1, -1], [0, -1], [1, -1], [-1, 1], [0, 1], [1, 1]]];
const TINTA = ['', '#1F6FB2', '#2E8B4F', '#C5352C', '#7A3E9D', '#D07A12', '#1D2B4F'];
const media = (n, x) => PUNTOS[n].map(([a, b]) => `<circle cx="${x + a * 25}" cy="${50 + b * 25}" r="10.500" fill="${TINTA[n]}"/>`).join('');
export const fichaSvg = (f) => { const [a, b] = FICHAS[f]; return `<svg viewBox="0 0 200 100" aria-hidden="true"><rect x="2.500" y="6" width="195" height="93" rx="17" fill="#B9A27A"/><rect x="2.500" y="1.500" width="195" height="93" rx="17" fill="#FFFCF2" stroke="#CDB98F" stroke-width="2"/><path d="M100 14V84" stroke="#CDB98F" stroke-width="3.500"/><g transform="translate(0 -2)">${media(a, 50)}${media(b, 150)}</g><circle cx="100" cy="48" r="5.500" fill="#D9A93A" stroke="#A87E22" stroke-width="1.500"/></svg>`; };
const DORSO = '<svg viewBox="0 0 200 100" aria-hidden="true"><rect x="2.500" y="6" width="195" height="93" rx="17" fill="#15412F"/><rect x="2.500" y="1.500" width="195" height="93" rx="17" fill="#2B7A57" stroke="#1D5A40" stroke-width="2"/><path d="M100 20 126 48 100 76 74 48Z" fill="none" stroke="#8FD0AE" stroke-width="4"/><circle cx="100" cy="48" r="7" fill="#8FD0AE"/></svg>';
const NUM = ['blanca', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis'];
export const nombre = (f) => { const [a, b] = FICHAS[f]; return a === b ? (a ? `el ${NUM[a]} doble` : 'la blanca doble') : a ? `el ${NUM[a]}-${NUM[b]}` : `la blanca-${NUM[b]}`; };
// De pie, para la mano: el número pequeño arriba
const dePie = (html) => h('span', { class: 'do-pie', html });

const quien = (g, i) => `<b>${esc(g.nombre(i))}</b>`;
const V = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

export const domino = {
  reglas,
  sitios: {
    nombres: ['Azul', 'Rojo', 'Celeste', 'Naranja'], colores: [{ c: '#2A62AE', t: '#fff' }, { c: '#C43B33', t: '#fff' }, { c: '#3FA3CE', t: '#07303F' }, { c: '#E08A2B', t: '#3A2204' }],
    min: 2, inicio: [0, 2], lado: ['abajo', 'arriba', 'arriba', 'abajo'], orden: [2, 1, 3, 0],
  },
  parejas: ({ opts, juegan }) => juegan.length === 4 && opts.modo === 'parejas',
  rival: [
    'Pone la primera ficha que casa.',
    'Suelta pronto los dobles y las fichas altas.',
    'Procura quedarse con números variados.',
    'Se acuerda de lo que no tiene cada uno y le cierra las puntas.',
    'Piensa cómo pueden estar repartidas las fichas que no ve.',
  ],
  opciones: [
    { key: 'meta', titulo: 'Partida', def: 50, valores: [[0, 'Una mano', 'Rápida'], [50, 'A 50', 'Unas cuatro manos'], [100, 'A 100', 'La de siempre']] },
    { key: 'modo', titulo: 'Con cuatro jugadores', def: 'parejas', valores: [['parejas', 'Por parejas', 'Con quien está enfrente'], ['solos', 'Cada uno por su cuenta', '']], si: ({ juegan }) => juegan.length === 4 },
  ],
  tiempo: [20, 40, 90],
  segundos({ opts, juegan, personas }) {
    const n = juegan.length, mano = [0, 0, 17, 21, 23][n], cuantas = opts.meta ? Math.max(1, opts.meta / 100 * (n === 4 && opts.modo === 'parejas' ? 6.8 : [0, 0, 9.4, 7.4, 10.1][n])) : 1;
    return Math.round(cuantas * (12 + mano * (personas * 5.500 + (n - personas) * 1.700) / n));
  },
  como: ({ opts, juegan }) => [
    'Las fichas se ponen en fila, casando los números: en tu turno pones una que tenga el <b>mismo número</b> que una de las dos puntas.',
    'Toca una de tus fichas para ponerla. Si vale en las dos puntas, toca después el sitio que quieras.',
    juegan.length === 4 ? enEste('Si no tienes ninguna que case, <b>pasas</b>: lo hace el móvil por ti.') : enEste('Si no tienes ninguna que case, <b>robas</b> del montón hasta que salga una que sí, o pasas si ya no quedan. Lo hace el móvil por ti.'),
    'Gana la mano quien se queda antes sin fichas y se apunta los <b>puntos de las que quedan</b> en las manos. Si nadie puede poner, la mano se cierra y gana quien tenga menos puntos.',
    ...(opts.meta ? [`Gana la partida quien llegue antes a <b>${opts.meta} puntos</b>.`] : []),
    ...(juegan.length === 4 && opts.modo === 'parejas' ? ['Vas <b>con quien tienes enfrente</b>: lo que gane cada uno es para los dos.'] : []),
    'La primera mano la abre el seis doble; las siguientes, por turno, con la ficha que se quiera.',
  ],
  monta(escena, est, g) {
    const { juegan } = est, varias = g.solo == null;
    let puede1 = null, izq = 0, piezas = [], total = null, W = 0, H = 0, u = 20;
    const capa = h('div', { class: 'do-capa' }), pozo = h('div', { class: 'do-pozo' }), mesa = h('div', { class: 'do-mesa' }, capa, pozo);
    const M = manos(g, { cls: 'do-mano', pieza: (f) => dePie(fichaSvg(f)), dorso: () => dePie(DORSO), alTocar: toca });
    const fila = (lado) => { const l = g.mesa ? juegan.filter((i) => g.lado(i) === lado) : juegan; return h('div', { class: `do-fila n${l.length} ${lado}` }, ...l.map((i) => g.tarjeta(i))); };
    escena.classList.add('me-manos');
    if (g.mesa) escena.append(M.arriba, g.voz('arriba'), fila('arriba'), mesa, fila('abajo'), g.voz(), M.abajo);
    else escena.append(fila(''), mesa, g.voz(), M.abajo);

    // ---- La mesa ----
    // izq: cuántas fichas hay a la izquierda de la que abrió. Al volver a una partida a medias se busca el reparto más igualado
    izq = Math.floor((est.mesa.length - 1) / 2);
    const tam = () => { const r = mesa.getBoundingClientRect(); W = mesa.clientWidth; H = mesa.clientHeight; return r; };
    const plan = (m, n) => {
      const [base, tope] = topeDe(W - 14, H - 14), l = m.length ? coloca(m, n, tope, doble) : [];
      let x0 = -1, x1 = 1, y0 = -1, y1 = 1; for (const p of l) { const [w, a] = medida(p); x0 = Math.min(x0, p.x - w / 2); x1 = Math.max(x1, p.x + w / 2); y0 = Math.min(y0, p.y - a / 2); y1 = Math.max(y1, p.y + a / 2); }
      return { l, tope, u: Math.min((W - 14) / (x1 - x0), (H - 14) / (y1 - y0), base * 1.35, 64), x0, x1, y0, y1 };
    };
    const situa = (el, p) => { el.style.left = p.x * 100 + 'px'; el.style.top = p.y * 100 + 'px'; };
    // La capa se dibuja a 100 píxeles por media ficha y se encoge entera: así las fichas ya puestas se mueven todas juntas
    function encuadra(P, ya = false) {
      total = P; u = P.u; capa.style.transition = ya ? 'none' : '';
      capa.style.transform = `translate(${W / 2 - (P.x0 + P.x1) / 2 * u}px,${H / 2 - (P.y0 + P.y1) / 2 * u}px) scale(${u / 100})`;
    }
    const nueva = (f, v, p) => { const el = h('span', { class: 'do-f', html: fichaSvg(f), style: { '--g': `${(p.g + (v ? 180 : 0)) % 360}deg` } }); situa(el, p); return el; };
    function mesaEntera(e) {
      tam(); const P = plan(e.mesa, izq);
      capa.replaceChildren(...e.mesa.map(([f, v], k) => nueva(f, v, P.l[k]))); piezas = [...capa.children];
      encuadra(P, true);
      if (piezas.length) { piezas[0].classList.add('punta'); piezas[piezas.length - 1].classList.add('punta'); }
    }
    const obs = new ResizeObserver(() => { if (g.viva()) { mesaEntera(ahora); if (puede1) huecos(puede1); } });

    // Pone la ficha volando desde de (un rectángulo de la pantalla)
    async function ponla(e, f, lado, de) {
      if (e.mesa.length === 1) izq = 0; else if (!lado) izq++;
      const P = plan(e.mesa, izq), k = lado ? e.mesa.length - 1 : 0, [, v] = e.mesa[k];
      const el = nueva(f, v, P.l[k]);
      if (lado) { capa.append(el); piezas.push(el); } else { capa.prepend(el); piezas.unshift(el); }
      piezas.forEach((x, q) => { situa(x, P.l[q]); x.classList.toggle('punta', q === 0 || q === piezas.length - 1); });
      encuadra(P);
      if (!still() && de) {
        const r = mesa.getBoundingClientRect(), cx = r.left + W / 2 + (P.l[k].x - (P.x0 + P.x1) / 2) * u, cy = r.top + H / 2 + (P.l[k].y - (P.y0 + P.y1) / 2) * u, z = Math.max(de.width, de.height) / (2 * u);
        el.classList.add('vuela');
        const giro = getComputedStyle(el).getPropertyValue('--g');
        try { await el.animate([{ translate: `${(de.left + de.width / 2 - cx) / u * 100}px ${(de.top + de.height / 2 - cy) / u * 100}px`, scale: String(z), rotate: '90deg' }, { translate: '0 0', scale: '1', rotate: giro }], { duration: 380 * g.ritmo(), easing: 'cubic-bezier(.25,.75,.35,1)' }).finished; } catch (x) { /* se ha salido */ }
        el.classList.remove('vuela');
      }
      suenaFicha();
    }

    // ---- Lo que se elige ----
    const quitaHuecos = () => capa.querySelectorAll('.do-hueco').forEach((x) => x.remove());
    function huecos(l) {
      quitaHuecos(); puede1 = l;
      for (const j of l) {
        const p = hueco(ahora.mesa, izq, total.tope, doble, j.f, j.l), [w, a] = medida(p);
        const b = h('button', { class: 'do-hueco', type: 'button', 'aria-label': j.l ? 'Ponerla a la derecha' : 'Ponerla a la izquierda', style: { width: w * 100 + 'px', height: a * 100 + 'px' } });
        situa(b, p); tap(b, () => { if (puede1) juega(j); }, 120); capa.append(b);
      }
      // Que se vean los dos huecos: se aleja un poco si hace falta
      const q = [...capa.querySelectorAll('.do-hueco')].map((b) => [parseFloat(b.style.left) / 100, parseFloat(b.style.top) / 100, parseFloat(b.style.width) / 200, parseFloat(b.style.height) / 200]);
      const P = { ...total }; for (const [x, y, w, a] of q) { P.x0 = Math.min(P.x0, x - w); P.x1 = Math.max(P.x1, x + w); P.y0 = Math.min(P.y0, y - a); P.y1 = Math.max(P.y1, y + a); }
      P.u = Math.min(P.u, (W - 14) / (P.x1 - P.x0), (H - 14) / (P.y1 - P.y0)); encuadra(P);
    }
    function juega(j) { quitaHuecos(); puede1 = null; g.juega(j); }
    function toca(f) {
      const l = puede(ahora, ahora.va).filter((j) => j.f === f);
      if (l.length === 1) { juega(l[0]); return; }
      if (puede1 && puede1[0].f === f) { quitaHuecos(); puede1 = null; M.marca(-1); g.di(pide(ahora)); return; }
      M.marca(f); huecos(l); g.di(`${quien(g, ahora.va)}: ¿en qué punta la pones?`);
    }
    const pide = (e) => (e.abre >= 0 ? `${quien(g, e.va)}: abres tú, con ${nombre(e.abre)}.` : !e.mesa.length ? `${quien(g, e.va)}: abres tú, con la ficha que quieras.` : e.ext[0] === e.ext[1] ? `${quien(g, e.va)}: pon una con un <b>${e.ext[0]}</b>.` : `${quien(g, e.va)}: pon una con un <b>${e.ext[0]}</b> o un <b>${e.ext[1]}</b>.`);

    // ---- Tarjetas y montón ----
    const notas = (e) => {
      for (const i of juegan) g.nota(i, `${V(e.manos[i].length, 'ficha', 'fichas')}${e.meta ? `<span>${V(e.puntos[i], 'punto', 'puntos')}</span>` : ''}`);
      pozo.innerHTML = e.pozo.length ? `${DORSO}<b>${e.pozo.length}</b>` : ''; pozo.setAttribute('aria-label', `Quedan ${e.pozo.length} en el montón`);
    };
    let ahora = est;
    notas(est);
    const mano = (e, vale = null) => { if (!varias) M.pon(g.solo, e.manos[g.solo], vale); };
    mano(est);
    if (varias) M.tapa();
    requestAnimationFrame(() => { mesaEntera(ahora); obs.observe(mesa); });

    // El resumen de la mano: quién gana, cuánto se apunta y lo que tenía cada uno
    const resumen = (r, e) => new Promise((ok) => {
      const tit = !r.ganan.length ? 'Mano cerrada, sin ganador' : r.ganan.includes(g.solo) ? (r.ganan.length > 1 ? '¡Ganáis la mano!' : '¡Ganas la mano!') : `${r.ganan.length > 1 ? 'Ganan' : 'Gana'} ${listaY(r.ganan.map(g.nombre))}`;
      const b = h('button', { class: 'btn', type: 'button', 'data-back': true }, e.fase === 'fin' ? 'Ver el resultado' : 'Siguiente mano'); tap(b, () => { hideSheet(); ok(); });
      openSheet(h('div', { class: 'in do-resumen', role: 'dialog', 'aria-label': 'Resultado de la mano' }, h('h3', {}, tit),
        h('p', { class: 'ex', html: !r.ganan.length ? 'Nadie podía poner y ha habido empate a puntos: esta mano no cuenta.' : `${r.cierre ? 'Nadie podía poner: gana quien tenía menos puntos. ' : ''}${r.total ? `Se ${r.ganan.length > 1 ? 'apuntan' : 'apunta'} <b>${V(r.total, 'punto', 'puntos')}</b>.` : ''}` }),
        h('ul', { class: 'do-restos' }, ...juegan.map((i) => { const li = h('li', { class: r.ganan.includes(i) ? 'uno' : '' }, g.cara(i), h('span', { class: 'lt' }, h('b', {}, g.nombre(i)), h('span', { class: 'do-minis', html: r.manos[i].map(fichaSvg).join('') || '<small>Sin fichas</small>' })), h('span', { class: 'do-pt', html: e.meta ? `<b>${r.puntos[i]}</b><small>de ${e.meta}</small>` : `<b>${r.restos[i]}</b><small>en la mano</small>` })); li.style.setProperty('--pc', g.color(i).c); li.style.setProperty('--pt', g.color(i).t); return li; })), b));
      efecto(r.ganan.some((i) => g.personas.includes(i)) ? 'acierto' : 'ficha');
    });

    return {
      async activa(i, e) {
        quitaHuecos(); puede1 = null; ahora = e;
        if (i == null) { if (!varias) mano(e); return; }
        g.di(pide(e));
        const vale = new Set(puede(e, i).map((j) => j.f));
        if (varias && !(M.actual && M.actual.i === i)) { await M.tapa(i, e.manos[i].length, 'Toca para ver tus fichas'); if (!g.viva() || ahora !== e) return; g.empieza(); }
        M.pon(i, e.manos[i], vale);
      },
      async pinta(antes, j, e) {
        quitaHuecos();
        // Se va contando lo que ha pasado; v lleva lo que ya se ha enseñado
        const v = JSON.parse(JSON.stringify(antes));
        for (const [q, i, ...x] of e.pasos) {
          if (!g.viva() && e.fase !== 'fin') return;
          if (q === 'pon') {
            const [f, l] = x, b = M.actual && M.actual.i === i && M.actual.piezas[f], de = (b || g.tarjeta(i)).getBoundingClientRect();
            v.manos[i] = v.manos[i].filter((k) => k !== f);
            const [m0, m1] = [antes.ext[0], antes.ext[1]], volt = !v.mesa.length ? 0 : l ? (FICHAS[f][0] === m1 ? 0 : 1) : (FICHAS[f][1] === m0 ? 0 : 1);
            if (l) v.mesa.push([f, volt]); else v.mesa.unshift([f, volt]);
            if (!varias) { if (b) { M.pon(i, v.manos[i]); } } else M.tapa();
            g.di(`${quien(g, i)} ${antes.mesa.length ? 'pone' : 'abre con'} ${nombre(f)}.`);
            notas(v); ahora = v; await ponla(v, f, l, b ? de : { left: de.left + de.width / 2 - 20, top: de.top + de.height / 2 - 40, width: 40, height: 80 });
            await g.pausa(g.bot(i) ? 260 : 120);
          } else if (q === 'roba') {
            for (const f of x[0]) { v.pozo.pop(); v.manos[i].push(f); }
            g.di(`${quien(g, i)} no puede poner y roba ${V(x[0].length, 'ficha', 'fichas')}.`); pop(pozo, { to: 1.2 }); notas(v); if (i === g.solo) M.pon(i, v.manos[i]); suenaFicha(); await g.pausa(900);
          } else if (q === 'pasa') { g.di(`${quien(g, i)} pasa.`); g.tarjeta(i).classList.add('pasa'); await g.pausa(750); g.tarjeta(i).classList.remove('pasa'); }
          else if (q === 'mano') {
            const r = i; g.di(r.cierre ? 'Nadie puede poner: se cierra la mano.' : `¡Dominó! ${quien(g, r.ganan[0])} se queda sin fichas.`, 'aviso');
            for (const k of r.ganan) pop(g.tarjeta(k), { to: 1.06 }); if (!r.cierre) burst(g.tarjeta(r.ganan[0]), { n: 16, spread: 50 });
            v.puntos = r.puntos; notas(v); await g.pausa(1100);
            if (!g.viva() && e.fase !== 'fin') return;
            await resumen(r, e);
          } else if (q === 'reparte') { ahora = e; izq = 0; capa.replaceChildren(); piezas = []; notas(e); if (!varias) M.pon(g.solo, e.manos[g.solo]); g.di(`Mano nueva. Abre ${quien(g, i)}.`); await g.pausa(900); }
        }
        ahora = e; notas(e);
      },
      quita() { obs.disconnect(); },
    };
  },
};
