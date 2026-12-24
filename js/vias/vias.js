// Ferrocarriles del Sur: la pantalla. Mapa, compañías, cartas a la vista, mano y encargos. Las reglas están en reglas.js, el rival en rival.js,
// el mapa en plano.js y lo común a todos los juegos de mesa (sitios, turnos, tiempo, partida a medias, final), en js/clasicos/nucleo.js.
// Aquí los jugadores se cuentan como en el estado, de 0 a E.n - 1; E.j[p] es su sitio.
import { h, tap, fit, openSheet, hideSheet, toast, adapta } from '../ui.js';
import { zoomable } from '../zoom.js';
import { still, anim, pop, ghostFly, floatText, burst, wiggle } from '../anim.js';
import { efecto, suenaFicha } from '../efectos.js';
import { esc, listaY } from '../util.js';
import { MERC, FAROL, LIBRE, PUNTOS, DURA, RED_MAYOR, est, vias, encargos, concesiones, caminos } from './datos.js';
import { reglas as R, suma, minimo, precio, pagos, redes, cumplido, llega, multa, esMia, hayCartas, hayEncargos } from './reglas.js';
import { piensa } from './rival.js';
import { vagon, COLOR, IC } from './dibujos.js';
import { plano, planito, COMPANIA, CONC } from './plano.js';

const n1 = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
const puntos = (n) => n1(n, 'punto', 'puntos'), cartas = (n) => n1(n, 'carta', 'cartas'), deTramos = (n) => n1(n, 'tramo', 'tramos');
const encTxt = (i) => { const x = encargos[i]; return `${x.que} de ${est[x.a].nombre} a ${est[x.b].nombre}`; };
const viaTxt = (v) => `${est[vias[v].a].nombre} – ${est[vias[v].b].nombre}`;
const historia = (v) => { const y = vias[v].y; return y > 0 ? `La vía de verdad se abrió en ${y}.` : y < 0 ? 'Por aquí hubo un tren de vía estrecha.' : 'Es una vía imaginada para el juego.'; };
const tablaPuntos = () => PUNTOS.slice(1).map((p, i) => `<span><i>${'<u></u>'.repeat(i + 1)}</i><b>${p}</b></span>`).join('');

// De dónde salen los puntos de cada uno, para la hoja del final
function desglose(e, orden) {
  const col = (p) => COMPANIA[e.j[p]][0], l = orden.flat().map((s) => e.j.indexOf(s));
  const fila = (p) => { const f = e.final[p]; return `<tr style="--c:${col(p)}"><th><i></i></th><td>${f.vias}</td><td>${f.si}${f.no ? `<em> −${f.no}</em>` : ''}</td><td>${f.conc}</td><td>${f.red || 0}</td><td><b>${e.pts[p]}</b></td></tr>`; };
  const suyos = (p) => { const r = redes(e, p); return `<div style="--c:${col(p)}">${e.enc[p].slice().sort((a, b) => cumplido(r, b) - cumplido(r, a) || encargos[b].pts - encargos[a].pts).map((i) => `<span class="${cumplido(r, i) ? 'ok' : 'no'}">${est[encargos[i].a].nombre} – ${est[encargos[i].b].nombre} <b>${cumplido(r, i) ? encargos[i].pts : '−' + multa(i)}</b></span>`).join('')}</div>`; };
  return `<table class="vi-desglose"><thead><tr><th></th><th>Vías</th><th>Encargos</th><th>Concesiones</th><th>Mayor red</th><th>Total</th></tr></thead><tbody>${l.map(fila).join('')}</tbody></table><details class="vi-suyos"><summary>Los encargos de cada uno</summary>${l.map(suyos).join('')}</details>`;
}

