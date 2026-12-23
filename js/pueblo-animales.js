// Los perros, el burro y los coches del pueblo. Todos los de una clase se dibujan juntos; las patas, el rabo y la cabeza se
// mueven solos al andar. Aquí las medidas van en metros, con el morro hacia +z.
import * as THREE from './lib/three.min.js';
import { crearManchas } from './gente-lejos.js';

const PI = Math.PI;
// Junta piezas de colores en una sola malla. parte: 0 quieto · 1 pata · 2 rabo · 3 cabeza; eje: altura desde la que gira; fase: a qué tiempo va
function taller() {
  const P = [], Q = [], C = [], Z = [], I = [], m = new THREE.Matrix4(), e = new THREE.Euler(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), k = new THREE.Color(); let n = 0;
  const T = {
    pon(g, col, x, y, z, { sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0, parte = 0, fase = 0, eje = 0, ez = 0 } = {}) {
      g.applyMatrix4(m.compose(v.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), s.set(sx, sy, sz))); const p = g.attributes.position.array, o = g.attributes.normal.array, c = p.length / 3; k.set(col);
      for (let i = 0; i < c; i++) { P.push(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]); Q.push(o[i * 3], o[i * 3 + 1], o[i * 3 + 2]); C.push(k.r, k.g, k.b); Z.push(parte, fase, eje, ez); } if (g.index) for (const i of g.index.array) I.push(i + n); else for (let i = 0; i < c; i++) I.push(i + n); n += c; g.dispose(); return T;
    },
    bola: (r, col, x, y, z, o) => T.pon(new THREE.SphereGeometry(r, 12, 9), col, x, y, z, o), tubo: (a, b, h, col, x, y, z, o) => T.pon(new THREE.CylinderGeometry(a, b, h, 8), col, x, y, z, o),
    acaba() { const g = new THREE.BufferGeometry(); for (const [a, b, c] of [['position', P, 3], ['normal', Q, 3], ['color', C, 3], ['pz', Z, 4]]) g.setAttribute(a, new THREE.Float32BufferAttribute(b, c)); g.setIndex(I); return g; },
  };
  return T;
}
function perro() {
  const t = taller(), c = 0xA8713F, o = 0x6E4526, b = 0xEADFCB;
  t.bola(0.125, c, 0, 0.4, 0.12, { sz: 1.4, sy: 1.08, sx: 0.92 }).bola(0.116, c, 0, 0.405, -0.11, { sz: 1.85, sx: 0.9 }).bola(0.09, b, 0, 0.335, 0.15, { sz: 1.2, sx: 0.8 }).tubo(0.062, 0.09, 0.2, c, 0, 0.52, 0.235, { rx: 0.75 });
  const h = { parte: 3, eje: 0.5, ez: 0.2 }; t.bola(0.078, c, 0, 0.61, 0.315, { ...h, sz: 1.12 }).pon(new THREE.CylinderGeometry(0.03, 0.05, 0.12, 9), c, 0, 0.59, 0.405, { ...h, rx: PI / 2 }).bola(0.017, 0x201A18, 0, 0.602, 0.468, h).bola(0.033, b, 0, 0.575, 0.44, { ...h, sy: 0.62 });
  for (const s of [-1, 1]) { t.bola(0.036, o, s * 0.068, 0.61, 0.285, { ...h, sx: 0.35, sy: 1.6, rz: s * 0.25 }).bola(0.0105, 0x17120F, s * 0.037, 0.635, 0.377, h); for (const z of [1, -1]) { const p = { parte: 1, eje: 0.38, ez: z > 0 ? 0.17 : -0.2, fase: (s > 0) === (z > 0) ? 0 : 0.5 }, X = s * 0.062, Z = p.ez; t.bola(0.058, c, X, 0.33, Z, { ...p, sy: 1.5, sx: 0.7 }).tubo(0.034, 0.021, 0.28, c, X, 0.16, Z, p).bola(0.028, b, X, 0.022, Z + 0.014, { ...p, sy: 0.75, sz: 1.3 }); } }
  t.tubo(0.012, 0.024, 0.24, c, 0, 0.52, -0.36, { parte: 2, eje: 0.44, ez: -0.3, rx: -0.55 }).bola(0.016, b, 0, 0.625, -0.42, { parte: 2, eje: 0.44, ez: -0.3 }); return t.acaba();
}
function burro() {
  const t = taller(), c = 0x8E867B, o = 0x5B544C, b = 0xDED6C8, es = 0xB98B45, ro = 0x8E3B32;
  t.bola(0.27, c, 0, 0.92, 0.2, { sz: 1.25, sx: 0.9 }).bola(0.275, c, 0, 0.93, -0.22, { sz: 1.35, sx: 0.92 }).bola(0.2, b, 0, 0.79, 0, { sz: 2, sx: 0.95 }).tubo(0.1, 0.16, 0.48, c, 0, 1.2, 0.55, { rx: 0.62 });
  const h = { parte: 3, eje: 1.25, ez: 0.6 }; t.bola(0.12, c, 0, 1.42, 0.72, { ...h, sz: 1.2, sy: 1.1 }).tubo(0.066, 0.105, 0.3, c, 0, 1.32, 0.87, { ...h, rx: 2.15 }).bola(0.078, b, 0, 1.245, 0.985, { ...h, sy: 0.95 }).pon(new THREE.BoxGeometry(0.03, 0.42, 0.09), o, 0, 1.33, 0.55, { rx: 0.62 });
  for (const s of [-1, 1]) {
    t.bola(0.05, c, s * 0.075, 1.63, 0.66, { ...h, sx: 0.5, sy: 2.7, sz: 0.62, rz: s * -0.22 }).bola(0.016, 0x17120F, s * 0.092, 1.45, 0.8, h);
    for (const z of [1, -1]) { const p = { parte: 1, eje: 0.82, ez: z > 0 ? 0.33 : -0.4, fase: (s > 0) === (z > 0) ? 0 : 0.5 }, X = s * 0.14, Z = p.ez; t.bola(0.1, c, X, 0.72, Z, { ...p, sy: 1.7, sx: 0.8 }).tubo(0.05, 0.036, 0.5, c, X, 0.34, Z, p).tubo(0.05, 0.06, 0.1, o, X, 0.05, Z + 0.01, p); }
    t.pon(new THREE.CylinderGeometry(0.2, 0.16, 0.42, 14), es, s * 0.36, 0.86, -0.06, { sx: 0.78 }).pon(new THREE.TorusGeometry(0.19, 0.022, 6, 18), 0x8C6229, s * 0.36, 1.07, -0.06, { rx: PI / 2, sx: 0.8 }); for (let i = 0; i < 5; i++) t.bola(0.06, i % 2 ? 0xD98A2B : 0x7E9A3C, s * 0.36 + ((i % 3) - 1) * 0.08, 1.06, -0.06 + (i - 2) * 0.055);
  }
  t.pon(new THREE.CylinderGeometry(0.295, 0.295, 0.5, 18, 1, true, -1.45, 2.9), ro, 0, 0.945, -0.06, { rx: PI / 2, ry: PI, rz: 0 }); t.tubo(0.016, 0.026, 0.42, c, 0, 0.87, -0.63, { parte: 2, eje: 1.05, ez: -0.58, rx: 0.2 }).bola(0.036, o, 0, 0.64, -0.68, { parte: 2, eje: 1.05, ez: -0.58, sy: 2 }); return t.acaba();
}
// Un utilitario redondeado, de los de siempre. La carrocería es un perfil visto de lado, con los cantos matados
function coche(col) {
  const t = taller(), W = 1.42, cr = 0x2E3B42, ne = 0x1D1D1F, me = 0xC9CCCE;
  const perfil = (P, ancho, bis) => { const s = new THREE.Shape(); s.moveTo(P[0][0], P[0][1]); for (const p of P.slice(1)) if (p.length === 2) s.lineTo(p[0], p[1]); else s.quadraticCurveTo(p[0], p[1], p[2], p[3]); const g = new THREE.ExtrudeGeometry(s, { depth: ancho - bis * 2, bevelEnabled: true, bevelSize: bis, bevelThickness: bis, bevelSegments: 3, curveSegments: 6 }); g.translate(0, 0, -(ancho - bis * 2) / 2); g.rotateY(-PI / 2); g.deleteAttribute('uv'); return g; };
  t.pon(perfil([[-1.62, 0.36], [-1.72, 0.7], [-1.66, 0.88, -1.3, 0.93], [-0.7, 0.95], [0.62, 0.95], [1.4, 0.86], [1.7, 0.78, 1.7, 0.36]], W, 0.07), col, 0, 0, 0);
  t.pon(perfil([[-1.25, 0.9], [-0.98, 1.3, -0.62, 1.38], [0.1, 1.4], [0.42, 1.36, 0.92, 0.92]], W - 0.14, 0.09), cr, 0, 0, 0).pon(perfil([[-0.86, 1.34], [-0.62, 1.42], [0.1, 1.44], [0.36, 1.4, 0.44, 1.35]], W - 0.12, 0.05), col, 0, 0, 0);
  for (const s of [-1, 1]) { t.pon(new THREE.BoxGeometry(0.05, 0.46, 0.07), col, s * 0.645, 1.12, -0.28, { rz: s * 0.12 }).pon(new THREE.BoxGeometry(0.012, 0.03, 0.14), me, s * 0.715, 0.84, -0.12); for (const z of [1, -1]) t.pon(new THREE.CylinderGeometry(0.29, 0.29, 0.17, 20), ne, s * 0.62, 0.29, z * 1.06, { rz: PI / 2 }).pon(new THREE.CylinderGeometry(0.17, 0.17, 0.19, 16), me, s * 0.62, 0.29, z * 1.06, { rz: PI / 2 }); t.bola(0.105, 0xF6F1DC, s * 0.48, 0.7, 1.68, { sz: 0.45 }).bola(0.07, 0xA8201C, s * 0.52, 0.74, -1.76, { sz: 0.4 }); }
  for (const z of [1.76, -1.8]) t.pon(new THREE.CapsuleGeometry(0.045, 1.3, 4, 8), me, 0, 0.42, z, { rz: PI / 2 }); t.pon(new THREE.BoxGeometry(0.42, 0.1, 0.01), 0xF4F4F0, 0, 0.53, 1.775).pon(new THREE.BoxGeometry(0.42, 0.1, 0.01), 0xF4F4F0, 0, 0.55, -1.81).pon(new THREE.BoxGeometry(1.2, 0.3, 2.9), 0x151516, 0, 0.32, 0); return t.acaba();
}

