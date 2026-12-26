// La Agenda por dentro, en tres pestañas: «Hoy» (lo siguiente, lo que hay en el pueblo y la misión), «Calendario» (el mes, los actos que ella
// convoca y las próximas fiestas) y «Vecinos» (los encargos, el coro y a quién conoce ya). Convocar un acto se hace también aquí.
// Qué hay cada día está en agenda.js, y los actos, en actos.js. Lo de los encargos y los vecinos lo pone encargos-pantalla.js.
import { h, tap, toast, ICON } from './ui.js';
import { get, set } from './store.js';
import { dayKey, parseDay, fechaLarga, cap, DIAS, MESES } from './util.js';
import { town } from './pueblo-datos.js';
import { C } from './content.js';
import { carga } from './laminas.js';
import { hoyEn, enElDia, mes, proximas, leFalta, cines, lasHoras, enPalabras } from './agenda.js';
import { PELIS } from './temas/cartelera.js';
import { granHoy } from './fiestas.js';
import { CLASES, ORDEN, actos, convoca, quita, choca, estado, minuto, reloj } from './actos.js';
import { enHora, horario, enNavidad, mudo } from './coro/encargo.js';

const trazo = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const I = {
  fiesta: trazo('<path d="M12 3.500l2.300 5 5.400.6-4 3.700 1.100 5.400L12 15.500l-4.800 2.700 1.100-5.400-4-3.700 5.400-.6z"/>'), concierto: trazo('<path d="M9 17.500V6l10-2v11.500"/><circle cx="6.500" cy="17.500" r="2.500"/><circle cx="16.500" cy="15.500" r="2.500"/>'),
  partido: trazo('<circle cx="12" cy="12" r="8.800"/><path d="M12 8.200l3.600 2.600-1.400 4.200H9.800l-1.400-4.200zM12 3.200v5M20.400 9.400l-4.800 1.400M17.200 19.200 14.200 15M6.800 19.200 9.800 15M3.600 9.400l4.800 1.400"/>'), peli: trazo('<rect x="3.500" y="5" width="17" height="14" rx="1.500"/><path d="M8 5v14M16 5v14M3.500 9.700H8M3.500 14.300H8M16 9.700h4.500M16 14.300h4.500"/>'),
  teatro: trazo('<path d="M4 4.500h16M5.500 4.500v15c2.700-2.500 4.500-7 4.500-15M18.500 4.500v15c-2.700-2.500-4.500-7-4.500-15M3.500 19.500h17"/>'), museo: trazo('<rect x="3.500" y="4.500" width="17" height="15" rx="1"/><path d="M7 15.500l3.200-3.600 2.400 2.300 1.500-1.500 2.900 2.800"/><circle cx="15.500" cy="9" r="1.200"/>'),
  cesta: trazo('<path d="M3.500 10h17l-2 9h-13z"/><path d="M8 10l3-6M16 10l-3-6"/>'), verbena: trazo('<path d="M3 5c5 3.500 13 3.500 18 0"/><path d="M7 7.200v2M12 7.800v2M17 7.200v2"/><path d="M5.300 9.200h3.400v3.600a1.700 1.700 0 0 1-3.400 0zM10.300 9.800h3.400v3.600a1.700 1.700 0 0 1-3.400 0zM15.300 9.200h3.400v3.600a1.700 1.700 0 0 1-3.400 0z"/><path d="M7 14.500V17M12 15.100v2.400M17 14.500V17"/>'),
  reyes: trazo('<path d="M4 17.500 2.800 8l5 3.800L12 5l4.200 6.800 5-3.800L20 17.500z"/><path d="M4 20.500h16"/><circle cx="12" cy="3.600" r=".9"/><circle cx="2.600" cy="6.600" r=".9"/><circle cx="21.400" cy="6.600" r=".9"/>'), coronacion: trazo('<path d="M5 15.500 4 9.500l4 2.400 4-5.400 4 5.400 4-2.400-1 6z"/><path d="M5 18.500h14"/><path d="M12 1.500v3M10.700 2.800h2.600"/><path d="M5.200 5.600 4 4.400M18.800 5.600 20 4.400"/>'),
  mas: trazo('<path d="M12 5v14M5 12h14"/>'), ant: trazo('<path d="M14.500 6 8.500 12l6 6"/>'), sig: trazo('<path d="M9.500 6l6 6-6 6"/>'), si: trazo('<path d="M5 12.500l4.500 4.500L19 7.500"/>'), otra: trazo('<path d="M20 12a8 8 0 1 1-2.400-5.700"/><path d="M20 4v4.500h-4.500"/>'),
};
export { I as ICONOS };
const TABS = [['hoy', 'Hoy'], ['mes', 'Calendario'], ['vecinos', 'Vecinos']];

