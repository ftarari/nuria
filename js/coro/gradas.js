// Los del coro que cantan en las gradas. Son muchos y apenas se mueven, así que no van como los demás vecinos: cada plantilla (js/coro/elenco.js) se
// viste una vez, se deja ya en su postura y se repite en varios sitios con una sola orden de dibujo. De lejos, o mientras se visten, los pone gente.js
// como los muñecos de siempre.
import * as THREE from '../lib/three.min.js';
import { crearPersona } from '../gente-vida.js';
import { deLejos } from '../gente-fichas.js';
import { libra } from '../gente-lejos.js';
import { cabeza, ponTocado } from './adornos.js';

const U = 10, M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler();

// Deja una figura en su postura, sin huesos: { geos (tres niveles), alto, cab: la matriz de lo que lleve en la cabeza, suelta() }
function quieta(q, fig, g) {
  const p = crearPersona(q.v.f, { quieta: q.v.quieta, semilla: (q.n % 97) / 97 }); p.encarna(fig, g); p.mira = [0, -0.06]; p.dibuja();
  const D = fig.malla.skeleton.boneMatrices, n = g.pos.length / 3, pos = new Float32Array(n * 3), nor = new Int8Array(n * 4), W = g.sw, J = g.si;
  for (let i = 0; i < n; i++) {
    const x = g.pos[i * 3], y = g.pos[i * 3 + 1], z = g.pos[i * 3 + 2], a = g.nor[i * 4], b = g.nor[i * 4 + 1], c = g.nor[i * 4 + 2]; let X = 0, Y = 0, Z = 0, A = 0, B = 0, C = 0;
    for (let k = 0; k < 4; k++) { const w = W[i * 4 + k] / 255; if (!w) continue; const o = J[i * 4 + k] * 16; X += w * (D[o] * x + D[o + 4] * y + D[o + 8] * z + D[o + 12]); Y += w * (D[o + 1] * x + D[o + 5] * y + D[o + 9] * z + D[o + 13]); Z += w * (D[o + 2] * x + D[o + 6] * y + D[o + 10] * z + D[o + 14]); A += w * (D[o] * a + D[o + 4] * b + D[o + 8] * c); B += w * (D[o + 1] * a + D[o + 5] * b + D[o + 9] * c); C += w * (D[o + 2] * a + D[o + 6] * b + D[o + 10] * c); }
    pos[i * 3] = X; pos[i * 3 + 1] = Y; pos[i * 3 + 2] = Z; nor[i * 4] = A; nor[i * 4 + 1] = B; nor[i * 4 + 2] = C;
  }
  const at = new THREE.BufferAttribute(pos, 3), an = new THREE.BufferAttribute(nor, 4, true); for (const h of fig.geos) { h.setAttribute('position', at); h.setAttribute('normal', an); h.deleteAttribute('skinIndex'); h.deleteAttribute('skinWeight'); }
  return { geos: fig.geos, cab: ponTocado(new THREE.Matrix4(), p, cabeza(g)), suelta: () => fig.dispose() };
}

// mat: el de los edificios, para los gorros · gorros(tocado, lado): su forma
export function crearGradas({ mat, gorros }) {
  const grupo = new THREE.Group(); let L = [], T = null, de = null, hechas = null, V = [], vivo = true, vez = 0, fina = 2, sombra = false;
  const quita = () => { for (const v of V) { grupo.remove(v.m); v.m.dispose(); if (v.c) { grupo.remove(v.c); v.c.dispose(); } } V = []; };
  const suelta = () => { quita(); if (hechas) for (const h of hechas) if (h) h.suelta(); hechas = null; };
  function coloca() {
    quita(); hechas.forEach((h, t) => {
      const suyos = L.filter((q) => q.t === t); if (!h || !suyos.length) return; const m = new THREE.InstancedMesh(h.geos[fina], de.mat, suyos.length); let c = null; const con = suyos.filter((q) => q.o); if (con.length) { c = new THREE.InstancedMesh(gorros(con[0].o, t % 2 ? 1 : -1), mat, con.length); grupo.add(c); }
      m.castShadow = sombra; m.receiveShadow = true; grupo.add(m); V.push({ m, c, h, suyos });
    }); mece(0, 0); for (const v of V) for (const k of [v.m, v.c]) if (k) k.computeBoundingSphere();
  }
  // canta: si se mecen o solo están · f: por dónde va el compás · t: el reloj
  function mece(f, t, canta = false) {
    for (const v of V) { let n = 0; v.suyos.forEach((q, i) => { const d = canta ? Math.sin(Math.PI * f + q.x * 15) * 0.02 : Math.sin(t * 0.6 + q.x * 90) * 0.006; E.set(0, q.a + d * 1.6, d); M.compose(P.set(q.x, q.y, q.z), Q.setFromEuler(E), S.setScalar(q.s / U)); v.m.setMatrixAt(i, M); if (q.o) v.c.setMatrixAt(n++, M2.multiplyMatrices(M, v.h.cab)); }); v.m.instanceMatrix.needsUpdate = true; if (v.c) v.c.instanceMatrix.needsUpdate = true; }
  }
  return {
    grupo, get listas() { return !!hechas && V.length > 0; }, get cuantas() { return L.length; },
    pon(gradas, plantillas) { L = gradas; T = plantillas; if (hechas) coloca(); },
    // Los muñecos con los que se ven de lejos, en metros y en su sitio: C, dónde está el coro
    munecos(C) { const s = Math.sin(C.a), c = Math.cos(C.a), color = T.map((p) => libra(deLejos(p.v.f))); return L.map((q) => ({ x: (C.x + q.x * c + q.z * s) * U, y: (C.y + q.y) * U, z: (C.z - q.x * s + q.z * c) * U, rumbo: C.a + q.a, alto: (T[q.t].hombre ? 1.74 : 1.62) * q.s, color: color[q.t] })); },
    // Viste a las plantillas con el mismo material que los demás vecinos. o: { taller, mat }, de gente.js
    async viste(o, nivel, conSombra, avisa) {
      const f = nivel >= 5 ? 1 : 2; if (de && de.taller === o.taller) { if (de.mat !== o.mat) { de = o; for (const v of V) v.m.material = o.mat; } if (hechas && (f !== fina || conSombra !== sombra)) { fina = f; sombra = conSombra; coloca(); } return; }
      de = o; fina = f; sombra = conSombra; const yo = ++vez; suelta(); const H = [];
      for (const [t, q] of T.entries()) { if (!L.some((x) => x.t === t)) { H.push(null); continue; } let h = null; for (let i = 0; i < 2 && !h; i++) try { const { fig, g } = await o.taller.figura(q.v.f, o.mat); h = quieta(q, fig, g); } catch (e) { await new Promise((r) => setTimeout(r, 3000)); } if (!vivo || yo !== vez) { for (const x of H) if (x) x.suelta(); if (h) h.suelta(); return; } H.push(h); }
      hechas = H; coloca(); avisa();
    },
    mece, suelta() { vivo = false; suelta(); },
  };
}