const VERT = /* glsl */`
attribute vec4 pz; attribute vec3 iMov;`;
const GIRA = /* glsl */`
	float parte = pz.x, an = 0.0, la = 0.0; if ( parte > 0.5 && parte < 1.5 ) an = sin( ( iMov.x + pz.y ) * 6.2831853 ) * 0.42 * iMov.y; else if ( parte > 1.5 && parte < 2.5 ) la = sin( iMov.z * 9.0 ) * 0.5; else if ( parte > 2.5 ) { an = sin( iMov.x * 12.566 ) * 0.05 * iMov.y + sin( iMov.z * 0.7 ) * 0.08; la = sin( iMov.z * 0.45 ) * 0.35 * ( 1.0 - iMov.y ); }
	float cs = cos( an ), sn = sin( an ), cl = cos( la ), sl = sin( la ); objectNormal.yz = vec2( objectNormal.y * cs - objectNormal.z * sn, objectNormal.y * sn + objectNormal.z * cs ); objectNormal.xz = vec2( objectNormal.x * cl + objectNormal.z * sl, objectNormal.z * cl - objectNormal.x * sl );`;
const MUEVE = /* glsl */`
	transformed.yz -= pz.zw * step( 0.5, parte ); transformed.yz = vec2( transformed.y * cs - transformed.z * sn, transformed.y * sn + transformed.z * cs ); transformed.xz = vec2( transformed.x * cl + transformed.z * sl, transformed.z * cl - transformed.x * sl ); transformed.yz += pz.zw * step( 0.5, parte );`;

