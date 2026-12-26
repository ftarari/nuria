// Los caballos de la feria y de la romería, los bueyes de las carretas y los camellos de la cabalgata. Los de una clase se dibujan juntos: el paso, la cabeza y la
// cola los mueve el programa de la gráfica, y cada uno lleva su capa. Las medidas van en metros, con el morro hacia +z.
import * as THREE from './lib/three.min.js';
import { crearManchas } from './gente-lejos.js';

const PI = Math.PI, FIJO = 0, CAPA = 1, CRIN = 2; // de qué color va cada pieza: el suyo, el de la capa o el de las crines
// parte: 0 quieto · 1 la pata, desde el hombro · 2 la cola · 3 cuello y cabeza · 4 la pata, de la rodilla abajo
function taller(fino) {
  const P = [], Q = [], C = [], Z = [], K = [], I = [], c = new THREE.Color(), m = new THREE.Matrix4(), e = new THREE.Euler(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(); let n = 0;
  const T = {
    pon(g, col, x, y, z, { sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0, parte = 0, fase = 0, eje = [0, 0], codo = [0, 0], de = FIJO, tono = 1 } = {}) {
      g.applyMatrix4(m.compose(v.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), s.set(sx, sy, sz))); const p = g.attributes.position.array, o = g.attributes.normal.array, k = p.length / 3; c.set(col); if (de) c.setRGB(tono, tono, tono);
      for (let i = 0; i < k; i++) { P.push(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]); Q.push(o[i * 3], o[i * 3 + 1], o[i * 3 + 2]); C.push(c.r, c.g, c.b); Z.push(parte, fase, eje[0], eje[1]); K.push(codo[0], codo[1], de); } if (g.index) for (const i of g.index.array) I.push(i + n); else for (let i = 0; i < k; i++) I.push(i + n); n += k; g.dispose(); return T;
    },
    bola: (r, col, x, y, z, o) => T.pon(new THREE.SphereGeometry(r, fino ? 12 : 7, fino ? 9 : 5), col, x, y, z, o), tubo: (a, b, h, col, x, y, z, o) => T.pon(new THREE.CylinderGeometry(a, b, h, fino ? 9 : 5), col, x, y, z, o), caja: (a, b, d, col, x, y, z, o) => T.pon(new THREE.BoxGeometry(a, b, d), col, x, y, z, o),
    // Un cuerpo hecho de anillos: [y, z, medio ancho, medio alto, inclinación]. x: hacia qué lado se va cada uno
    piel(R, col, o = {}, x = 0) {
      const S = fino ? 14 : 8, p = [], ix = [], N = R.length; for (const [y, z, w, h, a = 0, dx = 0] of R) for (let i = 0; i < S; i++) { const t = (i / S) * PI * 2, u = Math.cos(t) * h; p.push(x + dx + Math.sin(t) * w, y + u * Math.cos(a), z + u * Math.sin(a)); }
      for (let r = 0; r < N - 1; r++) for (let i = 0; i < S; i++) { const j = (i + 1) % S, A = r * S; ix.push(A + i, A + S + i, A + j, A + j, A + S + i, A + S + j); } for (const [r, d] of [[0, 1], [N - 1, -1]]) { const k = p.length / 3, [y, z, , , , dx = 0] = R[r]; p.push(x + dx, y, z); for (let i = 0; i < S; i++) { const a = r * S + i, b = r * S + ((i + 1) % S); ix.push(...(d > 0 ? [k, a, b] : [k, b, a])); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return T.pon(g, col, 0, 0, 0, o);
    },
    acaba() { const g = new THREE.BufferGeometry(); for (const [a, b, k] of [['position', P, 3], ['normal', Q, 3], ['color', C, 3], ['pz', Z, 4], ['pk', K, 3]]) g.setAttribute(a, new THREE.Float32BufferAttribute(b, k)); g.setIndex(I); return g; },
  };
  return T;
}

const B = 0xFFFFFF, CUERO = 0x5A3420, OSCURO = 0x2A1B14, METAL = 0xC9CCCE;
// montado: con silla vaquera, zalea y riendas
function caballo(fino, montado) {
  const t = taller(fino), capa = { de: CAPA }, crin = { de: CRIN };
  t.piel([[1.3, -0.84, 0.05, 0.08], [1.29, -0.79, 0.16, 0.19], [1.26, -0.66, 0.245, 0.275], [1.23, -0.46, 0.275, 0.305], [1.19, -0.2, 0.275, 0.31], [1.175, 0.06, 0.28, 0.325], [1.19, 0.28, 0.27, 0.34], [1.22, 0.46, 0.235, 0.33], [1.235, 0.6, 0.18, 0.26], [1.23, 0.7, 0.1, 0.15], [1.22, 0.73, 0.03, 0.05]], B, capa);
  const h = { parte: 3, eje: [1.42, 0.5] }, H = { ...capa, ...h };
  t.piel([[1.24, 0.4, 0.19, 0.31, -0.5], [1.38, 0.53, 0.16, 0.285, -0.62], [1.55, 0.68, 0.122, 0.235, -0.72], [1.71, 0.8, 0.096, 0.185, -0.78], [1.85, 0.89, 0.082, 0.15, -0.8], [1.96, 0.95, 0.06, 0.1, -0.7]], B, H); // el cuello
  t.piel([[1.965, 0.87, 0.05, 0.07, 0.55], [1.955, 0.93, 0.088, 0.128, 0.55], [1.885, 1.02, 0.096, 0.13, 0.62], [1.79, 1.12, 0.077, 0.1, 0.66], [1.69, 1.215, 0.06, 0.078, 0.66], [1.63, 1.27, 0.058, 0.07, 0.62], [1.595, 1.3, 0.035, 0.042, 0.6]], B, H); // la cabeza
  t.bola(0.054, 0x4A3B36, 0, 1.615, 1.272, { ...h, sx: 0.95, sy: 0.85 });
  for (const s of [-1, 1]) {
    t.pon(new THREE.ConeGeometry(0.03, 0.125, fino ? 7 : 4), B, s * 0.052, 2.1, 0.9, { ...H, rz: s * -0.16, rx: -0.12, sz: 0.6 }); if (fino) t.bola(0.019, 0x17120F, s * 0.09, 1.92, 0.995, h).bola(0.011, 0x17120F, s * 0.047, 1.66, 1.277, h);
    for (const d of [1, -1]) {
      const X = s * 0.135, fase = d > 0 ? (s > 0 ? 0.25 : 0.75) : s > 0 ? 0 : 0.5, eje = d > 0 ? [1.12, 0.46] : [1.16, -0.52], codo = d > 0 ? [0.55, 0.47] : [0.6, -0.7], a = { ...capa, parte: 1, fase, eje, codo }, b = { ...a, parte: 4 }, casco = { ...b, de: FIJO };
      if (d > 0) t.piel([[1.18, 0.44, 0.085, 0.16, PI / 2], [1.0, 0.46, 0.09, 0.125, PI / 2], [0.8, 0.47, 0.068, 0.08, PI / 2], [0.6, 0.47, 0.05, 0.054, PI / 2], [0.53, 0.475, 0.05, 0.054, PI / 2]], B, a, X).piel([[0.57, 0.475, 0.049, 0.052, PI / 2], [0.48, 0.47, 0.037, 0.04, PI / 2], [0.24, 0.465, 0.031, 0.037, PI / 2], [0.15, 0.475, 0.04, 0.046, PI / 2], [0.08, 0.5, 0.042, 0.05, PI / 2]], B, b, X);
      else t.piel([[1.26, -0.5, 0.11, 0.24, PI / 2], [1.06, -0.54, 0.115, 0.2, PI / 2], [0.86, -0.6, 0.08, 0.125, PI / 2], [0.68, -0.685, 0.05, 0.07, PI / 2], [0.58, -0.715, 0.05, 0.068, PI / 2]], B, a, X).piel([[0.63, -0.71, 0.047, 0.062, PI / 2], [0.5, -0.7, 0.037, 0.047, PI / 2], [0.25, -0.67, 0.032, 0.04, PI / 2], [0.15, -0.655, 0.04, 0.048, PI / 2], [0.08, -0.63, 0.042, 0.05, PI / 2]], B, b, X);
      t.pon(new THREE.CylinderGeometry(0.046, 0.062, 0.095, fino ? 9 : 5), 0x2E2723, X, 0.046, d > 0 ? 0.505 : -0.62, casco); if (fino) t.pon(new THREE.CylinderGeometry(0.041, 0.047, 0.09, 8), B, X, 0.16, d > 0 ? 0.475 : -0.655, { ...b, de: CRIN });
    }
  }
  // Las crines caen a un lado, y el tupé sobre la frente
  const N = fino ? 11 : 5; for (let i = 0; i < N; i++) { const u = i / (N - 1), y = 1.56 + u * 0.47, z = 0.33 + u * 0.5; t.bola(0.075, B, 0.045, y - 0.05 - (1 - u) * 0.02, z + 0.03, { ...crin, ...h, sx: 0.62, sy: 1.9 - u * 0.5, sz: fino ? 0.72 : 1.3, rx: 0.5, rz: 0.22, tono: i % 2 ? 1 : 0.84 }); } if (fino) t.bola(0.05, B, 0.012, 1.985, 1.0, { ...crin, ...h, sx: 0.8, sy: 1.7, sz: 0.5, rx: -0.75 });
  const co = { ...crin, parte: 2, eje: [1.42, -0.8] }; t.piel([[1.43, -0.79, 0.035, 0.04, -0.6], [1.4, -0.88, 0.05, 0.055, -0.3], [1.22, -0.96, 0.068, 0.07, 1.4], [0.95, -0.985, 0.075, 0.08, PI / 2], [0.68, -0.975, 0.062, 0.066, PI / 2], [0.48, -0.96, 0.02, 0.022, PI / 2]], B, co);
  if (!montado) return t.acaba();
  // La silla vaquera, con su zalea, y los arreos
  t.pon(new THREE.CylinderGeometry(0.292, 0.3, 0.62, fino ? 16 : 9, 1, true, -1.2, 2.4), 0xEDE6D6, 0, 1.2, 0.0, { rx: PI / 2, ry: PI, sy: 1, sz: 1.14 }).piel([[1.545, -0.24, 0.12, 0.07, 0.4], [1.54, -0.14, 0.17, 0.045], [1.525, 0.02, 0.17, 0.04], [1.545, 0.16, 0.13, 0.055, -0.3], [1.57, 0.22, 0.07, 0.05, -0.3]], CUERO);
  if (fino) {
    t.pon(new THREE.TorusGeometry(0.31, 0.014, 5, 18), OSCURO, 0, 1.185, 0.1, { sy: 1.06 }); for (const s of [-1, 1]) t.caja(0.02, 0.36, 0.1, CUERO, s * 0.325, 1.2, 0.08, { rz: s * 0.07 }).caja(0.1, 0.03, 0.2, METAL, s * 0.36, 0.86, 0.13).caja(0.012, 0.16, 0.05, OSCURO, s * 0.35, 0.95, 0.12);
    const tira = (a, b, r = 0.009) => { const d = new THREE.Vector3().subVectors(b, a), l = d.length(), g = new THREE.CylinderGeometry(r, r, l, 5); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); const p = a.clone().add(b).multiplyScalar(0.5); return t.pon(g, OSCURO, p.x, p.y, p.z, h); }, V = (x, y, z) => new THREE.Vector3(x, y, z);
    for (const s of [-1, 1]) tira(V(s * 0.1, 1.98, 0.9), V(s * 0.068, 1.68, 1.17)); tira(V(-0.062, 1.8, 1.2), V(0.062, 1.8, 1.2), 0.012); tira(V(-0.095, 2.04, 1.0), V(0.095, 2.04, 1.0), 0.012); for (let i = 0; i < 9; i++) t.caja(0.006, 0.11, 0.004, 0x6E2A22, (i - 4) * 0.019, 1.985, 1.06, { ...h, rx: -0.75 }); // la mosquera
    for (const s of [-1, 1]) { const g = new THREE.CylinderGeometry(0.007, 0.007, 1.03, 5); t.pon(g, OSCURO, s * 0.09, 1.665, 0.72, { rx: 1.44, rz: s * 0.05 }); }
  }
  return t.acaba();
}
// Un buey de yunta, con su frontil. Va siempre en pareja
function buey(fino) {
  const t = taller(fino), capa = { de: CAPA };
  t.piel([[1.2, -0.98, 0.05, 0.1], [1.18, -0.92, 0.19, 0.22], [1.13, -0.74, 0.29, 0.33], [1.09, -0.4, 0.33, 0.37], [1.06, 0, 0.35, 0.4], [1.09, 0.36, 0.32, 0.41], [1.12, 0.58, 0.26, 0.37], [1.13, 0.76, 0.16, 0.24], [1.12, 0.84, 0.05, 0.08]], B, capa);
  const h = { parte: 3, eje: [1.25, 0.7] }, H = { ...capa, ...h };
  t.piel([[1.17, 0.6, 0.21, 0.36, -0.25], [1.24, 0.82, 0.17, 0.29, -0.25], [1.3, 1.0, 0.13, 0.2, -0.2]], B, H).piel([[1.4, 0.94, 0.09, 0.1, 0.5], [1.37, 1.04, 0.13, 0.155, 0.6], [1.25, 1.17, 0.115, 0.13, 0.75], [1.1, 1.29, 0.085, 0.095, 0.8], [1.03, 1.34, 0.08, 0.082, 0.8], [1.0, 1.37, 0.04, 0.045, 0.8]], B, H).bola(0.075, 0x3A302C, 0, 1.03, 1.34, { ...h, sy: 0.8, sz: 0.9 });
  for (const s of [-1, 1]) {
    t.bola(0.06, B, s * 0.19, 1.39, 0.98, { ...H, sx: 1.5, sy: 0.6, sz: 0.5, rz: s * -0.25 }); if (fino) t.bola(0.02, 0x17120F, s * 0.115, 1.33, 1.13, h);
    t.piel([[1.47, 0.99, 0.035, 0.035, PI / 2, s * 0.08], [1.5, 1.0, 0.032, 0.032, PI / 2, s * 0.19], [1.58, 1.04, 0.024, 0.024, PI / 2, s * 0.28], [1.7, 1.08, 0.012, 0.012, PI / 2, s * 0.31], [1.75, 1.09, 0.003, 0.003, PI / 2, s * 0.305]], 0xD8CBAE, h);
    for (const d of [1, -1]) {
      const X = s * 0.17, fase = d > 0 ? (s > 0 ? 0.25 : 0.75) : s > 0 ? 0 : 0.5, Zp = d > 0 ? 0.5 : -0.66, eje = [1.0, Zp], codo = d > 0 ? [0.48, Zp] : [0.54, Zp - 0.09], a = { ...capa, parte: 1, fase, eje, codo }, b = { ...a, parte: 4 }, k = d > 0 ? 0 : -0.09;
      t.piel([[1.08, Zp, 0.11, 0.2, PI / 2], [0.86, Zp, 0.095, 0.14, PI / 2], [0.64, Zp + k * 0.6, 0.066, 0.078, PI / 2], [0.48, Zp + k, 0.058, 0.066, PI / 2]], B, a, X).piel([[0.53, Zp + k, 0.057, 0.063, PI / 2], [0.4, Zp + k, 0.045, 0.05, PI / 2], [0.2, Zp + k * 0.7, 0.042, 0.047, PI / 2], [0.08, Zp + k * 0.4, 0.054, 0.062, PI / 2]], B, b, X).pon(new THREE.CylinderGeometry(0.055, 0.068, 0.09, fino ? 9 : 5), 0x2E2723, X, 0.045, Zp + k * 0.4 + 0.02, { ...b, de: FIJO });
    }
  }
  t.piel([[1.3, -0.93, 0.022, 0.022, 0], [1.22, -1.0, 0.02, 0.02, PI / 2], [0.8, -1.02, 0.016, 0.016, PI / 2]], B, { ...capa, parte: 2, eje: [1.28, -0.94] }).bola(0.04, 0x3A302C, 0, 0.7, -1.02, { parte: 2, eje: [1.28, -0.94], sy: 2.4 });
  t.caja(0.3, 0.075, 0.09, 0xA3202B, 0, 1.475, 1.03, h); if (fino) for (let i = 0; i < 12; i++) t.caja(0.012, 0.1, 0.006, i % 3 ? 0xD9A933 : 0xF1EEE6, (i - 5.5) * 0.024, 1.4, 1.115, { ...h, rx: -0.5 }); // el frontil de borlas
  return t.acaba();
}