// El cartel en pequeño de una película, una obra o una exposición. Mientras se pinta, el color del papel; pintado una vez, se guarda
const W = 144, H = 216, pintados = new Map(); let pintor = null;
const fotoDe = (p) => (p.propia ? Promise.resolve(p.foto) : new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = `pelis/${p.id}.jpg`; }));
function cartelito({ que, x }, cls = '') {
  const c = h('canvas', { class: 'ag-cartel' + (cls ? ' ' + cls : ''), width: W, height: H, 'aria-hidden': 'true' }), g = c.getContext('2d'), clave = `${que}:${x.id || x.titulo}`, hecho = pintados.get(clave); if (!g) return c; if (hecho) { g.drawImage(hecho, 0, 0); return c; }
  if (!pintor) pintor = import('./temas/carteles.js').catch(() => { pintor = null; return null; });
  const cuadro = que === 'expo' && C.byId(x.cuadros[0].id);
  Promise.all([pintor, que === 'peli' ? fotoDe(x) : cuadro ? carga([cuadro.img, cuadro.orig]).catch(() => null) : null]).then(([P, im]) => { if (!P) return; if (que === 'peli') P.cartelPeli(g, W, H, x, im); else if (que === 'funcion') P.cartelFuncion(g, W, H, x); else P.cartelExpo(g, W, H, x, im); const q = document.createElement('canvas'); q.width = W; q.height = H; q.getContext('2d').drawImage(c, 0, 0); pintados.set(clave, q); }).catch(() => { /* sin cartel */ });
  return c;
}

