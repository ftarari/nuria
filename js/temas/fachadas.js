// Lo que anuncian por fuera los cines, el teatro y el museo del pueblo: carteles, colgaduras y rótulos, y la pantalla del cine de verano, que proyecta de noche.
// Todo va en unidades del modelo de cada edificio (0,1 = 1 m) y se coloca con su matriz.
import * as THREE from '../lib/three.min.js';
import { CINE } from '../pueblo-modelos4.js';
import { C } from '../content.js';
import { carga } from '../laminas.js';
import { hoy } from './programa.js';
import { cartelPeli, cartelFuncion, colgadura, cartelExpo, banderola, rotulo } from './carteles.js';
import { crearProyector, fotoPeli, titulo, carton, W as PW, H as PH } from './proyector.js';

const PI = Math.PI;
// Qué lleva cada edificio: [qué pinta, x, y, z del centro, hacia dónde mira, ancho, alto, cuál]
const SITIO = {
  cine: [...CINE.carteles.map((c, i) => ['peli', c.x + Math.sin(c.ry) * 0.023, c.y, c.z + Math.cos(c.ry) * 0.023, c.ry, c.w, c.h, i]), ['letrero', CINE.letrero.x, CINE.letrero.y, CINE.letrero.z + 0.022, 0, CINE.letrero.w, CINE.letrero.h, 0]],
  cineverano: [[-0.5, 0], [-0.76, 1], [0.5, 2], [0.76, 3]].map(([x, i]) => ['verano', x, 0.172, 0.9525, 0, 0.17, 0.255, i]),
  teatro: [...[-0.185, 0.185].map((x) => ['tela', x, 0.64, 0.4245, 0, 0.115, 0.27, 0]), ['funcion', -0.185, 0.205, 0.4135, 0, 0.14, 0.21, 0], ['funcion', 0.185, 0.205, 0.4135, 0, 0.14, 0.21, 1]],
  museo: [['expo', -0.56, 0.25, 0.4335, 0, 0.16, 0.22, 0], ['expo', 0.56, 0.25, 0.4335, 0, 0.16, 0.22, 1], ['bandera', -0.313, 0.37, 0.1535, 0, 0.096, 0.36, 0], ['bandera', 0.313, 0.37, 0.1535, 0, 0.096, 0.36, 1]],
};
const PX = 1000; // puntos por unidad