export const trenes = {
  reglas: { ...R, piensa, fin(e) { const f = R.fin(e); return f && { ...f, texto: desglose(e, f.orden) }; } },
  sitios: { nombres: ['Verde', 'Naranja', 'Turquesa', 'Rosa'], colores: [{ c: COMPANIA[0][0], t: '#fff' }, { c: COMPANIA[1][0], t: '#2B1500' }, { c: COMPANIA[2][0], t: '#fff' }, { c: COMPANIA[3][0], t: '#fff' }], min: 2, inicio: [0, 1], lado: ['abajo', 'arriba', 'abajo', 'arriba'], orden: [0, 1, 2, 3] },
  rival: [
    'Coge cartas y tiende vías sin mucho plan.',
    'Va a por sus encargos, aunque se despista.',
    'Junta las cartas que le hacen falta y pide más encargos si le sobran tramos.',
    'Compara varios caminos y busca las concesiones.',
    'Aprovecha cada carta y se adelanta en las vías que necesitas. No ve tus cartas ni tus encargos.',
  ],
  opciones: [{ key: 'd', titulo: 'Partida', def: 'normal', valores: [['corta', 'Corta', `${DURA.corta} tramos`], ['normal', 'Normal', `${DURA.normal} tramos`], ['larga', 'Larga', `${DURA.larga} tramos`]] }],
  tiempo: [30, 60, 120],
  segundos({ opts, juegan, personas }) { return Math.round(({ corta: 20, normal: 27, larga: 34 }[opts.d] || 27) * (personas * 12 + (juegan.length - personas) * 2.6)); },
  como: ({ opts }) => [
    'En tu turno haces <b>una cosa</b> de tres: coger dos cartas, tender una vía o pedir encargos.',
    '<b>Cartas.</b> Coge las que ves o las del montón, a ciegas. El farol vale por cualquiera, pero si lo coges a la vista cuenta como las dos.',
    '<b>Vías.</b> Cada una se paga con tantas cartas de su color como tramos tiene. Las grises, con las que quieras, pero todas iguales. Las largas dan muchos más puntos.',
    '<b>Encargos.</b> Son secretos: une con tus vías sus dos estaciones, por donde quieras. Suman al final, y los que no cumplas <b>restan la mitad</b>.',
    '<b>Concesiones.</b> Las banderas del mapa. Cada una es para la primera compañía que llegue a sus tres estaciones.',
    '<b>Vía doble.</b> Si otro ya ha tendido la que necesitas, pon la tuya al lado con una carta más. No da puntos.',
    `<b>Final.</b> Cuando a alguien le quedan dos tramos o menos de sus ${DURA[opts.d] || DURA.normal}, hay un último turno para todos. La red con más estaciones unidas gana ${RED_MAYOR} puntos.`,
    'Toca una vía, una estación, un encargo o tus cartas para saber más, y amplía el mapa con dos dedos.',
  ].map((t) => adapta(t)),
  monta,
};

