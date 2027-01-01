// Piezas de los juegos con sonido que usan varios: las campanas (js/ex/campanas.js y js/duelo/eco.js) y las grabaciones de ópera y de
// zarzuela de «Parejas» (js/ex/parejas.js y js/duelo/parejas.js). Los juegos de leer música están en js/ex/lectura.js.
import { h } from '../ui.js';
import { shuffle, sample, pick, clamp, esc } from '../util.js';
import { noteUp } from '../anim.js';
import { escalera } from '../niveles.js';
import * as S from '../sonido.js';
import { INSTR, PERC } from '../sintes.js';
import { MELODIAS, notesOnly, phrases } from '../melodias.js';
import { GRABACIONES, grabacion } from '../grabaciones.js';
import { suya, nombre } from '../mio-musica.js';

export const IC = {
  vol: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" fill-opacity=".14"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l10.5-6.5z"/></svg>',
  again: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4.5v4h4"/></svg>',
  note: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M9 17.5V6l10-2.5v11.5" fill="none" stroke="currentColor" stroke-width="2"/><ellipse cx="6.6" cy="17.6" rx="2.9" ry="2.3"/><ellipse cx="16.6" cy="15.1" rx="2.9" ry="2.3"/></svg>',
  wave: '<svg viewBox="0 0 48 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M4 12v0M10 8v8M16 4v16M22 9v6M28 2v20M34 7v10M40 10v4M46 12v0"/></svg>',
};
export const BELL = '<svg viewBox="0 0 64 72" aria-hidden="true"><path class="yoke" d="M24 7h16" stroke-width="5" stroke-linecap="round"/><path class="body" d="M32 9c-9.5 0-16 7.6-16 18.5V40c0 6-3.2 9.8-7.4 12.6-1.3.9-.7 2.9.9 2.9h45c1.6 0 2.2-2 .9-2.9C51.2 49.8 48 46 48 40V27.5C48 16.6 41.5 9 32 9z"/><path class="band" d="M14 46.5h36" stroke-width="2.4"/><path class="shine" d="M23 18c-2.5 3-3.6 7-3.6 11v9" stroke-width="2.6" stroke-linecap="round" fill="none"/><circle class="clap" cx="32" cy="61" r="5.2"/></svg>';
export const HANDBELL = '<svg viewBox="0 0 48 64" aria-hidden="true"><rect class="handle" x="20" y="3" width="8" height="17" rx="3.5"/><path class="body" d="M24 19c-8 0-13 6-13 14.5v9.5c0 4-2.2 6.6-5 8.4-1 .7-.5 2.1.7 2.1h34.6c1.2 0 1.7-1.4.7-2.1-2.8-1.8-5-4.4-5-8.4v-9.5C37 25 32 19 24 19z"/><circle class="clap" cx="24" cy="58" r="3.6"/></svg>';
export const ECO_COL = ['#0B5D3B', '#1F4E9C', '#B7832A', '#A8443A', '#6B3A63', '#2E7D86', '#6F7F2A', '#59616B'];

export const flash = (el, cls = 'on', ms = 380) => { el.classList.add(cls); setTimeout(() => el.classList.remove(cls), ms); };

