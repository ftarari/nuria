// Construir sin cuadrícula: las bandejas de calles y de casas a medida, y la ficha de cada una. La pantalla del pueblo está en
// pueblo.js; lo que se puede hacer y lo que cuesta, en pueblo-libre.js; el dibujo, en pueblo3d.js.
import { h, tap, toast } from './ui.js';
import { get, set } from './store.js';
import { esc } from './util.js';
import { N, STREETS, VIAS, byId, cells, terrain, town, price, paid, planStreet, setStreets, statusOf, line, vecinosDe, costeVia } from './pueblo-datos.js';
import { trazado, pruebaCalle, pruebaPlaza, trazaCalle, quitaCalle, cambiaCalle, nombraCalle, sueloCalle, cuentaCasas, levanta, cambiaCasa, quitaCasa, deshaz, plantasDe, PORQUE, cabeHogar, arrimaHogar, huecoHogar, ponHogar } from './pueblo-libre.js';
import { calleDe, nombreDeCalle, todasDe } from './pueblo-calles.js';
import { FIRMES, SUYO, firmeEn } from './libre/firmes.js';
import { TIPOS, dist, largo, eje, enLazo, esPlaza, alReves, nombresDe } from './libre/trazado.js';
import { SUELOS, ARBOLES, CENTROS, mide } from './libre/plazas.js';
import { areaDe } from './libre/solares.js';
import { ANCHOS, viste } from './libre/pueblo.js';
import { planoDe } from './libre/planos.js';
import { MODELOS, CAL, ZOCALO, TEJADO, TEJA, MADERA, PUERTA, VENTANA, BALCON, CERCO, PATIO } from './libre/fachadas.js';
import { hogar, miCasa, plano, ponEstilo, metros } from './casa-datos.js';
import { coinsTxt, num } from './monedas.js';
import { efecto } from './efectos.js';

const svg = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const IC = {
  suelo: svg('<path d="M3.500 6h17v12h-17zM3.500 10h17M3.500 14h17M9 6v4M15 6v4M6.500 10v4M12 10v4M17.500 10v4M9 14v4M15 14v4"/>'),
  rejilla: svg('<path d="M4 4h16v16H4zM4 9.300h16M4 14.700h16M9.300 4v16M14.700 4v16"/>'), sentido: svg('<path d="M4 12h15M13 6l6 6-6 6"/>'), chaflan: svg('<path d="M4 20V9.500L9.500 4H20"/>'),
  fachada: svg('<path d="M5 20 16.500 8.500M14 6l4 4M18.500 3.500a2.100 2.100 0 0 1 3 3L18 10l-4-4zM5 20l-1.500.500L4 19"/>'), izq: svg('<path d="M5 5v5h5M5.500 10a7.500 7.500 0 1 1-.800 5"/>'), der: svg('<path d="M19 5v5h-5M18.500 10a7.500 7.500 0 1 0 .800 5"/>'), casa: svg('<path d="M4 11.500 12 5l8 6.500"/><path d="M6.500 10v9h11v-9"/><path d="M10 19v-5h4v5"/>'), vuelta: svg('<path d="M20 9H6M10 5 6 9l4 4M4 17h14M14 13l4 4-4 4"/>'),
};
const TIPO = ['camino', 'callejon', 'calle', 'plaza', 'ancha', 'avenida', 'paseo', 'carretera'];
const MADERAS = ['castano', 'verde', 'azul', 'almagra', 'blanca', 'oscura', 'pino']; // las maderas de fuera, como las llaman las reformas de dentro
const TODAS = { camino: 'todos los caminos', callejon: 'todos los callejones', calle: 'todas las calles normales', ancha: 'todas las calles anchas', avenida: 'todas las avenidas', paseo: 'todos los paseos', carretera: 'todas las carreteras' };
const EJEMPLO = { camino: 'Camino del Molino', callejon: 'Callejón del Agua', calle: 'Calle Real', ancha: 'Calle Ancha', avenida: 'Avenida de la Estación', paseo: 'Paseo de los Olmos', carretera: 'Carretera de la Sierra' };
const casas = (n) => (n === 1 ? 'una casa' : `${n} casas`), m2 = (v) => String(v).replace('.', ',');
const CRECE = { 1: 'Con 8 vecinos podrás levantar casas de dos plantas, y con 30, de tres.', 2: 'Con 30 vecinos podrás levantar casas de tres plantas.' };

