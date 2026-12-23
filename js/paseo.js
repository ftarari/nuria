// Pasear por el pueblo en primera persona: la palanca, el letrero de «Tu casa» y lo que pasa al tocar un edificio o a un vecino.
// La cámara y por dónde se puede andar están en pueblo3d.js y pueblo-pie.js. La vista es la misma del pueblo, sin cargar nada más.
import { h, tap, toast } from './ui.js';
import { get, set } from './store.js';
import { byId } from './pueblo-datos.js';
import { ponPalo } from './andar.js';
import { frase } from './gente-tarjeta.js';

const CASA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11.500 12 5l8 6.500"/><path d="M6.500 10v9h11v-9"/><path d="M10 19v-5h4v5"/></svg>', ARRIBA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7.500 9 5l6 2.500L21 5v11.500L15 19l-6-2.500L3 19z"/><path d="M9 5v11.500M15 7.500V19"/></svg>';
const una = (l) => l[Math.floor(Math.random() * l.length)];
// Según la luz elegida para el pueblo; si va con la hora, según la hora
export const saludo = () => { const l = get('puebloLuz', 'auto'), x = l === 'noche' ? 22 : l === 'manana' ? 10 : l === 'tarde' || l === 'atardecer' ? 18 : new Date().getHours(); return x < 6 || x >= 21 ? 'Buenas noches' : x < 14 ? 'Buenos días' : 'Buenas tardes'; };

const con = (n, t) => (n ? `${n}: «${t}»` : t);

// mio(p, texto): al tocar a uno de los personajes creados por Nuria · suyo: cómo se llama el de ella
// view: la vista del pueblo · casa: índice del edificio donde se vive (o -1) · titulo(txt): para la cabecera · desde: 'casa' si se sale por su puerta
export function pasear({ root, view, t, casa, desde, titulo, alEntrar, alAcabar, mio = null, suyo = '' }) {
  const palo = h('div', { class: 'cs-palo', 'aria-hidden': 'true' }, h('i', {})), entra = h('button', { class: 'pv-build', type: 'button', hidden: true, html: `${CASA}<span>Entrar en casa</span>` }), sube = h('button', { class: 'pv-harvest cs-anda', type: 'button', html: `${ARRIBA}<span>Ver desde arriba</span>` });
  const letrero = h('button', { class: 'cs-letrero', type: 'button', hidden: true }), hud = h('div', { class: 'cs-hud' }, palo, h('div', { class: 'cs-hudr' }, entra, sube)); let voy = false, vivo = true, raf = 0;
  const ok = view.andar({ k: casa, en: null, desde, cuadro: () => mira(), vecino: (v) => (v.mio && mio ? mio(v.mio, frase(v.mio, { n: suyo, saludo: saludo() })) : toast(v.coche ? 'Pasa un coche. ¡Cuidado!' : v.perro ? 'Mueve el rabo y te huele la mano.' : v.burro ? 'El burro ni se inmuta.' : con(v.nombre, una([`¡${saludo()}!`, `${saludo()}, vecina.`, '¡Adiós, vecina!', '¿De paseo? ¡Buen día hace!', '¡Vaya usted con Dios!'])), 2200)), edificio: (k) => { const o = t.objs[k]; voy = k === casa; if (o) toast(k === casa ? 'Tu casa.' : byId[o.b].name, 1800); } });
  if (!ok) { toast('Todavía no hay calles por las que pasear.'); return null; }
  root.classList.add('pv-pie'); root.append(letrero, hud); ponPalo(palo, () => view.pie && view.pie.paseo, () => { voy = false; }); titulo('A pie');
  const e = () => view.pie.paseo.e;
  function mira() { cancelAnimationFrame(raf); raf = requestAnimationFrame(pinta); }
  let pasos = 0; function pinta() {
    if (!vivo || !view.pie || casa < 0) return; const q = view.letrero(casa); if (!q) return; const cerca = q.d < 0.24; entra.hidden = !cerca; const W = root.clientWidth, H = root.clientHeight, ver = q.de && !cerca && q.x > -40 && q.x < W + 40 && q.y > -200;
    letrero.hidden = !ver; if (ver) { const m = Math.max(1, Math.round(q.d * 10)); if (m !== pasos) { pasos = m; letrero.innerHTML = `Tu casa<small>${m} m</small>`; } const w = letrero.offsetWidth; letrero.style.transform = `translate(${Math.round(Math.max(8, Math.min(W - w - 8, q.x - w / 2)))}px,${Math.round(Math.max(84, Math.min(H - 240, q.y - 46)))}px)`; }
    if (voy && q.d < 0.1 && !e().ruta) { voy = false; alEntrar(); }
  }
  tap(letrero, () => { const q = view.letrero(casa); if (q && view.pie.paseo.ve(q.p.x, q.p.z, q.p.giro)) voy = true; else toast('Desde aquí no hay paso. Prueba por otra calle.'); }); tap(entra, () => alEntrar()); const fuera = () => { if (!vivo) return; vivo = false; cancelAnimationFrame(raf); view.andar(null); hud.remove(); letrero.remove(); root.classList.remove('pv-pie'); alAcabar(); }; tap(sube, fuera);
  mira(); if (!get('puebloPaseo', 0)) { set('puebloPaseo', 1); toast('Arrastra para mirar alrededor. Toca el suelo para ir hasta allí, o usa la palanca.', 5200); }
  return { fuera, cierra() { vivo = false; cancelAnimationFrame(raf); } };
}
