// Pasear por el pueblo en primera persona: la palanca, el letrero de «Tu casa» y lo que pasa al tocar un edificio o a un vecino.
// La cámara y por dónde se puede andar están en pueblo3d.js y pueblo-pie.js. La vista es la misma del pueblo, sin cargar nada más.
import { visitable } from './visitas/visitas.js';
import { h, tap, toast } from './ui.js';
import { get, set } from './store.js';
import { byId, K_ERMITA, ERMITA } from './pueblo-datos.js';
import { ponPalo, LEJOS } from './andar.js';
import { metros } from './pueblo-accesos.js';
import { dicho, SALUDO } from './gente-tarjeta.js';
import { anexo } from './anexos.js';
import { BANCO } from './visitas/pedidos.js';

const AFINA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/></svg>';
const NOTA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 17.500V6l10-2v11.500"/><circle cx="6.500" cy="17.500" r="2.500"/><circle cx="16.500" cy="15.500" r="2.500"/></svg>';
const CASA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11.500 12 5l8 6.500"/><path d="M6.500 10v9h11v-9"/><path d="M10 19v-5h4v5"/></svg>', ARRIBA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7.500 9 5l6 2.500L21 5v11.500L15 19l-6-2.500L3 19z"/><path d="M9 5v11.500M15 7.500V19"/></svg>';
const FLECHA = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`, SALA = { entrada: 'En el zaguán', sala: 'En la sala', comedor: 'En el comedor', cocina: 'En la cocina', despensa: 'En la despensa', paso: 'En el pasillo', dormitorio: 'En un dormitorio', gabinete: 'En el gabinete', alcoba: 'En una alcoba', aseo: 'En el aseo', patio: 'En el patio' };
const SITIOS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-6.500-5.600-6.500-11a6.500 6.500 0 0 1 13 0c0 5.400-6.500 11-6.500 11z"/><circle cx="12" cy="10" r="2.400"/></svg>', A_PIE = 'En primera persona';
const una = (l) => l[Math.floor(Math.random() * l.length)];
// Según la luz elegida para el pueblo; si va con la hora, según la hora
export const saludo = () => { const l = get('puebloLuz', 'auto'), x = l === 'noche' ? 22 : l === 'manana' ? 10 : l === 'tarde' || l === 'atardecer' ? 18 : new Date().getHours(); return x < 6 || x >= 21 ? 'Buenas noches' : x < 14 ? 'Buenos días' : 'Buenas tardes'; };

const con = (n, t) => (n ? `${n}: «${t}»` : t);
// Lo que contesta un vecino al tocarlo: [grabación, texto]
function contesta(p) {
  const suyo = anexo() && anexo().contesta(p); if (suyo) return suyo;
  const s = saludo(), k = SALUDO[s], nino = p && p.ficha && p.ficha.edad < 0.5;
  return una(nino ? [[k, `¡${s}!`], ['adios_v', '¡Adiós, vecina!'], ['adios_a', '¡Adiós, alcaldesa!'], ['hola', '¡Hola!']] : [[k, `¡${s}!`], [`${k}_v`, `${s}, vecina.`], [`${k}_a`, `${s}, alcaldesa.`], ['adios_a', '¡Adiós, alcaldesa!'], ['adios_v', '¡Adiós, vecina!'], k === 'noches' ? [k, `¡${s}!`] : ['paseo', '¿De paseo? ¡Buen día hace!'], ['dios', '¡Vaya usted con Dios!']]);
}

// mio(p, texto): al tocar a uno de los personajes creados por Nuria · suyo: cómo se llama el de ella
// habla(persona, grabaciones): que se oiga lo que se lee
// pide(n): si ese vecino quiere algo, lo atiende y devuelve true · en: { x, z, giro }, para seguir donde se dejó
// hacia: { q, n, falta, tope }, el sitio al que iba desde arriba: sigue sola hasta él · puede(k): si ahí se puede entrar · aSitio(): abre la lista de sitios, y el elegido vuelve por ve(q, n, tope)
// alLlegar(k): al entrar en un edificio de los que se visitan · alSitio(q): ha llegado a donde la mandaba la Agenda, que entre sola
// tarjeta: la de js/gente-tarjeta.js, para preguntar qué se pide · yo(): el personaje de Nuria (js/personajes-datos.js), para verla desde fuera
// alAcabar(hacia): al dejar el paseo, con el sitio al que iba de camino, se eligiera como se eligiera
// view: la vista del pueblo · casa: índice del edificio donde se vive (o -1) · ante: el edificio ante el que se empieza, si no es ese · titulo(txt): para la cabecera · desde: 'casa' si se sale por su puerta
// coro: { dice(x, z): lo que pone el botón estando ahí, o '' si el coro queda lejos, toca(): al pulsarlo, habla(): al tocar al coro }
export function pasear({ root, view, t, casa, desde, titulo, en = null, ante = -1, alEntrar, alAcabar, mio = null, suyo = '', pide = null, habla = null, afina = null, hacia = null, aSitio = null, puede = () => false, alLlegar = null, alSitio = null, tarjeta = null, yo = () => null, coro = null }) {
  const palo = h('div', { class: 'cs-palo', 'aria-hidden': 'true' }, h('i', {})), entra = h('button', { class: 'pv-build', type: 'button', hidden: true, html: `${CASA}<span>Entrar en casa</span>` }), sube = h('button', { class: 'pv-harvest cs-anda', type: 'button', html: `${ARRIBA}<span>Vista desde arriba</span>` });
  const letrero = h('button', { class: 'cs-letrero', type: 'button', hidden: true }), arr = h('button', { class: 'pv-harvest cs-anda', type: 'button', html: `${FLECHA('M12 19V6M6.500 11.500 12 6l5.500 5.500')}<span>Subir</span>` }), aba = h('button', { class: 'pv-harvest cs-anda', type: 'button', html: `${FLECHA('M12 5v13M6.500 12.500 12 18l5.500-5.500')}<span>Bajar</span>` }), calle = h('button', { class: 'pv-harvest cs-anda', type: 'button', html: `${FLECHA('M11 4H5v16h6M20 12H10M16.500 8.500 20 12l-3.500 3.500')}<span>Salir a la calle</span>` }), mando = h('button', { class: 'pv-harvest cs-anda', type: 'button', hidden: true }), sigue = h('button', { class: 'pv-harvest cs-anda', type: 'button', hidden: true }), bDeja = h('button', { class: 'pv-harvest cs-deja', type: 'button' }, 'Dejarlo');
  const irA = h('button', { class: 'pv-harvest cs-anda', type: 'button', hidden: !aSitio, html: `${SITIOS}<span>Ir a un sitio</span>` }), ya = h('button', { class: 'pv-harvest cs-anda', type: 'button', hidden: true, html: `${FLECHA('M5 6l6 6-6 6M12 6l6 6-6 6')}<span>Llegar ya</span>` });
  const conCoro = h('button', { class: 'pv-build', type: 'button', hidden: true }); if (coro) tap(conCoro, () => coro.toca(), 250); // junto al coro de la plaza
  const lejos = h('button', { class: 'pv-harvest cs-anda', type: 'button', hidden: true, html: LEJOS });
  const hud = h('div', { class: 'cs-hud' }, palo, h('div', { class: 'cs-hudr' }, bDeja, lejos, entra, conCoro, sigue, ya, mando, arr, aba, calle, irA, sube)); let den = null; // den: la casa a medida en la que se está
  let ahi = null; // el edificio en el que se está
  let via = ''; // la calle por la que se pasea, si tiene nombre: lo dice la cabecera
  const enCasa = (s) => { den = s && s.dentro ? s : null; const R = den && view.casa && view.casa.visita, k0 = R ? R.k : null; if (k0 !== ahi) { ahi = k0; if (k0 != null && alLlegar) alLlegar(k0); } arr.hidden = !den || den.k >= den.tope; aba.hidden = !den || den.k <= 0; calle.hidden = !den; sube.hidden = !!den; const m = (den && den.mando) || null; mando.hidden = !m; if (m && mando.textContent !== m.texto) mando.innerHTML = `${m.svg}<span>${m.texto}</span>`; irA.hidden = !!den || !aSitio; if (den) sigue.hidden = ya.hidden = true; titulo(den ? den.titulo || (den.azotea ? 'En la azotea' : SALA[den.sala] || 'Dentro de la casa') : A_PIE); via = ''; if (den && !get('puebloDentro', 0)) { set('puebloDentro', 1); toast('Arrastra para mirar y toca el suelo de otra habitación para ir a ella.', 4200); } }; let voy = false, vivo = true, raf = 0, tocado = null; // tocado: el edificio al que se va por haberlo tocado, y su camino
  const vecino = (v) => {
    if (v.coche || v.perro || v.burro) { toast(v.coche ? 'Pasa un coche. ¡Cuidado!' : v.perro ? 'Mueve el rabo y te huele la mano.' : 'El burro ni se inmuta.', 2200); return; }
    if (v.mio && mio) { const d = dicho(v.mio, { n: suyo, saludo: saludo() }); mio(v.mio, d.texto); if (habla && v.quien) habla(v.quien, d.claves); return; }
    if (v.n >= 0 && pide && pide(v.n)) { if (habla && v.quien) habla(v.quien, [SALUDO[saludo()]]); return; }
    if (v.quien && preguntaA(v.quien)) return;
    if (v.quien && v.quien.puesto && v.quien.puesto.callado) { const que = v.quien.puesto.callado; toast(`${v.nombre || 'Nazareno'}: ${que === 1 ? 'va en la procesión y no puede pararse.' : que}`, 2200); return; }
    if (v.dice) { toast(con(v.nombre, v.dice), 3200); if (habla && v.quien) habla(v.quien, [SALUDO[saludo()]]); return; }
    const [k, x] = contesta(v.quien); toast(con(v.nombre, x), 2200); if (habla && v.quien) habla(v.quien, [k]);
  };
  // ---- Pedir algo a quien atiende y lo que se hace en un asiento o en un banco. Mientras, a su personaje se le ve desde fuera (js/pueblo3d.js) ----
  let lleva = null, atras = null; // lleva: lo que está haciendo, { t, sigue: si no se acaba solo }
  const elige = (nombre, texto, L, manda) => { const f = h('div', { class: 'cs-pide' }, h('div', { class: 'pv-lights' }, ...L.map((q) => { const b = h('button', { class: 'pv-tab', type: 'button' }, q.t); tap(b, () => { tarjeta.cierra(true); manda(q); }, 160); return b; }))); tarjeta.abre({ nombre, texto, mas: f, seg: 0, cls: 'cs-pidele' }); view.viene(yo()); };
  function preguntaA(p) {
    const c = tarjeta && view.casa.nuria.carta(p); if (!c) return false; if (habla) habla(p, [SALUDO[saludo()]]);
    elige(p.nombre || 'Buenas', `${saludo()}. ${c.di}`, c.L, (q) => { lleva = { t: q.t, sigue: !!q.toma }; if (!view.pide(p, q, () => toast(con(p.nombre, una(q.dice)), 3000))) { lleva = null; toast('Ahora no hay sitio en el mostrador. Espera un poco y prueba otra vez.', 2600); } }); return true;
  }
  const usa = (s, nada) => (q) => { lleva = { t: q.t, sigue: true }; if (view.usa(s, q.f || null)) { if (q.dice) toast(una(q.dice), 2600); } else { lleva = null; toast(nada); } };
  const asiento = (s, L) => { if (!tarjeta || !L.length || !yo()) return false; elige('Un sitio libre', '¿Qué hago?', [...L, { t: 'Solo sentarme' }], usa(s, '')); return true; };
  const banco = (s) => { if (!s) { toast('El banco está ocupado.', 1800); return true; } const L = [...(yo() && tarjeta ? BANCO : []), { t: 'Solo sentarme' }], f = usa(s, 'Desde aquí no se llega a ese banco.'); if (L.length > 1) elige('Un banco libre', '¿Qué hago?', L, f); else f(L[0]); return true; };
  function toma(k) {
    olvida(); if (k === 'empieza') { root.classList.add('cs-haciendo'); bDeja.disabled = false; bDeja.textContent = lleva && lleva.sigue ? 'Dejarlo' : 'Seguir'; if (lleva) titulo(lleva.t); vigila(); if (lleva && lleva.sigue && !get('puebloUsa', 0)) { set('puebloUsa', 1); toast('Te ves desde fuera. Arrastra para dar la vuelta y toca «Dejarlo» cuando quieras.', 5200); } return; }
    if (k === 'vuelve') { bDeja.disabled = true; return; } root.classList.remove('cs-haciendo'); lleva = null; via = null; if (den) titulo(den.titulo || 'Dentro'); mira();
  }
  // El gesto «Atrás» deja lo que esté haciendo, en vez de salir del pueblo
  function olvida() { const w = atras; atras = null; if (w) w.destroy(); }
  function vigila() { if (!window.CloseWatcher) return; try { const w = new CloseWatcher(); w.onclose = () => { if (atras !== w) return; atras = null; view.deja(); }; atras = w; } catch (x) { atras = null; } }
  const ok = view.andar({ k: ante !== -1 ? ante : casa, en, desde, cuadro: () => mira(), zoom: (z) => { const no = z < 1.15; if (lejos.hidden !== no) lejos.hidden = no; }, vecino, coro: () => !!coro && !!coro.dice(e().x, e().z) && coro.habla(), asiento, banco, toma, suya: (k) => k === casa, casa: enCasa, edificio: (k) => { tocado = { k, r: null }; const o = k === K_ERMITA ? { ...t.ermita, b: ERMITA } : t.objs[k]; voy = k === casa; if (o && k !== casa && (o.L || visitable(o) || o.b === 'futbol')) toast(o.L ? 'Está abierta. Puedes pasar.' : `${o.n || byId[o.b].name}. Puedes pasar.`, 1800); else if (o) toast(k === casa ? 'Tu casa.' : o.n ? `${o.n} · ${byId[o.b].name}` : byId[o.b].name, 1800); } });
  if (!ok) { toast('Todavía no hay calles por las que pasear.'); return null; }
  const aj = afina && h('button', { class: 'pv-tool cs-afina', type: 'button', 'aria-label': 'Calidad de los gráficos', html: AFINA }); if (aj) { tap(aj, afina); root.append(aj); }
  root.classList.add('pv-pie'); root.append(letrero, hud); ponPalo(palo, () => view.pie && view.pie.paseo, () => { voy = false; }); titulo(A_PIE); enCasa(null); tap(arr, () => view.planta(den.k + 1), 200); tap(aba, () => view.planta(den.k - 1), 200); tap(calle, () => view.salir(), 200); tap(lejos, () => view.pie.paseo.acerca(), 200); tap(mando, () => { if (!den || !den.mando) return; if (!den.mando.pide) { den.mando.hace(); return; } const q = e(), p = view.casa.nuria.aMano(q.x, q.z); if (p) preguntaA(p); }, 250); tap(bDeja, () => view.deja(), 200);
  const e = () => view.pie.paseo.e;
  function mira() { if (!raf) raf = requestAnimationFrame(() => { raf = 0; pinta(); }); } // sin volver a pedirlo: andando se pide en cada cuadro, y no llegaría a pintarse nunca
  const reloj = coro ? setInterval(mira, 5000) : 0; // parada junto al coro, por si da la hora del concierto
  let pasos = 0; function pinta() {
    if (!vivo || !view.pie) return; if (tocado) { const R = e().ruta; if (!tocado.r) tocado.r = R; else if (R !== tocado.r) tocado = null; } if (!den) camino(); if (coro) { const q = den ? null : coro.dice(e().x, e().z); if (q && conCoro.textContent !== q) conCoro.innerHTML = `${NOTA}<span>${q}</span>`; conCoro.hidden = !q; } if (casa < 0) return; if (den) { letrero.hidden = entra.hidden = true; return; } const q = view.letrero(casa); if (!q) return; const cerca = q.d < 0.24; entra.hidden = !cerca; const W = root.clientWidth, H = root.clientHeight, ver = q.de && !cerca && q.x > -40 && q.x < W + 40 && q.y > -200;
    letrero.hidden = !ver; if (ver) { const m = Math.max(1, Math.round(q.d * 10)); if (m !== pasos) { pasos = m; letrero.innerHTML = `Tu casa<small>${m} m</small>`; } const w = letrero.offsetWidth; letrero.style.transform = `translate(${Math.round(Math.max(8, Math.min(W - w - 8, q.x - w / 2)))}px,${Math.round(Math.max(84, Math.min(H - 240, q.y - 46)))}px)`; }
    if (voy && e().frenado) voy = false; if (voy && q.d < 0.1 && !e().ruta) { voy = false; alEntrar(); }
  }
  // ---- De camino al sitio elegido desde arriba. Si toca o usa la palanca, se queda donde esté y un botón la vuelve a llevar ----
  let ruta = null, fin = null, puerta = null; const yendo = () => !!ruta && e().ruta === ruta, A = (p) => Math.hypot(p[0] - e().x, p[1] - e().z);
  const boton = (svg, t) => { if (sigue.textContent !== t) sigue.innerHTML = `${svg}<span>${t}</span>`; sigue.hidden = false; };
  function camina() { const r = view.camina(hacia.q); if (!r) { toast('Desde aquí no hay paso. Prueba por otra calle.'); return; } ruta = r.ruta; fin = r.fin; hacia.falta = r.falta; if (!ruta) llega(); mira(); }
  function llega() { const { q, n, falta, tope = 4 } = hacia; hacia = null; titulo(A_PIE); if (q.entra && falta <= tope && alSitio && alSitio(q)) return; toast(falta > tope ? 'Más cerca no se puede llegar.' : n ? `Has llegado a ${n}.` : 'Has llegado.', 2400); if (falta <= tope && puede(q.k)) puerta = q.k; }
  function camino() {
    if (hacia && yendo()) { let m = 0, p = [e().x, e().z]; for (const q of ruta) { m += Math.hypot(q[0] - p[0], q[1] - p[1]); p = q; } m = Math.max(1, Math.round(m * 10)); titulo(hacia.n ? `${metros(m)} · ${hacia.n}` : `Faltan ${metros(m)}`); via = null; sigue.hidden = true; ya.hidden = m < 15; return; }
    ya.hidden = true;
    if (hacia && ruta) { ruta = null; if (A(fin) < 0.12) llega(); else titulo(A_PIE); via = ''; }
    const n = view.calle || ''; if (n !== via) { via = n; titulo(n || A_PIE); }
    if (puerta != null && A(fin) > 0.5) puerta = null; if (hacia) boton(FLECHA('M5 12h13M12.500 6 18.500 12l-6 6'), 'Seguir el camino'); else if (puerta != null) boton(CASA, 'Entrar'); else sigue.hidden = true;
  }
  tap(sigue, () => { if (hacia) camina(); else if (puerta != null) { const k = puerta; puerta = null; sigue.hidden = true; view.entrar(k); } }, 200);
  tap(letrero, () => { const q = view.letrero(casa); if (q && view.pie.paseo.ve(q.p.x, q.p.z, q.p.giro)) voy = true; else toast('Desde aquí no hay paso. Prueba por otra calle.'); }); tap(entra, () => alEntrar()); tap(ya, () => { if (hacia && yendo() && view.salta()) mira(); }, 300); if (aSitio) tap(irA, () => aSitio(), 250);
  // Arriba sigue hacia donde iba: el sitio elegido o, si solo ha tocado el suelo o un edificio, hasta allí. A unos pasos, ya está
  const destino = () => { const R = e().ruta; if (hacia && yendo()) return hacia; if (den || !R || !R.length) return null; const u = R[R.length - 1], k = tocado && (!tocado.r || tocado.r === R) ? tocado.k : null; if (k == null && Math.hypot(u[0] - e().x, u[1] - e().z) < 0.6) return null; return { q: k != null ? { k } : { p: [u[0] * 10, u[1] * 10] } }; };
  const fuera = () => { if (!vivo) return; const de = destino(); vivo = false; olvida(); root.classList.remove('cs-haciendo'); cancelAnimationFrame(raf); clearInterval(reloj); view.andar(null, de ? 26 : 11); hud.remove(); letrero.remove(); if (aj) aj.remove(); root.classList.remove('pv-pie'); alAcabar(de); }; tap(sube, fuera);
  if (hacia) camina(); mira(); if (!get('puebloPaseo', 0)) { set('puebloPaseo', 1); toast('Arrastra para mirar alrededor y separa dos dedos para acercar lo que miras. Toca el suelo para ir hasta allí y toca otra vez para pararte, o usa la palanca.', 6800); }
  return { fuera, deja: () => view.desdeFuera && (view.deja(), true), ve(q, n, tope = 4) { hacia = { q, n, falta: 0, tope }; ruta = fin = puerta = null; voy = false; camina(); }, cierra() { vivo = false; olvida(); cancelAnimationFrame(raf); } };
}
