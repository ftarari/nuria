// Vista 3D del pueblo: la cámara, los edificios, los vecinos y los gestos. El suelo, el río y el campo están en pueblo-paisaje.js.
// Gestos: un dedo arrastra el terreno, dos dedos acercan, giran e inclinan; tocar elige una casilla o un edificio.
// Para que vaya fluido con el pueblo lleno: los edificios iguales se dibujan de una vez (InstancedMesh), lo que
// queda fuera de la pantalla no se dibuja, y de lejos se usan modelos sencillos (ver «Edificios por lotes»).
import * as THREE from './lib/three.min.js';
import { model, modelKey, Builder, PAL, engalana } from './pueblo-modelos.js';
import { crearFiestas, decorado } from './pueblo-fiestas.js';
import { crearErmita } from './pueblo-ermita.js';
import { wheel, cabin } from './pueblo-modelos2.js';
import './pueblo-modelos3.js';
import './pueblo-modelos4.js';
import { N, CELL, STREETS, K_ERMITA, byId, dims, cells, groundOf, floorOf, terrain, enErmita } from './pueblo-datos.js';
import { HALF, PS, NP, K, cellX, toCell, hash2, smooth, heightAt } from './pueblo-terreno.js';
import { crearPaseo } from './andar.js';
import { calzada } from './pueblo-pie.js';
import { cerca, CERCA_PUEBLO, CRISTAL, preparaDetalle, detalleListo, preparaHojas, sombraDeHojas, crearHierba, uPie, uNube, uSoplo, uLejosDet, uViento, uCielo, uSol, uSolCol, uNoche } from './pueblo-cerca.js';
import { regulador, cronometra, puntos, seCayo, ensaya, ensayado } from './calidad.js';
import { crearAcabado, admiteAcabado } from './acabado.js';
import { creaGente } from './gente.js';
import { crearNombres } from './gente-tarjeta.js';
import { crearAnimales, CLASES } from './pueblo-animales.js';
import { createLandscape, makeLandMat, streetMesh, uGrid, uGridCol, uDim, uTime } from './pueblo-paisaje.js';

const DEG = Math.PI / 180, PI2 = Math.PI * 2;
const DIAFANOS = new Set(['campo', 'jardin']); // lo que no tapa lo que hay detrás
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t, _blanco = new THREE.Color(0xFFFFFF);

// ---------------- Luz según la hora ----------------
const LIGHTS = {
  manana: { sky: 0xFFF5E4, gnd: 0xB8A486, hemi: 1.55, sun: 0xFFE6C4, sunI: 2.35, az: 72, el: 30, bg: ['#F6EFDF', '#E3E9E4'], fog: 0xF1EDE0, glow: 0x3E4A53, lamp: 0, mid: 0xDCE6E4, top: 0x9FC3DB },
  tarde: { sky: 0xFFF8EE, gnd: 0xBBA686, hemi: 1.6, sun: 0xFFF2DE, sunI: 2.55, az: 18, el: 50, bg: ['#F7F2E7', '#EAE6D6'], fog: 0xF2EEE3, glow: 0x3E4A53, lamp: 0, mid: 0xCFE0E6, top: 0x86B4D4 },
  atardecer: { sky: 0xFFE9D4, gnd: 0xA99A86, hemi: 1.45, sun: 0xFFC690, sunI: 2.35, az: -62, el: 15, bg: ['#F6E3CF', '#EBCFC0'], fog: 0xF1DFD0, glow: 0xFFC56C, lamp: 0.65, mid: 0xEBC3B0, top: 0x9A9CC0 },
  noche: { sky: 0xB4C3E6, gnd: 0x5B6380, hemi: 1.45, sun: 0xCFDAF7, sunI: 1.25, az: -28, el: 46, bg: ['#22325A', '#3D5180'], fog: 0x34466E, glow: 0xFFC768, lamp: 1, mid: 0x26365F, top: 0x131D3C },
};
export const LIGHT_NAMES = { auto: 'Luz según la hora', manana: 'Mañana', tarde: 'Mediodía', atardecer: 'Atardecer', noche: 'Noche' };
function sunTimes(d = new Date()) {
  const doy = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5);
  const c = Math.cos((2 * Math.PI * (doy - 172)) / 365);
  return { rise: 7.6 - 0.65 * c, set: 19.85 + 1.85 * c };
}
function lightAt(mode, d = new Date()) {
  if (mode && mode !== 'auto' && LIGHTS[mode]) return LIGHTS[mode];
  const h = d.getHours() + d.getMinutes() / 60, { rise, set } = sunTimes(d);
  const K = [[0, 'noche'], [rise - 0.9, 'noche'], [rise + 0.6, 'manana'], [rise + 2.6, 'tarde'], [set - 2.2, 'tarde'], [set - 0.1, 'atardecer'], [set + 1.1, 'noche'], [24, 'noche']];
  for (let i = 0; i < K.length - 1; i++) if (h >= K[i][0] && h < K[i + 1][0]) return mixLight(LIGHTS[K[i][1]], LIGHTS[K[i + 1][1]], smooth(K[i][0], K[i + 1][0], h));
  return LIGHTS.noche;
}
const _ca = new THREE.Color(), _cb = new THREE.Color();
const mixHex = (a, b, t) => _ca.set(a).lerp(_cb.set(b), t).getHex();
const mixCss = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
function mixLight(A, B, t) {
  const o = {};
  for (const k of Object.keys(A)) {
    if (k === 'bg') o.bg = [mixCss(A.bg[0], B.bg[0], t), mixCss(A.bg[1], B.bg[1], t)];
    else if (['sky', 'gnd', 'sun', 'fog', 'glow', 'mid', 'top'].includes(k)) o[k] = mixHex(A[k], B[k], t);
    else if (k === 'az') { let d = B.az - A.az; o.az = A.az + d * t; }
    else o[k] = lerp(A[k], B[k], t);
  }
  return o;
}

// ---------------- Texturas pequeñas hechas a mano ----------------
function canvasTex(size, draw) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const haloTex = () => canvasTex(64, (g, s) => { const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); r.addColorStop(0, 'rgba(255,230,170,1)'); r.addColorStop(0.25, 'rgba(255,205,120,.55)'); r.addColorStop(1, 'rgba(255,190,100,0)'); g.fillStyle = r; g.fillRect(0, 0, s, s); });
const coinTex = () => canvasTex(64, (g, s) => {
  g.beginPath(); g.arc(32, 32, 28, 0, Math.PI * 2); g.fillStyle = '#C9CED4'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#8F979E'; g.stroke();
  g.beginPath(); g.arc(32, 32, 19, 0, Math.PI * 2); g.lineWidth = 2.5; g.strokeStyle = '#A2A9B0'; g.stroke();
  g.beginPath(); g.arc(25, 24, 6, 0, Math.PI * 2); g.fillStyle = 'rgba(255,255,255,.7)'; g.fill();
});


// ---------------- Materiales compartidos ----------------
// cityMat: el color de los modelos viene como raíz cuadrada (más precisión en 8 bits) y su alfa 0 marca
// lo que brilla: cristales y faroles, que toman el color de la hora del día.
let cityMat, landMat, ghostMat, smokeMat;
const uGlow = { value: new THREE.Color(0x3E4A53) }, uTint = { value: new THREE.Color(0xFFFFFF) };
function cityShader(mat, tint) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uGlow = uGlow; if (tint) sh.uniforms.uTint = uTint;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vGlow, vCapa; varying vec3 vVid;').replace('#include <color_vertex>', '#include <color_vertex>\n\tvVid = vec3( color.rg, 0.0 );\n\t#ifdef USE_INSTANCING\n\tvVid.z = fract( dot( instanceMatrix[ 3 ].xz, vec2( 0.731, 0.417 ) ) );\n\t#endif\n\tvGlow = color.a < 0.1 ? 1.0 : 0.0; vCapa = ( 1.0 - vGlow ) * ( 1.0 - color.a ) * 31.875; vColor.rgb *= vColor.rgb; vColor.a = 1.0;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uGlow; varying float vGlow, vCapa; varying vec3 vVid;' + (tint ? ' uniform vec3 uTint;' : '')).replace('#include <opaque_fragment>', CRISTAL + (tint ? '\n\toutgoingLight *= uTint;' : '') + '\n\t#include <opaque_fragment>\n\t#ifdef HIERBA\n\tgl_FragColor.a = 0.4;\n\t#endif');
    cerca(sh, CERCA_PUEBLO, true);
  };
  mat.customProgramCacheKey = () => (tint ? 'pueblo-ghost' : 'pueblo');
  return mat;
}
function makeMaterials() {
  cityMat = cityShader(new THREE.MeshLambertMaterial({ vertexColors: true }), false);
  ghostMat = cityShader(new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.85, depthWrite: true }), true);
  landMat = makeLandMat();
  smokeMat = new THREE.MeshLambertMaterial({ color: 0xF4F2EE, transparent: true, opacity: 0.6, depthWrite: false });
  smokeMat.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', '#ifdef FINO\n\tdiffuseColor.a *= pow( max( dot( normalize( vNormal ), normalize( vViewPosition ) ), 0.0 ), 3.2 ) * 0.85;\n\t#ifdef USE_FOG\n\toutgoingLight = mix( outgoingLight, fogColor * 1.35, 0.6 );\n\t#endif\n\t#endif\n\t#include <opaque_fragment>'); }; // en los niveles altos, el humo se deshace por los bordes
}

// Figuras pequeñas: cigüeñas, nubes, pájaros. Los vecinos están en js/gente.js
function storkGeo() {
  const b = new Builder(5); b.liso = true;
  b.ico(0.035, 0, 0.06, 0, 0xF7F6F2, { sx: 0.8, sz: 1.5, noao: true });
  b.cbox(0.052, 0.012, 0.05, 0, 0.068, -0.02, 0x222222, { noao: true });
  b.cyl(0.007, 0.009, 0.05, 4, 0, 0.07, 0.035, 0xF7F6F2, { rx: -0.5, noao: true });
  b.ico(0.014, 0, 0.11, 0.05, 0xF7F6F2, { noao: true });
  b.cone(0.005, 0.05, 4, 0, 0.1, 0.07, 0xD2512E, { rx: Math.PI / 2 + 0.3, noao: true });
  for (const s of [-1, 1]) b.cyl(0.003, 0.003, 0.04, 3, s * 0.01, 0.0, 0, 0xD2512E, { noao: true });
  return b.build().geo;
}
function wingGeo(color = 0xF7F6F2, tip = 0x222222) {
  const b = new Builder(6); b.liso = true;
  b.cbox(0.11, 0.006, 0.05, 0.055, 0, 0, color, { noao: true });
  b.cbox(0.045, 0.007, 0.05, 0.12, 0, -0.002, tip, { noao: true });
  return b.build().geo;
}
function cloudGeo(seed) {
  const b = new Builder(seed);
  const n = 4 + (seed % 3);
  for (let i = 0; i < n; i++) b.ico(0.5 + b.rand() * 0.45, (i - n / 2) * 0.55 + b.rand() * 0.2, b.rand() * 0.25, (b.rand() - 0.5) * 0.6, 0xFFFFFF, { det: 1, sy: 0.55, noao: true });
  return b.build().geo;
}

// =====================================================================
// Vista
// =====================================================================
const thumbCache = new Map(); // miniaturas del catálogo (se guardan entre visitas)
let R3 = null; // renderizador compartido entre visitas (se vuelve a crear si el móvil pierde el contexto)
export function webglOK() {
  try { const c = document.createElement('canvas'); return !!c.getContext('webgl2'); } catch (e) { return false; }
}

