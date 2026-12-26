// Vista 3D del pueblo: la cámara, los edificios, los vecinos y los gestos. El suelo, el río y el campo están en pueblo-paisaje.js.
// Gestos: un dedo arrastra el terreno, dos dedos acercan, giran e inclinan; tocar elige una casilla o un edificio.
// Para que vaya fluido con el pueblo lleno: los edificios iguales se dibujan de una vez (InstancedMesh), lo que
// queda fuera de la pantalla no se dibuja, y de lejos se usan modelos sencillos (ver «Edificios por lotes»).
import * as THREE from './lib/three.min.js';
import { model, modelKey, Builder, PAL, engalana } from './pueblo-modelos.js';
import { crearFiestas, decorado } from './pueblo-fiestas.js';
import { crearActo } from './pueblo-actos.js';
import { crearPalco } from './coro/palco.js';
import { crearTribuna } from './pueblo-tribuna.js';
import { crearTemas } from './temas/temas3d.js';
import { crearRedPueblo } from './pueblo-red.js';
import { crearErmita } from './pueblo-ermita.js';
import { wheel, cabin } from './pueblo-modelos2.js';
import './pueblo-modelos3.js';
import './pueblo-modelos4.js';
import './pueblo-modelos5.js';
import './pueblo-modelos6.js';
import { N, CELL, STREETS, K_ERMITA, byId, dims, objDims, cells, groundOf, plantaDe, sueloObj, terrain, enErmita } from './pueblo-datos.js';
import { plazaDeMuestra } from './pueblo-plazas.js';
import { crearSuelto } from './pueblo-suelto.js';
import { crearMarcas } from './libre/marcas.js';
import { MODELOS } from './libre/fachadas.js';
import { planoDe } from './libre/planos.js';
import { solarDe, aspecto, hayPlano } from './libre/hogar.js';
import { fuera } from './libre/casa-fuera.js';
import { aGeo } from './libre/malla.js';
import { crearRed } from './libre/trazado.js';
import { cajaDe, pisadas } from './libre/casillas.js';
import { sueloCalles, muestraDe } from './libre/suelos.js';
import { HALF, PS, NP, K, cellX, toCell, hash2, smooth } from './pueblo-terreno.js';
import { crearPaseo, camino, encerrado, despeja as sacaDe } from './andar.js';
import { calzada } from './pueblo-pie.js';
import { crearRotulosCalle } from './pueblo-rotulos.js';
import { crearEntradas } from './visitas/visitas.js';
import { crearToma, escenaDe } from './pueblo-toma.js';
import { preparaDetalle, detalleListo, preparaHojas, sombraDeHojas, crearHierba, uPie, uNube, uSoplo, uLejosDet, uViento, uCielo, uSol, uSolCol, uNoche } from './pueblo-cerca.js';
import { regulador, cronometra, puntos, seCayo, ensaya, ensayado } from './calidad.js';
import { crearAcabado, admiteAcabado } from './acabado.js';
import { creaGente } from './gente.js';
import { vecino, ELENA } from './gente-vecinos.js';
import { crearNombres } from './gente-tarjeta.js';
import { crearSenales, ruta as guiar } from './pueblo-guia.js';
import { crearAnimales, CLASES } from './pueblo-animales.js';
import { LIGHTS, LIGHT_NAMES, lightAt, cityShader, uGlow, uTint } from './pueblo-luz.js';
import { createLandscape, makeLandMat, streetMesh, uGrid, uGridCol, uDim, uTime } from './pueblo-paisaje.js';

const DEG = Math.PI / 180, PI2 = Math.PI * 2;
const DIAFANOS = new Set(['campo', 'jardin']); // lo que no tapa lo que hay detrás
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t, _blanco = new THREE.Color(0xFFFFFF);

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


