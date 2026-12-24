// Pasear por el pueblo en primera persona: la palanca, el letrero de «Tu casa» y lo que pasa al tocar un edificio o a un vecino.
// La cámara y por dónde se puede andar están en pueblo3d.js y pueblo-pie.js. La vista es la misma del pueblo, sin cargar nada más.
import { visitable } from './visitas/visitas.js';
import { h, tap, toast } from './ui.js';
import { get, set } from './store.js';
import { byId, K_ERMITA, ERMITA } from './pueblo-datos.js';
import { ponPalo } from './andar.js';
import { dicho, SALUDO } from './gente-tarjeta.js';

const AFINA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/></svg>';
const CASA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11.500 12 5l8 6.500"/><path d="M6.500 10v9h11v-9"/><path d="M10 19v-5h4v5"/></svg>', ARRIBA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7.500 9 5l6 2.500L21 5v11.500L15 19l-6-2.500L3 19z"/><path d="M9 5v11.500M15 7.500V19"/></svg>';
const FLECHA = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`, SALA = { entrada: 'En el zaguán', sala: 'En la sala', comedor: 'En el comedor', cocina: 'En la cocina', despensa: 'En la despensa', paso: 'En el pasillo', dormitorio: 'En un dormitorio', gabinete: 'En el gabinete', alcoba: 'En una alcoba', aseo: 'En el aseo', patio: 'En el patio' };
const una = (l) => l[Math.floor(Math.random() * l.length)];
// Según la luz elegida para el pueblo; si va con la hora, según la hora
export const saludo = () => { const l = get('puebloLuz', 'auto'), x = l === 'noche' ? 22 : l === 'manana' ? 10 : l === 'tarde' || l === 'atardecer' ? 18 : new Date().getHours(); return x < 6 || x >= 21 ? 'Buenas noches' : x < 14 ? 'Buenos días' : 'Buenas tardes'; };

const con = (n, t) => (n ? `${n}: «${t}»` : t);
// Lo que contesta un vecino al tocarlo: [grabación, texto]
function contesta(p) {
  const s = saludo(), k = SALUDO[s], nino = p && p.ficha && p.ficha.edad < 0.5;
  return una(nino ? [[k, `¡${s}!`], ['adios_v', '¡Adiós, vecina!'], ['adios_a', '¡Adiós, alcaldesa!'], ['hola', '¡Hola!']] : [[k, `¡${s}!`], [`${k}_v`, `${s}, vecina.`], [`${k}_a`, `${s}, alcaldesa.`], ['adios_a', '¡Adiós, alcaldesa!'], ['adios_v', '¡Adiós, vecina!'], k === 'noches' ? [k, `¡${s}!`] : ['paseo', '¿De paseo? ¡Buen día hace!'], ['dios', '¡Vaya usted con Dios!']]);
}

// mio(p, texto): al tocar a uno de los personajes creados por Nuria · suyo: cómo se llama el de ella
// habla(persona, grabaciones): que se oiga lo que se lee
// pide(n): si ese vecino quiere algo, lo atiende y devuelve true · en: { x, z, giro }, para seguir donde se dejó
// view: la vista del pueblo · casa: índice del edificio donde se vive (o -1) · ante: el edificio ante el que se empieza, si no es ese · titulo(txt): para la cabecera · desde: 'casa' si se sale por su puerta
export function pasear({ root, view, t, casa, desde, titulo, en = null, ante = -1, alEntrar, alAcabar, mio = null, suyo = '', pide = null, habla = null, afina = null }) {
  const palo = h('div', { class: 'cs-palo', 'aria-hidden': 'true' }, h('i', {})), entra = h('button', { class: 'pv-build', type: 'button', hidden: true, html: `${CASA}<span>Entrar en casa</span>` }), sube = h('button', { class: 'pv-harvest cs-anda', type: 'button', html: `${ARRIBA}<span>Ver desde arriba</span>` });
  const letrero = h('button', { class: 'cs-letrero', type: 'button', hidden: true }), arr = h('button', { class: 'pv-harvest cs-anda', type: 'button', html: `${FLECHA('M12 19V6M6.500 11.500 12 6l5.500 5.500')}<span>Subir</span>` }), aba = h('button', { class: 'pv-harvest cs-anda', type: 'button', html: `${FLECHA('M12 5v13M6.500 12.500 12 18l5.500-5.500')}<span>Bajar</span>` }), calle = h('button', { class: 'pv-harvest cs-anda', type: 'button', html: `${FLECHA('M11 4H5v16h6M20 12H10M16.500 8.500 20 12l-3.500 3.500')}<span>Salir a la calle</span>` });
  const hud = h('div', { class: 'cs-hud' }, palo, h('div', { class: 'cs-hudr' }, entra, arr, aba, calle, sube)); let den = null; // den: la casa a medida en la que se está
  const enCasa = (s) => { den = s && s.dentro ? s : null; arr.hidden = !den || den.k >= den.tope; aba.hidden = !den || den.k <= 0; calle.hidden = !den; sube.hidden = !!den; titulo(den ? den.titulo || (den.azotea ? 'En la azotea' : SALA[den.sala] || 'Dentro de la casa') : 'A pie'); if (den && !get('puebloDentro', 0)) { set('puebloDentro', 1); toast('Arrastra para mirar y toca el suelo de otra habitación para ir a ella.', 4200); } }; let voy = false, vivo = true, raf = 0;
  const vecino = (v) => {
    if (v.coche || v.perro || v.burro) { toast(v.coche ? 'Pasa un coche. ¡Cuidado!' : v.perro ? 'Mueve el rabo y te huele la mano.' : 'El burro ni se inmuta.', 2200); return; }
    if (v.mio && mio) { const d = dicho(v.mio, { n: suyo, saludo: saludo() }); mio(v.mio, d.texto); if (habla && v.quien) habla(v.quien, d.claves); return; }
    if (v.n >= 0 && pide && pide(v.n)) { if (habla && v.quien) habla(v.quien, [SALUDO[saludo()]]); return; }
    if (v.quien && v.quien.puesto && v.quien.puesto.callado) { const que = v.quien.puesto.callado; toast(`${v.nombre || 'Nazareno'}: ${que === 1 ? 'va en la procesión y no puede pararse.' : que}`, 2200); return; }
    if (v.dice) { toast(con(v.nombre, v.dice), 3200); if (habla && v.quien) habla(v.quien, [SALUDO[saludo()]]); return; }
    const [k, x] = contesta(v.quien); toast(con(v.nombre, x), 2200); if (habla && v.quien) habla(v.quien, [k]);
  };
  const ok = view.andar({ k: ante !== -1 ? ante : casa, en, desde, cuadro: () => mira(), vecino, suya: (k) => k === casa, casa: enCasa, edificio: (k) => { const o = k === K_ERMITA ? { ...t.ermita, b: ERMITA } : t.objs[k]; voy = k === casa; if (o && k !== casa && (o.L || visitable(o) || o.b === 'futbol')) toast(o.L ? 'Está abierta. Puedes pasar.' : `${o.n || byId[o.b].name}. Puedes pasar.`, 1800); else if (o) toast(k === casa ? 'Tu casa.' : o.n ? `${o.n} · ${byId[o.b].name}` : byId[o.b].name, 1800); } });
  if (!ok) { toast('Todavía no hay calles por las que pasear.'); return null; }
  const aj = afina && h('button', { class: 'pv-tool cs-afina', type: 'button', 'aria-label': 'Calidad de los gráficos', html: AFINA }); if (aj) { tap(aj, afina); root.append(aj); }
  root.classList.add('pv-pie'); root.append(letrero, hud); ponPalo(palo, () => view.pie && view.pie.paseo, () => { voy = false; }); titulo('A pie'); enCasa(null); tap(arr, () => view.planta(den.k + 1), 200); tap(aba, () => view.planta(den.k - 1), 200); tap(calle, () => view.salir(), 200);
  const e = () => view.pie.paseo.e;
  function mira() { cancelAnimationFrame(raf); raf = requestAnimationFrame(pinta); }
  let pasos = 0; function pinta() {
    if (!vivo || !view.pie || casa < 0) return; if (den) { letrero.hidden = entra.hidden = true; return; } const q = view.letrero(casa); if (!q) return; const cerca = q.d < 0.24; entra.hidden = !cerca; const W = root.clientWidth, H = root.clientHeight, ver = q.de && !cerca && q.x > -40 && q.x < W + 40 && q.y > -200;
    letrero.hidden = !ver; if (ver) { const m = Math.max(1, Math.round(q.d * 10)); if (m !== pasos) { pasos = m; letrero.innerHTML = `Tu casa<small>${m} m</small>`; } const w = letrero.offsetWidth; letrero.style.transform = `translate(${Math.round(Math.max(8, Math.min(W - w - 8, q.x - w / 2)))}px,${Math.round(Math.max(84, Math.min(H - 240, q.y - 46)))}px)`; }
    if (voy && e().frenado) voy = false; if (voy && q.d < 0.1 && !e().ruta) { voy = false; alEntrar(); }
  }
  tap(letrero, () => { const q = view.letrero(casa); if (q && view.pie.paseo.ve(q.p.x, q.p.z, q.p.giro)) voy = true; else toast('Desde aquí no hay paso. Prueba por otra calle.'); }); tap(entra, () => alEntrar()); const fuera = () => { if (!vivo) return; vivo = false; cancelAnimationFrame(raf); view.andar(null); hud.remove(); letrero.remove(); if (aj) aj.remove(); root.classList.remove('pv-pie'); alAcabar(); }; tap(sube, fuera);
  mira(); if (!get('puebloPaseo', 0)) { set('puebloPaseo', 1); toast('Arrastra para mirar alrededor. Toca el suelo para ir hasta allí y toca otra vez para pararte, o usa la palanca.', 5200); }
  return { fuera, cierra() { vivo = false; cancelAnimationFrame(raf); } };
}
