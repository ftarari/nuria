// El coro del pueblo cantando: cada voz de una partitura con el coro de la Sala de música (js/solfeo/voces.js), siempre con la «a», y, si se
// quiere, el acompañamiento: los instrumentos del karaoke (js/karaoke/banda.js) en los villancicos y el piano en las partituras que lo llevan.
// Las posiciones van en las unidades de la partitura (negras o segundos); los volúmenes, de 0 a 1.
import { begin, mezcla } from '../sonido.js';
import * as Voces from '../solfeo/voces.js';
import { arreglo } from '../karaoke/arreglo.js';
import { prepara, instrumentos, suena as golpea, fuerza } from '../karaoke/banda.js';

const PESO = { soprano: 0.72, mezzo: 0.62, contralto: 0.54, tenor: 0.46, bajo: 0.56, hombres: 0.52, otra: 0.55, piano: 0.62 }, LADO = { soprano: -0.45, mezzo: 0.1, contralto: 0.4, tenor: -0.2, bajo: 0.25, hombres: 0, otra: 0, piano: -0.1 };
const RESPIRA = 0.16; // lo que se quita al final de cada verso para tomar aire, en segundos
// Cuánto se oye cada voz si se destaca la de Nuria: 0, todas igual; 1, casi sola
const reparto = (v, mia, x) => (mia ? 1 + 0.8 * x : 1 - (v === 'bajo' ? 0.8 : 0.85) * x);

