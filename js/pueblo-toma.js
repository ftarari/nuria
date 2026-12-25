// Ver a Nuria desde fuera sin salir de la primera persona: la cámara sale de sus ojos, busca un sitio despejado y, al acabar, vuelve.
// Un dedo da la vuelta y dos acercan. En metros y en las coordenadas del sitio donde está (un edificio o la calle); a(x, y, z) las pasa a las del pueblo.
// Lo usa js/pueblo3d.js. La casa tiene la suya (js/casa3d.js), que mira por estancias.
import * as THREE from './lib/three.min.js';

const PI = Math.PI, lim = (x, a, b) => (x < a ? a : x > b ? b : x), suave = (x) => x * x * (3 - 2 * x), corto = (a) => { a = (a + PI) % (2 * PI); return (a < 0 ? a + 2 * PI : a) - PI; };

// Lo que se encuadra de alguien (p, de js/gente-vida.js) que está a lo suyo: de pie o en un asiento s
export function escenaDe(p, s) {
  const f = [Math.sin(p.rumbo), Math.cos(p.rumbo)], cara = [p.x, p.y + p.alto * 0.93 - (s ? (s.alto ? 0.2 : 0.42) : 0), p.z], alza = s ? s.y : 0;
  return { giro: p.rumbo, x: p.x + f[0] * 0.16, z: p.z + f[1] * 0.16, y: p.y + (s ? alza + 0.42 : 1.12), pts: [cara, [p.x + f[0] * 0.34, p.y + (s ? alza + 0.36 : 1.08), p.z + f[1] * 0.34], [p.x, p.y + (s ? alza + 0.38 : 1.24), p.z]], s: !!s, suelo: p.y };
}