// Los carteles de un edificio, en un solo dibujo
function crearPanel(b, avisa) {
  const L = SITIO[b], ancho = 1024; let x = 0, y = 0, fila = 0; const S = L.map((l) => { const e = l[0] === 'letrero' ? 1.1 : 1, w = Math.round(l[5] * PX * e), h = Math.round(l[6] * PX * e); if (x + w > ancho) { x = 0; y += fila + 4; fila = 0; } const s = [x, y, w, h]; x += w + 4; fila = Math.max(fila, h); return s; }), alto = [256, 512, 1024].find((q) => q >= y + fila) || 1024;
  const c = document.createElement('canvas'); c.width = ancho; c.height = alto; const g = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const P = [], N = [], T = [], I = []; L.forEach(([, cx, cy, cz, ry, w, h], i) => { const n = P.length / 3, co = Math.cos(ry), si = Math.sin(ry), [u, v, a, d] = S[i]; for (const [q, r] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(cx + (q * w * co) / 2, cy + (r * h) / 2, cz - (q * w * si) / 2); N.push(si, 0, co); T.push((u + (q > 0 ? a - 0.5 : 0.5)) / ancho, 1 - (v + (r > 0 ? 0.5 : d - 0.5)) / alto); } I.push(n, n + 1, n + 2, n, n + 2, n + 3); });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); geo.setIndex(I);
  const mat = new THREE.MeshLambertMaterial({ map: tex, emissive: 0xFFFFFF, emissiveMap: tex, emissiveIntensity: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); let clave = '', vivo = true;
  const pinta = (i, f) => { const [u, v, w, h] = S[i]; g.save(); g.beginPath(); g.rect(u, v, w, h); g.clip(); g.translate(u, v); f(g, w, h); g.restore(); tex.needsUpdate = true; avisa(); };
  function pon() {
    const que = { cine: 'peli', cineverano: 'verano', teatro: 'funcion', museo: 'expo' }[b], k = [0, 1, 2, 3].map((i) => hoy(que, i).id).join(); if (k === clave) return; clave = k; const sigue = () => vivo && clave === k;
    L.forEach(([tipo, , , , , , , n], i) => {
      if (tipo === 'letrero') pinta(i, (q, w, h) => rotulo(q, w, h, `HOY · ${hoy('peli').titulo.toUpperCase()}`)); else if (tipo === 'peli' || tipo === 'verano') { const p = hoy(tipo, n); pinta(i, (q, w, h) => cartelPeli(q, w, h, p, null, n)); fotoPeli(p).then((im) => { if (im && sigue()) pinta(i, (q, w, h) => cartelPeli(q, w, h, p, im, n)); }); }
      else if (tipo === 'tela') pinta(i, (q, w, h) => colgadura(q, w, h, hoy('funcion'))); else if (tipo === 'funcion') pinta(i, (q, w, h) => cartelFuncion(q, w, h, hoy('funcion', n))); else { const e = hoy('expo'), f = tipo === 'expo' ? cartelExpo : banderola, it = C.byId(e.cuadros[tipo === 'expo' ? n : n + 2].id); pinta(i, (q, w, h) => f(q, w, h, e, null)); if (it) carga([it.img, it.orig]).then((im) => { if (sigue()) pinta(i, (q, w, h) => f(q, w, h, e, im)); }).catch(() => {}); }
    });
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (vivo) { clave = ''; pon(); } });
  return { geo, mat, pon, suelta() { vivo = false; geo.dispose(); mat.dispose(); tex.dispose(); } };
}