const SOMBRA = { perro: [0.24, 0.5], burro: [0.5, 1.1], coche: [1.02, 2.15] };
export const CLASES = ['perro', 'burro', 'coche', 'coche', 'coche'], COLORES = [0xB5402F, 0x5C7FA6, 0xE9E3D3];
// Un lote por clase. grupo: dónde se cuelgan (en metros) · tope: cuántos de cada
export function crearAnimales(grupo, tope = 12) {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true }); mat.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + VERT).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>' + GIRA).replace('#include <begin_vertex>', '#include <begin_vertex>' + MUEVE); }; mat.customProgramCacheKey = () => 'animales';
  const L = CLASES.map((c, i) => { const g = c === 'perro' ? perro() : c === 'burro' ? burro() : coche(COLORES[i - 2]), a = new THREE.InstancedBufferAttribute(new Float32Array(tope * 3), 3), m = new THREE.InstancedMesh(g, mat, tope); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iMov', a); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.receiveShadow = true; m.count = 0; grupo.add(m); return { m, a, n: 0 }; });
  const manchas = crearManchas(tope * L.length); let viva = false; grupo.add(manchas.malla); const M = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  return {
    empieza() { for (const l of L) l.n = 0; manchas.empieza(); }, sombra(si) { viva = si; for (const l of L) l.m.castShadow = si; }, // si no la hace la luz, una mancha en el suelo
    pon(k, x, y, z, rumbo, fase, anda, t, e = 1) { const l = L[k]; if (l.n >= tope) return; l.m.setMatrixAt(l.n, M.compose(p.set(x, y, z), q.setFromAxisAngle(Y, rumbo), s.setScalar(e))); l.a.array[l.n * 3] = fase; l.a.array[l.n * 3 + 1] = anda; l.a.array[l.n * 3 + 2] = t; l.n++; if (!viva) manchas.pon(x, y, z, SOMBRA[CLASES[k]][0] * e, SOMBRA[CLASES[k]][1] * e, rumbo); },
    acaba() { for (const l of L) { l.m.count = l.n; l.m.visible = l.n > 0; l.m.instanceMatrix.needsUpdate = l.a.needsUpdate = true; } manchas.acaba(); },
    suelta() { for (const l of L) { l.m.geometry.dispose(); l.m.dispose(); } manchas.suelta(); mat.dispose(); },
  };
}
