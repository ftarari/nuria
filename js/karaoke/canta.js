// El escenario: la letra que se ilumina a compás, los mandos y, si se quiere, el carril del micrófono. Sirve igual para las canciones de
// serie (js/karaoke/banda.js) y para las de Nuria (js/karaoke/propias.js): las dos dan una «fuente» que sabe tocar y por dónde va.
import { h, tap, openSheet, hideSheet, toast, ICON } from '../ui.js';
import { get, set } from '../store.js';
import { screen, end, contexto, mezcla, siNoAnda, SIN_SONIDO } from '../sonido.js';
import { render } from '../sintes.js';
import { MICRO, PLAY, INICIO, MANDOS, MAS, MENOS } from './dibujos.js';

const DE_SERIE = { banda: 1, guia: 0.75, voz: 0.9, nombres: 0, c: {} };
export const prefs = () => ({ ...DE_SERIE, ...get('karaoke', {}) });
export const recuerda = (x) => set('karaoke', { ...prefs(), ...x });
export const deCancion = (id) => prefs().c[id] || {};
export const recuerdaDe = (id, x) => { const p = prefs(); recuerda({ c: { ...p.c, [id]: { ...(p.c[id] || {}), ...x } } }); };

const quieto = () => document.documentElement.classList.contains('rm');
const minutos = (s) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;
// Un deslizador con su nombre y su valor. al(valor) al moverlo; dice(valor), lo que se lee
export function mando(nombre, { min, max, paso, valor, dice, al, ayuda, iman = null }) {
  const n = h('output', {}, dice(valor)), r = h('input', { type: 'range', min, max, step: paso, value: valor, 'aria-label': nombre }), llena = () => r.style.setProperty('--v', ((r.value - min) / (max - min)) * 100 + '%');
  r.addEventListener('input', () => { if (iman != null && Math.abs(r.value - iman) <= paso * 1.5) r.value = iman; llena(); n.textContent = dice(+r.value); al(+r.value); }); llena();
  return h('label', { class: 'kc-mando' }, h('span', {}, nombre), n, r, ayuda ? h('small', {}, ayuda) : null);
}
export const conmuta = (nombre, si, al, ayuda) => { const b = h('button', { class: 'lrow kc-si', type: 'button', role: 'switch', 'aria-checked': String(!!si) }, h('span', { class: 'lt' }, h('b', {}, nombre), ayuda ? h('small', {}, ayuda) : null), h('span', { class: 'switch' }, h('i'))); return tap(b, () => { const v = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', String(v)); al(v); }, 150); };

// La pantalla se queda encendida mientras se canta
let vela = null, quiere = false;
export async function enVela(si) { quiere = si; if (!si) { if (vela) vela.release().catch(() => {}); vela = null; return; } try { if (!vela && navigator.wakeLock) { vela = await navigator.wakeLock.request('screen'); vela.addEventListener('release', () => { vela = null; }); if (!quiere) enVela(false); } } catch (e) { /* no lo permite: se apagará como siempre */ } }

// Los aplausos del final: muchas palmas sueltas, cada una por su lado
export function aplauso() {
  const ac = contexto(); if (!ac || ac.state !== 'running') return; const t0 = ac.currentTime + 0.05, sale = ac.createGain(), dura = 4.2; sale.gain.value = 0.34; sale.connect(mezcla());
  const bs = ['palmas', 'palmas2'].map((n) => { const x = render(n, null, ac.sampleRate), b = ac.createBuffer(1, x.length, ac.sampleRate); b.getChannelData(0).set(x); return b; });
  for (let i = 0; i < 210; i++) {
    const t = Math.random() ** 0.8 * dura, s = ac.createBufferSource(), v = ac.createGain(), q = Math.min(1, t / 0.35) * Math.min(1, (dura - t) / 2);
    s.buffer = bs[i % 2]; s.playbackRate.value = 0.75 + Math.random() * 0.75; v.gain.value = (0.12 + 0.3 * Math.random()) * q; s.connect(v);
    if (ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = Math.random() * 1.7 - 0.85; v.connect(p); p.connect(sale); } else v.connect(sale); s.start(t0 + t);
  }
}
const PETALOS = ['#F3C969', '#E8506A', '#F6EFE0', '#C73A5B', '#F29A8A'];
const petalos = () => h('div', { class: 'kc-petalos', 'aria-hidden': 'true' }, ...Array.from({ length: 26 }, (_, i) => h('i', { style: { left: Math.random() * 100 + '%', background: PETALOS[i % 5], animationDelay: Math.random() * 2.6 + 's', animationDuration: 3.6 + Math.random() * 2.6 + 's', '--gira': (Math.random() * 2 - 1).toFixed(2) } })));

// titulo, de, idioma: lo que se lee arriba. versos: [{ t, d, texto, quien, sil: [{ t, d, txt }] o null }], en la unidad de la fuente.
// golpe: cada cuánto late la cuenta atrás de los puntos. mic: el carril, o null. tono(n): qué se dice de cada tono. mas: mandos y filas de más en las opciones
export function canta(ctx, { id, titulo, de, idioma, marca, versos, golpe, fuente, mic, tono = null, tonoIni = 0, alTono, alFinal, mas = () => [], volver, listo }) {
  const { layout, appbar } = ctx; let vivo = true, k = -1, fuerza = null, raf = 0, cargando = false, subido = tonoIni, arrastra = false, visto = null;
  screen(true);
  const quienes = [...new Set(versos.map((v) => v.quien).filter(Boolean))], cuenta = () => Math.max(1, Math.round(0.65 / (golpe * fuente.seg()))) * golpe;
  const w = layout({ bar: appbar({ title: titulo, back: volver, right: h('button', { class: 'iconbtn', type: 'button', 'aria-label': 'Opciones', html: MANDOS }), cls: 'kc-bar tit' }), cls: 'fill kc' }), barraArriba = document.querySelector('.kc-bar'), luz = h('div', { class: 'kc-luz', 'aria-hidden': 'true' }, h('i'), h('i'), h('i'));
  document.getElementById('app').prepend(luz);
  tap(document.querySelector('.appbar .iconbtn:last-child'), opciones);

  // ---- La letra ----
  const lineas = versos.map((v, i) => {
    const l = h('button', { class: 'kv', type: 'button', 'data-q': quienes.length ? String(quienes.indexOf(v.quien)) : null });
    if (v.quien && (!i || versos[i - 1].quien !== v.quien)) l.append(h('small', {}, v.quien));
    // Las sílabas de una palabra van juntas: no se parten al cambiar de renglón
    if (v.sil) { const t = h('span', { class: 'kt' }); let p = null; v.els = v.sil.map((s) => { if (!p) t.append((p = h('span', { class: 'kp' }))); const fin = /\s$/.test(s.txt), e = h('span', { class: 'ks' }, s.txt.trimEnd()); p.append(e); if (fin) { t.append(' '); p = null; } return e; }); l.append(t); } else l.append(h('span', { class: 'kt' }, v.texto));
    const antes = i ? versos[i - 1].t + versos[i - 1].d : 0; v.hueco = v.t - antes; v.puntos = h('span', { class: 'kd', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')); l.prepend(v.puntos);
    if (i && v.estrofa !== versos[i - 1].estrofa) l.classList.add('nueva');
    return tap(l, () => { salta(i); if (!fuente.suena()) toca(); }, 200);
  });
  const ambito = h('p', { class: 'kc-amb' }), portada = h('div', { class: 'kc-tit' }, marca ? h('span', { class: 'kc-dib', html: marca }) : null, h('h2', {}, titulo), de ? h('p', {}, [de, idioma].filter(Boolean).join(' · ')) : null, tono ? ambito : null);
  const rollo = h('div', { class: 'kc-rollo' }, portada, ...lineas), letra = h('div', { class: 'kc-letra' }, rollo);

  // ---- Los mandos ----
  const redondo = (html, n, fn, cls = '') => tap(h('button', { class: 'kc-b ' + cls, type: 'button', 'aria-label': n, html }), fn, 180);
  const play = redondo(PLAY, 'Empezar', () => (fuente.suena() ? pausa() : toca()), 'gran'), bMic = mic ? redondo(MICRO, 'Micrófono', micro) : null, inicio = redondo(INICIO, 'Desde el principio', () => { fuerza = null; mic && mic.olvida(0); fuente.salta(0); if (!fuente.suena()) toca(); });
  if (bMic) bMic.setAttribute('aria-pressed', 'false');
  const vTono = h('b', {}), bTono = tono ? h('div', { class: 'kc-tono', role: 'group', 'aria-label': 'Tono' }, redondo(MENOS, 'Más grave', () => sube(-1), 'chico'), h('span', {}, h('small', {}, 'Tono'), vTono), redondo(MAS, 'Más agudo', () => sube(1), 'chico')) : h('span');
  const barra = h('input', { type: 'range', min: 0, max: 1000, step: 1, value: 0, 'aria-label': 'Por dónde va la canción' }), tAhora = h('span', {}, '0:00'), tFin = h('span', {});
  barra.addEventListener('input', () => { arrastra = true; pinta(barra.value / 1000 * fuente.largo, true); });
  barra.addEventListener('change', () => { arrastra = false; const p = barra.value / 1000 * fuente.largo; fuerza = null; mic && mic.olvida(p); fuente.salta(p); });
  w.append(mic ? mic.el : '', letra, h('div', { class: 'kc-pie' }, h('div', { class: 'kc-barra' }, tAhora, barra, tFin), h('div', { class: 'kc-botones' }, bTono, play, h('div', { class: 'kc-dcha' }, inicio, bMic))));

  function diceTono() { if (!tono) return; vTono.textContent = subido > 0 ? '+' + subido : subido < 0 ? '−' + -subido : '0'; ambito.textContent = tono(subido); }
  function sube(d) { const n = Math.max(-9, Math.min(9, subido + d)); if (n === subido) return; subido = n; diceTono(); fuente.tono(n); if (alTono) alTono(n); }
  diceTono();

  // ---- Tocar ----
  async function toca() {
    if (cargando) return; quitaFinal();
    if (!listo.ya) { cargando = true; play.classList.add('carga'); try { await listo(); listo.ya = true; } catch (e) { console.warn('karaoke', e); if (vivo) toast(e.dice || 'La primera vez hace falta conexión para traer los instrumentos.', 4200); } cargando = false; play.classList.remove('carga'); if (!vivo || !listo.ya) return; }
    fuente.toca(); enVela(true); estado(); siNoAnda(() => { if (vivo && fuente.suena()) toast(SIN_SONIDO, 6000); });
  }
  function pausa() { fuente.para(); enVela(false); estado(); }
  function estado() { const s = fuente.suena(); play.innerHTML = s ? ICON.pause : PLAY; play.setAttribute('aria-label', s ? 'Pausa' : 'Cantar'); luz.classList.toggle('va', s); }
  // Empieza un poco antes del verso, para entrar a tiempo
  function salta(i) { const p = Math.max(0, versos[i].t - 3 * cuenta()); fuerza = i; mic && mic.olvida(p); fuente.salta(p); quitaFinal(); pinta(p, true); }
  async function micro() {
    if (mic.encendido()) { mic.apaga(); bMic.setAttribute('aria-pressed', 'false'); recoloca(); return; }
    try { await mic.enciende(); if (!vivo) return mic.suelta(); bMic.setAttribute('aria-pressed', 'true'); recoloca(); if (!get('karaokeCascos', 0)) { set('karaokeCascos', 1); toast('Mejor con auriculares: así el micrófono solo oye tu voz.', 4500); } } catch (e) { toast('No hay permiso para usar el micrófono. Se cambia en los ajustes del navegador.', 4200); }
  }

  // ---- Pintar ----
  const recoloca = () => { visto = null; pinta(fuente.ahora(), true); };
  function centra(suave) {
    const e = k < 0 ? portada : lineas[k], y = letra.clientHeight * (k < 0 ? 0.46 : 0.42) - e.offsetTop - e.offsetHeight / 2; rollo.style.transition = suave ? '' : 'none'; rollo.style.transform = `translate3d(0,${Math.round(y)}px,0)`;
  }
  function pinta(p, salto = false) {
    const an = 1.1 / fuente.seg(), empezada = p > 0 || fuente.suena(); let n = -1;
    if (empezada) { n = 0; while (n < versos.length - 1 && p >= Math.max(versos[n].t + versos[n].d - 1e-6, versos[n + 1].t - an)) n++; }
    if (fuerza != null) { if (p >= versos[fuerza].t) fuerza = null; else n = fuerza; }
    // Mientras tocan solos los instrumentos al principio, se queda el título hasta poco antes de entrar
    if (n === 0 && fuerza == null && versos[0].t - p > 5 / fuente.seg()) n = -1;
    if (n !== k || salto) {
      if (n !== k) { if (k >= 0) tinta(versos[k], -1); k = n; rollo.classList.toggle('canta', k >= 0); barraArriba.classList.toggle('tit', k < 0); lineas.forEach((l, i) => { l.classList.toggle('ahora', i === k); l.classList.toggle('ya', i < k); }); }
      centra(!salto || !!visto); visto = true;
    }
    if (k >= 0) { const v = versos[k]; tinta(v, p); puntos(v, p); }
    if (!arrastra) barra.value = Math.round(p / fuente.largo * 1000); barra.style.setProperty('--v', barra.value / 10 + '%');
    const s = Math.floor(p * fuente.seg()); if (s !== pinta.s) { pinta.s = s; tAhora.textContent = minutos(s); tFin.textContent = minutos(fuente.largo * fuente.seg()); }
    if (mic) mic.pinta(p, fuente.suena());
  }
  function tinta(v, p) {
    if (!v.els) { lineas[versos.indexOf(v)].classList.toggle('luce', p >= v.t); return; }
    for (let i = 0; i < v.sil.length; i++) { const s = v.sil[i], q = p < 0 ? 0 : Math.round(Math.max(0, Math.min(1, (p - s.t) / s.d)) * 100); if (v.els[i].q !== q) { v.els[i].q = q; v.els[i].style.setProperty('--p', q + '%'); } }
  }
  // Los tres puntos que cuentan antes de entrar, si hay una espera
  function puntos(v, p) {
    const g = cuenta(), falta = v.t - p, ve = falta > 0 && (v.hueco > 3.5 * g || v === versos[0]) ? 3 - Math.ceil(falta / g - 1e-6) + 1 : -9, n = ve === -9 ? -9 : Math.max(0, ve);
    if (v.puntos.n !== n) { v.puntos.n = n; v.puntos.classList.toggle('ve', n >= 0); [...v.puntos.children].forEach((x, i) => x.classList.toggle('on', i < n)); }
  }
  function cuadro() { raf = requestAnimationFrame(cuadro); if (arrastra) return; const s = fuente.suena(); if (s || cuadro.s) pinta(fuente.ahora()); if (s !== cuadro.s) estado(); cuadro.s = s; }

  // ---- El final ----
  let final = null;
  const limpio = (t) => t.replace(/[\s,;.:]+$/, '');
  function quitaFinal() { if (final) { final.remove(); final = null; w.classList.remove('fin'); } }
  function acaba() {
    enVela(false); estado(); quitaFinal(); if (!vivo) return; const boton = (t, fn, cls = '') => tap(h('button', { class: 'btn ' + cls, type: 'button' }, t), fn), r = mic && mic.encendido() ? mic.resumen(versos) : null, cosas = [];
    if (mic && mic.encendido()) {
      if (!r) cosas.push(h('p', {}, 'Esta vez el micrófono casi no te ha oído. Prueba a acercarte un poco más.'));
      else {
        const con = r.versos.map((x, i) => ({ ...x, i, q: x.de ? x.bien / x.de : 0 })).filter((x) => x.de > 3).sort((a, b) => b.q - a.q || b.de - a.de), flojo = con[con.length - 1];
        if (r.corrida) cosas.push(h('p', {}, `La has cantado entera un poco más ${r.corrida > 0 ? 'aguda' : 'grave'}, sin perderte. Con «Tono» puedes ponerla donde te salga sola.`));
        else if (r.bien < r.de * 0.3) cosas.push(h('p', {}, 'Para ir más segura, sube la melodía de guía en las opciones y cántala con ella.'));
        else {
          cosas.push(h('p', { class: 'kc-van' }, h('b', {}, String(r.bien)), ` de ${r.de} notas afinadas`));
          if (con[0] && con[0].q > 0.5) cosas.push(h('p', {}, 'Lo que mejor te ha salido: ', h('em', {}, limpio(versos[con[0].i].texto))));
          if (flojo && flojo.q < 0.5 && flojo !== con[0]) cosas.push(tap(h('button', { class: 'kc-repasa', type: 'button' }, 'Repasar ', h('em', {}, limpio(versos[flojo.i].texto))), () => { salta(flojo.i); toca(); }));
        }
      }
    }
    final = h('div', { class: 'kc-fin', role: 'dialog', 'aria-label': 'Final' }, quieto() ? null : petalos(), h('div', { class: 'kc-fincaja' }, h('h2', {}, '¡Bravo!'), ...cosas, boton('Otra vez', () => { quitaFinal(); mic && mic.olvida(0); fuerza = null; fuente.salta(0); toca(); }), boton('Elegir otra canción', volver, 'claro')));
    w.append(final); w.classList.add('fin'); aplauso(); if (alFinal) alFinal(r);
  }

  // ---- Opciones ----
  function opciones() {
    const vel = Math.round((deCancion(id).vel || 1) * 100), caja = h('div', { class: 'in kc-op' }, h('h3', {}, 'A tu gusto'),
      mando('Velocidad', { min: 60, max: 120, paso: 1, valor: vel, iman: 100, dice: (x) => (x === 100 ? 'normal' : x + ' %'), al: (x) => { fuente.vel(x / 100); recuerdaDe(id, { vel: x / 100 }); } }),
      ...mas(), mic ? conmuta('Nombres de las notas', prefs().nombres, (v) => { recuerda({ nombres: v ? 1 : 0 }); }, 'Se ven al encender el micrófono') : null,
      tap(h('button', { class: 'btn mt', type: 'button', 'data-back': true }, 'Listo'), hideSheet));
    openSheet(caja);
  }

  const alOcultar = () => { if (document.hidden && fuente.suena()) pausa(); }, ob = new ResizeObserver(() => { visto = null; pinta(fuente.ahora(), true); });
  document.addEventListener('visibilitychange', alOcultar); ob.observe(letra); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => vivo && recoloca());
  fuente.alFin(acaba); estado(); pinta(0, true); cuadro();
  return () => { vivo = false; cancelAnimationFrame(raf); ob.disconnect(); document.removeEventListener('visibilitychange', alOcultar); if (mic) mic.suelta(); fuente.suelta(); enVela(false); hideSheet(); end(); };
}