// ---------------- La partida ----------------
function monta(escena, e0, g) {
  let E = e0, puedo = false, selV = null, selE = null, lleva = null, vivo = true;
  let repite = null; // lo que se está mirando en el mapa: una función que lo vuelve a contar
  const J = E.j, colores = J.map((s) => COMPANIA[s]), col = (p) => colores[p][0], gente = (g.solo != null ? [g.solo] : g.personas).map((s) => J.indexOf(s)), varios = gente.length > 1; // gente: quienes juegan en este aparato
  let yo = gente.includes(E.turno) ? E.turno : gente[0]; // de quién son las cartas y los encargos que se enseñan
  let tapada = varios; // con varias personas en el mismo aparato, las cartas se tapan entre turno y turno
  const quien = (p) => `<b>${esc(g.nombre(J[p]))}</b>`, soy = (p) => p === yo && gente.includes(p) && !tapada;

  // ---- Compañías ----
  const fichas = J.map((s) => { const num = h('b', { class: 'vi-n' }, '0'); g.hueco(s).append(num); return { el: g.tarjeta(s), num, pts: 0 }; });
  fichas.forEach((f, p) => tap(f.el, () => fichaDe(p)));
  const tira = h('div', { class: 'vi-jug', style: { '--n': E.n } }, ...fichas.map((f) => f.el));
  // ---- Mapa ----
  const P = plano(toca, colores), conc = h('div', { class: 'vi-conc' }), mapa = h('div', { class: 'vi-tablero' }, P.el, conc);
  const caja = fit(zoomable(mapa, { onZoom: (k) => P.zoom(k), max: 4 }), 1000 / 1075, 220);
  // ---- Lo de abajo ----
  const lista = h('div', { class: 'vi-enc', role: 'list', 'aria-label': 'Encargos' });
  const vista = E.vista.map((x, i) => { const b = h('button', { class: 'vi-c', type: 'button' }); tap(b, () => coge(i), 120); return b; });
  const mazo = h('button', { class: 'vi-c monton', type: 'button', 'aria-label': 'Coger del montón, a ciegas' }, h('span', { class: 'vi-ic', html: IC.via }), h('small', {}, 'Montón'));
  tap(mazo, () => coge(-1), 120);
  const pide = h('button', { class: 'vi-c pide', type: 'button', 'aria-label': 'Pedir encargos nuevos' }, h('span', { class: 'vi-ic', html: IC.encargo }), h('small', {}, 'Encargos'));
  tap(pide, () => { if (!puedo || tapada) return; if (E.paso) { di('Ya has cogido una carta: te falta la otra.', 'aviso'); wiggle(pide, 3); return; } preguntaPide(); });
  const mesa = h('div', { class: 'vi-mesa' }, ...vista, mazo, pide), botones = h('div', { class: 'vi-bot' });
  const mano = h('div', { class: 'vi-mano', role: 'group', 'aria-label': 'Tus cartas' });
  const manos = MERC.map((m, c) => { const b = h('button', { class: 'vi-m', type: 'button', html: vagon(c), style: tinta(c) }, h('b', {}, '0')); tap(b, () => ensenaColor(c)); mano.append(b); return b; });
  const abajo = h('div', { class: 'vi-abajo' }, g.voz(), h('div', { class: 'vi-fila' }, mesa, botones), mano, lista);
  escena.append(tira, caja, abajo);

  function tinta(c) { return { '--c': COLOR[c][0], '--o': COLOR[c][1], '--l': COLOR[c][2] }; }
  const di = (html, cls = '') => g.di(html, cls);
  const cuenta = (html) => { if (!repite) di(html); }; // lo que hacen los demás no tapa lo que se está mirando
  function boton(html, fn, cls = '') { const b = h('button', { class: 'vi-b ' + cls, type: 'button', html }); tap(b, fn); botones.append(b); abajo.classList.add('conbot'); return b; }

  // ---------------- Pintar ----------------
  function carta(b, c) {
    b.innerHTML = c < 0 ? '' : vagon(c) + `<small>${MERC[c]}</small>`;
    b.classList.toggle('hueco', c < 0); b.setAttribute('aria-label', c < 0 ? 'Sin carta' : 'Coger ' + MERC[c]);
    if (c >= 0) for (const [k, x] of Object.entries(tinta(c))) b.style.setProperty(k, x);
  }
  function todo(nuevo) {
    fichas.forEach((f, p) => {
      const k = suma(E.mano[p]);
      g.nota(J[p], `<span title="Tramos por poner">${IC.via}${E.tramos[p]}</span><span title="Cartas">${IC.cartas}${k}</span><span title="Encargos">${IC.encargo}${E.enc[p].length}</span>`);
      if (f.pts !== E.pts[p] && !E.final) { f.pts = E.pts[p]; f.num.textContent = f.pts; if (nuevo) pop(f.num, { to: 1.35 }); }
    });
    const r = P.vias(E.via, nuevo);
    P.conc(E.conc);
    conc.innerHTML = '<b>Concesiones</b>';
    E.conc.forEach((c, k) => { const q = concesiones[c.i], b = h('button', { type: 'button', class: c.de >= 0 ? 'dada' : '', style: { '--c': c.de >= 0 ? col(c.de) : CONC[k] }, html: `${IC.bandera}<span>${q.nombre.replace('-', '\u2060-\u2060')}</span><b>${q.pts}</b>` }); tap(b, (ev) => { ev.stopPropagation(); veConc(k); }); conc.append(b); });
    E.vista.forEach((c, i) => carta(vista[i], c));
    mazo.classList.toggle('hueco', !hayCartas(E));
    pintaMano(); encs(); permite();
    return r;
  }
  function pintaMano() {
    abajo.classList.toggle('tapada', tapada); abajo.style.setProperty('--yo', col(yo));
    manos.forEach((b, c) => { const k = tapada ? 0 : E.mano[yo][c]; b.lastChild.textContent = tapada ? '' : k; b.classList.toggle('cero', !k); b.setAttribute('aria-label', tapada ? 'Carta tapada' : `${MERC[c]}: ${cartas(k)}`); });
  }
  function encs() {
    lista.innerHTML = '';
    const r = redes(E, yo), nuevos = tapada ? [] : E.mira[yo], l = tapada ? [] : E.enc[yo].slice().sort((a, b) => cumplido(r, a) - cumplido(r, b) || encargos[b].pts - encargos[a].pts);
    P.encargos([...nuevos, ...l.filter((i) => !cumplido(r, i))], col(yo));
    if (!l.length && !nuevos.length) lista.append(h('p', {}, tapada ? 'Cartas y encargos tapados' : 'Aquí verás tus encargos'));
    for (const i of [...nuevos, ...l]) {
      const x = encargos[i], nuevo = nuevos.includes(i), ok = !nuevo && cumplido(r, i), b = h('button', { type: 'button', role: 'listitem', class: (ok ? 'ok' : nuevo ? 'nuevo' : '') + (selE === i ? ' sel' : ''), html: `${ok ? IC.bien : ''}<span>${est[x.a].nombre} – ${est[x.b].nombre}</span><b>${x.pts}</b>` });
      tap(b, () => veEncargo(i)); lista.append(b);
    }
  }
  const puede = () => (puedo && !tapada && !E.paso && !E.mira[yo].length ? vias.map((x, v) => v).filter((v) => pagos(E, yo, v).length) : []);
  function permite() {
    const si = puedo && !tapada && !E.mira[yo].length;
    P.puede(puede());
    abajo.classList.toggle('toca', si);
    vista.forEach((b, i) => { b.disabled = !si || E.vista[i] < 0 || (!!E.paso && E.vista[i] === FAROL); });
    mazo.disabled = !si || !hayCartas(E); pide.disabled = !si || !hayEncargos(E); pide.classList.toggle('no', !!E.paso);
  }
  const quitaBot = () => { botones.innerHTML = ''; abajo.classList.remove('conbot'); };
  function suelta() { selV = null; repite = null; P.marca(null); P.luz(); quitaBot(); if (selE != null) { selE = null; encs(); } }
  // Lo que se dice al empezar a mirar o al tocar el turno
  function pideTurno() {
    if (tapada) { di(`Turno de ${quien(yo)}.`); boton(`Soy ${esc(g.nombre(J[yo]))}: ver mis cartas`, () => { tapada = false; g.empieza(); suelta(); todo(); pideTurno(); }, 'si'); return; }
    if (!puedo) { di(E.turno < 0 ? 'Partida terminada.' : `Juega ${quien(E.turno)}.`); return; }
    if (E.mira[yo].length) { di('Mira los encargos y elige con cuáles te quedas.'); boton('Elegir encargos', eligeEncargos, 'si'); eligeEncargos(); return; }
    const fin = E.quedan > 0 ? '<b>Último turno.</b> ' : '';
    if (E.paso) di('Coge <b>otra carta</b>.');
    else if (R.jugadas(E)[0].t === 'pasa') { di('No puedes hacer nada en este turno.'); boton('Pasar', () => juega({ t: 'pasa' }), 'si'); }
    else {
      const hay = puede().length, vuelta = Math.floor(E.jugados / E.n);
      di(fin + (!vuelta ? 'Te toca: coge <b>dos cartas</b>, tiende una <b>vía</b> del mapa o pide <b>encargos</b>.' : vuelta === 1 ? 'Te toca. Si tocas un <b>encargo</b>, el mapa enseña por dónde te conviene ir.' : vuelta === 2 && !hay ? 'Te toca. Si tocas una de <b>tus cartas</b>, el mapa enseña qué vías puedes pagar con ella.' : hay ? 'Te toca. Puedes tender las vías que brillan.' : 'Te toca. Coge dos cartas o pide encargos.'));
    }
  }

  // ---------------- Tocar ----------------
  function juega(j) { if (!puedo) return; puedo = false; suelta(); permite(); g.juega(j); }
  function coge(i) {
    if (!puedo || tapada || E.mira[yo].length) return;
    const b = i < 0 ? mazo : vista[i]; if (b.disabled) return;
    lleva = b.getBoundingClientRect();
    juega({ t: 'toma', i });
  }
  function toca(x) {
    if (tapada || E.final) return;
    if (!x) { if (repite) { suelta(); pideTurno(); } return; }
    if (x.s != null) mira(() => veEstacion(x.s)); else mira(() => veVia(x.v));
  }
  function mira(f) { suelta(); repite = f; f(); }
  const pago = ([c, f], n) => (n - f ? `<i>${n - f}</i>${vagon(c)}` : '') + (f ? `<i>${f}</i>${vagon(FAROL)}` : '');
  function veVia(v) {
    selV = v; P.marca(v); quitaBot();
    const q = vias[v], due = E.via[v], n = precio(E, yo, v), l = pagos(E, yo, v), cab = `<b>${viaTxt(v)}</b>`;
    if (due.includes(yo)) { di(`${cab}<br>Es tuya. ${historia(v)}`); return; }
    if (due.length > 1) { di(`${cab}<br>Ya no cabe otra: están las dos tendidas.`); return; }
    if (!n) { di(`${cab}<br>Necesita ${deTramos(q.n)} y te ${E.tramos[yo] === 1 ? 'queda' : 'quedan'} ${E.tramos[yo]}.`); return; }
    const vale = due.length ? 'sin puntos' : puntos(PUNTOS[q.n]), junto = due.length ? `, al lado de la de ${quien(due[0])}` : '';
    const cuesta = `${cartas(n)} ${q.c === LIBRE ? `${n === 1 ? 'cualquiera' : 'iguales, de lo que quieras'}` : `de ${MERC[q.c]}`}`;
    if (puedo && l.length && !E.paso) {
      di(`${cab}${junto}: <b>${vale}</b><br>${l.length > 1 ? '¿Con qué la pagas?' : `Cuesta ${cuesta}.`}`);
      for (const x of l.sort((a, b) => a[1] - b[1] || E.mano[yo][b[0]] - E.mano[yo][a[0]])) boton(`${l.length < 3 ? '<span>Tender</span>' : ''}${pago(x, n)}`, () => juega({ t: 'tiende', v, c: x[0], f: x[1] }), 'paga').setAttribute('aria-label', `Tender con ${n - x[1] ? `${n - x[1]} de ${MERC[x[0]]}` : ''}${x[1] ? ` y ${n1(x[1], 'farol', 'faroles')}` : ''}`);
      return;
    }
    const m = E.mano[yo], c = q.c === LIBRE ? m.slice(0, 7).indexOf(Math.max(...m.slice(0, 7))) : q.c, falta = n - m[c] - m[FAROL];
    di(`${cab}${junto}: <b>${vale}</b><br>Cuesta ${cuesta}. ${falta > 0 ? `Te ${falta === 1 ? 'falta' : 'faltan'} ${falta}${q.c === LIBRE && m[c] ? ` si es de ${MERC[c]}` : ''}.` : E.paso ? 'Este turno ya es para coger cartas.' : 'Podrás tenderla en tu turno.'}`);
  }
  function veEstacion(s) {
    P.marca(null);
    const mios = E.enc[yo].filter((i) => encargos[i].a === s || encargos[i].b === s), cs = E.conc.filter((c) => concesiones[c.i].est.includes(s));
    P.luz([], [s, ...mios.flatMap((i) => [encargos[i].a, encargos[i].b])], col(yo));
    const l = mios.map((i) => { const x = encargos[i]; return `${x.que.toLowerCase()} ${x.a === s ? 'a ' + est[x.b].nombre : 'de ' + est[x.a].nombre}`; });
    di(`<b>${est[s].nombre}</b><br>${[l.length ? `Tus encargos: ${listaY(l)}.` : '', cs.length ? `Concesión: ${concesiones[cs[0].i].nombre}.` : ''].filter(Boolean).join(' ') || 'Aquí no tienes ningún encargo.'}`);
  }
  function veConc(k) {
    if (tapada || E.final) return;
    mira(() => {
      const c = E.conc[k], q = concesiones[c.i], faltan = q.est.filter((s) => !llega(E, yo, s)).map((s) => est[s].nombre);
      P.luz([], q.est, c.de >= 0 ? col(c.de) : CONC[k]);
      di(`<b>${q.nombre}: ${puntos(q.pts)}</b><br>${c.de >= 0 ? `Se la ha llevado ${c.de === yo ? 'tu compañía' : quien(c.de)}.` : faltan.length === 3 ? `Para quien llegue antes a ${listaY(q.est.map((s) => est[s].nombre))}.` : `Te ${faltan.length === 1 ? 'falta' : 'faltan'} ${listaY(faltan)}.`}`);
    });
  }
  // Enseña el camino más corto que queda, contando las vías que ya se tienen
  function veEncargo(i) {
    if (selE === i) { suelta(); pideTurno(); return; }
    mira(() => {
      selE = i; encs();
      const x = encargos[i], [d, por] = caminos(x.a, (v) => (esMia(E, yo, v) ? 0 : E.via[v].length > 1 ? Infinity : vias[v].n + E.via[v].length * 1.01));
      const l = []; let faltan = 0;
      if (d[x.b] < Infinity) for (let s = x.b; s !== x.a;) { const v = por[s]; l.push(v); if (!esMia(E, yo, v)) faltan += vias[v].n; s = vias[v].a === s ? vias[v].b : vias[v].a; }
      P.luz(l, [x.a, x.b], col(yo));
      di(`<b>${encTxt(i)}</b><br>${cumplido(redes(E, yo), i) ? `Cumplido: ${puntos(x.pts)}.` : d[x.b] === Infinity ? `Ya no queda camino: restará ${multa(i)}.` : `Vale ${puntos(x.pts)}. Por lo más corto te ${faltan === 1 ? 'falta' : 'faltan'} ${deTramos(faltan)}.`}`);
      if (puedo && E.mira[yo].length) boton('Elegir encargos', eligeEncargos, 'si');
    });
  }
  function ensenaColor(c) {
    if (tapada || E.final) return;
    mira(() => {
      if (c === FAROL) { di('<b>Farol</b><br>Vale por cualquier mercancía al tender una vía.'); return; }
      P.luz(vias.map((v, i) => i).filter((i) => vias[i].c === c && !E.via[i].length), [], COLOR[c][c === 6 ? 1 : 0]);
      di(`<b>${MERC[c][0].toUpperCase() + MERC[c].slice(1)}: ${cartas(E.mano[yo][c])}</b><br>En el mapa, las vías de este color que quedan libres.`);
    });
  }
  function preguntaPide() {
    const si = h('button', { class: 'btn', type: 'button' }, 'Pedir encargos'), no = h('button', { class: 'btn ghost mt', type: 'button', 'data-back': true }, 'Mejor no');
    tap(si, () => { hideSheet(); juega({ t: 'pide' }); }); tap(no, hideSheet);
    openSheet(h('div', { class: 'in' }, h('h3', {}, '¿Pides más encargos?'), h('p', { class: 'ex' }, `Salen tres y te quedas con uno, dos o los tres. Gasta el turno, y cada uno que no cumplas resta la mitad de lo que vale. Te ${E.tramos[yo] === 1 ? 'queda' : 'quedan'} ${deTramos(E.tramos[yo])} por poner.`), si, no));
  }
  function eligeEncargos() {
    if (!E.mira[yo].length || !puedo) return;
    const m = E.mira[yo], k = minimo(E, yo), sel = new Set(), inicio = !E.enc[yo].length;
    const ok = h('button', { class: 'btn', type: 'button' }), ver = h('button', { class: 'pillbtn', type: 'button', 'data-back': true }, 'Ver el mapa');
    const lab = () => { ok.disabled = sel.size < k; ok.textContent = sel.size < k ? (k === 1 ? 'Elige al menos uno' : 'Elige al menos dos') : sel.size === m.length && m.length > 1 ? 'Quedarme con todos' : `Quedarme con ${n1(sel.size, 'encargo', 'encargos')}`; };
    lab();
    const l = m.map((i, q) => {
      const x = encargos[i], b = h('button', { class: 'vi-tar', type: 'button', 'aria-pressed': 'false', html: `${planito(x.a, x.b, col(yo))}<span class="t"><small>${x.que}</small><b>${est[x.a].nombre}</b><b>${est[x.b].nombre}</b></span><span class="p">${x.pts}</span>` });
      tap(b, () => { if (sel.has(q)) sel.delete(q); else sel.add(q); b.setAttribute('aria-pressed', String(sel.has(q))); lab(); }, 80);
      return b;
    });
    tap(ok, () => { hideSheet(); juega({ t: 'elige', q: [...sel] }); }); tap(ver, hideSheet);
    openSheet(h('div', { class: 'in vi-elige', style: { '--yo': col(yo) } }, h('div', { class: 'howhead' }, h('h3', {}, inicio ? 'Tus encargos' : 'Más encargos'), ver), h('p', { class: 'ex' }, inicio ? 'Quédate con dos o más. Se cumplen uniendo sus dos estaciones con tus vías; los que falten al final restan la mitad.' : 'Quédate con uno o más. Los demás vuelven al montón.'), h('div', { class: 'vi-tars' }, ...l), ok));
  }
  // La compañía de cada uno, con lo que se ve, y lo que dan las vías
  function fichaDe(p) {
    if (E.final) return;
    const ok = h('button', { class: 'btn', type: 'button', 'data-back': true }, 'Cerrar'), n = E.via.filter((q) => q.includes(p)).length, nc = E.pts[p] - E.pvias[p];
    tap(ok, hideSheet);
    openSheet(h('div', { class: 'in vi-ficha', style: { '--yo': col(p) } }, h('h3', {}, g.nombre(J[p])),
      h('ul', { class: 'howto', html: [`<b>${puntos(E.pts[p])}</b> hasta ahora: ${E.pvias[p]} por vías${nc ? ` y ${nc} por concesiones` : ''}.`, `${n1(n, 'vía tendida', 'vías tendidas')} y ${deTramos(E.tramos[p])} por poner.`, `${cartas(suma(E.mano[p]))} en la mano y ${n1(E.enc[p].length, 'encargo', 'encargos')}, que se cuentan al final.`].map((t) => `<li>${t}</li>`).join('') }),
      h('h4', {}, 'Puntos por vía, según sus tramos'), h('div', { class: 'vi-tabla', html: tablaPuntos() }), ok));
  }

  // ---------------- Lo que pasa en cada jugada ----------------
  const DE = (c) => (c === FAROL ? 'un farol' : `una carta de ${MERC[c]}`);
  async function pinta(antes, j, despues) {
    const p = antes.turno, mio = soy(p), f = fichas[p].el, r = Math.max(.5, g.ritmo());
    if (j.t === 'toma') {
      const c = j.i >= 0 ? antes.vista[j.i] : despues.mano[p].findIndex((x, k) => x > antes.mano[p][k]), de = j.i < 0 ? mazo : vista[j.i];
      if (!mio) {
        cuenta(`${quien(p)} coge ${j.i < 0 ? 'una carta del montón' : DE(c)}.`);
        if (!still()) { ghostFly(de, f, { ms: 420 * r, scale: .35, arc: 26, fade: true }); await g.pausa(230); }
        E = despues; todo(); entra(j.i); suenaFicha(); await g.pausa(still() ? 500 : 330);
      } else {
        const caja0 = lleva || de.getBoundingClientRect(); lleva = null;
        E = despues; todo(); entra(j.i); suenaFicha();
        const b = manos[c], a = b.getBoundingClientRect();
        b.classList.add('llega');
        anim(b, [{ translate: `${caja0.left + caja0.width / 2 - a.left - a.width / 2}px ${caja0.top - a.top}px`, scale: caja0.width / a.width }, { translate: '0px 0px', scale: 1 }], { duration: 340, easing: 'cubic-bezier(.3,.9,.4,1)' }).then(() => { b.classList.remove('llega'); pop(b.lastChild, { to: 1.5 }); });
        if (j.i < 0) di(`Del montón, <b>${c === FAROL ? '¡un farol!' : MERC[c]}</b>.`);
        await g.pausa(still() ? 100 : 380);
      }
    } else if (j.t === 'tiende') {
      E = despues;
      const u = E.ult[p], puestos = todo([j.v, p]);
      if (mio) di(`<b>${viaTxt(j.v)}</b>, tendida${u.da ? ': ' + puntos(u.da) : ''}.<br>${historia(j.v)}`); else cuenta(`${quien(p)} tiende <b>${viaTxt(j.v)}</b>${u.da ? ': ' + puntos(u.da) : ', al lado de la otra'}.`);
      efecto('ficha'); await puestos;
      if (u.da) floatText(P.centro(j.v), '+' + u.da);
      if (mio) {
        const x = redes(antes, p), y = redes(E, p), hechos = E.enc[p].filter((i) => !cumplido(x, i) && cumplido(y, i));
        if (hechos.length) { efecto('bien'); toast(`¡Encargo cumplido! ${encTxt(hechos[0])}${hechos.length > 1 ? ', y otro más' : ''}`, 3200); for (const b of lista.querySelectorAll('.ok')) pop(b, { to: 1.12 }); burst(P.centro(j.v), { n: 16, spread: 70 }); await g.pausa(500); }
      }
      for (const c of u.conc || []) { const q = concesiones[c]; burst(P.centro(j.v), { n: 14, spread: 80 }); efecto('acierto'); toast(`${mio ? '¡Concesión para ti!' : `Concesión para ${g.nombre(J[p])}:`} ${q.nombre}, ${puntos(q.pts)}`, 3400); await g.pausa(800); }
      await g.pausa(mio ? 900 : 1100);
    } else if (j.t === 'pide') { E = despues; todo(); if (!mio) cuenta(`${quien(p)} pide encargos.`); await g.pausa(mio ? 60 : 500); }
    else if (j.t === 'elige') { E = despues; todo(); if (mio) di(`Te quedas con ${n1(j.q.length, 'encargo', 'encargos')}.`); else cuenta(`${quien(p)} se queda con ${n1(j.q.length, 'encargo', 'encargos')}.`); await g.pausa(mio ? 200 : 600); }
    else { E = despues; todo(); cuenta(`${mio ? 'Pasas' : quien(p) + ' pasa'}.`); await g.pausa(500); }
    if (antes.quedan < 0 && E.quedan > 0) { toast(`A ${g.nombre(J[p])} ${E.tramos[p] ? `le ${E.tramos[p] === 1 ? 'queda' : 'quedan'} ${deTramos(E.tramos[p])}` : 'no le quedan tramos'}: último turno para todos`, 3800); await g.pausa(1000); }
    if (E.final) { suelta(); P.puede([]); di('Fin de la partida: se suman los encargos.'); }
    else if (varios && mio && E.turno !== p) { await g.pausa(700); suelta(); tapada = true; todo(); }
  }
  const entra = (i) => { if (i >= 0) pop(vista[i], { from: .5, ms: 260 }); else pop(mazo, { to: 1.06 }); };

  todo(); di('');
  return {
    pinta,
    activa(s, x) {
      if (!vivo) return;
      E = x; puedo = s != null;
      const p = puedo ? J.indexOf(s) : -1;
      if (puedo && p !== yo) { suelta(); yo = p; tapada = varios; }
      if (puedo && g.mesa) abajo.classList.toggle('gira', trenes.sitios.lado[s] === 'arriba'); // en el centro de la mesa, hacia quien juega
      if (!puedo) { permite(); return; }
      todo();
      if (repite && !tapada && (!E.mira[yo].length || selE != null)) repite(); else { suelta(); pideTurno(); }
    },
    quita() { vivo = false; },
  };
}
