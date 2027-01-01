// Hace andar una lección de solfeo (lecciones.js): una pantalla por paso, con su dibujo, su sonido y su práctica.
// Aquí están el armazón y los pasos de las primeras lecciones; los demás (leer de corrido, oído, dictado, cantar…), en pasos.js
// Con leccion.examen es una tanda de ejercicios de los que cuentan (los del final de cada lección, los repasos): cada uno vale uno y solo
// una vez, no se repiten los fallados, arriba se ve cuántos van y cuáles han salido, y los de cantar se pueden saltar
import { h, tap } from '../ui.js';
import { pick, rnd, shuffle, clamp } from '../util.js';
import { efecto } from '../efectos.js';
import { pauta, puesto, enPuesto, nombre } from './pauta.js';
import { partitura, notas, golpeDe } from './grabado.js';
import { tocador, eventos, alargada } from './tocador.js';
import { ritmo as inventaRitmo, musica, comoPar } from './genera.js';
import { pasosNuevos } from './pasos.js';
import { lo, pon } from './almacen.js';
import { cuantas, habilidad } from './cuenta.js';
import { cierra as cierraMicro } from './oido.js';
import { botonSonido } from './instrumentos.js';
import * as V from './voces.js';

export const OIR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/></svg>';
const BIEN = ['Eso es.', 'Muy bien.', 'Exacto.', 'Así es.'];
const TODAS = ['do', 're', 'mi', 'fa', 'sol', 'la', 'si'];
const QUIETO = 40000; // ms: lo que se cuenta, como mucho, entre un toque y el siguiente

