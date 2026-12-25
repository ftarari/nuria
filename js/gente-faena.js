// Lo que tienen entre manos los del pueblo, fuera de la casa: la caña en el bar, el libro en la biblioteca, la cesta de la compra, la escoba en la puerta…
// Cada faena dice a dónde van las manos y qué llevan. A quién le toca cuál, dentro de los edificios, en js/visitas/oficios.js; en la calle, en js/gente.js.
import { dondeHueso } from './gente-andares.js';
import { contexto, USOS, asienta, pisa, clavada, acomoda } from './gente-usos.js';

const PI = Math.PI, lim = (x, a, b) => (x < a ? a : x > b ? b : x), suave = (x) => x * x * (3 - 2 * x), onda = (t, s) => Math.sin((t / s) * 2 * PI), ABAJO = [0, -1, -0.25], mezcla = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
// Un gesto de vez en cuando: 0 casi siempre y, cada s segundos, sube a 1 durante a, se queda b y baja
const cada = (t, s, a, b) => { const f = ((t % s) + s) % s; return f < a ? suave(f / a) : f < a + b ? 1 : f < 2 * a + b ? 1 - suave((f - a - b) / a) : 0; };
const reposa = (c, l, y, z = 0.3, x = 0.17) => { const s = l === 'l' ? 1 : -1; c.mano(l, [s * x, y, z], { d: [-s * 0.75, -0.08, 0.7], n: ABAJO, codo: [s * 0.8, -0.5, -0.2], r: 4 }); };
const enRodilla = (c, l) => { const s = l === 'l' ? 1 : -1, y = c.u.s ? c.u.s.y : 0.45; c.mano(l, [s * 0.105 * c.H, y + 0.17, 0.3], { d: [-s * 0.35, -0.25, 1], n: [-s * 0.1, -1, -0.2], codo: [s * 0.7, -0.4, -0.5], r: 3.5 }); };
const sujeta = (c, x, y, z, abre = 0) => { for (const [l, s] of [['l', 1], ['r', -1]]) c.mano(l, [s * x, y, z], { d: [-s * (0.3 - abre), 0.2, 1], n: [-s * 0.4, 0.88, 0], codo: [s * 0.7, -0.75, -0.3], en: 0.95, r: 7 }); };

