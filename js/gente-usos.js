// Lo que hace cada uno con las cosas de la casa: tocar el piano, dormir, coser, guisar, leer… Cada uso dice desde dónde se hace y,
// a cada momento, a dónde van las manos, los pies y la vista. Quien los manda es js/gente-casa.js; las cosas de la mano, js/casa-enseres.js.
import * as THREE from './lib/three.min.js';
import { agarre, altoDePie, dondeHueso, muslo } from './gente-andares.js';
import { enser } from './casa-enseres.js';

const PI = Math.PI, RAD = PI / 180, lim = (x, a, b) => (x < a ? a : x > b ? b : x), al = (a, b) => a + Math.random() * (b - a), una = (l) => l[Math.floor(Math.random() * l.length)], suave = (x) => x * x * (3 - 2 * x), onda = (t, s) => Math.sin((t / s) * 2 * PI);
const ABAJO = [0, -1, -0.25], TECLEA = [0, -0.5, 1];
// Un vaivén con descansos: 0 → 1 → 0 cada s segundos, quieto arriba y abajo
const vaiven = (t, s, q = 0.2) => { const f = (((t / s) % 1) + 1) % 1, k = f < 0.5 ? f * 2 : 2 - f * 2; return suave(lim((k - q) / (1 - 2 * q), 0, 1)); };

// ---------------- Con qué se cuenta en cada momento ----------------
// p: quien lo hace · u: el uso (buscaUsos) · mat: el material de los muebles
export function contexto(p, u, mat) {
  const O = u.o, A = (O.a || 0) * RAD, sa = Math.sin(A), ca = Math.cos(A), cosas = new Map(), c = {
    p, u, t: 0, dt: 0, k: 0, m: {}, H: p.alto / 1.65, hombre: p.ficha.hombre > 0.5, falda: p.ficha.ropa.some((r) => /^(falda|vestido|flamenca|abrigo|gabardina)/.test(r[0])), manos: {}, tronco: null, puno: [0.15, 0.15], pies: null, alto: null, rodilla: null, mira: null, ojos: null, acaba: false,
    // Un punto del mueble (en sus medidas, con el frente hacia +z), visto desde quien lo usa
    F(x, y, z) { return c.W(O.x + x * ca + z * sa, (O.y || 0) + y, O.z - x * sa + z * ca); },
    W(X, Y, Z) { const s = Math.sin(p.rumbo), k = Math.cos(p.rumbo), dx = X - p.x, dz = Z - p.z; return [dx * k - dz * s, Y, dx * s + dz * k]; },
    mundo(x, y, z) { return [O.x + x * ca + z * sa, (O.y || 0) + y, O.z - x * sa + z * ca]; },
    mano(l, q, o = {}) { c.manos[l] = { p: q, ...o }; },
    get cara() { if (!p.esq || !p.fig) return [0, 1.5 * c.H, 0.12]; const h = dondeHueso(p.esq, 'head'); return [h.p[0], h.p[1] + 0.07, h.p[2] + 0.1]; },
    // Una cosa que va con él, o puesta en el mueble
    cosa(n, enMueble) { const k = n + (enMueble ? '|m' : ''); let m = cosas.get(k); if (!m) { m = new THREE.Mesh(enser(n.split('#')[0]), mat); m.userData.comun = 1; m.castShadow = c.sombra !== false; m.receiveShadow = true; m.raycast = () => {}; (enMueble ? u.P.g : p.fig.malla).add(m); cosas.set(k, m); } m.visible = true; return m; },
    quita(n) { const m = cosas.get(n); if (m) m.visible = false; },
    // En la mano, en el sitio que se diga (con los dedos hacia +z y el dorso hacia arriba)
    enMano(n, l, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { const a = agarre(p.esq, l), m = c.cosa(n); Q.set(...a.q); m.position.set(x, y, z).applyQuaternion(Q).add(V.set(...a.p)); m.quaternion.copy(Q).multiply(Q2.setFromEuler(E.set(rx, ry, rz, 'YXZ'))); return m; },
    // De la mano a un punto: la cuchara, el pincel, la pluma
    haciaPunto(n, l, b, atras = 0) { const a = agarre(p.esq, l), m = c.cosa(n); V.set(...a.p); V2.set(...b).sub(V).normalize(); m.position.copy(V).addScaledVector(V2, -atras); m.quaternion.setFromUnitVectors(UP, V2); return m; },
    // El centro de la palma, la dirección de un punto a otro, dónde está un hueso, y algo alargado puesto en un punto y en una dirección
    mano3: (l) => agarre(p.esq, l).p, dir(a, b) { const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; }, don: (n) => dondeHueso(p.esq, n).p,
    pon(n, a, d, atras = 0) { const m = c.cosa(n); V2.set(...d); m.position.set(...a).addScaledVector(V2, -atras); m.quaternion.setFromUnitVectors(UP, V2); return m; },
    suelta() { for (const m of cosas.values()) if (m.parent) m.parent.remove(m); cosas.clear(); },
  };
  return c;
}
// Cómo se sienta: la cadera a la altura del asiento y los pies en el suelo. s: el asiento, { y, hueco, comodo } · u: de 0, de pie, a 1 · p.manera: la suya de poner los pies
export const NALGAS = 0.105;
export function asienta(p, s, u = 1) {
  const e = p.esq, H = p.alto / 1.65, h = p.ficha.hombre > 0.5, pe = altoDePie(e) - 0.015, z = s.hueco ? muslo(e) * 0.94 : Math.max(muslo(e) * 0.95, 0.43), x = (h ? 0.125 : 0.075) * H, m = p.manera ? p.manera.p : 0, at = s.hueco ? 0.11 : 0.03, ab = h ? 0.16 : 0.06, alto = pe + (s.y + NALGAS - pe) * suave(u); p.baja = pe - alto;
  return { alto, pies: { l: [x, z - (m === 1 ? at : 0), ab], r: [-x, z - (m === 2 ? at : 0), ab] }, w: lim(u * 7, 0, 1) };
}
// Los pies que pide el uso, mezclados con los de estar sentado
export const pisa = (ap, pies, k) => { if (pies && ap) for (const l of ['l', 'r']) if (pies[l]) ap.pies[l] = ap.pies[l].map((v, i) => v + (pies[l][i] - v) * k).concat(pies[l].slice(ap.pies[l].length)); };
// Hacia dónde vuelve la cabeza para mirar lo que tiene entre manos (c.mira)
export function clavada(p, c, T) { const w = c.mira, h = c.cara, x = w[0] - h[0], z = w[2] - h[2] + 0.1; p.fija = [Math.atan2(x, Math.max(z, 0.05)) - (T.gir || 0), Math.atan2(w[1] - h[1], Math.hypot(x, z)) * 0.72 + (T.cad || 0) + (T.inc || 0)]; }
// Todo va a su sitio poco a poco. manos, T (el tronco), puno: a dónde · ya: de golpe · f: con qué prisa va el tronco
const CODO = { l: [0.6, -0.7, -0.4], r: [-0.6, -0.7, -0.4] }, acerca = (a, b, f) => { for (let i = 0; i < 3; i++) a[i] += (b[i] - a[i]) * f; };
export function acomoda(p, manos, T, puno, dt, ya, prisa = 5) {
  const M = p.toca || (p.toca = { l: null, r: null }); for (const l of ['l', 'r']) { const a = M[l], b = manos[l], en = b && b.en != null ? b.en : 1; if (!b) { if (a && (a.w -= a.w * Math.min(1, dt * 5) + dt * 0.1) < 0.004) M[l] = null; continue; } if (!a || ya) { M[l] = { p: [...b.p], d: [...b.d], n: [...b.n], codo: [...(b.codo || CODO[l])], en, w: ya ? 1 : 0 }; continue; } const f = 1 - Math.exp(-(b.r || 6) * dt); acerca(a.p, b.p, f); acerca(a.d, b.d, f); acerca(a.n, b.n, f); if (b.codo) acerca(a.codo, b.codo, f); a.en += (en - a.en) * f; a.w += ((b.w == null ? 1 : b.w) - a.w) * (1 - Math.exp(-4.5 * dt)); }
  const t = p.tronco || (p.tronco = { cad: 0, inc: 0, gir: 0, lad: 0, cuello: 0 }), f = ya ? 1 : 1 - Math.exp(-prisa * dt); for (const k in t) t[k] += (((T && T[k]) || 0) - t[k]) * f; const g = p.manos || (p.manos = [0, 0]); g[0] += ((puno ? puno[0] : 0) - g[0]) * f; g[1] += ((puno ? puno[1] : 0) - g[1]) * f; p.echado = t.cad + t.inc;
}
const Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), V2 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);

