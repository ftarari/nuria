// Desde dónde se ve el concierto del coro (js/coro/concierto.js): enfrente, dando la vuelta con el dedo, o desde el sitio de quien juega, con quien
// dirige delante. Mientras dura, la cámara del pueblo (js/pueblo3d.js) la lleva esto. Todo va en unidades del pueblo (0,1 = 1 m).
const PI = Math.PI, lerp = (a, b, k) => a + (b - a) * k, lim = (x, a, b) => Math.max(a, Math.min(b, x)), vuelta = (a) => { while (a > PI) a -= PI * 2; while (a < -PI) a += PI * 2; return a; };
const OJOS = 0.153, DELANTE = 0.016, FONDO = 0.13, VAIVEN = 0.13; // a qué altura quedan los ojos, y un poco por delante de la fila, para no ver el pelo de las de al lado · el centro del coro, contando las gradas, detrás de la primera fila

// cam, cur, goal: la cámara y su estado, el de ahora y al que va · coro(): el de js/pueblo-coro.js · tapa(x, y, z): si ahí hay un edificio
// tapan(a, b): si entre dos puntos hay un poste, un árbol u otra cosa · mide(): de lo que queda a la vista encima de los mandos, [tangente de media altura, ancho entre alto, alto en píxeles] · quieto: «Reducir animaciones»
export function crearPalco({ cam, cur, goal, coro, tapa, tapan, mide, quieto }) {
  let sentada = false, az = null, el = 0.12, lejos = 1, calma = 9, t = 0, deriva = 0, giro = 0, alza = 0, g = 0, a = 0, dos = 0, antes = 1; const dedos = new Map();
  const TITULO = 62, techo = (px) => Math.max(0.4, 1 - (2 * TITULO) / px); // lo que ocupa el título arriba, y hasta dónde puede llegar la pancarta (1, el borde)
  // Lo más cerca que cabe el coro entero, con su pancarta
  const entero = (c) => { const [tv, ar, px] = mide(); return Math.max((c.ancho / 2 + 0.05) / (tv * ar), 0.5 / (tv * (1 + techo(px))), 1.05) + FONDO * 0.6; };
  // Hacia qué lado se empieza mirando: el que tenga menos cosas delante del coro y, entre iguales, el más de frente
  function lado(S, d) {
    const en = (x, y, z) => [S.x + Math.cos(S.a) * x + Math.sin(S.a) * z, S.y + y, S.z - Math.sin(S.a) * x + Math.cos(S.a) * z], M = []; for (const x of [-0.34, -0.17, 0, 0.17, 0.34]) M.push(en(x, 0.12, FONDO), en(x, 0.42, -0.2));
    const tapa1 = (z) => { const o = en(Math.sin(z) * d, 0.22, Math.cos(z) * d); return M.reduce((n, m) => n + (tapan(o, m) ? 1 : 0), 0); }, pesa = (z) => Math.abs(z) * 2.5 + tapa1(z) * 1.5 + tapa1(z - VAIVEN) + tapa1(z + VAIVEN); // contando con el vaivén
    return [0.13, -0.13, 0.27, -0.27, 0.42, -0.42, 0.6, -0.6, 0.8, -0.8].map((z) => [pesa(z), z]).sort((p, q) => p[0] - q[0])[0][1];
  }
  function enfrente(dt, c) {
    const C = c.sitio, S = { a: C.a, y: C.y, x: C.x - Math.sin(C.a) * FONDO, z: C.z - Math.cos(C.a) * FONDO }, d = entero(c) * lejos; if (az == null) az = lado(S, d); calma += dt; t += dt; deriva += ((quieto || calma < 5 ? 0 : 1) - deriva) * Math.min(1, dt * 0.5); const b = S.a + lim(az + deriva * Math.sin(t * 0.11) * VAIVEN, -1.15, 1.15);
    // Si hay un edificio por medio, se mira desde más arriba; si ni así, desde más cerca
    const libre = (e) => { for (let i = 4; i <= 20; i++) { const k = (i / 20) * d, h = Math.cos(e) * k; if (tapa(S.x + Math.sin(b) * h, S.y + 0.05 + Math.sin(e) * k, S.z + Math.cos(b) * h)) return ((i - 1) / 20) * d; } return d; };
    let e = el, n = libre(e); for (const x of [0.35, 0.55, 0.75]) if (n < d && x > e) { const m = libre(x); if (m > n) { n = m; e = x; } }
    // La altura a la que se mira (la cámara apunta 0,2 por encima de goal.y): la que deja la pancarta justo debajo del título
    const [tv, , px] = mide(), D = Math.max(0.62, n), sube = D * Math.sin(e) - 0.2, llano = D * Math.cos(e), p = Math.atan2(sube, llano);
    const mira = 0.47 + 0.2 * Math.tan(p) - (techo(px) * tv * (Math.hypot(sube, llano) + 0.2 * Math.cos(p))) / Math.cos(p);
    Object.assign(goal, { x: S.x, y: S.y + Math.max(0.21, mira) - 0.2, z: S.z, az: cur.az + vuelta(b - cur.az), el: e, dist: D });
  }
  function enSuSitio(dt, c) {
    const H = c.hueco; if (!H) return false; const k = quieto ? 1 : 1 - Math.exp(-dt * 12); g += (giro - g) * k; a += (alza - a) * k;
    const x = H.x + Math.sin(H.a) * DELANTE, y = H.y + OJOS, z = H.z + Math.cos(H.a) * DELANTE, V = H.ve ? H.ve.map((v) => v / 10) : [x + Math.sin(H.a), y, z + Math.cos(H.a)], dx = V[0] - x, dz = V[2] - z, b = Math.atan2(dx, dz) + PI + g;
    cam.position.set(x, y, z); cam.rotation.set(Math.atan2(V[1] - y, Math.hypot(dx, dz)) + a - 0.02, b, 0, 'YXZ'); if (cam.near !== 0.016) { cam.near = 0.016; cam.updateProjectionMatrix(); }
    Object.assign(cur, { x: x - Math.sin(b), y: y - 0.2, z: z - Math.cos(b), az: b, el: 0.02, dist: 1 }); Object.assign(goal, cur); return true;
  }
  const abre = () => { const [p, q] = [...dedos.values()]; return Math.max(24, Math.hypot(p[0] - q[0], p[1] - q[1])); };
  return {
    get sentada() { return sentada; }, sienta(si) { sentada = si; giro = alza = g = a = 0; },
    // Devuelve true si la cámara ya está puesta; si no, va sola hacia goal
    paso(dt) { const c = coro(); if (!c || !c.hay) return false; if (sentada && enSuSitio(dt, c)) return true; enfrente(dt, c); return false; },
    baja(e) { dedos.set(e.pointerId, [e.clientX, e.clientY]); calma = 0; if (dedos.size === 2) { dos = abre(); antes = lejos; } },
    mueve(e) {
      const p = dedos.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; calma = 0;
      if (dedos.size === 2) { if (!sentada) lejos = lim((antes * dos) / abre(), 0.55, 1.7); return; } if (dedos.size > 2) return;
      if (sentada) { giro = lim(giro + dx * 0.0035, -2.1, 2.1); alza = lim(alza + dy * 0.003, -0.55, 0.6); } else { az = lim(az - dx * 0.005, -1.1, 1.1); el = lim(el + dy * 0.0035, 0.03, 0.8); }
    },
    sube(e) { dedos.delete(e.pointerId); calma = 0; },
    rueda(e) { if (!sentada) lejos = lim(lejos * Math.exp(e.deltaY * 0.0012), 0.55, 1.7); calma = 0; },
  };
}
