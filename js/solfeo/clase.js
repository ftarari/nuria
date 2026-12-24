// Hace andar una lección de solfeo (lecciones.js): una pantalla por paso, con su dibujo, su sonido y su práctica
import { h, tap, iconBtn, ICON } from '../ui.js';
import { pick, rnd, shuffle, clamp } from '../util.js';
import { efecto } from '../efectos.js';
import { play } from '../sonido.js';
import { pauta, puesto, enPuesto, midi, nombre, DURA } from './pauta.js';
import { vistas } from './lecciones.js';
import { lo, pon } from './almacen.js';
import * as V from './voces.js';

const OIR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/></svg>';
const BIEN = ['Eso es.', 'Muy bien.', 'Exacto.', 'Así es.'];
const TODAS = ['do', 're', 'mi', 'fa', 'sol', 'la', 'si'];

// ctx: { layout, appbar, salir, fin(resultado) }
export function clase({ layout, appbar }, leccion, { salir, fin }) {
  let vivo = true, paso = -1, aciertos = 0, preguntas = 0, turno = 0, limpia = null;
  const barra = h('div', { class: 'sol-prog' }), bar = appbar({ title: leccion.n, back: salir });
  const w = layout({ bar, cls: 'clase' }), caja = h('div', { class: 'sol-paso' });
  leccion.pasos.forEach(() => barra.append(h('i')));
  w.append(barra, caja);
  V.screen(true);

  // ---- Sonido: el coro grabado si ya está en el aparato; si no, el piano de siempre, que no necesita descargar nada ----
  let hay = false;
  const pidelo = () => { if (hay) return; V.carga().then(() => { hay = true; }).catch(() => {}); };
  const suena = (m, t, d, vol = 0.6, sin) => { if (hay) V.nota(m, { t, d, vol, timbre: lo().timbre, ...(sin || {}) }); else play('piano', m, { at: t, dur: d, vel: vol * 1.2 }); };
  const espera = (s) => new Promise((ok) => setTimeout(ok, s * 1000));
  // Toca unas notas de pauta() e ilumina cada una al sonar. golpe: marca también el pulso, con uno fuerte de cada tantos
  async function toca(notas, svg, { pulso = 84, golpe = 0, cuenta = 0, vol = 0.6, otra = null, compas = 4 } = {}) {
    const yo = ++turno; V.calla(); const ac = V.begin(); if (!ac) return false;
    if (ac.state !== 'running') await ac.resume().catch(() => {});
    if (!hay) { await Promise.race([V.carga().then(() => { hay = true; }).catch(() => {}), espera(1.2)]); if (!vivo || yo !== turno) return false; }
    const b = 60 / pulso, luz = (i, si) => { const e = svg && svg.querySelector(`.pt-n[data-i="${i}"]`); if (e) e.classList.toggle('on', si); };
    if (svg) svg.querySelectorAll('.on').forEach((e) => e.classList.remove('on'));
    let t = ac.currentTime + 0.15, tot = 0;
    const T0 = notas.findIndex((n) => n.barra), antes = T0 > 0 ? notas.slice(0, T0).reduce((a, n) => a + DURA[n.f || n.r], 0) : compas;
    for (const n of notas) if (!n.barra) tot += DURA[n.f || n.r];
    if (cuenta) { const n = antes < compas ? compas * 2 - antes : compas; for (let k = 0; k < n; k++) { V.golpe(t, k % compas === 0); const v = k % compas + 1; V.at(t, () => { if (yo === turno) di(String(v)); }); t += b; } V.at(t - 0.05, () => { if (yo === turno) di(''); }); }
    const ini = t; let p = 0;
    if (golpe) for (let k = 0; k < Math.ceil(tot); k++) V.golpe(ini + k * b, k % golpe === 0, 0.55);
    notas.forEach((n, i) => { if (n.barra) return; const d = DURA[n.f || n.r], a = ini + p * b; if (n.p) suena(midi(n.p), a, d * b, vol); V.at(a, () => { if (yo === turno && vivo) luz(i, true); }); V.at(a + d * b - 0.04, () => { if (yo === turno && vivo) luz(i, false); }); p += d; });
    if (otra) { let r = 0; for (const n of otra) if (!n.barra) { const d = DURA[n.f || n.r]; if (n.p) suena(midi(n.p), ini + r * b, d * b, vol * 0.36); r += d; } }
    toca.ini = ini; toca.b = b;
    await new Promise((ok) => { V.at(ini + tot * b, ok); toca.corta = ok; });
    return vivo && yo === turno;
  }
  const para = () => { turno++; V.calla(); if (toca.corta) toca.corta(); di(''); };
  const una = (p, d = 1.1) => { pidelo(); const ac = V.begin(); if (ac) suena(midi(p), ac.currentTime + 0.03, d); };
  const cartel = h('div', { class: 'sol-cuenta', 'aria-hidden': 'true' }); const di = (t) => { cartel.textContent = t; cartel.classList.remove('va'); if (t) { void cartel.offsetWidth; cartel.classList.add('va'); } };

  // ---- Piezas ----
  const titulo = (t, x) => [h('h2', {}, t), x ? h('p', { class: 'sol-x' }, x) : null];
  const marco = (svg, cls = '') => h('div', { class: 'sol-fig ' + cls }, svg, cartel);
  const boton = (t, fn, cls = '') => tap(h('button', { class: 'btn ' + cls, type: 'button' }, t), fn, 250);
  const oir = (t, fn) => tap(h('button', { class: 'btn sec sol-oir', type: 'button', html: OIR + `<span>${t}</span>` }), fn, 250);
  const pie = (...l) => h('div', { class: 'sol-pie' }, ...l);
  const sigue = (t = 'Seguir') => boton(t, siguiente);
  const pon0 = (...l) => { if (limpia) { limpia(); limpia = null; } caja.replaceChildren(...l.flat().filter(Boolean)); caja.classList.remove('entra'); void caja.offsetWidth; caja.classList.add('entra'); const v = w.parentElement; if (v) v.scrollTop = 0; };
  const saca = (t, ok) => h('p', { class: 'sol-dice ' + (ok ? 'bien' : 'mal'), role: 'status' }, t);
  const apunta = (ok) => { preguntas++; if (ok) aciertos++; efecto(ok ? 'bien' : 'regular'); };
  const recuerda = (p, ok) => { const s = lo(), n = { ...(s.notas || {}) }, [a, b] = n[p] || [0, 0]; n[p] = [Math.min(99, a + (ok ? 1 : 0)), Math.min(99, b + 1)]; pon({ notas: n }); };

  function siguiente() {
    para(); paso++;
    [...barra.children].forEach((x, i) => x.classList.toggle('on', i < paso));
    if (paso >= leccion.pasos.length) { acaba(); return; }
    const p = leccion.pasos[paso]; HACE[p.que](p);
  }
  const opSon = (p) => ({ pulso: p.pulso || 84, golpe: p.golpe || 0, compas: p.fig && p.fig.compas ? p.fig.compas[0] : 4 });

  const HACE = {
    cuenta(p) {
      const svg = p.fig ? pauta(p.fig) : null;
      pon0(svg ? marco(svg) : null, titulo(p.t, p.x), h('div', { class: 'grow' }), pie(p.son ? oir('Escuchar', () => toca(p.fig.notas, svg, opSon(p))) : null, sigue()));
    },
    // Qué nota es
    nombre(p) {
      const l = tanda(p.de, p.n); let k = 0, vuelve = [];
      const ops = p.de.length > 6 ? TODAS : TODAS.filter((n) => p.de.some((x) => nombre(x) === n));
      const minimo = Math.min(...p.de.map(puesto)), maximo = Math.max(...p.de.map(puesto));
      const otra = () => {
        if (k >= l.length) { if (vuelve.length) { l.push(...vuelve); vuelve = []; } else { siguiente(); return; } }
        const x = l[k], svg = pauta({ notas: [{ p: x, f: 'w' }], ancho: 160, vertical: 1, bajo: Math.min(-2, minimo), alto: Math.max(9, maximo) });
        const fila = h('div', { class: 'sol-noms', style: { '--n': ops.length === 6 ? 3 : ops.length > 5 ? 4 : ops.length } }), sitio = h('div', { class: 'sol-sitio' }); let fallo = false, repite = false;
        ops.forEach((o) => { const b = h('button', { type: 'button' }, o); tap(b, () => {
          if (fila.dataset.ya) return; const ok = o === nombre(x);
          una(x);
          if (ok) { fila.dataset.ya = 1; b.classList.add('bien'); svg.classList.add('ok'); if (!fallo) { apunta(true); recuerda(x, true); } sitio.replaceChildren(saca(fallo ? `Es un ${o}.${repite ? ' Luego la repetimos.' : ''}` : pick(BIEN), true)); setTimeout(() => { if (vivo && sitio.isConnected) { k++; otra(); } }, fallo ? 1300 : 750); }
          else { b.classList.add('mal'); b.disabled = true; if (!fallo) { fallo = true; apunta(false); recuerda(x, false); if (vuelve.length < 4 && k < p.n) { repite = true; vuelve.push(x); } } sitio.replaceChildren(saca('No. ' + pista(x), false)); }
        }, 60); fila.append(b); });
        pon0(marco(svg, 'gran'), h('h2', { class: 'sol-p' }, '¿Qué nota es?'), sitio, h('div', { class: 'grow' }), fila, h('p', { class: 'sol-van' }, `${Math.min(k + 1, l.length)} de ${l.length}`));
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
        pon0(m, h('h2', { class: 'sol-p' }, `Lleva la nota al ${nombre(x)}`), sitio, h('div', { class: 'grow' }),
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
        pregunta({ m: marco(svg), p: p.ver ? 'Solo mirando: la segunda nota…' : 'La segunda nota…', ops: ['Sube', 'Baja', 'Se repite'], ok: que, bien: null, cols: 3, oye: p.ver ? null : suelta, van: `${k + 1} de ${p.n}`, al: () => { svg.classList.remove('tapada'); suelta(); }, sigue: () => { k++; otra(); } });
        if (!p.ver && k > 0) suelta();
      };
      otra();
    },
    elige(p) {
      const svg = p.fig ? pauta(p.fig) : null;
      const golpes = p.golpes ? async () => { const yo = ++turno; V.calla(); const ac = V.begin(); if (ac.state !== 'running') await ac.resume().catch(() => {}); const t = ac.currentTime + 0.1, b = 60 / p.pulso; for (let i = 0; i < p.golpes * 3; i++) V.golpe(t + i * b, i % p.golpes === 0, i % p.golpes === 0 ? 1.1 : 0.42); return yo; } : null;
      const s = p.son ? () => toca(p.fig.notas, svg, opSon(p)) : null;
      pregunta({ m: svg ? marco(svg) : h('div', { class: 'sol-fig oreja', html: OIR }), p: p.p, ops: p.ops, ok: p.ok, bien: p.bien, cols: p.ops.every((o) => o.length < 10) ? p.ops.length : 1, oye: golpes || s, al: () => { if (s) s(); }, sigue: siguiente });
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
        pregunta({ m: null, p: '¿Cuál de estas suena?', ops: svgs, ok, bien: null, cols: 1, oye: suelta, van: `${k + 1} de ${p.n}`, al: () => toca(nn(a), svgs[ok], { pulso: 92 }), sigue: () => { k++; otra(); } });
        if (k > 0) suelta();
      };
      otra();
    },
    // Palmear un ritmo: se compara cada toque con el momento en que tocaba
    ritmo(p) {
      const notas = p.fig.split(' ').map((x) => { if (x === '|') return { barra: 1 }; const [a, f = 'q'] = x.split(':'); return a === 'r' ? { r: f } : { p: a, f }; }), cmp = (p.compas || [4])[0];
      const svg = pauta({ notas, clave: false, compas: p.compas || [4, 4], ancho: 240, fin: true }), sitio = h('div', { class: 'sol-sitio' });
      const dar = h('button', { class: 'sol-palma', type: 'button' }, 'Toca aquí'), pp = pie();
      let toques = null, sale = 0;
      const cu = (ini, b) => { let t = 0; const l = []; notas.forEach((n, i) => { if (n.barra) return; if (n.p) l.push([i, ini + t * b]); t += DURA[n.f || n.r]; }); return l; };
      const golpea = (e) => { e.preventDefault(); dar.classList.remove('da'); void dar.offsetWidth; dar.classList.add('da'); if (!toques) { if (!dar.classList.contains('ya')) sitio.replaceChildren(saca('Pulsa antes «Palmearlo»: te doy la entrada.', true)); } else { const ac = V.begin(); toques.push(ac.currentTime - (ac.outputLatency || ac.baseLatency || 0)); } };
      dar.addEventListener('pointerdown', golpea); dar.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) golpea(e); });
      const botones = (hecha) => pp.replaceChildren(...[oir(sale ? 'Escucharlo otra vez' : 'Escucharlo', () => { toques = null; svg.querySelectorAll('.bien,.mal').forEach((x) => x.classList.remove('bien', 'mal')); toca(notas, svg, { pulso: p.pulso, golpe: cmp, compas: cmp }); }), boton(sale ? 'Otra vez' : 'Palmearlo', prueba, hecha ? 'ghost' : ''), hecha ? sigue() : null].filter(Boolean));
      async function prueba() {
        svg.querySelectorAll('.bien,.mal').forEach((x) => x.classList.remove('bien', 'mal')); sitio.replaceChildren(saca('Cuenta con los golpes y entra después.', true)); toques = []; dar.classList.add('ya'); dar.scrollIntoView({ block: 'nearest' });
        const ok = await toca(notas.map((n) => (n.barra ? n : { r: n.f || n.r })), null, { pulso: p.pulso, golpe: cmp, cuenta: 1, compas: cmp }); if (!vivo || !ok) return;
        const { ini, b } = toca; await espera(Math.min(0.35, b * 0.4)); if (!vivo || !dar.isConnected || !toques) return;
        dar.classList.remove('ya'); valora(cu(ini, b), toques, b); toques = null;
      }
      function valora(debe, da, b) {
        da = da.filter((t) => t > debe[0][1] - b * 0.6); sale++;
        // Cada aparato tarda lo suyo en sonar y en notar el dedo: se descuenta el retraso que se repite en todos los toques
        const difs = debe.map(([, t]) => da.map((x) => x - t).sort((x, y) => Math.abs(x) - Math.abs(y))[0]).filter((x) => x != null && Math.abs(x) < b * 0.5).sort((x, y) => x - y);
        const fijo = difs.length >= 2 ? clamp(difs[Math.floor(difs.length / 2)], -0.09, 0.22) : 0, margen = Math.min(0.17, b * 0.24), libres = da.map((x) => x - fijo); let bien = 0;
        for (const [i, t] of debe) { let m = -1; libres.forEach((x, j) => { if (Math.abs(x - t) <= margen && (m < 0 || Math.abs(x - t) < Math.abs(libres[m] - t))) m = j; }); const g = svg.querySelector(`.pt-n[data-i="${i}"]`); if (m >= 0) { libres.splice(m, 1); bien++; g.classList.add('bien'); } else g.classList.add('mal'); }
        const todo = bien === debe.length && !libres.length; if (sale === 1 || todo) apunta(todo); else efecto('regular');
        sitio.replaceChildren(saca(!da.length ? 'No he notado ningún toque. Dale al botón grande con cada nota.' : todo ? 'Clavado.' : bien === debe.length ? 'Las notas están, pero ha sobrado algún toque.' : bien >= debe.length * 0.6 ? 'Casi. En dorado, las que se han ido un poco.' : 'Escúchalo otra vez y cuenta en voz alta.', todo)); botones(true);
      }
      botones(false);
      pon0(marco(svg), h('h2', { class: 'sol-p' }, 'Palmea este ritmo'), sitio, h('div', { class: 'grow' }), dar, pp);
      limpia = () => { toques = null; };
    },
    canta(p) {
      const svg = pauta(p.fig), op = { pulso: p.pulso || 66, compas: p.fig.compas ? p.fig.compas[0] : 4, otra: p.otra }; let ya = false;
      const seg = sigue('Seguir'); seg.classList.add('ghost');
      const cantar = boton('Cantar con la app', async () => { await toca(p.fig.notas, svg, { ...op, cuenta: 1, vol: 0.42 }); if (!ya) { ya = true; seg.classList.remove('ghost'); cantar.classList.add('sec'); cantar.textContent = 'Cantarla otra vez'; } });
      pon0(marco(svg, 'larga'), titulo(p.t, p.x), h('div', { class: 'grow' }), pie(oir('Escuchar', () => toca(p.fig.notas, svg, op)), cantar, seg));
    },
  };

  // Una pregunta con sus respuestas. Al fallar se dice cuál era y se sigue: no se repite aquí
  function pregunta({ m, p, ops, ok, bien, cols, oye, van, al, sigue: luego }) {
    const caja2 = h('div', { class: 'opts sol-ops' + (cols > 1 ? ' n' + cols : '') }), sitio = h('div', { class: 'sol-sitio' }), pp = pie(oye ? oir('Escuchar', oye) : null); let ya = false;
    const bs = ops.map((o, i) => { const b = h('button', { class: 'opt', type: 'button' }, o); tap(b, () => {
      if (ya) return; ya = true; const bueno = i === ok; apunta(bueno); b.classList.add(bueno ? 'ok' : 'bad'); bs[ok].classList.add('ok'); if (al) al();
      sitio.replaceChildren(saca(bueno ? bien || pick(BIEN) : bien || 'Era la que está en verde.', bueno)); pp.append(boton('Seguir', luego));
    }, 60); caja2.append(b); return b; });
    pon0(m, h('h2', { class: 'sol-p' }, p), caja2, sitio, h('div', { class: 'grow' }), pp, van ? h('p', { class: 'sol-van' }, van) : null);
  }
  // Notas al azar, sin repetir dos seguidas y con más de las que se resisten
  function tanda(de, n) {
    const s = lo().notas || {}, peso = (x) => { const [a, b] = s[x] || [0, 0]; return b ? 1 + 2.5 * (1 - a / b) : 1.6; }, out = n >= de.length ? shuffle(de.slice()) : [];
    while (out.length < n) { let t = de.reduce((a, x) => a + (x === out[out.length - 1] ? 0 : peso(x)), 0) * Math.random(); for (const x of de) { if (x === out[out.length - 1]) continue; t -= peso(x); if (t <= 0) { out.push(x); break; } } }
    return out;
  }
  // Una ayuda para contar hasta la nota desde otra que ya se conoce, sin decir cuál es
  function pista(x) {
    const k = puesto(x);
    if (k < 0) return 'El mi está en la primera línea. Cuenta desde ahí hacia abajo: re, do, si…';
    if (k === 2) return 'Está en la segunda línea, la que marca la clave.';
    return `${k % 2 === 0 ? `Está en la ${['primera', '', 'tercera', 'cuarta', 'quinta'][k / 2]} línea` : `Está en el ${['primer', 'segundo', 'tercer', 'cuarto'][(k - 1) / 2]} hueco`}. Cuenta desde el sol, que está en la segunda línea.`;
  }
  function acaba() {
    const r = { bien: aciertos, de: preguntas }; [...barra.children].forEach((x) => x.classList.add('on'));
    V.calla(); fin(r, (...l) => pon0(...l), { boton, pie });
  }
  siguiente(); pidelo();
  return () => { vivo = false; para(); if (limpia) limpia(); V.screen(false); };
}
// El repaso: notas de las lecciones hechas, con más de las que cuestan
export const repaso = (hechas) => { const l = vistas(hechas); return l.length < 3 ? null : { id: 'repaso', n: 'Repasar notas', pasos: [{ que: 'nombre', de: l, n: 12 }] }; };