// ---------------- Música ----------------
let MEL = null; const melodias = () => MEL || (MEL = import('./melodias.js').then((m) => m.MELODIAS.filter((x) => !x.eco).map((x) => ({ x, ev: null, m }))));
// La melodía que toca: [{ m, t, d }]. Con sonido la elige quien la hace sonar (uso.ev); si no, cualquiera, para mover las manos por las teclas que son
export async function melodia(tope = 40) { const l = await melodias(), q = una(l); if (!q.ev) { let n = 0; const s = 60 / (q.x.bpm || 100); q.ev = []; for (const x of q.m.parse(q.x)) { const d = x.d * s; if (n + d > tope && x.ph) break; if (x.m != null) q.ev.push({ m: x.m, t: n, d: d * 0.92 }); n += d; } q.fin = n; } return { t: q.x.t, ev: q.ev, fin: q.fin }; }
const BLANCA = [0, 0.5, 1, 1.5, 2, 3, 3.5, 4, 4.5, 5, 5.5, 6], tecla = (m) => { const n = m % 12, o = Math.floor(m / 12) - 4; return [lim(-0.6825 + (o * 7 + BLANCA[n] + 0.5) * 0.065, -0.66, 0.66), BLANCA[n] % 1 ? 0.765 : 0.752, BLANCA[n] % 1 ? 0.2 : 0.262]; };
function musica(c) { const s = c.p.uso; if (!s.mus && !s.pide_) { s.pide_ = 1; melodia().then((q) => { if (!s.mus) { s.mus = q; s.t0 = c.t + 0.6; } }).catch(() => {}); } if (!s.mus) return null; const t = c.t - s.t0; if (t > s.mus.fin + 2.5 && !s.suena) { s.mus = null; s.pide_ = 0; return null; } return { t, ev: s.mus.ev }; }

// ---------------- Posturas que comparten varios ----------------
const dePie = (c, o = {}) => { const H = c.H; c.pies = { l: [0.095 * H, o.zl || 0.02, 0.14], r: [-0.095 * H, o.zr || -0.02, 0.14] }; };
const bebe = (c, l, s = 7) => { // la taza, de la mitad del pecho a la boca
  const k = vaiven(c.t + 1.5, s, 0.3), b = c.cara, y = (c.u.s ? c.u.s.y + 0.52 : 1.1) * (c.u.s ? 1 : c.H), q = l === 'r' ? -1 : 1, a = [q * 0.12, y, 0.3]; c.mano(l, [a[0] + (b[0] + q * 0.075 - a[0]) * k, a[1] + (b[1] - 0.075 - a[1]) * k, a[2] + (b[2] + 0.055 - a[2]) * k], { d: [-q * 0.75, 0.25, 0.45], n: [-q * 0.45, 0.1, -0.85], codo: [q * 0.6, -0.8, 0], en: 1 }); c.tronco.cuello = -0.1 * k; return k;
};