// escena(): lo que se encuadra, { x, y, z, giro: hacia dónde mira ella, pts: [cara, …], suelo: a qué altura está, dos: si son dos, solo: lo mismo con ella nada más, s: si está sentada }
// cabe(x, y, z): si la cámara puede estar ahí · tapa(P, Q): si algo impide ver Q desde P · ojos: { x, y, z, giro, alza } de donde sale, ya en el pueblo · fov0: el de sus ojos · alAcabar(): ya ha vuelto
export function crearToma({ cam, escena, a, cabe, tapa, ojos, fov0, quieto = false, alAcabar = () => {} }) {
  const V = THREE.Vector3, dedos = new Map(), P = new V(), D = new V(), M = new V(), Q = new THREE.Quaternion(), U = new THREE.Euler(0, 0, 0, 'YXZ'); let E = escena(), k = 0, vuelve = null, va = 0, mira = null, clave = '', q = null, hecho = false, sucio = true, mano = false, ciego = 0, espera = 0, solo = false; // mano: la ha movido ella · ciego: cuánto lleva tapada la cara
  const alto = () => cam.aspect < 0.8, fovBase = () => (alto() ? 54 : 40), id = (e) => `${e.dos ? 2 : 1}${e.s ? 's' : ''}${e.giro.toFixed(1)}`;
  // El mejor sitio para la cámara. Si con los dos no hay ninguno bueno (alguien esperando al lado, un puesto estrecho), solo a ella
  function encuadra() { const n = escena() || E; E = n; q = busca(); solo = false; if (n.solo && q.v > 1.3) { E = n.solo; const o = busca(); if (o.v + 0.4 < q.v) { q = o; solo = true; } else E = n; } clave = id(E); }
  function busca() {
    const tV = Math.tan((fovBase() * PI) / 360), tH = tV * cam.aspect, C = [E.x, E.y, E.z], ideal = E.dos ? (alto() ? 3 : 2.8) : 2.2, suelo = E.suelo; let b = null;
    for (const d of E.dos ? [3.6, 3.2, 2.8, 2.4, 2, 1.7] : [2.6, 2.3, 2, 1.7, 1.4]) for (const h of E.s ? [1.45, 1.8] : [1.6, 1.95]) for (let i = 0; i < 28; i++) {
      const g = (i * PI) / 14, th = E.giro + g, x = C[0] + Math.sin(th) * d, z = C[2] + Math.cos(th) * d, y = suelo + h; if (!cabe(x, y, z)) continue; const an = Math.abs(corto(g)), L = Math.hypot(d, y - C[1]), f = [(C[0] - x) / L, (C[1] - y) / L, (C[2] - z) / L], r = [-Math.cos(th), 0, Math.sin(th)], u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]]; let v = Math.abs(an - (E.dos ? 1.2 : 0.85)) * (an > 1.7 ? 0.7 : 0.35) + Math.abs(d - ideal) * 0.28 + (h > 1.7 ? 0.12 : 0);
      E.pts.forEach((p, j) => { const w = [p[0] - x, p[1] - y, p[2] - z], n = w[0] * f[0] + w[1] * f[1] + w[2] * f[2]; if (n < 0.3) { v += 3; return; } v += 5 * Math.max(0, Math.abs(w[0] * r[0] + w[2] * r[2]) / (n * tH) - 0.72) + 5 * Math.max(0, Math.abs(w[0] * u[0] + w[1] * u[1] + w[2] * u[2]) / (n * tV) - 0.68); if (tapa([x, y, z], p)) v += j ? 1.5 : 3; });
      for (const i of [-0.62, 0.62]) for (const j of [0.1, -0.5]) { const n = L * 0.72, X = i * tH * n, Y = j * tV * n; if (tapa([x, y, z], [x + f[0] * n + r[0] * X + u[0] * Y, y + f[1] * n + u[1] * Y, z + f[2] * n + r[2] * X + u[2] * Y])) v += 0.4; } // que nada de cerca se coma un lado de la imagen
      if (!b || v < b.v) b = { v, th, d, y: y - E.y };
    }
    return b || { v: 9, th: E.giro + 0.9, d: 1.5, y: 0.45 };
  }
  encuadra();
  const T = {
    get k() { return k; }, get vuelve() { return !!vuelve; }, get encuadre() { return q; },
    // Otra vez a sus ojos, que ahora pueden estar en otro punto
    cierra(o) { if (!vuelve) vuelve = o; },
    dedo(e, lienzo) {
      if (e.type === 'pointerdown') { dedos.set(e.pointerId, [e.clientX, e.clientY]); try { lienzo.setPointerCapture(e.pointerId); } catch (x) { /* el dedo ya se ha levantado */ } return; } const p = dedos.get(e.pointerId); if (!p) return; if (e.type !== 'pointermove') { dedos.delete(e.pointerId); return; }
      const l = () => { const [m, n] = [...dedos.values()]; return Math.hypot(m[0] - n[0], m[1] - n[1]); }, dos = dedos.size > 1, antes = dos && l(), dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; if (dos) T.acerca(antes / Math.max(20, l())); else { q.th -= dx * 0.0075; q.y = lim(q.y + dy * 0.006, -0.35, 1.2); va = 0; mano = true; } sucio = true;
    },
    acerca(f) { q.d = lim(q.d * f, 0.8, 4.2); va = 0; sucio = true; },
    // Devuelve si hay que volver a dibujar. Si alguien se le pone delante un rato, busca otro sitio
    paso(dt) {
      if (hecho) return false; const n = escena(); if (n) E = (solo && n.solo) || n; if (id(E) !== clave) { mano = false; encuadra(); va = 1; } if (!mano && !vuelve && k >= 1 && dt && (espera -= dt) < 0) { espera = 0.4; ciego = tapa([P.x, P.y, P.z], E.pts[0]) ? ciego + 1 : 0; if (ciego > 4) { ciego = -12; encuadra(); va = 1; } } const f = quieto ? 1 : 1 - Math.exp(-dt * 3), antes = P.clone(); if (!mira) mira = [E.x, E.y, E.z]; else for (const [i, v] of [E.x, E.y, E.z].entries()) mira[i] += (v - mira[i]) * f;
      const s = Math.sin(q.th), c = Math.cos(q.th); let d = 0.5; while (d < q.d && cabe(E.x + s * (d + 0.1), E.y + q.y, E.z + c * (d + 0.1), true)) d += 0.1; d = Math.min(d, q.d); D.set(E.x + s * d, E.y + q.y, E.z + c * d); if (va && !dedos.size && !quieto && P.lengthSq()) { P.lerp(D, 1 - Math.exp(-dt * 2.4)); if (P.distanceTo(D) < 0.01) va = 0; } else { va = 0; P.copy(D); }
      const e0 = k; k = lim(k + (dt / (quieto ? 0.01 : 0.95)) * (vuelve ? -1 : 1), 0, 1); const w = suave(k), F = fov0 + (fovBase() - fov0) * w; cam.position.set(...a(P.x, P.y, P.z)); M.set(...a(...mira)); cam.up.set(0, 1, 0); cam.lookAt(M);
      if (k < 1) { const o = vuelve || ojos; Q.copy(cam.quaternion); cam.position.lerpVectors(D.set(o.x, o.y, o.z), cam.position, w); cam.quaternion.setFromEuler(U.set(o.alza || 0, o.giro, 0)).slerp(Q, w); } if (Math.abs(cam.fov - F) > 0.01) { cam.fov = F; cam.updateProjectionMatrix(); }
      if (vuelve && k <= 0) { hecho = true; alAcabar(vuelve); return true; } const mov = sucio || e0 !== k || va || antes.distanceTo(P) > 1e-4 || Math.hypot(E.x - mira[0], E.y - mira[1], E.z - mira[2]) > 0.004; sucio = false; return mov;
    },
  };
  return T;
}
