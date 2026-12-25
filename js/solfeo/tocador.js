// Toca las frases de las lecciones e ilumina cada nota al sonar: una voz o varias, con sus ligaduras, sus matices y el compás marcado
import { play, siNoAnda, SIN_SONIDO } from '../sonido.js';
import { toast } from '../ui.js';
import { midi } from './pauta.js';
import { dura, esNota, golpeDe, largoDe } from './grabado.js';
import * as V from './voces.js';

// Quién canta cada pentagrama, por la letra que lleva delante
const CUERDA = { S: 'soprano', C: 'contralto', A: 'contralto', T: 'tenor', B: 'bajo' };
const FUERZA = { pp: 0.3, p: 0.45, mp: 0.62, mf: 0.8, f: 1.08, ff: 1.35 };
// De una frase, lo que suena: las notas unidas, en una sola. Devuelve { suena: [{ i, p, t, d, k }], luces: [{ i, t, d }], barras, fin }
export function eventos(l) {
  const suena = [], luces = [], barras = [0]; let t = 0, une = null, k = 1, crece = null;
  const cierra = (hasta) => { if (!crece) return; const [t0, k0, s] = crece, l2 = suena.filter((e) => e.t >= t0 - 1e-6), fin = hasta != null ? hasta : k0 * (s > 0 ? 1.9 : 0.5); for (const e of l2) e.k = k0 + (fin - k0) * (e.t - t0) / Math.max(1e-6, t - t0); k = fin; crece = null; };
  l.forEach((n, j) => {
    const i = n.en != null ? n.en : j; // en una frase con repeticiones, qué nota del papel es (alargada)
    if (n.barra) { if (t > barras[barras.length - 1] + 1e-6) barras.push(t); return; }
    if (n.signo) { const s = n.signo; if (FUERZA[s]) { cierra(FUERZA[s]); k = FUERZA[s]; } else if (s === '<') { cierra(); crece = [t, k, 1]; } else if (s === '>') { cierra(); crece = [t, k, -1]; } else if (s === '.') { const q = l.slice(j + 1).find((x) => x.signo && FUERZA[x.signo]); cierra(q ? FUERZA[q.signo] : null); } return; }
    if (!esNota(n)) return;
    const d = dura(n); luces.push({ i, t, d });
    if (n.p) { if (une && une.p === n.p) une.d += d; else { une = { i, p: n.p, t, d, k, pic: n.pic, cal: n.cal }; suena.push(une); } if (!n.une) une = null; } else une = null;
    t += d;
  });
  cierra();
  return { suena, luces, barras, fin: t };
}
// Una frase tocada en otro orden de compases (repeticiones, da capo…): orden, los números de compás desde 0
export function alargada(l, orden) {
  const cs = [[]]; l.forEach((n, i) => { if (n.barra) { if (cs[cs.length - 1].some(esNota)) cs.push([]); } else if (!n.casilla) cs[cs.length - 1].push({ ...n, en: i }); });
  return orden.flatMap((k, j) => [...(j ? [{ barra: '|' }] : []), ...cs[k]]);
}
// Los pulsos que faltan en el primer compás si la frase empieza antes del uno
export function anacrusa(e, compas) { const L = largoDe(compas), a = e.barras.length > 1 ? e.barras[1] : L; return a < L - 1e-6 ? L - a : 0; }