// La pantalla del cine de verano: de día anuncia lo de la noche, y de noche lo proyecta
const PANT = { w: 1.23, h: 0.73, x: 0, y: 0.6, z: -0.8205 };
function crearPantalla(quieto, avisa) {
  const c = document.createElement('canvas'); c.width = PW; c.height = PH; const g = c.getContext('2d'), fija = new THREE.CanvasTexture(c); fija.colorSpace = THREE.SRGBColorSpace; const alto = 0.71, ancho = (alto * PW) / PH;
  const G = new THREE.Group(), tela = new THREE.Mesh(new THREE.PlaneGeometry(PANT.w, PANT.h), new THREE.MeshLambertMaterial({ color: 0xF4F1EA })), mat = new THREE.MeshBasicMaterial({ map: fija, toneMapped: false }), film = new THREE.Mesh(new THREE.PlaneGeometry(ancho, alto), mat); tela.position.set(PANT.x, PANT.y, PANT.z); film.position.set(PANT.x, PANT.y, PANT.z + 0.0025); for (const m of [tela.material, mat]) { m.polygonOffset = true; m.polygonOffsetFactor = m === mat ? -3 : -1; m.polygonOffsetUnits = -2; }
  // El haz del proyector, que se ve de noche
  const O = [0, 0.62, 0.86], E = [[-ancho / 2, PANT.y - alto / 2], [ancho / 2, PANT.y - alto / 2], [ancho / 2, PANT.y + alto / 2], [-ancho / 2, PANT.y + alto / 2]].map(([x, y]) => [x, y, PANT.z + 0.01]), P = [], K = []; for (let i = 0; i < 4; i++) { P.push(...O, ...E[i], ...E[(i + 1) % 4]); K.push(0.009, 0.0085, 0.0075, 0, 0, 0, 0, 0, 0); } const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); hg.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); const haz = new THREE.Mesh(hg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); haz.visible = false; haz.renderOrder = 6;
  G.add(tela, film, haz); G.matrixAutoUpdate = false; let P0 = null, noche = false, id = '', luz = 1; const ojo = new THREE.Vector3();
  const anuncia = () => { const p = hoy('verano'); g.setTransform(1, 0, 0, 1, 0, 0); carton(g, p.propia ? titulo(p) : [['Esta noche', 104, 26, 500], [p.titulo, 172, 42, 700], [`de ${p.de}`, 226, 19, 500], [String(p.anyo), 260, 19, 500]]); fija.needsUpdate = true; };
  const para = () => { if (P0) { P0.suelta(); P0 = null; } mat.map = fija; };
  return {
    G, pon(r) { G.matrix.copy(r.m); G.matrixWorldNeedsUpdate = true; const p = hoy('verano'); if (p.id !== id) { id = p.id; anuncia(); if (P0) P0.pon(p); } }, luz(lamp) { luz = lamp; const n = lamp > 0.5; if (n !== noche) { noche = n; if (!n) para(); } mat.color.setScalar(n ? 1 : 0.82); haz.visible = n; },
    paso(dt, cam, oculto) {
      if (!noche || !cam) return; ojo.set(PANT.x, PANT.y, PANT.z).applyMatrix4(G.matrix); const d = ojo.distanceTo(cam.position), ve = d < 26 && !oculto; if (!ve) { if (P0) para(); haz.visible = false; return; } haz.visible = true;
      if (!P0) { P0 = crearProyector({ peli: hoy('verano'), quieto }); mat.map = P0.tex; mat.needsUpdate = true; } if (P0.paso(dt, d < 8 ? 0.75 * (1 - d / 8) ** 1.4 : 0)) avisa(); haz.material.opacity = P0.fase === 'peli' ? 0.8 + 0.2 * Math.sin(performance.now() * 0.021) * Math.sin(performance.now() * 0.013) : 0.55; void luz;
    }, get fase() { return P0 && P0.fase; }, suelta() { para(); fija.dispose(); for (const m of [tela, film, haz]) { m.geometry.dispose(); m.material.dispose(); } },
  };
}

// raiz: dónde se cuelga · avisa(): hay algo nuevo que dibujar
export function crearFachadas({ raiz, quieto = false, avisa = () => {} }) {
  const paneles = {}, puestos = []; let pantalla = null, lamp = 0;
  return {
    get pantalla() { return pantalla; }, paneles,
    monta(recs) {
      for (const m of puestos) raiz.remove(m); puestos.length = 0; let verano = false;
      for (const r of recs) { if (!SITIO[r.o.b] || r.o.m) continue; const p = paneles[r.o.b] || (paneles[r.o.b] = crearPanel(r.o.b, avisa)); p.pon(); p.mat.emissiveIntensity = 0.34 * lamp; const m = new THREE.Mesh(p.geo, p.mat); m.matrixAutoUpdate = false; m.matrix.copy(r.m); m.matrixWorldNeedsUpdate = true; m.receiveShadow = true; raiz.add(m); puestos.push(m); if (r.o.b === 'cineverano' && !verano) { verano = true; if (!pantalla) { pantalla = crearPantalla(quieto, avisa); pantalla.luz(lamp); raiz.add(pantalla.G); } pantalla.pon(r); } }
      if (!verano && pantalla) { raiz.remove(pantalla.G); pantalla.suelta(); pantalla = null; }
    },
    luz(v) { lamp = v; for (const p of Object.values(paneles)) p.mat.emissiveIntensity = 0.34 * v; if (pantalla) pantalla.luz(v); }, paso(dt, cam, oculto) { if (pantalla) pantalla.paso(dt, cam, oculto); },
    suelta() { for (const m of puestos) raiz.remove(m); puestos.length = 0; for (const p of Object.values(paneles)) p.suelta(); if (pantalla) { raiz.remove(pantalla.G); pantalla.suelta(); } pantalla = null; },
  };
}
