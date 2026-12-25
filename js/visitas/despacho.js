// Pedir algo a quien atiende: se vuelve al estante, lo coge, lo deja en el mostrador y Nuria lo recoge. O se lo toma allí mismo, de pie o sentada.
// Un despacho (e) lo comparten los dos: { que, mas, M: dónde se deja [x, y, z], y: a qué altura, da: si es ella quien entrega algo, f: por dónde va, t }.
// Las cosas, en js/visitas/genero.js; qué hay en cada sitio, en js/visitas/pedidos.js. En metros y en las coordenadas del edificio.
import { FAENAS } from '../gente-faena.js';
import { corto } from '../gente-vida.js';
import { TALLA } from './genero.js';

const PI = Math.PI, lim = (x, a, b) => (x < a ? a : x > b ? b : x), suave = (x) => { x = lim(x, 0, 1); return x * x * (3 - 2 * x); }, mezcla = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), cada = (t, s, a, b) => { const f = ((t % s) + s) % s; return f < a ? suave(f / a) : f < a + b ? 1 : f < 2 * a + b ? 1 - suave((f - a - b) / a) : 0; };
// Lo que va con otra cosa en la bandeja: dónde
const JUNTO = [-0.095, 0.009, 0.01];

// Las manos, puestas en algo que tiene la base en P. con: cuánto se cierran sobre ello (0: abiertas a los lados; 1: cogido)
function coge(c, que, P, con = 1, r = 9) {
  const T = TALLA[que] || { w: 0.18, y: 0.02 }, a = (1 - con) * 0.05;
  if (T.una) { c.mano('r', [P[0] - T.una - 0.012 - a, P[1] + T.y + 0.005, P[2] - 0.035 - a], { d: [0.45, -0.05, 0.9], n: [0.88, 0, -0.45], codo: [-0.8, -0.65, -0.1], en: 1, r }); c.puno = [0, 0.15 + 0.47 * con]; return; }
  if (T.plano) { c.mano('r', [P[0] - T.plano * 0.36 - a, P[1] + 0.022, P[2] - 0.06], { d: [0.35, -0.1, 1], n: [0.35, -0.9, 0], codo: [-0.8, -0.6, -0.1], en: 1.35, r }); c.puno = [0, 0.1 + 0.4 * con]; return; }
  for (const [l, s] of [['l', 1], ['r', -1]]) c.mano(l, [P[0] + s * (T.w / 2 + 0.014 + a), P[1] + T.y, P[2] - 0.02], { d: [-s * 0.16, 0.06, 1], n: [-s * 0.8, 0.55, 0], codo: [s * 0.8, -0.7, -0.2], en: 0.95, r }); c.puno = [0.22 * con, 0.22 * con];
}
// La cosa, donde la llevan las manos de verdad
function enManos(c, que, mas, gira = 0) {
  const T = TALLA[que] || { w: 0.18, y: 0.02 }, m = c.cosa(que); if (T.una) { c.enMano(que, 'r', 0, -0.03, 0.012); m.rotation.set(0, 0, 0); m.position.y -= T.y; } else if (T.plano) { const a = c.mano3('r'); m.position.set(a[0] + T.plano * 0.36, a[1] - 0.022, a[2] + 0.06); m.rotation.set(gira * 0.7, 0, 0); } else { const a = c.mano3('l'), b = c.mano3('r'); m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - T.y, (a[2] + b[2]) / 2 + 0.02); m.rotation.set(0, Math.atan2(b[2] - a[2], a[0] - b[0]), 0); }
  if (mas) { const n = c.cosa(mas); n.position.set(m.position.x + JUNTO[0], m.position.y + JUNTO[1], m.position.z + JUNTO[2]); n.rotation.set(0, 0, 0); }
}
// O donde se ha dejado
function enSitio(c, que, mas, P, giro = 0) { const m = c.cosa(que); m.position.set(...P); m.rotation.set(0, giro, 0); if (mas) { const n = c.cosa(mas), a = Math.cos(giro), b = Math.sin(giro); n.position.set(P[0] + JUNTO[0] * a + JUNTO[2] * b, P[1] + JUNTO[1], P[2] - JUNTO[0] * b + JUNTO[2] * a); n.rotation.set(0, giro, 0); } }
const nada = (c, e) => { c.quita(e.que); if (e.mas) c.quita(e.mas); };
const pecho = (c, z = 0.31) => [0, 1.0 * c.H, z], estante = (c) => [0, 1.36 * c.H, 0.45];