const TAPAS = ['', 'V', 'A', 'M']; // rojo, verde, azul y de cuero
// q: lo que se le dice a cada uno (en oficios.js). y: a qué altura está la mesa o la barra; z: a qué distancia deja las cosas
export const FAENAS = {
  // La copa en la mesa, y de rato en rato, un trago. que: caña o vino
  copa: {
    pose(c) {
      const q = c.q, y = q.y, k = cada(c.t + q.i * 3.7, 9 + (q.i % 4), 0.95, 0.8), b = c.cara, A = [-0.15, y + 0.06, q.z || 0.34], B = [b[0] - 0.055, b[1] - 0.085, b[2] + 0.075]; c.m.k = k; c.m.y = y; const g = mezcla(A, B, k); g[2] += Math.sin(k * PI) * 0.05;
      c.mano('r', g, { d: mezcla([0.45, -0.05, 0.9], [0.75, 0.3, -0.05], k), n: mezcla([0.88, 0, -0.45], [0.1, -0.1, -1], k), codo: [-0.8, -0.65, -0.1], en: 0.95, r: 9 }); c.puno = [0.1, 0.62]; c.tronco = { cad: c.u.s ? 0.04 : 0, inc: 0.05, cuello: -0.13 * k };
      if (q.pie) { c.mano('l', [0.14, y + 0.02, 0.3], { d: [-0.8, -0.05, 0.6], n: ABAJO, codo: [0.8, -0.45, -0.2], r: 4 }); c.tronco.cad = 0.05; } else if (q.i % 3 === 0) enRodilla(c, 'l'); else reposa(c, 'l', y + 0.025, 0.3);
    },
    tras(c) { const m = c.enMano(c.q.que || 'cana', 'r', 0, -0.03, 0.012), k = c.m.k; m.rotation.set(-k * 1.0, 0, 0); m.position.y -= 0.052 * Math.cos(k); m.position.z += 0.052 * Math.sin(k) * -1; if (k < 0.02 && !c.lejos_) m.position.y = Math.min(m.position.y, c.m.y + 0.03); if (k < 0.01) m.position.y = c.m.y; },
  },
  cafe: { pose(c) { USOS.tomando.pose(c); }, tras: (c) => USOS.tomando.tras(c) },
  libro: { pose(c) { c.tapa = TAPAS[c.q.i % 4]; USOS.leyendo.pose(c); c.pies = null; }, tras: (c) => USOS.leyendo.tras(c) },
  // El periódico abierto: se sujeta por los lados y de vez en cuando se pasa la hoja
  periodico: {
    pose(c) { const H = c.H, s = c.u.s, y = (s ? s.y + 0.43 : 1.16 * H) + onda(c.t, 5.5) * 0.004, z = 0.36 * H, k = cada(c.t + c.q.i * 5, 17, 0.7, 0.2); c.m.P = [0, y + 0.03, z + 0.03]; c.m.k = k; for (const [l, d] of [['l', 1], ['r', -1]]) c.mano(l, [d * (0.235 - (l === 'r' ? k * 0.2 : 0)), y - 0.045 + (l === 'r' ? k * 0.1 : 0), z - 0.01 - (l === 'r' ? k * 0.07 : 0)], { d: [-d * 0.45, 0.55, 0.8], n: [-d * 0.85, 0.1, -0.45], codo: [d * 0.75, -0.75, -0.2], en: 1.05, r: 7 }); c.puno = [0.4, 0.4]; c.tronco = { cad: s && s.comodo ? -0.08 : 0.02, inc: 0.08 }; c.mira = [onda(c.t, 7) * 0.13, y + 0.06, z]; },
    tras(c) { const m = c.cosa('periodico'), P = c.m.P; m.position.set(...P); m.rotation.set(-0.42, 0, 0); },
  },
  // Detrás de la barra: un vaso y el paño
  seca: {
    pose(c) { const H = c.H, a = c.quieta ? 0 : c.t * 4.2, y = 1.06 * H, m = Math.floor(c.t / 9) % 3 === 2 && !c.quieta ? 1 : 0; c.m.G = [0.045, y + m * 0.14, 0.3 + m * 0.03]; const g = c.m.G; c.mano('l', [g[0] + 0.02, g[1], g[2]], { d: [-0.7, 0.05, 0.75], n: [-0.7, 0, -0.7], codo: [0.8, -0.7, -0.1], en: 0.95, r: 8 }); c.mano('r', [g[0] - 0.085 + Math.cos(a) * 0.012, g[1] + 0.045 + Math.sin(a) * 0.028, g[2] + 0.01 + Math.cos(a) * 0.022], { d: [0.75, -0.25, 0.6], n: [0.65, -0.3, -0.7], codo: [-0.85, -0.6, -0.1], en: 1.2, r: 14 }); c.puno = [0.6, 0.5]; c.tronco = { cad: 0.02, inc: 0.05 }; if (!c.quieta && c.t % 13 < 8) c.mira = g; },
    tras(c) { const v = c.enMano('vaso', 'l', 0, -0.032, 0.012); v.rotation.set(0.1, 0, 0.12); v.position.y -= 0.05; const p = c.enMano('trapo', 'r', 0, -0.012, 0.03); p.scale.set(0.95, 1.25, 1.15); },
  },
  // La cesta colgada del antebrazo, también andando
  cesta: {
    anda: 1, pose(c) { const H = c.H; c.mano('l', [0.115, 1.0 * H, 0.23], { d: [-0.55, 0.2, 0.8], n: [-0.6, 0.45, -0.5], codo: [0.75, -0.85, -0.25], en: 1, r: 6 }); c.puno = [0.55, 0.1]; c.tronco = { lad: -0.03 }; },
    tras(c) { const a = c.hueso('lowerarm_l'), b = c.hueso('hand_l'), m = c.cosa(c.q.que || 'cesta'), k = 0.52; m.position.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + 0.035, a[2] + (b[2] - a[2]) * k); m.rotation.set(Math.sin(c.p.fase * 2 * PI) * 0.06 * c.p.k, Math.atan2(b[0] - a[0], b[2] - a[2]), Math.cos(c.p.fase * 2 * PI) * 0.05 * c.p.k); },
  },
  // Escribir en la mesa: en el pupitre, en la oficina
  escribe: {
    pose(c) {
      const q = c.q, y = q.y, z0 = q.z || 0.36, f = ((c.t + q.i * 1.7) % 4) / 4, n = Math.floor((c.t + q.i * 1.7) / 4), piensa = n % 5 === 4, x = -0.06 + 0.12 * Math.min(1, f / 0.88), ren = -0.05 + (n % 7) * 0.014, P = (c.m.punta = [x, y + 0.004 + (f > 0.88 ? 0.012 : 0), z0 - ren + onda(c.t, 0.27) * 0.004]); c.m.piensa = piensa;
      if (piensa) { const b = c.cara; c.mano('r', [b[0] - 0.05, b[1] - 0.1, b[2] + 0.02], { d: [0.5, 0.75, -0.3], n: [0.5, 0, -0.8], codo: [-0.4, -0.9, 0.2], r: 4 }); } else { c.mano('r', [P[0] - 0.045, P[1] + 0.046, P[2] - 0.055], { d: [0.4, -0.35, 1], n: [0.75, -0.7, 0], codo: [-0.8, -0.6, -0.2], en: 1.25, r: 14 }); c.mira = P; }
      c.mano('l', [0.13, y + 0.018, z0 - 0.03], { d: [-0.55, -0.12, 0.85], n: ABAJO, codo: [0.9, -0.5, -0.2], en: 1.2 }); c.puno = [0.05, 0.55]; c.tronco = { cad: 0.12, inc: 0.16, lad: 0.02 };
    },
    tras(c) { const h = c.cosa('papel'), q = c.q, m = c.m; h.position.set(0, q.y + 0.002, q.z || 0.36); h.rotation.set(0, PI - 0.12, 0); h.scale.setScalar(q.hoja || 0.9); if (m.piensa) c.enMano('pluma', 'r', -0.02, 0, 0.05, 0.4, 0, 1.2); else { const b = c.mano3('r'), d = c.dir(m.punta, [b[0] - 0.03, b[1] + 0.05, b[2] - 0.02]); c.pon('pluma', m.punta, [-d[0], -d[1], -d[2]], 0.082); } },
  },
  // Hacer punto: las dos agujas se cruzan sobre la labor, que cae en la falda
  punto: {
    pose(c) { const s = c.u.s, y = (s ? s.y + 0.36 : 1), z = 0.27, a = c.t * 5.2, k = Math.sin(a), h = Math.max(0, Math.sin(a * 0.5)) ** 6; c.m.N = [0, y + 0.02, z + 0.05]; c.mano('l', [0.075, y - 0.004 * k, z], { d: [-0.62, 0.1, 0.75], n: [-0.45, -0.85, -0.2], codo: [0.8, -0.75, -0.1], en: 1, r: 14 }); c.mano('r', [-0.075 - 0.014 * k, y + 0.01 * k + 0.02 * h, z + 0.012 * k + 0.02 * h], { d: [0.62, 0.1, 0.75], n: [0.45, -0.85, -0.2], codo: [-0.8, -0.75, -0.1], en: 1, r: 14 }); c.puno = [0.6, 0.6]; c.tronco = { cad: s && s.comodo ? -0.06 : 0.02, inc: 0.12 }; if ((c.t + c.q.i * 4) % 15 < 11) c.mira = c.m.N; },
    tras(c) { const n = c.m.N; for (const [l, s] of [['l', 1], ['r', -1]]) { const h = c.mano3(l), A = [h[0], h[1] + 0.004, h[2]], d = c.dir(A, [n[0] - s * 0.02, n[1] + 0.055, n[2] + (l === 'l' ? 0.012 : 0.004)]); c.pon('aguja#' + l, A, d, -0.05); } const m = c.cosa('labor'); m.position.set(0.012, n[1] - 0.005, n[2] - 0.005); m.rotation.set(onda(c.t, 1.3) * 0.02, 0.05, 0); const o = c.cosa('ovillo'); o.position.set(-0.11 * c.H, (c.u.s ? c.u.s.y : 0.6) + 0.2, 0.2); },
  },
  // La escoba, delante de la puerta
  barre: {
    pose(c) { const H = c.H, a = c.t * 2.6, k = Math.sin(a), pasa = Math.max(0, Math.cos(a)); c.m.E = [0.1 + 0.26 * k, 0.005 + pasa * 0.02 * (k > -0.9 ? 1 : 0), 0.52 + 0.05 * Math.cos(a)]; c.m.A = [-0.17 + 0.05 * k, 1.17 * H, 0.2]; const d = c.dir(c.m.E, c.m.A), P = (l) => [c.m.E[0] + d[0] * l, c.m.E[1] + d[1] * l, c.m.E[2] + d[2] * l]; c.m.L = Math.hypot(c.m.A[0] - c.m.E[0], c.m.A[1] - c.m.E[1], c.m.A[2] - c.m.E[2]); c.mano('r', P(c.m.L - 0.04), { d: [0.7, 0.05, 0.7], n: [0.65, -0.35, -0.65], codo: [-0.9, -0.2, -0.2], en: 0.95, r: 14 }); c.mano('l', P(c.m.L - 0.42), { d: [-0.75, 0.05, 0.65], n: [-0.6, 0.35, -0.7], codo: [0.85, -0.6, -0.1], en: 0.95, r: 14 }); c.puno = [0.8, 0.8]; c.tronco = { cad: 0.17, inc: 0.1, gir: k * 0.13, lad: 0 }; if (c.t % 17 < 13) c.mira = [c.m.E[0], 0.05, c.m.E[2]]; },
    tras(c) { const m = c.pon('escoba', c.m.E, c.dir(c.m.E, c.m.A), 0); void m; },
  },
  // Las manos juntas, y a ratos la cabeza baja
  reza: { pose(c) { const s = c.u.s, y = s ? s.y + 0.36 : 1.12 * c.H, z = 0.24, k = cada(c.t + c.q.i * 6, 24, 1.4, 9); for (const [l, d] of [['l', 1], ['r', -1]]) c.mano(l, [d * 0.018, y, z + (l === 'r' ? 0.012 : 0)], { d: [-d * 0.38, 0.62, 0.7], n: [-d, 0.08, 0], codo: [d * 0.75, -0.8, -0.1], en: 1, r: 4 }); c.puno = [0.22, 0.22]; c.tronco = { cad: 0.06, inc: 0.12 }; if (k > 0.05) { c.mira = [0, y - 0.1 - (1 - k) * -0.6, z + 0.35]; c.ojos = k > 0.9 ? 1 : null; } } },
  // Cantar con la carpeta abierta delante; los ojos, unas veces en la partitura y otras en quien dirige
  canta: {
    pose(c) { const H = c.H, y = 1.17 * H + onda(c.t, 4) * 0.005, z = 0.34; c.m.B = [0, y, z]; for (const [l, k] of [['l', 1], ['r', -1]]) c.mano(l, [k * 0.125, y - 0.068, z - 0.008], { d: [-k * 0.28, 0.76, 0.58], n: [-k * 0.1, 0.6, -0.8], codo: [k * 0.75, -0.75, -0.2], en: 0.75, r: 7 }); c.puno = [-0.1, -0.1]; c.tronco = { cad: 0, lad: onda(c.t + c.q.i, 6.5) * 0.02 }; if ((c.t + c.q.i * 2.3) % 9 < 4) c.mira = [0, y + 0.05, z]; },
    tras(c) { const m = c.cosa('carpeta'); m.position.set(...c.m.B); m.rotation.set(-0.95, 0, 0); },
  },
  // El misal, de pie
  misal: { pose(c) { const y = 1.13 * c.H, z = 0.32; c.tapa = c.q.tapa || TAPAS[(c.q.i + 1) % 4]; c.m.B = [0, y, z]; c.m.pasa = 0; sujeta(c, 0.12, y - 0.02, z - 0.02); c.puno = [0.1, 0.1]; c.tronco = { cad: 0.02, inc: 0.05 }; if ((c.t + 3) % 14 < 9) c.mira = [0, y, z]; }, tras: (c) => USOS.leyendo.tras(c) },
  // La masa del pan, contra la mesa: se empuja con las dos manos, se dobla y se vuelve
  amasa: {
    pose(c) { const q = c.q, y = q.y, z0 = q.z || 0.42, f = (c.t % 1.7) / 1.7, k = f < 0.45 ? suave(f / 0.45) : 1 - suave((f - 0.45) / 0.55), alza = f > 0.5 ? Math.sin(((f - 0.5) / 0.5) * PI) * 0.045 : 0; c.m.k = k; for (const [l, s] of [['l', 1], ['r', -1]]) c.mano(l, [s * 0.055, y + 0.075 - 0.025 * k + alza, z0 - 0.09 + 0.12 * k], { d: [-s * 0.2, -0.28 + 0.2 * (1 - k), 1], n: ABAJO, codo: [s * 0.6, -0.4, -0.6], en: 0.8, r: 15 }); c.puno = [0.2, 0.2]; c.tronco = { cad: 0.16 + 0.09 * k, inc: 0.14 }; if (c.t % 16 < 11) c.mira = [0, y, z0]; },
    tras(c) { const m = c.cosa('masa'), k = c.m.k; m.position.set(0, c.q.y, (c.q.z || 0.42) + 0.03 * k); m.scale.set(1.05 - 0.08 * k, 1 - 0.22 * k, 0.9 + 0.22 * k); m.rotation.y = Math.floor(c.t / 1.7) * 0.7; },
  },
  // Pintar un azulejo, con el pincel fino
  azulejo: {
    pose(c) { const q = c.q, y = q.y, z0 = q.z || 0.33, f = (c.t + q.i * 2) % 7, moja = f < 1.3, a = c.t * 1.9, P = (c.m.punta = moja ? [-0.2, y + 0.045, z0 + 0.08] : [Math.cos(a) * 0.035, y + 0.016, z0 + Math.sin(a * 1.31) * 0.035]); c.mano('r', [P[0] - 0.05, P[1] + 0.05, P[2] - 0.075], { d: [0.42, -0.3, 1], n: [0.75, -0.7, 0], codo: [-0.8, -0.6, -0.2], en: 1.15, r: 11 }); c.mano('l', [0.1, y + 0.022, z0 - 0.02], { d: [-0.6, -0.12, 0.8], n: ABAJO, codo: [0.9, -0.5, -0.2], en: 1.2 }); c.puno = [0.05, 0.6]; c.tronco = { cad: 0.12, inc: 0.2 }; c.mira = [0, y, z0]; },
    tras(c) { const a = c.cosa('azulejo'); a.position.set(0, c.q.y, c.q.z || 0.33); a.rotation.set(0, 0.06, 0); const h = c.mano3('r'), d = c.dir(c.m.punta, [h[0] - 0.02, h[1] + 0.06, h[2] - 0.05]); c.pon('pincel', c.m.punta, [-d[0], -d[1], -d[2]], 0.196); },
  },
  // Las cartas en abanico; de vez en cuando se echa una
  cartas: {
    pose(c) { const s = c.u.s, y = s.y + 0.43, z = 0.32, f = (c.t + c.q.i * 4.1) % 12, k = f < 0.9 ? suave(f / 0.9) : f < 2 ? 1 - 0 : f < 2.9 ? 1 - suave((f - 2) / 0.9) : 0; c.m.k = k; c.m.echa = f < 2 && f > 0.4; c.mano('l', [0.075, y, z], { d: [-0.45, 0.62, 0.65], n: [-0.7, 0.1, -0.7], codo: [0.8, -0.75, -0.1], en: 1, r: 6 }); const A = [-0.02, y + 0.075, z - 0.02], B = [-0.07, c.q.y + 0.03, 0.5]; if (f < 2.9 || f > 11) c.mano('r', mezcla(A, B, k), { d: mezcla([0.6, 0.3, 0.7], [0.25, -0.35, 1], k), n: mezcla([0.6, -0.5, -0.6], [0.1, -1, -0.2], k), codo: [-0.8, -0.6, -0.1], en: 1.4, r: 9 }); else c.mano('r', [-0.17, c.q.y + 0.025, 0.31], { d: [0.7, -0.08, 0.7], n: ABAJO, codo: [-0.8, -0.5, -0.2], r: 4 }); c.puno = [0.5, 0.35]; c.tronco = { cad: 0.05, inc: 0.08 }; if (f > 3 && f < 9) c.mira = [0.02, y + 0.06, z]; },
    tras(c) { const a = c.mano3('l'), m = c.cosa('abanico'); m.position.set(a[0] - 0.02, a[1] + 0.045, a[2] - 0.012); m.rotation.set(-0.3, 0.25, 0.12); const n = c.cosa('naipe'); n.visible = c.m.echa; if (c.m.echa) { const h = c.enMano('naipe', 'r', 0.0, -0.022, 0.085); void h; } },
  },
  // Dominó, damas o ajedrez: se piensa con la mano en la barbilla y, de vez en cuando, se mueve. que: 'ficha' si es dominó
  juega: {
    pose(c) { const q = c.q, y = q.y, f = (c.t + q.i * 5.3) % 14, k = f < 1 ? suave(f) : f < 2.3 ? 1 : f < 3.3 ? 1 - suave(f - 2.3) : 0, b = c.cara, piensa = f > 6 && q.i % 2 === 0; c.m.k = f < 2; const R = [-0.16, y + 0.025, 0.3]; if (piensa) c.mano('r', [b[0] - 0.035, b[1] - 0.115, b[2] + 0.03], { d: [0.45, 0.6, -0.35], n: [0.45, 0.2, -0.85], codo: [-0.35, -0.95, 0.25], r: 4 }); else c.mano('r', mezcla(R, [-0.04, y + 0.045, 0.53], k), { d: mezcla([0.7, -0.08, 0.7], [0.15, -0.4, 1], k), n: ABAJO, codo: [-0.8, -0.5, -0.2], en: 1 + 0.6 * k, r: 7 }); reposa(c, 'l', y + 0.025, 0.31); c.puno = [0.2, piensa ? 0.6 : 0.15 + 0.35 * k]; c.tronco = { cad: 0.1 + 0.08 * k, inc: 0.14 }; if (f < 11) c.mira = [0, y, 0.52]; },
    tras(c) { const v = c.q.que && c.m.k; c.cosa('ficha').visible = !!v; if (v) { const m = c.enMano('ficha', 'r', 0, -0.012, 0.075); m.position.y = Math.max(m.position.y, c.q.y + 0.012); m.rotation.set(0, 0.3, 0); } },
  },
  // Sentado con las manos en la falda, que lo están atendiendo
  posa: { pose(c) { const s = c.u.s, y = s.y; c.mano('l', [-0.02, y + 0.195, 0.2], { d: [-1, -0.1, 0.35], n: ABAJO, codo: [0.8, -0.3, -0.4], r: 3.5 }); c.mano('r', [0.03, y + 0.225, 0.21], { d: [1, -0.1, 0.35], n: ABAJO, codo: [-0.8, -0.3, -0.4], r: 3.5 }); c.tronco = { cad: -0.03, inc: 0.02 }; } },
  // Levantar una vasija en el torno: las dos manos alrededor del barro, que da vueltas
  torno: { pose(c) { const q = c.q, y = q.y + 0.09 + 0.05 * onda(c.t, 7), z = q.z, r = 0.115 - 0.02 * Math.abs(onda(c.t, 7)); for (const [l, s] of [['l', 1], ['r', -1]]) c.mano(l, [s * r, y + s * 0.012, z - 0.04], { d: [-s * 0.12, 0.05, 1], n: [-s, 0, 0], codo: [s * 0.8, -0.5, -0.3], en: 1, r: 6 }); c.puno = [0.3, 0.3]; c.tronco = { cad: 0.3, inc: 0.16 }; if (c.t % 15 < 12) c.mira = [0, y, z]; } },
  // Con la partitura no: de oído
  guitarra: { pose(c) { const U = USOS.tocando; U.pose(c); }, tras: (c) => USOS.tocando.tras(c), musica: 1 },
  // Se peina a quien está sentado delante: el cepillo baja por el pelo y la otra mano lo sigue. con: a quién
  peina: {
    pose(c) { const o = c.q.con && c.q.con(); if (!o || !o.esq || !o.fig) return; const w = c.de(o), f = (c.t % 2.6) / 2.6, k = f < 0.65 ? suave(f / 0.65) : 1 - suave((f - 0.65) / 0.35), fu = f < 0.65 ? 0 : 0.05, A = [w[0] - 0.02, w[1] + 0.1, w[2]]; c.m.w = w; const l = c.p.H_ || 1; void l; const n = Math.hypot(w[0], w[2]) || 1, ux = w[0] / n, uz = w[2] / n; c.m.b = [A[0] - ux * (0.1 + fu), A[1] - 0.2 * k, A[2] - uz * (0.1 + fu)]; const b = c.m.b; c.mano('r', [b[0] - 0.05 - ux * 0.05, b[1] + 0.02, b[2] - uz * 0.09], { d: [0.35, 0.1, 1], n: [0.7, -0.6, 0], codo: [-0.9, -0.35, -0.1], en: 1.1, r: 10 }); c.mano('l', [w[0] + 0.1, w[1] - 0.02 - 0.05 * k, w[2] - 0.06], { d: [-0.2, 0.2, 1], n: [-0.9, 0, 0.2], codo: [0.9, -0.3, -0.1], en: 1.5, r: 6 }); c.puno = [0.15, 0.7]; c.tronco = { cad: 0.12, inc: 0.08 }; c.mira = w; },
    tras(c) { if (!c.m.b) return; const h = c.mano3('r'), d = c.dir(h, c.m.b); c.pon('cepillo', h, d, 0.0).rotateY(PI / 2); },
  },
};