export function tocador(cartel) {
  let turno = 0, corta = null, muerto = false, actual = null;
  const yo = { ini: 0, b: 1 };
  const espera = (s) => new Promise((ok) => setTimeout(ok, s * 1000));
  // Prepara el instrumento elegido y, si se dicen, las notas que van a sonar: [[cuerda, midi]…]
  const pidelo = (notas = null, timbre = null) => V.carga(timbre, notas).catch(() => {});
  // Con qué instrumento, lo decide voces.js. cuerda: quién la canta. acorde: va a la vez que otras de su cuerda, sin unirse a la de antes
  // Mientras no haya llegado al aparato, suena el piano de siempre, que no necesita descargar nada
  const suena = (m, t, d, vol = 0.6, { cuerda = 'contralto', acorde = false, timbre = null } = {}) => { if (V.hay(timbre || undefined)) V.nota(m, { t, d, vol, cuerda, acorde, timbre }); else play('piano', m, { at: t, dur: d, vel: vol * 1.2 }); };
  async function listo(notas, timbre) {
    const ac = V.begin(), mio = turno; if (!ac) return null;
    siNoAnda(() => { if (mio === turno && !muerto) toast(SIN_SONIDO, 6000); });
    // Si el audio no arranca, se queda aquí hasta que vuelva, hasta que se pare o hasta que se pida otra cosa
    if (ac.state !== 'running') await new Promise((ok) => { const ya = () => { if (corta === ya) corta = null; ok(); }; corta = ya; ac.resume().then(ya, ya); });
    await Promise.race([pidelo(notas, timbre), espera(1.2)]);
    return ac;
  }
  const di = (t) => { cartel.textContent = t; cartel.classList.remove('va'); if (t) { void cartel.offsetWidth; cartel.classList.add('va'); } };

  // voces: una frase o varias (listas de notas). dib: su dibujo. pulso: golpes por minuto. golpe: marcar el compás. cuenta: dar la entrada
  // noms: la letra de cada voz. timbre: el instrumento, si no es el de las lecciones. luces: iluminar cada nota al sonar ('todas': también las de las voces que callan). vols: cuánto suena cada voz (0, nada). hasta: [voz, nota] en la que se para. antes: lo que suena justo antes (el acorde y la nota)
  // alPulso(golpe, compás): en cada golpe. alNota(voz, nota, segundos): al empezar cada nota
  yo.toca = async (voces, dib, { pulso = 84, golpe = 0, cuenta = 0, vol = 0.6, vols = null, compas = [4, 4], hasta = null, luces = true, alPulso = null, alNota = null, noms = null, timbre = null } = {}) => {
    const mio = ++turno; V.calla(); if (corta) corta();
    if (dib) dib.querySelectorAll('.on').forEach((e) => e.classList.remove('on'));
    const varias = Array.isArray(voces[0]), E = (varias ? voces : [voces]).map(eventos), quien = (v) => (noms && CUERDA[noms[v]]) || 'contralto';
    const ac = await listo(E.flatMap((e, v) => e.suena.map((n) => [quien(v), midi(n.p)])), timbre); if (!ac || muerto || mio !== turno) return false;
    const gp = golpeDe(compas), L = largoDe(compas), b = 60 / pulso / gp;
    const falta = anacrusa(E[0], compas), por = Math.round(L / gp);
    let t = ac.currentTime + 0.15, fin = Math.max(...E.map((e) => e.fin)), vez = 0;
    if (hasta) { const n = E[hasta[0]].luces.find((x) => x.i === hasta[1]); fin = n.t + n.d; }
    if (cuenta) {
      const total = L + falta, si = () => mio === turno && !muerto && vez === 1; for (let k = 0; k * gp < total - 1e-6; k++) { const q = t + k * gp * b; V.golpe(q, k % por === 0); V.at(q, () => { if (si()) di(String(k % por + 1)); }); }
      t += total * b; V.at(t - 0.05, () => { if (si()) di(''); });
    }
    const marco = dib && dib.closest('.rueda'); if (marco) marco.scrollTo({ top: 0, behavior: 'smooth' });
    // Programa lo que queda por sonar desde un punto de la frase: al empezar, desde el principio; al seguir tras una pausa, desde la nota en la que se quedó
    const lanza = (ini, desde) => {
      const mia = ++vez, si = () => mia === vez && mio === turno && !muerto; yo.ini = ini; yo.b = b;
      for (let k = Math.ceil((falta + desde) / gp - 1e-6); k * gp - falta < fin - 1e-6; k++) { const q = ini + (k * gp - falta) * b; if (golpe) V.golpe(q, k % por === 0, golpe === true || golpe >= 1 ? 0.55 : golpe); if (alPulso) V.at(q, () => { if (si()) alPulso(k % por, Math.floor(k / por)); }); }
      let renglon = null;
      E.forEach((e, v) => {
        const k = vols ? vols[v] : 1;
        if (k > 0) for (const n of e.suena) {
          const de = Math.max(n.t, desde), a = Math.min(n.t + n.d, fin); if (a - de > 1e-6) suena(midi(n.p), ini + de * b, (a - de) * b * (n.pic ? 0.5 : 1), vol * n.k * k, { cuerda: quien(v), timbre });
          if (alNota && n.t > desde - 1e-6) V.at(ini + n.t * b, () => { if (si()) alNota(v, n.i, a > n.t ? (a - n.t) * b : 0); });
        }
        if (dib && luces) for (const n of e.luces) if (n.t < fin - 1e-6 && n.t > desde - 1e-6) {
          const el = dib.querySelector(varias ? `.pt-n[data-v="${v}"][data-i="${n.i}"]` : `.pt-n[data-i="${n.i}"]`); if (!el || (vols && !k && luces !== 'todas')) continue;
          V.at(ini + n.t * b, () => { if (!si()) return; el.classList.add('on'); const s = el.ownerSVGElement; if (s !== renglon) { if (renglon) s.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); renglon = s; } });
          V.at(ini + (n.t + n.d) * b - 0.04, () => { if (si()) el.classList.remove('on'); });
        }
      });
      V.at(ini + fin * b, () => { if (corta && si()) corta(); });
    };
    // La voz que manda (la más fuerte) decide en qué nota se retoma
    const guia = vols ? vols.indexOf(Math.max(...vols)) : 0; let quieto = null;
    actual = {
      pausa() {
        if (quieto != null) return; const x = Math.max(0, (V.now() - yo.ini) / b), n = E[guia].luces.filter((q) => q.t <= x + 1e-6).pop();
        quieto = n ? n.t : 0; vez++; V.calla(); di('');
      },
      sigue() { if (quieto == null) return; const d = quieto; quieto = null; if (dib) dib.querySelectorAll('.on').forEach((e) => e.classList.remove('on')); lanza(V.now() + 0.12 - d * b, d); },
      quieto: () => quieto != null,
    };
    await new Promise((ok) => { corta = () => { corta = null; actual = null; ok(); }; lanza(t, 0); });
    return mio === turno && !muerto;
  };
  yo.para = () => { turno++; V.calla(); if (corta) corta(); di(''); };
  // Parar un momento lo que suena y seguir por la misma nota. La promesa de toca() no se cumple hasta que acaba o se para del todo
  yo.pausa = () => { if (actual) actual.pausa(); };
  yo.sigue = () => { if (actual) actual.sigue(); };
  yo.quieto = () => !!actual && actual.quieto();
  const alt = (p) => (typeof p === 'number' ? p : midi(p));
  // Notas sueltas, una detrás de otra o a la vez: [[alturas], segundos]…
  yo.notas = async (l, { vol = 0.6 } = {}) => {
    const mio = ++turno; V.calla(); if (corta) corta(); const ac = await listo(l.flatMap(([ps]) => ps.map((p) => ['contralto', alt(p)]))); if (!ac || muerto || mio !== turno) return false;
    let t = ac.currentTime + 0.08; for (const [ps, d] of l) { for (const p of ps) suena(alt(p), t, d * 0.96, vol / Math.sqrt(ps.length), { acorde: ps.length > 1 }); t += d; }
    await new Promise((ok) => { corta = () => { corta = null; ok(); }; V.at(t, () => { if (corta && mio === turno) corta(); }); }); return mio === turno && !muerto;
  };
  yo.una = (p, d = 1.1) => { const ac = V.begin(); if (!ac) return; if (!V.hay()) pidelo(); suena(alt(p), ac.currentTime + 0.03, d); };
  yo.golpes = async (n, vueltas, pulso) => { ++turno; V.calla(); const ac = await listo(); if (!ac) return; const t = ac.currentTime + 0.1, b = 60 / pulso; for (let i = 0; i < n * vueltas; i++) V.golpe(t + i * b, i % n === 0, i % n === 0 ? 1.1 : 0.42); };
  yo.pidelo = pidelo; yo.di = di; yo.fin = () => { yo.para(); muerto = true; };
  return yo;
}