Object.assign(FAENAS, {
  // Quien atiende
  sirve: {
    pose(c) {
      const e = c.q.e, L = c.W(e.M[0], 0, e.M[2]), M = [L[0], e.y, L[2]], T = TALLA[e.que] || {}, C = pecho(c), k = e.f === 'pone' || e.f === 'guarda' ? suave(e.t / 0.8) : 0; if (T.una) C[0] = -0.12; c.m.tiene = e.en === 'el';
      if (e.f === 'alcanza') { const a = suave(e.t / 0.5), b = suave((e.t - 0.6) / 0.5), P = mezcla(mezcla([0, 0.95 * c.H, 0.28], estante(c), a), C, b); coge(c, e.que, P, e.t > 0.5 ? 1 : 0.3); c.tronco = { cad: 0.05 * a * (1 - b), inc: 0 }; c.mira = P; }
      else if (e.f === 'trae') coge(c, e.que, C);
      else if (e.f === 'pone') { const P = mezcla(C, M, k); P[1] += Math.sin(k * PI) * 0.07; coge(c, e.que, P); c.tronco = { cad: 0.16 * k, inc: 0.08 * k }; if (k > 0.2) c.mira = P; }
      else if (e.mano && e.en === 'el' && !e.da) { coge(c, e.que, M); c.tronco = { cad: 0.16, inc: 0.08 }; } // sin mostrador: se lo tiende
      else if (e.f === 'puesto' && !e.da && e.t < 0.4) { coge(c, e.que, M, 1 - e.t / 0.4); c.tronco = { cad: 0.16 * (1 - suave(e.t / 0.4)), inc: 0.04 }; }
      // Cuando es ella quien entrega algo: lo recoge del mostrador y lo guarda detrás
      else if (e.f === 'recoge') { const a = suave(e.t / 0.6), b = suave((e.t - 0.7) / 0.6), P = mezcla(mezcla([0, 1.0 * c.H, 0.3], M, a), C, b); coge(c, e.que, P, a); c.tronco = { cad: 0.16 * a * (1 - b), inc: 0.06 }; c.mira = P; }
      else if (e.f === 'lleva') coge(c, e.que, C);
      else if (e.f === 'guarda') { const P = mezcla(C, [0, 1.12 * c.H, 0.47], k); if (e.t < 1) coge(c, e.que, P, 1 - suave((e.t - 0.7) / 0.3)); c.tronco = { cad: 0.08 * k, inc: 0 }; c.mira = P; }
    },
    tras(c) { const e = c.q.e; if (e.en === 'el') enManos(c, e.que, e.mas); else if (e.en === 'mesa' && !e.da) { const L = c.W(e.M[0], 0, e.M[2]); enSitio(c, e.que, e.mas, [L[0], e.y, L[2]], e.vuelta ? PI : 0); } else nada(c, e); },
  },
  // Nuria: lo coge del mostrador, se lo acerca y se lo lleva. Con toma, lo deja delante y empieza
  recoge: {
    pose(c) {
      const e = c.q.e, L = c.W(e.M[0], 0, e.M[2]), M = [L[0], e.y, L[2]], T = TALLA[e.que] || {}, D = e.toma ? [T.una ? -0.15 : 0, e.y, 0.36] : T.plano ? [0.02, 1.16 * c.H, 0.3] : pecho(c, 0.29); if (T.una && !e.toma) D[0] = -0.1;
      if (e.f === 'coge') { const a = suave(e.t / 0.6), b = suave((e.t - 0.62) / 0.7), P = mezcla(mezcla([0, 0.98 * c.H, 0.26], M, a), D, b); if (!e.toma) P[1] += Math.sin(b * PI) * 0.03; coge(c, e.que, P, e.t > 0.6 ? 1 : a * 0.7); c.tronco = { cad: 0.2 * a * (1 - b), inc: 0.06 }; c.mira = P; }
      else if (e.f === 'suya') { coge(c, e.que, D); c.tronco = { cad: 0.02, inc: 0.02 }; if (e.t < 1.1 || T.plano) c.mira = [D[0], D[1] + 0.05, D[2]]; }
      else if (e.f === 'da') { const a = suave(e.t / 0.8), P = mezcla(D, M, a); if (e.t < 1.15) coge(c, e.que, P, 1 - suave((e.t - 0.85) / 0.3)); c.tronco = { cad: 0.2 * a * (1 - suave((e.t - 0.9) / 0.4)), inc: 0.05 }; c.mira = P; }
      else if (e.da && e.f === 'va') coge(c, e.que, D);
    },
    tras(c) { const e = c.q.e, T = TALLA[e.que] || {}; if (e.en === 'ella') enManos(c, e.que, e.mas, T.plano && (e.f === 'suya' || e.f === 'va') ? 1 : 0); else if (e.en === 'mesa' && e.da) { const L = c.W(e.M[0], 0, e.M[2]); enSitio(c, e.que, null, [L[0], e.y, L[2]]); } else nada(c, e); },
  },
  // Comer algo de un plato, a ratos, y beber de lo que lo acompaña. que: la bandeja · trozo: lo que se lleva a la boca · bebe: el vaso o la taza · moja: si antes lo moja
  come: {
    pose(c) {
      const q = c.q, y = q.y, z = q.z || 0.36, b = c.cara, t = c.t + (q.i || 0), f = t % 11, eat = f < 6.5, k = eat ? cada(f - 1.6, 11, 0.8, 0.7) : 0, m = eat && q.moja ? cada(f, 11, 0.5, 0.35) : 0, w = eat ? 0 : cada(f - 7, 11, 0.85, 0.7), boca = [b[0] - 0.045, b[1] - 0.075, b[2] + 0.075], plato = [0.03, y + 0.075, z - 0.03], vaso = [JUNTO[0] - 0.045, y + 0.065, z - 0.02], alto = q.trozo === 'tenedor' ? 0.1 : 0.03; c.m.come = eat && f > 0.1 && f < 4.4; c.m.k = k; c.m.w = w; c.m.y = y; c.m.z = z;
      let P = eat ? mezcla(plato, [boca[0] - 0.02, boca[1] - alto * 0.6, boca[2] + alto * 0.5], k) : mezcla(mezcla([-0.14, y + 0.05, z - 0.04], vaso, suave((f - 6.5) / 0.5)), [b[0] - 0.06, b[1] - 0.085, b[2] + 0.075], w); if (m > 0 && f < 1.7) P = mezcla(plato, [JUNTO[0], y + 0.13, z - 0.02], m);
      if (eat) c.mano('r', P, { d: mezcla([0.35, -0.45, 1], [0.8, 0.35, 0.05], k), n: mezcla([0.6, -0.75, -0.2], [0.35, -0.2, -0.9], k), codo: [-0.8, -0.65, -0.1], en: 1.3, r: 8 }); else c.mano('r', P, { d: mezcla([0.45, -0.05, 0.9], [0.75, 0.3, -0.05], w), n: mezcla([0.88, 0, -0.45], [0.1, -0.1, -1], w), codo: [-0.8, -0.65, -0.1], en: 0.95, r: 9 });
      c.puno = [0.1, eat ? 0.5 : 0.62]; c.mano('l', [0.19, y + 0.025, z - 0.07], { d: [-0.7, -0.08, 0.7], n: [0, -1, -0.25], codo: [0.8, -0.5, -0.2], r: 4 }); c.tronco = { cad: 0.07 + 0.05 * k, inc: 0.07, cuello: -0.12 * w }; if (!w && f < 5) c.mira = k > 0.5 ? null : [0.03, y, z]; if (!c.u.s) c.tronco.cad = 0.07;
    },
    tras(c) {
      const q = c.q, M = c.m; enSitio(c, q.que, null, [0, M.y, M.z]); const t = c.cosa(q.trozo); t.visible = !!M.come;
      if (M.come) { if (q.trozo === 'tenedor') { const h = c.mano3('r'), b = c.cara, a = M.k > 0.3 ? [b[0], b[1] - 0.07, b[2]] : [0.05, M.y + 0.03, M.z]; c.pon('tenedor', h, c.dir(h, a), 0.02); } else { c.enMano(q.trozo, 'r', 0.0, -0.02, 0.08, q.trozo === 'churro' ? 1.35 : 0, 0, 0); } }
      if (q.bebe) { const g = M.w > 0.02, n = c.cosa(q.bebe); if (g) { c.enMano(q.bebe, 'r', 0, -0.03, 0.012); n.rotation.set(-M.w, 0, 0); n.position.y -= 0.05 * Math.cos(M.w); n.position.z -= 0.05 * Math.sin(M.w); } else { n.position.set(JUNTO[0], M.y + JUNTO[1], M.z + JUNTO[2]); n.rotation.set(0, 0, 0); } }
    },
  },
});