// ---------------- Materiales ----------------
let cityMat, landMat, calleMat, ghostMat, smokeMat;
function makeMaterials() {
  cityMat = cityShader(new THREE.MeshLambertMaterial({ vertexColors: true }), false);
  ghostMat = cityShader(new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.85, depthWrite: true }), true);
  landMat = makeLandMat(); calleMat = Object.assign(makeLandMat(), { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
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
  const suelto = crearSuelto({ grupo: town, calleMat, cityMat, piedraMat: landMat, fiesta: opts.fiesta || '' }); // calles y casas sin cuadrícula
  const fx = new THREE.Group(); scene.add(fx);
  const casa = crearEntradas({ grupo: town, mat: cityMat, renderer, lote: suelto.lote, quieto: reduce, quien: opts.titular, calidad: () => ({ fino: !!Q.fino, interior: Q.niv.interior ?? Q.niv.edificios, gente: Q.niv.gente }), cambia: () => { esconde(); shadowsDirty = binDirty = dirty = true; if (pie) applyProjection(); } }); // la casa o el edificio en el que se entra paseando
  gente = creaGente({ grupo: scene, quieto: reduce, ropa: /^(navidad|reyes)/.test(opts.fiesta || '') ? 'abrigo' : (opts.fiesta || '').split(':')[0] || null, avisa: () => { dirty = true; }, donde: opts.donde }); gente.propios(opts.propios ? opts.propios() : []); if (opts.avisos) gente.avisos(opts.avisos());
  // Los nombres de las calles: desde arriba, a lo largo de cada una; paseando, en azulejos en las esquinas. Mientras se coloca algo no salen
  const callejas = crearRotulosCalle({ grupo: town, mat: cityMat, caja: host, suelo: (x, z) => G.at(x, z), recs: () => recs, geo: (r) => hiOf(r).geo, lote: suelto.lote, quieto: reduce, avisa: (sombra) => { dirty = true; if (sombra) shadowsDirty = true; },
    ocupado: (x, z) => { const i = toCell(z) * N + toCell(x); return map[i] < 0 || G.wet(i) || edificioEn(x, z) > 0 || !!(suelto.red && suelto.red.calleEn(x * 10, z * 10, 'f', 0.05)) || land.tronco(x, z, 0.03) || suelto.plazas.choca(x, z, 0.03) || ermita.tiene(i); } });
  let botones = [], miraB = 0; const tapan = () => { const n = performance.now(); if (opts.tapan && n - miraB > 500) { miraB = n; const o = host.getBoundingClientRect(); botones = opts.tapan().map((e) => { const r = e.getBoundingClientRect(); return [r.left - o.left, r.top - o.top, r.right - o.left, r.bottom - o.top]; }); } return botones; }; // lo que tapan los botones y las bandejas
  const rotulaCalles = () => { if (pie || palco || !T) { callejas.arriba(false, camera, cur, 0, 0, []); return; } callejas.arriba(!gridOn && !ghost && cur.dist < 62, camera, cur, size.w, size.h, callejas.hay ? [...tapan(), ...placas.cajas, ...nombres.cajas] : []); };
  // Por dónde puede ir el rótulo de quien juega: sin meterse debajo de los botones de arriba (rincon: hasta dónde llegan) ni del panel de abajo
  let hueco = null, huecoT = 0; const marco = () => { const t = performance.now(); if (opts.hueco && t - huecoT > 400) { huecoT = t; hueco = opts.hueco(); } const q = hueco, y1 = Math.min(size.h - (insetGoal ? insetGoal + 34 : 168), q ? q.abajo - 30 : 1e4), y0 = q ? 100 : 178; return { x0: 64, x1: size.w - 128, y0, y1: Math.max(y1, y0 + 60), rincon: q && q.y ? q : null }; };
  const placas = crearNombres(host, reduce, 'sitios'), nombres = crearNombres(host, reduce), rotula = () => nombres.pon((!pie && (gridOn || ghost)) || palco || enCasa() || (pie && pie.toma) ? [] : gente.rotulos(camera, size.w, size.h, (x, z) => edificioEn(x, z) > 0, marco())); let sigue = null; // sigue: el personaje al que acompaña la cámara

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
  function ojear() { let e = pie.paseo.e; if (pie.toma) { camera.updateMatrixWorld(); const m = camera.matrixWorld.elements, p = camera.position; e = { x: p.x, y: p.y, z: p.z, giro: Math.atan2(m[8], m[10]) }; } Object.assign(cur, { x: e.x - Math.sin(e.giro) * LEJOS, z: e.z - Math.cos(e.giro) * LEJOS, y: e.y - 0.15, az: e.giro, el: 0.1, dist: LEJOS }); scene.fog.near = 12; scene.fog.far = Q.campo ? 290 : 210; land.place(camera.position.x, camera.position.y, camera.position.z, 700); const R = Q.hierba; hierba.g.visible = R > 0; if (R) hierba.pon(e.x - Math.sin(e.giro) * R * 0.55, e.z - Math.cos(e.giro) * R * 0.55, R, matojo); }
  let hierba = null; const matojo = (x, z) => { const i = toCell(z) * N + toCell(x); if (!pie.limpio(x, z) || ermita.tiene(i) || (fiestas && fiestas.ocupa(i))) return null; const c = land.verde(x, z); return c && { c, y: G.at(x, z) }; };
  // Lo que se pisa andando: el mismo suelo para pasear y para mandar al personaje desde arriba
  const senales = crearSenales({ grupo: scene, suelo: (x, z) => G.at(x, z), quieto: reduce });
  function senala(dt) { const y = !pie && !palco && gente.yo; senales.pon(y && (y.ruta || (opts.espera && opts.espera())) ? y : null, y && y.ruta, cur.dist, dt); }
  const pisada = () => calzada({ recs, map, suelo: G.at, agua: G.wet, area: alcance(), tronco: (x, z, r) => land.tronco(x, z, r) || suelto.plazas.choca(x, z, r) || callejas.choca(x, z, r) || ermita.choca(x, z, r) || (!!fiestas && fiestas.choca(x, z, r)) || acto.choca(x, z, r), modelo: (r) => r.lo.geo, suelto, casa, recinto: temas.campo });
  function andar(o = {}, lejos = 11) { // lejos: al volver arriba, desde qué distancia se mira como mucho
    if (!o) { if (!pie) return; sueltaToma(); pie.paseo.para(); const e = pie.paseo.e; Object.assign(goal, pie.vista, { x: e.x, z: e.z, dist: Math.min(pie.vista.dist, lejos) }); gente.vuelve(e.x, e.z, e.giro + Math.PI); pie = null; callejas.fuera(); casa.cierra(); hierba.g.visible = false; cambiaReg('pueblo'); setLightValues(L, false); camera.near = 0.5; camera.rotation.order = 'XYZ'; applyProjection(); clampGoal(); Object.assign(cur, goal); placeCamera(); shadowsDirty = binDirty = dirty = true; return; }
    const v = pisada(), cb = o;
    const suya = o.k !== -1 ? todos().find((r) => r.k === o.k) : null; let en = o.en || null; if (en && !v.mundo.libre(en.x, en.z)) { const q = enLaCalle(v.mundo, en.x, en.z); en = q && { ...en, ...q }; }
    if (!en && suya) { const q = v.puerta(suya); if (q) en = o.desde === 'casa' ? { x: q.x, z: q.z } : enLaCalle(v.mundo, q.x, q.z) || { x: q.x, z: q.z }; if (en) en.giro = despejado(v.mundo, en.x, en.z, o.desde === 'casa' ? q.giro + Math.PI : null); }
    if (!en) { const st = walk.length ? walk : [toCell(HOME.z) * N + toCell(HOME.x)]; let m = null, mv = 1e9; for (const i of st) { const x = red.X(i), z = red.Z(i), d = Math.hypot(x - HOME.x, z - HOME.z); if (d < mv && v.mundo.libre(x, z)) { mv = d; m = { x, z }; } } if (!m) for (let r = 0; r < 8 && !m; r += 0.2) for (let g = 0; g < 16 && !m; g++) { const x = HOME.x + Math.sin(g * 0.3927) * r, z = HOME.z + Math.cos(g * 0.3927) * r; if (v.mundo.libre(x, z)) m = { x, z }; } if (!m) return false; en = { ...m, giro: despejado(v.mundo, m.x, m.z, null) }; }
    if (encerrado(v.mundo, en.x, en.z)) { const q = enLaCalle(v.mundo, en.x, en.z) || sacaDe(v.mundo, en.x, en.z, 3); if (q) en = { ...en, ...q, giro: despejado(v.mundo, q.x, q.z, en.giro) }; } // si se quedó dentro de un edificio que ya está cerrado, o en un patio sin salida, empieza en la calle
    select(null); preview(null); showGrid(false); uDim.value = 0; inset = insetGoal = 0;
    const paseo = crearPaseo({ cam: camera, canvas, mundo: v.mundo, tocar: tocarPie, cambia: () => { dirty = true; }, quieto: reduce, lente: () => { if (pie) { applyProjection(); binDirty = dirty = true; } }, alZoom: cb.zoom });
    pie = { paseo, vista: { ...goal }, puerta: v.puerta, esta: v.esta, limpio: v.limpio, mundo: v.mundo, cb, meta: null, era: '' }; v.esta(en.x, en.z); cambiaReg('pie'); hierba.olvida(); applyProjection(); setLightValues(L, false); paseo.empieza(en); ojear(); shadowsDirty = binDirty = dirty = true; return true;
  }
  // Hacia dónde se ve más lejos; con giro, solo entre las direcciones que no se aparten mucho de él
  function despejado(m, x, z, giro) { let b = 0, bv = -1; for (let i = 0; i < 32; i++) { const g = (i / 32) * PI2, dx = -Math.sin(g), dz = -Math.cos(g); let l = 0; while (l < 7 && m.libre(x + dx * (l + 0.08), z + dz * (l + 0.08))) l += 0.08; let c = 0; for (let t = 0.5; t <= l; t += 0.5) { const k = toCell(z + dz * t) * N + toCell(x + dx * t); if (map[k] < 0) c++; } const v = Math.min(l, 5) + c * 0.45 - (giro == null ? 0 : (1 - Math.cos(g - giro)) * 1.4); if (v > bv) { bv = v; b = g; } } return b; }
  // Por dónde se llega a un edificio (k) o a un punto en metros (p). v: por dónde se puede andar, de calzada()
  const aDonde = (v, { k = -1, p = null }) => { const r = k >= 0 ? recs.find((q) => q.k === k) : null, e = k === K_ERMITA && ermita.caja; return r ? v.puerta(r) || { x: r.x, z: r.z } : e ? { x: e.x, z: e.z } : p && { x: p[0] / 10, z: p[1] / 10 }; };
  // La calle más cercana a una puerta
  function enLaCalle(m, x, z) { let b = null, bv = 2.2; for (const i of walk) { const X = red.X(i), Z = red.Z(i), d = Math.hypot(X - x, Z - z); if ((walkSet[i] === 1 || i >= N * N) && d < bv && m.libre(X, Z)) { bv = d; b = { x: X, z: Z }; } } return b; }
  // ---------- entrar en una casa a medida o en un edificio (js/visitas) ----------
  // Los edificios y, si está construida, la ermita del campo, que va aparte
  const todos = () => (ermita.rec ? [...recs, ermita.rec] : recs);
  // Primero se va hasta su puerta; cuando está abierta, unos pasos hacia dentro. Si la persona se para por el camino, ahí se queda
  function entrar(r) {
    const c = casa.ficha(r), e = pie.paseo.e, abierta = c && casa.abierta && casa.abierta.c.id === c.id, q = !c ? null : r.libre || !abierta ? pie.puerta(r) : casa.calle(e.x, e.z); if (!q) return false; q.giro = r.libre || !abierta ? q.giro : q.giro + Math.PI; const ya = Math.hypot(q.x - e.x, q.z - e.z) < 0.16, lista = casa.abierta && casa.abierta.c.id === c.id; pie.meta = null; if (ya && lista) return adentro(); if (!ya && !pie.paseo.ve(q.x, q.z, q.giro)) return false; e.frenado = false; pie.meta = { id: c.id }; marca(q.x, q.z);
    if (!lista) casa.abre(c).then(() => { if (!pie || !casa.abierta) return; pie.esta(e.x, e.z); }); return true;
  }
  function adentro() { const e = pie.paseo.e, q = casa.zaguan(e.x, e.z); return !!q && pie.paseo.ve(q[0], q[1], casa.mirando(q[0], q[1]) ?? casa.calle(e.x, e.z).giro + Math.PI); }
  function seguir() { const m = pie.meta, e = pie.paseo.e; if (!m || e.ruta) return; if (e.frenado) { pie.meta = null; return; } if (!casa.abierta || casa.abierta.c.id !== m.id) return; pie.meta = null; adentro(); }
  // En el campo de fútbol: hasta un punto de dentro, por la entrada si se viene de la calle. b: [x, z] · asiento: dónde sentarse al llegar
  function alCampo(b, asiento = null, giro = null) {
    const C = temas.campo, e = pie.paseo.e, den = C.pisa(e.x, e.z) !== undefined; if (e.sentado) pie.paseo.levanta(); let r = []; if (!den) { const q = C.calle(); r = camino(pie.mundo, e.x, e.z, q.x, q.z) || []; if (!r.length || Math.hypot(r[r.length - 1][0] - q.x, r[r.length - 1][1] - q.z) > 0.12) return false; }
    const L = C.camina(den ? [e.x, e.z] : null, b); if (!L) return false; e.ruta = [...r.slice(1), ...L]; e.final = giro; e.girando = null; e.frenado = false; pie.meta = asiento && { asiento }; dirty = true; return true;
  }
  // Sale a la calle, o sube o baja a la planta k
  function salir() { if (pie && temas.campo.estado(pie.paseo.e.x, pie.paseo.e.z)) { const q = temas.campo.calle(), e = pie.paseo.e; if (e.sentado) pie.paseo.levanta(); const L = temas.campo.camina([e.x, e.z], [q.x + Math.sin(q.giro) * -0.055, q.z + Math.cos(q.giro) * -0.055]); if (!L) return false; e.ruta = [...L, [q.x, q.z]]; e.final = q.giro + Math.PI; e.frenado = false; pie.meta = null; dirty = true; return true; } if (!pie || !casa.abierta) return false; const e = pie.paseo.e, q = casa.calle(e.x, e.z); if (casa.pies > 1.6) { const r = casa.escalera(pie.mundo, e.x, e.z, 0); if (!r) return false; e.ruta = r.ruta; e.final = null; pie.meta = { sale: 1 }; e.frenado = false; dirty = true; return true; } if (q.antes && Math.hypot(q.antes[0] - q.x, q.antes[1] - q.z) < Math.hypot(e.x - q.x, e.z - q.z) - 0.03 && pie.paseo.ve(q.antes[0], q.antes[1], q.giro)) { e.ruta.push([q.x, q.z]); return true; } if (pie.paseo.ve(q.x, q.z, q.giro)) return true; Object.assign(e, { x: q.x, z: q.z, giro: q.giro, ruta: null }); dirty = true; return true; } // y si no encuentra el camino, se la pone fuera
  function planta(k) { if (!pie || !casa.abierta) return false; const e = pie.paseo.e, r = casa.escalera(pie.mundo, e.x, e.z, k); if (!r) return false; e.ruta = r.ruta; e.final = r.giro; e.frenado = false; pie.meta = null; dirty = true; return true; }
  // Al acercarse de frente a la puerta de un edificio en el que se puede entrar, se va preparando
  let mirado = 0; function llegando(dt) {
    if ((mirado -= dt) > 0) return; mirado = 0.3; const e = pie.paseo.e; if (casa.haciendo || enCasa() || pie.meta) return; let m = null, md = 0.62;
    for (const r of todos()) { const d0 = Math.hypot(r.x - e.x, r.z - e.z); if (d0 > r.rad + 0.8 || !casa.ficha(r) || r.libre || (pie.cb.suya && pie.cb.suya(r.k))) continue; const en = casa.adentro(r), x = (en ? en[0] : r.x + Math.sin(r.a) * r.ld * 0.4) - e.x, z = (en ? en[1] : r.z + Math.cos(r.a) * r.ld * 0.4) - e.z, d = Math.hypot(x, z); if (d < md && (-Math.sin(e.giro) * x - Math.cos(e.giro) * z) / (d || 1) > 0.35) { md = d; m = r; } }
    if (m && casa.visita !== m) casa.abre(casa.ficha(m)).then(() => { if (pie && casa.abierta) pie.esta(e.x, e.z); });
  }
  function pasoCasa(dt) {
    llegando(dt);
    const e = pie.paseo.e; pie.esta(e.x, e.z); if (pie.meta && pie.meta.sale) { if (e.frenado) pie.meta = null; else if (!e.ruta) { pie.meta = null; salir(); } } else if (pie.meta && pie.meta.pide) { if (!e.ruta) alMostrador(dt); } else if (pie.meta && pie.meta.asiento) { if (!e.ruta) { const m = pie.meta; if (e.frenado) pie.meta = null; else if (m.usa) alAsiento(dt); else { pie.meta = null; pie.paseo.sienta(m.asiento); } } } else seguir(); atendida();
    const C = temas.campo.estado(e.x, e.z); if (!casa.abierta) { const f = C ? JSON.stringify(C) : ''; if (f !== pie.era) { pie.era = f; if (pie.cb.casa) pie.cb.casa(C); } return false; }
    const mov = casa.paso(dt, e.x, e.z, camera, size.h); if (casa.vivo) dirty = true; if (mov) { shadowsDirty = true; dirty = true; } if (!pie.meta && !casa.cerca(e.x, e.z, 14)) casa.cierra(); // al alejarse, vuelve a ser una más
    const s = C || casa.estado(e.x, e.z), f = JSON.stringify(s); if (f !== pie.era) { const den = pie.era && JSON.parse(pie.era); pie.era = f; if (!!den !== !!s || (den && s && den.dentro !== s.dentro)) shadowsDirty = binDirty = true; if (pie.cb.casa) pie.cb.casa(s); } return mov;
  }
  // Dónde se está, para el sonido: en el campo de fútbol, dentro de un edificio o delante de su puerta; null si en ninguno
  const sitioDe = (e) => (temas.campo.estado(e.x, e.z) ? { b: 'futbol', k: 'futbol', dentro: true, sala: null, puerta: 99, gente: [], donde: () => null } : casa.sitio(e.x, e.z));
  const enCasa = () => !!pie && !!casa.abierta && casa.es(pie.paseo.e.x, pie.paseo.e.z);
  // Lo que hay en un sitio que se visita: alguien, un asiento o algo que se usa
  // ---------- El personaje de Nuria, visto desde fuera ----------
  // Pide en un mostrador, se toma algo en una mesa, lee en un banco… Mientras, la cámara sale de sus ojos y la mira (js/pueblo-toma.js); al dejarlo, vuelve.
  // Quién la mueve: dentro de un edificio, js/visitas/protagonista.js; en un banco de la calle, js/gente.js
  const ojosEn = (q) => ({ ...q, y: pie.mundo.suelo(q.x, q.z) + (q.s ? q.s.y * pie.mundo.escala : pie.mundo.ojos), alza: 0 }), aviso = (k) => { if (pie && pie.cb.toma) pie.cb.toma(k); };
  function verla(N) {
    const e = pie.paseo.e, ojos = { x: e.x, y: e.y, z: e.z, giro: e.giro, alza: e.alza }; pie.paseo.para(); applyProjection();
    pie.toma = { N, T: crearToma({ cam: camera, ...N.vista(), ojos, fov0: camera.fov, quieto: reduce, alAcabar: (o) => { sueltaToma(); const P = pie.paseo; P.empieza(o); if (o.s) { P.sienta(o.s); Object.assign(P.e, { x: o.s.x, z: o.s.z, y: o.y, girando: null }); } P.paso(0); aviso('acaba'); } }) }; aviso('empieza'); dirty = true;
  }
  function sueltaToma() { const t = pie && pie.toma; if (!t) return; pie.toma = null; t.N.deja(); shadowsDirty = binDirty = dirty = true; }
  function dejaToma() { const t = pie && pie.toma; if (!t || t.T.vuelve) return false; t.T.cierra(ojosEn(t.N.donde())); aviso('vuelve'); dirty = true; return true; }
  function pasoToma(dt) { const t = pie.toma; if (!t.N.viva) { const e = pie.paseo.e; pie.toma = null; pie.paseo.empieza({ x: e.x, z: e.z, giro: e.giro }); aviso('acaba'); return true; } if (t.N.hecho) dejaToma(); const m = t.T.paso(dt); if (pie.toma) t.N.oculta(t.T.k < 0.36); return m; }
  const enEdificio = () => { const M = casa.nuria.mia; return { vista: casa.nuria.vista, donde: casa.nuria.donde, get viva() { return casa.nuria.mia === M && M.dentro; }, get hecho() { return M.hecho; }, deja: () => M.deja(), oculta: (v) => { M.ella.oculta = v; } }; };
  const enBanco = () => ({ get viva() { return !!gente.posada; }, hecho: false, deja: () => gente.levanta(), oculta: (v) => { gente.posada.oculta = v; }, donde: () => pie.banco,
    vista: () => { const U = 10, libre = (x, z) => edificioEn(x / U, z / U) <= 0 && pie.mundo.libre(x / U, z / U); return { escena: () => gente.posada && escenaDe(gente.posada, { y: 0.46, alto: gente.posada.puesto.alto }), a: (x, y, z) => [x / U, y / U, z / U], cabe: (x, y, z, solo) => (solo ? edificioEn(x / U, z / U) <= 0 : libre(x, z)), tapa: (a, b) => { for (let t = 0.1; t < 0.72; t += 0.06) if (!libre(a[0] + (b[0] - a[0]) * t, a[2] + (b[2] - a[2]) * t)) return true; return false; } }; } });
  // Ha llegado al mostrador: si su figura ya está hecha, se la ve desde fuera; si no, se la espera un momento, y sin personaje propio la atienden igual
  function alMostrador(dt) { const m = pie.meta, M = casa.nuria.mia; if (pie.paseo.e.frenado || !M || !M.sirve) { pie.meta = null; return; } if (M.ella && !M.lista && (m.t = (m.t || 0) + Math.max(dt, 0.016)) < 3) return; pie.meta = null; if (M.llega()) verla(enEdificio()); else pie.sola = true; }
  function atendida() { const M = casa.abierta && casa.nuria.mia; if (!M || !M.sirve || pie.toma || (pie.meta && pie.meta.pide)) return; if (!pie.sola || M.hecho) { M.deja(); pie.sola = false; } }
  // Ya está junto al asiento
  function alAsiento(dt) { const m = pie.meta, M = m.calle ? null : casa.nuria.mia, lista = m.calle ? gente.vestida : M && M.lista; if (!lista && (m.t = (m.t || 0) + Math.max(dt, 0.016)) < 3) return; pie.meta = null; const q = m.asiento; pie.paseo.e.sentado = null; if (m.calle) { pie.banco = { x: q.x, z: q.z, giro: q.giro + Math.PI, s: q }; if (gente.posa({ x: q.x * 10, y: m.y, z: q.z * 10, giro: q.giro, alto: m.alto }, m.usa)) { verla(enBanco()); return; } } else if (M && M.sienta(q.s, m.usa)) { verla(enEdificio()); return; } pie.paseo.sienta(q); }
  // El banco de la calle que hay bajo el dedo: { t, b, asiento }
  function bancoEn(P, d, tope) {
    let m = null; for (const b of props.bancos) { const X = P.x - b.x, Z = P.z - b.z; if (X * X + Z * Z > 9) continue; const e = b.e || 1, c = Math.cos(b.a), s = Math.sin(b.a), o = [X * c - Z * s, P.y - b.y, X * s + Z * c], v = [d.x * c - d.z * s, d.y, d.x * s + d.z * c]; let t0 = 0.03, t1 = m ? m.t : tope; [[-0.095 * e, 0.095 * e], [0, 0.095 * e], [-0.045 * e, 0.045 * e]].forEach(([a, z], i) => { if (Math.abs(v[i]) < 1e-6) { if (o[i] < a || o[i] > z) t1 = -1; return; } const p = (a - o[i]) / v[i], q = (z - o[i]) / v[i]; t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q)); }); if (t0 < t1) m = { t: t0, b, u: o[0] + v[0] * t0 }; }
    if (!m) return null; const { b } = m, e = b.e || 1, L = [m.u < 0 ? -1 : 1, m.u < 0 ? 1 : -1].filter((s) => !gente.fijo(`b${b.k}${s}`)); if (!L.length) return { t: m.t, b, asiento: null }; const c = Math.cos(b.a), n = Math.sin(b.a), en = (u, v) => ({ x: b.x + u * c + v * n, z: b.z - u * n + v * c }), u = L[0] * 0.04 * e; return { t: m.t, b, asiento: { ...en(u, 0.012 * e), y: 0.46 + 0.72, giro: b.a, ante: [0.055, 0.075, 0.1, 0.13].map((v) => en(u, v * e)).find((q) => pie.mundo.libre(q.x, q.z)) || null } };
  }
  // Se sienta en q y, con usa, hace algo allí (js/gente-faena.js). En la calle, antes va hasta el banco. Devuelve si se puede
  function usaAsiento(q, usa = null) {
    const e = pie.paseo.e, calle = !q.s; if (!usa && !calle) { pie.paseo.sienta(q); return true; } if (calle && Math.hypot(q.x - e.x, q.z - e.z) > 0.12) { if (!q.ante || !pie.paseo.ve(q.ante.x, q.ante.z)) return false; marca(q.ante.x, q.ante.z); } else { e.ruta = null; e.frenado = false; }
    const b = calle && props.bancos.find((k) => Math.hypot(k.x - q.x, k.z - q.z) < 0.1); pie.meta = { asiento: q, usa, calle, y: b ? b.y : 0, alto: b ? b.alto : 0 }; dirty = true; return true;
  }
  // Pide q (js/visitas/pedidos.js) a quien atiende: va hasta el mostrador mientras se lo preparan. Devuelve si hay sitio para ella
  function pideA(p, q, dice) { const e = pie.paseo.e; if (!enCasa() || pie.toma) return false; if (e.sentado) pie.paseo.levanta(); const r = casa.nuria.pide(p, q, e.x, e.z, dice); if (!r) return false; e.frenado = false; pie.sola = false; if (Math.hypot(r.x - e.x, r.z - e.z) > 0.012 && !pie.paseo.ve(r.x, r.z, r.giro)) { casa.nuria.mia.deja(); return false; } if (!e.ruta) e.girando = r.giro; pie.meta = { pide: 1 }; dirty = true; return true; }
  function toca2(q) { if (q.asiento && pie.cb.asiento && pie.cb.asiento(q.asiento, casa.nuria.asiento(q.asiento))) return; if (q.persona) { casa.llama(q.persona); if (pie.cb.vecino) pie.cb.vecino({ nombre: q.persona.nombre, n: q.persona.n, quien: q.persona, dice: casa.frase(q.persona) }); } else if (q.hace) { tragaClic(); q.hace(); } else pie.paseo.sienta(q.asiento); }
  // El clic que manda el móvil detrás del toque: si lo tocado abre una pantalla, caería en lo que haya debajo del dedo
  function tragaClic() { const f = (e) => { e.stopPropagation(); e.preventDefault(); fuera(); }, t = setTimeout(() => fuera(), 350), fuera = () => { clearTimeout(t); window.removeEventListener('click', f, true); }; window.addEventListener('click', f, true); }
  // Tocar a pie: el edificio, el vecino o el suelo que haya bajo el dedo
  function tocarPie(cx, cy) {
    pie.meta = null; if (enCasa()) { // dentro de una casa: el suelo que se vea, o lo más lejos que se pueda hacia ahí
      rect = canvas.getBoundingClientRect(); hitBox(cx, cy, []); const O = ray.ray.origin, d = ray.ray.direction, algo = casa.toca(O, d); if (algo) { toca2(algo); return; } const y0 = casa.suelo(pie.paseo.e.x, pie.paseo.e.z) ?? O.y - 0.152; let t = Math.min(1.4, d.y < -0.02 ? (y0 - O.y) / d.y : 0.7), x = O.x + d.x * t, z = O.z + d.z * t; for (let i = 0; i < 40 && !pie.mundo.libre(x, z); i++) { t *= 0.94; x = O.x + d.x * t; z = O.z + d.z * t; } if (pie.paseo.ve(x, z)) marca(x, z); return;
    }
    rect = canvas.getBoundingClientRect(); const su = nombres.toca(cx - rect.left, cy - rect.top), el1 = su && gente.mio(su.id); if (el1) { gente.llama(el1.p); if (pie.cb.vecino) pie.cb.vecino({ nombre: su.nombre, mio: el1.p.mio, n: el1.p.n, quien: el1.p }); return; } if (pie.cb.coro && enCoro(cx, cy, 5) && pie.cb.coro()) { tragaClic(); return; } const near = todos().filter((r) => Math.hypot(r.x - camera.position.x, r.z - camera.position.z) < 14 + r.rad); let k = null, best = 14;
    for (const [t0, r] of hitBox(cx, cy, near)) { if (t0 > best) break; if (r.libre) { best = t0; k = r; continue; } probe.geometry = r.lo.geo; probe.matrix.copy(r.m); probe.matrixWorld.copy(r.m); const q = ray.intersectObject(probe, false); if (q.length && q[0].distance < best) { best = q[0].distance; k = r; } }
    if (!k) hitBox(cx, cy, []); const P = ray.ray.origin, d = ray.ray.direction; let g = null; for (let t = 0.1; t < best; t += 0.02 + t * 0.012) if (P.y + d.y * t < pie.mundo.suelo(P.x + d.x * t, P.z + d.z * t)) { g = [P.x + d.x * t, P.z + d.z * t, t]; break; }
    const q = gente.toca(P, d, Math.min(g ? g[2] : best, 5)); let v = null, vd = q ? q.t : g ? g[2] : best; for (const a of agents) { const x = a.x - P.x, y = a.y + 0.05 - P.y, z = a.z - P.z, t = x * d.x + y * d.y + z * d.z; if (t > 0.05 && t < Math.min(vd, 5) && Math.hypot(x - d.x * t, y - d.y * t, z - d.z * t) < 0.06 + t * 0.012) { vd = t; v = a; } }
    const C = temas.campo, as = C.butaca(P, d); if (as && as.t < Math.min(best, g ? g[2] : 99) + 0.06 && (!q || q.t > as.t - 0.02) && Math.hypot(P.x - as.sitio.x, P.z - as.sitio.z) < 6) { if (Math.hypot(P.x - as.sitio.x, P.z - as.sitio.z) < 0.16) pie.paseo.sienta(as.sitio); else if (alCampo(as.ante, as.sitio)) marca(...as.ante); return; }
    const algo = casa.toca(P, d); if (algo && algo.t * 0.1 < Math.min(vd, best) + 0.03) { toca2(algo); return; } // quien está en la piscina, una tumbona…
    const bc = bancoEn(P, d, Math.min(vd, best, 3) + 0.02); if (bc && pie.cb.banco && pie.cb.banco(bc.asiento)) return;
    if (v) { const K = KINDS[v.k]; if (pie.cb.vecino) pie.cb.vecino({ [K.cl]: true }); if (!K.car) v.wait = Math.max(v.wait, 3); return; }
    if (q) { gente.llama(q.p); if (pie.cb.vecino) pie.cb.vecino({ nombre: q.p.nombre, mio: q.p.mio, n: q.p.n, quien: q.p }); return; }
    if ((g && C.pisa(g[0], g[1]) !== undefined && (!k || g[2] < best)) || (k && k === C.rec)) { // en el campo: hasta donde se toca o, si no se puede, lo más cerca
      const den = C.pisa(pie.paseo.e.x, pie.paseo.e.z) !== undefined; if (!den) { if (pie.cb.edificio) pie.cb.edificio(C.rec.k); const q = C.calle(), y = [q.x - Math.sin(q.giro) * 0.36, q.z - Math.cos(q.giro) * 0.36]; if (alCampo(y, null, q.giro + 0.5)) marca(...y); return; }
      let t = g && (!k || g[2] < best) ? g[2] : best; for (let i = 0; i < 60 && t > 0.05; i++, t *= 0.95) { const x = P.x + d.x * t, z = P.z + d.z * t; if (C.pisa(x, z) != null) { if (pie.paseo.e.sentado && i) return; if (alCampo([x, z])) marca(x, z); return; } if (C.pisa(x, z) === undefined && pie.mundo.libre(x, z)) break; } if (pie.paseo.e.sentado) return;
    }
    if (g && (!k || g[2] < best)) { if (pie.paseo.ve(g[0], g[1])) marca(g[0], g[1]); return; }
    // En un recinto con la puerta dentro (el cementerio), tocar un muro lleva hasta él; solo se entra al tocar cerca de esa puerta
    { const en = k && casa.adentro(k), h = en && [P.x + d.x * best, P.z + d.z * best]; if (en && Math.hypot(h[0] - en[0], h[1] - en[1]) > 0.28) { let t = best, x = h[0], z = h[1]; for (let i = 0; i < 40 && !pie.mundo.libre(x, z); i++) { t *= 0.95; x = P.x + d.x * t; z = P.z + d.z * t; } if (pie.cb.edificio) pie.cb.edificio(k.k); if (pie.paseo.ve(x, z)) marca(x, z); return; } }
    if (k) { if (pie.cb.edificio) pie.cb.edificio(k.k); if (casa.ficha(k) && !(pie.cb.suya && pie.cb.suya(k.k))) { entrar(k); return; } const q = pie.puerta(k); if (q && pie.paseo.ve(q.x, q.z, q.giro)) marca(q.x, q.z); }
  }
  const huellaM = new THREE.Mesh(new THREE.RingGeometry(0.03, 0.042, 28), new THREE.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0, depthWrite: false })); huellaM.rotation.x = -Math.PI / 2; huellaM.visible = false; fx.add(huellaM); let marcaT = 0;
  function marca(x, z) { huellaM.position.set(x, pie.mundo.suelo(x, z) + 0.012, z); huellaM.visible = true; marcaT = 1; }
  function applyProjection() {
    if (pie && pie.toma) { camera.clearViewOffset(); camera.aspect = size.w / size.h; camera.near = 0.014; camera.updateProjectionMatrix(); return; }
    if (pie) { camera.clearViewOffset(); camera.aspect = size.w / size.h; camera.fov = (2 * Math.atan(Math.tan((clamp((2 * Math.atan(Math.tan(33 * DEG) / camera.aspect)) / DEG, 52, 82) * DEG) / 2) / pie.paseo.e.zoom)) / DEG; camera.near = casa.abierta ? 0.009 : 0.014; camera.updateProjectionMatrix(); return; }
    const { w, h } = size, s = inset / 2, aspect = w / h;
    baseFov = clamp((2 * Math.atan(Math.tan(19 * DEG) / aspect)) / DEG, 28, 58); if (palco) baseFov = Math.max(44, baseFov); if (palco && palco.sentada) baseFov = clamp((2 * Math.atan(Math.tan(27 * DEG) / aspect)) / DEG, 44, 66); // desde dentro del coro se ve más ancho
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
    if (Math.abs(x) < HALF && Math.abs(z) < HALF) { for (const r of recs) if (!r.libre && !r.hide && enRec(r, x, z, 0.12)) y = Math.max(y, r.y + r.h); if (suelto.hay) y = Math.max(y, suelto.techo(x, z)); }
    return y;
  }
  // Altura media alrededor de un punto: la cámara sube y baja con las cuestas sin ir a saltos
  const lookY = (x, z) => { let s = height(x, z) * 2; for (const [a, b] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) s += height(x + a, z + b); return Math.max(0, s / 6); };
  function placeCamera(dt = 0) {
    const ce = Math.cos(cur.el), px = cur.x + cur.dist * ce * Math.sin(cur.az), pz = cur.z + cur.dist * ce * Math.cos(cur.az), py = cur.y + cur.dist * Math.sin(cur.el);
    const want = Math.max(0, floorAt(px, pz) + (palco ? 0.05 : 0.22 + Math.min(1, cur.dist * 0.02)) - py); // sube suavemente para pasar por encima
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
  let sueloMap = map; // las mismas casillas, para el suelo: bajo lo que va sin cuadrícula sigue siendo campo
  // ¿Cae un punto dentro de lo que ocupa un edificio, con un margen? Se mira por sus propios lados, que pueden ir en cualquier dirección
  const enRec = (r, x, z, m = 0) => { const X = x - r.x, Z = z - r.z; if (r.o.g == null) return Math.abs(X) < r.w / 2 + m && Math.abs(Z) < r.d / 2 + m; const c = Math.cos(r.a), s = Math.sin(r.a); return Math.abs(X * c - Z * s) < r.lw / 2 + m && Math.abs(X * s + Z * c) < r.ld / 2 + m; };
  // El edificio que hay en un punto, contado desde 1; las casas libres, por su solar y no por sus casillas
  const edificioEn = (x, z) => { const c = map[toCell(z) * N + toCell(x)]; if (c > 0 && !plantaDe(T.objs[c - 1])) return c; const g = suelto.giradoEn(x, z); if (g) return g.k + 1; const q = suelto.hay && suelto.casaEn(x, z); return q ? T.objs.findIndex((o) => o.L === q) + 1 : c > 0 ? 0 : c; };
  const anims = [];
  let dirty = true, shadowsDirty = true, binDirty = true;
  const recKey = (o) => o.L ? suelto.clave(o) : `${o.b}:${o.g != null ? `${o.X},${o.Z},${o.g}` : `${o.x},${o.y}`}:${o.r}:${o.v || 0}:${o.m || 0}`;
  // Los modelos detallados se construyen poco a poco, cuando hacen falta; mientras, se ve el sencillo
  const fine = new Map(); let want = [];
  // Al cambiar entre fino y normal se siguen viendo los de antes hasta que están los nuevos
  const alDia = (m) => !!m && m.fino === !!Q.fino, hiOf = (r) => { let m = fine.get(r.id); if (!alDia(m)) { m = model(r.o.b, r.o.v || 0, !!r.o.m, Q.fino ? -1 : 0); m.fino = !!Q.fino; fine.set(r.id, m); const b = batches.get(r.id + ':0'); if (b) { if (b.im) { town.remove(b.im); b.im.dispose(); } b.m.geo.dispose(); batches.delete(r.id + ':0'); } } return m; };
  function refine(ms) {
    if (refinar) { refinar = suelto.lote.refina(ms, () => { binDirty = dirty = true; }); if (!refinar) shadowsDirty = true; return true; }
    if (!want.length) return false;
    const t = performance.now(); do hiOf(want.shift()); while (want.length && performance.now() - t < ms);
    binDirty = dirty = true; if (!want.length) shadowsDirty = true;
    return true;
  }
  function makeRec(o, k) {
    if (o.L) return suelto.ficha(o, k);
    const [w, d] = o.g != null ? cajaDe(plantaDe(o)).reduce((q, v, i) => { q[i % 2] += ((i < 2 ? -1 : 1) * v) / 5; return q; }, [0, 0]) : dims(byId[o.b], o.r, !!o.m), [lw, ld] = dims(byId[o.b], 0, !!o.m), lo = model(o.b, o.v || 0, !!o.m, 1), rec = { key: recKey(o), id: modelKey(o.b, o.v || 0, !!o.m), o, k, x: o.g != null ? o.X / 10 : (o.x + w / 2) * CELL - HALF, z: o.g != null ? o.Z / 10 : (o.y + d / 2) * CELL - HALF, w: w * CELL, d: d * CELL, lw: lw * CELL, ld: ld * CELL, h: lo.h + 0.06, lo, rad: Math.max(lo.r, lo.h / 2 + 0.2) + 0.03, y: sueloObj(terrain(T).H, o).y, a: o.g != null ? o.g : (o.r * Math.PI) / 2, m: new THREE.Matrix4(), mesh: null, hide: false };
    rec.m.makeRotationY(rec.a).setPosition(rec.x, rec.y, rec.z);
    return rec;
  }
  const soloMesh = (rec) => { const me = rec.libre ? suelto.sola(rec) : new THREE.Mesh(hiOf(rec).geo, cityMat); if (rec.libre) { me.position.set(rec.x, rec.y, rec.z); town.add(me); return me; } me.position.set(rec.x, rec.y, rec.z); me.rotation.y = rec.a; me.castShadow = me.receiveShadow = true; town.add(me); return me; };
  // t: pueblo guardado · anim: anima lo que cambia · turned: índice del edificio que se acaba de girar
  function setTown(t, { anim = false, turned = -1 } = {}) {
    if (T && T.id !== t.id) gente.vacia(); // otro pueblo: los personajes salen de nuevo
    T = t; map = cells(t); G = groundOf(t, map); suelto.pon(t, map); sueloMap = suelto.hay || suelto.girados.length ? map.map((c) => (c > 0 && plantaDe(t.objs[c - 1]) ? 0 : c)) : map; pop = opts.population ? opts.population() : 0;
    let x0 = NP, x1 = 0, z0 = NP, z1 = 0; for (const p in t.land) { const a = p % NP, b = Math.floor(p / NP); x0 = Math.min(x0, a); x1 = Math.max(x1, a + 1); z0 = Math.min(z0, b); z1 = Math.max(z1, b + 1); }
    const U = PS * CELL; Object.assign(area, { x0: x0 * U - HALF, x1: x1 * U - HALF, z0: z0 * U - HALF, z1: z1 * U - HALF });
    const old = new Map(recs.map((r) => [r.key, r])), next = []; let nuevas = 0;
    t.objs.forEach((o, k) => {
      const key = recKey(o), had = old.get(key);
      if (had) { old.delete(key); had.o = o; had.k = k; had.hide = false; if (had.y !== G.base[k]) { had.y = G.base[k]; had.m.setPosition(had.x, had.y, had.z); if (had.mesh) had.mesh.position.y = had.y; } next.push(had); return; }
      const rec = makeRec(o, k); next.push(rec);
      if (!anim || reduce || (o.L && ++nuevas > 14)) return;
      rec.mesh = soloMesh(rec);
      if (k === turned) { rec.mesh.rotation.y = rec.a - Math.PI / 2; anims.push({ t: 0, d: 0.4, obj: rec.mesh, kind: 'rotate', from: rec.a - Math.PI / 2, to: rec.a, rec }); }
      else { rec.mesh.scale.set(0.9, 0.01, 0.9); anims.push({ t: 0, d: 0.6, obj: rec.mesh, kind: 'build', rec }); dust(rec); }
    });
    for (const r of old.values()) {
      if (r.mesh) { town.remove(r.mesh); for (let i = anims.length - 1; i >= 0; i--) if (anims[i].rec === r) anims.splice(i, 1); r.mesh = null; }
      if (anim && !reduce && turned < 0 && !r.libre) anims.push({ t: 0, d: 0.28, obj: soloMesh(r), kind: 'remove' });
    }
    recs = next; ready = true; llamados = recs.filter((r) => r.o.n); callejas.pon(t);
    casa.repasa(todos(), t.objs); esconde(); land.update(t, sueloMap, G.base, suelto); red = crearRedPueblo(t, map, plazaLibre, suelto.plazas.bulto); rebuildProps(); rebuildWalkers();
    if (!framed && size.w > 1) firstFrame();
    shadowsDirty = dirty = binDirty = true;
  }
  // Enseña el terreno mientras se le da forma, sin guardar nada: solo suelo, agua y la altura de lo construido
  function draft(t) {
    G = groundOf(t, map); recs.forEach((r) => { if (r.y !== G.base[r.k]) { r.y = G.base[r.k]; r.m.setPosition(r.x, r.y, r.z); } }); if (suelto.hay || t.calles || suelto.girados.length) suelto.pon(t, map);
    land.update(t, sueloMap, G.base, suelto); shadowsDirty = binDirty = dirty = true;
  }
  // Las casas libres que no se dibujan con las de su zona: las que se están levantando, y la que se mueve o en la que se entra
  let aparte = null; const esconde = () => suelto.oculta(new Set(recs.filter((r) => r.libre && (r.mesh || r.hide || (casa.abierta && casa.abierta.c.id === r.o.L.id) || (aparte && aparte.has(r.o.L.id)))).map((r) => r.o.L.id)));
  // Pone la cámara delante de la fachada de la casa k y aparta lo que la tapa; con null, todo vuelve a su sitio
  let frenteA = null;
  function frente(k) {
    const r = k == null ? null : recs[k]; if (!r) { if (!aparte && !frenteA) return; for (const q of frenteA || []) q.hide = false; frenteA = aparte = null; esconde(); shadowsDirty = binDirty = dirty = true; return; }
    for (const q of frenteA || []) q.hide = false; const F = r.frente, nx = Math.sin(r.a), nz = Math.cos(r.a), P = r.o.L.poly, an = Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]) * 0.1, tv = Math.tan((baseFov * DEG) / 2) * 0.8, dist = Math.max(((Math.max(an, 0.6) * 0.62) / Math.tan(hfov() / 2)), ((r.h + 0.25) * 0.86) / tv) + r.rad * 0.55;
    sigue = null; Object.assign(goal, { x: r.x, z: r.z, az: cur.az + angDiff(r.a - cur.az), el: 0.4, dist }); clampGoal(); inertia = { x: 0, z: 0, az: 0 }; syncCur();
    const cx = r.x + nx * goal.dist * Math.cos(goal.el), cz = r.z + nz * goal.dist * Math.cos(goal.el), tx = nz * an * 0.5, tz = -nx * an * 0.5, T0 = [];
    for (const s of [-1.7, -1.1, -0.5, 0, 0.5, 1.1, 1.7]) for (let i = 1; i <= 24; i++) { const t = i / 24, x = F[0] + tx * s + nx * 0.06, z = F[1] + tz * s + nz * 0.06; T0.push([x + (cx - x) * t, z + (cz - z) * t]); }
    frenteA = []; aparte = new Set(); for (const q of recs) if (q !== r && Math.hypot(q.x - r.x, q.z - r.z) < goal.dist + 3) { if (q.libre ? T0.some((p) => suelto.casaEn(p[0], p[1]) === q.o.L) : T0.some((p) => enRec(q, p[0], p[1]))) { frenteA.push(q); q.hide = true; } }
    esconde(); shadowsDirty = binDirty = dirty = true;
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
  let binStats = { hi: 0, lo: 0, hidden: 0 }, refinar = false;
  function bin(cam, budget = Q.hi, margin = 0.35) {
    const V = cam.matrixWorldInverse.elements, tv = Math.tan((cam.fov * DEG) / 2) * (cam.view && cam.view.enabled ? cam.view.height / cam.view.fullHeight : 1), off = cam.view && cam.view.enabled ? cam.view.offsetY / cam.view.fullHeight : 0;
    const TV = Math.tan((cam.fov * DEG) / 2), th = TV * cam.aspect, kh = Math.hypot(1, th), kv = Math.hypot(1, TV), top = TV * (1 - 2 * off), px = size.h / (2 * tv); // px: píxeles por unidad a distancia 1
    const vis = [];
    startBins();
    for (const r of recs) {
      if (r.hide || r.mesh || r.libre) continue;
      const cy = r.y + r.h / 2, x = V[0] * r.x + V[4] * cy + V[8] * r.z + V[12], y = V[1] * r.x + V[5] * cy + V[9] * r.z + V[13], z = -(V[2] * r.x + V[6] * cy + V[10] * r.z + V[14]);
      const R = r.rad + margin * (1 + z * 0.12);
      if (z < -R || Math.abs(x) - z * th > R * kh || y - z * top > R * kv || -y - z * TV > R * kv) continue;
      if ((r.rad / Math.max(z, 0.1)) * px < 1.3) continue;
      vis.push([Math.max(0.1, z), r]);
    }
    vis.sort((a, b) => a[0] - b[0]);
    const seen = (tx, ty, tz, R0) => { const x = V[0] * tx + V[4] * ty + V[8] * tz + V[12], y = V[1] * tx + V[5] * ty + V[9] * tz + V[13], z = -(V[2] * tx + V[6] * ty + V[10] * tz + V[14]), R = R0 + margin * (1 + z * 0.12); return z < -R || Math.abs(x) - z * th > R * kh || y - z * top > R * kv || -y - z * TV > R * kv ? -1 : Math.max(0, z); };
    const q = Q; land.plant(seen, clamp(px * 0.03, 9, 26) * q.tr, q.ts, clamp(px * 0.05, 12, 40) * Math.max(1, q.tr), q.campo ? px * (q.campo > 1 ? 0.021 : 0.011) : 0); land.streetsLod(cam.position.x, cam.position.z, cam.position.y * 0.5);
    const gasto = suelto.hay ? suelto.lote.reparte(cam.position.x * 10, cam.position.z * 10, pie ? 0 : (cam.position.y - cur.y) * 6, budget * clamp((recs.length - vis.length) / Math.max(1, recs.length) + 0.25, 0.35, 0.9)) : 0; if (suelto.hay) refinar = suelto.lote.pendientes > 0;
    const enPlazas = suelto.plazas.mira(cam.position, clamp(px * (q.fino ? 0.04 : 0.02), 12, 60), !!q.fino);
    let left = budget - gasto - enPlazas, left2 = q.lo; const far = q.fino ? clamp(px * 0.04, 24, 90) : clamp(px * 0.02, 12, 30), far2 = far * 2.2; // más lejos, los detalles miden menos de un píxel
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
  function shadowSpot(s, view) { if (enCasa()) { const q = casa.abierta.r; return { x: q.q[0] * 0.1, y: q.y * 0.1, z: q.q[1] * 0.1, r: Math.max(0.9, q.R * 0.115) }; } if (pie) { const k = Q.sm > 2048 ? -1.8 : 0.9; return { x: s.x + Math.sin(s.az) * k, y: s.y || 0, z: s.z + Math.cos(s.az) * k, r: Q.sm > 2048 ? 9 : 6 }; } const r = clamp(s.dist * 1.15, 6.5, 34), f = Math.min(r * 0.45, 14) * Math.cos(s.el); return { x: s.x - Math.sin(s.az) * f, y: s.y || 0, z: s.z - Math.cos(s.az) * f, r }; }
  let sunDir = new THREE.Vector3(0, 1, 0);
  function drawShadows(s = cur) {
    const q = shadowSpot(s); Object.assign(sh, q);
    sun.target.position.set(q.x, q.y, q.z); sun.position.copy(sunDir).multiplyScalar(60).add(sun.target.position);
    Object.assign(sun.shadow.camera, { left: -q.r, right: q.r, top: q.r, bottom: -q.r, near: 1, far: 125 }); sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.normalBias = q.r < 2.4 ? 0.005 : 0.012 + q.r * 0.0011;
    const deja = q.r > 9 && suelto.hay ? suelto.lote.sencillas() : null; startBins(); for (const r of recs) if (!r.hide && !r.mesh && !r.libre && Math.hypot(r.x - q.x, r.z - q.z) < q.r * 1.5 + r.rad + r.h * 3) { const m = q.r > 9 ? null : fine.get(r.id); put(r, q.r > 20 ? 2 : !m || m.tris > (Q.fino ? 1e9 : 2500) ? 1 : 0); }; endBins();
    land.plant((x, y, z, R) => { const d = Math.hypot(x - q.x, z - q.z); return d < q.r * 1.25 + R ? (Q.campo && pie ? d : 1e3) : -1; }, Q.campo && pie ? 9 : 0, Q.ts, 0, Q.campo && pie ? 9 : 0);
    renderer.shadowMap.needsUpdate = true;
    const rt = renderer.getRenderTarget();
    renderer.setRenderTarget(R3.tiny); renderer.render(scene, sky); renderer.setRenderTarget(rt); if (deja) deja();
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
      finoAhora = `${e}${c}${tras}`; if (f) preparaHojas(anis); smokeM.geometry = e ? smokeFine : smokeGeo; for (const [m, si] of [[cityMat, f], [ghostMat, f], [land.skyMat, c], [land.waterMat, c], [landMat, c], [calleMat, c], [smokeMat, e]]) { if (si) m.defines = { ...m.defines, FINO: 1 }; else if (m.defines) delete m.defines.FINO; if (m === cityMat) m.shadowSide = f ? THREE.DoubleSide : null; if (m === cityMat || m === ghostMat) m.alphaToCoverage = !!f && m === cityMat; m.needsUpdate = true; }
      // Sin acabado, el alfa es transparencia de verdad: el lienzo tiene que quedar opaco también en el borde de las hojas
      renderer.setClearColor(0x000000, f && !tras ? 1 : 0); Object.assign(cityMat, f && !tras ? { blending: 5, blendEquation: 100, blendSrc: 201, blendDst: 200, blendSrcAlpha: 201, blendDstAlpha: 205 } : { blending: THREE.NormalBlending });
      if (land.fino(c) && T) land.update(T, sueloMap, G.base, suelto);
    }
    if (f || pie) preparaDetalle(anis, Q.det, () => { dirty = true; });
    uPie.value = pie || f ? 1 : 0; if (pie) uLejosDet.value.set(5, f ? 22 : 13); else uLejosDet.value.set(70, 160); clouds.forEach((c) => { c.visible = !pie && !f; });
    if (pie) { const mas = Math.max(1, (Q.hierba / 1.55) ** 2 * 1.35); if (!hierba || hierba.mas !== mas || hierba.tras !== tras) { if (hierba) { fx.remove(hierba.g); hierba.suelta(); } hierba = crearHierba(tras ? matHierba() : cityMat, mas); hierba.tras = tras; fx.add(hierba.g); } }
    if (tras) { if (!R3.acabado) R3.acabado = crearAcabado(renderer); } else if (R3.acabado) { R3.acabado.suelta(); R3.acabado = null; }
    gente.calidad({ nivel: Q.niv.gente, sombras: Q.vivas, rehaz: rehaz === true }); if (animales) animales.sombra(!!Q.vivas && !!pie); if (L) setLightValues(L, false); if (pie && ready) ojear();
    const otra = !!fiestas && fiestas.calidad(Q.niv.edificios, Q.niv.gente); if (T && (otra || (temas.campo.hay && ready))) { rebuildProps(); rebuildWalkers(); } else if (T) montaErmita(); // con más o menos gente en la procesión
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
  let deFiesta = []; const fiestas = opts.fiesta ? crearFiestas({ id: opts.fiesta, fx, mat: cityMat, quieto: reduce, avisa: () => { shadowsDirty = dirty = true; } }) : null;
  const montaFiesta = () => { const q = fiestas.monta({ t: T, recs, map, red, roza: suelto.roza, bulto: suelto.plazas.bulto, suelo: (x, z) => G.at(x, z), ermita, gente: Q.niv.gente, ella: !!opts.propios && opts.propios().some((q) => q.yo) }); if (fiestas.coro && opts.coro) { fiestas.coro.nombra(opts.coro.nombre()); fiestas.coro.compas(opts.coro.compas); } props.lamps.push(...q.lamps); props.smoke.push(...q.smoke); deFiesta = q.gente; };
  // El acto que haya convocado Nuria en la Agenda, mientras dura (js/pueblo-actos.js) · elCoro: el que haya en la plaza, sea el de Navidad o el de un concierto suyo
  let deActo = []; const acto = crearActo({ raiz: fx, mat: cityMat, quieto: reduce, avisa: () => { shadowsDirty = dirty = true; } }), elCoro = () => (fiestas && fiestas.coro && fiestas.coro.hay ? fiestas.coro : acto.coro);
  function montaActo() {
    let a = opts.acto ? opts.acto() : null; if (a && a.k === 'verbena' && fiestas && fiestas.id === 'aparte') a = null; if (!a && !acto.clave) return; // sin verbena si la plaza está ocupada
    if (opts.coro) { acto.nombra(opts.coro.nombre()); acto.compas(opts.coro.compas); } let m = null; const puntos = () => m || (m = pisada().mundo); // solo se mira por dónde se anda si hace falta
    const q = acto.monta({ t: T, recs, suelo: (x, z) => G.at(x, z), bulto: suelto.plazas.bulto, libre: (x, z) => puntos().libre(x, z), choca: (x, z, r) => !!fiestas && fiestas.choca(x, z, r), fijos: deFiesta, frio: /^(navidad|reyes)/.test(opts.fiesta || ''), coro: fiestas && fiestas.coro && fiestas.coro.hay ? fiestas.coro : null, llena: !!fiestas && fiestas.id === 'aparte', gente: Q.niv.gente, ella: !!opts.propios && opts.propios().some((p) => p.yo) }, a); props.lamps.push(...q.lamps); deActo = q.gente; acto.luz(L || LIGHTS.tarde, scene.fog); shadowsDirty = binDirty = true;
  }
  // Las temáticas en sus edificios: el partido, los carteles, el cine de verano (js/temas/temas3d.js)
  let deTemas = []; const temas = crearTemas({ raiz: fx, quieto: reduce, avisa: () => { dirty = true; }, rehaz: () => { if (!T || !running) return; rebuildProps(); rebuildWalkers(); shadowsDirty = dirty = true; } }), montaTemas = () => { deTemas = temas.monta({ recs, nivel: Q.niv.edificios, vecinos: Q.niv.gente }); };
  // La ermita, si está construida, en medio del campo (js/pueblo-ermita.js)
  const ermita = crearErmita({ raiz: fx, mat: cityMat, hojas: sombraHojas }), montaErmita = () => { if (ermita.monta({ t: T, map, red, suelo: (x, z) => G.at(x, z) }, [(area.x0 + area.x1) / 2, (area.z0 + area.z1) / 2], Q.niv.edificios)) shadowsDirty = true; };
  const despejaCampo = () => { if (land.tapa((i) => ermita.tiene(i) || (!!fiestas && fiestas.ocupa(i)), (i) => ermita.pisa(i) || (!!fiestas && !!fiestas.ferial && fiestas.ferial.tiene(i)))) binDirty = shadowsDirty = true; };
  function rebuildProps() {
    for (const k of Object.keys(props)) props[k] = [];
    const v = new THREE.Vector3();
    for (const p of suelto.plazas.props) { v.set(...p.p); if (p.t === 'banco') props.bancos.push({ k: `${p.k},${v.x.toFixed(2)},${v.z.toFixed(2)}`, x: v.x, y: v.y, z: v.z, a: p.a, e: p.e }); else if (p.t === 'lamp' || p.t === 'water') props[p.t === 'lamp' ? 'lamps' : 'water'].push({ p: v.clone(), ph: hash2(Math.round(v.x * 9), Math.round(v.z * 9), 3) * 10, a: 0, r: p.r, warm: p.warm }); }
    recs.forEach((r) => {
      for (const p of r.lo.props) {
        v.set(p.p[0], p.p[1], p.p[2]).applyMatrix4(r.m); const i = r.o.y * N + r.o.x, q = { p: v.clone(), ph: hash2(i, 2, 3) * 10, a: r.a, r: p.r, warm: p.warm };
        if (p.t === 'smoke') { if (r.o.b !== 'casa' || hash2(i, 1, 2) < 0.4) props.smoke.push(q); } else if (p.t === 'lamp') props.lamps.push(q); else if (p.t === 'stork') props.storks.push(q); else if (p.t === 'water') props.water.push(q); else if (p.t === 'crop') props.crops.push(q); else if (p.t === 'wheel') props.wheels.push(q); else if (p.t === 'banco') props.bancos.push({ k: `${i},${p.p[0].toFixed(2)},${p.p[2].toFixed(2)}`, x: v.x, y: v.y, z: v.z, a: r.a + p.a, e: p.e }); else if (p.t === 'gente') props.gente.push({ k: `${i},${p.p[0].toFixed(2)},${p.p[2].toFixed(2)}`, x: v.x, y: v.y, z: v.z, a: r.a + p.a, c: p.c });
      }
    });
    montaErmita(); props.lamps.push(...ermita.faroles); if (Q.niv.edificios > 3) props.smoke.push(...ermita.humo); if (fiestas) montaFiesta(); montaTemas(); montaActo(); despejaCampo();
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
  // Desde la calle, junto a una farola, el halo taparía a quien pasa: se encoge
  function placeHalos() { if (!haloM || !haloM.visible) return; camera.getWorldQuaternion(qq); props.lamps.forEach((l, i) => { const s = (l.s || (l.warm ? 0.95 : 0.42)) * (palco && palco.pon ? 0.5 * smooth(0.3, 2.6, l.p.distanceTo(camera.position)) : 1); haloM.setMatrixAt(i, m4.compose(l.p, qq, sv.set(s, s, s))); }); haloM.instanceMatrix.needsUpdate = true; haloDirty = false; }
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
  let agents = [], walk = [], road = [], walkSet = new Uint8Array(N * N), red = null; // red: por dónde se anda (js/pueblo-red.js); walkSet: qué puntos, 1 solo a pie, 2 y 3 calles de coches (3: sin salida)
  const plazaLibre = (i) => { const o = T.objs[map[i] - 1]; if (!o || o.b !== 'plaza') return false; if (o.g != null) { if (o.m) return true; const X = (i % N) * 5 + 2.5 - HALF * 10 - o.X, Z = Math.floor(i / N) * 5 + 2.5 - HALF * 10 - o.Z, c = Math.cos(o.g), s = Math.sin(o.g), [w, d] = dims(byId.plaza, 0); return Math.min(w * 2.5 - Math.abs(X * c - Z * s), d * 2.5 - Math.abs(X * s + Z * c)) < 5; } const [w, d] = dims(byId.plaza, o.r, !!o.m), a = (i % N) - o.x, e = Math.floor(i / N) - o.y; return !!o.m || a === 0 || e === 0 || a === w - 1 || e === d - 1; };
  // Los vecinos con nombre que tienen su sitio al aire libre, junto a la encina, el quiosco… (mision.js)
  const alAire = () => (opts.alAire ? opts.alAire() : []).flatMap(({ q, k }) => { const r = recs.find((x) => x.k === k); if (!r || !r.o || r.libre) return []; const [w, d] = dims(byId[r.o.b], 0, !!r.o.m), u = w * CELL * 0.3, v = (d * CELL) / 2 + 0.05, c = Math.cos(r.a), s = Math.sin(r.a); return [{ k: `v${q}`, n: q, v: vecino(q), x: r.x + u * c + v * s, z: r.z - u * s + v * c, a: r.a, sitio: 1 }]; });
  function rebuildWalkers() {
    walkSet = new Uint8Array(red.total); walk = []; road = [];
    const near = new Uint8Array(N * N), acera = (i) => i >= N * N && red.via(i).T.acera;
    for (const o of T.objs) { if (byId[o.b].cat === 'jardin') continue; const [w, d] = objDims(o); for (let y = Math.max(0, o.y - 2); y < Math.min(N, o.y + d + 2); y++) for (let x = Math.max(0, o.x - 2); x < Math.min(N, o.x + w + 2); x++) near[y * N + x] = 1; }
    for (const { e, b } of suelto.plazas.lista) { const C = pisadas(e).map((q) => q[0]); if (C.some((i) => near[i]) || b[2] - b[0] > 20) for (const i of C) near[i] = 1; } // una plaza se anda entera
    for (let i = 0; i < red.total; i++) {
      if (i < N * N ? !map[i] || !near[i] || !red.es(i) || (map[i] > 0 && fiestas && fiestas.ocupa(i)) || (i < N * N && acto.ocupa(i)) : !near[red.casilla(i)]) continue;
      walk.push(i); if (i < N * N ? map[i] < 0 && STREETS[-map[i] - 1] === 'carretera' : red.coches(i)) { walkSet[i] = 2; road.push(i); } else walkSet[i] = 1;
    }
    for (let quita = true; quita;) { quita = false; for (const i of road) if (walkSet[i] === 2 && red.via(i) && !red.vec(i).some((j) => walkSet[j] === 2 && red.sigue(i, j))) { walkSet[i] = 3; quita = true; } } // en una calle de un solo sentido y sin salida no entran coches
    // Por donde pasa la cabalgata o la procesión, la gente va por los lados y no hay coches
    const desfile = fiestas && fiestas.desfile && fiestas.desfile.hay ? fiestas.desfile : null, pasa = (i) => !!desfile && desfile.pasa(i), foot = walk.filter((i) => walkSet[i] === 1 && !pasa(i)), aceras = road.filter((i) => acera(i) && !pasa(i)), kinds = [], ppl = reduce ? 0 : Math.min(44, Math.ceil(pop / 5), Math.ceil((desfile ? walk.length - road.length : foot.length) / 2.2 + aceras.length / 2.6 + (road.length - aceras.length) / 6));
    let gentes = 0; for (let i = 0; i < ppl; i++) if (i % 9 === 7) kinds.push(0); else if (i % 19 === 12) kinds.push(1); else gentes++;
    if (desfile) { for (const i of walk) if (pasa(i)) walkSet[i] = 2; } else if (!reduce) { road = road.filter((i) => walkSet[i] === 2); for (let i = 0; i < Math.min(7, Math.floor(road.length / 9)); i++) kinds.push(2 + (i % 3)); }
    if (reduce) gentes = Math.min(20, Math.ceil(pop / 8), Math.ceil((foot.length + aceras.length) / 3)); // quietos, pero están
    gente.pueblo({ red, va: (i) => walkSet[i] > 0, coches: (i) => walkSet[i] > 1 && (pasa(i) || !acera(i)), pasa, calles: walk, suelo: (x, z) => G.at(x, z) + 0.018 + acto.alza(x, z), recs, bancos: props.bancos, puestos: props.gente, fiesta: [...deFiesta, ...deTemas, ...deActo, ...alAire()], muchos: !!fiestas && fiestas.id === 'coronacion', acto: acto.corro, hueco: elCoro() ? elCoro().hueco : null, hora: (opts.coro && opts.coro.hora) || (() => true), cuantos: gentes, casa: opts.casa ? opts.casa() : -1 });
    const prev = agents; agents = [];
    const cnt = {};
    for (const k of kinds) {
      if ((cnt[k] = (cnt[k] || 0) + 1) > 12) continue;
      const pool = KINDS[k].car ? road : foot, ok = KINDS[k].car ? 2 : 1, vale = (i) => walkSet[i] === ok; if (!pool.length) continue;
      const j = prev.findIndex((a) => a.k === k && (a.c = red.cercano(a.x, a.z, 1, vale)) >= 0); // los que ya paseaban siguen donde estaban
      if (j >= 0) { const [a] = prev.splice(j, 1); a.to = null; a.p = -1; agents.push(a); continue; }
      const c = pool[Math.floor(Math.random() * pool.length)];
      agents.push({ k, c, p: -1, to: null, x: red.X(c), z: red.Z(c), ry: 0, wait: Math.random() * 2, sp: KINDS[k].sp * (0.85 + Math.random() * 0.4), t: Math.random() * 10, jx: (Math.random() - 0.5) * 0.24, jz: (Math.random() - 0.5) * 0.24 });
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
          const o = red.vec(a.c).filter((j) => walkSet[j] === ok && (!car || red.sigue(a.c, j))), fwd = o.filter((j) => j !== a.p), X = red.X(a.c), Z = red.Z(a.c); let pool = fwd.length ? fwd : o; // no se dan la vuelta salvo si no hay otra salida
          if (!pool.length) { a.wait = 3; } else {
            const px = a.p >= 0 ? X - red.X(a.p) : 0, pz = a.p >= 0 ? Z - red.Z(a.p) : 0, rec = (j) => { const x = red.X(j) - X, z = red.Z(j) - Z; return (x * px + z * pz) / (Math.hypot(x, z) * Math.hypot(px, pz) || 1); };
            if (a.p >= 0) { const sin = pool.filter((j) => rec(j) > -0.5); if (sin.length) pool = sin; } const straight = a.p >= 0 ? pool.reduce((m, j) => (rec(j) > rec(m) ? j : m)) : -1; a.to = straight >= 0 && rec(straight) > 0.8 && Math.random() < 0.7 ? straight : pool[Math.floor(Math.random() * pool.length)];
            if (car) { const dx = red.X(a.to) - X, dz = red.Z(a.to) - Z, k = (red.carril(a.to) * 0.1) / (Math.hypot(dx, dz) || 1); a.jx = -dz * k; a.jz = dx * k; } // circulan por la derecha
            else if (Math.random() < 0.3) { a.jx = (Math.random() - 0.5) * 0.26; a.jz = (Math.random() - 0.5) * 0.26; }
          }
        }
        if (a.to != null) {
          const tx = red.X(a.to) + a.jx, tz = red.Z(a.to) + a.jz, dx = tx - a.x, dz = tz - a.z, d = Math.hypot(dx, dz);
          if (d < 0.02 + a.sp * dt) { a.p = a.c; a.c = a.to; a.to = null; if (!car && Math.random() < 0.08) a.wait = 1 + Math.random() * 3; }
          else if (car && (gente.delante(a.x, a.z, dx / d, dz / d) || agents.some((o) => { if (o === a || !KINDS[o.k].car || Math.cos(o.ry - a.ry) < 0.3) return false; const x = o.x - a.x, z = o.z - a.z, f = (x * dx + z * dz) / d, l = Math.abs(x * dz - z * dx) / d; return l < 0.16 && f < 0.75 && (f > 0.02 || (f > -0.02 && agents.indexOf(o) < agents.indexOf(a))); }))) a.wait = 0.4; // ni atropella ni se mete en el de delante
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
  // Lo que se traza o se elige sin cuadrícula (js/libre/marcas.js), en metros
  const marcas = crearMarcas({ grupo: scene, alto: suelto.alto, suelo: (x, z) => height(x / 10, z / 10) * 10, cambia: () => { dirty = true; } }); let elegida = false;
  // select({ L: casa libre }) o select({ x, y, w, d, o, flat }) en casillas, o null. o: el edificio, por si va girado · flat: altura, si es algo llano que todavía no está puesto
  function select(q) {
    if (q && q.o && q.o.g != null) { const r = recs.find((e) => e.o === q.o); q = { L: { poly: plantaDe(q.o), alto: r ? r.h * 10 : 6, y: r ? r.y * 10 : null } }; }
    if (elegida || (q && q.L)) marcas.pon(q && q.L ? { elegida: q.L } : null); elegida = !!(q && q.L); if (elegida) q = null;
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
    const P = plantaDe(q), ex = new Set(); if (P) { mark([]); pointAt(null); marcas.pon({ planta: { poly: P, mal: !q.ok, y: rec.y * 10 } }); elegida = true; arrow.visible = true; placeArrow(); for (const [i] of pisadas(P)) ex.add(i); if (land.clear(ex)) binDirty = shadowsDirty = true; return; }
    const [w, d] = dims(byId[q.b], q.r, !!q.m), list = [];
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
    if (palco && palco.pon) { hemi.groundColor.lerp(_blanco, 0.45); hemi.intensity *= V.lamp > 0.5 ? 1.75 : 1.3; } // y de cerca, para que se vean las caras
    sun.color.set(V.sun); sun.intensity = V.sunI;
    const az = V.az * DEG, el = V.el * DEG;
    sunDir.set(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az));
    scene.fog.color.set(V.fog); if (Q.campo) scene.fog.color.lerp(_blanco.set(V.mid), 0.6).multiplyScalar(0.9); _blanco.set(0xFFFFFF); uGlow.value.set(V.glow);
    haloMat.opacity = V.lamp; if (haloM) haloM.visible = V.lamp > 0.03; haloDirty = true;
    cloudMat.emissive.set(V.lamp > 0.8 ? 0x10182E : 0x6E6A64); uGridCol.value.set(V.lamp > 0.8 ? 0xBFD0F5 : 0xFFFFFF); land.paintSky(V.fog, V.mid, V.top); uCielo.value[0].set(V.fog); uCielo.value[1].set(V.mid); uCielo.value[2].set(V.top); uSol.value.copy(sunDir); uSolCol.value.set(V.sun).multiplyScalar(V.sunI * (V.lamp > 0.8 ? 0.12 : 0.4)); uNoche.value = smooth(0.3, 0.9, V.lamp); casa.luz(smooth(0.2, 0.9, V.lamp), sunDir); uNube.value.set(...new THREE.Color(V.lamp > 0.8 ? 0x4A5B86 : V.lamp > 0.3 ? 0xFFDCC8 : 0xFFFFFF).toArray(), V.lamp > 0.8 ? 0.45 : 0.85);
    if (toHost) { host.style.background = `linear-gradient(180deg, ${V.bg[0]} 0%, ${V.bg[1]} 100%)`; host.classList.toggle('pv-night', V.lamp > 0.8); }
    if (fiestas) fiestas.luz(V, scene.fog); acto.luz(V, scene.fog); temas.luz(V); callejas.luz(V);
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
  const metros = (g) => [g[0] * 10, g[1] * 10];
  function startOne(e, moved = 0) {
    const t = performance.now(); gest = { type: 'pan', x: e.x, y: e.y, t, moved, g: held(e.x, e.y), vx: 0, vz: 0, lt: t };
    if (moved) return;
    if (e.alt) { gest.type = 'rot'; return; }
    const w = opts.libre && !ghostRec && groundAt(e.x, e.y, cur); if (w && opts.libre.toma(metros(w))) { gest.type = 'libre'; sigue = null; return; }
    if (opts.paint && opts.paint.on()) { const c = cellAt(e.x, e.y, cur); if (c) { gest.type = 'paint'; gest.c0 = gest.c1 = c; opts.paint.move(c, c); } return; }
    if (ghostRec) { const g = groundAt(e.x, e.y, cur), r = ghostRec; if ((g && enRec(r, g[0], g[1], 0.3)) || hitBox(e.x, e.y, [r]).length) { gest.type = 'ghost'; const q = g || [r.x, r.z]; gest.ox = q[0] - r.x; gest.oz = q[1] - r.z; } }
  }
  // Si entre dos puntos cerca de S hay algo: la forma de lo construido (la plaza lleva sus postes) y lo plantado a mano
  function tapanVista(S) {
    const M = recs.filter((r) => r.lo && r.lo.geo && !r.libre && Math.hypot(r.x - S.x, r.z - S.z) < 2.6 + r.w / 2 + r.d / 2).map((r) => { const m = new THREE.Mesh(r.lo.geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); m.position.set(r.x, r.y, r.z); m.rotation.y = r.a; m.updateMatrixWorld(); return m; }), rayo = new THREE.Raycaster(), a = new THREE.Vector3(), b = new THREE.Vector3();
    return (o, q) => { a.fromArray(o); b.fromArray(q).sub(a); const l = b.length(); rayo.set(a, b.divideScalar(l)); rayo.far = l - 0.02; if (rayo.intersectObjects(M, false).length) return true; for (let i = 2; i < 24; i++) { const k = (i / 24) * l, x = o[0] + b.x * k, z = o[2] + b.z * k; if (suelto.plazas.choca(x, z, 0.02) || land.tronco(x, z, 0.02)) return true; } return false; };
  }
  let palco = null; // durante el concierto del coro, quien lleva la cámara (js/coro/palco.js)
  function onDown(e) {
    if (palco) { palco.baja(e); return; }
    if (pie) { interacting = true; if (pie.toma) pie.toma.T.dedo(e, canvas); else pie.paseo.baja(e); return; }
    if (canvas.setPointerCapture) try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* sin captura */ }
    rect = canvas.getBoundingClientRect();
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    interacting = true; inertia = { x: 0, z: 0, az: 0 }; Object.assign(goal, { x: cur.x, y: cur.y, z: cur.z, az: cur.az, el: cur.el, dist: cur.dist });
    if (opts.onInteract) opts.onInteract();
    if (pts.size === 1) startOne({ x: e.clientX, y: e.clientY, alt: e.button === 2 || e.shiftKey });
    else if (pts.size === 2) {
      if (gest && gest.type === 'paint') opts.paint.cancel(); else if (gest && gest.type === 'libre') opts.libre.suelta(true);
      const [a, b] = [...pts.values()], mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      gest = { type: 'two', a: { ...a }, b: { ...b }, d0: Math.max(24, Math.hypot(a.x - b.x, a.y - b.y)), an: Math.atan2(b.y - a.y, b.x - a.x), sum: 0, spin: 0, my, s: { ...goal }, g: held(mx, my), moved: 99 };
    }
  }
  function onMove(e) {
    if (palco) { palco.mueve(e); dirty = true; return; }
    if (pie) { if (pie.toma) { pie.toma.T.dedo(e, canvas); dirty = true; } else pie.paseo.mueve(e); return; }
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
    if (gest.type === 'libre') { carry(); return; }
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
    if (gest.type === 'libre') { const g = groundAt(gest.x, gest.y, cur); if (g) opts.libre.sigue(metros(g)); return; }
    if (gest.type === 'paint') { const c = cellAt(gest.x, gest.y, cur); if (c && (c[0] !== gest.c1[0] || c[1] !== gest.c1[1])) { gest.c1 = c; opts.paint.move(gest.c0, c); } return; }
    const g = ghostRec && groundAt(gest.x, gest.y, cur);
    if (g && opts.onGhost) { const m = [(g[0] - gest.ox) * 10, (g[1] - gest.oz) * 10]; opts.onGhost(Math.round((g[0] - gest.ox - ghostRec.w / 2 + HALF) / CELL), Math.round((g[1] - gest.oz - ghostRec.d / 2 + HALF) / CELL), m); } // m: el centro, en metros
  }
  // Al llegar al borde de la pantalla con un edificio o una calle, la vista avanza sola
  function edgePan(dt) {
    if (!gest || !['ghost', 'paint', 'libre'].includes(gest.type) || gest.moved < 12) return;
    const E = 44, x = gest.x - rect.left, y = gest.y - rect.top, R = rect.width, B = rect.height - insetGoal, top = 74, push = (v) => clamp(v / E, 0, 1);
    const vx = push(x - (R - E)) - push(E - x), vy = push(y - (B - E)) - push(top + E - y); if (!vx && !vy) return;
    const k = goal.dist * 0.34 * dt, c = Math.cos(goal.az), s = Math.sin(goal.az);
    goal.x += (c * vx + s * vy) * k; goal.z += (-s * vx + c * vy) * k; clampGoal(); syncCur(); carry(); dirty = true;
  }
  function onUp(e) {
    if (palco) { palco.sube(e); return; }
    if (pie) { if (pie.toma) pie.toma.T.dedo(e, canvas); else pie.paseo.sube(e); interacting = false; return; }
    if (!pts.has(e.pointerId)) return;
    pts.delete(e.pointerId);
    if (gest && pts.size === 0) {
      if (gest.type === 'paint') { if (e.type === 'pointercancel') opts.paint.cancel(); else opts.paint.end(gest.c0, gest.c1); }
      else if (gest.type === 'libre') { const toque = gest.moved < 9; opts.libre.suelta(e.type === 'pointercancel', toque ? enPantalla(e.clientX, e.clientY).k : -1, toque); }
      else if (gest.type !== 'two' && gest.type !== 'tilt') {
        if (gest.moved < 9 && performance.now() - gest.t < 600 && e.type !== 'pointercancel') tap(e.clientX, e.clientY);
        else if (gest.type === 'pan' && !reduce && performance.now() - lastMove < 60) inertia = { x: clamp(gest.vx, -40, 40), z: clamp(gest.vz, -40, 40), az: 0 };
      }
    }
    if (pts.size === 1) { const [a] = [...pts.values()]; startOne(a, 99); }
    if (pts.size === 0) { gest = null; interacting = false; }
  }
  function onWheel(e) { e.preventDefault(); if (palco) { palco.rueda(e); dirty = true; return; } if (pie && pie.toma) { pie.toma.T.acerca(Math.exp(e.deltaY * 0.0012)); dirty = true; return; } if (pie) { pie.paseo.acerca(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)), e.clientX, e.clientY); return; } rect = canvas.getBoundingClientRect(); const g = groundAt(e.clientX, e.clientY, goal); goal.dist *= Math.exp(e.deltaY * 0.0012); clampGoal(); const q = g && planeAt(e.clientX, e.clientY, g[2], goal); if (q) { goal.x += g[0] - q[0]; goal.z += g[1] - q[1]; clampGoal(); } syncCur(); dirty = true; }
  // Edificios que toca el rayo por esa posición de la pantalla, del más cercano al más lejano (cajas)
  function hitBox(cx, cy, list) {
    ndc.set(((cx - rect.left) / rect.width) * 2 - 1, -((cy - rect.top) / rect.height) * 2 + 1); ray.setFromCamera(ndc, camera);
    const o = ray.ray.origin, d = ray.ray.direction, out = [];
    for (const r of list) {
      if (r.libre) { const t = suelto.choca([o.x, o.y, o.z], [d.x, d.y, d.z], r.o.L); if (t >= 0) out.push([t, r]); continue; }
      let t0 = 0, t1 = 1e9; const gira = r.o && r.o.g != null, c = gira ? Math.cos(r.a) : 1, s = gira ? Math.sin(r.a) : 0, X = o.x - r.x, Z = o.z - r.z, w = (gira ? r.lw : r.w) / 2, f = (gira ? r.ld : r.d) / 2; // el rayo, visto desde los lados del edificio
      for (const [p, v, a, b] of [[X * c - Z * s, d.x * c - d.z * s, -w, w], [o.y, d.y, r.y, r.y + r.h], [X * s + Z * c, d.x * s + d.z * c, -f, f]]) { const i = 1 / (Math.abs(v) < 1e-9 ? 1e-9 : v); let u = (a - p) * i, e = (b - p) * i; if (u > e) [u, e] = [e, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, e); }
      if (t0 <= t1) out.push([t0, r]);
    }
    return out.sort((a, b) => a[0] - b[0]);
  }
  // Los nombres de los edificios que lo tienen, encima de cada uno. Desde arriba, los doce más cercanos a lo que se mira; paseando, los
  // que se ven a menos de cuarenta y cinco metros. Mientras se construye no salen, para que no estorben
  const vSitio = new THREE.Vector3();
  function rotulaSitios() {
    const L = []; if (T && !palco && (pie ? !enCasa() : !gridOn && !ghost && cur.dist < 62) && (llamados.length || (T.ermita && T.ermita.n) || suelto.plazas.conNombre.length)) {
      const pon = (k, n, x, y, z, cx, cy) => { const d = Math.hypot(x - camera.position.x, y - camera.position.y, z - camera.position.z), e = pie ? d : Math.hypot(x - cur.x, z - cur.z); vSitio.set(x, y, z).project(camera); if (vSitio.z < 1 && Math.abs(vSitio.x) < 1.05 && vSitio.y > -1 && (pie || vSitio.y < 1)) L.push({ id: `${k}:${n}`, k, cx, cy, nombre: n, x: ((vSitio.x + 1) / 2) * size.w, y: Math.max(((1 - vSitio.y) / 2) * size.h, pie ? 98 : 0), dist: e * 10 }); };
      for (const r of llamados) {
        if (r.hide && r !== casa.visita) continue; if (!pie) { pon(r.k, r.o.n, r.x, r.y + r.h, r.z, r.o.x, r.o.y); continue; }
        if (r === temas.campo.rec && temas.campo.estado(camera.position.x, camera.position.z)) continue; const f = r.libre ? (r.o.r % 2 ? r.w : r.d) : r.ld, x = r.x + Math.sin(r.a) * f * 0.5, z = r.z + Math.cos(r.a) * f * 0.5, dx = x - camera.position.x, dz = z - camera.position.z, d = Math.hypot(dx, dz); if (d > 4.5) continue;
        let tapa = false; for (let i = 1, n = Math.ceil(d / 0.12); i < n && !tapa; i++) { const c = edificioEn(camera.position.x + (dx * i) / n, camera.position.z + (dz * i) / n); tapa = c > 0 && c - 1 !== r.k && !DIAFANOS.has(byId[T.objs[c - 1].b].cat) && T.objs[c - 1].b !== 'plaza'; }
        if (!tapa) pon(r.k, r.o.n, x, r.y + 0.24, z, r.o.x, r.o.y); // sobre la puerta, por debajo del rótulo de la tienda
      }
      if (T.ermita && T.ermita.n && ermita.caja) { const q = ermita.caja; if (!pie || Math.hypot(q.x - camera.position.x, q.z - camera.position.z) < 4.5) pon(K_ERMITA, T.ermita.n, q.x, q.y + (pie ? 0.4 : q.h), q.z, T.ermita.x, T.ermita.y); }
      for (const q of suelto.plazas.conNombre) { const d = Math.hypot(q.x - camera.position.x, q.z - camera.position.z); if (!pie || (d < 4.5 && d > 0.7)) { pon(`P${q.c.id}`, q.c.n, q.x, G.at(q.x, q.z) + (pie ? 0.42 : 0.6), q.z, -1, -1); const u = L[L.length - 1]; if (u && u.k === `P${q.c.id}`) u.p = [q.x * 10, q.z * 10]; } }
      L.sort((a, b) => a.dist - b.dist); L.length = Math.min(L.length, 12);
    } placas.pon(L);
  }
  const probe = new THREE.Mesh(selGeo, selMat); probe.matrixAutoUpdate = false;
  function tap(cx, cy) {
    const guia = !!opts.guia && opts.guia(), su = nombres.toca(cx - rect.left, cy - rect.top), el1 = su && gente.mio(su.id); if (el1 && !el1.p.mio) { gente.llama(el1.p); if (opts.onVecino) opts.onVecino(el1.p.n); return; }
    const alCoro = () => !!opts.onCoro && opts.onCoro() && (tragaClic(), true); if (el1 && guia && el1.p.canta && alCoro()) return; // la de quien juega, en su sitio del coro: su letrero lo tapa, y es al coro a quien se toca
    if (el1 && guia && opts.onGente && !(el1.p.mio.yo && opts.espera && opts.espera())) { if (!el1.p.mio.yo) gente.llama(el1.p); opts.onGente(el1.p.mio, [el1.p.x, el1.p.z]); return; } // construyendo, los letreros de los personajes no estorban: se toca lo que tienen detrás. El suyo, tampoco cuando ya se está eligiendo adónde va
    const placa = placas.toca(cx - rect.left, cy - rect.top); if (!placa && enCoro(cx, cy) && alCoro()) return; if (!placa && guia && fiestas) { hitBox(cx, cy, []); if (fiestas.toca(ray.ray)) { tragaClic(); return; } } if (guia) { if (placa) opts.alMandar(placa.p ? -1 : placa.k, placa.p || null); else { const { k, p } = enPantalla(cx, cy); opts.alMandar(k, p); } return; }
    if (placa && opts.onTap) { opts.onTap(placa.p ? { k: -1, x: toCell(placa.p[0] / 10), y: toCell(placa.p[1] / 10), p: placa.p } : { k: placa.k, x: placa.cx, y: placa.cy }); return; }
    const { k, c, p } = enPantalla(cx, cy); if (opts.onTap) opts.onTap({ k, x: c ? c[0] : -1, y: c ? c[1] : -1, p });
  }
  // ¿Se ha tocado el coro de la plaza? No, si lo tapa un edificio; la plaza en la que canta no cuenta, que sus farolas y sus árboles son calados. cerca: solo hasta esa distancia
  function enCoro(cx, cy, cerca = 1e9) {
    const F = elCoro(); if (!F || !F.hay) return false; const L = hitBox(cx, cy, recs), t = F.choca(ray.ray.origin, ray.ray.direction, pie ? 0 : cur.dist * 0.004); if (t < 0 || t > cerca) return false;
    for (const [t0, r] of L) { if (t0 > t) break; if (r.o.b === 'plaza') continue; if (r.libre) return false; probe.geometry = r.lo.geo; probe.matrix.copy(r.m); probe.matrixWorld.copy(r.m); const q = ray.intersectObject(probe, false); if (q.length && q[0].distance < t) return false; }
    return true;
  }
  // Qué hay en ese punto de la pantalla: { k: edificio o -1, c: casilla, p: punto en metros }
  function enPantalla(cx, cy) {
    let k = -1, best = 1e9; const hits = hitBox(cx, cy, recs), lift0 = groundAt(cx, cy, cur);
    for (const [t0, r] of hits) { if (t0 > best) break; if (r.libre) { best = t0; k = r.k; continue; } probe.geometry = model(r.o.b, r.o.v || 0, !!r.o.m, 1).geo; probe.matrix.copy(r.m); probe.matrixWorld.copy(r.m); const q = ray.intersectObject(probe, false); if (q.length && q[0].distance < best) { best = q[0].distance; k = r.k; } }
    let c = null; if (lift0) { const x = toCell(lift0[0]), y = toCell(lift0[1]); if (x >= 0 && y >= 0 && x < N && y < N) c = [x, y]; }
    if (k < 0 && c) { const q = edificioEn(lift0[0], lift0[1]); if (q > 0) k = q - 1; }
    if (k < 0 && ermita.sitio && ((c && enErmita(T, ...c)) || hitBox(cx, cy, [ermita.caja]).length)) k = K_ERMITA;
    return { k, c, p: lift0 ? metros(lift0) : null };
  }
  const ctxMenu = (e) => e.preventDefault();
  canvas.addEventListener('pointerdown', onDown); canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp); canvas.addEventListener('pointercancel', onUp);
  canvas.addEventListener('wheel', onWheel, { passive: false }); canvas.addEventListener('contextmenu', ctxMenu);

  // ---------- bucle de dibujo ----------
  let wasRefined = false, raf = 0, lastT = performance.now(), lastDraw = 0, time = 0, running = true, lastShadow = 0;
  const easeOutBack = (t) => { const c1 = 1.5, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
  // Al acompañar a alguien, que no lo tape un edificio: se busca el lado más cercano desde el que se le vea y, si no lo hay, se sube
  let ojeo = 0, rumbo = null, vuelta = 0, alto = false; const quien = (id) => (id === 'partido' ? temas.campo.foco() : id === 'desfile' ? fiestas && fiestas.desfile && fiestas.desfile.foco(size.w > size.h ? 0.05 : 0.45) : gente.mio(id)); // a quién acompaña la cámara
  function despeja() {
    const y = lookY(goal.x, goal.z) + 0.15, cerca = recs.filter((r) => Math.abs(r.x - goal.x) < goal.dist + r.w && Math.abs(r.z - goal.z) < goal.dist + r.d);
    const tapa = (az, el) => { for (let i = 1; i <= 16; i++) { const t = (i / 16) * goal.dist, x = goal.x + Math.sin(az) * Math.cos(el) * t, z = goal.z + Math.cos(az) * Math.cos(el) * t; if (cerca.some((r) => enRec(r, x, z, 0.03) && y + Math.sin(el) * t < r.y + r.h + 0.05 && (!r.libre || suelto.casaEn(x, z) === r.o.L))) return true; } return false; };
    for (const el of [goal.el, 0.7, 1]) for (let i = 0; i < 16; i++) { const az = goal.az + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (Math.PI / 8); if (el >= goal.el && !tapa(az, el)) { goal.az = az; goal.el = el; return; } }
  }
  // Lleva la cámara delante de algo: s: { bx, y, bz: su centro, a: hacia dónde mira, mira: los puntos que tienen que verse, alto, ancho, alzas: desde qué alturas se prueba }
  function deFrente(s) {
    sigue = null; const tv = Math.tan((baseFov * DEG) / 2), dist = clamp(Math.max((s.alto || 0.8) / tv, (s.ancho || 0.72) / (tv * (size.w / size.h))), 2.2, s.ancho ? 7 : 3.6);
    // de frente y bajo; si un tejado tapa algún punto, un poco de lado o desde más arriba
    const libre = (az, el) => s.mira.every(([x, y, z]) => { const X = s.bx + Math.sin(az) * Math.cos(el) * dist, Z = s.bz + Math.cos(az) * Math.cos(el) * dist, Y = s.y + Math.sin(el) * dist; for (let i = 1; i <= 24; i++) { const t = i / 24, a = lerp(x, X, t), b = lerp(z, Z, t), c = lerp(y, Y, t); if (recs.some((r) => !(r.o.b === 'plaza') && enRec(r, a, b) && c < r.y + r.h)) return false; } return true; });
    let m = [0.2, 0.75]; busca: for (const el of s.alzas || [0.34, 0.45, 0.58, 0.75]) for (const az of [0.2, -0.2, 0.5, -0.5, 0.8, -0.8]) if (libre(s.a + az, el)) { m = [az, el]; break busca; }
    Object.assign(goal, { x: s.bx, z: s.bz, az: goal.az + angDiff(s.a + m[0] - goal.az), el: m[1], dist }); clampGoal(); inertia = { x: 0, z: 0, az: 0 }; syncCur(); dirty = true; return true;
  }
  const anteCoro = ({ x, y, z, a }) => ({ bx: x, bz: z, y: y + 0.1, a, alto: 0.82, ancho: 0.95, mira: [[-0.36, 0.1, 0.1], [0.36, 0.1, 0.1], [0, 0.1, 0.15], [-0.34, 0.42, -0.3], [0.34, 0.42, -0.3]].map(([u, v, w]) => [x + Math.cos(a) * u + Math.sin(a) * w, y + v, z - Math.sin(a) * u + Math.cos(a) * w]) });
  function stepCamera(dt) {
    if (pie) { const m = !pie.toma && pie.paseo.paso(dt), c = aSalvo(pasoCasa, dt), v = !!pie.toma && aSalvo(pasoToma, dt); if (m || v) ojear(); if (v) binDirty = dirty = true; if (m && pie.cb.cuadro) pie.cb.cuadro(pie.paseo.e); if (marcaT > 0) { marcaT = Math.max(0, marcaT - dt * 1.1); huellaM.material.opacity = marcaT * 0.85; huellaM.scale.setScalar(1.5 - marcaT * 0.5); huellaM.visible = marcaT > 0; dirty = true; } return m || c || v; }
    if (Math.abs(inertia.x) + Math.abs(inertia.z) > 0.02) { goal.x += inertia.x * dt; goal.z += inertia.z * dt; clampGoal(); const k = Math.exp(-dt * 5); inertia.x *= k; inertia.z *= k; }
    if (sigue) { const q = quien(sigue); if (!q) sigue = null; else { goal.x = q.x; goal.z = q.z; if (q.a != null) { if (rumbo != null) vuelta += angDiff(q.a - rumbo); rumbo = q.a; const g = vuelta * Math.min(1, dt * 0.9); goal.az += g; vuelta -= g; } clampGoal(); if (!alto && !interacting && (ojeo -= dt) < 0) { ojeo = 0.5; despeja(); } } }
    if (palco) palco.puesta = palco.paso(dt); if (palco && palco.puesta) { if (inset !== insetGoal) { inset = insetGoal; applyProjection(); } camera.updateMatrixWorld(); scene.fog.near = 17; scene.fog.far = 192; land.place(camera.position.x, camera.position.y, camera.position.z, 700); return false; }
    const k = reduce ? 1 : 1 - Math.exp(-dt * (interacting ? 24 : palco ? 5 : 10));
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
        if (a.rec) { town.remove(a.obj); a.rec.mesh = null; binDirty = true; if (a.rec.libre) { a.obj.geometry.dispose(); if (!anims.some((q) => q.rec && q.rec.libre)) esconde(); } } // ya quieto, pasa a dibujarse con su lote
        else { (a.obj.parent || scene).remove(a.obj); if (a.kind === 'coin') a.obj.material.dispose(); }
      }
    }
    return anims.length > 0;
  }
  function stepAmbient(dt) {
    time += dt; uTime.value = time; uSoplo.value = time * 0.004; uViento.value = time;
    let n = 0;
    for (const s of smokeNear) for (let k = 0; k < 4; k++) {
      const t = (time * 0.16 + s.ph + k / 4) % 1, sc = palco && camera.position.distanceToSquared(s.p) < 6 ? 0 : Math.sin(t * Math.PI) * (0.45 + t * 1.3); // al mirar de cerca, el humo pegado a la cámara lo taparía todo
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
    stepWalkers(dt); camera.updateMatrixWorld(); if (fiestas) fiestas.paso(time, camera, size.h, dt, gente, pie ? camera.position : null); acto.paso(time, camera, size.h, dt, gente); temas.paso(dt, gente, camera, enCasa()); gente.paso(dt, camera, !!pie, size.h); senala(dt);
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
    if (needBin()) { bin(camera, enCasa() ? Q.hi * 0.35 : Q.hi); Object.assign(binned, cur, { inset }); binDirty = false; nearProps(); }
    if (haloM && haloM.visible) placeHalos();
    const falta = !!pie && callejas.hay && !enCasa() && callejas.paso(camera.position.x * 10, camera.position.z * 10); pinta(); rotula(); rotulaSitios(); rotulaCalles(); dirty = falta;
  }
  let quejas = 0; const aSalvo = (f, dt) => { try { return f(dt); } catch (e) { if (quejas++ < 3) console.error('Pueblo:', e); return false; } }; // si falla la gente o un adorno, la imagen sigue y se puede seguir andando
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
    if (!reduce) aSalvo(stepAmbient, ddt); else { camera.updateMatrixWorld(); if (fiestas) fiestas.paso(time, camera, size.h, 0, gente, null); acto.paso(time, camera, size.h, 0, gente); temas.paso(0, gente, camera); gente.paso(0, camera, !!pie, size.h); senala(0); if (sel.visible) selMat.opacity = 0.9; }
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
  // Miniatura de unas casas libres (datos de cada una), con la fachada hacia delante
  function fotoCasas(L) {
    const D = L.map((c) => fuera(c, planoDe(c)).M.datos()), geo = aGeo(D); geo.computeBoundingBox(); const B = geo.boundingBox, w = B.max.x - B.min.x, d = B.max.z - B.min.z; geo.translate(-(B.max.x + B.min.x) / 2, -0.013, -(B.max.z + B.min.z) / 2); const m = new THREE.Mesh(geo, cityMat); m.castShadow = m.receiveShadow = true;
    const u = retrata(m, w, d, B.max.y, 0.9); geo.dispose(); return u;
  }
  const solar0 = (x, w, f) => [[x, 0], [x + w, 0], [x + w, -f], [x, -f]];
  // La de una casa ya hecha: girada para que se le vea la fachada
  function thumbCasa(c) { const a = c.poly[0], b = c.poly[1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l; return fotoCasas([{ ...c, id: -1, suelta: 1, poly: c.poly.map((p) => { const x = p[0] - a[0], z = p[1] - a[1]; return [x * ux + z * uz, -x * uz + z * ux]; }) }]); }
  function fotoCalle(t, k = '') { if (t === 'plaza') { const n = plazaDeMuestra(calleMat, cityMat), u = retrata(n.grupo, n.w, n.d, n.alto, 0.72); for (const m of n.grupo.children) m.geometry.dispose(); return u; } const L = [{ id: 1, p: [[-11, 0], [11, 0]], t, ...(k ? { k } : {}) }], red = crearRed(L), { malla } = sueloCalles(L, red, red.contornos('f'), calleMat); const u = retrata(malla, 2.1, 2.1, 0, 0.62); malla.geometry.dispose(); return u; }
  // La casa propia: como está en el pueblo o, si aún no está, como quedaría
  function thumbHogar() { const o = T.objs.find((q) => q.L && q.L.hog), c = (T.hogar && hayPlano(T.hogar.c) && T.hogar.c) || 'casita', { w, d } = solarDe(c); return thumbCasa(o ? o.L : { ...aspecto(c), hog: c, id: -1, nf: 1, suelta: 1, poly: solar0(0, w, d) }); }
  function thumb(id, v = 0, mini = false) {
    if (id === 'hogar') return thumbHogar();
    const de = id.split(':'); if (de[0] === 'suelo') { if (!thumbCache.has(id)) thumbCache.set(id, muestraDe(de[1])); return thumbCache.get(id); } if (de[0] === 'via' || de[0] === 'modelo' || id === 'casas') { if (!thumbCache.has(id)) thumbCache.set(id, de[0] === 'via' ? fotoCalle(de[1], de[2]) : fotoCasas(id === 'casas' ? [[-9, 6, 1], [-3, 6.6, 0], [3.6, 5.8, 2]].map(([x, w, m], i) => ({ ...MODELOS[m].o, id: -2 - i, sem: 5 + i * 7, poly: solar0(x, w, 9), nf: 1, ...(i === 1 ? { cal: 2 } : {}) })) : [{ ...MODELOS[+de[1]].o, id: -1, sem: 9, poly: solar0(0, 8, 9), nf: 1, suelta: 1 }])); return thumbCache.get(id); }
    const key = id + (byId[id].caras && v >= 1000 ? `:${Math.floor(v / 1000)}` : '') + (mini ? ':m' : ''); if (thumbCache.has(key)) return thumbCache.get(key);
    const b = byId[id]; let g, w, d, hgt;
    if (b.street) { // un trocito de calle en ángulo
      const c = [[0, 1], [1, 1], [2, 1], [1, 2], [1, 0]], has = (x, y) => c.some((q) => q[0] === x - 20 && q[1] === y - 20);
      g = streetMesh(c.map((q) => [q[0] + 20, q[1] + 20, id]), (x, y) => (has(x, y) ? id : null), landMat); g.matrixAutoUpdate = true; g.position.set(-cellX(21), 0, -cellX(21)); w = d = 1.5; hgt = 0.2;
    } else { const m = model(id, v, mini), D = dims(b, 0, mini); g = new THREE.Mesh(m.geo, cityMat); g.castShadow = g.receiveShadow = true; w = D[0] * CELL; d = D[1] * CELL; hgt = m.h; if (id === 'noria') { const wh = new THREE.Mesh(whG, cityMat); wh.position.y = 0.96; g.add(wh); } }
    const url = retrata(g, w, d, hgt); if (b.street) g.geometry.dispose(); thumbCache.set(key, url); return url;
  }
  // Foto de algo solo, sobre un trocito de campo
  function retrata(g, w, d, hgt, cerca = 1) {
    const s = (Math.max((w + d) * 0.62, hgt * 0.95, 0.5) + 0.1) * cerca;
    thumbScene.add(g); tGround.scale.set(w + 0.08, d + 0.08, 1); uGlow.value.set(0x3E4A53);
    tSun.position.set(2.2 * s, 4 * s, 3 * s); Object.assign(tSun.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 0.2, far: 11 * s }); tSun.shadow.camera.updateProjectionMatrix();
    tCam.position.set(1.62 * s, 1.75 * s + hgt * 0.4, 2.25 * s); tCam.lookAt(0, hgt * 0.4, 0);
    const { out, big } = readTarget(144, 144, () => { renderer.shadowMap.needsUpdate = true; renderer.render(thumbScene, tCam); });
    thumbScene.remove(g); if (L) uGlow.value.set(L.glow);
    out.getContext('2d').drawImage(big, 0, 0, 144, 144); return out.toDataURL('image/png');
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
    setTown, draft, select, preview, mark, focus, frente, thumbCasa, marca(o) { elegida = false; marcas.pon(o); }, get suelto() { return suelto; }, plots(l) { land.plots(l); dirty = true; }, harvestFx, thumb, snapshot, showGrid,
    andar, get pie() { return pie; }, entrar(k) { const r = pie && todos().find((q) => q.k === k); return !!r && !!casa.ficha(r) && entrar(r); }, salir, planta, casa, get dentro() { return enCasa(); },
    // Pedir algo a quien atiende, usar un asiento y dejarlo. viene(mio): que se vaya haciendo la figura del personaje de Nuria
    pide: (p, q, dice) => !!pie && pideA(p, q, dice), usa: (q, f) => !!pie && usaAsiento(q, f), deja: dejaToma, get desdeFuera() { return !!(pie && pie.toma); }, viene(mio) { if (!pie || !mio) return; if (enCasa()) { if (casa.nuria.mia) casa.nuria.mia.viene(mio); } else gente.viste(); },
    // Lo que tiene cerca quien mira, para el sonido (js/ambiente.js). Las personas, en metros; lo demás, en unidades del pueblo
    oye: () => ({ t: T, pie: pie && pie.paseo.e, sitio: pie && sitioDe(pie.paseo.e), cur, noche: L ? L.lamp : 0, gente: gente.lista, corros: gente.corros, fuentes: props.water, nidos: props.storks, quieto: reduce, banda: (pie && casa.banda()) || acto.banda() || (fiestas ? fiestas.banda() : null), fervor: fiestas && fiestas.desfile && fiestas.desfile.fervor ? fiestas.desfile.fervor() : null, campo: temas.campo.suena(), sueltos: agents.map((a) => ({ cl: KINDS[a.k].cl, x: a.x, z: a.z, quieto: a.wait > 0 })) }),
    // Dónde cae en la pantalla la puerta de un edificio, y a qué distancia: para el letrero de «Tu casa»
    letrero(k) { const r = recs.find((q) => q.k === k); if (!r || !pie) return null; const q = pie.puerta(r) || { x: r.x, z: r.z }, v = new THREE.Vector3(q.x, r.y + 0.27, q.z), d = Math.hypot(q.x - camera.position.x, q.z - camera.position.z); v.applyMatrix4(camera.matrixWorldInverse); const de = v.z < -0.02; v.applyMatrix4(camera.projectionMatrix); return { x: ((v.x + 1) / 2) * size.w, y: ((1 - v.y) / 2) * size.h, de, d, p: q }; },
    setInset(px) { if (pie) return; insetGoal = Math.max(0, px); if (reduce) { inset = insetGoal; applyProjection(); placeCamera(); } binDirty = dirty = true; },
    zoom(f) { goal.dist *= f; clampGoal(); syncCur(); dirty = true; },
    rotate(dir) { goal.az += (dir * Math.PI) / 4; syncCur(); dirty = true; },
    // Los vecinos que quieren algo (ver gente.js) · retiene(n, seg): se queda quieto y atento mientras se habla con él; con 0, sigue su camino · trae(n): a pie, lo pone delante
    avisos(m) { gente.avisos(m); dirty = true; },
    retiene(n, seg) { const q = gente.mio('#' + n); if (!q) return false; if (seg) gente.llama(q.p, seg); else gente.deja(q.p); return true; },
    trae(n) { return !!pie && gente.trae(n); },
    // A pie, mira al vecino n de manera que su cara quede por encima de una tarjeta que tapa px por abajo; sin n, la vista vuelve a su altura
    encara(n = null, px = 0) {
      if (!pie) return; const P = pie.paseo, e = P.e; if (n == null) { P.mira(); return; }
      let c = enCasa() ? casa.suyo && casa.suyo(e.x, e.z) : gente.mio('#' + n); if (c && c.p) c = { n, x: c.p.x / 10, z: c.p.z / 10, y: (c.p.y + c.p.alto) / 10 }; if (!c || c.n !== n) return; if (c.quien) casa.llama(c.quien); // y él mira a quien le habla
      const dx = c.x - e.x, dz = c.z - e.z, d = Math.hypot(dx, dz); if (d < 0.05 || d > 0.8) return; const H = size.h, y = Math.min(H / 2, Math.max(104, (H - px) * 0.36));
      P.mira(Math.atan2(-dx, -dz), Math.max(-0.85, Math.min(0.4, Math.atan2(c.y - e.y, d) - Math.atan((1 - (2 * y) / H) * Math.tan((camera.fov * Math.PI) / 360)))));
    },
    // Deja de acompañar a nadie y se aleja lo justo para construir
    aparta(min) { sigue = null; goal.dist = Math.max(goal.dist, min); goal.el = Math.max(goal.el, 0.72); clampGoal(); inertia = { x: 0, z: 0, az: 0 }; syncCur(); dirty = true; },
    // La cámara acompaña a uno de los personajes propios, o a un vecino, hasta que se arrastra el mapa. lejos: desde arriba, a esa distancia como mucho; si no, a su lado
    sigue(id, lejos = 0) { const q = id && gente.mio(id); sigue = q ? id : null; alto = !!lejos; if (!q) return false; Object.assign(goal, { x: q.x, z: q.z, dist: Math.min(goal.dist, lejos || 1.9), el: alto ? Math.max(goal.el, 0.66) : Math.min(goal.el, 0.5) }); clampGoal(); if (!alto) despeja(); inertia = { x: 0, z: 0, az: 0 }; syncCur(); dirty = true; return true; },
    // El personaje de quien juega: dónde está, en metros
    get yo() { if (pie) { const e = pie.paseo.e; return { x: e.x * 10, z: e.z * 10, rumbo: e.giro + Math.PI, anda: !!e.ruta }; } const y = gente.yo; return y && { x: y.p.x, z: y.p.z, rumbo: y.rumbo, anda: !!y.ruta }; },
    // Mandarlo a un edificio (k) o a un punto en metros (p). Devuelve { falta: a cuántos metros se queda del sitio, largo } o null si no hay por dónde · fin(): al llegar
    manda({ k = -1, p = null, ya = false }, fin) {
      const y = gente.yo; if (!y || pie || !G) return null; const v = pisada(), d = aDonde(v, { k, p }); if (!d) return null;
      const R = guiar(v.mundo, y, d); if (!R) return null; gente.manda(R.R, fin, ya); dirty = true; return { falta: R.falta * 10, largo: R.largo * 10 };
    },
    para() { gente.para(); dirty = true; },
    // Lo mismo, pero a pie: va sola hasta allí si no se toca nada. Devuelve { falta, ruta: lo que queda por andar, que va menguando, o null si ya está, fin: [x, z] } o null
    camina(q) {
      if (!pie || !G) return null; const e = pie.paseo.e, d = aDonde(pie, q), R = d && guiar(pie.mundo, e, d); if (!R) return null; if (e.sentado) pie.paseo.levanta(); pie.meta = null; const ruta = R.R.length > 1 ? R.R.slice(1) : null;
      e.ruta = ruta; e.final = R.falta < 0.2 && d.giro != null ? d.giro : null; e.girando = null; e.frenado = false; dirty = true; return { falta: R.falta * 10, ruta, fin: R.R[R.R.length - 1] };
    },
    // Al final del camino que lleve, de golpe
    salta() { const e = pie && pie.paseo.e, R = e && e.ruta; if (!R || !R.length) return false; const u = R[R.length - 1], v = R[R.length - 2] || [e.x, e.z]; Object.assign(e, { x: u[0], z: u[1], giro: e.final != null ? e.final : Math.atan2(v[0] - u[0], v[1] - u[1]), ruta: null, final: null, girando: null, vx: 0, vz: 0 }); pie.esta(e.x, e.z); shadowsDirty = binDirty = dirty = true; return true; },
    // Si no se ve, la cámara va a buscarlo; y si está muy lejos, se acerca
    asoma() { const y = gente.yo; if (!y) return; const v = new THREE.Vector3(y.x, G ? G.at(y.x, y.z) : 0, y.z).project(camera); if (v.z < 1 && Math.abs(v.x) < 0.8 && v.y < 0.6 && v.y > -0.35 && goal.dist < 60) return; sigue = null; Object.assign(goal, { x: y.x, z: y.z, dist: Math.min(goal.dist, 26) }); clampGoal(); inertia = { x: 0, z: 0, az: 0 }; syncCur(); dirty = true; },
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
    get fiestas() { return fiestas; }, temas, get ermita() { return ermita; }, verFiesta() {
      const s = fiestas && fiestas.sitio, f = fiestas && !pie && quien('desfile');
      if (f) { sigue = 'desfile'; rumbo = null; vuelta = 0; Object.assign(goal, { x: f.x, z: f.z, az: goal.az + angDiff(f.a + 0.35 - goal.az), el: 0.5, dist: size.w > size.h ? 3.2 : 2.5 }); // y gira con ella en las esquinas
        clampGoal(); despeja(); inertia = { x: 0, z: 0, az: 0 }; syncCur(); dirty = true; return true; }
      return !!s && !pie && deFrente(s);
    },
    // Lo que ha convocado Nuria: el coro que haya · la verbena: { x, z: desde dónde mirarla a pie, fx, fz: la pista } · verla de frente · que su personaje salga a bailar
    get coro() { return elCoro(); }, verbena: () => acto.verbena, verVerbena() { const v = acto.verbena; return !!v && !pie && !palco && deFrente(v.frente); }, baila: () => !pie && gente.baila(), get acto() { return acto; },
    // A pie: vuelve la vista hacia un punto
    mira(x, z) { if (!pie) return; const e = pie.paseo.e; pie.paseo.mira(Math.atan2(e.x - x, e.z - z), 0); },
    // En el cine o en el teatro: va a una butaca libre y se sienta. Devuelve si ya está hecho, o si no hay que seguir intentándolo (ha echado a andar por su cuenta)
    butaca() {
      if (!pie) return true; const e = pie.paseo.e; if (e.frenado || e.sentado) return true; if (!enCasa() || e.ruta || pie.meta) return false; const q = casa.butaca && casa.butaca(e.x, e.z, (x, z) => pie.mundo.libre(x, z)); if (!q) return true;
      if (!pie.paseo.ve(q.x, q.z)) pie.paseo.sienta(q.s); else pie.meta = { asiento: q.s }; dirty = true; return true;
    },
    // La cámara va al coro, a la plaza
    verCoro() { const c = elCoro(); return !!c && c.hay && !pie && !palco && deFrente(anteCoro(c.sitio)); },
    // El concierto del coro (js/coro/concierto.js). entra(): si el personaje de quien juega no estaba con el coro, llega andando, y avisa; sin él, de golpe. como: 'frente', 'sitio' (el de quien juega, que entonces no se ve) o null para dejarlo. false: no hay coro
    palco(como, entra = null) {
      const coro = elCoro, c = coro(); let viene = false; if (como && (pie || !c || !c.hay || (como === 'sitio' && !c.hueco))) return false;
      if (como && !palco) { const S = c.sitio, cerca = recs.filter((r) => r.o.b !== 'plaza' && Math.hypot(r.x - S.x, r.z - S.z) < 4 + r.w + r.d); sigue = null; inertia = { x: 0, z: 0, az: 0 }; pts.clear(); gest = null; interacting = false; select(null); gente.masCerca(6, ELENA); viene = gente.aSuSitio(entra && c.camino, entra || undefined);
        palco = crearPalco({ cam: camera, cur, goal, coro, quieto: reduce, mide: () => { const k = Math.max(0.3, 1 - insetGoal / size.h); return [Math.tan((baseFov * DEG) / 2) * k, size.w / size.h / k, size.h * k]; }, tapan: tapanVista(S), tapa: (x, y, z) => cerca.some((r) => y < r.y + r.h + 0.03 && enRec(r, x, z, 0.03) && (!r.libre || suelto.casaEn(x, z) === r.o.L)) }); }
      if (!palco) return true; const era = palco.sentada; if (como) { palco.sienta(como === 'sitio'); if (palco.sentada) gente.aSuSitio(); } else { palco = null; gente.masCerca(0); }
      gente.oculta(como === 'sitio'); applyProjection(); if (era || !como) { const S = c && c.sitio; camera.rotation.order = 'XYZ'; if (S) deFrente(anteCoro(S)); if (era) { Object.assign(cur, goal); placeCamera(); } }
      binDirty = shadowsDirty = dirty = true; return viene ? 'entra' : true;
    },
    // Ver de cerca el desfile de la fiesta (js/tribuna.js). como: qué se mira, un id de sus planos, o null para dejarlo. Devuelve la cámara (js/pueblo-tribuna.js), o null si no hay desfile
    tribuna(como) {
      const des = () => fiestas && fiestas.desfile; if (como && (pie || (palco && !palco.pon) || !des() || !des().planos || !des().hay)) return null;
      if (como && !palco) { sigue = null; inertia = { x: 0, z: 0, az: 0 }; pts.clear(); gest = null; interacting = false; select(null); gente.masCerca(6, null, true); const era = { ...goal };
        const alto = (r, x, z) => r.y + r.h + 0.03, dentro = (r, x, y, z) => y < alto(r, x, z) && enRec(r, x, z, 0.03) && (!r.libre || suelto.casaEn(x, z) === r.o.L);
        palco = crearTribuna({ era, cam: camera, cur, goal, planos: () => (des() && des().hay && des().planos ? des().planos() : []), suelo: height, quieto: reduce, mide: () => { const k = Math.max(0.3, 1 - insetGoal / size.h); return [Math.tan((baseFov * DEG) / 2) * k, size.w / size.h / k]; }, tapa: (x, y, z) => recs.some((r) => r.o.b !== 'plaza' && !r.hide && Math.abs(r.x - x) < r.w + r.d && Math.abs(r.z - z) < r.w + r.d && dentro(r, x, y, z)) || (!!fiestas && fiestas.tapa(x, y, z)) }); }
      if (como && des().alMirar) des().alMirar(); if (como) palco.pon(como); else if (palco && palco.pon) { const { era } = palco; palco = null; gente.masCerca(0); camera.rotation.order = 'XYZ'; Object.assign(goal, era); clampGoal(); } if (L) setLightValues(L, false); applyProjection(); binDirty = shadowsDirty = dirty = true; return palco;
    },
    get enTribuna() { return palco && palco.pon ? palco : null; }, get enPalco() { return !!palco && !palco.pon; }, get dirige() { return gente.entero(ELENA); }, // si a quien dirige ya se le ve de cuerpo entero
    // La cámara va al partido y sigue el balón, desde enfrente de la grada (js/temas/ficha.js)
    verPartido() { const f = temas.campo.foco(), r = temas.campo.rec; if (!f || pie) return false; sigue = 'partido'; rumbo = null; vuelta = 0; Object.assign(goal, { x: f.x, z: f.z, az: goal.az + angDiff(r.a - goal.az), el: 0.4, dist: size.w > size.h ? 2.5 : 2.9 }); clampGoal(); inertia = { x: 0, z: 0, az: 0 }; syncCur(); dirty = true; return true; },
    // Una butaca libre de la grada, para empezar a pasear desde ella: { x, z, giro }; y, ya a pie, sentarse
    grada() { const q = temas.campo.buena(); return q && { x: q.ante[0], z: q.ante[1], giro: q.sitio.giro + Math.PI, sitio: q.sitio }; }, sienta(s) { if (pie) pie.paseo.sienta(s); },
    // Cómo se llama la calle por la que se pasea, o la que hay en un punto (en metros)
    get calle() { return pie && callejas.hay && !enCasa() ? callejas.calle(camera.position.x * 10, camera.position.z * 10) : ''; }, calleEn: (x, z) => callejas.en(x, z), callejas,
    get siguiendo() { return sigue; }, rehazTemas() { if (!T) return; rebuildProps(); rebuildWalkers(); shadowsDirty = dirty = true; },
    camara(q) { if (q) { framed = true; frameTown(); Object.assign(goal, q); clampGoal(); Object.assign(cur, goal); placeCamera(); binDirty = shadowsDirty = dirty = true; } return { ...goal }; },
    dbg: { cur, goal, casa, get recs() { return recs; }, get gente() { return gente; }, get agents() { return agents; }, get walkSet() { return walkSet; }, paint, camera, get ghost() { return ghostRec; }, limits: () => [MIN_DIST, maxDist()], lockQuality(n = reg.n) { for (const r of [regs.pueblo, regs.pie]) { r.cuadro = r.quieto = () => {}; Object.defineProperty(r, 'n', { value: n, configurable: true }); r.empieza = () => n; } applyQuality(); }, get reg() { return reg; }, step: stepAmbient, edgePan, stop() { cancelAnimationFrame(raf); raf = 0; running = false; }, tick(dt) { refine(1e9); stepCamera(dt); stepAnims(dt); stepGhost(dt); stepAmbient(dt); paint(performance.now()); } },
    destroy() {
      if (!R3.lost) ensayado(); if (pie) { sueltaToma(); pie.paseo.para(); pie = null; } casa.cierra(false); uPie.value = 0; running = false; cancelAnimationFrame(raf); raf = 0; ro.disconnect(); nombres.suelta(); placas.suelta(); senales.suelta(); callejas.suelta(); gente.suelta(); gente = null; animales.suelta(); if (fiestas) fiestas.suelta(); temas.suelta(); acto.suelta(); ermita.suelta();
      document.removeEventListener('visibilitychange', onVis);
      canvas.removeEventListener('pointerdown', onDown); canvas.removeEventListener('pointermove', onMove); canvas.removeEventListener('pointerup', onUp); canvas.removeEventListener('pointercancel', onUp);
      canvas.removeEventListener('wheel', onWheel); canvas.removeEventListener('contextmenu', ctxMenu);
      suelto.suelta(); marcas.suelta(); const shared = new Set([cityMat, landMat, calleMat, ghostMat, smokeMat]);
      for (const b of batches.values()) if (b.im) b.im.dispose();
      const seen = new Set([...batches.values()].map((b) => b.m.geo)); // la geometría de los edificios se guarda entre visitas
      for (const b of batches.values()) b.m.geo.dispose(); // se libera la memoria de la gráfica; se vuelve a subir al entrar
      land.destroy(); scene.traverse((o) => { if (o.isInstancedMesh) o.dispose(); if (o.geometry && !seen.has(o.geometry)) o.geometry.dispose(); if (o.material && !shared.has(o.material)) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } });
      if (sun.shadow.map) sun.shadow.map.dispose(); if (tSun.shadow.map) tSun.shadow.map.dispose();
      haloT.dispose(); coin.dispose(); sombraHojas.dispose(); if (hierba) hierba.suelta(); if (mHierba) mHierba.dispose(); if (R3.acabado) { R3.acabado.suelta(); R3.acabado = null; } renderer.renderLists.dispose(); canvas.remove();
    },
  };
}
