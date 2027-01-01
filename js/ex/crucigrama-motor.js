// Motor del crucigrama: rellena una rejilla con palabras del banco, de modo que cada letra pertenezca a dos palabras.
// Trabaja con mapas de bits: para cada longitud, uno por posición y letra («las de cinco letras con una A en la tercera»).
// Coloca siempre en el hueco al que le quedan menos palabras posibles y, tras cada una, descarta en los demás las que ya no caben.
import { REJILLAS } from './crucigrama-rejillas.js';
import { pick, shuffle } from '../util.js';

// lista: [[palabra, peso]…]. Las de más peso se prueban antes
export function banco(lista) {
  const por = {};
  for (const [w, peso] of lista) (por[w.length] = por[w.length] || []).push({ w, peso });
  for (const n in por) {
    const l = por[n], W = Math.ceil(l.length / 32);
    const bits = Array.from({ length: +n }, () => ({}));
    const todas = new Uint32Array(W);
    l.forEach(({ w }, i) => {
      todas[i >> 5] |= 1 << (i & 31);
      for (let p = 0; p < w.length; p++) { const m = bits[p]; (m[w[p]] = m[w[p]] || new Uint32Array(W))[i >> 5] |= 1 << (i & 31); }
    });
    por[n] = { l, W, bits, todas };
  }
  return por;
}

// Huecos de una rejilla («..#..» por filas), con sus casillas en orden
export function huecos(filas) {
  const H = filas.length, W = filas[0].length, out = [];
  const negra = (r, c) => r < 0 || c < 0 || r >= H || c >= W || filas[r][c] === '#';
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
    if (negra(r, c)) continue;
    for (const [dr, dc] of [[0, 1], [1, 0]]) {
      if (!negra(r - dr, c - dc)) continue;
      const casillas = []; for (let k = 0; !negra(r + dr * k, c + dc * k); k++) casillas.push((r + dr * k) * W + c + dc * k);
      if (casillas.length > 1) out.push(casillas);
    }
  }
  return out;
}

const cuenta = (m) => { let n = 0; for (let x of m) { while (x) { x &= x - 1; n++; } } return n; };

// Devuelve las filas ya escritas, o null si no sale con ese número de intentos.
// fijas: { hueco: palabra } que deben ir sí o sí
export function rellena(filas, B, { intentos = 120, fijas = {} } = {}) {
  const S = huecos(filas), W = filas[0].length;
  if (S.some((s) => !B[s.length])) return null;
  const cruce = {};
  S.forEach((s, i) => s.forEach((c, p) => (cruce[c] = cruce[c] || []).push([i, p])));
  const dom = S.map((s) => B[s.length].todas), val = S.map(() => null), usadas = new Set();
  let quedan = intentos;

  // Quita de los huecos que cruzan lo que ya no cabe; false si alguno se queda sin palabras
  const ajusta = (cola, atras) => {
    while (cola.length) {
      const i = cola.pop(), b = B[S[i].length], d = dom[i];
      for (let p = 0; p < S[i].length; p++) {
        const otro = cruce[S[i][p]].find(([j]) => j !== i);
        if (!otro || val[otro[0]] !== null) continue;
        const [j, q] = otro, bj = B[S[j].length], vale = new Uint32Array(bj.W);
        for (const ch in b.bits[p]) {
          const x = b.bits[p][ch], y = bj.bits[q][ch];
          if (y && d.some((v, k) => v & x[k])) for (let k = 0; k < vale.length; k++) vale[k] |= y[k];
        }
        let cambia = false, alguna = false;
        for (let k = 0; k < vale.length; k++) { vale[k] &= dom[j][k]; if (vale[k] !== dom[j][k]) cambia = true; if (vale[k]) alguna = true; }
        if (!alguna) return false;
        if (cambia) { atras.push([j, dom[j]]); dom[j] = vale; cola.push(j); }
      }
    }
    return true;
  };
  const pon = (i, k, atras) => {
    atras.push([i, dom[i]]);
    const d = new Uint32Array(B[S[i].length].W); d[k >> 5] = 1 << (k & 31);
    dom[i] = d; val[i] = k;
    return ajusta([i], atras);
  };
  for (const i in fijas) {
    const k = B[S[i].length].l.findIndex((o) => o.w === fijas[i]);
    if (k < 0 || !((dom[i][k >> 5] >>> (k & 31)) & 1) || usadas.has(fijas[i])) return null;
    usadas.add(fijas[i]);
    if (!pon(+i, k, [])) return null;
  }
  if (!ajusta(S.map((_, i) => i), [])) return null;

  const sigue = () => {
    let i = -1, menos = Infinity;
    S.forEach((s, j) => { if (val[j] !== null) return; const n = cuenta(dom[j]) / s.length + Math.random() * 0.01; if (n < menos) { menos = n; i = j; } });
    if (i < 0) return true;
    if (--quedan < 0) return false;
    const { l } = B[S[i].length], cand = [];
    dom[i].forEach((x, k) => { for (let v = x; v; v &= v - 1) { const n = k * 32 + 31 - Math.clz32(v & -v); if (!usadas.has(l[n].w)) cand.push([n, l[n].peso + Math.random()]); } });
    cand.sort((a, b) => b[1] - a[1]);
    for (const [k] of cand.slice(0, 12)) {
      const atras = [];
      usadas.add(l[k].w);
      if (pon(i, k, atras) && sigue()) return true;
      usadas.delete(l[k].w); val[i] = null;
      while (atras.length) { const [j, d] = atras.pop(); dom[j] = d; }
      if (quedan < 0) return false;
    }
    return false;
  };
  if (!sigue()) return null;
  const g = filas.map((f) => [...f]);
  S.forEach((s, i) => s.forEach((c, p) => { g[Math.floor(c / W)][c % W] = B[s.length].l[val[i]].w[p]; }));
  return { filas: g.map((r) => r.join('')), palabras: S.map((s, i) => B[s.length].l[val[i]].w) };
}

// Una rejilla de las del nivel, a veces del revés: así de cada una salen cuatro. Siempre más ancha que alta, porque en el móvil
// lo que falta es altura; las cuadradas pueden salir también tumbadas
// t: cuántas letras se quieren en el cuadro; sale una de las que más se acercan. mas: entre cuántas se elige
const TODAS = [...new Set(REJILLAS.flat())].map((x) => ({ x, n: x.replace(/[#/]/g, '').length }));
const cerca = (t, mas) => shuffle(TODAS).sort((a, b) => Math.abs(a.n - t) - Math.abs(b.n - t)).slice(0, mas);
export function rejilla(t, mas = 6) {
  let f = pick(cerca(t, mas)).x.split('/');
  if (f.length > f[0].length || (f.length === f[0].length && Math.random() < 0.5)) f = [...f[0]].map((_, c) => f.map((r) => r[c]).join(''));
  if (Math.random() < 0.5) f = f.map((r) => [...r].reverse().join(''));
  if (Math.random() < 0.5) f = f.slice().reverse();
  return f;
}
