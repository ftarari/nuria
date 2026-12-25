// Los que van juntos por la calle: la pareja, al lado; los niños, detrás de sus padres. Quién va con quién lo dice mio.corro (js/personajes-datos.js).
// Uno lleva a los demás y decide a dónde se va (js/gente.js); los otros lo siguen por donde él ha pasado, y si se pierden lo buscan.
const lim = (x, a, b) => (x < a ? a : x > b ? b : x), corto = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const PASO = 0.25, HUELLAS = 28; // cada cuánto se apunta por dónde ha pasado, y cuántas veces
// El sitio de cada uno: [hacia la derecha, hacia atrás], en metros, que no es clavado: se acercan y se alejan un poco. Por la izquierda queda el centro de la calle; con coches, en fila
const hueco = (i, fila) => { if (fila) return [0, 0.85 * (i + 1)]; if (!i) return [-0.66, 0.05]; return [i % 2 ? -0.05 : -0.74, 0.2 + 0.85 * Math.ceil(i / 2)]; };

// busca(p, g): que p vaya hasta donde está g por las calles, y si ha podido · suelo(p): lo pone a la altura del suelo · coches(p): si por ahí pasan coches
export function creaCuadrillas({ busca, suelo, coches }) {
  // Dónde le toca estar a p, y hacia dónde se anda allí: [x, z, dx, dz]
  function sitio(p, g) {
    const [a, b] = hueco(p.puestoEn, g.fila), R = g.huellas, lado = a + Math.sin(p.t * 0.31) * (g.fila ? 0.05 : 0.12), tras = b + (b > 0.5 ? 0.16 : 0.1) * Math.sin(p.t * 0.43 + 1); let x = g.x, z = g.z, dx = Math.sin(g.rumbo), dz = Math.cos(g.rumbo), queda = tras;
    for (let i = R.length - 1; i >= 0 && queda > 0; i--) { const ex = x - R[i][0], ez = z - R[i][1], l = Math.hypot(ex, ez); if (l < 0.05) continue; dx = ex / l; dz = ez / l; const k = Math.min(1, queda / l); x -= ex * k; z -= ez * k; queda -= l; }
    if (queda > 0) { x -= dx * queda; z -= dz * queda; } return [x - dz * lado, z + dx * lado, dx, dz];
  }
  return {
    // Al empezar cada cuadro: quién lleva a quién. A quien la mandan a un sitio desde arriba, no la sigue nadie hasta que llega
    cuadra(L) {
      const G = new Map(); for (const p of L) if (p.mio) { p.jefe = p.sigo = p.tropa = null; const c = p.mio.corro; if (!c || p.mando) continue; if (!G.has(c)) G.set(c, []); G.get(c).push(p); }
      for (const [c, M] of G) {
        if (M.length < 2) continue; const g = M.find((p) => p.mio.id === c) || M.find((p) => p.mio.edad >= 0.75) || M[0]; g.sigo = M.filter((p) => p !== g).sort((a, b) => b.mio.edad - a.mio.edad); g.sigo.forEach((p, i) => { p.jefe = g; p.puestoEn = i; }); for (const p of M) p.tropa = c;
        const R = g.huellas || (g.huellas = []), u = R[R.length - 1], d = u ? Math.hypot(g.x - u[0], g.z - u[1]) : 9; if (d > 3) R.length = 0; if (d > PASO) { R.push([g.x, g.z]); if (R.length > HUELLAS) R.shift(); g.fila = coches(g); }
      }
    },
    // Los pone ya en su sitio, sin andar
    junta(p, g) { const [x, z] = sitio(p, g); p.x = x; p.z = z; p.rumbo = p.quiere = g.rumbo; p.vel = p.pide = 0; p.pts = p.fin = null; p.para = 0; p.entra = p.pisa = false; p.meta = null; suelo(p); },
    // Un cuadro de quien sigue a otro. Falso si por ahora va a su aire
    sigue(p, dt, estorban) {
      const g = p.jefe; if (!g) return false; const lejos = Math.hypot(g.x - p.x, g.z - p.z); p.rebusca = (p.rebusca || 0) - dt;
      if (lejos > (p.pts ? 2.6 : 5)) { // se ha quedado atrás
        if (lejos > 7 && !p.viendo && !g.viendo) { this.junta(p, g); return true; }
        if (!p.pts || p.rebusca < 0) { p.rebusca = 3.5; if (!busca(p, g)) return false; } return false;
      }
      p.pts = p.fin = null; const anda = g.vel > 0.15; if (anda || !p.meta) p.meta = sitio(p, g); const [mx, mz, dx, dz] = p.meta; let ex = mx - p.x, ez = mz - p.z; const d = Math.hypot(ex, ez);
      if (!anda && d < (p.vel > 0.1 ? 0.18 : 0.6)) { p.pide = 0; if (!(p.atento > 0) && p.vel < 0.2) p.quiere = Math.atan2(g.x - p.x, g.z - p.z); return true; } // parados, miran a quien los lleva
      if (anda) { ex += dx * 0.9; ez += dz * 0.9; } for (const o of estorban) if (o !== p && o.tropa !== p.tropa) { const qx = p.x - o.x, qz = p.z - o.z, l = Math.hypot(qx, qz); if (l < 0.75 && l > 0.01) { ex += (qx / l) * (0.75 - l) * 2; ez += (qz / l) * (0.75 - l) * 2; } }
      p.quiere = Math.atan2(ex, ez); const gira = Math.abs(corto(p.quiere - p.rumbo)), v = anda ? g.vel + ((mx - p.x) * dx + (mz - p.z) * dz) * 0.9 : Math.min(p.paso(), 0.25 + d * 0.9); p.pide = lim(v, 0, p.paso() * 1.5) * (gira > 1.3 ? 0.15 : gira > 0.7 ? 0.6 : 1); return true;
    },
    // A qué paso va quien lleva a otros: el del más lento, y espera a quien se queda atrás
    alPaso(g, v) { if (!g.sigo) return v; for (const p of g.sigo) { v = Math.min(v, p.paso() * 1.25); const d = Math.hypot(g.x - p.x, g.z - p.z); if (d > 3.2 && d < 14 && !p.corro && !(p.para > 0)) v *= 0.35; } return v; },
  };
}