// Un dromedario de los Reyes, con su manta (del color de las crines), los cofres y los regalos
function camello(fino) {
  const t = taller(fino), capa = { de: CAPA }, tela = { de: CRIN }, D = 0xD9A933, ROJO = 0xA3202B;
  t.piel([[1.52, -0.8, 0.05, 0.08], [1.52, -0.74, 0.16, 0.2], [1.52, -0.56, 0.235, 0.29], [1.52, -0.3, 0.28, 0.36], [1.52, 0, 0.3, 0.4], [1.5, 0.3, 0.285, 0.41], [1.49, 0.54, 0.235, 0.37], [1.51, 0.73, 0.16, 0.26], [1.52, 0.82, 0.05, 0.08]], B, capa).bola(0.3, B, 0, 1.96, -0.06, { ...capa, sx: 0.72, sy: 1.08, sz: 1.12 });
  const h = { parte: 3, eje: [1.6, 0.62] }, H = { ...capa, ...h };
  t.piel([[1.56, 0.56, 0.17, 0.31, 0.2], [1.47, 0.8, 0.14, 0.245, 0.1], [1.47, 0.98, 0.122, 0.2, -0.4], [1.58, 1.14, 0.104, 0.16, -0.9], [1.8, 1.27, 0.09, 0.132, -1.2], [2.04, 1.34, 0.08, 0.116, -1.38], [2.24, 1.37, 0.07, 0.1, -1.25]], B, H).piel([[2.3, 1.29, 0.045, 0.055, 0.1], [2.315, 1.37, 0.085, 0.105, 0.12], [2.29, 1.5, 0.083, 0.1, 0.2], [2.235, 1.64, 0.062, 0.078, 0.26], [2.195, 1.76, 0.06, 0.07, 0.26], [2.175, 1.82, 0.032, 0.036, 0.26]], B, H).bola(0.045, 0x6B4A38, 0, 2.185, 1.805, { ...h, sx: 1.05, sy: 0.72 });
  if (fino) for (let i = 0; i < 7; i++) t.bola(0.05, B, 0, 1.44 + i * 0.03, 0.98 + i * 0.035, { ...H, sx: 0.8, sy: 1.6, tono: 0.8 }); // la papada, de pelo más largo
  for (const s of [-1, 1]) {
    t.bola(0.045, B, s * 0.085, 2.405, 1.325, { ...H, sx: 0.55, sy: 1.15, sz: 0.5, rz: s * -0.5 }); if (fino) t.bola(0.02, 0x17120F, s * 0.078, 2.325, 1.475, h).bola(0.03, B, s * 0.07, 2.352, 1.47, { ...H, sy: 0.4, tono: 0.8 });
    for (const d of [1, -1]) { // los camellos mueven a la vez las dos patas del mismo lado
      const X = s * 0.15, fase = (s > 0 ? 0 : 0.5) + (d > 0 ? 0.12 : 0), eje = d > 0 ? [1.42, 0.48] : [1.46, -0.5], codo = d > 0 ? [0.76, 0.49] : [0.82, -0.66], a = { ...capa, parte: 1, fase, eje, codo }, b = { ...a, parte: 4 };
      if (d > 0) t.piel([[1.5, 0.47, 0.095, 0.17, PI / 2], [1.24, 0.48, 0.09, 0.13, PI / 2], [0.98, 0.49, 0.06, 0.074, PI / 2], [0.82, 0.49, 0.06, 0.07, PI / 2], [0.74, 0.49, 0.056, 0.062, PI / 2]], B, a, X).piel([[0.79, 0.49, 0.055, 0.06, PI / 2], [0.66, 0.485, 0.042, 0.046, PI / 2], [0.32, 0.48, 0.036, 0.042, PI / 2], [0.14, 0.485, 0.046, 0.052, PI / 2], [0.06, 0.5, 0.06, 0.075, PI / 2]], B, b, X);
      else t.piel([[1.58, -0.48, 0.115, 0.25, PI / 2], [1.3, -0.53, 0.11, 0.18, PI / 2], [1.04, -0.62, 0.066, 0.092, PI / 2], [0.88, -0.67, 0.053, 0.066, PI / 2], [0.8, -0.68, 0.05, 0.062, PI / 2]], B, a, X).piel([[0.85, -0.675, 0.05, 0.062, PI / 2], [0.66, -0.665, 0.039, 0.045, PI / 2], [0.32, -0.63, 0.035, 0.04, PI / 2], [0.14, -0.61, 0.046, 0.052, PI / 2], [0.06, -0.59, 0.058, 0.072, PI / 2]], B, b, X);
      t.bola(0.085, 0x8A6A48, X, 0.035, d > 0 ? 0.53 : -0.56, { ...b, de: FIJO, sx: 0.86, sy: 0.42, sz: 1.2 });
    }
  }
  t.piel([[1.6, -0.78, 0.03, 0.03, -0.5], [1.5, -0.86, 0.026, 0.026, PI / 2], [1.1, -0.88, 0.02, 0.02, PI / 2]], B, { ...capa, parte: 2, eje: [1.58, -0.78] }).bola(0.045, 0x5A3E28, 0, 1.02, -0.88, { parte: 2, eje: [1.58, -0.78], sy: 2.4 });
  // La manta, que baja por los dos lados, con su cenefa y sus borlas
  const S = fino ? 20 : 10, arco = (r, l, z, de, col) => t.pon(new THREE.CylinderGeometry(r, r, l, S, 1, true, -1.72, 3.44), col, 0, 1.5, z, { rx: PI / 2, ry: PI, sz: 1.32, ...de });
  arco(0.335, 1.0, -0.06, tela, B); for (const z of [-0.545, 0.425]) arco(0.341, 0.055, z, {}, D); t.bola(0.325, B, 0, 1.975, -0.06, { ...tela, sx: 0.76, sy: 1.1, sz: 1.14, tono: 0.92 });
  for (const s of [-1, 1]) { t.caja(0.02, 0.34, 1.0, B, s * 0.338, 1.31, -0.06, { ...tela, rz: s * 0.04 }).caja(0.026, 0.05, 1.01, D, s * 0.346, 1.155, -0.06, { rz: s * 0.04 }); if (fino) { for (let i = 0; i < 11; i++) t.bola(0.02, i % 2 ? D : ROJO, s * 0.348, 1.105, -0.53 + i * 0.094, { sy: 2 }); for (let i = 0; i < 3; i++) t.bola(0.055, D, s * 0.35, 1.32, -0.4 + i * 0.34, { sx: 0.25, rx: PI / 4 }).bola(0.026, ROJO, s * 0.36, 1.32, -0.4 + i * 0.34, { sx: 0.4 }); } }
  // Un cofre y un regalo a cada lado, y las alfombras enrolladas arriba
  const regalo = (x, y, z, w, col, lazo, ry) => { t.caja(w, w * 0.9, w, col, x, y, z, { ry }).caja(w * 0.2, w * 0.92, w * 1.03, lazo, x, y, z, { ry }).caja(w * 1.03, w * 0.92, w * 0.2, lazo, x, y, z, { ry }); if (fino) for (const s of [-1, 1]) t.bola(w * 0.17, lazo, x + s * w * 0.15 * Math.cos(ry), y + w * 0.53, z - s * w * 0.15 * Math.sin(ry), { sy: 0.7, sz: 0.6 }); };
  for (const s of [-1, 1]) { const z = s * 0.02 - 0.3; t.caja(0.2, 0.23, 0.36, 0x6B3A1E, s * 0.46, 1.5, z).pon(new THREE.CylinderGeometry(0.1, 0.1, 0.36, fino ? 12 : 6), 0x7A4524, s * 0.46, 1.615, z, { rx: PI / 2 }); for (const q of [-0.12, 0.12]) t.caja(0.212, 0.24, 0.03, D, s * 0.46, 1.5, z + q).pon(new THREE.CylinderGeometry(0.105, 0.105, 0.03, fino ? 12 : 6), D, s * 0.46, 1.615, z + q, { rx: PI / 2 }); regalo(s * 0.47, 1.5, 0.18, 0.25, s > 0 ? 0xC23A3A : 0x2F6FA8, s > 0 ? 0xF1E6CF : 0xE0B040, s * 0.12); regalo(s * 0.45, 1.71, 0.17, 0.16, s > 0 ? 0x3B8A5A : 0x8A4FA0, s > 0 ? 0xE0B040 : 0xF1E6CF, s * -0.4); }
  for (const [z, y, c] of [[0.26, 2.0, 0x8E2A34], [0.36, 1.97, 0x2F4A86], [0.31, 2.09, 0xD9A933]]) t.pon(new THREE.CylinderGeometry(0.06, 0.06, 0.7, fino ? 10 : 6), c, 0, y, z, { rz: PI / 2 }); regalo(0, 2.1, -0.47, 0.2, 0xD9698A, 0xF1E6CF, 0.3);
  // La cabezada, el collar con su campanilla y el ronzal, que cuelga
  if (fino) { t.pon(new THREE.TorusGeometry(0.078, 0.011, 5, 14), ROJO, 0, 2.225, 1.665, { ...h, rx: 0.26, sy: 1.18 }).pon(new THREE.TorusGeometry(0.098, 0.011, 5, 14), ROJO, 0, 2.3, 1.42, { ...h, rx: 0.1, sy: 1.14 }).pon(new THREE.TorusGeometry(0.125, 0.026, 6, 16), D, 0, 1.68, 1.2, { ...h, rx: PI / 2 - 1.05, sy: 1.3 }).bola(0.05, 0xF0CC62, 0, 1.5, 1.33, h); for (const s of [-1, 1]) { t.caja(0.012, 0.028, 0.26, ROJO, s * 0.084, 2.262, 1.55, { ...h, rx: 0.3 }).bola(0.022, D, s * 0.095, 2.3, 1.42, h); for (let i = 0; i < 3; i++) t.bola(0.02, i % 2 ? D : ROJO, s * 0.1, 2.22 - i * 0.045, 1.42, { ...h, sy: 1.5 }); } for (let i = 0; i < 26; i++) { const u = i / 25; t.bola(0.013, 0x7A4A2A, 0.05 * u, 2.14 - Math.sin(u * PI) * 0.34 - u * 0.42, 1.7 - u * 0.52, { ...h, sy: 2.6, rx: 0.9 - u * 0.9 }); } }
  return t.acaba();
}