// ---------------- Los usos ----------------
// de: a qué muebles les vale · t: cómo se le pide · g: qué está haciendo · cuerpo: pie, silla, tumba o rodilla · dura: segundos cuando lo hace por su cuenta · peso: cuánto le apetece (0: solo si se le pide) · hora(h): y según la hora
// x, z, a: desde dónde, en las medidas del mueble · cerca: a qué distancia, por el lado que se pueda · nino: también los niños · pose(c), a cada momento · tras(c): las cosas de la mano, ya puestas las manos
export const dice = (u, k) => { const x = u.D[k]; return typeof x === 'string' ? x : x[u.d.id]; };
const NOCHE = (h) => (h >= 23 || h < 7 ? 5 : h >= 15 && h < 17.5 ? 2.2 : h >= 21 ? 1.4 : 0.35), COMIDA = (h) => ((h > 11.5 && h < 14.5) || (h > 19.5 && h < 22) ? 2.2 : 0.9), DIA = (h) => (h > 8 && h < 21 ? 1.2 : 0.3);
export const USOS = {
  dormir: { t: 'Echarse un rato', g: 'durmiendo', de: (P) => P.d.le && !/^(banera|hamaca|litera)$/.test(P.d.id), cuerpo: 'tumba', dura: [70, 160], peso: 1, hora: NOCHE, nino: 1,
    pose(c) { const H = c.H; c.ojos = lim((c.t - 1.2) / 1.5, 0, 1); c.mano('l', [0.075, 1.0 * H, 0.215], { d: [-1, -0.25, 0.1], n: [0, 0, -1], codo: [1, -0.2, -0.5], r: 3 }); c.mano('r', [-0.09, 1.075 * H, 0.2], { d: [1, -0.2, 0.05], n: [0, 0, -1], codo: [-1, -0.2, -0.5], r: 3 }); c.puno = [0.2, 0.2]; c.tronco = c.u.d.id === 'divan' ? { inc: 0.62, cuello: 0.12 } : { inc: 0.1, cuello: 0.16 }; c.miraLado = 0.35 * (c.u.i % 2 ? 1 : -1); },
    tras(c) { const m = c.cosa('manta'), k = suave(lim((c.t - 0.2) / 1.4, 0, 1)) * suave(lim(c.sale == null ? 1 : 1 - c.sale * 1.9, 0, 1)); m.visible = k > 0.02; const dv = c.u.d.id === 'divan', z = (dv ? 0.92 : 1) * (c.falda ? 1.45 : 1); m.scale.set((dv ? 0.8 : 1) * (c.falda ? 1.1 : 1), k * c.H * (dv ? 0.86 : 1), z); m.position.set(0, dv ? 0.1 : 0, c.falda ? 0.1 * (z - 1) : 0); /* la falda abulta debajo de la manta */ } },
  piano: { t: 'Tocar el piano', g: 'tocando el piano', de: 'piano', cuerpo: 'silla', x: 0, z: 0.62, a: 180, dura: [45, 90], peso: 1.3, nino: 1, musica: 1,
    pose(c) {
      const q = musica(c), M = c.m; if (q && q.ev !== M.ev) { M.ev = q.ev; const l = q.ev.map((e) => e.m).sort((a, b) => a - b); M.corte = l[Math.floor(l.length * 0.42)] || 64; M.l = tecla((l[0] || 60)); M.r = tecla(l[l.length - 1] || 72); M.i = -1; M.pl = M.pr = 0; } if (!M.l) { M.l = tecla(60); M.r = tecla(67); M.pl = M.pr = 0; }
      if (q) { let i = -1; for (let j = Math.max(0, M.i); j < q.ev.length && q.ev[j].t <= q.t + 0.11; j++) i = j; if (q.t < 0.2) M.i = -1; if (i >= 0) { M.i = i; const e = q.ev[i], l = e.m < M.corte ? 'l' : 'r', on = q.t >= e.t - 0.02 && q.t < e.t + e.d * 0.8; M[l] = tecla(e.m); M['p' + l] = on ? 1 : 0; M[l === 'l' ? 'pr' : 'pl'] = 0; if (M.r[0] - M.l[0] < 0.1) { if (l === 'l') M.r = [M.l[0] + 0.1, 0.752, 0.27]; else M.l = [M.r[0] - 0.1, 0.752, 0.27]; } } }
      for (const l of ['l', 'r']) { const k = M[l], s = l === 'l' ? 1 : -1; c.mano(l, c.F(k[0], k[1] + 0.034 - 0.024 * M['p' + l], k[2]), { d: [-s * 0.16, -0.42, 1], n: [0, -1, -0.4], codo: [s * 0.8, -0.6, -0.4], en: 1.75, r: 17 }); }
      c.puno = [0.3, 0.3]; c.tronco = { cad: 0.1, inc: 0.1, lad: onda(c.t, 5.2) * 0.05, cuello: 0.12 + onda(c.t, 2.6) * 0.03 }; c.mira = Math.floor(c.t / 6) % 3 ? c.F((M.l[0] + M.r[0]) / 2, 0.76, 0.24) : c.F(0, 1.08, 0.1); c.pies = { r: [-0.1, 0.5, 0.05, 0.02] };
    } },
  coser: { t: 'Coser a máquina', g: 'cosiendo', de: 'coser', cuerpo: 'silla', x: -0.06, z: 0.47, a: 180, dura: [40, 90], peso: 1.2,
    pose(c) {
      const YT = c.u.P.r.yt || 0.74, f = (c.t % 7) / 7, va = f < 0.86, z = va ? 0.1 - 0.075 * ((f / 0.86) % 1) : 0.025 + 0.075 * suave((f - 0.86) / 0.14), tira = !va, rueda = c.t % 21 < 2.6 && c.t > 1, a = c.t * 7; c.mano('l', c.F(-0.235, YT + 0.03, z + 0.02), { d: [-0.35, -0.12, 1], n: ABAJO, codo: [0.9, -0.5, -0.3], en: 1.3 });
      if (rueda) c.mano('r', c.F(0.27, YT + 0.17 + Math.cos(a) * 0.055, 0.02 + Math.sin(a) * 0.055), { d: [0.5, 0, 1], n: [1, -0.2, 0], codo: [-0.8, -0.5, -0.3], en: 1.2, r: 12 }); else c.mano('r', c.F(-0.045, YT + 0.03, z + 0.03), { d: [0.3, -0.12, 1], n: ABAJO, codo: [-0.9, -0.5, -0.3], en: 1.3 });
      c.puno = [0.05, rueda ? 0.7 : 0.05]; c.tronco = { cad: 0.05, inc: 0.12 }; c.mira = c.F(-0.14, YT, 0.03); const p = tira || rueda ? 0 : onda(c.t, 0.55) * 0.16; c.pies = { l: [0.07, 0.4, 0.05, 0.075, 0.16 + p], r: [-0.07, 0.37, 0.05, 0.07, 0.16 + p] };
    } },
  escribir: { t: 'Escribir a máquina', g: 'escribiendo a máquina', de: 'escribir', cuerpo: 'silla', mesa: 0.21, dura: [35, 80], peso: 1,
    pose(c) {
      const M = c.m; if (!(c.t < M.sig)) { M.sig = c.t + al(0.11, 0.24); M.n = (M.n || 0) + 1; const l = Math.random() < 0.5 ? 'l' : 'r', f = Math.floor(al(0, 4)); M.q = l; M[l] = [(l === 'l' ? -1 : 1) * al(0.02, 0.12), 0.066 + (3 - f) * 0.013, 0.13 - (3 - f) * 0.032]; if (M.n % 34 === 0) { M.sig = c.t + 1.5; M.carro = c.t; } if (!M.l) M.l = [-0.07, 0.08, 0.08]; if (!M.r) M.r = [0.07, 0.08, 0.08]; }
      const carro = M.carro != null ? c.t - M.carro : 9; for (const l of ['l', 'r']) { const s = l === 'l' ? 1 : -1, k = M[l], b = M.q === l && M.sig - c.t > 0.06 ? 0 : 0.026; if (l === 'l' && carro < 1.4) c.mano(l, c.F(-0.25 + 0.16 * suave(lim((carro - 0.4) / 0.6, 0, 1)), 0.19, -0.06), { d: [-0.6, -0.1, 1], n: [-1, -0.2, 0], codo: [0.9, -0.4, -0.3], en: 1.5, r: 8 }); else c.mano(l, c.F(k[0], k[1] + 0.012 + b, k[2]), { d: [-s * 0.22, -0.55, 1], n: [0, -1, -0.5], codo: [s * 0.9, -0.5, -0.3], en: 1.35, r: 22 }); }
      c.puno = [0.35, 0.35]; c.tronco = { cad: 0.07, inc: 0.1 }; c.mira = c.t % 9 < 6 ? c.F(0, 0.28, -0.13) : c.F(0, 0.08, 0.08);
    } },
  carta: { t: 'Escribir una carta', g: 'escribiendo una carta', de: /^(escritorio|mesa_est|secreter)$/, cuerpo: 'silla', x: 0, z: null, a: 180, dura: [35, 80], peso: 0.9, nino: 1,
    pose(c) {
      const B = c.u.b[3], S = c.u.d.id === 'secreter', y = S ? 0.727 : c.u.d.id === 'mesa_est' ? 0.742 : 0.739, z0 = B - (S ? 0.2 : 0.17), n = Math.floor(c.t / 4.2), f = (c.t % 4.2) / 4.2, x = -0.075 + 0.14 * Math.min(1, f / 0.88), ren = -0.08 + ((n % 9) * 0.017), vuelve = f > 0.88 ? 0.012 : 0, piensa = n % 6 === 5; c.m.y = y; c.m.z = z0; c.m.punta = [0.02 + x + 0.02 * ren, y + 0.004 + vuelve, z0 + ren + onda(c.t, 0.27) * 0.004];
      if (piensa) { const k = c.cara; c.mano('r', [k[0] - 0.05, k[1] - 0.1, k[2] + 0.02], { d: [0.5, 0.75, -0.3], n: [0.5, 0, -0.8], codo: [-0.4, -0.9, 0.2], r: 4 }); c.mira = c.F(0.4, 1.35, -0.6); } else { const q = c.m.punta; c.mano('r', c.F(q[0] + 0.045, q[1] + 0.05, q[2] + 0.055), { d: [0.4, -0.35, 1], n: [0.75, -0.7, 0], codo: [-0.8, -0.6, -0.2], en: 1.25, r: 14 }); c.mira = c.F(...q); }
      c.mano('l', c.F(-0.13, y + 0.02, z0 + 0.03), { d: [-0.55, -0.12, 0.85], n: ABAJO, codo: [0.9, -0.5, -0.2], en: 1.2 }); c.puno = [0.05, 0.55]; c.tronco = { cad: 0.12, inc: 0.14, lad: 0.02 }; c.m.piensa = piensa;
    },
    tras(c) { const h = c.cosa('papel', 1); h.position.set(0.02, c.m.y + 0.001, c.m.z); h.rotation.set(0, 0.12, 0); const m = c.m; if (m.piensa) c.enMano('pluma', 'r', -0.02, 0, 0.05, 0.4, 0, 1.2); else c.haciaPunto('pluma', 'r', c.F(...m.punta), -0.0).position.set(...c.F(...m.punta)).addScaledVector(V2, -0.082); } },
  pintar: { t: 'Pintar', g: 'pintando', de: 'caballete', cuerpo: 'pie', x: -0.06, z: 0.62, a: 180, dura: [40, 90], peso: 1.3, hora: DIA, nino: 1,
    pose(c) {
      const H = c.H, M = c.m, s = 8.5, f = c.t % s, moja = f < 1.5, n = Math.floor(c.t / s); if (M.n !== n) { M.n = n; M.x = al(-0.18, 0.18); M.y = al(-0.12, 0.13); M.a = al(-0.6, 0.6); M.l = al(0.03, 0.09); } const w = Math.sin(f * 4.2) * M.l, X = M.x + Math.cos(M.a) * w + f * 0.004, Y = M.y + Math.sin(M.a) * w; dePie(c, { zl: 0.05, zr: -0.05 }); const L = c.m.pal = [0.17, 1.03 * H, 0.3];
      M.punta = moja ? [L[0] - 0.05 + onda(f, 0.6) * 0.012, L[1] + 0.025, L[2] + 0.05] : c.F(X, 0.985 + Y, 0.075 - Y * 0.13); const q = M.punta; c.mano('r', moja ? [q[0] - 0.07, q[1] + 0.11, q[2] - 0.03] : [q[0] - 0.05, q[1] - 0.05, q[2] - 0.17], { d: moja ? [0.5, -0.3, 0.8] : [0.35, 0.25, 1], n: [0.8, -0.5, 0], codo: [-0.8, -0.7, -0.1], en: 1, r: 9 });
      c.mano('l', [L[0] + 0.02, L[1] - 0.012, L[2] - 0.04], { d: [-0.35, 0, 1], n: [0, 1, 0], codo: [0.6, -0.9, -0.1], en: 1 }); c.puno = [0.35, 0.55]; c.tronco = { cad: 0.04, lad: onda(c.t, 9) * 0.03, cuello: moja ? 0.2 : 0 }; c.mira = moja ? L : c.F(X * 0.6, 0.985 + Y * 0.6, 0.07);
    },
    tras(c) { const a = c.enMano('paleta', 'l'); a.rotation.set(-0.12, 0.5, -0.05, 'YXZ'); a.position.x -= 0.02; a.position.y += 0.012; a.position.z += 0.06; const m = c.haciaPunto('pincel', 'r', c.m.punta); m.position.set(...c.m.punta).addScaledVector(V2, -0.212); } },
  guisar: { t: 'Preparar la comida', g: 'guisando', de: /^(fogon|cocina_lena)$/, cuerpo: 'pie', x: 0, z: null, a: 180, dura: [35, 80], peso: 2, hora: COMIDA,
    olla: (c) => (c.u.d.id === 'fogon' ? [-0.14, 0.884, 0.12] : [0.1, 0.842, 0.06]),
    pose(c) {
      const o = USOS.guisar.olla(c), f = c.t % 13, prueba = f > 9.5 && f < 12.3, a = c.t * 4.4, H = c.H; dePie(c, { zl: 0.03 }); c.m.punta = [o[0] + Math.cos(a) * 0.055, o[1] + 0.05, o[2] + Math.sin(a) * 0.05]; const b = c.cara; c.m.prueba = prueba;
      if (prueba) c.mano('r', [b[0] - 0.16, b[1] - 0.12, b[2] + 0.15], { d: [0.75, 0.35, -0.2], n: [0.2, -0.4, -0.9], codo: [-0.8, -0.6, 0.1], r: 5 }); else c.mano('r', c.F(o[0] + 0.05 + Math.cos(a) * 0.035, o[1] + 0.265, o[2] + 0.075 + Math.sin(a) * 0.03), { d: [0.55, -0.45, 0.7], n: [0.5, -0.4, -0.75], codo: [-0.9, -0.35, -0.2], en: 0.9, r: 12 });
      c.mano('l', c.F(o[0] - 0.15, o[1] + 0.115, o[2] + 0.03), { d: [-0.55, -0.15, 0.9], n: [-0.6, -0.8, 0], codo: [0.8, -0.6, -0.3], en: 1.3 }); c.puno = [0.35, 0.85]; c.tronco = { cad: 0.1, inc: 0.06, cuello: prueba ? 0 : 0.18 }; c.mira = prueba ? null : c.F(...o); void H;
    },
    tras(c) { const o = USOS.guisar.olla(c), m = c.cosa('olla', 1); m.position.set(...o); if (c.m.prueba) { const b = c.cara; c.haciaPunto('cuchara', 'r', [b[0] + 0.0, b[1] - 0.055, b[2] + 0.02]); } else c.haciaPunto('cuchara', 'r', c.F(...c.m.punta)); } },
  fregar: { t: 'Fregar los platos', g: 'fregando los platos', de: 'fregadero', cuerpo: 'pie', x: 0, z: null, a: 180, dura: [25, 55], peso: 1.1,
    pose(c) { const a = c.t * 5, f = c.t % 6, moja = f < 1.6 ? 0.05 : 0; dePie(c); c.mano('l', c.F(-0.09, 0.875 - moja, 0.06), { d: [-0.45, 0.1, 0.9], n: [-0.7, 0.1, -0.5], codo: [0.8, -0.6, -0.2], en: 1 }); c.mano('r', c.F(0.02 + Math.cos(a) * 0.05, 0.905 - moja + Math.sin(a) * 0.045, 0.075), { d: [0.75, 0, 0.6], n: [0.3, -0.1, 0.9], codo: [-0.8, -0.5, -0.3], en: 1.2, r: 14 }); c.puno = [0.5, 0.2]; c.tronco = { cad: 0.18, inc: 0.12, cuello: 0.18 }; c.mira = c.F(0, 0.88, 0.05); },
    tras(c) { const p = c.enMano('plato', 'l', 0, -0.012, 0.075); p.quaternion.setFromEuler(E.set(-1.15, 0, 0.1, 'YXZ')); c.enMano('trapo', 'r', 0, -0.018, 0.03); } },
  lavar: { t: 'Lavar la ropa', g: 'lavando la ropa', de: 'lavadero', cuerpo: 'pie', x: 0.27, z: null, a: 180, dura: [25, 55], peso: 0.8, hora: DIA,
    pose(c) { const k = onda(c.t, 0.95) * 0.5 + 0.5, z = 0.17 - k * 0.24, y = 0.83 - k * 0.03; dePie(c, { zl: 0.06, zr: -0.06 }); c.mano('r', c.F(0.33, y + 0.03, z), { d: [0.25, -0.3, 1], n: ABAJO, codo: [-0.7, -0.6, -0.4], r: 14 }); c.mano('l', c.F(0.21, y + 0.03, z + 0.02), { d: [-0.25, -0.3, 1], n: ABAJO, codo: [0.7, -0.6, -0.4], r: 14 }); c.puno = [0.55, 0.55]; c.tronco = { cad: 0.3 + 0.06 * k, inc: 0.18, cuello: 0.05 }; c.mira = c.F(0.27, 0.84, 0.05); c.m.q = [0.27, y + 0.012, z - 0.03]; },
    tras(c) { const m = c.cosa('trapo', 1); m.position.set(...c.m.q); m.scale.set(1.9, 1.3, 1.6); m.rotation.set(-0.05, 0.3, 0); } },
  lavarse: { t: 'Lavarse la cara', g: 'lavándose la cara', de: /^(lavabo|palanganero)$/, cuerpo: 'pie', x: 0, z: null, a: 180, dura: [14, 22], peso: 0.5, nino: 1,
    pose(c) { const k = vaiven(c.t, 5, 0.24), y = c.u.d.id === 'lavabo' ? 0.86 : 0.8, b = c.cara, A = c.F(0, y, 0.05), sube = k; dePie(c); for (const [l, s] of [['l', 1], ['r', -1]]) c.mano(l, [A[0] + s * 0.045 + (b[0] + s * 0.05 - A[0] - s * 0.045) * sube, A[1] + (b[1] - 0.035 - A[1]) * sube + (sube > 0.9 ? onda(c.t, 0.4) * 0.02 : 0), A[2] + (b[2] + 0.045 - A[2]) * sube], { d: sube > 0.5 ? [-s * 0.2, 1, 0.1] : [-s * 0.45, -0.25, 1], n: sube > 0.5 ? [-s * 0.25, 0, -1] : [-s * 0.3, 0.9, 0], codo: [s * 0.7, -0.7, 0.1], en: 1.2, r: 8 }); c.puno = [0.3, 0.3]; c.tronco = { cad: 0.34 - 0.1 * k, inc: 0.16, cuello: 0.12 }; c.ojos = k > 0.6 ? 1 : 0; } },
  arreglarse: { t: 'Peinarse', g: 'peinándose', de: /^(tocador|toc_fald)$/, cuerpo: 'silla', x: 0, z: null, a: 180, dura: [25, 50], peso: 0.8, nino: 1,
    pose(c) { peina(c); c.mano('l', [0.1, c.u.s.y + 0.17, 0.26], { d: [-0.4, -0.2, 1], n: [-0.1, -1, -0.2], codo: [0.7, -0.4, -0.5] }); c.mira = c.F(0, 1.14, -0.15); }, tras: (c) => cepilla(c) },
  mirarse: { t: 'Mirarse al espejo', g: 'mirándose al espejo', de: /^(espejo|espejo_pie|armario|armario_lunas)$/, cuerpo: 'pie', x: 0, z: null, lejos: 0.35, a: 180, dura: [12, 24], peso: 0.7, nino: 1,
    pose(c) { const H = c.H, f = c.t % 12, b = c.cara; dePie(c, { zr: 0.05 }); const g = f < 5 ? 0 : f < 8.5 ? 0.45 : -0.45; c.tronco = { gir: g, lad: g * 0.12, cuello: 0 }; if (f < 5) { const y = Math.sin(f * 1.8) * 0.035; c.mano('r', [b[0] - 0.105, b[1] + 0.05 + y, b[2] - 0.06], { d: [0.35, 0.9, -0.35], n: [0.85, -0.2, -0.2], codo: [-1, -0.2, 0.25], en: 1.4, r: 5 }); c.mano('l', [b[0] + 0.105, b[1] + 0.03 - y, b[2] - 0.05], { d: [-0.35, 0.9, -0.35], n: [-0.85, -0.2, -0.2], codo: [1, -0.2, 0.25], en: 1.4, r: 5 }); } else for (const [l, s] of [['l', 1], ['r', -1]]) c.mano(l, [s * 0.165 * (c.hombre ? 1.05 : 1), 0.99 * H, 0.05], { d: [-s * 0.35, -0.75, 0.5], n: [-s, -0.2, 0], codo: [s, -0.1, -0.7], en: 0.9, r: 4 }); c.puno = [0.12, 0.12]; c.mira = [0, 1.5 * H, 2]; } },
  leer: { t: 'Leer un libro', g: 'eligiendo un libro', de: /^(estanteria|libreria|bib_crist|libros_pila)$/, cuerpo: 'pie', cerca: 1, dura: [2.6, 2.6], luego: 'leyendo', peso: 1.8, nino: 1,
    pose(c) { const pila = c.u.d.id === 'libros_pila', k = lim(c.t / 1.1, 0, 1), y = pila ? 0.1 : c.H * 1.22; dePie(c); c.mano('r', c.t < 1.7 ? c.F(c.m.x || 0, pila ? y : y, pila ? 0.03 : c.u.b[3] - 0.02) : [-0.1, 1.05 * c.H, 0.26], { d: pila ? [0.2, -0.6, 0.8] : [0.05, 0.1, 1], n: pila ? ABAJO : [0.9, 0, 0], codo: [-0.7, -0.7, -0.1], en: 1.3, r: 5 }); c.puno = [0.1, 0.45]; c.tronco = { cad: pila ? 0.15 : 0.03, cuello: 0 }; c.mira = c.F(0, y, 0); void k; },
    tras(c) { if (c.t > 1.35) llevaLibro(c); } },
  leyendo: { t: 'Leer un libro', g: 'leyendo', cuerpo: 'silla', dura: [50, 120],
    pose(c) { const H = c.H, y = c.u.s ? c.u.s.y + 0.3 + 0.1 * H : 1.1 * H, z = 0.31 * H + 0.02; if (!c.u.s) dePie(c); const f = c.t % 12, pasa = f > 10.6 ? (f - 10.6) / 1.4 : 0; c.m.B = [0, y, z]; c.m.pasa = pasa; c.mano('l', [0.125, y - 0.018, z - 0.02], { d: [-0.3, 0.15, 1], n: [-0.35, 0.9, 0], codo: [0.7, -0.7, -0.35], en: 0.95 }); if (pasa > 0.02) { const a = lim((pasa - 0.2) / 0.6, 0, 1) * PI; c.mano('r', [-Math.cos(a) * 0.1, y + 0.035 + Math.sin(a) * 0.07, z + 0.03], { d: [0.3, -0.35, 1], n: [0.5, -0.8, 0], codo: [-0.7, -0.5, -0.2], en: 1.7, r: 10 }); } else c.mano('r', [-0.125, y - 0.018, z - 0.02], { d: [0.3, 0.15, 1], n: [0.35, 0.9, 0], codo: [-0.7, -0.7, -0.35], en: 0.95 }); c.puno = [0.35, pasa ? 0.2 : 0.35]; c.tronco = { cad: c.u.s && c.u.s.comodo ? -0.1 : 0, inc: 0.1 }; c.mira = [onda(c.t, 3.1) * 0.05, y + 0.03 - (f / 12) * 0.05, z]; },
    tras(c) { c.quita('cerrado'); const b = c.m.B, m = c.cosa('libro' + (c.tapa || '')); m.position.set(b[0], b[1], b[2]); m.rotation.set(-0.72, 0, 0); const h = c.cosa('hoja'), a = lim((c.m.pasa - 0.2) / 0.6, 0, 1); h.visible = a > 0.01 && a < 0.99; h.position.copy(m.position); h.quaternion.copy(m.quaternion).multiply(Q2.setFromEuler(E.set(0, 0, PI - a * PI + (a < 0.5 ? -0.2 : 0.2) * -1 * 0))); }, lleva: (c) => llevaLibro(c) },
  guitarra: { t: 'Tocar la guitarra', g: 'cogiendo la guitarra', de: 'guitarra', cuerpo: 'pie', x: 0, z: 0.5, a: 180, dura: [1.6, 1.6], luego: 'tocando', peso: 1, nino: 1,
    pose(c) { dePie(c); c.mano('r', c.F(0, 0.78, 0.0), { d: [0.2, -0.2, 1], n: [0.6, 0, 0.5], codo: [-0.7, -0.7, -0.2], r: 6 }); c.tronco = { cad: 0.28, inc: 0.15, cuello: 0.1 }; c.puno = [0.2, 0.6]; c.mira = c.F(0, 0.7, 0); if (c.t > 1) { c.p.uso.guarda = c.u.P; c.u.P.malla.visible = false; } } },
  tocando: { t: 'Tocar la guitarra', g: 'tocando la guitarra', cuerpo: 'silla', sin: 1, dura: [45, 90], musica: 1, inst: 'guitarra',
    pose(c) {
      const y = c.u.s.y, q = musica(c), M = c.m; let cae = onda(c.t, 0.62); if (q) { let i = -1; for (let j = Math.max(0, M.i || 0); j < q.ev.length && q.ev[j].t <= q.t + 0.05; j++) i = j; if (q.t < 0.1) M.i = 0; if (i >= 0) { M.i = i; const e = q.ev[i]; cae = i % 2 ? 1 : -1; M.tr = 0.62 + ((e.m * 7) % 5) * 0.05; } } M.G = [-0.16, y + 0.17, 0.19]; const g = eje(c), P = (d, x, z) => [M.G[0] + g[0] * d - g[1] * x, M.G[1] + g[1] * d + g[0] * x, M.G[2] + z];
      c.mano('r', P(0.27, cae * 0.03, 0.1), { d: [0.72, -0.62, 0.05], n: [0, 0.1, -1], codo: [-0.75, 0.1, 0.1], en: 1.55, r: 16 }); c.mano('l', P(M.tr || 0.75, 0.0, 0.085), { d: [-0.45, 0.75, 0.1], n: [-0.5, -0.35, -0.8], codo: [0.75, -0.8, 0.15], en: 1.35, r: 9 }); c.puno = [0.65, 0.35]; c.tronco = { cad: 0.06, inc: 0.1, gir: -0.1, cuello: 0.14 }; c.mira = Math.floor(c.t / 7) % 2 ? P(0.8, 0, 0) : null; c.pies = { l: [0.13, 0.42, 0.15], r: [-0.11, 0.36, 0.2, 0, Math.max(0, onda(c.t, 1.24)) * -0.12] };
    },
    tras(c) { const m = c.cosa('guitarra'), g = eje(c); m.position.set(...c.m.G); m.rotation.set(-0.12, 0.0, Math.atan2(g[1], g[0]) - PI / 2, 'YXZ'); },
    lleva(c) { c.mano('r', [-0.25, Math.max(0.6, 0.84 * c.H - c.p.baja), 0.08], { d: [0.25, -0.35, 0.9], n: [-0.95, 0, 0.2], codo: [-0.5, -0.5, -0.7], en: 1 }); c.puno = [0, 0.8]; return () => { const m = c.enMano('guitarra', 'r'); m.rotation.set(0.32, -PI / 2, 0, 'XYZ'); V.set(0.02, -0.53, -0.02).applyQuaternion(m.quaternion); m.position.add(V); }; } },
  cafe: { t: 'Tomarse un café', g: 'sirviéndose un café', de: 'cafetera', cuerpo: 'pie', cerca: 1, dura: [1.8, 1.8], luego: 'tomando', peso: 1.3, hora: (h) => (h > 7 && h < 12 ? 2 : h > 15 && h < 18 ? 2 : 0.6),
    pose(c) { dePie(c); c.mano('r', c.F(0.07, 0.07, 0.04), { d: [0.25, -0.35, 1], n: [0.7, -0.6, 0], codo: [-0.7, -0.6, -0.2], en: 1.4, r: 6 }); c.tronco = { cad: 0.16, inc: 0.06, cuello: 0.12 }; c.mira = c.F(0, 0.08, 0); c.puno = [0.1, 0.5]; } },
  tomando: { t: 'Tomarse un café', g: 'tomándose un café', cuerpo: 'silla', dura: [35, 70],
    pose(c) { c.tronco = { cad: c.u.s && c.u.s.comodo ? -0.08 : 0, inc: 0.04 }; c.m.k = bebe(c, 'r'); if (!c.u.s) dePie(c); const y = c.u.s ? c.u.s.y + 0.44 : 1.06 * c.H; c.mano('l', [0.03, y, 0.3], { d: [-0.55, 0, 0.85], n: [0, 1, 0], codo: [0.6, -0.8, -0.2], en: 1 }); c.puno = [0.3, 0.65]; if (c.m.k > 0.7) c.ojos = null; },
    tras(c) { const m = c.enMano('taza', 'r'); taza(c, m); const p = c.enMano('platillo', 'l', 0, 0.034, 0.02); p.rotation.set(0, 0, 0); }, lleva(c) { c.mano('r', [-0.13, 1.08 * c.H - c.p.baja, 0.3], { d: [0.75, 0.1, 0.5], n: [0.4, 0, -0.85], codo: [-0.6, -0.8, 0] }); c.puno = [0, 0.65]; return () => taza(c, c.enMano('taza', 'r')); } },
  regar: { t: 'Regar las plantas', g: 'regando las plantas', de: /^(aspidistra|helecho|kentia|limonero|geranio|jarron|cactus)$/, cuerpo: 'pie', cerca: 1, dura: [9, 14], peso: 1.1, hora: DIA, nino: 1,
    pose(c) { const y = c.u.o.y || 0, H = c.H, riega = c.t > 1.4, alto = { aspidistra: 0.34, helecho: 0.36, kentia: 0.36, limonero: 0.44, geranio: 0.2, jarron: 0.24, cactus: 0.14 }[c.u.d.id] || 0.3; dePie(c, { zl: 0.06 }); const T = c.F(0, alto, 0), d = Math.hypot(T[0], T[2]), k = 0.26; c.m.riega = riega; const X = lim(T[2] - k - 0.06, 0.2, 0.42); c.mano('r', [T[0] - 0.06, Math.max(T[1] + 0.34, y ? 0 : 0.86 * H) + onda(c.t, 3) * 0.01, X], { d: [0.1, -0.35, 1], n: [0.9, -0.3, 0], codo: [-0.7, -0.5, -0.5], en: 0.95, r: 5 }); c.m.inc = riega ? 0.72 : 0.05; c.puno = [0.1, 0.9]; c.tronco = { cad: y ? 0.06 : 0.2, inc: 0.08, cuello: 0.14 }; c.mira = T; void d; },
    tras(c) { const M = c.m, m = c.enMano('regadera', 'r'); M.r = (M.r || 0) + (M.inc - (M.r || 0)) * Math.min(1, c.dt * 4); m.position.y -= 0.0; m.rotation.set(M.r, 0.1, 0, 'YXZ'); const w = c.cosa('agua'); w.visible = M.r > 0.55; if (w.visible) { V.set(0, -0.022, 0.25).applyQuaternion(m.quaternion).add(m.position); w.position.copy(V); w.position.y -= (c.t * 0.9 % 1) * 0.066; w.position.z += 0.02; w.rotation.set(-0.12, 0, 0); } } },
  acariciar: { t: { gato: 'Acariciar al gato', perro: 'Acariciar al perro' }, g: { gato: 'acariciando al gato', perro: 'acariciando al perro' }, de: /^(gato|perro)$/, cuerpo: 'rodilla', cerca: 1, dura: [14, 30], peso: 1.3, nino: 1,
    pose(c) { const gato = c.u.d.id === 'gato', k = vaiven(c.t, 2.6, 0.05), A = gato ? [-0.05 + 0.13 * k, 0.215, 0.1 - 0.12 * k] : [0, 0.61 - 0.1 * k, 0.1 - 0.13 * k]; c.mano('r', c.F(...A), { d: [0.15, -0.35, 1], n: ABAJO, codo: [-0.8, -0.3, -0.4], en: 1, r: 9 }); c.mano('l', [0.12, 0.56 * c.H, 0.2], { d: [-0.2, -0.3, 1], n: [-0.1, -1, -0.2], codo: [0.7, -0.3, -0.5] }); c.dos = 1; c.puno = [0.1, 0.15]; c.tronco = { cad: gato ? 0.5 : 0.12, inc: gato ? 0.42 : 0.16, cuello: gato ? -0.16 : 0.12 }; c.mira = c.F(0, gato ? 0.15 : 0.5, 0.1); } },
  calentarse: { t: 'Calentarse a la lumbre', g: 'calentándose', de: 'chimenea', cuerpo: 'pie', x: 0, z: null, lejos: 0.2, a: 180, dura: [18, 40], peso: 1.1, enciende: 1, nino: 1,
    pose(c) { const H = c.H, f = c.t % 11, frota = f > 6.5, a = Math.sin(c.t * 11) * 0.04; dePie(c); for (const [l, s] of [['l', 1], ['r', -1]]) c.mano(l, frota ? [s * 0.018, (1.04 + s * 0.0) * H, 0.31 + s * a] : [s * 0.15, 0.98 * H + onda(c.t + s, 5) * 0.012, 0.42], frota ? { d: [-s * 0.35, 0.2, 1], n: [-s, 0, 0], codo: [s * 0.8, -0.7, -0.1], r: 14 } : { d: [-s * 0.12, 0.35, 1], n: [0, -0.85, 0.5], codo: [s * 0.6, -0.8, -0.3], r: 4 }); c.puno = [0.05, 0.05]; c.tronco = { cad: 0.07, inc: 0.04, cuello: 0.14 }; c.mira = c.F(0, 0.4, 0.1); } },
  mecer: { t: 'Mecer la cuna', g: 'meciendo la cuna', de: 'cuna', cuerpo: 'pie', x: null, z: 0.05, a: 0, lado: 1, dura: [20, 40], peso: 0.8, nino: 1,
    pose(c) { const P = c.u.P, s = c.u.lado; P.balancea = Math.max(P.balancea || 0, 1.6); const g = P.malla ? P.malla.rotation.z : 0; dePie(c); c.mano('r', c.F(s * 0.265 - 0.74 * g, 0.775 + s * 0.29 * g, s * 0.05), { d: [0.2, -0.45, 1], n: ABAJO, codo: [-0.7, -0.5, -0.4], en: 1.1, r: 14 }); c.mano('l', [0.11, 0.98 * c.H, 0.17], { d: [-0.8, 0, 0.4], n: [0, -0.2, -1], codo: [0.8, -0.6, -0.2] }); c.puno = [0.2, 0.5]; c.tronco = { cad: 0.24, inc: 0.14, lad: -g * 0.5, cuello: 0.12 }; c.mira = c.F(0, 0.55, -0.33); } },
  pozo: { t: 'Sacar agua', g: 'sacando agua', de: 'pozo', cuerpo: 'pie', x: 0, z: null, a: 180, dura: [14, 26], peso: 0.9, hora: DIA,
    pose(c) { const s = 1.5, f = (c.t % s) / s, H = c.H, y = (a) => 1.24 * H - 0.34 * H * (a < 0.6 ? a / 0.6 : 1 - (a - 0.6) / 0.4), ya = y(f), yb = y((f + 0.5) % 1); dePie(c, { zl: 0.09, zr: -0.07 }); const z = 0.36; c.mano('r', [-0.115, ya, z], { d: [0.75, 0.15, 0.55], n: [0.4, 0, -0.9], codo: [-0.9, -0.4, 0], en: 0.9, r: 13 }); c.mano('l', [-0.085, yb, z + 0.01], { d: [-0.75, 0.15, 0.55], n: [-0.4, 0, -0.9], codo: [0.9, -0.4, 0], en: 0.9, r: 13 }); c.puno = [0.95, 0.95]; c.tronco = { cad: 0.05 - 0.05 * f, lad: onda(c.t, s) * 0.03, cuello: 0 }; c.mira = c.F(0, 0.9, 0); },
    tras(c) { const a = agarre(c.p.esq, 'l').p, b = agarre(c.p.esq, 'r').p, alta = a[1] > b[1] ? a : b, baja = a[1] > b[1] ? b : a, T = c.F(0, 1.87, 0.1), tr = (n, p, q) => { const m = c.cosa(n); V.set(...p); V2.set(...q).sub(V); const l = V2.length(); m.position.copy(V); m.quaternion.setFromUnitVectors(UP, V2.normalize()); m.scale.set(1, l, 1); }; tr('soga#1', alta, T); tr('soga#2', baja, alta); tr('soga#3', [-0.1, 0.01, 0.2], baja); } },
  tender: { t: 'Tender la ropa', g: 'tendiendo la ropa', de: 'tendedero', cuerpo: 'pie', x: -0.05, z: null, a: 180, dura: [14, 28], peso: 0.9, hora: DIA,
    pose(c) { const f = c.t % 7, H = c.H, pone = f < 4.6, a = Math.floor(c.t / 7) % 2 ? 0.32 : -0.42; dePie(c); if (pone) { const w = Math.min(1, f) * 0.02; c.mano('l', c.F(a - 0.14, 1.6 + w, 0.2), { d: [-0.05, 0.8, 0.6], n: [-0.8, 0, 0.2], codo: [0.9, -0.3, 0.2], en: 1.6, r: 5 }); c.mano('r', c.F(a + 0.14, 1.6 + w + (f > 2 ? Math.abs(onda(f, 0.9)) * 0.012 : 0), 0.2), { d: [0.05, 0.8, 0.6], n: [0.8, 0, 0.2], codo: [-0.9, -0.3, 0.2], en: 1.6, r: 5 }); } else { c.mano('l', c.F(a - 0.12, 1.15, 0.24), { d: [-0.1, -0.2, 1], n: [0, -0.4, 1], codo: [0.8, -0.6, -0.2], r: 4 }); c.mano('r', c.F(a + 0.1, 1.2 - Math.abs(onda(f, 1.1)) * 0.2, 0.24), { d: [0.1, -0.2, 1], n: [0, -0.4, 1], codo: [-0.8, -0.6, -0.2], r: 6 }); } c.puno = pone ? [0.55, 0.55] : [0.05, 0.05]; c.tronco = { cad: -0.02, cuello: pone ? -0.2 : 0.05 }; c.mira = c.F(a, pone ? 1.6 : 1.2, 0.2); void H; },
    tras(c) { c.quita('pinza'); if (c.t % 7 < 3.4) c.enMano('pinza', 'r', 0, 0, 0.07, -PI / 2, 0, 0); } },
  mimar: { t: { jaula: 'Dar de comer al canario', pecera: 'Dar de comer a los peces' }, g: { jaula: 'dando de comer al canario', pecera: 'dando de comer a los peces' }, de: /^(jaula|pecera)$/, cuerpo: 'pie', cerca: 1, dura: [8, 14], peso: 0.8, nino: 1,
    pose(c) { const jau = c.u.d.id === 'jaula', T = jau ? c.F(0.1, 0.0, 0.27) : c.F(0, 0.34, 0), k = vaiven(c.t, 2.4, 0.2); dePie(c); c.mano('r', [T[0], T[1] + 0.02 + k * 0.03, T[2]], { d: jau ? [0.3, 0.3, 1] : [0.2, -0.6, 0.8], n: jau ? [0.5, 0.6, 0] : ABAJO, codo: [-0.7, -0.6, 0], en: 1.6, r: 5 }); c.puno = [0.1, 0.5]; c.tronco = { cad: 0.08, cuello: jau ? -0.12 : 0.12 }; c.mira = [T[0], T[1], T[2] + 0.1]; } },
  bailar: { t: 'Bailar', g: 'bailando', de: /^(radio|gramofono)$/, cuerpo: 'pie', pista: 1, dura: [30, 60], peso: 0, nino: 1, radio: 1,
    pose(c) {
      const s = 1.16, w = onda(c.t, s), w2 = onda(c.t, s / 2), H = c.H, o = c.p.uso.pareja, sube = (l) => Math.max(0, l * w - 0.25) * 0.075; c.alto = -0.02 - Math.abs(w) * 0.012;
      if (!o) { const dx = w * 0.055; c.lugar = [dx, 0, onda(c.t, 13) * 0.7]; c.pies = { l: [0.11 - dx, 0.02, 0.2, sube(-1)], r: [-0.11 - dx, 0.02, 0.2, sube(1)] }; for (const [l, q] of [['l', 1], ['r', -1]]) c.mano(l, [q * (0.23 + 0.03 * w2), (1.08 + 0.09 * q * w) * H, 0.25 + 0.05 * q * w], { d: [-q * 0.45, 0.45, 0.75], n: [-q * 0.7, -0.5, 0], codo: [q * 0.8, -0.8, -0.3], r: 9 }); c.tronco = { lad: -w * 0.09, gir: w * 0.12, cuello: 0 }; c.puno = [0.3, 0.3]; c.mira = null; return; }
      // Agarrados: los dos dan vueltas alrededor del mismo punto
      const lleva = c.p.uso.lleva, g = c.t * 0.38 + (lleva ? 0 : PI), X = o.x, Z = o.z, r = 0.2, on = lim(o.k, 0, 1); c.lugar = [X - Math.sin(g) * r + Math.cos(g) * w * 0.05 * (lleva ? 1 : -1), Z - Math.cos(g) * r - Math.sin(g) * w * 0.05 * (lleva ? 1 : -1), g, 1]; const f = lleva ? 1 : -1; c.pies = { l: [0.1, 0.0, 0.1, sube(-f)], r: [-0.1, 0.0, 0.1, sube(f)] }; const g0 = c.t * 0.38, J = c.W(X + Math.cos(g0) * 0.4, 1.27 + 0.02 * w2, Z - Math.sin(g0) * 0.4);
      if (lleva) { c.mano('l', J, { d: [-0.1, 0.55, 0.8], n: [-0.9, 0, 0.2], codo: [0.6, -0.8, -0.2], w: on, r: 12 }); c.mano('r', [-0.13, 1.17 * H, 0.31], { d: [0.85, 0.2, 0.45], n: [0.25, 0, -1], codo: [-0.9, -0.2, 0], w: on, r: 9 }); } else { c.mano('r', J, { d: [0.1, 0.55, 0.8], n: [0.9, 0, 0.2], codo: [-0.6, -0.8, -0.2], w: on, r: 12 }); c.mano('l', [0.17, 1.4 * (o.alto / 1.65), 0.3], { d: [-0.5, 0.1, 0.8], n: [-0.1, -1, 0], codo: [0.9, -0.5, 0], w: on, r: 9 }); }
      c.tronco = { lad: -w * 0.05 * f }; c.puno = lleva ? [0.5, 0.1] : [0.1, 0.5]; c.mira = [0.1, 1.5 * o.alto / 1.65, 0.6];
    } },
};
const eje = (c) => { void c; const a = 0.5; return [Math.cos(a), Math.sin(a)]; };
function taza(c, m) { const d = c.p.uso && c.m.k != null ? c.m.k : 0; m.rotation.set(-d * 0.55, 0.9, 0, 'YXZ'); V.set(-0.05, -0.034, 0).applyQuaternion(m.quaternion); m.position.add(V); }
function llevaLibro(c) { const f = () => { const m = c.enMano('cerrado', 'r', 0, 0, 0); m.position.y -= 0.02; m.rotation.set(0, PI / 2 + 0.15, 0.12, 'YXZ'); }; if (c.p.uso && c.p.uso.f === 'va') { c.mano('r', [-0.17, 0.96 * c.H - c.p.baja, 0.17], { d: [0.35, -0.35, 0.85], n: [0.95, 0, 0.1], codo: [-0.6, -0.7, -0.5], en: 1 }); c.puno = [0, 0.55]; return f; } f(); return null; }
const peina = (c) => { const b = c.cara, f = (c.t % 1.9) / 1.9, k = f < 0.7 ? suave(f / 0.7) : 1 - suave((f - 0.7) / 0.3), s = f < 0.7 ? 0 : 0.05; c.m.k = k; c.mano('r', [b[0] - 0.165 - s, b[1] - 0.01 - 0.17 * k, b[2] - 0.05 + s], { d: [0.5, 0.75, -0.3], n: [0.75, -0.3, 0.2], codo: [-1, -0.15, 0.2], en: 1, r: 9 }); c.puno = [0.1, 0.75]; c.tronco = { cad: 0.03, lad: -0.03, cuello: 0.02 }; };
const cepilla = (c) => { const b = c.cara; c.haciaPunto('cepillo', 'r', [b[0] - 0.09, b[1] + 0.1 - 0.17 * c.m.k, b[2] - 0.12]).rotateY(PI / 2); };