// ctx: { layout, appbar }. fin(resultado): al acabar. deja(resultado): si se sale antes. resultado: { bien, de, ms, res }; en res, uno por
// cada ejercicio, { ok, h: la habilidad, l: la lección de la que es, x: la nota, si es de nombrarla }
// leccion.atajo: { t, fn }, un enlace debajo del primer paso
export function clase({ layout, appbar }, leccion, { salir, fin, deja }) {
  const ex = !!leccion.examen, intentos = ex ? 3 : leccion.id === 'practica' ? 2 : 99;
  let vivo = true, paso = -1, aciertos = 0, preguntas = 0, limpia = null, acabado = false, act = null, total = leccion.pasos.reduce((a, p) => a + cuantas(p), 0), ms = 0, t0 = Date.now();
  const res = [], late = () => { const a = Date.now(); ms += Math.min(a - t0, QUIETO); t0 = a; };
  const barra = h('div', { class: 'sol-pasos' + (ex ? ' ex' : '') }), bar = appbar({ title: leccion.n, back: salir }), tit = bar.querySelector('h1');
  const w = layout({ bar, cls: 'clase' }), caja = h('div', { class: 'sol-paso' });
  for (let i = ex ? total : leccion.pasos.length; i > 0; i--) barra.append(h('i'));
  w.addEventListener('pointerdown', late);
  const cartel = h('div', { class: 'sol-cuenta', 'aria-hidden': 'true' }), T = tocador(cartel), { toca, una } = T;
  w.append(h('div', { class: 'sol-prog' }, barra, botonSonido(() => T.para())), caja);
  V.screen(true);

  // ---- Piezas ----
  const titulo = (t, x) => [h('h2', {}, t), x ? h('p', { class: 'sol-x' }, x) : null];
  const marco = (dib, cls = '') => h('div', { class: 'sol-fig ' + cls }, dib, cartel);
  const boton = (t, fn, cls = '') => tap(h('button', { class: 'btn ' + cls, type: 'button' }, t), fn, 250);
  const oir = (t, fn) => tap(h('button', { class: 'btn sec sol-oir', type: 'button', html: OIR + `<span>${t}</span>` }), fn, 250);
  const pie = (...l) => h('div', { class: 'sol-pie' }, ...l);
  const sigue = (t = 'Seguir') => boton(t, siguiente);
  const pinta = (...l) => { late(); if (ex) tit.textContent = acabado ? leccion.n : `${act && act.tit ? '' : 'Ejercicio '}${Math.min(preguntas + 1, total)} de ${total}${act && act.tit ? ` · ${act.tit}` : ''}`; if (!acabado && !paso && leccion.atajo) l.push(tap(h('button', { class: 'sol-enlace sol-atajo', type: 'button' }, leccion.atajo.t), leccion.atajo.fn, 300)); if (limpia) { const f = limpia; limpia = null; f(); } caja.replaceChildren(...l.flat().filter(Boolean)); caja.classList.remove('entra'); void caja.offsetWidth; caja.classList.add('entra'); const v = w.parentElement; if (v) v.scrollTop = 0; ajusta(); };
  // Que quepa sin desplazar la pantalla: si hace falta, todo más junto; y una partitura larga se desplaza dentro de su recuadro
  function ajusta() {
    const v = w.parentElement; if (!v) return; caja.classList.remove('justo'); if (v.scrollHeight > v.clientHeight + 1) caja.classList.add('justo');
    const f = caja.querySelector('.sol-fig.larga'); if (f) encoge(f, v);
    // En un móvil bajito, al contestar puede no caber todo: que se vean la respuesta y los botones
    if (v.scrollHeight > v.clientHeight + 1 && caja.querySelector('.sol-dice')) v.scrollTo({ top: v.scrollHeight, behavior: 'smooth' });
  }
  function encoge(f, v) {
    const d = f.firstElementChild; d.style.removeProperty('--esc'); let entera = d.offsetHeight + 34;
    const resto = [...caja.children].reduce((s, x) => { if (x === f || x.classList.contains('grow')) return s; const e = getComputedStyle(x); return s + x.offsetHeight + (parseFloat(e.marginTop) || 0) + (parseFloat(e.marginBottom) || 0); }, 14);
    const hay = v.getBoundingClientRect().bottom - (caja.getBoundingClientRect().top + v.scrollTop) - (parseFloat(getComputedStyle(w).paddingBottom) || 0) - resto;
    // Antes de recortarla, se encoge: un poco, lo que aún se lee bien
    if (entera > hay) { const an = +d.style.getPropertyValue('--w'), es = d.offsetWidth / an, m = Math.max(0.84, es * (hay - 34) / d.offsetHeight); if (m < es) { d.style.setProperty('--esc', m.toFixed(3) + 'px'); entera = d.offsetHeight + 34; } }
    const corta = entera > hay + 1;
    f.classList.toggle('rueda', corta); f.style.height = corta ? Math.max(210, Math.min(entera, hay)) + 'px' : '';
  }
  const mira = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => ajusta()); if (mira) { mira.observe(caja); mira.observe(w.parentElement || w); }
  const saca = (t, ok) => h('p', { class: 'sol-dice ' + (ok ? 'bien' : 'mal'), role: 'status' }, t);
  const van = (k, n) => (ex ? null : h('p', { class: 'sol-van' }, `${Math.min(k, n)} de ${n}`));
  // Un ejercicio contestado. calla: sin sonido, que ya ha sonado. x: la nota que era
  const apunta = (ok, calla = false, x = null) => {
    late(); preguntas++; if (ok) aciertos++; res.push({ ok: !!ok, h: habilidad(act || {}), l: (act && act.l) || leccion.de || leccion.id, ...(x ? { x } : {}) });
    if (ex) { const i = barra.children[preguntas - 1]; if (i) i.className = ok ? 'on' : 'on no'; } if (!calla) efecto(ok ? 'bien' : 'regular');
  };
  // Uno que no se hace ni cuenta (cantar cuando no se puede): hay uno menos
  const omite = (n = 1) => { for (; n > 0 && total > preguntas; n--) { total--; if (ex && barra.lastChild) barra.lastChild.remove(); } };
  const recuerda = (p, ok) => { const s = lo(), n = { ...(s.notas || {}) }, [a, b] = n[p] || [0, 0]; n[p] = [Math.min(99, a + (ok ? 1 : 0)), Math.min(99, b + 1)]; pon({ notas: n }); };
  // El dibujo de un paso: fig, para una nota o unas pocas (pauta.js); par, para frases y varias voces (grabado.js)
  // Con más pentagramas, más pequeño: que quepan dos compases en cada renglón
  const anchoFrase = (n) => (Math.min(innerWidth, 660) < 440 ? [290, 330, 390][Math.min(n, 3) - 1] : [380, 460, 600][Math.min(n, 3) - 1]);
  const frase = (o) => partitura({ ancho: anchoFrase((o.voces || [0]).filter((v) => !v.junto).length), ...o });
  const dibuja = (p) => {
    if (p.par) { let vs = p.par.voces ? p.par.voces.map((v) => notas(v.n)) : notas(p.par.n); if (vs.length === 1 && Array.isArray(vs[0])) vs = vs[0]; if (p.orden) vs = alargada(vs, p.orden); return { dib: frase(p.par), voces: vs, compas: p.par.compas || [4, 4] }; }
    if (p.fig) return { dib: pauta(p.fig), voces: p.fig.notas, compas: p.fig.compas || [4, 4] };
    return { dib: null, voces: null, compas: [4, 4] };
  };
  const opSon = (p, compas) => ({ pulso: p.pulso || 84, golpe: p.golpe ? 1 : 0, noms: p.par && p.par.voces ? p.par.voces.map((v) => v.nom) : null, compas: p.golpe > 1 && !p.par && !(p.fig && p.fig.compas) ? [p.golpe, 4] : compas, vols: p.vols });

  function siguiente() {
    T.para(); paso++;
    if (!ex) [...barra.children].forEach((x, i) => x.classList.toggle('on', i < paso));
    if (paso >= leccion.pasos.length) { acaba(); return; }
    const p = leccion.pasos[paso]; act = p; HACE[p.que](p);
  }

  const HACE = {
    cuenta(p) {
      const { dib, voces, compas } = dibuja(p), svg = dib || (p.html ? h('div', { class: 'sol-dibujo', html: p.html }) : null);
      const suena = p.son === 'fig' ? () => toca(voces, dib, opSon(p, compas)) : p.son ? () => T.notas(p.son) : null;
      pinta(svg ? marco(svg, p.par ? 'larga' : '') : null, titulo(p.t, p.x), h('div', { class: 'grow' }), pie(suena ? oir('Escuchar', suena) : null, sigue()));
    },
    // Qué nota es
    nombre(p) {
      const l = tanda(p.de, p.n), clave = p.clave || 'sol', valen = l.length; let k = 0, vuelve = []; // los que se repiten por haberlos fallado no cuentan
      const ops = p.de.length > 6 ? TODAS : TODAS.filter((n) => p.de.some((x) => nombre(x) === n));
      const minimo = Math.min(...p.de.map(puesto)), maximo = Math.max(...p.de.map(puesto));
      const otra = () => {
        if (k >= l.length) { if (vuelve.length) { l.push(...vuelve); vuelve = []; } else { siguiente(); return; } }
        const x = l[k], svg = clave === 'sol' ? pauta({ notas: [{ p: x, f: 'w' }], ancho: 160, vertical: 1, bajo: Math.min(-2, minimo), alto: Math.max(9, maximo) }) : partitura({ n: x + ':w', clave, ancho: 150, cierre: '' });
        const fila = h('div', { class: 'sol-noms', style: { '--n': ops.length === 6 ? 3 : ops.length > 5 ? 4 : ops.length } }), sitio = h('div', { class: 'sol-sitio' }); let fallo = false, repite = false;
        ops.forEach((o) => { const b = h('button', { type: 'button' }, o); tap(b, () => {
          if (fila.dataset.ya) return; const ok = o === nombre(x);
          una(x);
          if (ok) { fila.dataset.ya = 1; b.classList.add('bien'); svg.classList.add('ok'); if (!fallo) { if (k < valen) apunta(true, false, x); else efecto('bien'); if (clave === 'sol') recuerda(x, true); } sitio.replaceChildren(saca(fallo ? `Es un ${o}.${repite ? ' Luego la repetimos.' : ''}` : pick(BIEN), true)); setTimeout(() => { if (vivo && sitio.isConnected) { k++; otra(); } }, fallo ? 1300 : 750); }
          else { b.classList.add('mal'); b.disabled = true; if (!fallo) { fallo = true; if (k < valen) apunta(false, false, x); else efecto('regular'); if (clave === 'sol') recuerda(x, false); if (!ex && vuelve.length < 4 && k < valen) { repite = true; vuelve.push(x); } } sitio.replaceChildren(saca('No. ' + pista(x, clave), false)); }
        }, 60); fila.append(b); });
        pinta(marco(svg, 'gran'), h('h2', { class: 'sol-p' }, '¿Qué nota es?'), sitio, h('div', { class: 'grow' }), fila, van(k + 1, l.length));
      };
      otra();
    },
    // Llevar la nota a su sitio, arrastrándola
    pon(p) {
      const l = p.de.slice(0, p.n); let k = 0;
      const bajo = Math.min(-2, ...p.de.map(puesto)), alto = 9;
      const otra = () => {
        if (k >= l.length) { siguiente(); return; }
        const x = l[k]; let donde = puesto(x) > 2 ? 0 : 6, hecho = false, fallos = 0;
        const figura = () => pauta({ notas: [{ p: enPuesto(donde), f: 'w' }], ancho: 160, vertical: 1, bajo, alto });
        let svg = figura(); const m = marco(svg, 'gran arr'), sitio = h('div', { class: 'sol-sitio' });
        const mueve = (n) => { n = clamp(n, bajo, alto); if (n === donde || hecho) return; donde = n; const s = figura(); svg.replaceWith(s); svg = s; una(enPuesto(donde), 0.5); sitio.replaceChildren(); };
        const aPuesto = (e) => { const r = svg.getBoundingClientRect(), y = (e.clientY - r.top) * svg.alto / r.height; return Math.round((svg.y0 - y) / 5); };
        let dedo = null;
        m.addEventListener('pointerdown', (e) => { dedo = e.pointerId; try { m.setPointerCapture(dedo); } catch (x2) { /* da igual */ } mueve(aPuesto(e)); });
        m.addEventListener('pointermove', (e) => { if (e.pointerId === dedo) mueve(aPuesto(e)); });
        m.addEventListener('pointerup', () => { dedo = null; }); m.addEventListener('pointercancel', () => { dedo = null; });
        const envia = boton('Enviar', () => {
          if (hecho) return; const ok = donde === puesto(x); una(enPuesto(donde));
          if (ok) { hecho = true; svg.classList.add('ok'); apunta(!fallos); sitio.replaceChildren(saca(pick(BIEN), true)); setTimeout(() => { if (vivo && m.isConnected) { k++; otra(); } }, 900); }
          else { fallos++; efecto('regular'); const n = nombre(enPuesto(donde)), rumbo = donde < puesto(x) ? 'Sube un poco más.' : 'Baja un poco más.'; sitio.replaceChildren(saca(n === nombre(x) ? `Ese también es un ${n}, pero más ${donde > puesto(x) ? 'agudo' : 'grave'}. Busca el otro.` : `Ahí está el ${n}. ${fallos > 1 ? pista(x) : rumbo}`, false)); }
        });
        pinta(m, h('h2', { class: 'sol-p' }, `Lleva la nota al ${nombre(x)}`), sitio, h('div', { class: 'grow' }),
          pie(h('div', { class: 'sol-sube' }, tap(h('button', { class: 'btn sec', type: 'button', 'aria-label': 'Bajar la nota' }, '↓'), () => mueve(donde - 1), 40), tap(h('button', { class: 'btn sec', type: 'button', 'aria-label': 'Subir la nota' }, '↑'), () => mueve(donde + 1), 40)), envia), h('p', { class: 'sol-van' }, 'Arrástrala con el dedo o usa las flechas'));
      };
      otra();
    },
    // Dos notas: sube, baja o se repite
    mueve(p) {
      let k = 0, antes = -1;
      const otra = () => {
        if (k >= p.n) { siguiente(); return; }
        let que = rnd(3); if (que === antes) que = (que + 1 + rnd(2)) % 3; antes = que;
        const i = que === 0 ? rnd(p.de.length - 1) : que === 1 ? 1 + rnd(p.de.length - 1) : rnd(p.de.length), salto = 1 + rnd(3), j = que === 0 ? Math.min(p.de.length - 1, i + salto) : que === 1 ? Math.max(0, i - salto) : i;
        const fig = { notas: [{ p: p.de[i], f: 'h' }, { p: p.de[j], f: 'h' }], clave: false, ancho: 200 }, svg = pauta(fig); if (!p.ver) svg.classList.add('tapada');
        const suelta = () => toca(fig.notas, svg, { pulso: 120 });
        pregunta({ m: marco(svg), p: p.ver ? 'Solo mirando: la segunda nota…' : 'La segunda nota…', ops: ['Sube', 'Baja', 'Se repite'], ok: que, bien: null, cols: 3, oye: p.ver ? null : suelta, van: [k + 1, p.n], al: () => { svg.classList.remove('tapada'); suelta(); }, sigue: () => { k++; otra(); } });
        if (!p.ver && k > 0) suelta();
      };
      otra();
    },
    elige(p) {
      const { dib, voces, compas } = dibuja(p), svg = dib || (p.html ? h('div', { class: 'sol-dibujo', html: p.html }) : null);
      const s = p.golpes ? () => T.golpes(p.golpes, 3, p.pulso) : p.son === 'fig' ? () => toca(voces, dib, opSon(p, compas)) : p.son ? () => T.notas(p.son) : null;
      pregunta({ m: svg ? marco(svg, p.par ? 'larga' : '') : s ? h('div', { class: 'sol-fig oreja', html: OIR }) : null, p: p.p, ops: p.ops, ok: p.ok, bien: p.bien, cols: p.ops.every((o) => o.length < 10) && p.ops.length < 4 ? p.ops.length : p.ops.length === 4 && p.ops.every((o) => o.length < 16) ? 2 : 1, oye: s, al: () => { if (s && !p.golpes) s(); }, sigue: siguiente });
    },
    // Se oye una melodía de cuatro notas y se busca su dibujo
    dibujo(p) {
      let k = 0; const E = ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4'];
      const sale = () => { let i = 1 + rnd(4); const l = [i]; for (let j = 0; j < 3; j++) { const d = pick([-1, -1, 1, 1, 0, 2, -2, 3]); i = clamp(i + d, 0, 6); l.push(i); } return l; };
      const otra = () => {
        if (k >= p.n) { siguiente(); return; }
        let a = sale(); while (new Set(a).size < 2) a = sale();
        const l = [a], forma = (x) => x.slice(1).map((v, i) => Math.sign(v - x[i])).join();
        for (let v = 0; l.length < 3 && v < 200; v++) { const b = sale(); if (l.every((c) => forma(c) !== forma(b))) l.push(b); }
        const orden = shuffle(l.slice()), ok = orden.indexOf(a), nn = (x) => x.map((i) => ({ p: E[i], f: 'q' })), svgs = orden.map((x) => pauta({ notas: nn(x), clave: false, ancho: 190, alto: 8 }));
        const suelta = () => toca(nn(a), null, { pulso: 92 });
        pregunta({ m: null, p: '¿Cuál de estas suena?', ops: svgs, ok, bien: null, cols: 1, oye: suelta, van: [k + 1, p.n], al: () => toca(nn(a), svgs[ok], { pulso: 92 }), sigue: () => { k++; otra(); } });
        if (k > 0) suelta();
      };
      otra();
    },
    // Palmear un ritmo: se compara cada toque con el momento en que tocaba. fig: el ritmo escrito; gen: uno inventado; par: el de la
    // voz «mia» mientras suenan las demás
    ritmo(p) {
      const compas = p.compas || [4, 4], varias = p.par && p.par.voces, mia = varias ? p.par.mia : 0;
      const l = varias ? notas(p.par.voces[mia].n) : p.fig ? notas(p.fig) : inventaRitmo({ compas, ...p.gen });
      const dib = varias ? frase({ compas, ...p.par }) : frase({ n: l, sinclave: true, compas, ...(p.dib || {}) }), sitio = h('div', { class: 'sol-sitio' });
      const dar = h('button', { class: 'sol-palma', type: 'button' }, 'Toca aquí'), pp = pie(), E = eventos(l), gp = golpeDe(compas);
      const todas = varias ? p.par.voces.map((v) => notas(v.n)) : l, vols = varias ? p.par.voces.map((v, i) => (i === mia ? 0 : 0.6)) : null, op = { pulso: p.pulso || 66, golpe: 1, compas, noms: varias ? p.par.voces.map((v) => v.nom) : null };
      const nota = (i) => dib.querySelector(varias ? `.pt-n[data-v="${mia}"][data-i="${i}"]` : `.pt-n[data-i="${i}"]`), borra = () => dib.querySelectorAll('.bien,.mal').forEach((x) => x.classList.remove('bien', 'mal'));
      let toques = null, sale = 0, mejor = false, contado = false;
      // Vale si alguno de los intentos que cuentan ha salido bien o casi: el primero sirve también para cogerle el pulso
      const cuenta = (ok, calla) => { if (!contado) { contado = true; apunta(ok, calla); } }, cierra = () => { cuenta(mejor, true); siguiente(); };
      const golpea = (e) => { e.preventDefault(); dar.classList.remove('da'); void dar.offsetWidth; dar.classList.add('da'); if (!toques) { if (!dar.classList.contains('ya')) sitio.replaceChildren(saca('Pulsa antes «Palmearlo»: te doy la entrada.', true)); } else { const ac = V.begin(); toques.push(ac.currentTime - (ac.outputLatency || ac.baseLatency || 0)); } };
      dar.addEventListener('pointerdown', golpea); dar.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) golpea(e); });
      const botones = (hecha) => pp.replaceChildren(...[oir(sale ? 'Escucharlo otra vez' : 'Escucharlo', () => { toques = null; borra(); toca(todas, dib, op); }), boton(sale ? 'Otra vez' : 'Palmearlo', prueba, hecha ? 'ghost' : ''), hecha ? boton('Seguir', cierra) : null].filter(Boolean));
      async function prueba() {
        borra(); sitio.replaceChildren(saca(varias ? 'Cuenta los silencios y entra en tu sitio.' : 'Cuenta con los golpes y entra después.', true)); toques = []; dar.classList.add('ya'); dar.scrollIntoView({ block: 'nearest' });
        const ok = await toca(varias ? todas : l.map((n) => (n.p ? { r: n.f } : n)), null, { ...op, cuenta: 1, vols }); if (!vivo || !ok) return;
        const { ini, b } = T; await new Promise((s) => setTimeout(s, 1000 * Math.min(0.35, b * gp * 0.4))); if (!vivo || !dar.isConnected || !toques) return;
        dar.classList.remove('ya'); valora(E.suena.map((n) => [n.i, ini + n.t * b]), toques, b); toques = null;
      }
      function valora(debe, da, b) {
        const junto = Math.min(...debe.map(([, t], i) => (i ? t - debe[i - 1][1] : 9))), golpe = b * gp;
        da = da.filter((t) => t > debe[0][1] - Math.min(golpe * 0.6, 0.5)); sale++;
        // Cada aparato tarda lo suyo en sonar y en notar el dedo: se descuenta el retraso que se repite en todos los toques
        const difs = debe.map(([, t]) => da.map((x) => x - t).sort((x, y) => Math.abs(x) - Math.abs(y))[0]).filter((x) => x != null && Math.abs(x) < golpe * 0.5).sort((x, y) => x - y);
        const fijo = difs.length >= 2 ? clamp(difs[Math.floor(difs.length / 2)], -0.09, 0.22) : 0, margen = Math.min(0.17, golpe * 0.24, junto * 0.46), libres = da.map((x) => x - fijo); let bien = 0;
        for (const [i, t] of debe) { let m = -1; libres.forEach((x, j) => { if (Math.abs(x - t) <= margen && (m < 0 || Math.abs(x - t) < Math.abs(libres[m] - t))) m = j; }); const g = nota(i); if (m >= 0) { libres.splice(m, 1); bien++; g.classList.add('bien'); } else g.classList.add('mal'); }
        const todo = bien === debe.length && !libres.length, vale = todo || (bien >= debe.length * 0.85 && libres.length <= 1); if (sale <= intentos && vale) mejor = true;
        if (!contado && (todo || sale >= intentos)) cuenta(mejor); else efecto(vale ? 'bien' : 'regular');
        const queda = ex && !mejor && sale < intentos ? ` Te ${intentos - sale === 1 ? 'queda un intento' : `quedan ${intentos - sale} intentos`}.` : '';
        sitio.replaceChildren(saca(!da.length ? 'No he notado ningún toque. Dale al botón grande con cada nota.' : todo ? 'Clavado.' : ex && vale ? 'Casi clavado: vale.' : bien === debe.length ? 'Las notas están, pero ha sobrado algún toque.' : bien >= debe.length * 0.6 ? 'Casi. En dorado, las que se han ido un poco.' : 'Escúchalo otra vez y cuenta en voz alta.', todo || (ex && vale))); if (queda) sitio.append(h('p', { class: 'sol-queda' }, queda.trim())); botones(true);
      }
      botones(false);
      pinta(marco(dib, 'larga'), h('h2', { class: 'sol-p' }, p.p || 'Palmea este ritmo'), sitio, h('div', { class: 'grow' }), dar, pp);
      limpia = () => { toques = null; };
    },
    // Cantar con la app: suena también la voz propia
    canta(p) {
      if (p.banco || p.gen) p = { ...p, par: comoPar(musica(p)) };
      const { dib, voces, compas } = dibuja(p), varias = p.par && p.par.voces && p.par.voces.length > 1, op = { pulso: p.pulso || 66, compas, noms: varias ? p.par.voces.map((v) => v.nom) : null, vols: p.vols || (varias ? voces.map((v, i) => (i === p.par.mia ? 1 : 0.36)) : null) }; let ya = false;
      const seg = sigue('Seguir'); seg.classList.add('ghost');
      const cantar = boton('Cantar con la app', async () => { await toca(voces, dib, { ...op, cuenta: 1, vol: 0.42, vols: p.volsCanta || op.vols }); if (!ya) { ya = true; seg.classList.remove('ghost'); cantar.classList.add('sec'); cantar.textContent = 'Cantarla otra vez'; } });
      pinta(marco(dib, 'larga'), titulo(p.t, p.x), h('div', { class: 'grow' }), pie(oir('Escuchar', () => toca(voces, dib, op)), cantar, seg));
    },
  };
  Object.assign(HACE, pasosNuevos({ ex, salta: ex || leccion.area === 'mezcla', omite, T, cartel, marco, titulo, boton, oir, pie, sigue, pinta, saca, van, apunta, recuerda, pregunta, siguiente, frase, tanda, vivo: () => vivo, alSalir: (fn) => { limpia = fn; }, BIEN, TODAS, OIR }));

  // Una pregunta con sus respuestas. Al fallar se dice cuál era y se sigue: no se repite aquí
  function pregunta({ m, p, ops, ok, bien, cols, oye, van: v, al, sigue: luego, antes }) {
    const caja2 = h('div', { class: 'opts sol-ops' + (cols > 1 ? ' n' + cols : '') }), sitio = h('div', { class: 'sol-sitio' }), pp = pie(oye ? oir('Escuchar', oye) : null); let ya = false;
    const bs = ops.map((o, i) => { const b = h('button', { class: 'opt', type: 'button' }, o); tap(b, () => {
      if (ya) return; ya = true; const bueno = i === ok; apunta(bueno); b.classList.add(bueno ? 'ok' : 'bad'); bs[ok].classList.add('ok'); if (al) al();
      sitio.replaceChildren(saca(bueno ? bien || pick(BIEN) : bien || 'La buena es la que está en verde.', bueno)); pp.append(boton('Seguir', luego));
    }, 60); caja2.append(b); return b; });
    pinta(m, h('h2', { class: 'sol-p' }, p), antes, caja2, sitio, h('div', { class: 'grow' }), pp, v ? van(...v) : null);
  }
  // Notas al azar, sin repetir dos seguidas y con más de las que se resisten
  function tanda(de, n) {
    const s = lo().notas || {}, peso = (x) => { const [a, b] = s[x] || [0, 0]; return b ? 1 + 2.5 * (1 - a / b) : 1.6; }, out = n >= de.length ? shuffle(de.slice()) : [];
    while (out.length < n) { let t = de.reduce((a, x) => a + (x === out[out.length - 1] ? 0 : peso(x)), 0) * Math.random(); for (const x of de) { if (x === out[out.length - 1]) continue; t -= peso(x); if (t <= 0) { out.push(x); break; } } }
    return out;
  }
  // Una ayuda para contar hasta la nota desde otra que ya se conoce, sin decir cuál es
  function pista(x, clave = 'sol') {
    const k = puesto(x);
    if (clave === 'fa') return 'Los dos puntos de la clave abrazan la cuarta línea: ahí está el fa. Cuenta desde él.';
    if (k < 0) return 'El mi está en la primera línea. Cuenta desde ahí hacia abajo: re, do, si…';
    if (k === 2) return 'Está en la segunda línea, la que marca la clave.';
    if (k > 8) return 'El fa agudo está en la quinta línea, la de arriba del todo. Cuenta desde ahí.';
    return `${k % 2 === 0 ? `Está en la ${['primera', '', 'tercera', 'cuarta', 'quinta'][k / 2]} línea` : `Está en el ${['primer', 'segundo', 'tercer', 'cuarto'][(k - 1) / 2]} hueco`}. Cuenta desde el sol, que está en la segunda línea.`;
  }
  const como = () => { late(); return { bien: aciertos, de: preguntas, ms, res }; };
  function acaba() {
    acabado = true; const r = como(); if (!ex) [...barra.children].forEach((x) => x.classList.add('on'));
    V.calla(); fin(r, (...l) => pinta(...l), { boton, pie });
  }
  siguiente(); T.pidelo();
  return () => { vivo = false; if (!acabado && deja) deja(como()); if (mira) mira.disconnect(); T.fin(); if (limpia) limpia(); cierraMicro(); V.screen(false); };
}