const VERT = /* glsl */`
attribute vec4 pz; attribute vec3 pk; attribute vec3 iMov; attribute vec3 iCap; attribute vec3 iCrin; varying vec3 vTi;
vec2 rota( vec2 p, float a ) { float c = cos( a ), s = sin( a ); return vec2( p.x * c - p.y * s, p.x * s + p.y * c ); }`;
// iMov: fase del paso, cuánto anda (0 a 1) y tiempo
const GIRA = /* glsl */`
	float parte = pz.x, f = ( iMov.x + pz.y ) * 6.2831853, an = 0.0, la = 0.0, co = 0.0; bool pata = parte > 0.5 && parte < 1.5 || parte > 3.5;
	if ( pata ) { an = - sin( f ) * 0.31 * iMov.y; co = parte > 3.5 ? ( pz.w > 0.0 ? 1.0 : -0.75 ) * pow( max( 0.0, cos( f ) ), 1.4 ) * 0.95 * iMov.y : 0.0; }
	else if ( parte > 1.5 && parte < 2.5 ) { la = sin( iMov.z * 1.7 + iMov.x ) * 0.16 + sin( iMov.z * 0.6 ) * 0.12; an = 0.1 * iMov.y; } else if ( parte > 2.5 ) { an = sin( f * 2.0 ) * 0.045 * iMov.y + sin( iMov.z * 0.6 + iMov.x ) * 0.05; la = sin( iMov.z * 0.37 + iMov.x * 5.0 ) * 0.12 * ( 1.0 - 0.7 * iMov.y ); }
	objectNormal.yz = rota( objectNormal.yz, an + co ); objectNormal.xz = rota( objectNormal.xz, la ); vTi = pk.z < 0.5 ? vec3( 1.0 ) : pk.z < 1.5 ? iCap : iCrin;`;
