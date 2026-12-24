// Ver de cerca lo que hay en los cines, el teatro y el museo del pueblo: la película con su piano, la función cantada, o los cuadros uno a uno, que se pueden ampliar.
// Funciona también sin 3D. Va en la hoja de siempre (#sheet), así que el gesto de volver del móvil la cierra.
import { h, tap, ICON, openSheet, hideSheet } from '../ui.js';
import { C } from '../content.js';
import { settings } from '../store.js';
import { zoomable } from '../zoom.js';
import { calla as callaMusica } from '../musica-fondo.js';
import { dejaOir, seOye } from '../ambiente-volumen.js';
import { PELIS, FUNCIONES } from './cartelera.js';
import { cartelPeli, cartelFuncion } from './carteles.js';
import { pintaDecorado } from './decorados.js';
import { ELENCO, figura } from './figuras.js';
import { trae, peliDe, cantoDe, fotoDe, imagen, carton, visor } from './proyector.js';

const PLAY = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.2v13.6a1 1 0 0 0 1.500.86l11-6.800a1 1 0 0 0 0-1.720l-11-6.800A1 1 0 0 0 8 5.200z"/></svg>', ATRAS = ICON.back, SIG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>';
const quieto = () => document.documentElement.classList.contains('rm'), suena = () => settings().sound !== false;
const lienzo = (w, hh, f) => { const c = h('canvas', { width: w, height: hh, 'aria-hidden': 'true' }); f(c.getContext('2d'), w, hh); return c; };
const SIN = 'No se ha podido descargar. La primera vez hace falta conexión; después se queda guardada.';

// ---------- La película ----------
function pasaPeli(caja, p, alAcabar, alCambiar) {
  let vivo = true, listo = false, quiere = true; const v = h('video', { playsinline: true, class: 'ct-video', 'aria-label': `${p.titulo}, película muda` }), c = lienzo(960, 720, (g, w, hh) => carton(g, [[p.titulo, 156, 40, 700], [`de ${p.de}`, 210, 19, 500], [String(p.anyo), 246, 19, 500]], w, hh)), aviso = h('p', { class: 'ct-aviso' }, 'Preparando el proyector…'); c.className = 'ct-carton'; caja.classList.add('ct-4x3'); caja.append(v, c, aviso);
  v.muted = !suena(); const t0 = performance.now(), echa = () => { if (!vivo || !quiere) return; v.play().then(() => { caja.classList.add('ct-luz'); alCambiar(); }).catch(() => { quiere = false; alCambiar(); }); };
  trae(peliDe(p.id)).then((u) => { if (!vivo) return; v.src = u; listo = true; aviso.remove(); setTimeout(echa, Math.max(0, 2600 - (performance.now() - t0))); }).catch(() => { if (vivo) { aviso.textContent = SIN; quiere = false; alCambiar(); } }); v.onerror = () => { if (vivo && v.src) { aviso.textContent = 'Este aparato no puede poner la película.'; caja.append(aviso); quiere = false; alCambiar(); } }; v.onended = () => { quiere = false; caja.classList.remove('ct-luz'); const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); carton(g, [['Fin', 184, 62, 700]], 960, 720); alAcabar(); alCambiar(); };
  return { get anda() { return quiere; }, alterna() { quiere = !quiere; if (!listo) return alCambiar(); if (quiere) { if (v.ended) v.currentTime = 0; echa(); } else v.pause(); alCambiar(); }, para() { v.pause(); }, sigue() { if (quiere && listo) echa(); }, suelta() { vivo = false; v.pause(); v.removeAttribute('src'); v.load(); } };
}

