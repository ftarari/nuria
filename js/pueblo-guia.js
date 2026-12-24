// Mandar al personaje de Nuria desde la vista de arriba: por dónde va y lo que se señala en el suelo (ella, su camino y el sitio al que va).
// En unidades del pueblo (0,1 = un metro). Lo usa js/pueblo3d.js; quien anda es js/gente.js.
import * as THREE from './lib/three.min.js';
import { camino } from './andar.js';

const PUNTOS = 160, lim = (v, a, b) => (v < a ? a : v > b ? b : v);
export const largo = (R) => R.reduce((s, q, i) => (i ? s + Math.hypot(q[0] - R[i - 1][0], q[1] - R[i - 1][1]) : 0), 0);

// El camino entre dos puntos, o null. mundo: por dónde se puede andar (calzada, de js/pueblo-pie.js). Primero con pasos de un metro, que es rápido, y si
// así no llega, con pasos de medio, que caben por sitios más estrechos. falta: a cuánto se queda del sitio
export function ruta(mundo, a, b) {
  let m = null; for (const [paso, tope] of [[0.1, 60000], [0.05, 90000]]) {
    const R = camino({ ...mundo, paso }, a.x, a.z, b.x, b.z, tope); if (!R) continue; const u = R[R.length - 1], falta = Math.hypot(u[0] - b.x, u[1] - b.z); if (!m || falta < m.falta - 0.1) m = { R, falta }; if (falta < 0.2) break;
  }
  return m && { ...m, largo: largo(m.R) };
}

export function crearSenales({ grupo, suelo, quieto = false }) {
  const raiz = new THREE.Group(); raiz.visible = false; grupo.add(raiz); const mat = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, depthTest: false, fog: false });
  const tumba = (g) => g.rotateX(-Math.PI / 2), disco = new THREE.InstancedMesh(tumba(new THREE.CircleGeometry(1, 14)), mat(0xFFF6DC, 0.92), PUNTOS), aro = new THREE.Mesh(tumba(new THREE.RingGeometry(0.72, 1, 36)), mat(0xF2B632, 0.95)), meta = new THREE.Group(), anillo = new THREE.Mesh(tumba(new THREE.RingGeometry(0.74, 1, 36)), mat(0xFFF6DC, 0.95)), centro = new THREE.Mesh(tumba(new THREE.CircleGeometry(0.42, 24)), mat(0xF2B632, 0.95));
  meta.add(anillo, centro); disco.frustumCulled = false; for (const [m, o] of [[disco, 7], [aro, 8], [anillo, 8], [centro, 9]]) m.renderOrder = o; raiz.add(disco, aro, meta); const M = new THREE.Matrix4(); let t = 0;
  return {
    // p: { x, z } · R: lo que le queda por andar, [[x, z]…], o null · dist: a cuánto está la cámara, para que de lejos se vea igual de bien
    pon(p, R, dist, dt) {
      raiz.visible = !!p; if (!p) return; t += dt; const k = lim(dist * 0.011, 0.075, 0.6); aro.position.set(p.x, suelo(p.x, p.z) + 0.03, p.z); aro.scale.setScalar(k * (quieto ? 1 : 1 + Math.sin(t * 3.2) * 0.07));
      let n = 0; meta.visible = !!R; if (R) {
        const paso = Math.max(0.2, k * 2.6), r = k * 0.32; let s = k * 1.7; for (let i = 1; i < R.length; i++) { const [ax, az] = R[i - 1], dx = R[i][0] - ax, dz = R[i][1] - az, l = Math.hypot(dx, dz); for (; s < l && n < PUNTOS; s += paso) { const x = ax + (dx * s) / l, z = az + (dz * s) / l; disco.setMatrixAt(n++, M.makeScale(r, 1, r).setPosition(x, suelo(x, z) + 0.025, z)); } s -= l; }
        const u = R[R.length - 1]; meta.position.set(u[0], suelo(u[0], u[1]) + 0.03, u[1]); meta.scale.setScalar(k * 1.15); anillo.scale.setScalar(quieto ? 1 : 1 + ((t * 0.9) % 1) * 0.5); anillo.material.opacity = quieto ? 0.95 : 1 - ((t * 0.9) % 1) * 0.7;
      }
      disco.count = n; disco.instanceMatrix.needsUpdate = true;
    },
    suelta() { grupo.remove(raiz); disco.dispose(); for (const m of [disco, aro, anillo, centro]) { m.geometry.dispose(); m.material.dispose(); } },
  };
}