// Empieza un despacho. el: quien atiende, ya enfrente de donde se va a poner ella · fondo: hacia dónde se vuelve a por ello · dice(que): cuando lo deja · fin(e): al acabar
export function despacha({ que, mas = null, M, y, el, giro, fondo, toma = false, da = false, mano = false, vuelta = 0, dice = () => {}, fin = () => {} }) {
  const e = { que, mas, M, y, toma, da, mano, vuelta, f: 'va', t: 0, en: da ? 'ella' : null, giro, fondo, listo: false }; // listo: ella ya está delante del mostrador
  const pasa = (f) => { e.f = f; e.t = 0; }, vuelve = (g, dt) => { el.quiere = g; const d = corto(g - el.rumbo); if (el.vel < 0.05) el.rumbo = corto(el.rumbo + lim(d, -1.3 * dt, 1.3 * dt)); return Math.abs(d) < 0.22; };
  e.paso = (dt) => {
    e.t += dt; if (el.pts) return;
    if (da) { // ella deja algo; él lo recoge y lo guarda
      if (e.f === 'va') { vuelve(giro, dt); if (e.listo && e.t > 0.9) pasa('da'); } else if (e.f === 'da') { if (e.t > 0.85) e.en = 'mesa'; if (e.t > 1.5) pasa('recoge'); } else if (e.f === 'recoge') { if (e.t > 0.62) e.en = 'el'; if (e.t > 1.35) pasa('lleva'); } else if (e.f === 'lleva') { if (vuelve(fondo, dt)) pasa('guarda'); } else if (e.f === 'guarda') { if (e.t > 0.85) e.en = null; if (e.t > 1.1) { dice(que); pasa('acaba'); } } else if (e.f === 'acaba') { if (vuelve(giro, dt) && e.t > 2.2) { pasa('fin'); fin(e); } } return;
    }
    if (e.f === 'va') { if (vuelve(fondo, dt)) pasa('alcanza'); } else if (e.f === 'alcanza') { if (e.t > 0.5 && !e.en) e.en = 'el'; if (e.t > 1.15) pasa('trae'); } else if (e.f === 'trae') { if (vuelve(giro, dt) && e.listo) pasa('pone'); } else if (e.f === 'pone') { if (e.t > 0.85) { e.en = mano ? 'el' : 'mesa'; pasa('puesto'); dice(que); } }
    else if (e.f === 'puesto') { if (e.t > 0.55) pasa('coge'); } else if (e.f === 'coge') { if (e.t > 0.6) e.en = 'ella'; if (e.t > 1.4) { pasa(toma ? 'fin' : 'suya'); if (toma) fin(e); } } else if (e.f === 'suya') { if (e.t > 2.6) { pasa('fin'); fin(e); } }
  };
  // De golpe, para quien ha pedido menos movimiento
  e.yaEsta = () => { if (toma) { dice(que); e.f = 'fin'; fin(e); return; } e.en = da ? null : 'ella'; e.f = da ? 'acaba' : 'suya'; e.t = 1.2; el.rumbo = el.quiere = giro; dice(que); };
  return e;
}