// ---------------- Dónde se puede hacer cada cosa ----------------
// A: { piezas, mundo, asientos, salaEn, huella } (js/casa3d.js). Devuelve un uso por mueble y sitio, con el punto exacto en que se pone quien lo hace
const VALE = (D, P) => (typeof D.de === 'function' ? D.de(P) : typeof D.de === 'string' ? D.de === P.d.id : !!D.de && D.de.test(P.d.id));
export function buscaUsos(A) {
  const R = []; for (const P of A.piezas.values()) for (const id in USOS) { const D = USOS[id]; if (!D.de || !VALE(D, P)) continue; try { for (const u of sitiosDe(id, D, P, A)) if (u && u.sala) R.push(u); } catch (e) { console.warn('Uso', id, e); } } return R;
}
const en = (o, x, z) => { const a = (o.a || 0) * RAD, s = Math.sin(a), c = Math.cos(a); return [o.x + x * c + z * s, o.z - x * s + z * c]; };
function sitiosDe(id, D, P, A) {
  const { o, d } = P, b = A.huella(d), g0 = (o.a || 0) * RAD, base = { id, D, o, d, P, b, i: 0 }, hecho = (q) => ({ ...base, ...q, k: `${o.u}:${id}:${q.i || 0}`, sala: A.salaEn(q.x, q.z) || A.salaEn(o.x, o.z) });
  if (D.cuerpo === 'tumba') return (d.le || []).flatMap(([lx, y, lz, g = 0], i) => {
    // Se sienta en el borde y se echa. De través (el diván), solo por delante
    const G = g * RAD, L = Math.max(Math.abs(Math.sin(G)) * (b[1] - b[0]), Math.abs(Math.cos(G)) * (b[3] - b[2])), ds = g ? [[0, 1]] : lx > 0.05 ? [[1, 0]] : lx < -0.05 ? [[-1, 0]] : [[1, 0], [-1, 0]], cab = -L / 2 + (d.id === 'divan' ? 0.76 : 0.94); // de la cabecera a la cadera
    for (const [sx, sz] of ds) { const px = lx + Math.sin(G) * cab, pz = lz + Math.cos(G) * cab, m = sx ? (sx > 0 ? b[1] : -b[0]) : b[3], ex = sx ? sx * (Math.min(m, Math.abs(lx) + 0.44) - 0.17) : px, ez = sz ? m - 0.17 : pz, giro = g0 + Math.atan2(sx, sz), [X, Z] = en(o, ex, ez), pie = libreDelante(A, X, Z, giro); if (!pie) continue; const [lX, lZ] = en(o, px, pz); return [hecho({ i, x: X, z: Z, giro, pie, y: y - 0.04, s: { k: `${o.u}:c${i}`, x: X, z: Z, y: y - 0.05, giro, hueco: false }, cama: { x: lX, z: lZ, y: y, giro: g0 + G } })]; }
    return [];
  });
  if (D.cuerpo === 'silla') {
    let x = D.x || 0, z = D.z, a = D.a; if (z == null && !D.mesa) z = b[3] + 0.24; if (D.mesa) { const T = A.piezas.get(o.en); if (!T) return []; const tb = A.huella(T.d), t = (T.o.a || 0) * RAD; z = 0.2; for (; z < 0.9; z += 0.03) { const [X, Z] = en(o, 0, z), dx = X - T.o.x, dz = Z - T.o.z, u = dx * Math.cos(t) - dz * Math.sin(t), v = dx * Math.sin(t) + dz * Math.cos(t); if (u < tb[0] || u > tb[1] || v < tb[2] || v > tb[3]) break; } if (z > 0.42) return []; z += D.mesa; a = 180; } const giro = g0 + a * RAD, [X, Z] = en(o, x, z);
    const suyo = d.as && d.as[0] && Math.abs(d.as[0][2] - z) < 0.05 ? d.as[0] : null; let s = suyo ? { k: `${o.u}.0`, x: X, z: Z, y: suyo[1], giro, hueco: true } : null, taburete = false;
    if (!s) { let m = 0.34; for (const q of A.asientos) { const e = Math.hypot(q.x - X, q.z - Z); if (e < m && Math.abs(cerca0(q.giro - giro)) < 0.6 && !q.mece) { m = e; s = q; } } } if (!s) { if (!A.mundo.libre(X, Z, 0.13)) return []; s = { k: `${o.u}:t`, x: X, z: Z, y: 0.46, giro, hueco: true }; taburete = true; }
    return [hecho({ x: s.x, z: s.z, giro: s.giro, y: s.y, s, taburete })];
  }
  if (D.pista) { for (const r of [1.1, 1.4, 0.9, 1.8]) for (const g of [0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2.2, -2.2, PI]) { const X = o.x + Math.sin(g0 + g) * r, Z = o.z + Math.cos(g0 + g) * r; if (A.mundo.libre(X, Z, 0.36)) return [hecho({ x: X, z: Z, giro: Math.atan2(o.x - X, o.z - Z), pie: [X, Z] })]; } return []; }
  if (D.cerca) { // por delante si se puede; si no, por donde haya sitio
    const enMesa = o.en ? A.piezas.get(o.en) : null, pared = d.t === 'pared', r0 = D.cuerpo === 'rodilla' ? Math.max(b[1], b[3]) + 0.17 : pared ? b[3] + 0.33 : enMesa ? 0.36 : Math.max(b[1], b[3]) + 0.3, L = (pared ? [0] : [0, 0.5, -0.5, 1, -1, PI / 2, -PI / 2, 2.2, -2.2, PI]), n = d.id === 'estanteria' || /libre|bib/.test(d.id);
    for (const r of n ? [b[3] + 0.3] : [r0, r0 + 0.12, r0 + 0.24]) for (const g of n ? [0] : L) { const X = o.x + Math.sin(g0 + g) * r, Z = o.z + Math.cos(g0 + g) * r; if (!A.abierto(X, Z)) continue; return [hecho({ x: X, z: Z, giro: Math.atan2(o.x - X, o.z - Z), pie: [X, Z] })]; } return [];
  }
  if (D.lado) { for (const s of [1, -1]) { const [X, Z] = en(o, s * (b[1] + 0.24), s * D.z); if (A.abierto(X, Z)) return [hecho({ x: X, z: Z, giro: g0 - (s * PI) / 2, pie: [X, Z], lado: s })]; } return []; }
  const x = id === 'guisar' ? (d.id === 'fogon' ? -0.08 : 0.12) : D.x || 0, z = D.z == null ? b[3] + 0.26 + (D.lejos || 0) : D.z, [X, Z] = en(o, x, z); if (!A.abierto(X, Z)) return []; return [hecho({ x: X, z: Z, giro: g0 + D.a * RAD, pie: [X, Z] })];
}
const cerca0 = (a) => { a = (a + PI) % (2 * PI); return (a < 0 ? a + 2 * PI : a) - PI; };
function libreDelante(A, x, z, giro) { for (let r = 0.4; r < 1; r += 0.1) for (const g of [0, 0.4, -0.4, 0.8, -0.8]) { const X = x + Math.sin(giro + g) * r, Z = z + Math.cos(giro + g) * r; if (A.abierto(X, Z)) return [X, Z]; } return null; }
export const largo = (e) => (e ? muslo(e) : 0.42);
