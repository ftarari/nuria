// La cámara que acompaña de cerca a un desfile (la cabalgata, la procesión de la coronación): va por la calle, a la altura de la gente y delante de
// lo que se mira, o se queda en la acera viéndolo pasar. Los mandos están en js/tribuna.js. Todo va en unidades del pueblo (0,1 = 1 m).
const PI = Math.PI, lim = (x, a, b) => (x < a ? a : x > b ? b : x), corto = (a) => { while (a > PI) a -= PI * 2; while (a < -PI) a += PI * 2; return a; };
// Desde dónde se mira, si no se dice otra cosa: [hacia un lado de su frente, alto]. Se queda con la primera sin nada por medio y más cercana a la que tenía
const VAIVEN = 0.08; // cuánto se mece de lado a lado
const LADOS = [0.32, -0.32, 0.62, -0.62, 0.12, -0.12, 0.95, -0.95, 2.7, -2.7], ALTOS = [0, 0.18, 0.38, 0.62, 0.9];

// era: desde dónde se miraba, para volver al dejarlo · cam, cur, goal: la cámara y su estado · planos(): lo que se puede mirar, [{ id, foco(): { x, y, z, a, fuera }, ancho, alto, sube, az, el, fija, frente: de espaldas, solo si no hay otra }] · tapa(x, y, z): si ahí hay un edificio
// suelo(x, z) · mide(): de lo que queda libre, [tangente de media altura, ancho entre alto] · quieto: «Reducir animaciones»
export function crearTribuna({ era, cam, cur, goal, planos, tapa, suelo, mide, quieto }) {
  let cual = null, C = null, a = 0, az = 0, el = 0, d = 1, qz = 0, qe = 0, lejos = 1, calma = 99, busca = 0, t = 0, dos = 0, antes = 1, corte = true, visto = null, apuro = 0, lados = 0; const dedos = new Map(), V = { x: 0, y: 0, z: 0 };
  let P = null, L = [], refresca = 0; const choca = (x, y, z) => tapa(x, y, z) || !!(P && P.tapa && P.tapa(x, y, z));
  const hasta = (b, e, D) => { const n = 14; for (let i = 2; i <= n; i++) { const k = (i / n) * D, h = Math.cos(e) * k; if (choca(C.x + Math.sin(b) * h, C.y + Math.sin(e) * k, C.z + Math.cos(b) * h)) return ((i - 1.4) / n) * D; } return D; }; // hasta dónde se puede alejar sin meterse en una casa
  const talla = (p) => { const [tv, ar] = mide(); return Math.max(p.alto / (2 * tv), p.ancho / (2 * tv * ar), 0.3); };
  function mira(p, D) { let m = null; const z0 = p.az || 0, e0 = p.el == null ? 0.16 : p.el; for (const E of ALTOS) for (const [i, L] of LADOS.entries()) { const b = a + z0 + L, e = e0 + E, n = Math.min(hasta(b, e, D), hasta(b + VAIVEN, e, D), hasta(b - VAIVEN, e, D)), v = (1 - n / D) * 6 + E * 2.2 + i * 0.09 + Math.abs(corto(z0 + L - qz)) * 0.35 + Math.abs(e - qe) * 0.4 + (p.frente && Math.abs(L) > 1.5 ? 4 : 0); if (!m || v < m.v) m = { v, z: z0 + L, e, n }; } return m; } // n: hasta dónde deja alejarse
  const plano = (dt = 0) => { if ((refresca -= dt) <= 0 || !P) { refresca = 0.4; L = planos(); P = L.find((q) => q.id === cual) || L.find((q) => !q.fija) || L[0] || null; } return P; };
  // El sitio fijo desde el que mejor se ve la calle: sin casa donde se pone, ni pegada al lado, ni por medio
  let fijo = null; function asiento(F) { if (fijo && fijo.F === F) return fijo; let m = null; for (const [i, q] of F.L.entries()) { if (tapa(q[0], q[1], q[2])) continue; let v = -i * 0.02; for (const [dx, dz] of [[0.09, 0], [-0.09, 0], [0, 0.09], [0, -0.09]]) if (tapa(q[0] + dx, q[1], q[2] + dz)) v -= 1.5; for (const w of F.ve) { let ok = 1; for (let k = 1; k < 9 && ok; k++) { const u = k / 9; if (tapa(q[0] + (w[0] - q[0]) * u, q[1] + (w[1] - q[1]) * u, q[2] + (w[2] - q[2]) * u)) ok = 0; } v += ok; } if (!m || v > m.v) m = { v, q }; } const q = m ? m.q : F.L[0] || F.ve[0]; return (fijo = { F, x: q[0], y: q[1], z: q[2] }); }
  const abre = () => { const [p, q] = [...dedos.values()]; return Math.max(24, Math.hypot(p[0] - q[0], p[1] - q[1])); };
  return {
    sentada: false, era, get planos() { return L; }, get cual() { return visto; }, get suelta() { return calma < 6; },
    pon(id) { if (id !== cual || id !== visto) corte = true; cual = id; lejos = 1; calma = 99; refresca = 0; }, corta() { corte = true; },
    donde: () => [cam.position.x, cam.position.y, cam.position.z],
    // Devuelve true: la cámara queda puesta
    paso(dt) {
      const p = plano(dt); if (!p) return false; const f = p.foco(); if (!f) return false; if (visto !== p.id) { corte = true; visto = p.id; } t += dt; calma += dt; const y = f.y + p.sube, k = corte ? 1 : 1 - Math.exp(-dt * 7);
      if (!C) C = { x: f.x, y, z: f.z }; C.x += (f.x - C.x) * k; C.y += (y - C.y) * k; C.z += (f.z - C.z) * k;
      if (p.fija) { // desde la acera: la cámara no se mueve, y la vista sigue a lo que pasa
        const de = fijo, q = asiento(p.fija()); if (de && q !== de) corte = true; const D = Math.hypot(C.x - q.x, C.z - q.z) || 0.1; if (corte) { qz = 0; qe = 0; } V.x = q.x; V.z = q.z; V.y = q.y; const b0 = Math.atan2(q.x - C.x, q.z - C.z), dif = corte ? 1 : 1 - Math.exp(-dt * 3); az += corto(b0 - az) * dif; el += (Math.atan2(V.y - C.y, D) - el) * dif; d = D;
        cam.position.set(V.x, V.y, V.z); cam.rotation.set(-el + qe, az + qz, 0, 'YXZ');
      } else {
        if (corte) { a = f.a; busca = 0; } a += corto(f.a - a) * (corte ? 1 : 1 - Math.exp(-dt * 1.4)); const D = talla(p) * lejos;
        if (calma > 6 && (busca -= dt) <= 0) { busca = 0.35; const m = mira(p, D); if (m) { V.z0 = m.z; V.e0 = m.e; V.n0 = m.n; if (corte) { qz = m.z; qe = m.e; } else if (Math.abs(corto(m.z - qz)) > 1.3) { if (++lados > 2) { corte = true; qz = m.z; qe = m.e; } } else lados = 0; if (corte) lados = 0; } }
        if (calma > 6) { const q = corte ? 1 : 1 - Math.exp(-dt * 1.1); qz += corto(V.z0 - qz) * q; qe += (V.e0 - qe) * q; } const vaiven = quieto || calma < 6 ? 0 : Math.sin(t * 0.21) * VAIVEN, b = a + qz + vaiven, n = Math.max(0.24, hasta(b, qe, D)); if (calma > 6 && n < D * 0.55 && V.n0 > D * 0.7) { if ((apuro += dt) > 0.7) { apuro = 0; corte = true; qz = V.z0; qe = V.e0; } } else apuro = 0; /* algo la ha empujado encima: salta al sitio bueno */ d += (n - d) * (corte || n < d ? 1 : 1 - Math.exp(-dt * 2.5)); az = b; el = qe;
        const h = Math.cos(el) * d, x = C.x + Math.sin(b) * h, z = C.z + Math.cos(b) * h; cam.position.set(x, Math.max(C.y + Math.sin(el) * d, suelo(x, z) + 0.07), z); cam.lookAt(C.x, C.y, C.z);
      }
      if (Math.abs(cam.near - 0.03) > 0.001) { cam.near = 0.03; cam.updateProjectionMatrix(); } corte = false; Object.assign(cur, { x: C.x, y: C.y - 0.2, z: C.z, az, el: lim(el, 0.02, 1.4), dist: Math.max(0.7, d) }); Object.assign(goal, cur); return true;
    },
    baja(e) { dedos.set(e.pointerId, [e.clientX, e.clientY]); if (dedos.size === 2) { dos = abre(); antes = lejos; } },
    mueve(e) {
      const q = dedos.get(e.pointerId); if (!q) return; const dx = e.clientX - q[0], dy = e.clientY - q[1]; q[0] = e.clientX; q[1] = e.clientY; if (Math.abs(dx) + Math.abs(dy) < 0.5) return; calma = 0; const p = plano(); if (dedos.size === 2) { lejos = lim((antes * dos) / abre(), 0.45, 2.6); return; } if (dedos.size > 2) return;
      if (p && p.fija) { qz = lim(qz + dx * 0.004, -1.6, 1.6); qe = lim(qe + dy * 0.003, -0.5, 0.6); } else { qz = corto(qz - dx * 0.006); qe = lim(qe + dy * 0.004, 0.02, 1.25); }
    },
    sube(e) { dedos.delete(e.pointerId); },
    rueda(e) { lejos = lim(lejos * Math.exp(e.deltaY * 0.0012), 0.45, 2.6); calma = 0; },
  };
}
