// Lo que lleva en la mano la gente de una procesión: cirios, cruz, faroles, ciriales, instrumentos… Todos los de una clase se dibujan de una vez, y las
// llamas de todos también. Lo usan js/pueblo-semana.js y js/pueblo-coronacion.js; cómo ponen los brazos está en LLEVA, en js/gente-fiestas.js.
import * as THREE from './lib/three.min.js';
import { Builder } from './pueblo-modelos.js';
import { crearLlamas } from './pueblo-luces.js';

const PI = Math.PI, NO = { noao: true };
// En unidades del pueblo, con el origen a los pies de quien lo lleva y mirando a +Z
const ORO = 0xC79A35, ORO2 = 0xE6C25E, PLATA = 0xC4C9CE, MADERA = 0x4A2D1C, AZUL = 0x24488F, BLANCO = 0xF6F2E8;
export const UTILES = {
  cruz(b) { b.cbox(0.009, 0.2, 0.007, 0, 0.165, 0.034, MADERA, NO); b.cbox(0.098, 0.009, 0.007, 0, 0.226, 0.034, MADERA, NO); for (const [x, y] of [[0, 0.268], [0.051, 0.226], [-0.051, 0.226], [0, 0.063]]) b.ico(0.0075, x, y, 0.034, PLATA, NO); b.cyl(0.012, 0.012, 0.004, 10, 0, 0.226, 0.036, PLATA, { noao: true, rx: PI / 2, center: true }); },
  farol(b) { b.cyl(0.0016, 0.0016, 0.16, 6, 0, 0.05, 0.034, PLATA, NO); b.cyl(0.011, 0.006, 0.005, 6, 0, 0.208, 0.034, PLATA, NO); b.cyl(0.0125, 0.01, 0.026, 6, 0, 0.213, 0.034, 0xF3DFAE, NO); for (let k = 0; k < 6; k++) { const a = (k / 6) * PI * 2; b.cbox(0.0012, 0.027, 0.0012, Math.sin(a) * 0.0114, 0.226, 0.034 + Math.cos(a) * 0.0114, PLATA, NO); } b.cyl(0.003, 0.015, 0.009, 6, 0, 0.239, 0.034, PLATA, NO); b.ico(0.003, 0, 0.251, 0.034, PLATA, NO); },
  cirial(b) { b.cyl(0.0014, 0.0016, 0.18, 6, 0, 0.045, 0.034, PLATA, NO); for (const y of [0.1, 0.16, 0.2]) b.sph(0.0042, 7, 5, 0, y, 0.034, PLATA, NO); b.cyl(0.0068, 0.003, 0.012, 8, 0, 0.222, 0.034, PLATA, NO); b.cyl(0.0024, 0.0026, 0.04, 6, 0, 0.234, 0.034, 0xF1E4C4, NO); },
  corneta(b) { const c = 0xE0B64C, o = { noao: true, rx: PI / 2 - 0.12, center: true }; b.cyl(0.0007, 0.0007, 0.03, 5, 0, 0.1545, 0.029, c, o); b.cyl(0.0007, 0.0007, 0.02, 5, 0, 0.15, 0.03, c, o); b.cyl(0.0046, 0.0018, 0.006, 10, 0, 0.1522, 0.05, c, { ...o, open: 1 }); b.cyl(0.0018, 0.0008, 0.008, 8, 0, 0.1530, 0.043, c, o); for (const z of [0.028, 0.031, 0.034]) b.cyl(0.0007, 0.0007, 0.007, 5, 0, 0.149, z, 0xC79A35, NO); },
  tambor(b) { b.cyl(0.0205, 0.0205, 0.022, 14, -0.003, 0.082, 0.034, 0x25315A, { noao: true, rx: 0.2 }); for (const y of [0.0815, 0.1035]) b.cyl(0.0215, 0.0215, 0.003, 14, -0.003, y, 0.034 + (y - 0.08) * 0.2, 0xE0B64C, { noao: true, rx: 0.2 }); b.cyl(0.0195, 0.0195, 0.0006, 14, -0.003, 0.107, 0.0386, 0xF1ECDF, { noao: true, rx: 0.2 }); },
  palma(b) { b.push(-0.026, 0.092, 0.016); const q = new THREE.Matrix4().makeRotationX(0.3); b.m.multiply(q); b.cyl(0.0008, 0.0014, 0.16, 5, 0, 0, 0, 0xD6C06C, NO); for (let k = 0; k < 13; k++) { const t = k / 13; for (const s of [-1, 1]) b.cbox(0.0011, 0.036 * (1 - t * 0.55), 0.0004, s * 0.0065 * (1 - t * 0.6), 0.05 + t * 0.105, 0, k % 2 ? 0xEADB95 : 0xDCC876, { noao: true, rz: s * -0.42 }); } b.pop(); },
  // Los de la coronación
  vara(b) { b.cyl(0.0015, 0.0015, 0.15, 7, 0, 0.004, 0.034, PLATA, NO); for (const y of [0.05, 0.1, 0.13]) b.sph(0.0028, 8, 6, 0, y, 0.034, ORO2, NO); b.cyl(0.0085, 0.0085, 0.0022, 16, 0, 0.163, 0.034, ORO, { noao: true, rx: PI / 2, center: true }); b.cbox(0.0018, 0.012, 0.0032, 0, 0.163, 0.034, ORO2, NO); b.cbox(0.009, 0.0018, 0.0032, 0, 0.165, 0.034, ORO2, NO); b.cyl(0.0012, 0.0024, 0.006, 8, 0, 0.153, 0.034, ORO, NO); },
  // El estandarte de la hermandad: terciopelo azul, con su fleco y la corona bordada
  estandarte(b) {
    b.cyl(0.0014, 0.0015, 0.262, 7, 0, 0.012, 0.034, PLATA, NO); b.cyl(0.0012, 0.0012, 0.074, 6, 0, 0.262, 0.034, PLATA, { noao: true, rz: PI / 2, center: true }); for (const s of [-1, 1]) b.sph(0.003, 8, 6, s * 0.038, 0.262, 0.034, ORO2, NO); b.cbox(0.0022, 0.018, 0.0022, 0, 0.284, 0.034, ORO2, NO); b.cbox(0.011, 0.0022, 0.0022, 0, 0.286, 0.034, ORO2, NO);
    const P = [], W = 0.034, z = (u, t) => 0.037 + Math.sin(u * 5) * 0.0012 * t; for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const u0 = i / 3 - 1, u1 = (i + 1) / 3 - 1, baja = (u) => 0.082 + (1 - Math.abs(u)) * 0.018, y = (u, t) => 0.261 - baja(u) * t, t0 = j / 4, t1 = (j + 1) / 4; P.push([[u0 * W, y(u0, t0), z(u0, t0)], [u1 * W, y(u1, t0), z(u1, t0)], [u1 * W, y(u1, t1), z(u1, t1)], [u0 * W, y(u0, t1), z(u0, t1)], i === 0 || i === 5 || j === 3]); }
    for (const [p, q, r, s, borde] of P) for (const l of [-1, 1]) b.quad(p, q, r, s, borde && l > 0 ? 0x2F5AA8 : AZUL, [0, 0.2, 0.037 - l], NO);
    for (let i = 0; i < 13; i++) { const u = i / 6 - 1, y = 0.261 - 0.082 - (1 - Math.abs(u)) * 0.018; b.cbox(0.0024, 0.007, 0.0014, u * W, y - 0.003, 0.0375, i % 2 ? ORO : ORO2, NO); } for (const s of [-1, 1]) b.cbox(0.0018, 0.084, 0.0014, s * W, 0.219, 0.0378, ORO, NO);
    // La corona y, debajo, la M de María
    const yc = 0.236; b.cbox(0.02, 0.003, 0.001, 0, yc - 0.006, 0.0392, ORO2, NO); for (let k = -2; k <= 2; k++) { b.cbox(0.0014, 0.011 - Math.abs(k) * 0.0016, 0.001, k * 0.0042, yc, 0.0392, ORO2, { noao: true, rz: -k * 0.12 }); b.ico(0.0014, k * 0.0047, yc + 0.007 - Math.abs(k) * 0.0014, 0.0395, ORO2, NO); }
    const ym = 0.205; for (const [x, rz, l] of [[-0.0125, 0, 0.024], [0.0125, 0, 0.024], [-0.0062, 0.46, 0.0265], [0.0062, -0.46, 0.0265]]) b.cbox(0.0026, l, 0.001, x, ym, 0.0392, ORO2, { noao: true, rz }); for (const s of [-1, 1]) b.cbox(0.007, 0.0018, 0.001, s * 0.0125, ym - 0.0125, 0.0392, ORO2, NO);
  },
  // El incensario cuelga de las manos, y su origen está en ellas, para que se balancee
  incensario(b) { for (const s of [-1, 0, 1]) { const l = 0.058; b.cbox(0.0006, l, 0.0006, s * 0.0024, -l / 2 - 0.002, s ? 0 : 0.0024, PLATA, { noao: true, rz: s * 0.045 }); } b.sph(0.0085, 14, 8, 0, -0.066, 0, PLATA, { noao: true, sy: 0.72 }); b.cyl(0.0088, 0.0088, 0.0014, 14, 0, -0.0656, 0, ORO2, NO); b.cone(0.0066, 0.009, 12, 0, -0.0615, 0, PLATA, NO); b.ico(0.0015, 0, -0.052, 0, ORO2, NO); b.cyl(0.0048, 0.0024, 0.004, 10, 0, -0.0745, 0, PLATA, NO); },
  clarinete(b) { const o = { noao: true, rx: -0.72, center: true }; b.cyl(0.0012, 0.0014, 0.052, 8, 0, 0.128, 0.032, 0x1C1A1E, o); b.cyl(0.0014, 0.0034, 0.007, 10, 0, 0.1055, 0.0522, 0x1C1A1E, o); for (let k = 0; k < 5; k++) b.cbox(0.0036, 0.0008, 0.0014, 0, 0.138 - k * 0.0058, 0.0252 + k * 0.0051, PLATA, { noao: true, rx: -0.72 }); },
  tuba(b) { const c = 0xE0B64C, c2 = 0xC79A35; b.cyl(0.0125, 0.0035, 0.034, 16, 0.013, 0.147, 0.03, c, { noao: true, open: 1 }); b.cyl(0.0128, 0.0125, 0.0014, 16, 0.013, 0.181, 0.03, ORO2, { noao: true, open: 1 }); b.cyl(0.0036, 0.0046, 0.05, 12, 0.013, 0.098, 0.03, c, NO); b.geo(new THREE.TorusGeometry(0.0125, 0.0042, 8, 18, PI), c2, new THREE.Matrix4().makeRotationZ(PI).setPosition(0.0005, 0.1, 0.03), NO); b.cyl(0.003, 0.004, 0.034, 10, -0.012, 0.1, 0.03, c, NO); for (let k = 0; k < 3; k++) b.cyl(0.0024, 0.0024, 0.022, 8, 0.0005 + (k - 1) * 0.0052, 0.106, 0.034, PLATA, NO); b.cyl(0.0008, 0.0011, 0.026, 6, -0.006, 0.146, 0.0265, c, { noao: true, rz: -0.9, center: true }); },
  // El bombo, delante del pecho
  bombo(b) { b.cyl(0.0265, 0.0265, 0.02, 20, 0, 0.105, 0.04, 0x25315A, { noao: true, rz: PI / 2, center: true }); for (const s of [-1, 1]) { b.cyl(0.0275, 0.0275, 0.0028, 20, s * 0.0095, 0.105, 0.04, ORO, { noao: true, rz: PI / 2, center: true }); b.cyl(0.0255, 0.0255, 0.0008, 20, s * 0.0114, 0.105, 0.04, 0xF1ECDF, { noao: true, rz: PI / 2, center: true }); } },
  // Una cestilla de pétalos
  cesta(b) { b.cyl(0.013, 0.0095, 0.012, 12, 0, 0.082, 0.032, 0xD8B37A, NO); b.cyl(0.0136, 0.0136, 0.002, 12, 0, 0.0935, 0.032, 0xF6F2E8, NO); b.geo(new THREE.TorusGeometry(0.0125, 0.0009, 6, 16, PI), 0xC79A5E, new THREE.Matrix4().setPosition(0, 0.0945, 0.032), NO); for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 0.0025 * Math.sqrt(i) * 1.1; b.ico(0.0028, Math.sin(a) * r, 0.0965, 0.032 + Math.cos(a) * r, [0xF7D9DC, 0xFBF8F0, 0xF2B8C0, 0xFBF1CF][i % 4], { noao: true, sy: 0.5 }); } },
  // La carpeta de las partituras, abierta
  carpeta(b) { b.push(0, 0.116, 0.034); b.m.multiply(new THREE.Matrix4().makeRotationX(-0.75)); for (const s of [-1, 1]) { b.cbox(0.0165, 0.0008, 0.021, s * 0.0083, -s * s * 0.0002, 0, AZUL, { noao: true, rz: s * 0.16 }); b.cbox(0.015, 0.0006, 0.019, s * 0.0083, 0.001, 0, BLANCO, { noao: true, rz: s * 0.16 }); } b.pop(); },
};
const FUEGO = { farol: [0, 0.224, 0.034, 1.6], cirial: [0, 0.2775, 0.034, 1] };
// El cirio: de dónde sale y hacia dónde apunta, y de largo, 1,15 m
const CIRIO = { p: [-0.0235, 0.09, 0.0135], d: new THREE.Vector3(-0.13, 0.86, 0.42).normalize(), l: 0.115 };