// ---------- La función ----------
const TELA = [0x7A1420, 0x8E1B28, 0x6A101A];
function telonero(g, w, hh, ab) { // la embocadura, y el telón abierto de 0 a 1
  const m = w * 0.055, a = 1 - ab, W = w / 2 - m, n = 11; for (const s of [-1, 1]) { const x0 = s < 0 ? m : w - m, an = W * (0.13 + 0.87 * a) + 2; for (let i = 0; i < n; i++) { const x = x0 - s * (an * (i / n)) - (s > 0 ? an / n : 0) * 1, b = an / n + 1; g.fillStyle = '#' + TELA[i % 3].toString(16); g.fillRect(s < 0 ? x : x0 - an * ((i + 1) / n), 0, b, hh * 0.93); const q = g.createLinearGradient(s < 0 ? x : x0 - an * ((i + 1) / n), 0, (s < 0 ? x : x0 - an * ((i + 1) / n)) + b, 0); q.addColorStop(0, 'rgba(0,0,0,.34)'); q.addColorStop(0.45, 'rgba(255,170,150,.16)'); q.addColorStop(1, 'rgba(0,0,0,.3)'); g.fillStyle = q; g.fillRect(s < 0 ? x : x0 - an * ((i + 1) / n), 0, b, hh * 0.93); } g.fillStyle = '#D9AE57'; g.fillRect(s < 0 ? x0 : x0 - an, hh * 0.905, an, hh * 0.014); }
  const y = hh * 0.13; for (let i = 0; i < 9; i++) { const x = m + ((w - 2 * m) * i) / 9, b = (w - 2 * m) / 9; g.fillStyle = '#' + TELA[i % 3].toString(16); g.beginPath(); g.moveTo(x, 0); g.lineTo(x + b, 0); g.lineTo(x + b, y * 0.72); g.quadraticCurveTo(x + b / 2, y * 1.4, x, y * 0.72); g.fill(); g.strokeStyle = '#D9AE57'; g.lineWidth = hh * 0.008; g.beginPath(); g.moveTo(x + b, y * 0.72); g.quadraticCurveTo(x + b / 2, y * 1.4, x, y * 0.72); g.stroke(); }
  const oro = (x, yy, a1, b1, v) => { const q = v ? g.createLinearGradient(x, 0, x + a1, 0) : g.createLinearGradient(0, yy, 0, yy + b1); q.addColorStop(0, '#8A6428'); q.addColorStop(0.4, '#F0D28C'); q.addColorStop(1, '#94692A'); g.fillStyle = q; g.fillRect(x, yy, a1, b1); }; oro(0, 0, m, hh, 1); oro(w - m, 0, m, hh, 1); oro(0, 0, w, hh * 0.035); g.fillStyle = '#3A2018'; g.fillRect(0, hh * 0.94, w, hh * 0.06); oro(0, hh * 0.935, w, hh * 0.012); for (let i = 0; i < 9; i++) { const x = w * (0.12 + i * 0.095), q = g.createRadialGradient(x, hh * 0.93, 0, x, hh * 0.93, hh * 0.1); q.addColorStop(0, 'rgba(255,226,150,.5)'); q.addColorStop(1, 'rgba(255,226,150,0)'); g.fillStyle = q; g.fillRect(x - hh * 0.1, hh * 0.83, hh * 0.2, hh * 0.1); g.fillStyle = '#F2CC62'; g.beginPath(); g.arc(x, hh * 0.94, hh * 0.014, Math.PI, 0); g.fill(); }
}
function pasaFuncion(caja, f, alAcabar, alCambiar) {
  const w = 1000, hh = 600, m = w * 0.055, c = h('canvas', { width: w, height: hh, class: 'ct-escena', role: 'img', 'aria-label': `${f.titulo}: ${f.numero}` }), g = c.getContext('2d'), fondo = lienzo(w - 2 * m, 534, (q, a, b) => pintaDecorado(q, a, b, f.deco)), aviso = h('p', { class: 'ct-aviso' }, 'Los músicos están afinando…'), rm = quieto(); caja.classList.add('ct-5x3'); caja.append(c, aviso);
  let vivo = true, raf = 0, ab = 0, quiere = true, listo = false, ant = performance.now(), t = 0, seg = 0, pinto = 0, fin = false; const a = new Audio(); a.preload = 'auto'; a.muted = !suena();
  const echa = () => { if (!vivo || !quiere) return; a.play().then(alCambiar).catch(() => { quiere = false; alCambiar(); }); };
  function pinta() { g.fillStyle = '#2A1612'; g.fillRect(0, 0, w, hh); g.drawImage(fondo, m, 0); const q = g.createLinearGradient(0, 500, 0, 566); q.addColorStop(0, 'rgba(60,34,20,0)'); q.addColorStop(0.35, 'rgba(60,34,20,.75)'); q.addColorStop(1, 'rgba(96,58,34,.95)'); g.fillStyle = q; g.fillRect(m, 500, w - 2 * m, 66); const L = ELENCO[f.id] || [], voz = seg ? 0.35 + 0.65 * Math.abs(Math.sin(t * 5.3) * Math.sin(t * 1.7 + 0.6)) : 0; for (const [quien, x, mu, can] of L) figura(g, quien, w * (0.09 + x * 0.82), 554 - (can && L.length > 3 ? 0 : 6), 272, t, rm ? 0 : mu * (seg ? 1 : 0.35), seg ? can || 0 : 0, voz); if (ab < 0.999 || fin) { g.fillStyle = `rgba(20,8,14,${0.5 * (1 - ab)})`; g.fillRect(m, 0, w - 2 * m, 566); } telonero(g, w, hh, ab); }
  function paso(ya) { raf = requestAnimationFrame(paso); if (ya - pinto < 38) return; const dt = Math.min(0.1, (ya - ant) / 1000); ant = pinto = ya; seg = listo && !a.paused && !a.ended; t += dt; const meta = fin || !listo ? 0 : 1, antes = ab; ab = rm ? meta : Math.max(0, Math.min(1, ab + Math.sign(meta - ab) * dt * 0.55)); if (rm && antes === ab && pinta.hecho === `${seg}${ab}`) return; pinta.hecho = `${seg}${ab}`; pinta(); }
  pinta(); raf = requestAnimationFrame(paso); trae(cantoDe(f.id)).then((u) => { if (!vivo) return; a.src = u; listo = true; aviso.remove(); setTimeout(echa, 900); alCambiar(); }).catch(() => { if (vivo) { aviso.textContent = SIN; quiere = false; alCambiar(); } }); a.onended = () => { fin = true; quiere = false; alAcabar(); alCambiar(); };
  return { get anda() { return quiere; }, alterna() { quiere = !quiere; if (!listo) return alCambiar(); if (quiere) { if (fin) { fin = false; a.currentTime = 0; } echa(); } else a.pause(); alCambiar(); }, para() { a.pause(); }, sigue() { if (quiere && listo) echa(); }, suelta() { vivo = false; cancelAnimationFrame(raf); a.pause(); a.removeAttribute('src'); a.load(); } };
}