// P: una partitura (js/coro/partitura.js o js/coro/suyas.js) · destaca: cuánto se oye la voz de Nuria por encima de las demás
// banda: cuánto se oye el acompañamiento; sin decirlo, a capela
export function crearCanto(P, { destaca = 0, banda = null, vol = 1 } = {}) {
  const solo = banda == null, golpes = solo || !P.cancion ? [] : arreglo(P.cancion, P.sube).golpes.filter((g) => g.g !== 'guia'), seg = 60 / P.pulso, seguidas = P.voces.map((v) => v.clase === 'piano');
  const notas = P.voces.flatMap((v, k) => (seguidas[k] && solo ? [] : v.notas.map((x) => ({ ...x, k })))).sort((a, b) => a.t - b.t), cantan = seguidas.filter((x) => !x).length, bulto = Math.min(1.3, 2 / Math.sqrt(cantan || 1));
  let ac = null, G = null, reloj = 0, i = 0, j = 0, p0 = 0, t0 = 0, va = false, ha = 0, vivos = new Set(), alFin = null, sitio = [vol, 0, 18000], suelto = false;
  const en = (t) => p0 + (t - t0) / seg, cuando = (p) => t0 + (p - p0) * seg;
  const nivel = (k) => (seguidas[k] ? PESO.piano * banda * banda : PESO[P.voces[k].clase] * bulto * reparto(P.voces[k].clase, k === P.mia, destaca)), delGrupo = () => banda * banda * fuerza(P.cancion) * 0.36;
  const conLado = (x) => { const l = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(); if (l.pan) l.pan.value = x; return l; };
  function monta() {
    ac = begin(); if (!ac || G) return; G = {};
    G.vol = ac.createGain(); G.vol.gain.value = sitio[0]; G.corte = ac.createBiquadFilter(); G.corte.type = 'lowpass'; G.corte.Q.value = 0.4; G.corte.frequency.value = sitio[2]; G.lado = conLado(sitio[1]);
    G.vol.connect(G.corte); G.corte.connect(G.lado); G.lado.connect(Voces.mezcla()); // con el eco del coro
    G.v = P.voces.map((v, k) => { const g = ac.createGain(), l = conLado(LADO[v.clase] || 0); g.gain.value = solo && seguidas[k] ? 0 : nivel(k); g.connect(l); l.connect(G.vol); return g; });
    if (golpes.length) { G.banda = ac.createGain(); G.banda.gain.value = delGrupo(); G.fuera = ac.createGain(); G.fuera.gain.value = sitio[0]; G.banda.connect(G.fuera); G.fuera.connect(mezcla()); }
  }
  function calla() { Voces.calla(); const t = ac ? ac.currentTime : 0; for (const x of vivos) try { x.v.gain.cancelScheduledValues(t); x.v.gain.setTargetAtTime(0, t, 0.03); x.s.stop(t + 0.15); } catch (e) { /* ya había acabado */ } vivos.clear(); }
  function mira() {
    const t = ac.currentTime, tope = en(t + (document.hidden ? 1.2 : 0.35)); for (const x of vivos) if (x.fin < t) vivos.delete(x);
    for (; i < notas.length && notas[i].t < tope; i++) {
      const n = notas[i], s = cuando(n.t), d = n.d * seg - (n.fin ? Math.min(RESPIRA, n.d * seg * 0.25) : 0.01), pia = seguidas[n.k];
      if (s + d > t + 0.05) Voces.nota(n.n, { t: Math.max(t + 0.04, s), d, timbre: pia ? 'piano' : 'coro', cuerda: P.voces[n.k].clase, acorde: !!n.ac, acompana: pia, vol: 1, sale: G.v[n.k] });
    }
    for (; j < golpes.length && golpes[j].t < tope; j++) { const g = golpes[j], x = golpea(ac, g, Math.max(t + 0.002, cuando(g.t) + g.r), seg, G.banda); if (x) vivos.add(x); }
    if (en(t) > P.largo + P.cola) { para(); ha = 0; if (alFin) alFin(); }
  }
  function desde(p, falta = 0.15) { calla(); p0 = p; t0 = ac.currentTime + falta; i = 0; while (i < notas.length && notas[i].t + notas[i].d * 0.6 < p) i++; j = 0; while (j < golpes.length && golpes[j].t < p - 1e-6) j++; if (!reloj) reloj = setInterval(mira, 60); mira(); }
  function para() { if (!va) return; ha = Math.max(0, en(ac.currentTime)); va = false; clearInterval(reloj); reloj = 0; calla(); }
  const pon = (g, v, q = 0.08) => g.gain.setTargetAtTime(v, ac.currentTime, q);
  const yo = {
    P, largo: P.largo, seg, acompana: golpes.length > 0 || seguidas.some(Boolean),
    // Baja y prepara lo que va a sonar
    async carga() {
      monta(); if (!ac) throw new Error('sin sonido'); const de = (pia) => notas.filter((n) => seguidas[n.k] === pia).map((n) => [P.voces[n.k].clase, n.n]), pia = de(true);
      await Promise.all([Voces.carga('coro', de(false)), pia.length ? Voces.carga('piano', pia) : null, golpes.length ? prepara(instrumentos(P.cancion)) : null]);
    },
    suena: () => va, toca(p = ha) { if (suelto) return; monta(); va = true; desde(p); }, para, alFin(f) { alFin = f; },
    salta(p) { ha = p; if (va) desde(p); }, ahora: () => (va ? en(ac.currentTime - (ac.outputLatency || ac.baseLatency || 0)) : ha),
    destaca(x) { destaca = x; if (G) G.v.forEach((g, k) => { if (!seguidas[k]) pon(g, nivel(k)); }); },
    banda(x) { if (solo) return; banda = x; if (!G) return; if (G.banda) pon(G.banda, delGrupo()); G.v.forEach((g, k) => { if (seguidas[k]) pon(g, nivel(k)); }); },
    // De lejos se oye más bajo, más apagado y de un lado: volumen, lado (de -1 a 1) y hercios
    sitio(v, lado = 0, hz = 18000) { sitio = [v, lado, hz]; if (!G) return; pon(G.vol, v, 0.25); if (G.fuera) pon(G.fuera, v, 0.25); if (G.lado.pan) G.lado.pan.setTargetAtTime(lado, ac.currentTime, 0.2); G.corte.frequency.setTargetAtTime(Math.min(hz, ac.sampleRate * 0.45), ac.currentTime, 0.2); },
    suelta() { suelto = true; para(); if (G) { const L = [G.vol, G.corte, G.lado, ...G.v, G.banda, G.fuera].filter(Boolean); setTimeout(() => L.forEach((x) => x.disconnect()), 400); } G = null; },
  };
  Object.defineProperty(yo, 'dbg', { get: () => ({ mira, G, ac }) });
  return yo;
}