// Pone a alguien a lo suyo. q: { id, … }, lo que pida la faena · mat: el material de los muebles del sitio · s: su asiento, o null
// sigue: viene de otra faena y los brazos van de una a otra sin saltos
export function crearFaena(p, q, { mat, s = null, sombra = false, sigue = false }) {
  const D = FAENAS[q.id]; let c = null, fig = null; p.manera = p.manera || { m: 0, p: (q.i || 0) % 3, i: ((q.i || 0) * 0.37) % 1, l: 0 }; const suelo = s && s.alto ? s.y - 0.5 : 0;
  const u = { id: q.id, D, d: { id: '' }, o: { x: p.x, y: 0, z: p.z, a: (p.rumbo * 180) / PI, ...(q.o || {}) }, s: s ? { y: s.y, comodo: s.y < 0.47 && q.comodo } : null, P: { g: null, r: {} }, i: q.i || 0 }; p.uso = null;
  const viste = () => {
    if (c) c.suelta(); fig = p.fig; c = contexto(p, u, mat); c.sombra = sombra; c.q = q; c.t = (q.i || 0) * 2.3; c.hueso = c.don;
    // La cabeza de otro, vista desde éste
    c.de = (o) => { const h = dondeHueso(o.esq, 'head').p, a = Math.sin(o.rumbo), b = Math.cos(o.rumbo); return c.W(o.x + h[0] * b + h[2] * a, o.fig.malla.position.y + h[1] - p.fig.malla.position.y, o.z - h[0] * a + h[2] * b); };
  };
  if (s) p.postura('neutra', true); // y ya no cambia
  const f = {
    id: q.id, q, get c() { return c; }, anda: !!D.anda,
    // Después de p.vive() y antes de p.dibuja()
    paso(dt, quieta = false) {
      if (!p.fig) return; if (fig !== p.fig) { const era = !!fig; viste(); f.ya = era || !sigue ? 1 : 0; } const ya = f.ya; f.ya = 0; p.fija = null; let ap = s ? asienta(p, { ...s, hueco: !!s.alto }, 1) : null; if (!s) p.baja = 0;
      if (s && suelo) for (const l of ['l', 'r']) ap.pies[l] = [ap.pies[l][0], ap.pies[l][1] - 0.1, ap.pies[l][2], suelo * 0.62, 0.1];
      Object.assign(c, { dt, manos: {}, tronco: {}, puno: null, pies: null, mira: null, ojos: null, miraLado: null, quieta }); if (!quieta) c.t += dt; if (!f.musica && D.musica) { f.musica = 1; p.uso = { mus: null }; }
      const T0 = s ? { cad: 0, inc: 0.05, lad: 0 } : {}; D.pose(c); const T = { ...T0, ...c.tronco }; if (c.mira) T.cuello = 0; if (s) pisa(ap, c.pies, 1); if (c.mira && !(p.atento > 0)) clavada(p, c, T); if (c.ojos != null) p.ojos = Math.max(p.ojos, c.ojos);
      acomoda(p, c.manos, T, c.puno, dt, ya); p.apoyo = ap;
    },
    // Con las manos ya puestas (después de p.dibuja()). ve: si se está lo bastante cerca como para verlo
    tras(ve = true) { if (!c || fig !== p.fig) return; if (ve) { D.tras && D.tras(c); f.puesto = 1; } else if (f.puesto) { c.suelta(); f.puesto = 0; } },
    // Deja las cosas, pero no los brazos: otra faena sigue desde ahí
    pasa() { if (c) c.suelta(); c = fig = null; p.uso = null; },
    suelta() { if (c) c.suelta(); c = fig = null; p.toca = p.tronco = p.apoyo = p.fija = p.manos = null; p.baja = p.echado = 0; p.uso = null; },
  };
  return f;
}
