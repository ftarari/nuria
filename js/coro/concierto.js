// El concierto del coro en la plaza: se escucha desde enfrente o se canta desde el sitio de Nuria, con la letra iluminándose. Canta lo que haya en el
// programa (js/coro/programa.js): las partituras de la Sala de música, las grabaciones que ella cargue, como si las cantara (js/coro/suyas.js), y los villancicos de la app (js/coro/partitura.js).
// Va encima del pueblo (js/pueblo.js), que presta la cámara (js/coro/palco.js) y el compás de quien dirige; sin 3D funciona igual, sin la plaza.
import { h, tap, toast, ICON, openSheet, hideSheet } from '../ui.js';
import { get, set } from '../store.js';
import { screen, siNoAnda, SIN_SONIDO, soundOn } from '../sonido.js';
import { dejaOir, seOye } from '../ambiente-volumen.js';
import { mando, enVela, aplauso } from '../karaoke/canta.js';
import { pasan } from '../union/avisos.js';
import * as Almacen from '../piano/almacen.js';
import { partitura } from './partitura.js';
import { crearCanto } from './canto.js';
import * as Suyas from './suyas.js';
import * as Prog from './programa.js';
import { fase } from './ronda.js';
import { LARGO, NOMBRE } from './encargo.js';

const I = (d, mas = 'fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"') => `<svg viewBox="0 0 24 24" aria-hidden="true" ${mas}>${d}</svg>`, LLENO = 'fill="currentColor"';
const G = {
  play: I('<path d="M8 5.2v13.6a1 1 0 0 0 1.5.86l11-6.8a1 1 0 0 0 0-1.72l-11-6.8A1 1 0 0 0 8 5.2z"/>', LLENO), sig: I('<path d="M5 5.6v12.8a.9.9 0 0 0 1.4.75L16 12.7V18h2.6V6H16v5.3L6.4 4.85A.9.9 0 0 0 5 5.6z"/>', LLENO), ant: I('<path d="M19 5.6v12.8a.9.9 0 0 1-1.4.75L8 12.700V18H5.400V6H8v5.300l9.6-6.450a.9.9 0 0 1 1.4.750z"/>', LLENO),
  programa: I('<path d="M4 6.5h11M4 12h11M4 17.500h6M18 17V9l3 1.5"/><circle cx="16.2" cy="17" r="1.9"/>'), mandos: I('<path d="M4 8h9M19 8h1M4 16h2M12 16h8"/><circle cx="16" cy="8" r="2.6"/><circle cx="9" cy="16" r="2.6"/>'),
  nota: I('<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>'), graba: I('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.500V21"/>'), hoja: I('<path d="M6 3h9l4 4v14H6z"/><path d="M9.5 16.500V11l5-1v5.5"/><circle cx="8.7" cy="16.5" r="1"/><circle cx="13.7" cy="15.5" r="1"/>'),
  mas: I('<path d="M12 5v14M5 12h14"/>', 'fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"'), puntos: I('<circle cx="5.5" cy="12" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="18.5" cy="12" r="1.9"/>', LLENO),
  asa: I('<path d="M5 8h14M5 12h14M5 16h14"/>'), menos: I('<path d="M6 6l12 12M18 6L6 18"/>'), orden: I('<path d="M8 5v13.500M4.500 15L8 18.500l3.500-3.500M16 19V5.500M12.500 9L16 5.500 19.500 9"/>'),
  frente: I('<path d="M2.5 12.500C5 8.2 8.3 6 12 6s7 2.2 9.5 6.500C19 16.8 15.7 19 12 19s-7-2.2-9.5-6.500z"/><circle cx="12" cy="12.5" r="3"/>'), sitio: I('<circle cx="12" cy="7.5" r="3.5"/><path d="M5 20c.6-4.5 3.3-7 7-7s6.4 2.5 7 7"/>'), lapiz: I('<path d="M4 20l1-4.500L16 4.500l3.5 3.500L8.5 19z"/><path d="M13.5 7l3.5 3.5"/>'),
};
const min = (s) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;
// escucha y canta: cuánto se destaca la voz de Nuria en cada caso · banda: los instrumentos
const DE_SERIE = { escucha: 0, canta: 0.5, banda: 0.6 }, prefs = () => ({ ...DE_SERIE, ...get('concierto', {}) }), recuerda = (x) => set('concierto', { ...prefs(), ...x });
const { clave } = Prog;
const CUANTO = (x) => (x < 0.04 ? 'como las demás' : x < 0.35 ? 'un poco' : x < 0.7 ? 'bastante' : x < 0.97 ? 'mucho' : 'casi sola');