const MUEVE = /* glsl */`
	if ( parte > 3.5 ) { transformed.yz -= pk.xy; transformed.yz = rota( transformed.yz, co ); transformed.yz += pk.xy; } if ( parte > 0.5 ) { transformed.yz -= pz.zw; transformed.yz = rota( transformed.yz, an ); transformed.xz = rota( transformed.xz, la ); transformed.yz += pz.zw; }
	transformed.y += abs( sin( iMov.x * 6.2831853 ) ) * 0.018 * iMov.y;`;

// Capas y crines. Los de aquí: tordos, castaños, alazanes y negros
export const CAPAS = [[0xE4E1DA, 0xC9C5BC], [0x6E3B1E, 0x1B1512], [0x2A2320, 0x14100F], [0x9A5427, 0xB98352], [0xB9B4AC, 0x55504B], [0x4A2817, 0x17110E]], BUEYES = [[0xB9713A, 0xB9713A], [0x9C5A2C, 0x9C5A2C]];
export const SILLA = 1.5; // a qué altura queda la cadera de quien monta
const HACE = { caballo: (f) => caballo(f, true), suelto: (f) => caballo(f, false), buey, camello }, SOMBRA = { caballo: [0.52, 1.25], suelto: [0.52, 1.25], buey: [0.6, 1.4], camello: [0.66, 1.4] };
// grupo: dónde se cuelgan, en metros · cupo: cuántos de cada clase
export function crearCuadra(grupo, clases, cupo) {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), c = new THREE.Color(); mat.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + VERT).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>' + GIRA).replace('#include <begin_vertex>', '#include <begin_vertex>' + MUEVE); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTi;').replace('#include <color_fragment>', '#include <color_fragment>\n	diffuseColor.rgb *= vTi;'); }; mat.customProgramCacheKey = () => 'cuadra';
  const L = {}; for (const k of clases) for (const f of [0, 1]) { const g = HACE[k](!!f), at = (n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(cupo * 3), 3); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }, m = new THREE.InstancedMesh(g, mat, cupo); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.count = 0; grupo.add(m); L[k + f] = { m, mov: at('iMov'), cap: at('iCap'), cri: at('iCrin'), n: 0 }; }
  const manchas = crearManchas(cupo * clases.length); grupo.add(manchas.malla); const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), p = new THREE.Vector3(), s = new THREE.Vector3();
  return {
    empieza() { for (const k in L) L[k].n = 0; manchas.empieza(); },
    // x, y, z en metros · inclina: cuesta arriba (+) o abajo · fase: del paso, 0 a 1 · anda: 0 a 1 · capa: [capa, crines] · cerca: con todo el detalle
    pon(k, x, y, z, rumbo, fase, anda, t, capa, cerca, inclina = 0, esc = 1) { const l = L[k + (cerca ? 1 : 0)]; if (!l || l.n >= cupo) return; const i = l.n++ * 3; l.m.setMatrixAt(i / 3, M.compose(p.set(x, y, z), q.setFromEuler(e.set(-inclina, rumbo, 0)), s.setScalar(esc))); l.mov.array[i] = fase; l.mov.array[i + 1] = anda; l.mov.array[i + 2] = t; c.set(capa[0]); c.toArray(l.cap.array, i); c.set(capa[1]); c.toArray(l.cri.array, i); manchas.pon(x, y, z, SOMBRA[k][0] * esc, SOMBRA[k][1] * esc, rumbo); },
    acaba() { for (const k in L) { const l = L[k]; l.m.count = l.n; l.m.visible = l.n > 0; l.m.instanceMatrix.needsUpdate = l.mov.needsUpdate = l.cap.needsUpdate = l.cri.needsUpdate = true; } manchas.acaba(); },
    suelta() { for (const k in L) { grupo.remove(L[k].m); L[k].m.geometry.dispose(); L[k].m.dispose(); } grupo.remove(manchas.malla); manchas.suelta(); mat.dispose(); },
  };
}
