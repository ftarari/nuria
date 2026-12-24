// El reversi, sin pantalla. La pantalla está en reversi.js.
//   · Por turnos se pone una ficha de modo que encierre, en línea recta, una o más del otro entre ella y otra propia: esas cambian de color.
//   · Quien no puede encerrar ninguna pasa. Se acaba cuando no puede nadie, y gana quien tenga más fichas de su color.
import { busca, GANA } from './busca.js';
const N = 64, RAYOS = Array.from({ length: N }, (_, p) => [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].map(([a, b]) => { const l = []; let x = p % 8 + a, y = (p >> 3) + b; while (x >= 0 && x < 8 && y >= 0 && y < 8) { l.push(y * 8 + x); x += a; y += b; } return l; }).filter((l) => l.length > 1));
// Las que cambian si s pone en p; por delante las más cercanas
function vuelcan(b, p, s) { const r = []; for (const l of RAYOS[p]) { let k = 0; while (k < l.length && b[l[k]] === -s) k++; if (k && k < l.length && b[l[k]] === s) for (let i = 0; i < k; i++) r.push(l[i]); } return r; }
function hay(b, p, s) { if (b[p]) return false; for (const l of RAYOS[p]) { let k = 0; while (k < l.length && b[l[k]] === -s) k++; if (k && k < l.length && b[l[k]] === s) return true; } return false; }
// Lo que vale cada casilla: las esquinas, mucho; las de al lado de una esquina, malas mientras esté vacía
const V = [120, -22, 18, 6, 6, 18, -22, 120, -22, -45, -4, -3, -3, -4, -45, -22, 18, -4, 8, 2, 2, 8, -4, 18, 6, -3, 2, 1, 1, 2, -3, 6]; for (let y = 3; y >= 0; y--) V.push(...V.slice(y * 8, y * 8 + 8));
const ORDEN = [...V.keys()].sort((a, c) => V[c] - V[a]), JUNTO = [[0, [1, 8, 9]], [7, [6, 14, 15]], [56, [48, 49, 57]], [63, [54, 55, 62]]];
const puede = (b, s) => { for (const p of ORDEN) if (hay(b, p, s)) return true; return false; };
const J = {
  mueve: ({ b, s }) => ORDEN.filter((p) => hay(b, p, s)),
  haz(x, p) { const b = x.b.slice(); b[p] = x.s; for (const q of vuelcan(x.b, p, x.s)) b[q] = x.s; const s = puede(b, -x.s) ? -x.s : x.s; return { b, s, q: x.q - 1, vale: x.vale }; },
  mismo: (a, c) => a.s === c.s,
  fin({ b, s, q }) { if (q > 0 && puede(b, s)) return null; let n = 0; for (let p = 0; p < N; p++) n += b[p]; n *= s; return n > 0 ? GANA + n * 100 : n < 0 ? -GANA + n * 100 : 0; },
  nota({ b, s, q, vale }) {
    let n = 0, yo = 0, tu = 0; for (let p = 0; p < N; p++) { if (b[p]) n += b[p] * s * V[p]; else { if (hay(b, p, s)) yo++; if (hay(b, p, -s)) tu++; } }
    for (const [e, l] of JUNTO) if (b[e]) for (const p of l) if (b[p]) n += b[p] * s * (b[p] === b[e] ? 12 - V[p] : -V[p]); // con la esquina tomada, las de al lado ya no son malas
    if (!vale) { let f = 0; for (let p = 0; p < N; p++) f += b[p] * s; return f * 10; } // el principiante solo cuenta fichas
    return n + (yo - tu) * 9 * (q > 14 ? 1 : .6);
  },
};
const NIVEL = [null, { prof: 1, ruido: 45, vale: false }, { prof: 1, ruido: 34, vale: true }, { prof: 2, ruido: 22, vale: true }, { prof: 4, ruido: 8, vale: true, final: 8 }, { prof: 6, ruido: 1, vale: true, final: 11, tope: 70000 }];
const signo = (va) => (va ? -1 : 1);

export const reglas = {
  id: 'reversi', sv: 1,
  // b: 1 del sitio 0, -1 del sitio 1 · quedan: casillas vacías
  crea() { const b = Array(N).fill(0); b[28] = b[35] = 1; b[27] = b[36] = -1; return { b, va: 0, quedan: 60, gana: null, pasos: [] }; },
  turno: (e) => (e.gana === null ? e.va : -1),
  jugadas: (e) => (e.gana === null ? J.mueve({ b: e.b, s: signo(e.va) }).map((p) => ({ t: 'pon', p })) : []),
  aplica(e0, j) {
    const s = signo(e0.va); if (e0.gana !== null || !j || j.t !== 'pon' || !(j.p >= 0 && j.p < N) || !hay(e0.b, j.p, s)) return null;
    const e = { ...e0, b: e0.b.slice(), va: 1 - e0.va, quedan: e0.quedan - 1, pasos: [['pon', j.p, e0.va, 1]] }; e.b[j.p] = s;
    for (const p of vuelcan(e0.b, j.p, s)) { e.b[p] = s; e.pasos.push(['cambia', p, 1, e0.va]); }
    if (!puede(e.b, -s)) { if (puede(e.b, s)) { e.pasos.push(['pasa', e.va]); e.va = e0.va; } else { const n = e.b.reduce((x, y) => x + y, 0); e.gana = n > 0 ? 0 : n < 0 ? 1 : -1; } }
    return e;
  },
  tiene: (e, i) => e.b.filter((v) => v === signo(i)).length,
  fin(e) {
    if (e.gana === null) return null; const n = [reglas.tiene(e, 0), reglas.tiene(e, 1)];
    return { orden: e.gana < 0 ? [[0, 1]] : [[e.gana], [1 - e.gana]], puntos: Object.fromEntries([0, 1].map((i) => [i, e.gana === i ? 1 : Math.min(.9, n[i] / 32)])), detalle: { 0: `${n[0]} fichas`, 1: `${n[1]} fichas` } };
  },
  piensa(e, lv) { const { final = 0, vale, ...n } = NIVEL[lv]; return { t: 'pon', p: busca(J, { b: e.b, s: signo(e.va), q: e.quedan, vale }, e.quedan <= final ? { prof: 20, ruido: 0, tope: 150000 } : n) }; },
};
