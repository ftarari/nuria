// La vida de un personaje: anda sin patinar, frena, gira, parpadea, mira a quien tiene cerca, cambia de postura y saluda.
// Todo en metros y segundos; quien lo usa decide la escala y a dónde va. Funciona también sin cuerpo: el de los vecinos
// que están lejos no se hace hasta que hace falta.
import { crearEsqueleto, posa, zancada, duracion, existe } from './gente-andares.js';

const PI2 = Math.PI * 2, lim = (x, a, b) => (x < a ? a : x > b ? b : x), suave = (x) => x * x * (3 - 2 * x);
export const corto = (a) => { a = (a + Math.PI) % PI2; return (a < 0 ? a + PI2 : a) - Math.PI; }; // el mismo ángulo, entre -180° y 180°
const hacia = (v, o, r, dt) => v + (o - v) * (1 - Math.exp(-r * dt)); // se acerca a o sin pasarse
const CAMBIO = 0.7, GESTO = 2.2; // segundos que tarda en cambiar de postura y que dura un saludo

export function crearPersona(ficha, { anda = 'normal', quieta = 'neutra', ritmo = 1, semilla = Math.random() } = {}) {
  let sem = 1 + Math.floor(semilla * 2147483000); const azar = () => { sem = (sem * 16807) % 2147483647; return sem / 2147483647; }; for (let i = 0; i < 4; i++) azar();
  const ed = ficha.edad == null ? 1 : ficha.edad, nino = Math.max(0, 1 - ed);
  const p = {
    ficha, fig: null, esq: null, alto: (ficha.hombre > 0.5 ? 1.75 : 1.62) - nino * 0.45, x: 0, y: 0, z: 0, rumbo: 0, anda, quieta, propia: quieta, ritmo,
    vel: 0, pide: 0, quiere: null, giro: 0, k: 0, fase: azar(), t: azar() * 60, mira: [0, 0], ve: null, gesto: null, ojos: 0, manos: null, fuerza: null, toca: null, tronco: null, apoyo: null, baja: 0, echado: 0, fija: null, /* cuánto tiene la cabeza más baja que de pie y el cuerpo echado adelante; fija: hacia dónde vuelve la cabeza, [lado, arriba], si está a lo suyo */ sep: Math.max(0, ficha.peso || 0) * 0.13, chepa: 0, viene: null, _par: 1 + azar() * 3, _va: 0, _vb: 0, _vt: 0,
    // Velocidad natural de su forma de andar, en m/s
    paso: () => (zancada(p.anda, pierna()) / duracion(p.anda)) * p.ritmo,
    postura(n, ya) { if (n === p.quieta) return; p.viene = ya ? null : { quieta: p.quieta, w: 1 }; p.quieta = n; },
    saluda() { if (!p.gesto) p.gesto = { quieta: 'saluda', t: 0, w: 0, lado: '_r' }; },
    // Avanza dt segundos. pide: velocidad que se le pide (m/s); quiere: hacia dónde quiere ir (radianes, 0 = +z); ve: punto al que mira [x, y, z] o null
    vive(dt) {
      p.t += dt; const v0 = p.vel; p.vel += lim(p.pide - p.vel, -1.6 * dt, 1.1 * dt); if (p.vel < 0.001) p.vel = 0;
      if (p.quiere != null) { const d = corto(p.quiere - p.rumbo), w = (p.vel > 0.2 ? 2.1 : 1.5) * lim(Math.abs(d) * 2.2, 0, 1); p.rumbo = corto(p.rumbo + lim(d, -w * dt, w * dt)); p.giro = lim(d, -w, w); } else p.giro = 0;
      const vn = p.paso(), pisa = Math.abs(p.giro) > 0.25 && p.vel < 0.1 ? 0.35 : 0; // girar parado también es dar pasitos
      p.k = hacia(p.k, Math.max(pisa, lim(p.vel / vn, 0, 1) ** 0.8), 7, dt); if (p.k < 0.004) p.k = 0;
      const av = (p.vel + v0) * 0.5 * dt; p.x += Math.sin(p.rumbo) * av; p.z += Math.cos(p.rumbo) * av;
      p.fase = (p.fase + (av + pisa * 0.6 * dt) / (zancada(p.anda, pierna()) * Math.max(0.3, p.k))) % 1;
      if (p.viene && (p.viene.w -= dt / CAMBIO) <= 0) p.viene = null;
      // Mirada: a un punto si se le da; si no, vaga un poco
      let a = 0, b = 0; if (p.fija) { a = lim(p.fija[0], -1.2, 1.2); b = lim(p.fija[1], -1.05, 0.6); } else if (p.ve) { const dx = p.ve[0] - p.x, dz = p.ve[2] - p.z, d = Math.hypot(dx, dz) || 1; a = corto(Math.atan2(dx, dz) - p.rumbo); b = Math.atan2(p.ve[1] - (p.y + p.alto * 0.93 - p.baja), d) + p.echado; if (Math.abs(a) > 1.75) a = b = 0; a = lim(a, -1.1, 1.1); b = lim(b, -0.5, 0.45); } else { p._vt -= dt; if (p._vt < 0) { p._vt = 1.5 + azar() * 4; p._va = (azar() - 0.5) * (p.vel > 0.1 ? 0.5 : 0.9); p._vb = (azar() - 0.6) * 0.16; } a = p._va; b = p._vb; }
      p.mira[0] = hacia(p.mira[0], a, 3.2, dt); p.mira[1] = hacia(p.mira[1], b, 3.2, dt);
      p._par -= dt; if (p._par < 0) p._par = 1.6 + azar() * 4.2; p.ojos = p._par < 0.16 ? Math.sin((p._par / 0.16) * Math.PI) : 0;
      if (p.gesto) { const q = p.gesto; q.t += dt; q.w = suave(lim(Math.min(q.t / 0.45, (GESTO - q.t) / 0.5), 0, 1)); if (q.t > GESTO) p.gesto = null; }
    },
    // Le da cuerpo: la figura (gente-dibujo.js) y las medidas con las que se hizo
    encarna(fig, g) { p.fig = fig; p.alto = g.alto / (p.ficha.ropa.some((r) => r[0] === 'capirote') ? 1.345 : 1); /* sin contar el capirote */ p.esq = crearEsqueleto(g.J, g); if (!existe('anda', p.anda)) p.anda = 'normal'; if (!existe('quieta', p.quieta)) p.quieta = 'neutra'; },
    dibuja() {
      if (!p.fig) return; const v = p.viene; posa(p.esq, { anda: p.anda, fase: p.fase, quieta: p.quieta, t: p.t, k: suave(p.k), viene: v && { quieta: v.quieta, w: suave(v.w) }, gesto: p.gesto, mira: p.mira, aire: p.t, sep: p.sep, chepa: p.chepa, manos: p.manos, fuerza: p.fuerza, toca: p.toca, tronco: p.tronco, apoyo: p.apoyo });
      p.fig.mueve(p.esq.m, p.ojos); p.fig.malla.position.set(p.x, p.y, p.z); p.fig.malla.rotation.y = p.rumbo;
    },
  };
  const pierna = () => (p.esq ? p.esq.pierna : p.alto * 0.5); return p;
}