const CERO = new THREE.Matrix4().makeScale(0, 0, 0), UNO = new THREE.Vector3(1, 1, 1), Y = new THREE.Vector3(0, 1, 0), ESPEJO = new THREE.Vector3(-1, 1, 1);
const DE = [1, -1].map((l) => ({ p: new THREE.Vector3(CIRIO.p[0] * l, CIRIO.p[1], CIRIO.p[2]), q: new THREE.Quaternion().setFromUnitVectors(Y, new THREE.Vector3(CIRIO.d.x * l, CIRIO.d.y, CIRIO.d.z)) })); // cada fila lo lleva por fuera

// grupo: de dónde cuelga · mat: el material de los edificios
export function crearUtiles({ grupo, mat }) {
  const cirioG = new THREE.CylinderGeometry(0.0017, 0.0019, CIRIO.l, 7, 1).translate(0, CIRIO.l / 2, 0), cirioM = new THREE.MeshLambertMaterial(), geos = {}, M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), E = new THREE.Vector3(1, 1, 1); let utiles = {}, cirios = null, llamas = null, cal = null;
  return {
    // gente: los que lo llevan en util, con color, si es un cirio, y q.x: a qué lado de la fila van
    reparte(gente) {
      for (const k in utiles) { grupo.remove(utiles[k]); utiles[k].dispose(); } utiles = {}; if (cirios) { grupo.remove(cirios); cirios.dispose(); cirios = null; } if (llamas) { grupo.remove(llamas.malla); llamas.suelta(); llamas = null; } const C = {}; for (const q of gente) if (q.util) { q.num = C[q.util] || 0; C[q.util] = q.num + 1; }
      for (const k in C) { if (k === 'cirio') { cirios = new THREE.InstancedMesh(cirioG, cirioM, C[k]); const c = new THREE.Color(); for (const q of gente) if (q.util === 'cirio') cirios.setColorAt(q.num, c.set(q.color)); cirios.frustumCulled = false; grupo.add(cirios); continue; } if (!geos[k]) { const q = new Builder(142, 0); q.liso = true; UTILES[k](q); geos[k] = q.build().geo; } utiles[k] = new THREE.InstancedMesh(geos[k], mat, C[k]); utiles[k].frustumCulled = false; grupo.add(utiles[k]); }
      llamas = crearLlamas(gente.length + 1); if (cal) for (const k of ['uE', 'uPx', 'uT']) llamas.u[k].value = cal[k].value; if (cal) llamas.u.uLejos.value.copy(cal.uLejos.value); grupo.add(llamas.malla);
    },
    empieza() { if (llamas) llamas.empieza(); }, acaba() { if (!llamas) return; llamas.acaba(); if (cirios) cirios.instanceMatrix.needsUpdate = true; for (const k in utiles) utiles[k].instanceMatrix.needsUpdate = true; },
    // Se lo pone en la mano a q, que está ahí mirando a g y mide alto. guardado: no se ve · mece: cuánto se balancea lo que cuelga
    empuna(q, x, y, z, g, alto, guardado, mece = 0) {
      const m = q.util === 'cirio' ? cirios : utiles[q.util], lado = (q.q || q).x; if (!m) return; if (guardado) { m.setMatrixAt(q.num, CERO); return; } const e = alto / 1.7; M.compose(P.set(x, y, z), Q.setFromAxisAngle(Y, g), E.setScalar(e));
      if (q.util === 'cirio') { const o = DE[lado > 0 ? 1 : 0]; M2.compose(o.p, o.q, UNO); M2.premultiply(M); m.setMatrixAt(q.num, M2); P.set(0, CIRIO.l + 0.003, 0).applyMatrix4(M2); llamas.pon(P.x, P.y, P.z, 1); return; }
      if (q.util === 'palma' && lado > 0) M.scale(ESPEJO); if (q.util === 'incensario') M.multiply(M2.makeRotationX(mece).setPosition(0, 0.108, 0.037)); m.setMatrixAt(q.num, M); const f = FUEGO[q.util]; if (f) { P.set(f[0], f[1], f[2]).applyMatrix4(M); llamas.pon(P.x, P.y, P.z, f[3]); }
    },
    luz(u) { cal = u; if (llamas) { llamas.u.uE.value = u.uE.value; llamas.u.uLejos.value.copy(u.uLejos.value); } }, brilla(u) { if (llamas) { llamas.u.uT.value = u.uT.value; llamas.u.uPx.value = u.uPx.value; } },
    suelta() { for (const k in utiles) utiles[k].dispose(); for (const k in geos) geos[k].dispose(); if (cirios) cirios.dispose(); cirioG.dispose(); cirioM.dispose(); if (llamas) llamas.suelta(); },
  };
}