// pv: lo que presta la pantalla del pueblo (ver crearDespacho, en encargos-pantalla.js). De más: va(q): que la lleve a algo de la lista · construye(id): a poner ese edificio · avisa(): ha cambiado lo convocado
export function crearAgenda(pv) {
  let tab = 'hoy', partes = null, ve = null, elegido = null, forma = null, arriba = {}; // ve: el mes que se ve, [año, mes] · elegido: el día tocado · forma: el acto que se está convocando
  const boton = (cls, txt, fn, ms = 250) => { const b = h('button', { class: cls, type: 'button' }, txt); tap(b, fn, ms); return b; };
  const icono = (cls, ic, label, fn) => { const b = h('button', { class: cls, type: 'button', 'aria-label': label, title: label, html: ic }); tap(b, fn, 160); return b; };
  const sale = (q) => { pv.cierra(); pv.va(q); };

  // ---------- una fila: qué es, dónde y «Ir» ----------
  function fila(q, { dia = false } = {}) {
    const mando = q.pide ? boton('btn small ag-ir', 'Construir', () => { pv.cierra(); pv.construye(q.pide); }) : q.va && !dia && !(q.va.fiesta && !(pv.vista() && pv.vista().andar)) ? boton(`btn small ag-ir${q.ya || q.id === 'coro' ? '' : ' sec'}`, q.boton && q.boton.length < 11 ? q.boton : 'Ir', () => sale(q.va)) : null;
    if (mando) mando.setAttribute('aria-label', `${mando.textContent}: ${q.tit}`);
    const a = q.acto && q.es !== 'ya' ? (q.es === 'fue' ? icono('pv-x ag-x', I.otra, `Repetir: ${q.tit}`, () => abreForma({ k: q.acto.k, q: q.acto.q, s: q.acto.s, h: q.acto.h })) : icono('pv-x ag-x', ICON.close, `Quitar: ${q.tit}`, (e) => borra(q.acto, e))) : null;
    return h('div', { class: `ag-fila${q.ya ? ' ya' : ''}${q.suyo ? ' suyo' : ''}${q.gran ? ' gran' : ''}`, role: 'listitem' }, q.cartel ? cartelito(q.cartel) : h('i', { class: `ag-ic ${q.ic}`, html: I[q.ic] }), h('span', { class: 'ag-txt' }, h('b', {}, q.tit), h('small', {}, q.sub), q.horas ? h('span', { class: 'co-horas' }, ...q.horas.map((x) => h('span', { class: x.es }, x.t))) : null), mando, a);
  }
  // Quitar un acto pide un segundo toque
  let borro = null;
  function borra(a) { if (borro !== a.id) { borro = a.id; toast('Toca otra vez la ✕ para quitarlo.', 2600); setTimeout(() => { if (borro === a.id) borro = null; }, 4000); return; } borro = null; quita(a.id); pv.avisa(); repinta(); toast('Quitado de la Agenda.'); }

  // ---------- hoy ----------
  function hoyTab(t) {
    const L = hoyEn(t), f = new Date();
    return [h('p', { class: 'ag-fecha' }, fechaLarga(f)), partes.sigue, h('h4', {}, 'Hoy en el pueblo'),
      L.length ? h('div', { class: 'ag-lista', role: 'list' }, ...L.map((q) => fila(q))) : h('p', { class: 'pv-small ag-nada' }, 'Hoy, tranquilidad. Cuando tengas cine, teatro, museo, campo de fútbol o una plaza, aquí saldrá lo que haya cada día.'),
      convocar(), ...partes.mision];
  }
  const convocar = (d = null) => { const b = h('button', { class: 'btn sec small ag-convoca', type: 'button', html: `${I.mas}<span>${d ? 'Convocar algo ese día' : 'Convocar algo'}</span>` }); tap(b, () => abreForma({ d }), 200); return b; };

  // ---------- el calendario ----------
  function mesTab(t) {
    const f = new Date(); if (!ve) ve = [f.getFullYear(), f.getMonth()]; if (!elegido) elegido = dayKey(f); const [a, m] = ve, tope = (a - f.getFullYear()) * 12 + m - f.getMonth();
    const mueve = (n) => () => { const d = new Date(a, m + n, 1); ve = [d.getFullYear(), d.getMonth()]; elegido = ve[0] === f.getFullYear() && ve[1] === f.getMonth() ? dayKey(f) : dayKey(d); repinta(); };
    const cab = h('div', { class: 'ag-mes' }, icono('pv-x', I.ant, 'Mes anterior', mueve(-1)), h('b', { 'aria-live': 'polite' }, `${cap(MESES[m])}${a === f.getFullYear() && tope < 9 ? '' : ` de ${a}`}`), icono('pv-x', I.sig, 'Mes siguiente', mueve(1))); cab.firstChild.disabled = tope <= -2; cab.lastChild.disabled = tope >= 13;
    const M = mes(t, a, m, f), malla = h('div', { class: 'ag-malla' }, ...[1, 2, 3, 4, 5, 6, 0].map((d) => h('span', { class: 'ag-dia', 'aria-hidden': 'true' }, DIAS[d][0].toUpperCase() === 'M' && d === 3 ? 'X' : DIAS[d][0].toUpperCase())), ...M.map((q) => {
      if (!q) return h('span', {}); const nom = [fechaLarga(q.d), q.hoy ? 'hoy' : '', q.gran || (q.fiesta ? 'fiesta' : ''), q.acto ? 'algo convocado por ti' : '', q.partido ? 'partido' : ''].filter(Boolean).join(', ');
      const b = h('button', { type: 'button', class: ['ag-d', q.hoy && 'hoy', q.fue && 'fue', q.fiesta && 'fiesta', q.gran && 'gran', q.k === elegido && 'on'].filter(Boolean).join(' '), 'aria-label': nom, 'aria-pressed': q.k === elegido ? 'true' : 'false' }, h('b', {}, String(q.n)), h('i', {}, q.acto ? h('u', { class: 'acto' }) : null, q.partido ? h('u', { class: 'partido' }) : null)); tap(b, () => { elegido = q.k; repinta(); }, 80); return b;
    }));
    const d = parseDay(elegido), L = enElDia(t, d, f), fue = elegido < dayKey(f), leyenda = h('p', { class: 'ag-leyenda' }, h('span', {}, h('i', { class: 'f' }), 'Fiesta'), M.some((q) => q && q.gran) ? h('span', {}, h('i', { class: 'g' }), 'Gran día') : null, h('span', {}, h('i', { class: 'a' }), 'Lo convocas tú'), t.objs.some((o) => o.b === 'futbol') ? h('span', {}, h('i', { class: 'p' }), 'Partido') : null);
    return [cab, malla, leyenda, h('h4', {}, elegido === dayKey(f) ? `Hoy, ${DIAS[f.getDay()]} ${f.getDate()}` : fechaLarga(d)), L.length ? h('div', { class: 'ag-lista', role: 'list' }, ...L.map((q) => fila(q, { dia: elegido !== dayKey(f) }))) : h('p', { class: 'pv-small ag-nada' }, fue ? 'Ese día no convocaste nada.' : 'Nada previsto todavía.'),
      fue ? null : convocar(elegido === dayKey(f) ? null : elegido), h('h4', {}, 'Próximamente'), h('div', { class: 'ag-prox', role: 'list' }, ...proximas(t, f).map(fiesta1))];
  }
  // Una fiesta: cuánto falta, cuándo es y lo que tiene que haber en el pueblo
  function fiesta1(q) {
    const p = q.pide, falta = p && !p.hay, b = falta ? boton('btn sec small', p.puede ? `Construir ${p.n}` : 'Ver qué falta', () => { pv.cierra(); pv.construye(p.id); }) : null;
    const mira = h('button', { class: 'ag-cuenta', type: 'button', 'aria-label': `${q.nombre}: ver en el calendario` }, q.ya ? h('b', {}, 'Ya') : h('b', {}, String(q.n)), h('small', {}, q.ya ? 'es' : q.n === 1 ? 'día' : 'días')); tap(mira, () => { const d = q.ya ? new Date() : new Date(Date.now()); if (!q.ya) d.setDate(d.getDate() + q.n); ve = [d.getFullYear(), d.getMonth()]; elegido = dayKey(d); arriba.mes = 0; repinta(); }, 160);
    return h('div', { class: 'ag-fiesta' + (q.ya ? ' ya' : '') + (q.gran ? ' gran' : ''), role: 'listitem' }, mira, h('span', { class: 'ag-txt' }, h('b', {}, q.nombre, q.gran ? h('i', { html: I[q.gran] }) : null), h('small', {}, `${q.fechas}${q.anyo > new Date().getFullYear() + 1 ? ` de ${q.anyo}` : ''}`), p ? h('small', { class: p.hay ? 'ag-hay' : 'ag-falta' }, h('i', { html: p.hay ? I.si : I.mas }), p.hay ? `Ya tienes ${p.n}` : `Hace falta ${p.n}`) : null, b));
  }

  // ---------- convocar ----------
  // x: lo que ya se sabe { k, d, h, q, s }
  function abreForma(x = {}) { const f = new Date(); forma = { k: x.k || null, d: x.d && x.d >= dayKey(f) ? x.d : null, h: x.h ?? null, q: x.q || null, s: x.s || null, ya: false }; repinta(true); }
  function pintaForma(t) {
    const f = new Date(), F = forma, hoyK = dayKey(f), falta = F.k && leFalta(t, F.k), L = [];
    L.push(h('div', { class: 'ag-clases', role: 'radiogroup', 'aria-label': 'Qué convocas' }, ...ORDEN.filter((k) => k !== 'verbena' || (pv.vista() && pv.vista().andar)).map((k) => { const no = leFalta(t, k), b = h('button', { type: 'button', role: 'radio', 'aria-checked': F.k === k ? 'true' : 'false', class: (F.k === k ? 'on' : '') + (no ? ' falta' : '') }, h('i', { class: `ag-ic ${k}`, html: I[k] }), h('b', {}, CLASES[k].n.split(' ')[0])); tap(b, () => { if (F.k !== k) { F.k = k; F.h = null; F.ya = false; } repinta(); }, 80); return b; })));
    if (!F.k) return [...L, h('p', { class: 'pv-small ag-nada' }, 'Elige qué y cuándo, y los vecinos acudirán. No cuesta monedas.')];
    const c = CLASES[F.k]; L.push(h('p', { class: 'ag-que' }, c.que)); if (falta) return [...L, h('div', { class: 'ag-aviso' }, h('p', {}, falta.txt), boton('btn small', 'Ir a construirlo', () => { forma = null; pv.cierra(); pv.construye(falta.id); }))];
    if (F.k === 'peli') {
      const C = cines(t); if (!C.some((x) => x.s === F.s)) F.s = C[0].s; if (!F.q) F.q = PELIS[0].id;
      if (C.length > 1) L.push(h('h4', {}, 'Dónde'), h('div', { class: 'pv-lights' }, ...C.map((x) => boton('pv-tab' + (x.s === F.s ? ' on' : ''), x.n, () => { F.s = x.s; repinta(); }, 80))));
      L.push(h('h4', {}, 'Cuál'), h('div', { class: 'ag-pelis', role: 'radiogroup', 'aria-label': 'Película' }, ...PELIS.map((p) => { const b = h('button', { type: 'button', role: 'radio', 'aria-checked': p.id === F.q ? 'true' : 'false', class: p.id === F.q ? 'on' : '', 'aria-label': `${p.titulo}, de ${p.de}` }, cartelito({ que: 'peli', x: p }, 'g')); tap(b, () => { F.q = p.id; repinta(); }, 80); return b; })), h('p', { class: 'ag-que' }, ((p) => `${p.titulo}, de ${p.de} (${p.anyo}). ${p.texto}`)(PELIS.find((p) => p.id === F.q))));
    }
    const libre = (d) => lasHoras(F.k, d, f).some((x) => !x.no); if (!F.d) F.d = hoyK; const D = Array.from({ length: 7 }, (_, i) => new Date(f.getFullYear(), f.getMonth(), f.getDate() + i)), K = D.map((d) => dayKey(d)); if (!K.includes(F.d)) { D.push(parseDay(F.d)); K.push(F.d); }
    L.push(h('h4', {}, 'Qué día'), h('div', { class: 'ag-dias' }, ...D.map((d, i) => boton('ag-chip' + (K[i] === F.d ? ' on' : ''), h('span', {}, h('small', {}, i === 0 ? 'Hoy' : i === 1 ? 'Mañana' : cap(DIAS[d.getDay()])), h('b', {}, `${d.getDate()} ${MESES[d.getMonth()].slice(0, 3)}`)), () => { F.d = K[i]; F.ya = false; if (F.h != null && K[i] === hoyK && F.h <= minuto(f)) F.h = null; repinta(); }, 80))));
    if (F.d === hoyK && !libre(hoyK) && F.h == null) F.ya = true; if (F.d !== hoyK) F.ya = false;
    // La hora: las de siempre, otra cualquiera o, si es para hoy, ya mismo
    const H = lasHoras(F.k, F.d, f).filter((x) => !x.no), otra = h('input', { class: 'ag-hora' + (F.h != null && !H.some((x) => x.h === F.h) ? ' on' : ''), type: 'time', step: '300', value: F.h != null ? reloj(F.h).padStart(5, '0') : '', 'aria-label': 'Otra hora', onchange: (e) => { const [a, b] = String(e.target.value).split(':').map(Number); if (!(a >= 0)) return; F.h = a * 60 + (b || 0); F.ya = false; repinta(); } });
    if (F.h == null && !F.ya && H.length) F.h = (H.find((x) => x.h === c.horas[0]) || H[H.length - 1]).h; otra.value = F.h != null && !F.ya ? reloj(F.h).padStart(5, '0') : '';
    L.push(h('h4', {}, 'A qué hora'), h('div', { class: 'pv-lights ag-horas' }, F.d === hoyK ? boton('pv-tab' + (F.ya ? ' on' : ''), 'Ahora mismo', () => { F.ya = true; F.h = null; repinta(); }, 80) : null, ...H.map((x) => boton('pv-tab' + (!F.ya && x.h === F.h ? ' on' : ''), x.t, () => { F.h = x.h; F.ya = false; repinta(); }, 80)), h('label', { class: 'ag-otra' }, h('span', {}, 'Otra'), otra)));
    const x = pide(f), no = pega(t, x, f); L.push(h('p', { class: 'ag-que' + (no ? ' no' : ''), role: 'status' }, no || dura(t, x))); return L;
  }
  const pide = (f) => ({ k: forma.k, d: forma.d, h: forma.ya ? minuto(f) : forma.h, q: forma.q, s: forma.s });
  // Por qué no puede ser, o nada
  function pega(t, x, f) {
    if (x.h == null) return 'Elige una hora.'; if (x.d === dayKey(f) && x.h < minuto(f)) return 'Esa hora ya ha pasado.'; const y = choca(x, t); if (y) return `A esa hora ya está ${CLASES[y.k].el}, de ${reloj(y.h)} a ${reloj(y.h + CLASES[y.k].dura)}.`;
    if (x.k === 'concierto' && mudo()) return 'El coro no tiene nada en su programa. Elige antes qué canta, en «Hoy».';
    if (x.k === 'concierto' && !forma.ya) { const d = parseDay(x.d); d.setMinutes(x.h); if (enNavidad(d) && enHora(d)) return 'A esa hora el coro ya canta por Navidad. Elige otra, o ve a oírlo.'; } else if (x.k === 'concierto' && enNavidad(f) && enHora(f)) return 'El coro ya está cantando ahora mismo en la plaza.'; return '';
  }
  // Hasta cuándo y, si toca, a quién calla
  function dura(t, x) {
    const c = CLASES[x.k], d = parseDay(x.d), calla = x.k === 'verbena' && enNavidad(d) ? horario(d).horas.map((q) => q.t).filter((q) => { const [a, b] = q.split(':').map(Number), m = a * 60 + b; return m + 30 > x.h && m < x.h + c.dura; }) : [];
    return `Hasta las ${reloj(x.h + c.dura)}.${calla.length ? ` Esa noche el coro no canta a las ${calla.join(' ni a las ')}.` : ''}`;
  }
  function listo() {
    const f = new Date(), t = town(), x = pide(f), no = pega(t, x, f); if (no) { toast(no); repinta(); return; } const a = convoca(x, f); if (!a) { toast('No se ha podido convocar. Prueba con otra hora.'); return; }
    const ya = forma.ya; forma = null; pv.avisa(); if (ya) { pv.cierra(); return; } tab = 'mes'; elegido = a.d; ve = [a.de.getFullYear(), a.de.getMonth()]; arriba.mes = 0; repinta();
    const dicho = `${CLASES[a.k].n}, ${enPalabras(a, f)}.`; toast(get('agendaDicho', 0) ? dicho : `${dicho} Te lo recordaré al abrir la app.`, 4500); set('agendaDicho', 1);
  }

  // ---------- todo junto ----------
  function repinta(alto = false) {
    const t = town(), sc = document.querySelector('.m-despacho .pv-scroll'), clave = forma ? 'forma' : tab, y = sc && sc.dataset.de === clave ? sc.scrollTop : arriba[clave] || 0, dc = sc && sc.querySelector('.ag-dias'), pc = sc && sc.querySelector('.ag-pelis'), dx = dc ? dc.scrollLeft : 0, px = pc ? pc.scrollLeft : 0;
    if (forma) {
      const L = pintaForma(t), x = forma.k && !leFalta(t, forma.k) ? pide(new Date()) : null, ok = x && boton('btn', forma.ya ? 'Empezar ahora' : 'Convocar', () => listo(), 400); if (ok) ok.disabled = !!pega(t, x, new Date());
      const s = h('div', { class: 'pv-scroll', 'data-de': 'forma' }, ...L); pv.abre('despacho', [pv.cabeza('Convocar un acto', '', null, () => { forma = null; repinta(); }), s, ok]); s.scrollTop = alto ? 0 : y; const a = s.querySelector('.ag-dias'), b = s.querySelector('.ag-pelis'); if (a) a.scrollLeft = dx; if (b) b.scrollLeft = px; return;
    }
    const n = partes.cuantos, barra = h('div', { class: 'ag-tabs', role: 'tablist' }, ...TABS.map(([id, txt]) => { const b = h('button', { type: 'button', role: 'tab', 'aria-selected': id === tab ? 'true' : 'false', class: id === tab ? 'on' : '' }, txt, id === 'vecinos' && n ? h('em', { 'aria-label': `${n} encargos` }, String(n)) : null); tap(b, () => { if (id === tab) return; guardaAlto(); tab = id; repinta(); }, 80); return b; }));
    const s = h('div', { class: 'pv-scroll', 'data-de': tab }, ...(tab === 'hoy' ? hoyTab(t) : tab === 'mes' ? mesTab(t) : partes.vecinos()).filter(Boolean)); pv.abre('despacho', [pv.cabeza('Agenda de la alcaldesa', partes.rango), barra, s]); s.scrollTop = y;
  }
  const guardaAlto = () => { const s = document.querySelector('.m-despacho .pv-scroll'); if (s && s.dataset.de) arriba[s.dataset.de] = s.scrollTop; };
  return {
    // p: { rango, sigue, mision: [...], vecinos(): [...], cuantos } · en: la pestaña, o null para seguir en la que esté
    abre(p, en = null) { partes = p; if (en) { if (en !== tab) arriba = {}; tab = en; forma = null; if (en === 'hoy') { ve = elegido = null; arriba = {}; } } repinta(); },
    convoca: (x) => abreForma(x),
  };
}
// Para Inicio: lo que hay convocado para hoy, o ahora mismo, y lo grande del calendario
export function loDeHoy(t) { const f = new Date(), a = actos(t).find((x) => estado(x, f) !== 'fue' && (x.d === dayKey(f) || estado(x, f) === 'ya')), g = granHoy(f); if (g && !g.falta && (!a || g.ya)) return g.ya ? `${g.corto} en el pueblo` : `${g.corto} ${g.hora}`; return !a ? '' : estado(a, f) === 'ya' ? `${CLASES[a.k].n.split(' ')[0]} en el pueblo` : `${CLASES[a.k].n.split(' ')[0]} a las ${reloj(a.h)}`; }