export function creaObra({ vista, plana, abre, cierra, cabeza, act, iconos: I, cabecera, foto, catalogo, mira, nuevas, entra, casaMia, vive, cajaNombre }) {
  const S = { rejilla: false, tipo: 'calle', sentido: false, chaflan: false, como: 'fila', ancho: 1, modelo: -1, firme: {}, ...(get('puebloObra', null) || {}) }; const guarda = () => set('puebloObra', S);
  let que = null, p = null, D = null, undo = [], borra = false, elige = false, UI = null, pide = 0, ult = null, mueve = null, tab = 'modelo'; // que: 'calles' | 'casas' | 'mover' · p: el trazado del pueblo · D: lo que se está dibujando
  const red = () => p || (p = trazado(town())), rehaz = (o) => { p = null; const v = vista(); if (v) v.setTown(town(), o); cabecera(); foto(); }, pinta = (o) => { const v = vista(); if (v) v.marca(o); };
  const porCasillas = () => plana() || (S.rejilla && !S.sentido && STREETS.includes(S.tipo)), dice = (t, mal = false) => { if (!UI) return; UI.status.className = 'pv-status ' + (mal ? 'no' : 'ok'); UI.status.textContent = t; };
  const llave = (icono, texto, on, fn) => { const b = h('button', { class: 'pv-llave' + (on ? ' on' : ''), type: 'button', 'aria-pressed': on ? 'true' : 'false', html: `${icono}<span>${texto}</span>` }); tap(b, fn, 120); return b; };
  const imagen = (id) => { try { return vista().thumb(id); } catch (e) { return ''; } };
  const retazo = (k) => imagen('suelo:' + k) || `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 5 3"><path fill="${FIRMES[k].plano}" d="M0 0h5v3H0z"/></svg>`)}`; // cómo es un suelo; en el plano, solo su color
  const losSuelos = () => Object.keys(FIRMES).map((k) => [k, FIRMES[k].n, 'suelo:' + k]);
  const tira = (L, elegido, fn, cls = '') => { const t = h('div', { class: 'pv-tira ' + cls }); for (const [id, nombre, img, extra, no] of L) { const b = h('button', { class: 'pv-kind' + (id === elegido ? ' on' : '') + (no ? ' off' : ''), type: 'button', 'aria-pressed': id === elegido ? 'true' : 'false', title: extra || '' }, img ? h('img', { alt: '', src: img.startsWith('suelo:') ? retazo(id) : imagen(img) }) : null, h('span', {}, nombre)); tap(b, () => (no ? toast(no) : fn(id)), 120); t.append(b); } return t; };
  const enVista = (t, x) => { t.scrollLeft = x; const e = t.querySelector('.on'); if (e && (e.offsetLeft < t.scrollLeft || e.offsetLeft + e.offsetWidth > t.scrollLeft + t.clientWidth)) t.scrollLeft = e.offsetLeft - 40; };
  const listo = () => { const b = h('button', { class: 'btn pv-buildbtn', type: 'button' }, 'Listo'); tap(b, cierra); return b; };

  // ---------------- Calles ----------------
  const firme = (t = S.tipo) => (FIRMES[S.firme[t]] ? S.firme[t] : SUYO[t]), nuevo = () => (firme() === SUYO[S.tipo] ? '' : firme()), via = (t, k) => `via:${t}${k && k !== SUYO[t] ? `:${k}` : ''}`; // el suelo con el que se traza cada tipo de calle
  const cerrada = (k) => { const st = byId[k] && statusOf(byId[k], town()); return st && st.lock ? st.long : null; }; // por qué no se puede todavía
  function calles(tipo = S.tipo, quita = false) {
    if (TIPOS[tipo]) S.tipo = tipo; if ((plana() && !STREETS.includes(S.tipo)) || cerrada(S.tipo)) S.tipo = 'calle'; que = 'calles'; p = null; undo = []; borra = quita; elige = false; mueve = null; const cuerpo = h('div'), status = h('p', { class: 'pv-status' }), fila = h('div', { class: 'pv-place three' }); UI = { status, pinta: null };
    UI.pinta = () => {
      const x = cuerpo.querySelector('.pv-tira') ? cuerpo.querySelector('.pv-tira').scrollLeft : 0; cuerpo.innerHTML = '';
      const conSuelo = S.tipo !== 'plaza' && !borra; if (!conSuelo) elige = false;
      const T = elige ? tira(losSuelos(), firme(), (k) => { S.firme = { ...S.firme, [S.tipo]: k }; guarda(); UI.pinta(); }, 'suelos') : tira(TIPO.filter((k) => !plana() || STREETS.includes(k)).map((k) => [k, TIPOS[k].n.replace('Calle ancha', 'Ancha'), k === 'plaza' ? 'via:plaza' : via(k, firme(k)), '', cerrada(k)]), borra ? null : S.tipo, (k) => { S.tipo = k; borra = false; guarda(); UI.pinta(); });
      const suelo = conSuelo ? llave(IC.suelo, 'Suelo', elige, () => { elige = !elige; UI.pinta(); }) : null; cuerpo.append(T, plana() ? h('div', { class: 'pv-llaves' }, suelo) : h('div', { class: 'pv-llaves tres' }, llave(IC.rejilla, 'Cuadrícula', S.rejilla, () => { S.rejilla = !S.rejilla; guarda(); UI.pinta(); }), S.tipo === 'plaza' && !borra ? null : llave(IC.sentido, 'Un sentido', S.sentido, () => { S.sentido = !S.sentido; guarda(); UI.pinta(); }), suelo)); enVista(T, x);
      fila.innerHTML = ''; const e = act(I.erase, 'Borrar', () => { borra = !borra; UI.pinta(); }), u = act(I.undo, 'Deshacer', atras); e.classList.toggle('on', borra); u.disabled = !undo.length; fila.append(e, u, listo()); const v = vista(); if (v) v.showGrid(S.rejilla || borra);
      const k = TIPOS[S.tipo]; dice(elige ? `${k.n} ${FIRMES[firme()].en}. Cuesta lo mismo con cualquier suelo.` : borra ? 'Pasa el dedo por lo que quieras quitar.' : S.tipo === 'plaza' ? `${S.rejilla ? 'Arrastra de una esquina a la otra, o rodea las casillas.' : 'Rodea el sitio con el dedo, con la forma que quieras.'} ${coinsTxt(VIAS.plaza * 100)} cada 100 m².` : `${S.rejilla || plana() ? 'Traza con el dedo, ajustada a la cuadrícula.' : 'Dibújala con el dedo, recta o en curva.'} ${m2(k.f * 2)} m de ancho${k.acera ? ', con acera' : ''}: ${coinsTxt(porCasillas() ? byId[S.tipo].cost : VIAS[S.tipo] * 5)} ${porCasillas() ? 'por casilla' : 'cada 5 metros'}.`);
    };
    abre('paint', [cabeza('Calles y plazas', 'Con dos dedos te mueves', null, catalogo), cuerpo, status, fila]); UI.pinta(); const v = vista(); if (v) v.aparta(14);
  }
  function atras() { const u = undo.pop(); if (!u) return; const t = town(); if (u.st) setStreets(t, u.st, u.rot || null, { sue: u.sue }); else deshaz(t); rehaz(); UI.pinta(); }
  const hecho = (u, para) => { undo.push(u); if (undo.length > 30) undo.shift(); rehaz({ anim: que === 'casas' }); UI.pinta(); const q = para === false ? null : mira(); if (q) toast(`Con esto, ${q} ya tiene lo que pedía. Pulsa «Listo» cuando acabes.`, 4000); return !!q; };

  // Calles por casillas, como siempre, y la goma, que quita de las dos clases
  const plan = (a, b) => { const t = town(); return [t, planStreet(t, cells(t), line(a, b), S.tipo, borra)]; };
  const tocadas = (a, b) => { if (!borra) return []; const r = red().red, L = new Set(); for (const i of line(a, b)) { const c = r.calleEn((i % N + 0.5) * 5 - (N * 5) / 2, (Math.floor(i / N) + 0.5) * 5 - (N * 5) / 2, 'f', 1.6); if (c) L.add(c.id); } return [...L]; };
  const paint = {
    on: () => que === 'calles' && (borra || porCasillas()),
    move(a, b) {
      const [t, q] = plan(a, b), L = tocadas(a, b), v = vista(); if (!v) return; v.mark([...q.good.map((i) => [i, borra ? 'erase' : 'ok']), ...q.bad.map((i) => [i, 'bad'])]);
      if (borra) { const c = L.length ? (t.calles || []).find((k) => k.id === L[0]) : null; pinta(c ? { calle: { p: c.p, t: c.t, mal: 1 } } : null); dice(L.length ? `Quitar ${L.length === 1 ? (c && esPlaza(c) ? 'esta plaza' : 'esta calle entera') : `${L.length} calles enteras`}, con las casas que dan a ${L.length === 1 ? 'ella' : 'ellas'}` : `Quitar ${q.good.length} ${q.good.length === 1 ? 'casilla' : 'casillas'}`); return; }
      dice(`${q.good.length} ${q.good.length === 1 ? 'casilla' : 'casillas'} · ${q.cost < 0 ? `te devuelvo ${num(-q.cost)}` : coinsTxt(q.cost)}${q.bad.length ? ' · lo rojo no se puede' : ''}`, !q.good.length);
    },
    end(a, b) {
      const [t, q] = plan(a, b), L = tocadas(a, b), v = vista(); if (v) v.mark([]); pinta(null);
      if (L.length) { const que1 = nombreDe(L[0]), suyo = L.length === 1 ? suNombre(L[0]) : ''; let n = 0; for (const id of L) { n += quitaCalle(t, id); undo.push({ libre: 1 }); } if (q.good.length) { undo.push({ st: t.st, rot: t.rotulos, sue: t.suelos }); setStreets(t, q.st); } rehaz(); UI.pinta(); toast(quitada(que1, suyo, n)); return; }
      if (!q.good.length) { if (q.bad.length) toast(!borra && t.plata < byId[S.tipo].cost ? PORQUE.pobre : q.bad.every((i) => !terrain(t).mine(i % N, Math.floor(i / N))) ? PORQUE.fuera : 'Ahí hay algo construido.'); UI.pinta(); return; }
      const antes = { st: t.st, rot: t.rotulos, sue: t.suelos }; setStreets(t, q.st, undefined, { suelo: nuevo() }); hecho(antes);
    },
    cancel() { const v = vista(); if (v) v.mark([]); pinta(null); if (UI && UI.pinta) UI.pinta(); },
  };

  // ---------------- Casas a medida ----------------
  function lasCasas() {
    que = 'casas'; p = null; undo = []; borra = false; mueve = null; const cuerpo = h('div'), status = h('p', { class: 'pv-status' }), fila = h('div', { class: 'pv-place' }), t0 = town(); UI = { status, pinta: null };
    UI.pinta = () => {
      const x = cuerpo.querySelector('.pv-tira') ? cuerpo.querySelector('.pv-tira').scrollLeft : 0; cuerpo.innerHTML = ''; const seg = (L, val, fn) => { const s = h('div', { class: 'pv-seg', role: 'group' }); for (const [k, n] of L) { const b = h('button', { type: 'button', class: k === val ? 'on' : '', 'aria-pressed': k === val ? 'true' : 'false' }, n); tap(b, () => { fn(k); guarda(); UI.pinta(); }, 120); s.append(b); } return s; };
      const T = tira([[-1, 'Variadas', 'casas'], ...MODELOS.map((m, i) => [i, m.n, 'modelo:' + i, m.d])], S.modelo, (k) => { S.modelo = k; guarda(); UI.pinta(); });
      cuerpo.append(seg([['fila', 'En fila'], ['una', 'De una en una'], ['suelta', 'Sueltas']], S.como, (k) => { S.como = k; }), T, h('div', { class: 'pv-llaves una' }, S.como === 'fila' ? null : seg([[0, 'Estrecha'], [1, 'Media'], [2, 'Ancha']], S.ancho, (k) => { S.ancho = k; }), llave(IC.rejilla, 'Cuadrícula', S.rejilla, () => { S.rejilla = !S.rejilla; guarda(); UI.pinta(); }), S.como !== 'fila' ? null : llave(IC.chaflan, 'Esquinas en chaflán', S.chaflan, () => { S.chaflan = !S.chaflan; guarda(); UI.pinta(); }))); enVista(T, x);
      fila.innerHTML = ''; const u = act(I.undo, 'Deshacer', atras); u.disabled = !undo.length; fila.append(u, listo()); const v = vista(); if (v) v.showGrid(S.rejilla);
      const hay = red().F.length; dice(!hay && S.como !== 'suelta' ? 'Primero hace falta una calle: las casas se pegan a ella.' : S.como === 'fila' ? 'Arrastra a lo largo de una calle y salen casas pegadas, sin huecos.' : S.como === 'una' ? 'Toca junto a una calle y se pega a la de al lado.' : 'Toca donde la quieras. Luego puedes girarla.', !hay && S.como !== 'suelta');
    };
    abre('paint', [cabeza('Casas a medida', `Desde ${esc(coinsTxt(Math.round(100 * nivel(t0) / 5) * 5))} cada una`, null, catalogo), cuerpo, status, fila]); UI.pinta(); const v = vista(); if (v) v.aparta(9);
    const tope = plantasDe(t0); if (tope < 3 && !get('puebloObraDicho', 0)) { set('puebloObraDicho', 1); toast(CRECE[tope], 4200); }
  }
  const nivel = (t) => price({ cost: 100 }, t) / 100;
  const ropa = (s, i) => (S.modelo < 0 ? viste((red().d.n + i) * 17 + 3) : { ...MODELOS[S.modelo].o, mo: S.modelo, sem: (red().d.n + i) * 13 + 5 }), chaf = () => (S.chaflan ? 1.7 : 0), aj = (v) => (S.rejilla ? Math.round(v / 2.5) * 2.5 : v);
  const altura = (o) => o.pl * 3.15 + 0.4;
  function solar(w) { if (S.como !== 'suelta') return red().una(w[0], w[1], { ancho: ANCHOS[S.ancho][1], rejilla: S.rejilla }); const r = S.rejilla, x = aj(w[0]), z = aj(w[1]); return red().suelta(x, z, red().rumbo(x, z, r), r ? [7.5, 10, 12.5][S.ancho] : [6.8, 9, 11.5][S.ancho], r ? 7.5 : 8.4); }
  // Lo que cuesta lo que se va a levantar; las que no llega para pagar, en rojo
  function presupuesta(P, mal) { const t = town(), c = cuentaCasas(t, P, ropa); pinta({ casas: P.map((s, i) => ({ poly: s.poly, alto: altura(c.L[i]), mal: mal || i >= c.caben })) }); return c; }

  // ---------------- El dedo ----------------
  const libre = {
    toma(w) {
      if (!que) return false; if (que === 'mover') { const c = mueve.L; if (dist(w, [c.x, c.z]) > Math.max(c.w, c.dd) * 0.95) return false; D = { k: 'mover', dx: c.x - w[0], dz: c.z - w[1], P: null }; return true; }
      if (que === 'calles') { if (borra || porCasillas()) return false; D = { k: S.tipo === 'plaza' ? 'plaza' : 'calle', dedo: [w], r: null }; return true; }
      if (S.como === 'fila') { if (!enLazo(red().F, w[0], w[1], 15)) return false; D = { k: 'fila', a: w, P: [] }; return true; } const P = solar(w); if (!P) return false; D = { k: 'una', P }; if (S.como === 'suelta') presupuesta([P], !P.ok); return true;
    },
    sigue(w) { ult = w; if (!D) return; if (D.dedo && dist(D.dedo[D.dedo.length - 1], w) > 0.6) D.dedo.push(w); if (!pide) pide = requestAnimationFrame(() => { pide = 0; if (D) prueba(ult); }); },
    // cancela: se ha puesto otro dedo · k: edificio que se ha tocado · toque: no se ha arrastrado
    suelta(cancela, k, toque) {
      const d = D; if (pide) { cancelAnimationFrame(pide); pide = 0; if (d && !cancela && ult && !toque) prueba(ult); } D = null; pinta(null); ult = null; if (cancela || !d) { if (que === 'mover') marcaMueve(); else if (UI) UI.pinta(); return; }
      const t = town();
      if (d.dedo && toque) { const c = calleEn(d.dedo[0]); if (c != null) { calle(c, d.dedo[0]); return; } } // un toque en una calle o una plaza ya hechas abre su ficha
      if (d.k === 'plaza') {
        const r = d.r; if (!r || r.mal) { UI.pinta(); toast(PORQUE[(r && r.mal) || 'rodea'] || 'Ahí no se puede.'); return; } trazaCalle(t, r); efecto('obra'); const para = hecho({ libre: 1 }), n = r.quita.length, va = n ? ` Se ${n > 1 ? 'han' : 'ha'} quitado ${casas(n)} que ${n > 1 ? 'estaban' : 'estaba'} dentro.` : '';
        if (!para && (n || !get('puebloPlazaDicho', 0))) { toast(`Plaza hecha.${va}${get('puebloPlazaDicho', 0) ? '' : ' Tócala para cambiar el suelo, los árboles o lo del centro, y para ponerle nombre.'}`, 4600); set('puebloPlazaDicho', 1); } return;
      }
      if (d.k === 'calle') { const r = d.r; if (!r || r.mal) { UI.pinta(); toast(PORQUE[!r ? 'corta' : r.mal] || 'Ahí no se puede.'); return; } trazaCalle(t, r); efecto('obra'); const para = hecho({ libre: 1 }); if (r.quita.length && !para) toast(`Calle hecha. ${r.quita.length === 1 ? 'Se ha quitado una casa que estaba' : `Se han quitado ${casas(r.quita.length)} que estaban`} en medio.`); else if (!para && !get('puebloCalleDicho', 0)) { set('puebloCalleDicho', 1); toast('Calle hecha. Tócala para ponerle nombre o cambiarle el suelo.', 4200); } return; }
      if (d.k === 'mover') { if (d.P && !d.P.ok) toast(d.P.why || porQue()); else if (d.P) { if (mueve.L.hog) ponHogar(t, d.P.q); else cambiaCasa(t, mueve.k, { poly: redondo(d.P.poly), x: d.P.x, z: d.P.z }); mueve.L = t.objs[mueve.k].L; rehaz(); } UI.pinta(); marcaMueve(); return; }
      if (toque && k >= 0) { ficha(k); return; }
      if (d.k === 'fila') { if (toque || !d.P.length) { UI.pinta(); toast(toque ? 'Arrastra a lo largo de la calle para levantar varias seguidas.' : porQue('Ahí no caben casas.')); return; } obra(d.P); return; }
      if (!d.P || (d.P.suelta && !d.P.ok)) { UI.pinta(); toast(porQue('Acércate más a una calle con sitio libre.')); return; } obra([d.P]);
    },
  };
  const porQue = (o = 'Ahí pisa una calle u otra casa.') => PORQUE[p && p.porque] || o, redondo = (P) => P.map((q) => q.map((v) => Math.round(v * 1000) / 1000));
  function prueba(w) {
    if (D.k === 'plaza') { const r = (D.r = pruebaPlaza(red(), D.dedo, S.rejilla)), n = r.nueva, mal = r.mal && r.mal !== 'rodea', q = r.quita || []; pinta({ ...(n && r.mal !== 'rodea' ? { calle: { p: n.p, t: 'plaza', mal } } : {}), dedo: S.rejilla ? null : D.dedo, quita: q }); dice(r.mal === 'pobre' ? `${Math.round(mide(n).area)} m²: ${coinsTxt(r.coste)}. ${PORQUE.pobre}` : mal ? PORQUE[r.mal] : r.mal ? (S.rejilla ? 'Sigue arrastrando.' : PORQUE.rodea) : `${Math.round(mide(n).area)} m² · ${r.coste < 0 ? `te devuelvo ${num(-r.coste)}` : coinsTxt(r.coste)}${q.length ? ` · se quita${q.length > 1 ? 'n' : ''} ${casas(q.length)}` : ''}`, mal); return; }
    if (D.k === 'calle') { const r = (D.r = pruebaCalle(red(), D.dedo, S.tipo, S.rejilla, S.sentido, nuevo())), n = r.nueva || (D.dedo.length > 1 ? { p: D.dedo, t: S.tipo } : null), mal = r.mal && r.mal !== 'corta'; pinta(n ? { calle: { p: n.p, t: n.t || S.tipo, mal }, quita: r.quita } : null); dice(mal ? PORQUE[r.mal] : r.mal ? 'Sigue arrastrando.' : `${Math.round(largo(eje(r.nueva)))} metros · ${r.coste < 0 ? `te devuelvo ${num(-r.coste)}` : coinsTxt(r.coste)}${r.quita.length ? ` · se quita${r.quita.length > 1 ? 'n' : ''} ${casas(r.quita.length)}` : ''}`, mal); return; }
    if (D.k === 'fila') { const r = red().hilera(D.a, w, { rejilla: S.rejilla, chaflan: chaf() }); D.P = r.P || []; if (!D.P.length) { pinta(null); dice('Sigue arrastrando a lo largo de la calle.'); return; } const c = presupuesta(D.P); dice(c.caben < D.P.length ? (c.caben ? `Te llega para ${casas(c.caben)} de las ${D.P.length}: ${coinsTxt(c.coste)}.` : PORQUE.pobre) : `${D.P.length === 1 ? 'Una casa' : casas(D.P.length)}: ${coinsTxt(c.coste)}.`, !c.caben); return; }
    if (D.k === 'una') { D.P = solar(w); if (!D.P) { pinta(null); dice('Acércate más a una calle con sitio libre.', true); return; } const mal = D.P.suelta && !D.P.ok, c = presupuesta([D.P], mal); dice(mal ? porQue() : c.caben ? `Una casa: ${coinsTxt(c.coste)}.` : PORQUE.pobre, mal || !c.caben); return; }
    if (D.k === 'mover') { const c = mueve.L; D.P = c.hog ? hogarEn(aj(w[0] + D.dx), aj(w[1] + D.dz)) : red().suelta(aj(w[0] + D.dx), aj(w[1] + D.dz), c.g, c.w, c.dd, red().casa(c.id)); pinta({ casas: [{ poly: D.P.poly, mal: !D.P.ok, alto: altura(c) }] }); dice(D.P.ok ? 'Suéltala donde la quieras.' : D.P.why || porQue(), !D.P.ok); }
  }
  function obra(P) {
    const t = town(), fin = nuevas(), R = levanta(t, P, ropa); if (!R.length) { UI.pinta(); toast(PORQUE.pobre); return; } efecto('obra'); const para = hecho({ libre: 1 });
    if (!para) toast(R.length < P.length ? `${R.length === 1 ? 'Una casa nueva' : `${R.length} casas nuevas`}. Para las demás no llegan las monedas.` : R.length === 1 ? 'Una casa nueva.' : `${R.length} casas nuevas, pegadas.`); fin();
  }

  // ---------------- Una casa ya hecha ----------------
  const SALAS = { 1: 'Una planta', 2: 'Dos plantas', 3: 'Tres plantas' };
  function ficha(k) {
    const t = town(), o = t.objs[k]; if (!o || !o.L) return; que = null; UI = null; mueve = null; p = null; const c = o.L, pl = planoDe(c), suya = casaMia(k), v = vista(), nombre = suya ? 'Mi casa' : c.esq ? 'Casa de esquina' : c.suelta ? 'Casa suelta' : 'Casa entre vecinas', atras0 = paid(o); let seguro = false;
    if (v) { v.frente(null); v.marca(null); }
    const rm = act(I.remove, 'Quitar', () => { if (!seguro) { seguro = true; rm.classList.add('pv-confirm'); rm.querySelector('span').textContent = `Sí, quitar (+${atras0})`; return; } const y = town(); if (y.objs[k] !== o && (!y.objs[k] || !y.objs[k].L || y.objs[k].L.id !== c.id)) return; const n = quitaCasa(y, k); rehaz({ anim: true }); cierra(); toast(`Quitada. Te devuelvo ${coinsTxt(n)}.`); }, 'pv-rm');
    abre('info', [cabeza(nombre, esc(c.hog ? `${plano(hogar(t)).n} · ${metros(plano(hogar(t)))} m², igual por dentro y por fuera` : `${SALAS[pl.pl] || SALAS[1]}, ${Math.round(Math.abs(areaDe(pl.Q)) * pl.pl)} m²${pl.patio ? ' y patio' : ''} · caben ${vecinosDe(c)} vecinos`), v ? v.thumbCasa(c) : null, null, suya ? '' : `l${c.id}`),
      suya || !vive ? null : (() => { const b = h('button', { class: 'btn sec small', type: 'button' }, 'Vivir en esta'); tap(b, () => { vive(k); ficha(k); }); return b; })(),
      h('div', { class: 'pv-acts' }, entra && (suya || !plana()) ? act(I.key, 'Entrar', () => entra(k), 'pv-grow') : null, act(IC.fachada, 'Cambiarla', () => fachada(k)), c.suelta ? act(I.move, 'Mover', () => muda(k)) : null, c.hog ? null : rm)]);
    if (v) { v.select({ L: c }); v.focus({ x: o.x, y: o.y, w: o.cw, d: o.cd }); }
  }
  // La casa propia: si no está en el pueblo, la pone en el sitio más cercano a donde se vive, y desde ahí se lleva donde se quiera
  function laMia() {
    const t = town(), k = miCasa(t); if (k >= 0) { ficha(k); return; } const v = vista(), c = v ? v.center() : [N / 2, N / 2], q = huecoHogar(trazado(t), hogar(t).c, (c[0] + 0.5 - N / 2) * 5, (c[1] + 0.5 - N / 2) * 5); if (!q) { toast('No queda sitio para ella en tu terreno. Se puede ampliar en Construir, Terreno.', 4200); return; }
    const n = ponHogar(t, q); efecto('obra'); rehaz({ anim: true }); const o = town().objs[n]; muda(n); if (v) for (let i = 0; i < 2; i++) v.focus({ x: o.x, y: o.y, w: o.cw, d: o.cd }, 14, 9);
  }
  // Se arrima sola a la calle y a la vecina, mientras no se gire a mano ni se use la cuadrícula
  function hogarEn(x, z) { const c = mueve.L, q0 = { X: x, Z: z, g: c.g }, q = (!S.rejilla && !mueve.girada && arrimaHogar(red(), c.hog, q0, c.id)) || q0; return { ...cabeHogar(red(), c.hog, q, c.id), q, x: q.X, z: q.Z }; }
  function muda(k) {
    const t = town(), L = t.objs[k].L; que = 'mover'; mueve = { k, L }; if (L.hog) { const q = arrimaHogar(red(), L.hog, { X: L.x, Z: L.z, g: L.g }, L.id); mueve.girada = !q || Math.abs(Math.sin((q.g - L.g) / 2)) > 0.02; } p = null; borra = false; const status = h('p', { class: 'pv-status' }), cuerpo = h('div', { class: 'pv-llaves' }); UI = { status, pinta: null }; UI.pinta = () => { cuerpo.innerHTML = ''; cuerpo.append(llave(IC.rejilla, 'Cuadrícula', S.rejilla, () => { S.rejilla = !S.rejilla; guarda(); UI.pinta(); })); const v = vista(); if (v) v.showGrid(S.rejilla); dice(plana() ? 'Toca adonde la quieres llevar, o gírala.' : 'Arrástrala a su sitio, o gírala.'); };
    abre('paint', [cabeza(L.hog ? 'Tu casa, en el pueblo' : 'Mover la casa', '', null, () => ficha(k)), status, cuerpo, h('div', { class: 'pv-place three' }, act(IC.izq, 'Girar', () => gira(1)), act(IC.der, 'Girar', () => gira(-1)), listo())]); UI.pinta(); marcaMueve();
  }
  const marcaMueve = () => pinta({ elegida: mueve.L });
  const lleva = (w) => { D = { k: 'mover', dx: 0, dz: 0, P: null }; prueba(w); libre.suelta(false, -1, false); }; // de un toque, en el plano sin 3D
  // Al girarla puede que pise la calle o a la vecina: se aparta lo justo, hasta tres metros. vale(x, z): el sitio, o null
  function hueco(x, z, vale) { for (let r = 0; r <= 3; r += 0.5) for (let i = 0; i < (r ? 12 : 1); i++) { const q = vale(x + Math.cos(i * 0.5236) * r, z + Math.sin(i * 0.5236) * r); if (q) return q; } return null; }
  function gira(s) { const t = town(), c = mueve.L, paso = S.rejilla ? Math.PI / 2 : Math.PI / 12, g0 = S.rejilla ? Math.round(c.g / paso) * paso : c.g; if (c.hog) { mueve.girada = true; for (let i = 1; i <= 12; i++) { const g = g0 + s * paso * i, q = hueco(c.x, c.z, (X, Z) => (cabeHogar(red(), c.hog, { X, Z, g }, c.id).ok ? { X, Z, g } : null)); if (!q) continue; ponHogar(t, q); mueve.L = t.objs[mueve.k].L; rehaz(); marcaMueve(); return; } toast('Ahí no tiene sitio para girar.'); return; } for (let i = 1; i <= 8; i++) { const q = hueco(c.x, c.z, (x, z) => { const v = red().suelta(x, z, g0 + s * paso * i, c.w, c.dd, red().casa(c.id)); return v.ok ? v : null; }); if (!q) continue; cambiaCasa(t, mueve.k, { poly: redondo(q.poly), g: q.a, x: q.x, z: q.z }); mueve.L = t.objs[mueve.k].L; rehaz(); marcaMueve(); return; } toast('Ahí no tiene sitio para girar.'); }

  // ---------------- Cómo es por fuera ----------------
  const hex = (n) => '#' + n.toString(16).padStart(6, '0');
  function fachada(k) {
    const v = vista(), cuerpo = h('div', { class: 'pv-fachada' }), tabs = h('div', { class: 'pv-tabs', role: 'tablist' }); que = null; UI = null;
    const mia = !!town().objs[k].L.hog, casa = () => town().objs[k].L, pon = (q) => { const t = town(), a = t.plata; if (mia && q.mad != null) ponEstilo(hogar(t), null, 'm', MADERAS[q.mad]); if (!cambiaCasa(t, k, q)) { toast(PORQUE.pobre); return; } if (t.plata !== a) toast(t.plata < a ? `La obra ha costado ${coinsTxt(a - t.plata)}.` : `Te devuelvo ${coinsTxt(t.plata - a)}.`); rehaz(); pinta2(); };
    const fichas = (L, val, fn) => { const f = h('div', { class: 'pv-fichas' }); for (const [n, id, sub, no] of L) { const b = h('button', { class: 'pv-ficha' + (id === val ? ' on' : '') + (no ? ' off' : ''), type: 'button', 'aria-pressed': id === val ? 'true' : 'false' }, n, sub ? h('small', {}, sub) : null); tap(b, () => (no ? toast(no, 3600) : fn(id)), 120); f.append(b); } return f; };
    const tonos = (titulo, clave, L) => { const val = casa()[clave] || 0, f = h('div', { class: 'pv-tonos' }, h('p', {}, titulo + ': ', h('b', {}, L[val][0]))), d = h('div', {}); L.forEach(([n, a, b], i) => { const q = h('button', { type: 'button', class: (i === val ? 'on' : '') + (a ? '' : ' nada'), 'aria-label': n, title: n, 'aria-pressed': i === val ? 'true' : 'false', style: `--c:${a ? hex(a) : 'transparent'}${b ? `;--d:${hex(b)}` : ''}` }); tap(q, () => pon({ [clave]: i }), 120); d.append(q); }); f.append(d); return f; };
    const de = (L) => L.map(([n], i) => [n, i]), T = [['modelo', 'Modelos'], ['tejado', 'Tejado'], ['paredes', 'Paredes'], ['puerta', 'Puerta'], ['ventanas', 'Ventanas'], ['balcones', 'Balcones'], ['patio', 'Patio'], ['plantas', 'Plantas'], ...(casa().esq ? [['esquina', 'Esquina']] : [])].filter(([q]) => !mia || !(q === 'patio' || q === 'plantas' || (q === 'balcones' && casa().pl < 2))); if (!T.some((q) => q[0] === tab)) tab = 'modelo';
    const HOJAS = {
      modelo: (c, tope) => [fichas(MODELOS.map((m, i) => [m.n, i, m.d]), c.mo, (i) => { const o = MODELOS[i].o; pon(mia ? { cub: o.cub, colT: o.colT, cal: o.cal, zoc: o.zoc, mad: o.mad, pta: o.pta, ven: o.ven, cer: o.cer, mo: i, ...(casa().pl > 1 ? { bal: o.bal } : {}) } : { ...o, pl: Math.min(tope, o.pl), mo: i }); })],
      tejado: (c) => [fichas(TEJADO.map(([n, q]) => [n, q]), c.cub || 0, (q) => pon({ cub: q })), tonos('Color de la teja', 'colT', TEJA)], paredes: () => [tonos('Paredes', 'cal', CAL), tonos('Zócalo', 'zoc', ZOCALO), tonos('Cercos', 'cer', CERCO)],
      puerta: (c) => [fichas(de(PUERTA), c.pta || 0, (q) => pon({ pta: q })), tonos('Madera', 'mad', MADERA)], ventanas: (c) => [fichas(de(VENTANA), c.ven || 0, (q) => pon({ ven: q })), tonos('Madera', 'mad', MADERA)],
      balcones: (c) => [c.pl > 1 ? fichas(BALCON.map(([n, q]) => [n, q]), c.bal || 'no', (q) => pon({ bal: q })) : h('p', { class: 'pv-small' }, 'Con una sola planta no hay balcones. Ponle otra en «Plantas».')], patio: (c) => [fichas(PATIO.map(([n, q]) => [n, q]), c.pat || 'no', (q) => pon({ pat: q }))],
      plantas: (c, tope) => [fichas([['Una', 1], ['Dos', 2], ['Tres', 3]].map(([n, q]) => [n, q, null, q > tope ? CRECE[tope] : null]), c.pl || 1, (q) => pon({ pl: q, ...((c.pl || 1) === 1 && q > 1 && (!c.bal || c.bal === 'no') ? { bal: 'uno' } : {}) }))],
      esquina: (c) => [fichas([['En punta', 0], ['En chaflán', 1]], c.poly.length > 4 && c.nf > 2 ? 1 : 0, (q) => { const s = red().chaflan(c.id, !!q); if (!s) { toast('Esta esquina no se puede cambiar.'); return; } pon({ poly: redondo(s.poly), nf: s.nf }); })],
    };
    const pinta2 = () => { p = null; cuerpo.innerHTML = ''; cuerpo.append(...HOJAS[tab](casa(), plantasDe(town())).filter(Boolean)); [...tabs.children].forEach((b) => { const on = b.dataset.k === tab; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); }); };
    for (const [q, n] of T) { const b = h('button', { class: 'pv-tab', type: 'button', role: 'tab', 'data-k': q }, n); tap(b, () => { tab = q; pinta2(); }, 120); tabs.append(b); }
    abre('fachada', [cabeza(casaMia(k) ? 'Mi casa' : 'Cambiar la casa', mia ? 'Las puertas y ventanas cambian también por dentro' : 'Cambia al momento, también por dentro', null, () => ficha(k)), tabs, cuerpo]); pinta2(); if (v) { v.marca(null); v.frente(k); }
  }

  // ---------------- Una calle o una plaza ya hechas ----------------
  const nombreDe = (id) => { const c = (town().calles || []).find((q) => q.id === id); return c && esPlaza(c) ? 'Plaza' : 'Calle'; };
  const suNombre = (id) => { const c = (town().calles || []).find((q) => q.id === id); return c && !c.tr ? c.n || '' : ''; }, quitada = (que1, n, k) => (n ? `Has quitado «${n}»${k ? `, con ${casas(k)}` : ''}.` : `${que1} quitada${k ? `, con ${casas(k)}` : ''}.`);
  // p: dónde se ha tocado, en metros; una calle que da la vuelta a la esquina puede llamarse de otra manera en cada tramo
  function calle(id, p0) {
    const t = town(), c = (t.calles || []).find((q) => q.id === id), v = vista(); if (!c) return; if (esPlaza(c)) { plaza(c); return; } const f = firmeDe({ id, p: p0 }); que = null; UI = null; const T = TIPOS[c.t], n = nombreDeCalle(t, { id, p: p0 }), otras = [...new Set(nombresDe(c))].filter((q) => q && q !== n), cambia = (q) => { cambiaCalle(town(), id, q); rehaz(); calle(id, p0); }; let seguro = false;
    const rm = act(I.remove, 'Quitar', () => { if (!seguro) { seguro = true; rm.classList.add('pv-confirm'); rm.querySelector('span').textContent = `Sí, quitar (+${costeVia(c)})`; return; } const y = town(), suyo = suNombre(id), k = quitaCalle(y, id); rehaz({ anim: true }); cierra(); toast(quitada('Calle', suyo, k)); }, 'pv-rm');
    abre('info', [cabeza(n || T.n, `${n ? `${T.n} · ` : ''}${m2(T.f * 2)} m de ancho${T.acera ? ', con acera' : ''}${f !== SUYO[c.t] ? ` · ${FIRMES[f].en}` : ''}${c.s ? ' · de un solo sentido' : ''}${otras.length ? ` · unida a ${otras.map((q) => `«${esc(q)}»`).join(' y ')}` : ''}`, imagen(via(c.t, f))), h('div', { class: 'pv-acts' + (plana() ? ' cinco' : ' seis') }, c.s ? null : act(I.draw, 'Trazar más', () => { conFirme(c.t, f); calles(c.t); }), act(IC.sentido, c.s ? 'Dos sentidos' : 'Un sentido', () => cambia({ s: c.s ? 0 : 1 })), c.s ? act(IC.vuelta, 'Al revés', () => cambia(alReves(c))) : null, act(IC.suelo, 'Suelo', () => enlosa({ id, p: p0 }, () => calle(id, p0))), act(I.pen, 'Nombre', () => llamala({ id, p: p0 }, () => calle(id, p0))), plana() ? null : act(I.build, 'Casas aquí', () => lasCasas()), rm)]); if (v) v.marca({ via: c });
  }
  const firmeDe = (q) => { const t = town(), r = calleDe(t, q); return r ? firmeEn(t, r.P, q) : 'empedrado'; };
  // Para seguir trazando calles como una que ya está: con su mismo suelo
  const conFirme = (tipo, k) => { S.firme = { ...S.firme, [tipo]: k }; guarda(); };
  // Cambiarle el suelo a una calle, a un tramo o a todas las de su tipo. Se ve al momento y se puede deshacer
  let hasta = 'toda'; function enlosa(q, vuelve) {
    const t0 = town(), r0 = calleDe(t0, q), v = vista(); if (!r0) return; que = null; UI = null; const { P, toda } = r0, tipo = P.t, quienes = (t) => { const r = calleDe(t, q); return !r ? [] : hasta === 'tipo' ? todasDe(t, tipo) : hasta === 'toda' ? r.toda : [r.P]; }, L = [...(toda.length > 1 ? [['tramo', 'Este tramo']] : []), ['toda', 'La calle'], ['tipo', 'Todas']]; let hechos = 0;
    if (hasta === 'tipo' || !L.some((x) => x[0] === hasta)) hasta = 'toda'; // cambiar todas se elige cada vez
    const cuerpo = h('div', {}), seg = h('div', { class: 'pv-seg', role: 'group', 'aria-label': 'Qué parte cambia' }), nota = h('p', { class: 'pv-small' }), senala = () => { if (v) v.marca({ vias: (hasta === 'tipo' ? [] : quienes(town())).map((x) => x.e) }); };
    const atras1 = act(I.undo, 'Deshacer', () => { if (!hechos) return; hechos--; deshaz(town()); rehaz(); pinta4(); }), fuera = h('button', { class: 'btn pv-buildbtn', type: 'button' }, 'Listo'); tap(fuera, () => { if (v) v.marca(null); vuelve(); });
    const pinta4 = () => {
      const x = cuerpo.firstChild ? cuerpo.firstChild.scrollLeft : 0, T = tira(losSuelos(), firmeDe(q), (k) => { const t = town(); sueloCalle(t, quienes(t), k); hechos++; rehaz(); if (v) v.marca(null); pinta4(); }, 'suelos'); cuerpo.innerHTML = ''; cuerpo.append(T); enVista(T, x);
      seg.innerHTML = ''; for (const [k, n] of L) { const b = h('button', { type: 'button', class: k === hasta ? 'on' : '', 'aria-pressed': k === hasta ? 'true' : 'false' }, n); tap(b, () => { hasta = k; senala(); pinta4(); }, 120); seg.append(b); }
      nota.textContent = hasta === 'tipo' ? `Se cambian ${TODAS[tipo]} del pueblo.` : hasta === 'toda' ? 'Se cambia esta calle, de punta a punta.' : 'Se cambia solo el trozo que has tocado.'; atras1.disabled = !hechos;
    };
    abre('info', [cabeza(`Suelo: ${TIPOS[tipo].n.toLowerCase()}`, 'No cuesta nada', null, () => { if (v) v.marca(null); vuelve(); }), cuerpo, seg, nota, h('div', { class: 'pv-place pv-dejar' }, atras1, fuera)]); pinta4(); senala();
  }
  // Ponerle nombre a una calle. q: la que se ha tocado (js/pueblo-calles.js); vuelve: a su ficha
  function llamala(q, vuelve) {
    const r = calleDe(town(), q), v = vista(); if (!r) return; que = null; UI = null; const { P, toda, otra } = r, caja = cajaNombre(P.n, { id: 'calle', name: 'Calle', nom: EJEMPLO[P.t] }), seg = h('div', { class: 'pv-seg', role: 'group', 'aria-label': 'Qué parte se llama así' }); let entera = true;
    const elige = () => { if (v) v.marca({ vias: (entera ? toda : [P]).map((x) => x.e) }); seg.innerHTML = ''; for (const [k, n] of [[true, 'Toda la calle'], [false, 'Solo este tramo']]) { const b = h('button', { type: 'button', class: k === entera ? 'on' : '', 'aria-pressed': k === entera ? 'true' : 'false' }, n); tap(b, () => { entera = k; elige(); }, 120); seg.append(b); } };
    const pon = (n) => { n = n.trim(); const t = town(), y = calleDe(t, q); if (y && n !== P.n) { nombraCalle(t, entera ? y.toda : [y.P], n); rehaz(); if (n && !plana() && !get('puebloRotuloDicho', 0)) { set('puebloRotuloDicho', 1); toast('Lo verás en la esquina, en un rótulo de azulejo, cuando pasees por ella.', 4600); } } if (v) v.marca(null); vuelve(); };
    const ok = h('button', { class: 'btn pv-buildbtn', type: 'button' }, 'Guardar'); tap(ok, () => pon(caja.value)); const fuera = P.n ? act(I.remove, 'Sin nombre', () => pon('')) : null, misma = otra ? h('button', { class: 'btn sec small', type: 'button' }, `Es la misma que «${otra}»`) : null; if (misma) tap(misma, () => pon(otra));
    abre('info', [cabeza(`Nombre: ${TIPOS[P.t].n.toLowerCase()}`, plana() ? 'Se verá escrito a lo largo de la calle' : 'Se verá en un rótulo de azulejo, en la esquina', null, vuelve), caja, misma, toda.length > 1 ? seg : null, fuera ? h('div', { class: 'pv-place pv-dejar' }, fuera, ok) : ok]); elige();
  }
  function plaza(c) {
    const v = vista(), id = c.id; que = null; UI = null; let seguro = false;
    const rm = act(I.remove, 'Quitar', () => { if (!seguro) { seguro = true; rm.classList.add('pv-confirm'); rm.querySelector('span').textContent = `Sí, quitar (+${costeVia(c)})`; return; } const n = quitaCalle(town(), id); rehaz({ anim: true }); cierra(); toast(`Plaza quitada${n ? `, con ${casas(n)}` : ''}. Te devuelvo ${coinsTxt(costeVia(c))}.`); }, 'pv-rm');
    abre('info', [cabeza(c.n || 'Plaza', `${c.n ? 'Plaza de ' : ''}${Math.round(mide(c).area)} m²`, imagen('via:plaza'), null, `c${id}`), h('div', { class: 'pv-acts' }, act(IC.fachada, 'Cambiarla', () => arregla(id), 'pv-grow'), act(I.pen, 'Nombre', () => bautiza(id)), plana() ? null : act(I.build, 'Casas aquí', () => lasCasas()), rm)]); if (v) { v.marca({ via: c }); enfoca(v, c); }
  }
  const enfoca = (v, c) => { const X = c.p.map((q) => q[0] / 5 + N / 2), Z = c.p.map((q) => q[1] / 5 + N / 2), x = Math.min(...X), y = Math.min(...Z); v.focus({ x, y, w: Math.max(...X) - x, d: Math.max(...Z) - y }); };
  function bautiza(id) {
    const c = town().calles.find((q) => q.id === id), caja = cajaNombre(c.n || '', byId.plaza), pon = (n) => { if ((c.n || '') !== n.trim()) { cambiaCalle(town(), id, { n: n.trim() }); rehaz(); } calle(id); }, ok = h('button', { class: 'btn pv-buildbtn', type: 'button' }, 'Guardar'); tap(ok, () => pon(caja.value)); const fuera = c.n ? act(I.remove, 'Sin nombre', () => pon('')) : null;
    abre('info', [cabeza('Nombre: plaza', 'Se verá encima cuando mires de cerca o pasees', null, () => calle(id)), caja, fuera ? h('div', { class: 'pv-place pv-dejar' }, fuera, ok) : ok]);
  }
  let hoja = 'k'; // la pestaña abierta al cambiar una plaza
  function arregla(id) {
    const v = vista(), cuerpo = h('div', { class: 'pv-fachada' }), tabs = h('div', { class: 'pv-tabs', role: 'tablist' }), T = [['k', 'Suelo', SUELOS, 'losa'], ['f', 'En el centro', CENTROS, 'arbol'], ['a', 'Árboles', ARBOLES, 'naranjo'], ['m', 'Bancos y farolas', [['Con bancos y farolas', 1], ['Sin ellos', 0]], 1]]; que = null; UI = null;
    const pinta3 = () => {
      const c = town().calles.find((q) => q.id === id), [q, , L, de] = T.find((x) => x[0] === hoja), val = c[q] == null ? de : c[q], f = h('div', { class: 'pv-fichas' }); cuerpo.innerHTML = '';
      for (const [n, x] of L) { const b = h('button', { class: 'pv-ficha' + (x === val ? ' on' : ''), type: 'button', 'aria-pressed': x === val ? 'true' : 'false' }, n); tap(b, () => { cambiaCalle(town(), id, { [q]: x }); rehaz(); pinta3(); }, 120); f.append(b); }
      cuerpo.append(f, q === 'f' && mide(c).hondo < 4.5 ? h('p', { class: 'pv-small' }, 'En una plaza tan estrecha, lo del centro sale más pequeño.') : ''); [...tabs.children].forEach((b) => { const on = b.dataset.k === hoja; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
    };
    for (const [q, n] of T) { const b = h('button', { class: 'pv-tab', type: 'button', role: 'tab', 'data-k': q }, n); tap(b, () => { hoja = q; pinta3(); }, 120); tabs.append(b); }
    abre('fachada', [cabeza('Cambiar la plaza', 'No cuesta nada', null, () => calle(id)), tabs, cuerpo]); pinta3(); if (v) { v.marca(null); enfoca(v, town().calles.find((q) => q.id === id)); }
  }
  // La calle o la plaza libre que hay en un punto, en metros
  const calleEn = (w) => { const t = town(); if (!w || !t.calles) return null; const c = trazado(t).red.calleEn(w[0], w[1]); return c ? c.id : null; };
  return { iconos: IC, llave: (texto, fn) => llave(IC.rejilla, texto, false, fn), calles, casas: lasCasas, miCasa: laMia, ficha, calle, llamala, enlosa, conFirme, firmeDe, calleEn, paint, libre, lleva, suelta() { que = null; p = null; D = null; UI = null; mueve = null; undo = []; const v = vista(); if (v) { v.marca(null); v.frente(null); } }, get que() { return que; } };
}
