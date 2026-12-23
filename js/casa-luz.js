// Luz de ambiente para los brillos (latón, loza, barniz): una habitación clara con ventanas, vista en los reflejos.
import * as THREE from './lib/three.min.js';
export function entorno(renderer) {
  const s = new THREE.Scene(), box = new THREE.BoxGeometry(1, 1, 1), add = (c, i, w, h, d, x, y, z, back) => { const m = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: back ? THREE.BackSide : THREE.FrontSide })); m.scale.set(w, h, d); m.position.set(x, y, z); s.add(m); };
  add(0xE9DCC8, 0.62, 10, 6, 10, 0, 2, 0, true); add(0xC4AC90, 0.62, 9.9, 0.1, 9.9, 0, -0.95, 0); add(0xFFF8EC, 1.0, 9.9, 0.1, 9.9, 0, 4.9, 0);
  add(0xEAF3FF, 9, 0.1, 2.4, 1.6, -4.9, 2.2, -1.5); add(0xEAF3FF, 7, 0.1, 2.4, 1.6, -4.9, 2.2, 2); add(0xFFE9C8, 6, 1.4, 1.6, 0.1, 2.2, 2.5, -4.9); add(0x6B4A30, 0.6, 1.6, 2.6, 0.4, -2, 0.5, -4.7); add(0x7A5236, 0.6, 0.4, 1.4, 2.4, 4.7, 0, 1);
  const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(s, 0.03).texture; p.dispose(); s.traverse((o) => o.material && o.material.dispose()); box.dispose(); return t;
}