// ---------- El eco de campanas entre varios ----------
// El toque no es al azar: es el comienzo de una melodía de verdad, con una campana por cada nota distinta.
// Nota de la melodía → nota de campana: se lleva a una altura en la que las campanas suenan claras
const ecoShift = (ms) => { const mid = (Math.min(...ms) + Math.max(...ms)) / 2; return Math.round(70 - mid); };
// Las primeras notas de una melodía que se pueden tocar con N campanas como mucho. cambios: cuántas veces se pasa de una
// campana a otra (repetir la misma no cuesta memoria); mide lo difícil que es recordar el toque
export function toque(mel, from, N, cambios) {
  const ns = notesOnly(phrases(mel).slice(from).flat());
  const set = new Set(), cut = []; // cut: finales posibles, con los cambios que llevan
  let ch = 0;
  for (let i = 0; i < ns.length && i < 20; i++) {
    if (!set.has(ns[i].m) && set.size === N) break;
    set.add(ns[i].m);
    if (i && ns[i].m !== ns[i - 1].m) ch++;
    const nx = ns[i + 1];
    if (nx && nx.m === ns[i].m && nx.ph === ns[i].ph) continue; // no se corta entre dos notas iguales
    cut.push({ n: i + 1, ch, fin: !nx || nx.ph !== ns[i].ph });
  }
  // Mejor acabar donde acaba una frase, si no se aparta mucho de lo pedido
  const best = cut.filter((c) => c.n > 3 && Math.abs(c.ch - cambios) <= 1).sort((x, y) => (y.fin - x.fin) * 2 + Math.abs(x.ch - cambios) - Math.abs(y.ch - cambios))[0];
  if (!best) return null;
  const seg = ns.slice(0, best.n), pitches = [...new Set(seg.map((x) => x.m))].sort((x, y) => x - y);
  if (pitches.length < 3) return null;
  const sh = ecoShift(pitches);
  return { notes: pitches.map((m) => m + sh), seq: seg.map((x) => pitches.indexOf(x.m)), durs: seg.map((x, i) => (ns[i + 1] ? ns[i + 1].t - x.t : x.d)), sh };
}
// Lo que dura cada campanada: el ritmo de la melodía, sin notas demasiado cortas ni demasiado largas. step: duración media
export const ecoTimes = (durs, step) => {
  const mean = durs.reduce((a, x) => a + x, 0) / durs.length;
  return durs.map((d) => clamp((d / mean) * step, step * 0.55, step * 1.9));
};
export const ecoEvents = (notes, seq, times) => { let t = 0; return seq.map((b, k) => { const e = { inst: 'campana', m: notes[b], t, d: times[k] + 0.7, vel: 0.8 }; t += times[k]; return e; }); };
// Al completar el toque, la melodía entera (hasta unos quince segundos), con la campana que haya para cada nota
export function ecoAll(id, from, sh, spb, secs = 15) {
  const mel = MELODIAS.find((m) => m.id === id), ph = phrases(mel).slice(from);
  const ns = []; let t0 = null;
  for (const p of ph) { const x = notesOnly(p); if (!x.length) continue; if (t0 == null) t0 = x[0].t; const end = x[x.length - 1]; if (ns.length && (end.t + end.d - t0) * spb > secs) break; ns.push(...x); }
  return ns.map((n) => ({ inst: 'campana', m: n.m + sh, t: (n.t - t0) * spb, d: n.d * spb + 0.6, vel: 0.8 }));
}
// La torre: una campana por nota, de la más grave (y más grande) a la más aguda
export function towerOf(notes, onPress) {
  const tower = h('div', { class: 'mu-tower n' + notes.length });
  const lo = notes[0], hi = notes[notes.length - 1];
  const bells = notes.map((m, i) => {
    const b = h('button', { class: 'mu-bell', type: 'button', style: { '--c': ECO_COL[i], '--z': (1 - 0.3 * (m - lo) / Math.max(7, hi - lo)).toFixed(3) }, 'aria-label': `Campana ${i + 1}`, html: BELL });
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); onPress(i); });
    b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPress(i); } });
    tower.append(b); return b;
  });
  const light = (i, ms = 420) => { if (i < 0) return; flash(bells[i], 'on', ms); noteUp(bells[i], ECO_COL[i]); };
  return { el: tower, bells, light, ring: (i) => { S.play('campana', notes[i], { vel: 0.8, dur: 1.5 }); light(i); } };
}

// ---------- Las grabaciones de «Parejas» ----------
// Cada pareja es un fragmento de una grabación real de ópera o de zarzuela (ver grabaciones.js).
// Con el nivel hay más parejas y, sobre todo, se parecen más entre sí: al principio cada una es de un tipo
// (un tenor, un coro, una banda…); al final son todas tenores, o todas orquestas.
const GRUPO = { tenor: 'hombre', barítono: 'hombre', bajo: 'hombre', soprano: 'mujer', mezzo: 'mujer', contralto: 'mujer', dúo: 'juntos', conjunto: 'juntos', coro: 'juntos', orquesta: 'orquesta', banda: 'orquesta' };
const GRAVES = (g) => g.tipo === 'barítono' || g.tipo === 'bajo';
// En los últimos niveles, todas las parejas salen de uno de estos montones
const PARECIDAS = [(g) => g.tipo === 'tenor', GRAVES, (g) => GRUPO[g.tipo] === 'mujer', (g) => GRUPO[g.tipo] === 'juntos', (g) => GRUPO[g.tipo] === 'orquesta'];
// p: parejas · u: cartas sueltas · v: en cuántas de las músicas se ve quién canta al darle la vuelta a la carta (9, todas)
// m: de cada grupo, como mucho · g: grupos distintos
export const PAREJAS = escalera({ p: 2, u: 0, v: 9, m: 1, g: 4 }, `
  u u p,u=0 u u                   v=4 v- v- v- v-              p,u=0 u u m=1.5 m=2             u p,u=0 u u g=3.7
  g=3.3 g=3 u p,u=0 m=2.5         m=3 u u g=2.7 g=2.5          g=2.2 g=2 u p,u=0 u             u u g=1.75,u=0 g=1.5 g=1.25
  g=1 u u u p,u=0                 u u u u`);