// ---------- El cuadro ----------
const metros = (x) => `${Math.round(x * 100)}`;
function cuelgaCuadro(caja, q, it) {
  let vivo = true; const im = h('img', { class: 'ct-cuadro', alt: it.label, referrerpolicy: 'no-referrer', decoding: 'async', draggable: 'false' }), aviso = h('p', { class: 'ct-aviso' }, 'Trayendo el cuadro…'), marco = h('div', { class: 'ct-marco', style: { '--r': (q.w / q.h).toFixed(4) } }, im); im.onload = () => { if (!vivo) return; marco.style.setProperty('--r', (im.naturalWidth / im.naturalHeight).toFixed(4)); aviso.remove(); }; let otra = !!it.orig; im.onerror = () => { if (otra) { otra = false; im.src = it.orig; } else { im.style.visibility = 'hidden'; aviso.textContent = 'Este cuadro no se ha podido traer. Hace falta conexión la primera vez.'; } };
  im.src = it.img; caja.classList.add('ct-pared'); caja.append(zoomable(marco, { max: 7 }), aviso); return { suelta() { vivo = false; } };
}

// que: 'peli', 'funcion' o 'expo' · id: por dónde se empieza (en 'expo', la exposición entera va en expo, y n es el cuadro) · alElegir(id): al cambiar de película o de función
export function abreVisor({ que, id, expo = null, n = 0, alElegir = () => {}, alCerrar = () => {} }) {
  const museo = que === 'expo', L = museo ? expo.cuadros.filter((q) => C.byId(q.id)) : que === 'peli' ? PELIS : FUNCIONES; if (!L.length) return null; let i = museo ? Math.min(n, L.length - 1) : Math.max(0, L.findIndex((x) => x.id === id)), pieza = null, vivo = true;
  const sala = h('div', { class: 'ct-pantalla' }), sobre = h('span', { class: 'ct-vs' }), tit = h('h2', { class: 'ct-vt' }), de = h('p', { class: 'ct-vd' }), txt = h('p', { class: 'ct-vx' }), cred = h('p', { class: 'ct-vc' }), tira = h('div', { class: 'ct-tiras', role: 'list' });
  const x = h('button', { class: 'ct-cierra', type: 'button', 'data-back': true, 'aria-label': 'Cerrar', html: ICON.close }), mando = (html, et, fn, mas = '') => { const b = h('button', { class: `ct-mando ${mas}`.trim(), type: 'button', 'aria-label': et, html }); tap(b, fn, 180); return b; };
  const pon = (k) => { i = (k + L.length) % L.length; muestra(); if (!museo) alElegir(L[i].id); }, ante = mando(ATRAS, museo ? 'Cuadro anterior' : 'Anterior', () => pon(i - 1)), sig = mando(SIG, museo ? 'Cuadro siguiente' : 'Siguiente', () => pon(i + 1)), pausa = museo ? null : mando(ICON.pause, 'Parar', () => pieza && pieza.alterna(), 'ct-grande'), cuenta = museo ? h('span', { class: 'ct-cuenta' }) : null;
  const pie = h('div', { class: 'ct-pie' }, h('div', { class: 'ct-datos' }, sobre, tit, de, txt, cred), tira), caja = h('div', { class: `ct-visor ct-v-${que}`, role: 'dialog', 'aria-modal': 'true', 'aria-label': museo ? expo.titulo : que === 'peli' ? 'Cine' : 'Teatro' }, h('div', { class: 'ct-sala' }, sala, h('div', { class: 'ct-mandos' }, ante, pausa || cuenta, sig)), pie, x);
  const cambia = () => { if (!pausa || !vivo) return; const si = pieza && pieza.anda; pausa.innerHTML = si ? ICON.pause : PLAY; pausa.setAttribute('aria-label', si ? 'Parar' : 'Seguir'); };
  const botones = L.map((q, k) => { const it = museo ? C.byId(q.id) : q, b = h('button', { class: 'ct-mini', type: 'button', role: 'listitem', 'aria-label': museo ? it.label : it.titulo }); if (museo) b.append(h('img', { src: it.img, alt: '', loading: 'lazy', decoding: 'async', referrerpolicy: 'no-referrer' })); else if (que === 'funcion') b.append(lienzo(150, 225, (g, w, hh) => cartelFuncion(g, w, hh, q))); else { const c = lienzo(150, 225, (g, w, hh) => cartelPeli(g, w, hh, q, null, k)); b.append(c); imagen(fotoDe(q.id)).then((im) => { if (vivo && im) cartelPeli(c.getContext('2d'), 150, 225, q, im, k); }); } tap(b, () => { if (k !== i) pon(k); }, 200); tira.append(b); return b; });
  function muestra() {
    if (pieza) pieza.suelta(); sala.className = 'ct-pantalla'; sala.innerHTML = ''; const q = L[i];
    if (museo) { const it = C.byId(q.id); sobre.textContent = expo.titulo; tit.textContent = it.label; de.textContent = it.caption || ''; txt.textContent = `Mide de verdad ${metros(q.h)} × ${metros(q.w)} cm.${it.texto ? ' ' + it.texto : ''}`; cred.textContent = matchMedia('(pointer:coarse)').matches ? 'Se amplía con dos dedos.' : 'Se amplía con la rueda del ratón.'; cuenta.textContent = `${i + 1} de ${L.length}`; pieza = cuelgaCuadro(sala, q, it); }
    else if (que === 'peli') { sobre.textContent = `Cine mudo · ${q.anyo}`; tit.textContent = q.titulo; de.textContent = `De ${q.de}`; txt.textContent = q.texto; const [pz, au, quien, lic] = q.piano; cred.textContent = `Al piano: ${pz}, de ${au}. Grabación: ${quien} (${lic}). Película de dominio público.`; pieza = pasaPeli(sala, q, () => {}, cambia); }
    else { sobre.textContent = `${q.gen} · ${q.anyo}`; tit.textContent = q.titulo; de.textContent = `De ${q.de}. «${q.numero}»`; txt.textContent = q.texto; cred.textContent = `Canta: ${q.canta}${q.grabado ? `. Grabado en ${q.grabado}` : ''}.${q.fuente ? ` ${q.fuente}` : ''}`; pieza = pasaFuncion(sala, q, () => {}, cambia); }
    botones.forEach((b, k) => b.classList.toggle('on', k === i)); const b = botones[i]; tira.scrollTo({ left: b.offsetLeft - tira.clientWidth / 2 + b.offsetWidth / 2, top: b.offsetTop - tira.clientHeight / 2 + b.offsetHeight / 2, behavior: quieto() ? 'auto' : 'smooth' }); cambia();
  }
  const teclas = (e) => { if (e.key === 'Escape') { e.preventDefault(); cierra(); } else if (e.key === 'ArrowRight') pon(i + 1); else if (e.key === 'ArrowLeft') pon(i - 1); else if (e.key === ' ' && pausa && document.activeElement !== pausa) { e.preventDefault(); pieza.alterna(); } }, alVer = () => { if (!pieza || !pieza.para) return; if (document.hidden) pieza.para(); else pieza.sigue(); };
  // Si la hoja se quita desde fuera (al cambiar de pantalla), que no siga sonando
  const mira = new MutationObserver(() => { if (!caja.isConnected) fuera(); });
  function fuera() { if (!vivo) return; vivo = false; mira.disconnect(); if (pieza) pieza.suelta(); pieza = null; document.removeEventListener('keydown', teclas); document.removeEventListener('visibilitychange', alVer); visor.abierto = false; dejaOir(antes); callaMusica('visor', false); alCerrar(); }
  function cierra() { if (!vivo) return; hideSheet(); fuera(); }
  tap(x, cierra); const sh = openSheet(caja, { modal: true }); mira.observe(sh, { childList: true }); document.addEventListener('keydown', teclas); document.addEventListener('visibilitychange', alVer); const antes = seOye(); if (!museo) { visor.abierto = true; dejaOir(0); } callaMusica('visor', true); muestra(); x.focus({ preventScroll: true });
  return { cierra };
}