// raiz: donde se pone · vista(): el pueblo, con palco() si es en 3D · ronda: la de js/coro/ronda.js, que se calla mientras tanto, o null
// cantando: true, desde el sitio de Nuria; false, desde enfrente, y su personaje (ella: cómo se llama) entra solo a cantar · nombre(): cómo se llama el coro · bautiza(n): se lo cambia · alCerrar()
export function abreConcierto({ raiz, vista, ronda = null, cantando = false, ella = '', nombre, bautiza, alCerrar = () => {} }) {
  let vivo = true, canto = null, pieza = null, cola = [], hueco = 0, turno = 0, cargando = false, aplauden = 0, luego = 0, raf = 0, arrastra = false, sentada = false, k = -2, seg = -1, fin = false;
  // Hasta que su personaje no llega a su sitio no se empieza. Si algo lo entretiene, a los nueve segundos se empieza igual
  let entra = null, ocupa = () => {}; const v3 = vista(), abierto = v3 && v3.palco && v3.palco('frente', cantando ? null : () => ocupa()), en3D = !!abierto, oia = seOye();
  if (abierto === 'entra') { entra = new Promise((ok) => { const T = setTimeout(ok, 9000); ocupa = () => { clearTimeout(T); setTimeout(ok, 500); }; }); entra.then(() => { entra = null; if (vivo && cargando) estado(); }); }
  const boton = (cls, et, html, fn, gap = 200) => tap(h('button', { class: cls, type: 'button', 'aria-label': et, title: et, html }), fn, gap);

  // ---------- lo que se ve ----------
  const tit = h('b', {}), sub = h('small', {}), ahora = h('p', { class: 'co-ahora' }), despues = h('p', { class: 'co-despues' }), letra = h('div', { class: 'co-letra' }, ahora, despues);
  const barra = h('input', { type: 'range', min: 0, max: 1000, step: 1, value: 0, 'aria-label': 'Por dónde va' }), va = h('span', {}, '0:00'), total = h('span', {}, '0:00');
  const play = boton('co-b co-gran', 'Empezar', G.play, () => (canto && canto.suena() ? pausa() : sigue())), bAnt = boton('co-b', 'Anterior', G.ant, () => (canto && canto.ahora() * canto.seg > 4 ? (canto.salta(0), pinta(true)) : mueve(-1))), bSig = boton('co-b', 'Siguiente', G.sig, () => mueve(1));
  const desde = ['frente', 'sitio'].map((x) => { const b = h('button', { type: 'button', 'aria-pressed': 'false', html: `${G[x]}<span>${x === 'sitio' ? 'En mi sitio' : 'Enfrente'}</span>` }); return tap(b, () => coloca(x === 'sitio'), 250); });
  const pie = h('div', { class: 'co-pie' }, letra, h('div', { class: 'co-barra' }, va, barra, total), h('div', { class: 'co-mandos' }, h('div', { class: 'co-desde', role: 'group', 'aria-label': 'Desde dónde' }, ...desde), h('div', { class: 'co-tres' }, bAnt, play, bSig)));
  const telon = h('div', { class: 'co-telon', 'aria-hidden': 'true' });
  const el = h('section', { class: 'co' + (en3D ? '' : ' co-llano'), 'aria-label': 'Concierto del coro' }, telon, en3D ? null : h('div', { class: 'co-elena', 'aria-hidden': 'true' }), h('div', { class: 'co-alto' }, boton('co-b co-x', 'Salir del concierto', ICON.close, cierra), h('div', { class: 'co-tit', 'aria-live': 'polite' }, tit, sub), boton('co-b', 'Programa', G.programa, () => programa()), boton('co-b', 'A tu gusto', G.mandos, opciones)), pie);
  raiz.append(el); raiz.classList.add('pv-concierto'); const altura = new ResizeObserver(() => { const v = vista(); if (v && v.setInset) v.setInset(Math.max(0, pie.offsetHeight - 30)); }); altura.observe(pie); // la cámara encuadra al coro en lo que queda libre
  barra.addEventListener('input', () => { arrastra = true; pinta(true); }); barra.addEventListener('change', () => { arrastra = false; if (canto) { quitaAplauso(); canto.salta((barra.value / 1000) * canto.largo); pinta(true); } });

  // ---------- desde dónde ----------
  function coloca(si, ya = false) {
    const v = vista(), q = !!si; if (q === sentada && !ya) return;
    const pon = () => { let vale = true; if (en3D) { vale = v.palco(q ? 'sitio' : 'frente'); if (!vale) v.palco('frente'); } sentada = q; el.classList.toggle('canta', q); desde.forEach((b, i) => { const on = !!i === q; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); if (canto) canto.destaca(prefs()[q ? 'canta' : 'escucha']); if (!vale) toast('Cuando tengas tu personaje, este será su sitio. Se crea en «Personajes».', 4500); };
    if (ya || !en3D) { pon(); return; } telon.classList.add('baja'); setTimeout(() => { if (!vivo) return; pon(); let n = 0; const sube = () => { if (q && v.enPalco && !v.dirige && n++ < 25) setTimeout(sube, 100); else telon.classList.remove('baja'); }; setTimeout(sube, 90); }, 260); // desde el sitio, la directora está a dos pasos: se espera un poco a que esté lista
  }

  // ---------- lo que suena ----------
  const quitaAplauso = () => { clearTimeout(luego); aplauden = 0; fin = false; el.classList.remove('fin'); };
  async function pon(p) {
    const yo = ++turno; quitaAplauso(); if (canto) { canto.suelta(); canto = null; } pieza = p; tit.textContent = p.titulo; sub.textContent = p.de || nombre(); cargando = true; k = -2; barra.value = 0; escribe(null); estado();
    try {
      const f = prefs(), solo = f.banda < 0.02, o = { destaca: f[sentada ? 'canta' : 'escucha'], banda: solo ? null : f.banda };
      const c = p.clase === 'g' ? Suyas.crearGrabacion(p.id) : crearCanto(p.clase === 'v' ? partitura(p.id, solo) : await Suyas.dePartitura(p.id), o);
      if (yo !== turno || !vivo) { c.suelta(); return; } canto = c; c.alFin(acaba); await c.carga(); if (entra) await entra; if (yo !== turno || !vivo) { c.suelta(); return; }
      cargando = false; c.destaca(prefs()[sentada ? 'canta' : 'escucha']); sigue();
    } catch (e) { if (yo !== turno || !vivo) return; console.warn('concierto', e); cargando = false; if (canto) canto.suelta(); canto = null; estado(); toast(p.clase === 'g' ? 'Esta grabación no se ha podido abrir.' : navigator.onLine === false ? 'La primera vez hace falta conexión para traer las voces.' : 'No se ha podido preparar. Prueba otra vez en un momento.', 4200); }
  }
  function sigue() {
    if (cargando) return; if (!pieza) { if (cola.length) pon(cola[0]); else programa(true); return; } if (!canto) { pon(pieza); return; } if (fin) { quitaAplauso(); canto.salta(0); }
    canto.toca(); enVela(true); estado(); if (!soundOn()) toast('El sonido está apagado. Se enciende en Ajustes.', 3500); else siNoAnda(() => { if (vivo && canto && canto.suena() && pieza.clase !== 'g') toast(SIN_SONIDO, 6000); });
  }
  function pausa() { clearTimeout(luego); aplauden = 0; if (canto) canto.para(); enVela(false); estado(); }
  // Al acabar, aplausos, y después la siguiente
  function acaba() {
    if (!vivo) return; aplauden = 1; estado(); escribe(null); aplauso(); const i = donde(), sig = cola[i < 0 ? hueco : i + 1]; barra.value = 1000; barra.style.setProperty('--v', '100%');
    if (sig) { ahora.textContent = '¡Bravo!'; despues.textContent = `Ahora viene «${sig.titulo}»`; luego = setTimeout(() => { if (vivo) pon(sig); }, 5600); }
    else { ahora.textContent = '¡Bravo!'; despues.textContent = cola.length > 1 ? 'Era la última del programa' : ''; fin = true; el.classList.add('fin'); enVela(false); luego = setTimeout(() => { aplauden = 0; }, 5600); }
  }
  function mueve(d) { const i = donde(), n = cola[((i < 0 ? hueco - (d > 0 ? 1 : 0) : i) + d + cola.length) % cola.length]; if (n) pon(n); }
  // Por dónde va del programa; -1 si se ha quitado lo que suena, y entonces hueco es el puesto que tenía
  const donde = () => (pieza ? cola.findIndex((x) => clave(x) === clave(pieza)) : -1);
  function ponCola(l) { const i = donde(), quedan = new Set(l.map(clave)); if (i >= 0) hueco = cola.slice(0, i).filter((x) => quedan.has(clave(x))).length; cola = l; }
  // Al cerrar el programa: si se ha quitado lo que sonaba, sigue con lo que venía detrás
  async function alDia() { const l = (await Prog.programa()).dentro; if (!vivo || hoja) return; ponCola(l); if (!l.length) vacio(); else if (!pieza || donde() < 0) pon(l[hueco] || l[0]); }
  function vacio() { ++turno; quitaAplauso(); if (canto) canto.suelta(); canto = null; pieza = null; cargando = false; enVela(false); tit.textContent = nombre(); sub.textContent = ''; escribe(null); estado(); ahora.textContent = 'No hay nada en el programa'; despues.textContent = 'Elige qué canta el coro'; barra.value = 0; barra.style.setProperty('--v', '0%'); va.textContent = total.textContent = min(0); }
  function estado() { const s = !!canto && canto.suena() && !cargando; play.innerHTML = s ? ICON.pause : G.play; play.setAttribute('aria-label', s ? 'Pausa' : 'Empezar'); play.classList.toggle('carga', cargando); if (cargando) { ahora.textContent = entra ? `${ella || 'Tu personaje'} va a su sitio…` : ''; despues.textContent = entra ? 'Empieza el concierto' : pieza && pieza.clase === 'g' ? 'Abriendo la grabación…' : 'Afinando las voces…'; } }

  // ---------- la letra ----------
  function escribe(v, sig = null) {
    ahora.replaceChildren(); if (v) { let p = null; v.els = v.sil.map((s) => { if (!p) ahora.append((p = h('span', { class: 'co-p' }))); const acaba = /\s$/.test(s.txt), e = h('span', { class: 'co-s' }, s.txt.trimEnd()); p.append(e); if (acaba) { ahora.append(' '); p = null; } return e; }); }
    despues.textContent = sig ? sig.texto : '';
  }
  function pinta(salto = false) {
    if (!canto || cargando) return; const V = canto.P.versos, p = arrastra ? (barra.value / 1000) * canto.largo : canto.ahora(), an = 1 / canto.seg; let n = -1;
    if (V.length) { while (n < V.length - 1 && p >= Math.max(n < 0 ? 0 : V[n].t + V[n].d - 1e-6, V[n + 1].t - an)) n++; if (n >= 0 && n < V.length - 1 && p > V[n].t + V[n].d + 1.2 * an) n = n + 0.5; } // con medio, tocan solos los instrumentos
    if ((n !== k || salto) && !aplauden) { k = n; if (Number.isInteger(n) && n >= 0) escribe(V[n], V[n + 1]); else { escribe(null, V[Math.ceil(n)]); ahora.textContent = V.length ? '♪' : ''; if (!V.length) despues.textContent = pieza.clase === 'g' ? 'Suena tu grabación' : 'Esta partitura no lleva letra'; } }
    if (Number.isInteger(k) && k >= 0 && V[k] && V[k].els) V[k].sil.forEach((s, i) => { const q = Math.round(Math.max(0, Math.min(1, (p - s.t) / s.d)) * 100), e = V[k].els[i]; if (e.q !== q) { e.q = q; e.style.setProperty('--p', q + '%'); } });
    if (!arrastra) barra.value = Math.round((p / (canto.largo || 1)) * 1000); barra.style.setProperty('--v', barra.value / 10 + '%'); const s = Math.floor(p * canto.seg); if (s !== seg || salto) { seg = s; va.textContent = min(s); total.textContent = min(canto.largo * canto.seg); }
  }
  let cuando = 0; function cuadro(T) { raf = requestAnimationFrame(cuadro); if (T - cuando < 30) return; cuando = T; const s = !!canto && canto.suena(); if (s) pinta(); if (s !== cuadro.s) { cuadro.s = s; if (!cargando) estado(); } }

  // ---------- el programa ----------
  let hoja = null;
  // cambiar: se abre para quitar, poner y ordenar
  async function programa(cambiar = false) {
    let dentro = null; const atras = () => { if (dentro) abre(null); else hideSheet(); }; // dentro: lo que se ha abierto desde la lista
    const cuerpo = h('div', { class: 'pb-cuerpo' }), cab = h('h2', { class: 'pb-t' }), x = boton('pb-redondo pb-cierra', 'Cerrar', ICON.close, atras); x.dataset.back = '1'; hoja = h('div', { class: 'pb-panel co-panel', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Programa del concierto' }, h('header', { class: 'pb-cab' }, cab, x), cuerpo);
    const yo = hoja, lista = (l) => h('div', { class: 'pb-lista', role: 'list' }, ...l), nota = (t) => h('p', { class: 'pb-nota' }, t), titulo = (t) => h('h3', { class: 'pb-h' }, t), accion = (t, ic, fn, oro = false) => tap(h('button', { class: 'pb-b' + (oro ? ' pb-oro' : ''), type: 'button' }, h('i', { html: ic }), h('span', {}, t)), fn, 300), enlace = (t, fn) => tap(h('button', { class: 'pb-enlace', type: 'button' }, t), fn, 300);
    const on = (p) => !!pieza && clave(pieza) === clave(p), letrero = (p) => h('span', { class: 'pb-ct' }, h('b', {}, p.titulo), h('small', {}, [p.de, p.dur ? min(p.dur) : ''].filter(Boolean).join(' · ')));
    const fila = (p) => { const b = h('button', { class: 'pb-poner', type: 'button', 'aria-current': on(p) ? 'true' : null }, h('i', { class: 'pb-ic', html: G[{ v: 'nota', p: 'hoja', g: 'graba' }[p.clase]] }), letrero(p)); tap(b, () => { hideSheet(); pon(p); }, 250); return h('div', { class: 'pb-fila' + (on(p) ? ' on' : ''), role: 'listitem' }, b, p.clase === 'g' ? boton('pb-redondo pb-mas', `Más de «${p.titulo}»`, G.puntos, () => abre('una', () => una(p))) : null); };
    const no = () => toast('No se ha podido guardar en este dispositivo.', 3200);
    function abre(d, fn = rehaz) { dentro = d; cab.textContent = d === 'cambia' ? 'Quitar y ordenar' : 'Programa'; cuerpo.scrollTop = 0; fn(); }
    async function rehaz() {
      const { dentro: L, fuera: F } = await Prog.programa(), O = await Suyas.otras().catch(() => []); if (!vivo || hoja !== yo || dentro) return; ponCola(L); const y = cuerpo.scrollTop, suyas = [...L, ...F].filter((p) => p.suya), hojas = [...L, ...F].some((p) => p.clase === 'p');
      cuerpo.replaceChildren(...[L.length ? null : nota('No hay nada en el programa. Vuelve a poner lo que quieras, o añade algo tuyo.'),
        h('div', { class: 'pb-botones' }, accion(L.length ? 'Quitar y ordenar' : 'Volver a poner', G.orden, () => abre('cambia', cambia), !L.length)), L.length ? lista(L.map(fila)) : null,
        L.length && F.length ? nota(`Fuera del programa ${F.length === 1 ? 'hay una' : `hay ${F.length}`}. Se vuelven a poner desde «Quitar y ordenar».`) : null,
        titulo('Añadir lo tuyo'), suyas.some((p) => p.clase === 'g') ? null : nota('Carga, por ejemplo, las grabaciones de tu coro: sonarán en la plaza y el coro del pueblo hará como que las canta.'),
        Suyas.caben() ? h('div', { class: 'pb-botones' }, accion('Añadir grabaciones', G.mas, anade, true), O.length ? accion('Elegir del piano bar', G.nota, () => abre('piano', delPiano)) : null) : nota('Este dispositivo no deja guardar canciones. Suele pasar en las ventanas privadas del navegador.'),
        suyas.some((p) => p.clase === 'g') ? nota(pasan() ? 'Las grabaciones pasan a tus otros dispositivos, cifradas. No se publican en ningún sitio.' : 'Las grabaciones se quedan en este dispositivo: no se mandan a ningún sitio.') : null,
        nota(hojas ? 'Las partituras que añadas en la Sala de música saldrán aquí, y el coro las cantará.' : 'Este dispositivo no puede abrir partituras.')].filter(Boolean)); cuerpo.scrollTop = y;
    }
    // Lo que se canta, con un asa para cambiarlo de sitio, y debajo lo quitado
    async function cambia() {
      const { dentro: L, fuera: F } = await Prog.programa(); if (!vivo || hoja !== yo || dentro !== 'cambia') return; ponCola(L); const y = cuerpo.scrollTop, app = L.filter((p) => !p.suya), haz = (f, ...x) => { f(...x); cambia(); };
      const una = (p, ...m) => h('div', { class: 'pb-fila co-cambia' + (on(p) ? ' on' : ''), role: 'listitem' }, ...m), filas = L.map((p, i) => {
        const asa = h('button', { class: 'pb-redondo co-asa', type: 'button', 'aria-label': `Mover «${p.titulo}»: arrástrala, o usa las flechas arriba y abajo`, html: G.asa }), f = una(p, asa, letrero(p), boton('pb-redondo pb-mas', `Quitar «${p.titulo}»`, G.menos, () => haz(Prog.quita, [p]), 60));
        asa.addEventListener('keydown', (e) => { const j = i + { ArrowUp: -1, ArrowDown: 1 }[e.key]; if (!(j >= 0 && j < L.length)) return; e.preventDefault(); a(i, j).then(() => { const q = cuerpo.querySelectorAll('.co-asa')[j]; if (q) q.focus(); }); }); arrastra(asa, f, i); return f;
      }), caja = lista(filas), a = async (i, j) => { const l = L.slice(); l.splice(j, 0, ...l.splice(i, 1)); await Prog.ordena(l); await cambia(); };
      // Se lleva la fila detrás del dedo, las demás le hacen sitio y, cerca de un borde, la lista corre sola
      function arrastra(asa, f, i) {
        asa.addEventListener('pointerdown', (e) => {
          if (e.button || filas.length < 2) return; e.preventDefault(); asa.setPointerCapture(e.pointerId); f.classList.add('co-va'); caja.classList.add('co-moviendo');
          const R = filas.map((x) => x.offsetTop + x.offsetHeight / 2), alto = f.offsetHeight + 2, y0 = e.clientY + cuerpo.scrollTop; let Y = e.clientY, j = i, marco = 0;
          const pinta = () => { const d = Math.max(R[0] - R[i] - 20, Math.min(R[R.length - 1] - R[i] + 20, Y + cuerpo.scrollTop - y0)), c = R[i] + d; j = R.filter((r, k) => (k < i ? r < c : k > i && r <= c)).length; f.style.transform = `translateY(${d}px)`; filas.forEach((x, k) => { if (x !== f) x.style.transform = k > i && k <= j ? `translateY(${-alto}px)` : k < i && k >= j ? `translateY(${alto}px)` : ''; }); };
          const corre = () => { marco = requestAnimationFrame(corre); const r = cuerpo.getBoundingClientRect(), v = Y < r.top + 60 ? Y - r.top - 60 : Y > r.bottom - 60 ? Y - r.bottom + 60 : 0; if (v) { cuerpo.scrollTop += Math.max(-14, Math.min(14, v / 4)); pinta(); } };
          const mueve = (q) => { Y = q.clientY; pinta(); }, deja = (q) => { cancelAnimationFrame(marco); asa.removeEventListener('pointermove', mueve); asa.removeEventListener('pointerup', deja); asa.removeEventListener('pointercancel', deja); filas.forEach((x) => { x.style.transform = ''; }); f.classList.remove('co-va'); caja.classList.remove('co-moviendo'); if (q.type === 'pointerup' && j !== i) { caja.insertBefore(f, filas[j > i ? j + 1 : j] || null); a(i, j); } };
          asa.addEventListener('pointermove', mueve); asa.addEventListener('pointerup', deja); asa.addEventListener('pointercancel', deja); marco = requestAnimationFrame(corre);
        });
      }
      cuerpo.replaceChildren(...[L.length ? nota('Lo de arriba es lo primero que canta. Arrastra por las rayas para cambiar el orden.') : nota('No hay nada en el programa: el coro no cantará hasta que pongas algo.'),
        h('div', { class: 'pb-pie' }, app.length > 1 ? enlace('Quitar todo lo de la app', () => haz(Prog.quita, app)) : null, Prog.cambiado() ? enlace('Volver al orden de siempre', () => haz(Prog.comoAlPrincipio)) : null), L.length ? caja : null,
        F.length ? titulo('Fuera del programa') : null, F.length ? lista(F.map((p) => una(p, h('i', { class: 'pb-ic', html: G[{ v: 'nota', p: 'hoja', g: 'graba' }[p.clase]] }), letrero(p), boton('pb-redondo pb-mas', `Volver a poner «${p.titulo}»`, G.mas, () => haz(Prog.devuelve, [p]), 60)))) : null,
        F.length > 1 ? h('div', { class: 'pb-pie' }, enlace('Volver a ponerlo todo', () => haz(Prog.devuelve, F))) : null, h('div', { class: 'pb-botones' }, accion('Listo', ICON.check, atras, true))].filter(Boolean)); cuerpo.scrollTop = y;
    }
    async function anade() {
      let r = null; try { r = await Suyas.anade(); } catch (e) { no(); return; } if (!r || !vivo) return; const n = r.nuevas.length + r.repetidas.length, mal = r.malas || []; Prog.devuelve([...r.nuevas, ...r.repetidas].map((id) => ({ clase: 'g', id })));
      toast([n ? (n === 1 ? 'Añadida al concierto.' : `${n} añadidas al concierto.`) : '', mal.length ? `${mal.length === 1 ? 'Una no se ha podido añadir' : `${mal.length} no se han podido añadir`}${mal[0] && mal[0][1] ? `: ${mal[0][1]}` : ''}.` : '', r.llena ? 'No queda sitio en este dispositivo.' : ''].filter(Boolean).join(' '), 4200); if (hoja === yo) rehaz();
    }
    async function delPiano() {
      cab.textContent = 'Del piano bar'; const O = await Suyas.otras(); if (hoja !== yo) return; cuerpo.replaceChildren(nota('Toca las que quieras que cante el coro.'), lista(O.map((p) => { const b = h('button', { class: 'pb-poner', type: 'button', 'aria-pressed': 'false' }, h('i', { class: 'pb-ic', html: G.graba }), letrero(p), h('i', { class: 'co-ok', html: ICON.check || G.mas })); let si = false; tap(b, async () => { si = !si; b.setAttribute('aria-pressed', si); b.classList.toggle('on', si); if (si) Prog.devuelve([{ clase: 'g', id: p.id }]); try { await Suyas.apunta([p.id], si); } catch (e) { no(); } }, 200); return h('div', { class: 'pb-fila' }, b); })), h('div', { class: 'pb-botones' }, accion('Listo', G.nota, atras, true)));
    }
    function una(p) {
      cab.textContent = 'Grabación'; const caja = h('input', { class: 'pb-escribe', type: 'text', value: p.titulo, maxlength: 60, 'aria-label': 'Nombre de la grabación', autocomplete: 'off', enterkeyhint: 'done' });
      cuerpo.replaceChildren(h('label', { class: 'pb-et' }, 'Nombre', caja), h('div', { class: 'pb-botones' }, accion('Guardar', G.lapiz, () => { if (caja.value.trim()) Almacen.nombra(p.id, { titulo: caja.value, autor: p.de }).then(atras, no); }, true)), h('div', { class: 'pb-botones' }, accion('Quitar del programa', ICON.close, () => { Prog.quita([p]); atras(); })), nota('Se puede volver a poner cuando quieras. Para borrarla del todo, búscala en «Tuyas», en la música del piano bar.'));
    }
    const dejo = Suyas.alCambiar(() => { if (hoja === yo && !dentro) rehaz(); }); const sh = openSheet(hoja, { modal: true }), mira = new MutationObserver(() => { if (!yo.isConnected) { mira.disconnect(); dejo(); if (hoja === yo) hoja = null; if (vivo) alDia(); } }); mira.observe(sh, { childList: true }); if (cambiar) abre('cambia', cambia); else abre(null);
  }

  // ---------- a tu gusto ----------
  function opciones() {
    const q = sentada ? 'canta' : 'escucha', caja = h('input', { class: 'pv-name', type: 'text', value: nombre() === NOMBRE ? '' : nombre(), maxlength: LARGO, placeholder: NOMBRE, 'aria-label': 'Cómo se llama el coro', autocomplete: 'off', autocapitalize: 'words', enterkeyhint: 'done' }), graba = pieza && pieza.clase === 'g';
    const pone = () => { bautiza(caja.value); if (pieza && !pieza.de) sub.textContent = nombre(); }; caja.addEventListener('change', pone); caja.addEventListener('keydown', (e) => { if (e.key === 'Enter') caja.blur(); });
    openSheet(h('div', { class: 'in kc-op co-op' }, h('h3', {}, 'A tu gusto'),
      graba ? h('p', { class: 'co-nota' }, 'Lo que suena es una grabación, y va tal como se grabó. Con los villancicos y las partituras se puede cambiar cuánto se oye cada cosa.') : null,
      graba ? null : mando('La contralto, tu voz', { min: 0, max: 1, paso: 0.05, valor: prefs()[q], dice: CUANTO, al: (x) => { recuerda({ [q]: x }); if (canto) canto.destaca(x); }, ayuda: sentada ? 'Cantando en tu sitio' : 'Mirando desde enfrente' }),
      graba ? null : mando('Instrumentos', { min: 0, max: 1, paso: 0.05, valor: prefs().banda, dice: (x) => (x < 0.02 ? 'solo voces' : `${Math.round(x * 100)} %`), al: (x) => { recuerda({ banda: x }); if (canto) canto.banda(x); } }),
      h('label', { class: 'co-nombre' }, h('span', {}, 'Cómo se llama el coro'), caja), tap(h('button', { class: 'btn mt', type: 'button', 'data-back': true }, 'Listo'), () => { pone(); hideSheet(); })));
  }

  // ---------- empezar y acabar ----------
  // Por el principio del programa o, si ya estaban cantando en la plaza, por lo que cantaban
  const venia = ronda && ronda.pieza();
  async function empieza() { cargando = true; estado(); const l = (await Prog.programa()).dentro; if (!vivo) return; cola = l; cargando = false; if (l.length) pon((venia && l.find((x) => clave(x) === clave(venia))) || l[0]); else { vacio(); programa(true); } }
  const alOcultar = () => { if (document.hidden && canto && canto.suena()) pausa(); }, tecla = (e) => { if (e.target.tagName === 'INPUT' || !document.getElementById('sheet').hidden) return; if (e.key === 'Escape') { e.preventDefault(); cierra(); } else if (e.key === ' ') { e.preventDefault(); play.click(); } };
  document.addEventListener('visibilitychange', alOcultar); document.addEventListener('keydown', tecla); screen(true); dejaOir(0.18);
  if (ronda) ronda.concierto(() => (aplauden ? { fase: null, aplauden: true } : canto && canto.suena() ? { fase: fase(canto.P, canto.ahora()) } : null));
  function cierra() {
    if (!vivo) return; vivo = false; ++turno; clearTimeout(luego); cancelAnimationFrame(raf); document.removeEventListener('visibilitychange', alOcultar); document.removeEventListener('keydown', tecla); if (canto) canto.suelta(); canto = null; enVela(false); screen(false); dejaOir(oia); if (hoja) hideSheet();
    if (ronda) ronda.concierto(null); const v = vista(); if (en3D && v && v.palco) v.palco(null); altura.disconnect(); el.remove(); raiz.classList.remove('pv-concierto'); alCerrar();
  }
  if (window.__pv) window.__cc = { get canto() { return canto; }, get pieza() { return pieza; }, get cargando() { return cargando; }, get aplauden() { return aplauden; } }; coloca(!!cantando, true); raf = requestAnimationFrame(cuadro); empieza();
  return { cierra, get alto() { return Math.max(0, pie.offsetHeight - 30); } };
}