// Las que mejor suenan salen más a menudo. De zarzuela solo hay discos antiguos: su peso hace que salgan una o dos por partida
const PESO = { 1: 1, 2: 3, 3: 6 }, peso = (g) => (g.gen === 'z' ? 2 : PESO[g.cal]);
const alAzar = (l) => l.map((g) => [Math.random() ** (1 / peso(g)), g]).sort((a, b) => b[0] - a[0]).map((x) => x[1]);
let ultimas = []; // las de la partida anterior no se repiten
// [cuántas, de cada grupo como mucho, grupos distintos]
export function elegirMusica([p, max, grupos]) {
  const bolsa = GRABACIONES.filter((g) => !ultimas.includes(g.id));
  // Un solo fragmento de cada obra, para que no haya cuatro cartas con el mismo nombre
  const una = (l) => { const v = new Set(); return alAzar(l).filter((g) => !v.has(g.obra) && v.add(g.obra)); };
  let sel = null;
  for (let a = 0; a < 200; a++) {
    if (grupos === 1) {
      const pool = una(bolsa.filter(pick(PARECIDAS)));
      if (pool.length < p) continue;
      sel = pool.slice(0, p);
    } else {
      const gs = sample(['hombre', 'mujer', 'juntos', 'orquesta'], grupos), n = {};
      sel = [];
      for (const g of una(bolsa)) { const k = GRUPO[g.tipo]; if (sel.length < p && gs.includes(k) && (n[k] || 0) < max) { n[k] = (n[k] || 0) + 1; sel.push(g); } }
      if (sel.length < p) continue;
    }
    // Que haya de las dos cosas: ópera y zarzuela
    const z = sel.filter((g) => g.gen === 'z').length;
    if (a > 60 || (z && z < p)) break;
  }
  if (!sel || sel.length < p) return null;
  ultimas = sel.map((g) => g.id);
  return sel.map((g) => ({ clip: g.id }));
}
// Sin conexión suenan las grabaciones que ya estén guardadas en el móvil y, si no llegan, instrumentos
const SUPLENTES = ['piano', 'violin', 'campana', 'guitarra', 'flauta', 'trompeta', 'marimba', 'organo', 'arpa', 'clarinete', 'xilofono', 'campanilla'];
// Prepara la música de una partida. Devuelve cuántas parejas se han quedado en instrumento
export async function cargarMusica(toks) {
  const ids = () => toks.filter((t) => t.clip).map((t) => t.clip);
  let mal = await S.prepareClips(ids());
  if (mal.length) {
    const otras = shuffle(await S.savedClips(GRABACIONES.map((g) => g.id).filter((id) => !ids().includes(id))));
    toks.forEach((t, k) => { if (mal.includes(t.clip) && otras.length) toks[k] = { clip: otras.pop() }; });
    mal = await S.prepareClips(ids());
    toks.forEach((t, k) => { if (mal.includes(t.clip)) toks[k] = { inst: SUPLENTES[k % SUPLENTES.length] }; });
  } else S.saveClips(GRABACIONES.map((g) => g.id));
  for (const t of toks) if (t.inst) await S.prepare(tokenEvents(t).map((e) => [e.inst, e.m]));
  return mal.length;
}
export function tokenEvents(tok) {
  if (PERC[tok.inst]) return [0, 0.22, 0.44].map((t, i) => ({ inst: tok.inst, m: null, t, d: 0.3, vel: i === 2 ? 0.9 : 0.75, ring: true }));
  const mel = tok.notes || [60, 64, 67];
  const st = tok.notes ? 0.3 : 0.22;
  return mel.map((m, i) => ({ inst: tok.inst, m, t: i * st, d: i === mel.length - 1 ? 0.7 : st, vel: 0.8 }));
}
// Suena la carta. Promesa: true si llega al final
export const sonar = (tok) => (tok.clip ? S.clip(tok.clip) : S.seq(tokenEvents(tok), { lead: 0.04 }));
// Lo que se lee en la carta encontrada y debajo del tablero
export const tokenLabel = (tok) => (suya(tok) ? nombre(tok.clip) : tok.clip ? grabacion[tok.clip].obra.replace('Lammermoor', 'Lammer\u00admoor') : (INSTR[tok.inst] || PERC[tok.inst]).name);
export const tokenTitle = (tok) => { if (suya(tok)) return `<b>${esc(nombre(tok.clip))}</b>`; if (!tok.clip) return tokenLabel(tok); const g = grabacion[tok.clip]; return g.titulo ? `<b>${g.titulo}</b>, de ${g.obra}` : `<b>${g.obra}</b>, de ${g.autor}`; };
