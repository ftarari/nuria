// Repaso de lo leído en un PDF. El lector avisa de los compases que no entiende, pero hay fallos de los que no se da cuenta:
// aquí se arregla el que tiene arreglo seguro y se buscan las señales de los demás, para que se comparen con el papel.
// Las otras dos señales, trazos sin nota y renglones que esconden voces, las da el lector (sospechas, en obrero.js)
import { lee } from './obra.js';

const hijos = (e, n) => [...e.children].filter((x) => x.tagName === n);
const dato = (e, n) => { const x = e.querySelector(':scope>' + n); return x ? x.textContent.trim() : ''; };
const altura = (n) => { const p = n.querySelector(':scope>pitch'); return p ? dato(p, 'step') + (+dato(p, 'alter') || 0) + dato(p, 'octave') : ''; };
const ata = (n, t) => [...n.querySelectorAll(':scope>tie')].some((x) => x.getAttribute('type') === t);

// Una casilla de repetición que sigue en el renglón de abajo sale cortada: se lleva hasta la barra que repite
function casillas(cs) {
  cs.forEach((c, i) => {
    const sig = cs[i + 1]; if (!sig) return;
    for (const b of hijos(c, 'barline')) {
      const f = b.querySelector(':scope>ending[type="discontinue"]'), r = hijos(sig, 'barline').find((x) => x.querySelector(':scope>repeat[direction="backward"]'));
      if (!f || f.getAttribute('number') !== '1' || !r || sig.querySelector('ending')) continue;
      const n = f.cloneNode(false); n.setAttribute('type', 'stop'); r.querySelector('repeat').before(n); f.remove(); if (!b.children.length) b.remove();
    }
  });
}

// Las notas de cada compás por voces, con lo que duran. L: lo que pide el compás, en negras
function reparto(cs) {
  let div = 1, L = 4;
  return cs.map((c) => {
    const voces = {}; let t = 0, max = 0;
    for (const e of c.children) {
      if (e.tagName === 'attributes') { div = +dato(e, 'divisions') || div; const x = e.querySelector(':scope>time'); if (x) L = (+dato(x, 'beats') * 4) / (+dato(x, 'beat-type') || 4) || L; continue; }
      const d = (+dato(e, 'duration') || 0) / div;
      if (e.tagName === 'backup') t -= d; else if (e.tagName === 'forward') t += d;
      else if (e.tagName === 'note' && !e.querySelector(':scope>grace') && !e.querySelector(':scope>chord')) { (voces[(dato(e, 'staff') || '1') + '/' + dato(e, 'voice')] ||= []).push(e); t += d; }
      max = Math.max(max, t);
    }
    return { voces, dura: Math.round(max * 1000) / 1000, L, vacio: !!c.querySelector('rest[measure]'), corte: !!c.querySelector('barline') };
  });
}

// Devuelve la partitura, con las casillas arregladas, y los compases dudosos (el primero es el 1)
export function repasa(xml, sospechas = []) {
  const d = lee(xml), dudas = new Set(sospechas);
  for (const p of d.querySelectorAll('score-partwise>part')) {
    const cs = hijos(p, 'measure'); casillas(cs);
    const r = reparto(cs), canta = p.querySelectorAll('lyric').length > 8;
    const usual = r.map((x) => x.dura).sort((a, b) => a - b)[r.length >> 1];
    r.forEach((x, i) => {
      // No dura lo que pide el compás, ni lo normal en la obra, ni lo que los de al lado. Un compás partido en dos no cuenta
      const a = r[i - 1], z = r[i + 1], es = (y) => Math.abs(x.dura - y) < 0.01, bien = (y) => es(x.L) || es(y) || es(usual) || es(x.L - y) || es(usual - y);
      if (a && z && !x.vacio && x.dura > 0 && a.dura > 0 && z.dura > 0 && !bien(a.dura) && !bien(z.dura) && !x.corte) dudas.add(i + 1);
      // La última nota de un compás se repite en el siguiente sin sílaba: al cantar, eso es una ligadura que se ha perdido
      if (canta && a) for (const [v, [n]] of Object.entries(x.voces)) {
        const l = a.voces[v], ant = l && l.at(-1);
        if (ant && altura(n) && altura(n) === altura(ant) && !n.querySelector('lyric') && !ata(n, 'stop') && [...l, ...x.voces[v]].some((m) => m.querySelector('lyric'))) dudas.add(i + 1);
      }
    });
  }
  return { xml: new XMLSerializer().serializeToString(d), dudas: [...dudas].sort((a, b) => a - b) };
}