export function createView(host, opts = {}) {
  if (!cityMat) makeMaterials(); engalana(decorado(opts.fiesta));
  const reduce = !!opts.reduceMotion;
  if (!R3 || R3.lost) {
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
    renderer.setClearColor(0x000000, 0);
    R3 = { renderer, lost: false, acabado: null, tiny: new THREE.WebGLRenderTarget(2, 2) };
    renderer.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); R3.lost = true; }, false);
  }
  const renderer = R3.renderer, canvas = renderer.domElement;
  // Calidad: un regulador para la vista de arriba y otro para pasear, que cuesta distinto (js/calidad.js)
  const caida = seCayo(), regs = { pueblo: regulador('pueblo', applyQuality), pie: regulador('pie', applyQuality) }; let reg = regs.pueblo, Q = reg.q; // Q.niv: a qué nivel va cada parte
  ensaya(reg); const conAcabado = admiteAcabado(renderer); let gente = null, animales = null; // los vecinos (js/gente.js) y los animales y coches (js/pueblo-animales.js)
  canvas.className = 'pv-canvas';
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Tu pueblo en 3D. Un dedo mueve el terreno; dos dedos acercan y giran.');
  host.append(canvas);

  // ---------- escena ----------
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xF2EEE3, 30, 80);
  const hemi = new THREE.HemisphereLight(0xFFF8EE, 0xBBA686, 1.6);
  const sun = new THREE.DirectionalLight(0xFFF2DE, 2.5);
  sun.castShadow = true;
  sun.shadow.bias = -0.0004; sun.shadow.radius = 1.6;
  scene.add(hemi, sun, sun.target);
  const land = createLandscape(scene, { cityMat, landMat });
  let G = null; // suelo del pueblo abierto: alturas, agua y explanadas (groundOf)
  const height = (x, z) => (G ? land.height(x, z) : 0);
  const town = new THREE.Group(); scene.add(town);
  const fx = new THREE.Group(); scene.add(fx);
  gente = creaGente({ grupo: scene, quieto: reduce, ropa: /^(navidad|reyes)/.test(opts.fiesta || '') ? 'abrigo' : (opts.fiesta || '').split(':')[0] || null, avisa: () => { dirty = true; } }); gente.propios(opts.propios ? opts.propios() : []); if (opts.avisos) gente.avisos(opts.avisos());
  const placas = crearNombres(host, reduce, 'sitios'), nombres = crearNombres(host, reduce), rotula = () => nombres.pon(!pie && (gridOn || ghost) ? [] : gente.rotulos(camera, size.w, size.h, (x, z) => map[toCell(z) * N + toCell(x)] > 0)); let sigue = null; // sigue: el personaje al que acompaña la cámara

  // ---------- cámara ----------
  const camera = new THREE.PerspectiveCamera(40, 1, 0.5, 900);
  // x, z: punto al que se mira · y: altura del suelo ahí
  const HOME = { x: 0, z: 0, az: 0.62, el: 0.72, dist: 0 };
  const cur = { x: 0, y: 0, z: 0, az: 0.62, el: 0.72, dist: 24 }, goal = { ...cur };
  const area = { x0: -6, x1: 6, z0: -6, z1: 6 }; // lo que ocupa el terreno del pueblo
  let size = { w: 1, h: 1 }, inset = 0, insetGoal = 0, baseFov = 40, framed = false, lift = 0;
  const hfov = () => 2 * Math.atan(Math.tan((baseFov * DEG) / 2) * (size.w / size.h));
  const maxDist = () => clamp((Math.max(area.x1 - area.x0, area.z1 - area.z0) * 0.62 + 6) / Math.tan(hfov() / 2), 42, 170);
  const MIN_DIST = 1.7;
  // Encuadre inicial: lo construido, sin acercarse demasiado
  function frameTown() {
    let x0 = 99, x1 = -99, z0 = 99, z1 = -99;
    for (const r of recs) { x0 = Math.min(x0, r.x - r.w / 2); x1 = Math.max(x1, r.x + r.w / 2); z0 = Math.min(z0, r.z - r.d / 2); z1 = Math.max(z1, r.z + r.d / 2); }
    if (!recs.length) { x0 = z0 = -2; x1 = z1 = 2; }
    const ext = Math.max(x1 - x0, z1 - z0, Math.min(11, area.x1 - area.x0, area.z1 - area.z0)); // un pueblo pequeño se ve entero, con su linde
    HOME.x = (x0 + x1) / 2; HOME.z = (z0 + z1) / 2 + 0.3;
    HOME.dist = clamp((ext * 0.62 + 1.1) / Math.tan(hfov() / 2), 9, maxDist() * 0.8);
  }
  // ---------- a pie ----------
  // La cámara pasa a los ojos de quien pasea (andar.js la mueve). «cur» se queda un poco por delante, para que lo que
  // depende de lo que se mira (sombras, humo, modelos detallados) siga funcionando igual.
  let pie = null; // { paseo, vista: cómo estaba la cámara, puerta }
  const LEJOS = 2.2;
  function ojear() { const e = pie.paseo.e; Object.assign(cur, { x: e.x - Math.sin(e.giro) * LEJOS, z: e.z - Math.cos(e.giro) * LEJOS, y: e.y - 0.15, az: e.giro, el: 0.1, dist: LEJOS }); scene.fog.near = 12; scene.fog.far = Q.campo ? 290 : 210; land.place(camera.position.x, camera.position.y, camera.position.z, 700); const R = Q.hierba; hierba.g.visible = R > 0; if (R) hierba.pon(e.x - Math.sin(e.giro) * R * 0.55, e.z - Math.cos(e.giro) * R * 0.55, R, matojo); }
  let hierba = null; const matojo = (x, z) => { const i = toCell(z) * N + toCell(x); if (!pie.limpio(x, z) || ermita.tiene(i) || (fiestas && fiestas.ocupa(i))) return null; const c = land.verde(x, z); return c && { c, y: G.at(x, z) }; };
  function andar(o = {}) {
    if (!o) { if (!pie) return; pie.paseo.para(); const e = pie.paseo.e; Object.assign(goal, pie.vista, { x: e.x, z: e.z, dist: Math.min(pie.vista.dist, 11) }); pie = null; hierba.g.visible = false; cambiaReg('pueblo'); setLightValues(L, false); camera.near = 0.5; camera.rotation.order = 'XYZ'; applyProjection(); clampGoal(); Object.assign(cur, goal); placeCamera(); shadowsDirty = binDirty = dirty = true; return; }
    const v = calzada({ recs, map, suelo: G.at, agua: G.wet, area: alcance(), tronco: (x, z, r) => land.tronco(x, z, r) || ermita.choca(x, z, r) || (!!fiestas && fiestas.choca(x, z, r)), modelo: (r) => r.lo.geo }), cb = o;
    const casa = o.k >= 0 ? recs.find((r) => r.k === o.k) : null; let en = o.en || null;
    if (!en && casa) { const q = v.puerta(casa); if (q) en = o.desde === 'casa' ? { x: q.x, z: q.z } : enLaCalle(v.mundo, q.x, q.z) || { x: q.x, z: q.z }; if (en) en.giro = despejado(v.mundo, en.x, en.z, o.desde === 'casa' ? q.giro + Math.PI : null); }
    if (!en) { const st = walk.length ? walk : [toCell(HOME.z) * N + toCell(HOME.x)]; let m = null, mv = 1e9; for (const i of st) { const x = cellX(i % N), z = cellX(Math.floor(i / N)), d = Math.hypot(x - HOME.x, z - HOME.z); if (d < mv && v.mundo.libre(x, z)) { mv = d; m = { x, z }; } } if (!m) for (let r = 0; r < 8 && !m; r += 0.2) for (let g = 0; g < 16 && !m; g++) { const x = HOME.x + Math.sin(g * 0.3927) * r, z = HOME.z + Math.cos(g * 0.3927) * r; if (v.mundo.libre(x, z)) m = { x, z }; } if (!m) return false; en = { ...m, giro: despejado(v.mundo, m.x, m.z, null) }; }
    select(null); preview(null); showGrid(false); uDim.value = 0; inset = insetGoal = 0;
    const paseo = crearPaseo({ cam: camera, canvas, mundo: v.mundo, tocar: tocarPie, cambia: () => { dirty = true; }, quieto: reduce });
    pie = { paseo, vista: { ...goal }, puerta: v.puerta, limpio: v.limpio, mundo: v.mundo, cb, casa }; cambiaReg('pie'); hierba.olvida(); applyProjection(); setLightValues(L, false); paseo.empieza(en); ojear(); shadowsDirty = binDirty = dirty = true; return true;
  }
  // Hacia dónde se ve más lejos; con giro, solo entre las direcciones que no se aparten mucho de él
  function despejado(m, x, z, giro) { let b = 0, bv = -1; for (let i = 0; i < 32; i++) { const g = (i / 32) * PI2, dx = -Math.sin(g), dz = -Math.cos(g); let l = 0; while (l < 7 && m.libre(x + dx * (l + 0.08), z + dz * (l + 0.08))) l += 0.08; let c = 0; for (let t = 0.5; t <= l; t += 0.5) { const k = toCell(z + dz * t) * N + toCell(x + dx * t); if (map[k] < 0) c++; } const v = Math.min(l, 5) + c * 0.45 - (giro == null ? 0 : (1 - Math.cos(g - giro)) * 1.4); if (v > bv) { bv = v; b = g; } } return b; }
  // La calle más cercana a una puerta
  function enLaCalle(m, x, z) { let b = null, bv = 2.2; for (const i of walk) { const X = cellX(i % N), Z = cellX(Math.floor(i / N)), d = Math.hypot(X - x, Z - z); if (walkSet[i] === 1 && d < bv && m.libre(X, Z)) { bv = d; b = { x: X, z: Z }; } } return b; }
  // Tocar a pie: el edificio, el vecino o el suelo que haya bajo el dedo
  function tocarPie(cx, cy) {
    rect = canvas.getBoundingClientRect(); const su = nombres.toca(cx - rect.left, cy - rect.top), el1 = su && gente.mio(su.id); if (el1) { gente.llama(el1.p); if (pie.cb.vecino) pie.cb.vecino({ nombre: su.nombre, mio: el1.p.mio, n: el1.p.n, quien: el1.p }); return; } const near = recs.filter((r) => Math.hypot(r.x - camera.position.x, r.z - camera.position.z) < 14 + r.rad); let k = null, best = 14;
    for (const [t0, r] of hitBox(cx, cy, near)) { if (t0 > best) break; probe.geometry = r.lo.geo; probe.matrix.copy(r.m); probe.matrixWorld.copy(r.m); const q = ray.intersectObject(probe, false); if (q.length && q[0].distance < best) { best = q[0].distance; k = r; } }
    if (!k) hitBox(cx, cy, []); const P = ray.ray.origin, d = ray.ray.direction; let g = null; for (let t = 0.1; t < best; t += 0.02 + t * 0.012) if (P.y + d.y * t < pie.mundo.suelo(P.x + d.x * t, P.z + d.z * t)) { g = [P.x + d.x * t, P.z + d.z * t, t]; break; }
    const q = gente.toca(P, d, Math.min(g ? g[2] : best, 5)); let v = null, vd = q ? q.t : g ? g[2] : best; for (const a of agents) { const x = a.x - P.x, y = a.y + 0.05 - P.y, z = a.z - P.z, t = x * d.x + y * d.y + z * d.z; if (t > 0.05 && t < Math.min(vd, 5) && Math.hypot(x - d.x * t, y - d.y * t, z - d.z * t) < 0.06 + t * 0.012) { vd = t; v = a; } }
    if (v) { const K = KINDS[v.k]; if (pie.cb.vecino) pie.cb.vecino({ [K.cl]: true }); if (!K.car) v.wait = Math.max(v.wait, 3); return; }
    if (q) { gente.llama(q.p); if (pie.cb.vecino) pie.cb.vecino({ nombre: q.p.nombre, mio: q.p.mio, n: q.p.n, quien: q.p }); return; }
    if (g && (!k || g[2] < best)) { if (pie.paseo.ve(g[0], g[1])) marca(g[0], g[1]); return; }
    if (k) { const q = pie.puerta(k); if (q && pie.paseo.ve(q.x, q.z, q.giro)) marca(q.x, q.z); if (pie.cb.edificio) pie.cb.edificio(k.k); }
  }
  const huellaM = new THREE.Mesh(new THREE.RingGeometry(0.03, 0.042, 28), new THREE.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0, depthWrite: false })); huellaM.rotation.x = -Math.PI / 2; huellaM.visible = false; fx.add(huellaM); let marcaT = 0;
  function marca(x, z) { huellaM.position.set(x, pie.mundo.suelo(x, z) + 0.012, z); huellaM.visible = true; marcaT = 1; }
  function applyProjection() {
    if (pie) { camera.clearViewOffset(); camera.aspect = size.w / size.h; camera.fov = clamp((2 * Math.atan(Math.tan(33 * DEG) / camera.aspect)) / DEG, 52, 82); camera.near = 0.014; camera.updateProjectionMatrix(); return; }
    const { w, h } = size, s = inset / 2, aspect = w / h;
    baseFov = clamp((2 * Math.atan(Math.tan(19 * DEG) / aspect)) / DEG, 28, 58);
    if (s > 0.5) {
      const H = h + 2 * s;
      camera.aspect = w / H; camera.fov = (2 * Math.atan((Math.tan((baseFov * DEG) / 2) * H) / h)) / DEG;
      camera.setViewOffset(w, H, 0, 2 * s, w, h);
    } else { camera.clearViewOffset(); camera.aspect = aspect; camera.fov = baseFov; }
    camera.updateProjectionMatrix();
  }
  // Suelo o tejado que hay bajo un punto, para que la cámara no se meta dentro
  function floorAt(x, z) {
    let y = height(x, z);
    if (Math.abs(x) < HALF && Math.abs(z) < HALF) for (const r of recs) if (Math.abs(x - r.x) < r.w / 2 + 0.12 && Math.abs(z - r.z) < r.d / 2 + 0.12) y = Math.max(y, r.y + r.h);
    return y;
  }
  // Altura media alrededor de un punto: la cámara sube y baja con las cuestas sin ir a saltos
  const lookY = (x, z) => { let s = height(x, z) * 2; for (const [a, b] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) s += height(x + a, z + b); return Math.max(0, s / 6); };
  function placeCamera(dt = 0) {
    const ce = Math.cos(cur.el), px = cur.x + cur.dist * ce * Math.sin(cur.az), pz = cur.z + cur.dist * ce * Math.cos(cur.az), py = cur.y + cur.dist * Math.sin(cur.el);
    const want = Math.max(0, floorAt(px, pz) + 0.22 + Math.min(1, cur.dist * 0.02) - py); // sube suavemente para pasar por encima
    lift = dt ? lerp(lift, want, 1 - Math.exp(-dt * 9)) : want;
    camera.position.set(px, py + lift, pz);
    camera.lookAt(cur.x, cur.y + 0.2, cur.z);
    const near = clamp(cur.dist * 0.06, 0.06, 1.2);
    if (Math.abs(near - camera.near) > near * 0.12) { camera.near = near; camera.updateProjectionMatrix(); }
    camera.updateMatrixWorld();
    scene.fog.near = cur.dist * 1.35 + 16; scene.fog.far = cur.dist * 2.6 + 190;
    land.place(px, py + lift, pz, 700);
    return Math.abs(lift - want) > 0.004;
  }
  const alcance = () => { const e = ermita.sitio, M = 17; if (ghostRec && byId[ghostRec.o.b].campo) return { x0: area.x0 - M, x1: area.x1 + M, z0: area.z0 - M, z1: area.z1 + M }; /* buscándole sitio, todo el campo de alrededor */ return e ? { x0: Math.min(area.x0, e.x), x1: Math.max(area.x1, e.x), z0: Math.min(area.z0, e.z), z1: Math.max(area.z1, e.z) } : area; }; // hasta dónde se puede ir: el pueblo y la ermita
  function clampGoal() {
    goal.dist = clamp(goal.dist, MIN_DIST, maxDist());
    goal.el = clamp(goal.el, lerp(0.14, 0.34, smooth(3, 30, goal.dist)), 1.45);
    const f = smooth(26, maxDist(), goal.dist), m = lerp(5, -1, f), mx = (area.x0 + area.x1) / 2, mz = (area.z0 + area.z1) / 2, hx = Math.max(3, (area.x1 - area.x0) / 2 + m) * lerp(1, 0.6, f), hz = Math.max(3, (area.z1 - area.z0) / 2 + m) * lerp(1, 0.6, f), a = alcance(), k = f > 0.3 ? 0 : 1.5; // de cerca, también hasta la ermita
    goal.x = clamp(goal.x, k ? Math.min(mx - hx, a.x0 - k) : mx - hx, k ? Math.max(mx + hx, a.x1 + k) : mx + hx); goal.z = clamp(goal.z, k ? Math.min(mz - hz, a.z0 - k) : mz - hz, k ? Math.max(mz + hz, a.z1 + k) : mz + hz); goal.y = lookY(goal.x, goal.z);
  }
  // Rayo que pasa por el punto (cx, cy) de la pantalla con la cámara en el estado s: [origen, dirección]
  function rayAt(cx, cy, s) {
    const r = rect, H = size.h + inset, tv = Math.tan((camera.fov * DEG) / 2), th = tv * camera.aspect;
    const nx = ((cx - r.left) / r.width) * 2 - 1, ny = 1 - (2 * (((cy - r.top) / r.height) * size.h + inset)) / H;
    const ce = Math.cos(s.el), P = [s.x + s.dist * ce * Math.sin(s.az), s.y + s.dist * Math.sin(s.el), s.z + s.dist * ce * Math.cos(s.az)];
    let fx1 = s.x - P[0], fy1 = s.y + 0.2 - P[1], fz1 = s.z - P[2]; const l = Math.hypot(fx1, fy1, fz1); fx1 /= l; fy1 /= l; fz1 /= l;
    let rx = -fz1, rz = fx1; const rl = Math.hypot(rx, rz) || 1; rx /= rl; rz /= rl; // derecha = f × arriba
    const ux = -rz * fy1, uy = rz * fx1 - rx * fz1, uz = rx * fy1; // arriba = derecha × f
    const a = nx * th, b = ny * tv, dx = fx1 + rx * a + ux * b, dy = fy1 + uy * b, dz = fz1 + rz * a + uz * b;
    return [P, [dx, dy, dz]];
  }
  // Punto a la altura y que se ve en (cx, cy) (null si apunta al cielo). Sirve para arrastrar: el plano no cambia durante el gesto
  function planeAt(cx, cy, y, s = goal) {
    const [P, d] = rayAt(cx, cy, s); if (d[1] > -0.04) return null;
    const t = (y - P[1]) / d[1]; if (t < 0 || t > s.dist * 4 + 10) return null;
    return [P[0] + d[0] * t, P[2] + d[2] * t, y];
  }
  // Punto del suelo que se ve en (cx, cy), contando las cuestas: [x, z, altura]
  function groundAt(cx, cy, s = goal) {
    const [P, d] = rayAt(cx, cy, s), len = Math.hypot(d[0], d[1], d[2]), end = s.dist * 4 + 10; let t0 = 0, step = Math.max(0.2, s.dist * 0.02);
    const over = (t) => P[1] + d[1] * t - height(P[0] + d[0] * t, P[2] + d[2] * t);
    if (d[1] < -0.04) t0 = Math.max(0, (8.5 - P[1]) / d[1]); // por encima de 8,5 no hay nada que tocar
    for (let t = t0; t < end; t += step / len) {
      if (over(t) > 0) continue;
      let a = Math.max(t0, t - step / len), b = t; for (let k = 0; k < 14; k++) { const m = (a + b) / 2; if (over(m) > 0) a = m; else b = m; }
      const x = P[0] + d[0] * b, z = P[2] + d[2] * b; return [x, z, height(x, z)];
    }
    return null;
  }
  let rect = { left: 0, top: 0, width: 1, height: 1 };
  function resize() {
    const r = host.getBoundingClientRect(); rect = r;
    size = { w: Math.max(1, Math.round(r.width)), h: Math.max(1, Math.round(r.height)) };
    applyQuality(); applyProjection();
    if (!framed && ready) firstFrame();
    dirty = true; binDirty = true;
  }
  function firstFrame() { framed = true; frameTown(); Object.assign(goal, { x: HOME.x, z: HOME.z, dist: HOME.dist }); clampGoal(); Object.assign(cur, goal); placeCamera(); }

  // ---------- estado del pueblo ----------
  let T = null, map = new Int16Array(N * N), recs = [], ready = false, pop = 0, llamados = []; // llamados: los que tienen nombre
  const anims = [];
  let dirty = true, shadowsDirty = true, binDirty = true;
  const recKey = (o) => `${o.b}:${o.x},${o.y}:${o.r}:${o.v || 0}:${o.m || 0}`;
  // Los modelos detallados se construyen poco a poco, cuando hacen falta; mientras, se ve el sencillo
  const fine = new Map(); let want = [];
  // Al cambiar entre fino y normal se siguen viendo los de antes hasta que están los nuevos
  const alDia = (m) => !!m && m.fino === !!Q.fino, hiOf = (r) => { let m = fine.get(r.id); if (!alDia(m)) { m = model(r.o.b, r.o.v || 0, !!r.o.m, Q.fino ? -1 : 0); m.fino = !!Q.fino; fine.set(r.id, m); const b = batches.get(r.id + ':0'); if (b) { if (b.im) { town.remove(b.im); b.im.dispose(); } b.m.geo.dispose(); batches.delete(r.id + ':0'); } } return m; };
  function refine(ms) {
    if (!want.length) return false;
    const t = performance.now(); do hiOf(want.shift()); while (want.length && performance.now() - t < ms);
    binDirty = dirty = true; if (!want.length) shadowsDirty = true;
    return true;
  }
  function makeRec(o, k) {
    const [w, d] = dims(byId[o.b], o.r, !!o.m), lo = model(o.b, o.v || 0, !!o.m, 1), rec = { key: recKey(o), id: modelKey(o.b, o.v || 0, !!o.m), o, k, x: (o.x + w / 2) * CELL - HALF, z: (o.y + d / 2) * CELL - HALF, w: w * CELL, d: d * CELL, h: lo.h + 0.06, lo, rad: Math.max(lo.r, lo.h / 2 + 0.2) + 0.03, y: floorOf(terrain(T).H, byId[o.b], o.x, o.y, o.r, !!o.m).y, a: (o.r * Math.PI) / 2, m: new THREE.Matrix4(), mesh: null, hide: false };
    rec.m.makeRotationY(rec.a).setPosition(rec.x, rec.y, rec.z);
    return rec;
  }
  const soloMesh = (rec) => { const me = new THREE.Mesh(hiOf(rec).geo, cityMat); me.position.set(rec.x, rec.y, rec.z); me.rotation.y = rec.a; me.castShadow = me.receiveShadow = true; town.add(me); return me; };
  // t: pueblo guardado · anim: anima lo que cambia · turned: índice del edificio que se acaba de girar
  function setTown(t, { anim = false, turned = -1 } = {}) {
    T = t; map = cells(t); G = groundOf(t, map); pop = opts.population ? opts.population() : 0;
    let x0 = NP, x1 = 0, z0 = NP, z1 = 0; for (const p in t.land) { const a = p % NP, b = Math.floor(p / NP); x0 = Math.min(x0, a); x1 = Math.max(x1, a + 1); z0 = Math.min(z0, b); z1 = Math.max(z1, b + 1); }
    const U = PS * CELL; Object.assign(area, { x0: x0 * U - HALF, x1: x1 * U - HALF, z0: z0 * U - HALF, z1: z1 * U - HALF });
    const old = new Map(recs.map((r) => [r.key, r])), next = [];
    t.objs.forEach((o, k) => {
      const key = recKey(o), had = old.get(key);
      if (had) { old.delete(key); had.o = o; had.k = k; had.hide = false; if (had.y !== G.base[k]) { had.y = G.base[k]; had.m.setPosition(had.x, had.y, had.z); if (had.mesh) had.mesh.position.y = had.y; } next.push(had); return; }
      const rec = makeRec(o, k); next.push(rec);
      if (!anim || reduce) return;
      rec.mesh = soloMesh(rec);
      if (k === turned) { rec.mesh.rotation.y = rec.a - Math.PI / 2; anims.push({ t: 0, d: 0.4, obj: rec.mesh, kind: 'rotate', from: rec.a - Math.PI / 2, to: rec.a, rec }); }
      else { rec.mesh.scale.set(0.9, 0.01, 0.9); anims.push({ t: 0, d: 0.6, obj: rec.mesh, kind: 'build', rec }); dust(rec); }
    });
    for (const r of old.values()) {
      if (r.mesh) { town.remove(r.mesh); for (let i = anims.length - 1; i >= 0; i--) if (anims[i].rec === r) anims.splice(i, 1); r.mesh = null; }
      if (anim && !reduce && turned < 0) anims.push({ t: 0, d: 0.28, obj: soloMesh(r), kind: 'remove' });
    }
    recs = next; ready = true; llamados = recs.filter((r) => r.o.n);
    land.update(t, map, G.base); rebuildProps(); rebuildWalkers();
    if (!framed && size.w > 1) firstFrame();
    shadowsDirty = dirty = binDirty = true;
  }
  // Enseña el terreno mientras se le da forma, sin guardar nada: solo suelo, agua y la altura de lo construido
  function draft(t) {
    G = groundOf(t, map); recs.forEach((r) => { if (r.y !== G.base[r.k]) { r.y = G.base[r.k]; r.m.setPosition(r.x, r.y, r.z); } });
    land.update(t, map, G.base); shadowsDirty = binDirty = dirty = true;
  }
  const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), pv = new THREE.Vector3(), sv = new THREE.Vector3();

  // ---------- Edificios por lotes ----------
  // Un lote por modelo y nivel de detalle. bin() reparte los edificios: descarta los que no se ven,
  // da el modelo detallado a los más cercanos hasta gastar el presupuesto, el sencillo a los siguientes
  // hasta gastar el suyo y el mínimo a los demás.
  const batches = new Map(), sombraHojas = sombraDeHojas();
  function put(rec, lite) { // lite: 0 detallado (o fino, en los niveles altos), 1 sencillo, 2 mínimo
    const key = rec.id + ':' + lite; let b = batches.get(key);
    if (!b) { b = { m: lite > 1 ? model(rec.o.b, rec.o.v || 0, !!rec.o.m, 2) : lite ? rec.lo : hiOf(rec), im: null, cap: 0, n: 0 }; batches.set(key, b); }
    if (b.n >= b.cap) {
      const cap = Math.max(4, b.cap * 2), im = new THREE.InstancedMesh(b.m.geo, cityMat, cap);
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; im.matrixAutoUpdate = false; if (b.m.geo.attributes.hoja) im.customDepthMaterial = sombraHojas;
      if (b.im) { im.instanceMatrix.array.set(b.im.instanceMatrix.array); town.remove(b.im); b.im.dispose(); }
      b.im = im; b.cap = cap; town.add(im);
    }
    b.im.setMatrixAt(b.n++, rec.m);
  }
  const startBins = () => { for (const b of batches.values()) b.n = 0; };
  const endBins = () => { for (const b of batches.values()) if (b.im) { b.im.count = b.n; b.im.visible = b.n > 0; b.im.instanceMatrix.needsUpdate = true; } };
  const binned = { x: 1e9, z: 0, az: 0, el: 0, dist: 1, inset: 0 };
  let binStats = { hi: 0, lo: 0, hidden: 0 };
  function bin(cam, budget = Q.hi, margin = 0.35) {
    const V = cam.matrixWorldInverse.elements, tv = Math.tan((cam.fov * DEG) / 2) * (cam.view && cam.view.enabled ? cam.view.height / cam.view.fullHeight : 1), off = cam.view && cam.view.enabled ? cam.view.offsetY / cam.view.fullHeight : 0;
    const TV = Math.tan((cam.fov * DEG) / 2), th = TV * cam.aspect, kh = Math.hypot(1, th), kv = Math.hypot(1, TV), top = TV * (1 - 2 * off), px = size.h / (2 * tv); // px: píxeles por unidad a distancia 1
    const vis = [];
    startBins();
    for (const r of recs) {
      if (r.hide || r.mesh) continue;
      const cy = r.y + r.h / 2, x = V[0] * r.x + V[4] * cy + V[8] * r.z + V[12], y = V[1] * r.x + V[5] * cy + V[9] * r.z + V[13], z = -(V[2] * r.x + V[6] * cy + V[10] * r.z + V[14]);
      const R = r.rad + margin * (1 + z * 0.12);
      if (z < -R || Math.abs(x) - z * th > R * kh || y - z * top > R * kv || -y - z * TV > R * kv) continue;
      if ((r.rad / Math.max(z, 0.1)) * px < 1.3) continue;
      vis.push([Math.max(0.1, z), r]);
    }
    vis.sort((a, b) => a[0] - b[0]);
    const seen = (tx, ty, tz, R0) => { const x = V[0] * tx + V[4] * ty + V[8] * tz + V[12], y = V[1] * tx + V[5] * ty + V[9] * tz + V[13], z = -(V[2] * tx + V[6] * ty + V[10] * tz + V[14]), R = R0 + margin * (1 + z * 0.12); return z < -R || Math.abs(x) - z * th > R * kh || y - z * top > R * kv || -y - z * TV > R * kv ? -1 : Math.max(0, z); };
    const q = Q; land.plant(seen, clamp(px * 0.03, 9, 26) * q.tr, q.ts, clamp(px * 0.05, 12, 40) * Math.max(1, q.tr), q.campo ? px * (q.campo > 1 ? 0.021 : 0.011) : 0); land.streetsLod(cam.position.x, cam.position.z, cam.position.y * 0.5);
    let left = budget, left2 = q.lo; const far = q.fino ? clamp(px * 0.04, 24, 90) : clamp(px * 0.02, 12, 30), far2 = far * 2.2; // más lejos, los detalles miden menos de un píxel
    binStats = { hi: 0, lo: 0, min: 0, hidden: recs.length - vis.length };
    want = []; const asked = new Set();
    for (const [d, r] of vis) {
      const m = d < far && left > 0 ? fine.get(r.id) : null, hi = m && left > m.tris; if (m && !alDia(m) && !asked.has(r.id)) { asked.add(r.id); want.push(r); }
      let lv = 0;
      if (hi) { left -= m.tris; binStats.hi++; } else { if (d < far2 && left2 > 0) { lv = 1; left2 -= r.lo.tris; binStats.lo++; } else { lv = 2; binStats.min++; } if (!m && d < far && left > 0) { left -= r.lo.tris * 3; if (!asked.has(r.id)) { asked.add(r.id); want.push(r); } } }
      put(r, lv);
    }
    endBins();
  }
  function needBin() {
    const b = binned, d = cur.dist;
    return binDirty || Math.hypot(cur.x - b.x, cur.z - b.z) > d * 0.035 || Math.abs(cur.az - b.az) > 0.035 || Math.abs(cur.el - b.el) > 0.05 || Math.abs(d / b.dist - 1) > 0.06 || Math.abs(inset - b.inset) > 24;
  }

  // ---------- sombras ----------
  // El mapa de sombras cubre lo que se mira (más nítido de cerca) y solo se rehace cuando algo cambia
  const sky = new THREE.PerspectiveCamera(10, 1, 0.1, 1); sky.position.set(0, 400, 0); sky.lookAt(0, 800, 1); sky.updateMatrixWorld();
  const sh = { x: 1e9, z: 0, r: 1 };
  function shadowSpot(s, view) { if (pie) { const k = Q.sm > 2048 ? -1.8 : 0.9; return { x: s.x + Math.sin(s.az) * k, y: s.y || 0, z: s.z + Math.cos(s.az) * k, r: Q.sm > 2048 ? 9 : 6 }; } const r = clamp(s.dist * 1.15, 6.5, 34), f = Math.min(r * 0.45, 14) * Math.cos(s.el); return { x: s.x - Math.sin(s.az) * f, y: s.y || 0, z: s.z - Math.cos(s.az) * f, r }; }
  let sunDir = new THREE.Vector3(0, 1, 0);
  function drawShadows(s = cur) {
    const q = shadowSpot(s); Object.assign(sh, q);
    sun.target.position.set(q.x, q.y, q.z); sun.position.copy(sunDir).multiplyScalar(60).add(sun.target.position);
    Object.assign(sun.shadow.camera, { left: -q.r, right: q.r, top: q.r, bottom: -q.r, near: 1, far: 125 }); sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.normalBias = 0.012 + q.r * 0.0011;
    startBins(); for (const r of recs) if (!r.hide && !r.mesh && Math.hypot(r.x - q.x, r.z - q.z) < q.r * 1.5 + r.rad + r.h * 3) { const m = q.r > 9 ? null : fine.get(r.id); put(r, q.r > 20 ? 2 : !m || m.tris > (Q.fino ? 1e9 : 2500) ? 1 : 0); }; endBins();
    land.plant((x, y, z, R) => { const d = Math.hypot(x - q.x, z - q.z); return d < q.r * 1.25 + R ? (Q.campo && pie ? d : 1e3) : -1; }, Q.campo && pie ? 9 : 0, Q.ts, 0, Q.campo && pie ? 9 : 0);
    renderer.shadowMap.needsUpdate = true;
    const rt = renderer.getRenderTarget();
    renderer.setRenderTarget(R3.tiny); renderer.render(scene, sky); renderer.setRenderTarget(rt);
    shadowsDirty = false; binDirty = true;
  }
  function needShadows() { if (shadowsDirty) return true; const q = shadowSpot(cur); return Math.hypot(q.x - sh.x, q.z - sh.z) > sh.r * 0.22 || q.r / sh.r > 1.22 || q.r / sh.r < 0.75; }
  // Pone en marcha el nivel del regulador en uso. Se llama al empezar, al cambiar de tamaño, al entrar o salir de paseo y cada vez que sube o baja
  let finoAhora = '', mHierba = null;
  const matHierba = () => { if (!mHierba) { mHierba = cityShader(new THREE.MeshLambertMaterial({ vertexColors: true }), false); mHierba.defines = { FINO: 1, HIERBA: 1 }; } return mHierba; }; // como la de los edificios, pero avisa al acabado de que no lleve sombra de rincón
  // rehaz: se ha elegido a mano, así que las texturas de los personajes también tienen que cambiar
  function applyQuality(rehaz) {
    if (!reg) return; Q = reg.q; const e = Q.fino ? 1 : 0, c = Q.campo ? 1 : 0, f = e || c, tras = !!Q.acabado && conAcabado, anis = Math.min(Q.anis, renderer.capabilities.getMaxAnisotropy());
    renderer.setPixelRatio(puntos(Q, size.w, size.h)); renderer.setSize(size.w, size.h, false);
    const sm = Math.min(Q.sm, renderer.capabilities.maxTextureSize || 2048);
    if (sun.shadow.mapSize.x !== sm) { sun.shadow.mapSize.set(sm, sm); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
    if (`${e}${c}${tras}` !== finoAhora) { // con hojas, reflejos y suelo suave, o sin ellos. Edificios y árboles comparten material: basta con que uno de los dos lo pida
      finoAhora = `${e}${c}${tras}`; if (f) preparaHojas(anis); smokeM.geometry = e ? smokeFine : smokeGeo; for (const [m, si] of [[cityMat, f], [ghostMat, f], [land.skyMat, c], [land.waterMat, c], [landMat, c], [smokeMat, e]]) { if (si) m.defines = { ...m.defines, FINO: 1 }; else if (m.defines) delete m.defines.FINO; if (m === cityMat) m.shadowSide = f ? THREE.DoubleSide : null; if (m === cityMat || m === ghostMat) m.alphaToCoverage = !!f && m === cityMat; m.needsUpdate = true; }
      // Sin acabado, el alfa es transparencia de verdad: el lienzo tiene que quedar opaco también en el borde de las hojas
      renderer.setClearColor(0x000000, f && !tras ? 1 : 0); Object.assign(cityMat, f && !tras ? { blending: 5, blendEquation: 100, blendSrc: 201, blendDst: 200, blendSrcAlpha: 201, blendDstAlpha: 205 } : { blending: THREE.NormalBlending });
      if (land.fino(c) && T) land.update(T, map, G.base);
    }
    if (f || pie) preparaDetalle(anis, Q.det, () => { dirty = true; });
    uPie.value = pie || f ? 1 : 0; if (pie) uLejosDet.value.set(5, f ? 22 : 13); else uLejosDet.value.set(70, 160); clouds.forEach((c) => { c.visible = !pie && !f; });
    if (pie) { const mas = Math.max(1, (Q.hierba / 1.55) ** 2 * 1.35); if (!hierba || hierba.mas !== mas || hierba.tras !== tras) { if (hierba) { fx.remove(hierba.g); hierba.suelta(); } hierba = crearHierba(tras ? matHierba() : cityMat, mas); hierba.tras = tras; fx.add(hierba.g); } }
    if (tras) { if (!R3.acabado) R3.acabado = crearAcabado(renderer); } else if (R3.acabado) { R3.acabado.suelta(); R3.acabado = null; }
    gente.calidad({ nivel: Q.niv.gente, sombras: Q.vivas, rehaz: rehaz === true }); if (animales) animales.sombra(!!Q.vivas && !!pie); if (L) setLightValues(L, false); if (pie && ready) ojear();
    const otra = !!fiestas && fiestas.calidad(Q.niv.edificios); if (T && otra) { rebuildProps(); rebuildWalkers(); } else if (T) montaErmita(); // con más o menos gente en la procesión
    shadowsDirty = binDirty = dirty = true;
  }
  function cambiaReg(k) { reg = regs[k]; reg.empieza(); applyQuality(); ensaya(reg); }
  // Dibuja lo que se ve, con el acabado de los niveles altos si toca
  function pinta() {
    if (!R3.acabado || !Q.acabado) { renderer.render(scene, camera); return null; } const d = pie ? 0 : cur.dist;
    return R3.acabado.pinta(scene, camera, Q.acabado, pie ? { radio: 0.12, fuerza: 0.85, lejos: [9, 26], brillo: 0.5, umbral: 1.05, contraste: 0.16, color: 0.96, opaco: 1, luz: 1.12, tono: THREE.NeutralToneMapping } : { radio: clamp(d * 0.014, 0.12, 0.5), fuerza: 1.1, lejos: [d * 1.6 + 14, d * 3 + 40], brillo: 0.45, umbral: 1.05, contraste: 0.16, color: 0.96, opaco: 1, luz: 1.14, tono: THREE.NeutralToneMapping });
  }

  // ---------- adornos animados ----------
  const props = { smoke: [], lamps: [], storks: [], water: [], crops: [], wheels: [], bancos: [], gente: [] };
  const haloT = haloTex(), coin = coinTex();
  const haloMat = new THREE.MeshBasicMaterial({ map: haloT, color: 0xFFD08A, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, fog: false });
  const haloGeo = new THREE.PlaneGeometry(1, 1); let haloM = null;
  const smokeGeo = new THREE.IcosahedronGeometry(0.035, 0), smokeFine = new THREE.SphereGeometry(0.06, 14, 10), NS = 12;
  const smokeM = new THREE.InstancedMesh(smokeGeo, smokeMat, NS * 4); smokeM.instanceMatrix.setUsage(THREE.DynamicDrawUsage); smokeM.frustumCulled = false; smokeM.count = 0; fx.add(smokeM);
  let smokeNear = [];
  const storkG = storkGeo(), wingG = wingGeo(), storkMs = [], waterMs = [];
  for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(storkG, cityMat); s.scale.setScalar(1.2); s.visible = false; fx.add(s); storkMs.push(s); }
  for (let i = 0; i < 8; i++) { const r = new THREE.Mesh(new THREE.RingGeometry(0.03, 0.045, 20), new THREE.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0.5, depthWrite: false })); r.rotation.x = -Math.PI / 2; r.visible = false; fx.add(r); waterMs.push(r); }
  const whG = (() => { const b = new Builder(3); wheel(b); return b.build().geo; })(), cabG = [PAL.granate, PAL.toldoV, PAL.oro].map((c) => { const b = new Builder(3); cabin(b, c); return b.build().geo; });
  let wheels = [];
  // La fiesta que haya: sus luces, el belén y quién va a cada sitio (js/pueblo-fiestas.js)
  let deFiesta = []; const fiestas = opts.fiesta ? crearFiestas({ id: opts.fiesta, fx, mat: cityMat, quieto: reduce }) : null;
  const montaFiesta = () => { const q = fiestas.monta({ t: T, recs, map, suelo: (x, z) => G.at(x, z), ermita }); props.lamps.push(...q.lamps); props.smoke.push(...q.smoke); deFiesta = q.gente; };
  // La ermita, si está construida, en medio del campo (js/pueblo-ermita.js)
  const ermita = crearErmita({ raiz: fx, mat: cityMat, hojas: sombraHojas }), montaErmita = () => { if (ermita.monta({ t: T, map, suelo: (x, z) => G.at(x, z) }, [(area.x0 + area.x1) / 2, (area.z0 + area.z1) / 2], Q.niv.edificios)) shadowsDirty = true; };
  const despejaCampo = () => { if (land.tapa((i) => ermita.tiene(i) || (!!fiestas && fiestas.ocupa(i)), (i) => ermita.pisa(i) || (!!fiestas && !!fiestas.ferial && fiestas.ferial.tiene(i)))) binDirty = shadowsDirty = true; };
  function rebuildProps() {
    for (const k of Object.keys(props)) props[k] = [];
    const v = new THREE.Vector3();
    recs.forEach((r) => {
      for (const p of r.lo.props) {
        v.set(p.p[0], p.p[1], p.p[2]).applyMatrix4(r.m); const i = r.o.y * N + r.o.x, q = { p: v.clone(), ph: hash2(i, 2, 3) * 10, a: r.a, r: p.r, warm: p.warm };
        if (p.t === 'smoke') { if (r.o.b !== 'casa' || hash2(i, 1, 2) < 0.4) props.smoke.push(q); } else if (p.t === 'lamp') props.lamps.push(q); else if (p.t === 'stork') props.storks.push(q); else if (p.t === 'water') props.water.push(q); else if (p.t === 'crop') props.crops.push(q); else if (p.t === 'wheel') props.wheels.push(q); else if (p.t === 'banco') props.bancos.push({ k: `${i},${p.p[0].toFixed(2)},${p.p[2].toFixed(2)}`, x: v.x, y: v.y, z: v.z, a: r.a + p.a, e: p.e }); else if (p.t === 'gente') props.gente.push({ k: `${i},${p.p[0].toFixed(2)},${p.p[2].toFixed(2)}`, x: v.x, y: v.y, z: v.z, a: r.a + p.a, c: p.c });
      }
    });
    montaErmita(); props.lamps.push(...ermita.faroles); if (Q.niv.edificios > 3) props.smoke.push(...ermita.humo); if (fiestas) montaFiesta(); despejaCampo();
    if (haloM) { fx.remove(haloM); haloM.dispose(); haloM = null; }
    if (props.lamps.length) { haloM = new THREE.InstancedMesh(haloGeo, haloMat, props.lamps.length); haloM.frustumCulled = false; haloM.renderOrder = 3; fx.add(haloM); }
    for (const w of wheels) fx.remove(w.g);
    wheels = props.wheels.slice(0, 2).map((w) => { const g = new THREE.Group(), wh = new THREE.Mesh(whG, cityMat), cs = []; g.position.copy(w.p); g.rotation.y = w.a; g.add(wh); for (let i = 0; i < 12; i++) { const c = new THREE.Mesh(cabG[i % 3], cityMat); g.add(c); cs.push(c); } fx.add(g); return { g, wh, cs }; });
    turnWheels();
    storkMs.forEach((m, i) => { const s = props.storks[i]; m.visible = !!s; if (s) { m.position.copy(s.p); m.rotation.y = s.ph; } });
    flyer.visible = props.storks.length > 0;
    haloDirty = true; nearProps();
  }
  let haloDirty = true;
  function placeHalos() { if (!haloM || !haloM.visible) return; camera.getWorldQuaternion(qq); props.lamps.forEach((l, i) => { const s = l.s || (l.warm ? 0.95 : 0.42); haloM.setMatrixAt(i, m4.compose(l.p, qq, sv.set(s, s, s))); }); haloM.instanceMatrix.needsUpdate = true; haloDirty = false; }
  // humo y ondas de agua: solo los más cercanos a lo que se mira
  const nearest = (list, n) => (list.length <= n ? list : list.map((p) => [Math.hypot(p.p.x - cur.x, p.p.z - cur.z), p]).sort((a, b) => a[0] - b[0]).slice(0, n).map((q) => q[1]));
  function nearProps() {
    smokeNear = cur.dist < 45 ? nearest(props.smoke, NS) : []; smokeM.count = smokeNear.length * 4;
    const w = nearest(props.water, waterMs.length); waterMs.forEach((m, i) => { m.visible = !!w[i]; if (w[i]) { m.position.copy(w[i].p); m.position.y += 0.005; m.userData = w[i]; } });
  }
  function turnWheels() { for (const w of wheels) { const a = time * 0.12; w.wh.rotation.z = a; w.cs.forEach((c, i) => { const b = a + (i / 12) * PI2; c.position.set(Math.cos(b) * 0.74, Math.sin(b) * 0.74, 0); }); } }
  // cigüeña que vuela en círculos
  const flyer = new THREE.Group();
  { const body = new THREE.Mesh(storkG, cityMat), wl = new THREE.Mesh(wingG, cityMat), wr = new THREE.Mesh(wingG, cityMat); wl.position.set(0.012, 0.07, 0); wr.position.set(-0.012, 0.07, 0); wr.rotation.y = Math.PI; flyer.add(body, wl, wr); flyer.userData.w = [wl, wr]; flyer.scale.setScalar(2); flyer.visible = false; }
  fx.add(flyer);
  const cloudMat = new THREE.MeshLambertMaterial({ color: 0xFFFFFF, emissive: 0x000000, transparent: true, opacity: 0.92, depthWrite: false }), clouds = [];
  for (let k = 0; k < 7; k++) { const g = cloudGeo(k + 3); g.deleteAttribute('color'); const c = new THREE.Mesh(g, cloudMat); c.userData = { a: -1.9 + k * 0.5, r: 9 + (k % 3) * 3, y: 9.5 + (k % 3) * 1.4 }; c.scale.setScalar(1 + (k % 3) * 0.35); fx.add(c); clouds.push(c); }
  const birds = new THREE.Group(), birdMat = new THREE.MeshBasicMaterial({ color: 0x4A4A4A });
  for (let k = 0; k < 6; k++) { const bd = new THREE.Group(), wl = new THREE.Mesh(wingG, birdMat), wr = wl.clone(); wr.rotation.y = Math.PI; bd.add(wl, wr); bd.userData = { w: [wl, wr], o: [(k % 3) * 0.4 - 0.4, (k % 2) * 0.15, Math.floor(k / 3) * 0.35], ph: k * 0.7 }; bd.scale.setScalar(1.4); birds.add(bd); }
  fx.add(birds);

  // ---------- animales y coches ----------
  // Los vecinos van aparte (js/gente.js). Unos y otros solo pasan por lo construido: calles y plazas que tengan algún edificio cerca
  // (los coches, por la carretera)
  // cl: de cuál se trata · sp: a qué velocidad va, en unidades por segundo · ciclo: metros que avanza con cada vuelta de patas
  const KINDS = CLASES.map((cl) => ({ cl, car: cl === 'coche' ? 1 : 0, sp: cl === 'coche' ? 0.55 : cl === 'perro' ? 0.13 : 0.085, ciclo: cl === 'perro' ? 0.72 : 1.35, e: cl === 'coche' ? 0.92 : 1 })), corral = new THREE.Group(); corral.scale.setScalar(0.1); fx.add(corral); animales = crearAnimales(corral);
  let agents = [], walk = [], road = [], walkSet = new Uint8Array(N * N);
  function rebuildWalkers() {
    walkSet = new Uint8Array(N * N); walk = []; road = [];
    const near = new Uint8Array(N * N);
    for (const o of T.objs) { if (byId[o.b].cat === 'jardin') continue; const [w, d] = dims(byId[o.b], o.r, !!o.m); for (let y = Math.max(0, o.y - 2); y < Math.min(N, o.y + d + 2); y++) for (let x = Math.max(0, o.x - 2); x < Math.min(N, o.x + w + 2); x++) near[y * N + x] = 1; }
    for (let i = 0; i < N * N; i++) {
      const c = map[i]; if (!c || !near[i]) continue;
      if (c < 0) { walkSet[i] = 1; walk.push(i); if (STREETS[-c - 1] === 'carretera') { walkSet[i] = 2; road.push(i); } continue; }
      const o = T.objs[c - 1]; if (o.b !== 'plaza') continue;
      const [w, d] = dims(byId.plaza, o.r, !!o.m), a = (i % N) - o.x, e = Math.floor(i / N) - o.y;
      if ((o.m || a === 0 || e === 0 || a === w - 1 || e === d - 1) && !(fiestas && fiestas.ocupa(i))) { walkSet[i] = 1; walk.push(i); }
    }
    // Por donde pasa la cabalgata o la procesión, la gente va por los lados y no hay coches
    const desfile = fiestas && fiestas.desfile && fiestas.desfile.hay ? fiestas.desfile : null, foot = walk.filter((i) => walkSet[i] === 1 && !(desfile && desfile.pasa(i))), kinds = [], ppl = reduce ? 0 : Math.min(44, Math.ceil(pop / 5), Math.ceil((desfile ? walk.length - road.length : foot.length) / 2.2 + road.length / 6));
    let gentes = 0; for (let i = 0; i < ppl; i++) if (i % 9 === 7) kinds.push(0); else if (i % 19 === 12) kinds.push(1); else gentes++;
    if (desfile) { for (const i of walk) if (desfile.pasa(i)) walkSet[i] = 2; } else if (!reduce) for (let i = 0; i < Math.min(7, Math.floor(road.length / 9)); i++) kinds.push(2 + (i % 3));
    if (reduce) gentes = Math.min(20, Math.ceil(pop / 8), Math.ceil(foot.length / 3)); // quietos, pero están
    gente.pueblo({ va: (i) => walkSet[i] > 0, coches: (i) => walkSet[i] === 2, calles: walk, suelo: (x, z) => G.at(x, z) + 0.018, recs, bancos: props.bancos, puestos: props.gente, fiesta: deFiesta, cuantos: gentes, casa: opts.casa ? opts.casa() : -1 });
    const prev = agents; agents = [];
    const cnt = {};
    for (const k of kinds) {
      if ((cnt[k] = (cnt[k] || 0) + 1) > 12) continue;
      const pool = KINDS[k].car ? road : foot, ok = KINDS[k].car ? 2 : 1;
      const j = prev.findIndex((a) => a.k === k && walkSet[a.c] === ok); // los que ya paseaban siguen donde estaban
      if (j >= 0) { const [a] = prev.splice(j, 1); if (a.to != null && walkSet[a.to] !== ok) a.to = null; agents.push(a); continue; }
      const c = pool[Math.floor(Math.random() * pool.length)];
      agents.push({ k, c, p: -1, to: null, x: cellX(c % N), z: cellX(Math.floor(c / N)), ry: 0, wait: Math.random() * 2, sp: KINDS[k].sp * (0.85 + Math.random() * 0.4), t: Math.random() * 10, jx: (Math.random() - 0.5) * 0.24, jz: (Math.random() - 0.5) * 0.24 });
    }
    stepWalkers(0);
  }
  // Suelo que pisa cada uno: calle, puente o plaza. Entre calle y plaza sube o baja poco a poco
  function footY(a) { const y = G.at(a.x, a.z) + 0.018; if (a.y == null || Math.abs(a.y - y) > 0.8) a.y = y; else a.y += clamp(y - a.y, -0.02, 0.02); return a.y; }
  function stepWalkers(dt) {
    animales.empieza();
    for (const a of agents) {
      a.t += dt; const x0 = a.x, z0 = a.z;
      if (a.wait > 0) a.wait -= dt;
      else {
        const car = KINDS[a.k].car, ok = car ? 2 : 1;
        if (a.to == null) {
          const x = a.c % N, y = Math.floor(a.c / N), o = [];
          if (x > 0 && walkSet[a.c - 1] === ok) o.push(a.c - 1); if (x < N - 1 && walkSet[a.c + 1] === ok) o.push(a.c + 1); if (y > 0 && walkSet[a.c - N] === ok) o.push(a.c - N); if (y < N - 1 && walkSet[a.c + N] === ok) o.push(a.c + N);
          const fwd = o.filter((j) => j !== a.p), pool = fwd.length ? fwd : o; // no se dan la vuelta salvo si no hay otra salida
          if (!pool.length) { a.wait = 3; } else {
            const straight = 2 * a.c - a.p; a.to = a.p >= 0 && pool.includes(straight) && Math.random() < 0.7 ? straight : pool[Math.floor(Math.random() * pool.length)];
            if (car) { const dx = (a.to % N) - x, dy = Math.floor(a.to / N) - y; a.jx = -dy * 0.11; a.jz = dx * 0.11; } // circulan por la derecha
            else if (Math.random() < 0.3) { a.jx = (Math.random() - 0.5) * 0.26; a.jz = (Math.random() - 0.5) * 0.26; }
          }
        }
        if (a.to != null) {
          const tx = cellX(a.to % N) + a.jx, tz = cellX(Math.floor(a.to / N)) + a.jz, dx = tx - a.x, dz = tz - a.z, d = Math.hypot(dx, dz);
          if (d < 0.02 + a.sp * dt) { a.p = a.c; a.c = a.to; a.to = null; if (!car && Math.random() < 0.08) a.wait = 1 + Math.random() * 3; }
          else if (car && gente.delante(a.x, a.z, dx / d, dz / d)) a.wait = 0.4;
          else { a.x += (dx / d) * a.sp * dt; a.z += (dz / d) * a.sp * dt; const w = Math.atan2(dx, dz); let e = w - a.ry; while (e > Math.PI) e -= PI2; while (e < -Math.PI) e += PI2; a.ry += e * Math.min(1, dt * 9); }
        }
      }
      const K = KINDS[a.k], av = Math.hypot(a.x - x0, a.z - z0) * 10; a.fa = ((a.fa || 0) + av / K.ciclo) % 1; a.an = clamp((a.an || 0) + (av > 0 ? dt : -dt) * 5, 0, 1); animales.pon(a.k, a.x * 10, footY(a) * 10, a.z * 10, a.ry, a.fa, a.an, a.t, K.e);
    }
    animales.acaba();
  }
  function dust(r) {
    for (let k = 0; k < 12; k++) {
      const m = new THREE.Mesh(smokeGeo, smokeMat), a = (k / 12) * PI2;
      m.position.set(r.x + Math.cos(a) * r.w * 0.45, r.y + 0.04, r.z + Math.sin(a) * r.d * 0.45); fx.add(m);
      anims.push({ t: 0, d: 0.8, obj: m, kind: 'dust', dir: [Math.cos(a), Math.sin(a)] });
    }
  }
  function harvestFx() {
    nearest(props.crops, 24).forEach((c, k) => {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: coin, transparent: true, depthWrite: false, fog: false }));
      sp.position.copy(c.p); sp.scale.setScalar(0.32); fx.add(sp);
      anims.push({ t: -k * 0.08, d: 1.3, obj: sp, kind: 'coin', y0: c.p.y });
    });
    dirty = true;
  }

  // ---------- selección, vista previa y casillas marcadas ----------
  const selMat = new THREE.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0.95, depthWrite: false }), selGeo = new THREE.BoxGeometry(1, 0.02, 1);
  const sel = new THREE.Group(); for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(selGeo, selMat); m.renderOrder = 2; sel.add(m); } sel.visible = false; scene.add(sel);
  // Coloca algo sobre el suelo siguiendo la cuesta, o llano a la altura y si se da
  function tiltM(M, X, Z, w, d, y, up) {
    if (y != null) return M.makeTranslation(X, y + up, Z);
    const a = height(X - w / 2 + 0.01, Z), b = height(X + w / 2 - 0.01, Z), c = height(X, Z - d / 2 + 0.01), e = height(X, Z + d / 2 - 0.01), sx = (b - a) / (w - 0.02), sz = (e - c) / (d - 0.02), wet = G.wet(clamp(toCell(Z), 0, N - 1) * N + clamp(toCell(X), 0, N - 1));
    return M.set(1, 0, 0, X, sx, 1, sz, Math.max(height(X, Z), (a + b) / 2, (c + e) / 2, wet ? -0.1 : -9) + up, 0, 0, 1, Z, 0, 0, 0, 1);
  }
  function tilt(o, X, Z, w, d, y, up) { o.matrixAutoUpdate = false; tiltM(o.matrix, X, Z, w, d, y, up); o.matrixWorldNeedsUpdate = true; }
  // select({ x, y, w, d, flat }) en casillas, o null. flat: altura, si es algo llano que todavía no está puesto
  function select(q) {
    sel.visible = !!q; dirty = true; if (!q) return;
    const w = q.w * CELL, d = q.d * CELL, t = Math.min(0.05, 0.03 + w * 0.01); const X = q.x * CELL - HALF + w / 2, Z = q.y * CELL - HALF + d / 2, c = map[q.y * N + q.x];
    tilt(sel, X, Z, w, d, q.flat != null ? q.flat : c > 0 ? G.base[c - 1] : null, 0.04);
    [[w, t, 0, -d / 2 + t / 2], [w, t, 0, d / 2 - t / 2], [t, d, -w / 2 + t / 2, 0], [t, d, w / 2 - t / 2, 0]].forEach(([a, b, x, z], i) => { sel.children[i].scale.set(a, 1, b); sel.children[i].position.set(x, 0, z); });
  }
  const markMat = new THREE.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0.55, depthWrite: false, fog: false });
  const markG = new THREE.PlaneGeometry(CELL * 0.92, CELL * 0.92); markG.rotateX(-Math.PI / 2);
  const markM = new THREE.InstancedMesh(markG, markMat, 700); markM.frustumCulled = false; markM.count = 0; markM.renderOrder = 2; scene.add(markM);
  const MC = { ok: new THREE.Color(0x3FA66B), bad: new THREE.Color(0xD2493A), erase: new THREE.Color(0xE0963A), agua: new THREE.Color(0x3F8FC4) };
  // mark([[casilla, 'ok' | 'bad' | 'erase' | 'agua', altura?]])
  function mark(list) { list = (list || []).slice(0, 700); list.forEach(([i, c, y], k) => { markM.setMatrixAt(k, tiltM(m4, cellX(i % N), cellX(Math.floor(i / N)), CELL, CELL, y != null ? y : null, 0.05)); markM.setColorAt(k, MC[c]); }); markM.count = list.length; markM.visible = list.length > 0; markM.instanceMatrix.needsUpdate = true; if (markM.instanceColor) markM.instanceColor.needsUpdate = true; dirty = true; }
  let ghost = null, ghostKey = '', ghostRec = null, hidden = -1;
  // Flecha y marco que señalan el edificio que se está colocando; se ven aunque haya otros delante
  const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.3, 4).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: 0xFFC52E, depthTest: false, transparent: true, fog: false })); arrow.renderOrder = 6; arrow.visible = false; scene.add(arrow);
  const placeArrow = () => { if (!ghost) return; const k = clamp(cur.dist / 11, 0.7, 3.4); arrow.scale.setScalar(k); arrow.position.set(ghost.position.x, ghostRec.y + ghostRec.h + (0.24 + (reduce ? 0 : Math.abs(Math.sin(time * 3.2)) * 0.1)) * k, ghost.position.z); };
  function pointAt(q) { select(q); arrow.visible = !!q; selMat.depthTest = !q; for (const m of sel.children) m.renderOrder = q ? 5 : 2; }
  // preview({ b, x, y, r, v, m, ok, hide }) o null. hide: índice del edificio que se está moviendo
  function preview(q) {
    const hide = q && q.hide != null ? q.hide : -1;
    if (hide !== hidden) { hidden = hide; for (const r of recs) r.hide = r.k === hide; binDirty = shadowsDirty = true; }
    dirty = true;
    ermita.esconde(hide === K_ERMITA);
    if (!q) { if (ghost) scene.remove(ghost); if (ghostRec) pointAt(null); ghost = null; ghostRec = null; ghostKey = ''; mark([]); if (T && land.clear(null)) shadowsDirty = binDirty = true; return; }
    const rec = makeRec(q, -1), key = rec.id; if (byId[q.b].campo) gridOn = 0; // va fuera: no se apaga el campo
    if (key !== ghostKey) { if (ghost) scene.remove(ghost); ghost = new THREE.Mesh(hiOf(rec).geo, ghostMat); ghost.renderOrder = 2; scene.add(ghost); ghostKey = key; ghost.position.set(rec.x, rec.y + 0.04, rec.z); ghost.rotation.y = rec.a; }
    ghostRec = rec; if (reduce) { ghost.position.set(rec.x, rec.y + 0.04, rec.z); ghost.rotation.y = rec.a; }
    uTint.value.set(q.ok ? 0xFFFFFF : 0xFF9A8C); arrow.material.color.set(q.ok ? 0xFFC52E : 0xD2493A);
    const [w, d] = dims(byId[q.b], q.r, !!q.m), list = [], ex = new Set();
    for (let e = 0; e < d; e++) for (let a = 0; a < w; a++) { const x = q.x + a, y = q.y + e; if (x < 0 || y < 0 || x >= N || y >= N) continue; const i = y * N + x, c = map[i]; ex.add(i); list.push([i, (c && c !== hide + 1) || !q.ok ? 'bad' : 'ok', rec.y]); }
    mark(list); pointAt({ x: q.x, y: q.y, w, d, flat: rec.y }); placeArrow(); if (land.clear(ex)) binDirty = shadowsDirty = true;
  }
  let gridOn = 0; const showGrid = (v) => { gridOn = v ? 1 : 0; dirty = true; }; // al construir se ve la retícula y se apaga lo de fuera
  // Lleva la cámara a una zona (en casillas) y deja de seguir a quien siguiera; zoom: distancia máxima deseada · min: la mínima
  function focus(q, zoom = 0, min = 0) {
    sigue = null; const x = (q.x + (q.w || 1) / 2) * CELL - HALF, z = (q.y + (q.d || 1) / 2) * CELL - HALF;
    goal.x = lerp(goal.x, x, 0.9); goal.z = lerp(goal.z, z, 0.9);
    if (zoom && goal.dist > zoom) goal.dist = zoom; if (goal.dist < min) goal.dist = min;
    inertia.x = inertia.z = 0; clampGoal(); if (reduce) Object.assign(cur, goal); dirty = true;
  }

  // ---------- luz ----------
  let lightMode = opts.light || 'auto', L = null, lastLightMin = -1;
  function setLightValues(V, toHost = true) {
    hemi.color.set(V.sky); hemi.groundColor.set(V.gnd); hemi.intensity = V.hemi; if (pie) { hemi.groundColor.lerp(_blanco, 0.35); hemi.intensity *= V.lamp > 0.8 ? 1.15 : 1.3; } // a ras de suelo, las sombras se llenan con lo que rebota en la cal
    sun.color.set(V.sun); sun.intensity = V.sunI;
    const az = V.az * DEG, el = V.el * DEG;
    sunDir.set(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az));
    scene.fog.color.set(V.fog); if (Q.campo) scene.fog.color.lerp(_blanco.set(V.mid), 0.6).multiplyScalar(0.9); _blanco.set(0xFFFFFF); uGlow.value.set(V.glow);
    haloMat.opacity = V.lamp; if (haloM) haloM.visible = V.lamp > 0.03; haloDirty = true;
    cloudMat.emissive.set(V.lamp > 0.8 ? 0x10182E : 0x6E6A64); uGridCol.value.set(V.lamp > 0.8 ? 0xBFD0F5 : 0xFFFFFF); land.paintSky(V.fog, V.mid, V.top); uCielo.value[0].set(V.fog); uCielo.value[1].set(V.mid); uCielo.value[2].set(V.top); uSol.value.copy(sunDir); uSolCol.value.set(V.sun).multiplyScalar(V.sunI * (V.lamp > 0.8 ? 0.12 : 0.4)); uNoche.value = smooth(0.3, 0.9, V.lamp); uNube.value.set(...new THREE.Color(V.lamp > 0.8 ? 0x4A5B86 : V.lamp > 0.3 ? 0xFFDCC8 : 0xFFFFFF).toArray(), V.lamp > 0.8 ? 0.45 : 0.85);
    if (toHost) { host.style.background = `linear-gradient(180deg, ${V.bg[0]} 0%, ${V.bg[1]} 100%)`; host.classList.toggle('pv-night', V.lamp > 0.8); }
    if (fiestas) fiestas.luz(V, scene.fog);
    shadowsDirty = dirty = true;
  }
  function applyLight() { L = lightAt(lightMode); setLightValues(L); if (opts.onLight) opts.onLight(L); }

  // ---------- gestos ----------
  // Un dedo: arrastra el terreno (el punto tocado sigue al dedo), mueve el edificio que se está colocando o traza calles.
  // Dos dedos: pellizcar acerca, girar los dedos gira el pueblo en el mismo sentido y subir o bajar los dos lo inclina.
  const pts = new Map();
  let gest = null, interacting = false, inertia = { x: 0, z: 0, az: 0 }, lastMove = 0;
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const angDiff = (a) => { while (a > Math.PI) a -= PI2; while (a < -Math.PI) a += PI2; return a; };
  const cellAt = (cx, cy, s) => { const g = groundAt(cx, cy, s); if (!g) return null; const x = toCell(g[0]), y = toCell(g[1]); return x >= 0 && y >= 0 && x < N && y < N ? [x, y] : null; };
  const syncCur = () => { if (reduce) { Object.assign(cur, goal); placeCamera(); } };
  // Punto que se sujeta con el dedo: el del suelo o, si apunta al cielo, ninguno
  const held = (x, y) => groundAt(x, y, goal);
  function startOne(e, moved = 0) {
    const t = performance.now(); gest = { type: 'pan', x: e.x, y: e.y, t, moved, g: held(e.x, e.y), vx: 0, vz: 0, lt: t };
    if (moved) return;
    if (e.alt) { gest.type = 'rot'; return; }
    if (opts.paint && opts.paint.on()) { const c = cellAt(e.x, e.y, cur); if (c) { gest.type = 'paint'; gest.c0 = gest.c1 = c; opts.paint.move(c, c); } return; }
    if (ghostRec) { const g = groundAt(e.x, e.y, cur), r = ghostRec; if ((g && Math.abs(g[0] - r.x) < r.w / 2 + 0.3 && Math.abs(g[1] - r.z) < r.d / 2 + 0.3) || hitBox(e.x, e.y, [r]).length) { gest.type = 'ghost'; const q = g || [r.x, r.z]; gest.ox = q[0] - r.x; gest.oz = q[1] - r.z; } }
  }
  function onDown(e) {
    if (pie) { pie.paseo.baja(e); interacting = true; return; }
    if (canvas.setPointerCapture) try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* sin captura */ }
    rect = canvas.getBoundingClientRect();
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    interacting = true; inertia = { x: 0, z: 0, az: 0 }; Object.assign(goal, { x: cur.x, y: cur.y, z: cur.z, az: cur.az, el: cur.el, dist: cur.dist });
    if (opts.onInteract) opts.onInteract();
    if (pts.size === 1) startOne({ x: e.clientX, y: e.clientY, alt: e.button === 2 || e.shiftKey });
    else if (pts.size === 2) {
      if (gest && gest.type === 'paint') opts.paint.cancel();
      const [a, b] = [...pts.values()], mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      gest = { type: 'two', a: { ...a }, b: { ...b }, d0: Math.max(24, Math.hypot(a.x - b.x, a.y - b.y)), an: Math.atan2(b.y - a.y, b.x - a.x), sum: 0, spin: 0, my, s: { ...goal }, g: held(mx, my), moved: 99 };
    }
  }
  function onMove(e) {
    if (pie) { pie.paseo.mueve(e); return; }
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (!gest) return;
    const now = performance.now(); dirty = true;
    if (gest.type === 'two' || gest.type === 'tilt') {
      if (pts.size < 2) return;
      const [a, b] = [...pts.values()], d = Math.max(24, Math.hypot(a.x - b.x, a.y - b.y)), an = Math.atan2(b.y - a.y, b.x - a.x), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      if (gest.type === 'two' && !gest.sure) { // ¿los dos dedos suben o bajan a la vez? entonces se inclina
        const ay = a.y - gest.a.y, by = b.y - gest.b.y, ax = Math.abs(a.x - gest.a.x) + Math.abs(b.x - gest.b.x);
        if (Math.abs(ay) + Math.abs(by) + ax < 16) return;
        if (ay * by > 0 && Math.min(Math.abs(ay), Math.abs(by)) > 5 && ax < (Math.abs(ay) + Math.abs(by)) * 0.5 && Math.abs(d / gest.d0 - 1) < 0.12 && Math.abs(a.y - b.y) < 0.8 * Math.abs(a.x - b.x) + 30) gest.type = 'tilt'; else gest.sure = true;
      }
      if (gest.type === 'tilt') { goal.el = gest.s.el + (my - gest.my) * 0.0055; clampGoal(); syncCur(); return; }
      gest.sum += angDiff(an - gest.an); gest.an = an;
      const dead = 0.09; gest.spin = Math.abs(gest.sum) > dead || gest.turning ? ((gest.turning = true), gest.sum - Math.sign(gest.sum) * Math.min(dead, Math.abs(gest.sum))) : 0;
      goal.dist = gest.s.dist * (gest.d0 / d); goal.az = gest.s.az + gest.spin; goal.x = gest.s.x; goal.z = gest.s.z; goal.el = gest.s.el; clampGoal();
      if (gest.g) for (let k = 0; k < 2; k++) { const g = planeAt(mx, my, gest.g[2], goal); if (g) { goal.x += gest.g[0] - g[0]; goal.z += gest.g[1] - g[1]; } if (!k) goal.y = lookY(goal.x, goal.z); }
      clampGoal(); syncCur(); return;
    }
    const dx = e.clientX - gest.x, dy = e.clientY - gest.y; gest.moved += Math.abs(dx) + Math.abs(dy); gest.x = e.clientX; gest.y = e.clientY;
    if (gest.type === 'paint') { carry(); return; }
    if (gest.moved < 7) return;
    if (gest.type === 'ghost') { carry(); return; }
    if (gest.type === 'rot') { goal.az -= dx * 0.0075; goal.el += dy * 0.0045; clampGoal(); syncCur(); return; }
    sigue = null; const g = gest.g && planeAt(gest.x, gest.y, gest.g[2], goal), x0 = goal.x, z0 = goal.z;
    if (g) { goal.x += clamp(gest.g[0] - g[0], -goal.dist, goal.dist); goal.z += clamp(gest.g[1] - g[1], -goal.dist, goal.dist); }
    else { const k = goal.dist * 0.0018, c = Math.cos(goal.az), s = Math.sin(goal.az); goal.x -= (c * dx + s * dy) * k; goal.z -= (-s * dx + c * dy) * k; gest.g = null; }
    clampGoal(); if (g) { const q = planeAt(gest.x, gest.y, gest.g[2], goal); if (q) { goal.x += clamp(gest.g[0] - q[0], -1, 1); goal.z += clamp(gest.g[1] - q[1], -1, 1); clampGoal(); } } // la cuesta mueve la cámara: se corrige otra vez
    const dtm = Math.max(1, now - gest.lt) / 1000; gest.vx = lerp(gest.vx, (goal.x - x0) / dtm, 0.4); gest.vz = lerp(gest.vz, (goal.z - z0) / dtm, 0.4); gest.lt = now; lastMove = now; syncCur();
  }
  // Lleva la calle o el edificio hasta donde está el dedo
  function carry() {
    if (gest.type === 'paint') { const c = cellAt(gest.x, gest.y, cur); if (c && (c[0] !== gest.c1[0] || c[1] !== gest.c1[1])) { gest.c1 = c; opts.paint.move(gest.c0, c); } return; }
    const g = ghostRec && groundAt(gest.x, gest.y, cur);
    if (g && opts.onGhost) opts.onGhost(Math.round((g[0] - gest.ox - ghostRec.w / 2 + HALF) / CELL), Math.round((g[1] - gest.oz - ghostRec.d / 2 + HALF) / CELL));
  }
  // Al llegar al borde de la pantalla con un edificio o una calle, la vista avanza sola
  function edgePan(dt) {
    if (!gest || (gest.type !== 'ghost' && gest.type !== 'paint') || gest.moved < 12) return;
    const E = 44, x = gest.x - rect.left, y = gest.y - rect.top, R = rect.width, B = rect.height - insetGoal, top = 74, push = (v) => clamp(v / E, 0, 1);
    const vx = push(x - (R - E)) - push(E - x), vy = push(y - (B - E)) - push(top + E - y); if (!vx && !vy) return;
    const k = goal.dist * 0.34 * dt, c = Math.cos(goal.az), s = Math.sin(goal.az);
    goal.x += (c * vx + s * vy) * k; goal.z += (-s * vx + c * vy) * k; clampGoal(); syncCur(); carry(); dirty = true;
  }
  function onUp(e) {
    if (pie) { pie.paseo.sube(e); interacting = false; return; }
    if (!pts.has(e.pointerId)) return;
    pts.delete(e.pointerId);
    if (gest && pts.size === 0) {
      if (gest.type === 'paint') { if (e.type === 'pointercancel') opts.paint.cancel(); else opts.paint.end(gest.c0, gest.c1); }
      else if (gest.type !== 'two' && gest.type !== 'tilt') {
        if (gest.moved < 9 && performance.now() - gest.t < 600 && e.type !== 'pointercancel') tap(e.clientX, e.clientY);
        else if (gest.type === 'pan' && !reduce && performance.now() - lastMove < 60) inertia = { x: clamp(gest.vx, -40, 40), z: clamp(gest.vz, -40, 40), az: 0 };
      }
    }
    if (pts.size === 1) { const [a] = [...pts.values()]; startOne(a, 99); }
    if (pts.size === 0) { gest = null; interacting = false; }
  }
  function onWheel(e) { e.preventDefault(); if (pie) return; rect = canvas.getBoundingClientRect(); const g = groundAt(e.clientX, e.clientY, goal); goal.dist *= Math.exp(e.deltaY * 0.0012); clampGoal(); const q = g && planeAt(e.clientX, e.clientY, g[2], goal); if (q) { goal.x += g[0] - q[0]; goal.z += g[1] - q[1]; clampGoal(); } syncCur(); dirty = true; }
  // Edificios que toca el rayo por esa posición de la pantalla, del más cercano al más lejano (cajas)
  function hitBox(cx, cy, list) {
    ndc.set(((cx - rect.left) / rect.width) * 2 - 1, -((cy - rect.top) / rect.height) * 2 + 1); ray.setFromCamera(ndc, camera);
    const o = ray.ray.origin, d = ray.ray.direction, out = [];
    for (const r of list) {
      let t0 = 0, t1 = 1e9;
      for (const [p, v, a, b] of [[o.x, d.x, r.x - r.w / 2, r.x + r.w / 2], [o.y, d.y, r.y, r.y + r.h], [o.z, d.z, r.z - r.d / 2, r.z + r.d / 2]]) { const i = 1 / (Math.abs(v) < 1e-9 ? 1e-9 : v); let s = (a - p) * i, e = (b - p) * i; if (s > e) [s, e] = [e, s]; t0 = Math.max(t0, s); t1 = Math.min(t1, e); }
      if (t0 <= t1) out.push([t0, r]);
    }
    return out.sort((a, b) => a[0] - b[0]);
  }
  // Los nombres de los edificios que lo tienen, encima de cada uno. Desde arriba, los doce más cercanos a lo que se mira; paseando, los
  // que se ven a menos de cuarenta y cinco metros. Mientras se construye no salen, para que no estorben
  const vSitio = new THREE.Vector3();
  function rotulaSitios() {
    const L = []; if (T && (pie ? true : !gridOn && !ghost && cur.dist < 62) && (llamados.length || (T.ermita && T.ermita.n))) {
      const pon = (k, n, x, y, z, cx, cy) => { const d = Math.hypot(x - camera.position.x, y - camera.position.y, z - camera.position.z), e = pie ? d : Math.hypot(x - cur.x, z - cur.z); vSitio.set(x, y, z).project(camera); if (vSitio.z < 1 && Math.abs(vSitio.x) < 1.05 && vSitio.y > -1 && (pie || vSitio.y < 1)) L.push({ id: `${k}:${n}`, k, cx, cy, nombre: n, x: ((vSitio.x + 1) / 2) * size.w, y: Math.max(((1 - vSitio.y) / 2) * size.h, pie ? 98 : 0), dist: e * 10 }); };
      for (const r of llamados) {
        if (r.hide) continue; if (!pie) { pon(r.k, r.o.n, r.x, r.y + r.h, r.z, r.o.x, r.o.y); continue; }
        const f = r.o.r % 2 ? r.w : r.d, x = r.x + Math.sin(r.a) * f * 0.5, z = r.z + Math.cos(r.a) * f * 0.5, dx = x - camera.position.x, dz = z - camera.position.z, d = Math.hypot(dx, dz); if (d > 4.5) continue;
        let tapa = false; for (let i = 1, n = Math.ceil(d / 0.12); i < n && !tapa; i++) { const c = map[toCell(camera.position.z + (dz * i) / n) * N + toCell(camera.position.x + (dx * i) / n)]; tapa = c > 0 && c - 1 !== r.k && !DIAFANOS.has(byId[T.objs[c - 1].b].cat) && T.objs[c - 1].b !== 'plaza'; }
        if (!tapa) pon(r.k, r.o.n, x, r.y + 0.24, z, r.o.x, r.o.y); // sobre la puerta, por debajo del rótulo de la tienda
      }
      if (T.ermita && T.ermita.n && ermita.caja) { const q = ermita.caja; if (!pie || Math.hypot(q.x - camera.position.x, q.z - camera.position.z) < 4.5) pon(K_ERMITA, T.ermita.n, q.x, q.y + (pie ? 0.4 : q.h), q.z, T.ermita.x, T.ermita.y); }
      L.sort((a, b) => a.dist - b.dist); L.length = Math.min(L.length, 12);
    } placas.pon(L);
  }
  const probe = new THREE.Mesh(selGeo, selMat); probe.matrixAutoUpdate = false;
  function tap(cx, cy) {
    const su = nombres.toca(cx - rect.left, cy - rect.top), el1 = su && gente.mio(su.id); if (el1 && !el1.p.mio) { gente.llama(el1.p); if (opts.onVecino) opts.onVecino(el1.p.n); return; } if (el1 && opts.onGente) { if (!el1.p.mio.yo) gente.llama(el1.p); opts.onGente(el1.p.mio); return; }
    const placa = placas.toca(cx - rect.left, cy - rect.top); if (placa && opts.onTap) { opts.onTap({ k: placa.k, x: placa.cx, y: placa.cy }); return; }
    let k = -1, best = 1e9; const hits = hitBox(cx, cy, recs), lift0 = groundAt(cx, cy, cur);
    for (const [t0, r] of hits) { if (t0 > best) break; probe.geometry = model(r.o.b, r.o.v || 0, !!r.o.m, 1).geo; probe.matrix.copy(r.m); probe.matrixWorld.copy(r.m); const q = ray.intersectObject(probe, false); if (q.length && q[0].distance < best) { best = q[0].distance; k = r.k; } }
    let c = null; if (lift0) { const x = toCell(lift0[0]), y = toCell(lift0[1]); if (x >= 0 && y >= 0 && x < N && y < N) c = [x, y]; }
    if (k < 0 && c && map[c[1] * N + c[0]] > 0) k = map[c[1] * N + c[0]] - 1;
    if (k < 0 && ermita.sitio && ((c && enErmita(T, ...c)) || hitBox(cx, cy, [ermita.caja]).length)) k = K_ERMITA;
    if (opts.onTap) opts.onTap({ k, x: c ? c[0] : -1, y: c ? c[1] : -1 });
  }
  const ctxMenu = (e) => e.preventDefault();
  canvas.addEventListener('pointerdown', onDown); canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp); canvas.addEventListener('pointercancel', onUp);
  canvas.addEventListener('wheel', onWheel, { passive: false }); canvas.addEventListener('contextmenu', ctxMenu);

  // ---------- bucle de dibujo ----------
  let wasRefined = false, raf = 0, lastT = performance.now(), lastDraw = 0, time = 0, running = true, lastShadow = 0;
  const easeOutBack = (t) => { const c1 = 1.5, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
  // Al acompañar a alguien, que no lo tape un edificio: se busca el lado más cercano desde el que se le vea y, si no lo hay, se sube
  let ojeo = 0, rumbo = null, vuelta = 0; const quien = (id) => (id === 'desfile' ? fiestas && fiestas.desfile && fiestas.desfile.foco(size.w > size.h ? 0.05 : 0.45) : gente.mio(id)); // a quién acompaña la cámara
  function despeja() {
    const y = lookY(goal.x, goal.z) + 0.15, cerca = recs.filter((r) => Math.abs(r.x - goal.x) < goal.dist + r.w && Math.abs(r.z - goal.z) < goal.dist + r.d);
    const tapa = (az, el) => { for (let i = 1; i <= 16; i++) { const t = (i / 16) * goal.dist, x = goal.x + Math.sin(az) * Math.cos(el) * t, z = goal.z + Math.cos(az) * Math.cos(el) * t; if (cerca.some((r) => Math.abs(x - r.x) < r.w / 2 + 0.03 && Math.abs(z - r.z) < r.d / 2 + 0.03 && y + Math.sin(el) * t < r.y + r.h + 0.05)) return true; } return false; };
    for (const el of [goal.el, 0.7, 1]) for (let i = 0; i < 16; i++) { const az = goal.az + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (Math.PI / 8); if (el >= goal.el && !tapa(az, el)) { goal.az = az; goal.el = el; return; } }
  }
  function stepCamera(dt) {
    if (pie) { const m = pie.paseo.paso(dt); if (m) { ojear(); if (pie.cb.cuadro) pie.cb.cuadro(pie.paseo.e); } if (marcaT > 0) { marcaT = Math.max(0, marcaT - dt * 1.1); huellaM.material.opacity = marcaT * 0.85; huellaM.scale.setScalar(1.5 - marcaT * 0.5); huellaM.visible = marcaT > 0; dirty = true; } return m; }
    if (Math.abs(inertia.x) + Math.abs(inertia.z) > 0.02) { goal.x += inertia.x * dt; goal.z += inertia.z * dt; clampGoal(); const k = Math.exp(-dt * 5); inertia.x *= k; inertia.z *= k; }
    if (sigue) { const q = quien(sigue); if (!q) sigue = null; else { goal.x = q.x; goal.z = q.z; if (q.a != null) { if (rumbo != null) vuelta += angDiff(q.a - rumbo); rumbo = q.a; const g = vuelta * Math.min(1, dt * 0.9); goal.az += g; vuelta -= g; } clampGoal(); if (!interacting && (ojeo -= dt) < 0) { ojeo = 0.5; despeja(); } } }
    const k = reduce ? 1 : 1 - Math.exp(-dt * (interacting ? 24 : 10));
    let moving = false;
    for (const key of ['x', 'y', 'z', 'az', 'el', 'dist']) {
      const d = goal[key] - cur[key];
      if (Math.abs(d) > (key === 'dist' ? 0.0004 * cur.dist : 0.0004)) { cur[key] += d * k; moving = true; } else if (d) { cur[key] = goal[key]; moving = true; }
    }
    const di = insetGoal - inset;
    if (Math.abs(di) > 0.5) { inset += di * (reduce ? 1 : 1 - Math.exp(-dt * 12)); applyProjection(); moving = true; } else if (inset !== insetGoal) { inset = insetGoal; applyProjection(); moving = true; }
    if (moving || lifting) lifting = placeCamera(reduce ? 0 : dt);
    return moving || lifting;
  }
  let lifting = false;
  function stepAnims(dt) {
    for (let k = anims.length - 1; k >= 0; k--) {
      const a = anims[k]; a.t += dt;
      const t = clamp(a.t / a.d, 0, 1);
      if (a.t < 0) continue;
      if (a.kind === 'build') { const s = easeOutBack(t); a.obj.scale.set(lerp(0.9, 1, t), Math.max(0.01, s), lerp(0.9, 1, t)); }
      else if (a.kind === 'remove') a.obj.scale.set(1 - t * 0.2, Math.max(0.01, 1 - t), 1 - t * 0.2);
      else if (a.kind === 'rotate') a.obj.rotation.y = lerp(a.from, a.to, 1 - Math.pow(1 - t, 3));
      else if (a.kind === 'dust') { a.obj.position.x += a.dir[0] * dt * 0.35; a.obj.position.z += a.dir[1] * dt * 0.35; a.obj.position.y += dt * 0.15; a.obj.scale.setScalar(1.6 * (1 - t) + 0.2); }
      else if (a.kind === 'coin') { a.obj.position.y = a.y0 + t * 0.9; a.obj.material.opacity = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3; }
      if (a.kind === 'build' || a.kind === 'remove' || a.kind === 'rotate') shadowsDirty = true;
      if (t >= 1) {
        anims.splice(k, 1);
        if (a.rec) { town.remove(a.obj); a.rec.mesh = null; binDirty = true; } // ya quieto, pasa a dibujarse con su lote
        else { (a.obj.parent || scene).remove(a.obj); if (a.kind === 'coin') a.obj.material.dispose(); }
      }
    }
    return anims.length > 0;
  }
  function stepAmbient(dt) {
    time += dt; uTime.value = time; uSoplo.value = time * 0.004; uViento.value = time;
    let n = 0;
    for (const s of smokeNear) for (let k = 0; k < 4; k++) {
      const t = (time * 0.16 + s.ph + k / 4) % 1, sc = Math.sin(t * Math.PI) * (0.45 + t * 1.3);
      smokeM.setMatrixAt(n++, m4.compose(pv.set(s.p.x + Math.sin(t * 4 + s.ph) * 0.03 + t * 0.16, s.p.y + t * 0.5, s.p.z + t * 0.06), qq.identity(), sv.set(sc, sc, sc)));
    }
    if (n) smokeM.instanceMatrix.needsUpdate = true;
    storkMs.forEach((m, i) => { if (!m.visible) return; const ph = props.storks[i].ph, b = Math.sin(time * 1.3 + ph); m.rotation.y = ph + Math.sin(time * 0.4 + ph) * 0.6; m.rotation.x = b > 0.85 ? (b - 0.85) * 2.5 : 0; });
    for (const w of waterMs) { if (!w.visible) continue; const t = (time * 0.5 + w.userData.ph) % 1; w.scale.setScalar(1 + t * ((w.userData.r || 0.25) / 0.045)); w.material.opacity = 0.45 * (1 - t); }
    if (wheels.length) turnWheels();
    if (flyer.visible) {
      const a = time * 0.2, r = 4.5, c = props.storks[0].p;
      flyer.position.set(c.x + Math.cos(a) * r, c.y + 2.2 + Math.sin(time * 0.5) * 0.3, c.z + Math.sin(a) * r); flyer.rotation.set(0, -a, 0.25);
      const f = Math.sin(time * 5) * 0.5 * (Math.sin(time * 0.7) > 0.3 ? 1 : 0.15); flyer.userData.w[0].rotation.z = f; flyer.userData.w[1].rotation.z = -f;
    }
    for (const c of clouds) { const u = c.userData, a = u.a + Math.sin(time * 0.02 + u.a) * 0.5; const R = u.r + Math.max(area.x1 - area.x0, area.z1 - area.z0) * 0.62; c.position.set((area.x0 + area.x1) / 2 + Math.sin(a) * R, u.y, (area.z0 + area.z1) / 2 - Math.cos(a) * R); c.rotation.y = -a; }
    {
      const a = -time * 0.08; birds.position.set(HOME.x + Math.cos(a) * 13, 7.4, HOME.z + Math.sin(a) * 13 - 1); birds.rotation.y = -a + Math.PI;
      for (const bd of birds.children) { const [ox, oy, oz] = bd.userData.o; bd.position.set(ox, oy + Math.sin(time * 2 + bd.userData.ph) * 0.05, oz); const f = Math.sin(time * 9 + bd.userData.ph) * 0.6; bd.userData.w[0].rotation.z = f; bd.userData.w[1].rotation.z = -f; }
    }
    stepWalkers(dt); camera.updateMatrixWorld(); if (fiestas) fiestas.paso(time, camera, size.h, dt, gente, pie ? camera.position : null); gente.paso(dt, camera, !!pie, size.h);
    if (sel.visible) selMat.opacity = 0.65 + 0.35 * Math.sin(time * 4);
    markMat.opacity = 0.5 + 0.12 * Math.sin(time * 4);
  }
  function stepGhost(dt) { // el edificio que se coloca se desliza hasta su casilla
    if (!ghost || !ghostRec) return false;
    placeArrow(); if (reduce) return false;
    const k = 1 - Math.exp(-dt * 18), p = ghost.position, dx = ghostRec.x - p.x, dy = ghostRec.y + 0.05 - p.y, dz = ghostRec.z - p.z, da = angDiff(ghostRec.a - ghost.rotation.y);
    p.x += dx * k; p.z += dz * k; p.y += dy * k; ghost.rotation.y += da * k;
    return Math.abs(dx) + Math.abs(dz) + Math.abs(da) > 0.004;
  }
  function paint(now) {
    if ((needShadows() || (pie && Q.vivas)) && (!anims.length || now - lastShadow > 90 || sh.x > 1e8)) { drawShadows(); lastShadow = now; }
    if (needBin()) { bin(camera); Object.assign(binned, cur, { inset }); binDirty = false; nearProps(); }
    if (haloM && haloM.visible) placeHalos();
    pinta(); rotula(); rotulaSitios(); dirty = false;
  }
  function loop(now) {
    raf = requestAnimationFrame(loop);
    const real = (now - lastT) / 1000, dt = Math.min(0.06, Math.max(0, real)); lastT = now;
    edgePan(dt);
    const refined = refine(interacting ? 2 : 10), camMoving = stepCamera(dt), animating = stepAnims(dt), gm = stepGhost(dt);
    const gd = gridOn - uDim.value; if (Math.abs(gd) > 0.004) { uDim.value += reduce ? gd : gd * Math.min(1, dt * 7); dirty = true; } uGrid.value = uDim.value * 0.46;
    const busy = camMoving || animating || interacting || gm;
    // en reposo basta con 30 imágenes por segundo para los adornos; con «reducir movimiento», solo cuando cambia algo
    if (!busy) { if (reduce && !dirty) return; if (!reduce && now - lastDraw < (reg.ahorra ? 65 : 31)) return; }
    const ddt = Math.min(0.1, (now - (lastDraw || now)) / 1000); lastDraw = now;
    if (!reduce) stepAmbient(ddt); else { camera.updateMatrixWorld(); if (fiestas) fiestas.paso(time, camera, size.h, 0, gente, null); gente.paso(0, camera, !!pie, size.h); if (sel.visible) selMat.opacity = 0.9; }
    const min = new Date().getMinutes();
    if (lightMode === 'auto' && min !== lastLightMin) { lastLightMin = min; applyLight(); }
    // antes de dibujar: si cambia el nivel, el lienzo se vacía y hay que rellenarlo en esta misma imagen
    if (busy) { if (camMoving && !refined && !wasRefined && !document.hidden) reg.cuadro(real); } else if (!document.hidden && !anims.length && ready) reg.quieto(!refined && !want.length && detalleListo2(), (corto) => cronometra(renderer.getContext(), pinta, corto));
    paint(now);
    wasRefined = refined;
  }
  const detalleListo2 = () => !(Q.fino || Q.campo || pie) || detalleListo();
  const ro = new ResizeObserver(() => resize());
  ro.observe(host);
  const onVis = () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else if (running && !raf) { lastT = performance.now(); raf = requestAnimationFrame(loop); } };
  document.addEventListener('visibilitychange', onVis);
  stepAmbient(0); resize(); placeCamera(); applyLight();
  raf = requestAnimationFrame(loop);

  // ---------- fotos (miniaturas del catálogo y foto del pueblo) ----------
  function readTarget(w, h, render) {
    const ss = 2, rt = new THREE.WebGLRenderTarget(w * ss, h * ss);
    rt.texture.colorSpace = THREE.SRGBColorSpace;
    renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear();
    render();
    const buf = new Uint8Array(w * ss * h * ss * 4);
    renderer.readRenderTargetPixels(rt, 0, 0, w * ss, h * ss, buf);
    renderer.setRenderTarget(null); rt.dispose();
    const big = document.createElement('canvas'); big.width = w * ss; big.height = h * ss;
    const bg = big.getContext('2d'), img = bg.createImageData(w * ss, h * ss), row = w * ss * 4;
    for (let y = 0; y < h * ss; y++) img.data.set(buf.subarray((h * ss - 1 - y) * row, (h * ss - y) * row), y * row);
    bg.putImageData(img, 0, 0);
    const out = document.createElement('canvas'); out.width = w; out.height = h;
    return { out, big };
  }
  const thumbScene = new THREE.Scene();
  const tHemi = new THREE.HemisphereLight(0xFFF8EE, 0xBBA686, 1.7), tSun = new THREE.DirectionalLight(0xFFF2DE, 2.5);
  tSun.castShadow = true; tSun.shadow.mapSize.set(512, 512); tSun.shadow.bias = -0.0005; tSun.shadow.normalBias = 0.01;
  thumbScene.add(tHemi, tSun);
  const tCam = new THREE.PerspectiveCamera(28, 1, 0.1, 60);
  const tGround = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshLambertMaterial({ color: 0xB4BE82 }));
  tGround.rotation.x = -Math.PI / 2; tGround.position.y = -0.002; tGround.receiveShadow = true; thumbScene.add(tGround);
  function thumb(id, v = 0, mini = false) {
    const key = id + (byId[id].caras && v >= 1000 ? `:${Math.floor(v / 1000)}` : '') + (mini ? ':m' : ''); if (thumbCache.has(key)) return thumbCache.get(key);
    const b = byId[id]; let g, w, d, hgt;
    if (b.street) { // un trocito de calle en ángulo
      const c = [[0, 1], [1, 1], [2, 1], [1, 2], [1, 0]], has = (x, y) => c.some((q) => q[0] === x - 20 && q[1] === y - 20);
      g = streetMesh(c.map((q) => [q[0] + 20, q[1] + 20, id]), (x, y) => (has(x, y) ? id : null), landMat); g.matrixAutoUpdate = true; g.position.set(-cellX(21), 0, -cellX(21)); w = d = 1.5; hgt = 0.2;
    } else { const m = model(id, v, mini), D = dims(b, 0, mini); g = new THREE.Mesh(m.geo, cityMat); g.castShadow = g.receiveShadow = true; w = D[0] * CELL; d = D[1] * CELL; hgt = m.h; if (id === 'noria') { const wh = new THREE.Mesh(whG, cityMat); wh.position.y = 0.96; g.add(wh); } }
    const s = Math.max((w + d) * 0.62, hgt * 0.95, 0.5) + 0.1;
    thumbScene.add(g); tGround.scale.set(w + 0.08, d + 0.08, 1); uGlow.value.set(0x3E4A53);
    tSun.position.set(2.2 * s, 4 * s, 3 * s); Object.assign(tSun.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 0.2, far: 11 * s }); tSun.shadow.camera.updateProjectionMatrix();
    tCam.position.set(1.62 * s, 1.75 * s + hgt * 0.4, 2.25 * s); tCam.lookAt(0, hgt * 0.4, 0);
    const { out, big } = readTarget(144, 144, () => { renderer.shadowMap.needsUpdate = true; renderer.render(thumbScene, tCam); });
    thumbScene.remove(g); if (b.street) g.geometry.dispose();
    if (L) uGlow.value.set(L.glow);
    out.getContext('2d').drawImage(big, 0, 0, 144, 144);
    const url = out.toDataURL('image/png'); thumbCache.set(key, url);
    return url;
  }
  // Foto del pueblo para la pantalla de inicio: siempre de día y encuadrando lo construido
  function snapshot() {
    const w = 640, h = 380, D = LIGHTS.tarde;
    frameTown();
    const c = new THREE.PerspectiveCamera(30, w / h, 0.5, 900), az = 0.62, el = 0.62, ext = HOME.dist * Math.tan(hfov() / 2), d = clamp(ext * 2.1, 9, 46);
    const y0 = lookY(HOME.x, HOME.z); c.position.set(HOME.x + d * Math.cos(el) * Math.sin(az), y0 + d * Math.sin(el), HOME.z + d * Math.cos(el) * Math.cos(az)); c.lookAt(HOME.x, y0 + 0.1, HOME.z); land.place(c.position.x, c.position.y, c.position.z, 700); c.updateMatrixWorld();
    const off = [sel, markM, ghost].filter((o) => o && o.visible), dim = uDim.value, gr0 = uGrid.value; off.forEach((o) => { o.visible = false; }); uDim.value = uGrid.value = 0;
    const fogN = scene.fog.near, fogF = scene.fog.far; scene.fog.near = d * 1.35 + 16; scene.fog.far = d * 2.6 + 190;
    setLightValues(D, false); if (haloM) haloM.visible = false;
    drawShadows({ x: HOME.x, y: y0, z: HOME.z, az, el, dist: d }); bin(c, 260000);
    const { out, big } = readTarget(w, h, () => renderer.render(scene, c));
    setLightValues(L, false); scene.fog.near = fogN; scene.fog.far = fogF; uDim.value = dim; uGrid.value = gr0; land.place(camera.position.x, camera.position.y, camera.position.z, 700); off.forEach((o) => { o.visible = true; });
    const g = out.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, D.bg[0]); gr.addColorStop(1, D.bg[1]);
    g.fillStyle = gr; g.fillRect(0, 0, w, h); g.drawImage(big, 0, 0, w, h);
    dirty = binDirty = shadowsDirty = true;
    try { return out.toDataURL('image/jpeg', 0.82); } catch (e) { return null; }
  }

  // ---------- API ----------
  return {
    setTown, draft, select, preview, mark, focus, plots(l) { land.plots(l); dirty = true; }, harvestFx, thumb, snapshot, showGrid,
    andar, get pie() { return pie; },
    // Lo que tiene cerca quien mira, para el sonido (js/ambiente.js). Las personas, en metros; lo demás, en unidades del pueblo
    oye: () => ({ t: T, pie: pie && pie.paseo.e, cur, noche: L ? L.lamp : 0, gente: gente.lista, corros: gente.corros, fuentes: props.water, nidos: props.storks, quieto: reduce, banda: fiestas ? fiestas.banda() : null, sueltos: agents.map((a) => ({ cl: KINDS[a.k].cl, x: a.x, z: a.z, quieto: a.wait > 0 })) }),
    // Dónde cae en la pantalla la puerta de un edificio, y a qué distancia: para el letrero de «Tu casa»
    letrero(k) { const r = recs.find((q) => q.k === k); if (!r || !pie) return null; const q = pie.puerta(r) || { x: r.x, z: r.z }, v = new THREE.Vector3(q.x, r.y + 0.27, q.z), d = Math.hypot(q.x - camera.position.x, q.z - camera.position.z); v.applyMatrix4(camera.matrixWorldInverse); const de = v.z < -0.02; v.applyMatrix4(camera.projectionMatrix); return { x: ((v.x + 1) / 2) * size.w, y: ((1 - v.y) / 2) * size.h, de, d, p: q }; },
    setInset(px) { if (pie) return; insetGoal = Math.max(0, px); if (reduce) { inset = insetGoal; applyProjection(); placeCamera(); } binDirty = dirty = true; },
    zoom(f) { goal.dist *= f; clampGoal(); syncCur(); dirty = true; },
    rotate(dir) { goal.az += (dir * Math.PI) / 4; syncCur(); dirty = true; },
    // Los vecinos que quieren algo (ver gente.js) · retiene(n, seg): se queda quieto y atento mientras se habla con él; con 0, sigue su camino · trae(n): a pie, lo pone delante
    avisos(m) { gente.avisos(m); dirty = true; },
    retiene(n, seg) { const q = gente.mio('#' + n); if (!q) return false; if (seg) gente.llama(q.p, seg); else gente.deja(q.p); return true; },
    trae(n) { return !!pie && gente.trae(n); },
    // Deja de acompañar a nadie y se aleja lo justo para construir
    aparta(min) { sigue = null; goal.dist = Math.max(goal.dist, min); goal.el = Math.max(goal.el, 0.72); clampGoal(); inertia = { x: 0, z: 0, az: 0 }; syncCur(); dirty = true; },
    // La cámara acompaña a uno de los personajes propios, o a un vecino, hasta que se arrastra el mapa
    sigue(id) { const q = id && gente.mio(id); sigue = q ? id : null; if (!q) return false; Object.assign(goal, { x: q.x, z: q.z, dist: Math.min(goal.dist, 1.9), el: Math.min(goal.el, 0.5) }); clampGoal(); despeja(); inertia = { x: 0, z: 0, az: 0 }; syncCur(); dirty = true; return true; },
    home() { sigue = null; frameTown(); Object.assign(goal, { x: HOME.x, z: HOME.z, az: Math.round((goal.az - HOME.az) / PI2) * PI2 + HOME.az, el: HOME.el, dist: HOME.dist }); clampGoal(); inertia = { x: 0, z: 0, az: 0 }; syncCur(); dirty = true; },
    calidad() { for (const k in regs) regs[k].empieza(); applyQuality(true); ensaya(reg); }, get reg() { return reg; }, caida, // al cambiar el ajuste «Gráficos» · el regulador en uso · si la vez anterior se cayó
    setLight(m) { lightMode = m; applyLight(); return LIGHT_NAMES[m] || ''; },
    get light() { return lightMode; },
    // casilla que queda en el centro de lo que se ve
    center() { const h = size.h - inset, g = terrain(T), c = cellAt(rect.left + size.w / 2, rect.top + h * 0.52, goal); if (c && g.mine(c[0], c[1])) return c;
      const E = 0.3; return [toCell(clamp(goal.x, area.x0 + E, area.x1 - E)), toCell(clamp(goal.z, area.z0 + E, area.z1 - E))]; },
    // para pruebas automáticas
    stats() { renderer.info.autoReset = true; const i = pinta() || renderer.info.render; return { trees: land.stats, tris: i.triangles, calls: i.calls, q: reg.n, objs: recs.length, agents: agents.length, gente: gente.lista.length, cuerpos: gente.cuerpos, ...binStats }; },
    screenOf(x, y) { camera.updateMatrixWorld(); const v = new THREE.Vector3(cellX(x), height(cellX(x), cellX(y)), cellX(y)).project(camera), r = canvas.getBoundingClientRect(); return [r.left + ((v.x + 1) / 2) * r.width, r.top + ((1 - v.y) / 2) * r.height]; },
    // Lleva la cámara a lo que hay que ver en la fiesta. Sin calles para el desfile ni sitio para el belén, no hay nada: devuelve false
    get fiestas() { return fiestas; }, get ermita() { return ermita; }, verFiesta() {
      const s = fiestas && fiestas.sitio, f = fiestas && !pie && quien('desfile');
      if (f) { sigue = 'desfile'; rumbo = null; vuelta = 0; Object.assign(goal, { x: f.x, z: f.z, az: goal.az + angDiff(f.a + 0.35 - goal.az), el: 0.5, dist: size.w > size.h ? 3.2 : 2.5 }); // y gira con ella en las esquinas
        clampGoal(); despeja(); inertia = { x: 0, z: 0, az: 0 }; syncCur(); dirty = true; return true; }
      if (!s || pie) return false; sigue = null; const tv = Math.tan((baseFov * DEG) / 2), dist = clamp(Math.max((s.alto || 0.8) / tv, (s.ancho || 0.72) / (tv * (size.w / size.h))), 2.2, s.ancho ? 7 : 3.6);
      // de frente y bajo; si un tejado tapa algún punto, un poco de lado o desde más arriba
      const libre = (az, el) => s.mira.every(([x, y, z]) => { const X = s.bx + Math.sin(az) * Math.cos(el) * dist, Z = s.bz + Math.cos(az) * Math.cos(el) * dist, Y = s.y + Math.sin(el) * dist; for (let i = 1; i <= 24; i++) { const t = i / 24, a = lerp(x, X, t), b = lerp(z, Z, t), c = lerp(y, Y, t); if (recs.some((r) => !(r.o.b === 'plaza') && Math.abs(a - r.x) < r.w / 2 && Math.abs(b - r.z) < r.d / 2 && c < r.y + r.h)) return false; } return true; });
      let m = [0.2, 0.75]; busca: for (const el of [0.34, 0.45, 0.58, 0.75]) for (const az of [0.2, -0.2, 0.5, -0.5, 0.8, -0.8]) if (libre(s.a + az, el)) { m = [az, el]; break busca; }
      Object.assign(goal, { x: s.bx, z: s.bz, az: goal.az + angDiff(s.a + m[0] - goal.az), el: m[1], dist }); clampGoal(); inertia = { x: 0, z: 0, az: 0 }; syncCur(); dirty = true; return true;
    },
    camara(q) { if (q) { framed = true; frameTown(); Object.assign(goal, q); clampGoal(); Object.assign(cur, goal); placeCamera(); binDirty = shadowsDirty = dirty = true; } return { ...goal }; },
    dbg: { cur, goal, get gente() { return gente; }, get agents() { return agents; }, get walkSet() { return walkSet; }, paint, camera, limits: () => [MIN_DIST, maxDist()], lockQuality(n = reg.n) { for (const r of [regs.pueblo, regs.pie]) { r.cuadro = r.quieto = () => {}; Object.defineProperty(r, 'n', { value: n, configurable: true }); r.empieza = () => n; } applyQuality(); }, get reg() { return reg; }, step: stepAmbient, edgePan, stop() { cancelAnimationFrame(raf); raf = 0; running = false; }, tick(dt) { refine(1e9); stepCamera(dt); stepAnims(dt); stepGhost(dt); stepAmbient(dt); paint(performance.now()); } },
    destroy() {
      if (!R3.lost) ensayado(); if (pie) { pie.paseo.para(); pie = null; } uPie.value = 0; running = false; cancelAnimationFrame(raf); raf = 0; ro.disconnect(); nombres.suelta(); placas.suelta(); gente.suelta(); gente = null; animales.suelta(); if (fiestas) fiestas.suelta(); ermita.suelta();
      document.removeEventListener('visibilitychange', onVis);
      canvas.removeEventListener('pointerdown', onDown); canvas.removeEventListener('pointermove', onMove); canvas.removeEventListener('pointerup', onUp); canvas.removeEventListener('pointercancel', onUp);
      canvas.removeEventListener('wheel', onWheel); canvas.removeEventListener('contextmenu', ctxMenu);
      const shared = new Set([cityMat, landMat, ghostMat, smokeMat]);
      for (const b of batches.values()) if (b.im) b.im.dispose();
      const seen = new Set([...batches.values()].map((b) => b.m.geo)); // la geometría de los edificios se guarda entre visitas
      for (const b of batches.values()) b.m.geo.dispose(); // se libera la memoria de la gráfica; se vuelve a subir al entrar
      land.destroy(); scene.traverse((o) => { if (o.isInstancedMesh) o.dispose(); if (o.geometry && !seen.has(o.geometry)) o.geometry.dispose(); if (o.material && !shared.has(o.material)) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } });
      if (sun.shadow.map) sun.shadow.map.dispose(); if (tSun.shadow.map) tSun.shadow.map.dispose();
      haloT.dispose(); coin.dispose(); sombraHojas.dispose(); if (hierba) hierba.suelta(); if (mHierba) mHierba.dispose(); if (R3.acabado) { R3.acabado.suelta(); R3.acabado = null; } renderer.renderLists.dispose(); canvas.remove();
    },
  };
}
