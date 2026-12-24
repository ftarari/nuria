// La procesión de Semana Santa en marcha: la cruz de guía, los nazarenos, los pasos con sus costaleros, la banda y quien la ve pasar.
// La monta js/pueblo-fiestas.js. Quién sale está en js/semana-santa.js y los pasos, en js/pueblo-pasos.js.
import * as THREE from './lib/three.min.js';
import { N } from './pueblo-datos.js';
import { toCell, hash2 } from './pueblo-terreno.js';
import { camino, traza, aparca } from './pueblo-ruta.js';
import { Builder } from './pueblo-modelos.js';
import { crearLlamas, crearCharco } from './pueblo-luces.js';
import { crearManchas } from './gente-lejos.js';
import { hazPaso, hazImagenes, ANCHO, LARGO } from './pueblo-pasos.js';
import { hermandad } from './semana-santa.js';
import { LLEVA, nazareno, acolito, capataz, musico, devoto } from './gente-fiestas.js';

const PI = Math.PI, U = 10, NO = { noao: true }, A = ANCHO / U, L = LARGO / U; // las personas van en metros
const VEL = 0.052, EJE = 0.17, FILA = 0.17, ALZA = 0.013; // unidades por segundo · del centro del paso a donde gira · entre un nazareno y el siguiente · cuánto sube el paso con los costaleros debajo
const lim = (x, a, b) => (x < a ? a : x > b ? b : x);
const PAREJAS = [5, 6, 8, 9, 10, 11, 12]; // de nazarenos delante de cada paso, por nivel de calidad

// ---------------- Lo que llevan en la mano ----------------
// En unidades del pueblo, con el origen a los pies de quien lo lleva y mirando a +Z
const ORO = 0xC79A35, PLATA = 0xC4C9CE, MADERA = 0x4A2D1C;
const UTILES = {
  cruz(b) { b.cbox(0.009, 0.2, 0.007, 0, 0.165, 0.034, MADERA, NO); b.cbox(0.098, 0.009, 0.007, 0, 0.226, 0.034, MADERA, NO); for (const [x, y] of [[0, 0.268], [0.051, 0.226], [-0.051, 0.226], [0, 0.063]]) b.ico(0.0075, x, y, 0.034, PLATA, NO); b.cyl(0.012, 0.012, 0.004, 10, 0, 0.226, 0.036, PLATA, { noao: true, rx: PI / 2, center: true }); },
  farol(b) { b.cyl(0.0016, 0.0016, 0.16, 6, 0, 0.05, 0.034, PLATA, NO); b.cyl(0.011, 0.006, 0.005, 6, 0, 0.208, 0.034, PLATA, NO); b.cyl(0.0125, 0.01, 0.026, 6, 0, 0.213, 0.034, 0xF3DFAE, NO); for (let k = 0; k < 6; k++) { const a = (k / 6) * PI * 2; b.cbox(0.0012, 0.027, 0.0012, Math.sin(a) * 0.0114, 0.226, 0.034 + Math.cos(a) * 0.0114, PLATA, NO); } b.cyl(0.003, 0.015, 0.009, 6, 0, 0.239, 0.034, PLATA, NO); b.ico(0.003, 0, 0.251, 0.034, PLATA, NO); },
  cirial(b) { b.cyl(0.0014, 0.0016, 0.18, 6, 0, 0.045, 0.034, PLATA, NO); for (const y of [0.1, 0.16, 0.2]) b.sph(0.0042, 7, 5, 0, y, 0.034, PLATA, NO); b.cyl(0.0068, 0.003, 0.012, 8, 0, 0.222, 0.034, PLATA, NO); b.cyl(0.0024, 0.0026, 0.04, 6, 0, 0.234, 0.034, 0xF1E4C4, NO); },
  corneta(b) { const c = 0xE0B64C, o = { noao: true, rx: PI / 2 - 0.12, center: true }; b.cyl(0.0007, 0.0007, 0.03, 5, 0, 0.1545, 0.029, c, o); b.cyl(0.0007, 0.0007, 0.02, 5, 0, 0.15, 0.03, c, o); b.cyl(0.0046, 0.0018, 0.006, 10, 0, 0.1522, 0.05, c, { ...o, open: 1 }); b.cyl(0.0018, 0.0008, 0.008, 8, 0, 0.1530, 0.043, c, o); for (const z of [0.028, 0.031, 0.034]) b.cyl(0.0007, 0.0007, 0.007, 5, 0, 0.149, z, 0xC79A35, NO); },
  tambor(b) { b.cyl(0.0205, 0.0205, 0.022, 14, -0.003, 0.082, 0.034, 0x25315A, { noao: true, rx: 0.2 }); for (const y of [0.0815, 0.1035]) b.cyl(0.0215, 0.0215, 0.003, 14, -0.003, y, 0.034 + (y - 0.08) * 0.2, 0xE0B64C, { noao: true, rx: 0.2 }); b.cyl(0.0195, 0.0195, 0.0006, 14, -0.003, 0.107, 0.0386, 0xF1ECDF, { noao: true, rx: 0.2 }); },
  palma(b) { b.push(-0.026, 0.092, 0.016); const q = new THREE.Matrix4().makeRotationX(0.3); b.m.multiply(q); b.cyl(0.0008, 0.0014, 0.16, 5, 0, 0, 0, 0xD6C06C, NO); for (let k = 0; k < 13; k++) { const t = k / 13; for (const s of [-1, 1]) b.cbox(0.0011, 0.036 * (1 - t * 0.55), 0.0004, s * 0.0065 * (1 - t * 0.6), 0.05 + t * 0.105, 0, k % 2 ? 0xEADB95 : 0xDCC876, { noao: true, rz: s * -0.42 }); } b.pop(); },
};
const FUEGO = { farol: [0, 0.224, 0.034, 1.6], cirial: [0, 0.2775, 0.034, 1] };
// El cirio: de dónde sale y hacia dónde apunta, y de largo, 1,15 m
const CIRIO = { p: [-0.0235, 0.09, 0.0135], d: new THREE.Vector3(-0.13, 0.86, 0.42).normalize(), l: 0.115 };

// raiz: de dónde cuelga · mat: el material de los edificios · quieto: «Reducir animaciones» · cual: la hermandad · montada: solo se ven sus pasos, parados
export function crearProcesion({ raiz, mat, quieto, cual, montada }) {
  const H = hermandad(cual), T = H.tramos, n = T.length, fija = quieto || montada, grupo = new THREE.Group(), S = new THREE.Group(), sombras = crearManchas(n), { g: charcoG, m: charcoM } = crearCharco(), charcos = new THREE.InstancedMesh(charcoG, charcoM, n); raiz.add(grupo); S.scale.setScalar(1 / U); S.add(sombras.malla); grupo.add(S, charcos); charcos.frustumCulled = false; charcos.renderOrder = 1; charcoM.uniforms.uF.value = 0; grupo.visible = false;
  let ruta = null, salia = '' /* de dónde salía */, nivel = 3, s = 0, prisa = 1, marcha = fija ? 0 : 1, alza = fija ? 0 : 1, anda = !fija, reloj = 24, fi = 0, largo = 0, filas = [], gente = [], mirones = [], vivo = true, tareas = 0, sastre = null; const a = {}, b = {}, M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), E = new THREE.Vector3(1, 1, 1), UNO = new THREE.Vector3(1, 1, 1), Y = new THREE.Vector3(0, 1, 0), CERO = new THREE.Matrix4().makeScale(0, 0, 0);

  // ---- Los pasos ----
  // Tres modelos de cada uno, como las carrozas, y las imágenes, que se visten aparte
  const PASOS = T.map((t, i) => { const { geo, llamas } = hazPaso(t.paso, 1), malla = new THREE.Mesh(geo, mat), fuego = crearLlamas(90); malla.rotation.order = 'YXZ'; malla.receiveShadow = true; const prende = (F) => { fuego.empieza(); for (const f of F) fuego.pon(...f); fuego.acaba(); }; prende(llamas); malla.add(fuego.malla); grupo.add(malla); return { i, t, malla, fuego, prende, geo: [geo], llamas: [llamas], ve: 0, d: 0, s: 0, a: 0, fuera: false, im: null, de: null, pide: false }; });
  const hazte = (c, k) => { if (c.geo[k]) return; const { geo, llamas } = hazPaso(c.t.paso, 1 - k); c.geo[k] = geo; c.llamas[k] = llamas; };
  const HASTA = [0, 5, 2.1]; let hechos = false;
  function detalla(cam) {
    let hecho = false; for (const c of PASOS) { const d = c.fuera ? 99 : c.malla.position.distanceTo(cam.position); c.lejos = d; let k = nivel > 2 ? 2 : nivel ? 1 : d < 1.6 ? 1 : 0; while (k && d > HASTA[k] + (c.ve >= k ? 0.3 : 0)) k--; if (!c.geo[k]) { if (hecho) return; hecho = true; hazte(c, k); } if (k !== c.ve) { c.ve = k; c.malla.geometry = c.geo[k]; c.prende(c.llamas[k]); } if (c.im) { c.im.g.visible = d < 45; c.im.nivel(d < 0.75 && nivel > 3 ? 0 : d < 2.4 ? 1 : 2); } }
  }
  // Los modelos de cerca se hacen al poco de entrar, uno a uno, para que no dé un tirón al acercarse
  function prepara() { if (hechos) return; hechos = true; const L = PASOS.flatMap((c) => [[c, 1], ...(nivel > 2 ? [[c, 2]] : [])]), sig = () => { if (!vivo || !L.length) return; const [c, k] = L.shift(); hazte(c, k); tareas = setTimeout(sig, 350); }; tareas = setTimeout(sig, 1500); }
  // Las imágenes se visten con lo mismo que los vecinos; si cambia la calidad, se vuelven a vestir
  function viste(vecinos) {
    const o = vecinos.sastre(), c = PASOS.find((q) => q.de !== o.taller); if (sastre && sastre.mat !== o.mat && sastre.taller === o.taller) for (const q of PASOS) if (q.im) for (const f of q.im.figs) f.malla.material = o.mat; sastre = o; if (!c || PASOS.some((q) => q.pide)) return;
    c.pide = true; hazImagenes(c.t.paso, o.taller, o.mat, mat, nivel > 1).then((im) => { c.pide = false; if (!vivo || vecinos.sastre().taller !== o.taller) { im.suelta(); return; } if (c.im) { c.malla.remove(c.im.g); c.im.suelta(); } c.im = im; c.de = o.taller; for (const f of im.figs) f.malla.material = vecinos.sastre().mat; c.malla.add(im.g); }, () => { setTimeout(() => { c.pide = false; }, 5000); });
  }

  // ---- Los costaleros: por debajo de los faldones solo se les ven los pies ----
  const pieG = (() => { const q = new Builder(141, 0); q.liso = true; q.cyl(0.0052, 0.0044, 0.021, 6, 0, 0.004, 0, 0xEDE9DF, NO); q.sph(0.0052, 7, 5, 0, 0.0025, 0.004, 0x1D1B1F, { noao: true, sx: 0.85, sy: 0.75, sz: 2.1 }); return q.build().geo; })(), COLS = 5, BANCOS = 6, pies = new THREE.InstancedMesh(pieG, mat, n * COLS * BANCOS * 2); pies.frustumCulled = false; pies.visible = false; grupo.add(pies);
  function calza() {
    let k = 0; if (alza > 0.02) for (const c of PASOS) { if (c.fuera || c.lejos > 3.2) continue; for (let z = 0; z < BANCOS; z++) for (let x = 0; x < COLS; x++) for (const l of [-1, 1]) { const f = fi * 2 + (l > 0 ? PI : 0), p = Math.sin(f) * 0.0085 * marcha, up = Math.max(0, Math.cos(f)) * 0.0035 * marcha; P.set((x - (COLS - 1) / 2) * 0.043 + l * 0.0095, up, (z - (BANCOS - 1) / 2) * 0.076 + p); M.compose(P, Q.identity(), UNO); pies.setMatrixAt(k++, M.premultiply(c.suelo)); } }
    pies.count = k; pies.visible = k > 0; if (k) pies.instanceMatrix.needsUpdate = true;
  }

  // ---- Lo que llevan ----
  const cirioG = new THREE.CylinderGeometry(0.0017, 0.0019, CIRIO.l, 7, 1).translate(0, CIRIO.l / 2, 0), cirioM = new THREE.MeshLambertMaterial(), geos = {}; let utiles = {}, cirios = null, llamas = null;
  function reparteUtiles() {
    for (const k in utiles) { grupo.remove(utiles[k]); utiles[k].dispose(); } utiles = {}; if (cirios) { grupo.remove(cirios); cirios.dispose(); cirios = null; } if (llamas) { grupo.remove(llamas.malla); llamas.suelta(); llamas = null; } const C = {}; for (const q of gente) if (q.util) { q.num = C[q.util] || 0; C[q.util] = q.num + 1; }
    for (const k in C) { if (k === 'cirio') { cirios = new THREE.InstancedMesh(cirioG, cirioM, C[k]); const c = new THREE.Color(); for (const q of gente) if (q.util === 'cirio') cirios.setColorAt(q.num, c.set(q.color)); cirios.frustumCulled = false; grupo.add(cirios); continue; } if (!geos[k]) { const q = new Builder(142, 0); q.liso = true; UTILES[k](q); geos[k] = q.build().geo; } utiles[k] = new THREE.InstancedMesh(geos[k], mat, C[k]); utiles[k].frustumCulled = false; grupo.add(utiles[k]); }
    llamas = crearLlamas(gente.length + 1); if (cal) for (const k of ['uE', 'uPx', 'uT']) llamas.u[k].value = cal[k].value; if (cal) llamas.u.uLejos.value.copy(cal.uLejos.value); grupo.add(llamas.malla);
  }
  let cal = null;
  const DE = [1, -1].map((l) => ({ p: new THREE.Vector3(CIRIO.p[0] * l, CIRIO.p[1], CIRIO.p[2]), q: new THREE.Quaternion().setFromUnitVectors(Y, new THREE.Vector3(CIRIO.d.x * l, CIRIO.d.y, CIRIO.d.z)) })), ESPEJO = new THREE.Vector3(-1, 1, 1); // cada fila lo lleva por fuera
  function empuna(q, x, y, z, g, alto, fuera) {
    const m = q.util === 'cirio' ? cirios : utiles[q.util]; if (!m) return; if (fuera) { m.setMatrixAt(q.num, CERO); return; } const e = alto / 1.7; M.compose(P.set(x, y, z), Q.setFromAxisAngle(Y, g), E.setScalar(e)); if (q.util === 'cirio') { const o = DE[q.x > 0 ? 1 : 0]; M2.compose(o.p, o.q, UNO); M2.premultiply(M); m.setMatrixAt(q.num, M2); P.set(0, CIRIO.l + 0.003, 0).applyMatrix4(M2); llamas.pon(P.x, P.y, P.z, 1); } else { if (q.util === 'palma' && q.x > 0) M.scale(ESPEJO); m.setMatrixAt(q.num, M); const f = FUEGO[q.util]; if (f) { P.set(f[0], f[1], f[2]).applyMatrix4(M); llamas.pon(P.x, P.y, P.z, f[3]); } } E.set(1, 1, 1);
  }

  // ---- El orden: de la cruz de guía a la banda. d: a qué distancia de la cabeza · x: a qué lado ----
  function forma(tope) {
    let pares = PAREJAS[nivel], F = [], D = 0;
    for (;; pares--) {
      F = []; D = 0; const va = (k, d, x, quien, util, mas) => F.push({ k, d, x, ...quien, util, ...mas });
      if (!montada) { va('guia', 0, 0, nazareno(T[0], 1201), 'cruz'); for (const l of [-1, 1]) va(`luz${l}`, 0.035, l * 0.075, nazareno(T[0], 1203 + l), T[0].traje ? 'cirial' : 'farol'); D = 0.22; }
      T.forEach((t, i) => {
        if (!montada) {
          for (let j = 0; j < pares; j++) { for (const l of [-1, 1]) { const nn = 1210 + i * 60 + j * 2 + (l + 1) / 2, nino = !t.traje && !i && j > 0 && j < 3; va(`n${i}.${j}.${l}`, D, l * 0.098, nazareno(t, nn, nino), nino ? null : t.palma ? 'palma' : 'cirio', { color: t.cirio, nino }); } D += FILA; }
          for (let j = 0; j < 2; j++) for (const l of [-1, 1]) va(`c${i}.${j}.${l}`, D + j * 0.1, l * 0.055, acolito(1330 + i * 8 + j * 2 + (l + 1) / 2, t.cinto || 0x8A1622), 'cirial'); D += 0.2; va(`cap${i}`, D, 0.112, capataz(1350 + i), null); D += 0.07;
        }
        D += L + 0.03; PASOS[i].d = D; D += L + (montada ? 0.35 : 0.16);
      });
      if (!montada) { for (let j = 0; j < (nivel > 1 ? 4 : 3); j++) { for (let k = 0; k < 4; k++) va(`m${j}.${k}`, D, (k - 1.5) * 0.066, musico(1360 + j * 4 + k), j === 0 ? 'tambor' : 'corneta'); D += 0.105; } }
      if (D <= tope || pares <= 2) break;
    } filas = F; largo = D;
  }

  const ciclo = () => (ruta.cerrado ? ruta.largo : ruta.largo + largo + 1);
  const rumbo = (q, e) => { ruta.punto(q + e, a); ruta.punto(q - e, b); return Math.atan2(a.x - b.x, a.z - b.z); };
  function coloca() {
    sombras.empieza(); const mece = Math.sin(fi) * marcha; PASOS.forEach((c) => {
      const q = s - c.d, m = c.malla; ruta.punto(q + EJE, a); ruta.punto(q - EJE, b); const dx = a.x - b.x, dz = a.z - b.z, l = Math.hypot(dx, dz) || 1, borde = ruta.cerrado ? 1 : lim(Math.min(q - 0.3, ruta.largo - q - 0.3) / 0.16, 0, 1), y = (a.y + b.y) / 2 + 0.017; c.fuera = borde <= 0; m.visible = !c.fuera; c.a = Math.atan2(dx, dz); c.s = q; const cs = Math.cos(c.a), sn = Math.sin(c.a), X = (a.x + b.x) / 2, Z = (a.z + b.z) / 2;
      m.rotation.set(-Math.atan2(a.y - b.y, l), c.a, 0); m.position.set(X, y, Z); m.scale.setScalar(Math.max(0.01, borde)); c.suelo = (c.suelo || new THREE.Matrix4()).compose(m.position, Q.setFromEuler(m.rotation), m.scale);
      m.rotation.z = mece * 0.012; m.position.set(X + cs * mece * 0.0028, y + ALZA * alza + Math.abs(Math.cos(fi)) * 0.0012 * marcha, Z - sn * mece * 0.0028); m.updateMatrixWorld();
      if (!c.fuera) sombras.pon(X * U, y * U, Z * U, 1.75 * borde, 3.2 * borde, c.a); charcos.setMatrixAt(c.i, M.compose(P.set(X, y + 0.012, Z), Q.setFromEuler(m.rotation), E.set(0.8 * borde, 1, 1.15 * borde))); E.set(1, 1, 1);
    }); sombras.acaba(); charcos.instanceMatrix.needsUpdate = true;
  }
  const sitio = (q) => { const t = s - q.d, g = rumbo(t, 0.05), fuera = !ruta.cerrado && (t < 0.25 || t > ruta.largo - 0.25); ruta.punto(t, a); return [a.x + q.x * Math.cos(g), a.y + 0.018, a.z - q.x * Math.sin(g), g, fuera]; };

  // Dónde va la banda y qué toca, para js/ambiente.js. Al parar siguen un poco y callan; parada del todo o con los pasos solos, nada
  const banda = () => { const q = filas.find((o) => o.util === 'tambor'); if (!q || fija) return null; const [x, , z, , fuera] = sitio(q); return fuera ? null : { x, z, toque: marcha * prisa > 0.25 ? (cual === 'negros' ? 'luto' : 'procesion') : null }; };

  return {
    banda, get hay() { return !!ruta; }, get ruta() { return ruta; }, pasa: (i) => !!ruta && ruta.celdas.has(i), get pasos() { return PASOS; }, get marcha() { return marcha; }, get largo() { return largo; },
    // Lo que se mira al ir a verla: el primer paso que se vea
    foco(atras) { if (!ruta) return null; const c = PASOS.find((o) => !o.fuera), p = ruta.punto(c ? c.s - atras * 0.3 : ruta.en, {}); return { x: p.x, y: p.y, z: p.z, a: c ? c.a : 0 }; },
    choca: (x, z, r) => !!ruta && PASOS.some((c) => { if (c.fuera) return false; const dx = x - c.malla.position.x, dz = z - c.malla.position.z, k = Math.cos(c.a), m = Math.sin(c.a); return Math.abs(dx * k - dz * m) < A + r && Math.abs(dx * m + dz * k) < L + r; }),
    // Como la cabalgata (js/pueblo-reyes.js). x, z: por delante de qué pasa. Devuelve quién sale en ella
    monta(W, x, z, postes, calidad) {
      const C = camino(W.red, x, z), sale = `${x},${z}`, era = ruta && sale === salia; salia = sale; ruta = C && traza(C, W.suelo, W.red); grupo.visible = !!ruta; gente = []; mirones = []; nivel = calidad; if (!ruta) return []; forma(ruta.cerrado ? ruta.largo - 1.4 : Math.max(3.2, ruta.largo * 0.8));
      const de = PASOS[0].d - L; if (fija) s = aparca(ruta, PASOS[n - 1].d - PASOS[0].d, L) + PASOS[0].d; else if (!era) s = ruta.en + de - 0.7; s = ruta.cerrado ? ((s % ruta.largo) + ruta.largo) % ruta.largo : fija ? s : ((s % ciclo()) + ciclo()) % ciclo(); coloca();
      for (const q of filas) { const [X, Y, Z, g] = sitio(q), F = q.util === 'cirio' || q.util === 'palma' ? LLEVA[q.x > 0 ? 'zurdo' : 'cirio'] : q.util === 'corneta' || q.util === 'tambor' ? LLEVA[q.util] : q.util ? LLEVA.vara : null; gente.push({ ...q, k: `s${q.k}`, q, x: X, y: Y, z: Z, a: g, fuerza: F, brazo: q.util ? (q.util === 'corneta' ? 1.5 : 0.75) : 0, callado: 1 }); } reparteUtiles();
      let m = 0; const cuantos = nivel > 1 ? 16 : 11; for (let k = 0; k < 22 && m < cuantos; k++) for (const lado of [-1, 1]) {
        const h = hash2(k, lado, 63), q = ruta.en + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.17 + (h - 0.5) * 0.07; if (m >= cuantos || h > 0.86 || (!ruta.cerrado && (q < 0.6 || q > ruta.largo - 0.6))) continue; const g1 = rumbo(q + 0.06, 0.06), g2 = rumbo(q - 0.06, 0.06); if (Math.abs(g1 - g2) > 0.15) continue; ruta.punto(q, P);
        const X = P.x + Math.cos(g1) * lado * 0.215, Z = P.z - Math.sin(g1) * lado * 0.215; if (W.map[toCell(Z) * N + toCell(X)] >= 0) continue; const o = devoto(m++, H.luto), p = { k: `sp${k}${lado}`, x: X, y: null, z: Z, a: g1 - (lado * PI) / 2, v: o.v, n: o.n, s: q }; mirones.push(p); gente.push(p);
      }
      prepara(); return gente;
    },
    // Como en la cabalgata: dt, segundos · yo: quien pasea, o null
    paso(dt, vecinos, cam, yo) {
      if (!ruta) return; detalla(cam); viste(vecinos);
      if (!fija) { // andan un rato y paran: bajan el paso, descansan y lo vuelven a levantar. Si quien pasea se pone delante de uno, esperan
        const tapa = yo && PASOS.some((c) => { if (c.fuera) return false; const dx = yo.x - c.malla.position.x, dz = yo.z - c.malla.position.z, k = Math.cos(c.a), m = Math.sin(c.a), f = dx * m + dz * k; return f > 0 && f < L + 0.32 && Math.abs(dx * k - dz * m) < A + 0.05; }); prisa += lim((tapa ? 0 : 1) - prisa, -dt * 1.6, dt * 0.6);
        if ((reloj -= dt) < 0) { anda = !anda; reloj = anda ? 26 + Math.random() * 16 : 9 + Math.random() * 5; } marcha += lim((anda && alza > 0.95 ? 1 : 0) - marcha, -dt * 0.7, dt * 0.5); alza += lim((anda || marcha > 0.05 || reloj < 1.6 ? 1 : 0) - alza, -dt * 0.9, dt * 1.6); const v = marcha * prisa; fi = (fi + dt * 2.7 * v) % (PI * 2); s = (s + VEL * v * dt) % ciclo(); coloca();
      } calza(); llamas.empieza();
      for (const q of gente) {
        const p = vecinos.fijo(q.k);
        if (q.s != null) { if (!p) continue; let c = null, cd = 1.5; for (const o of PASOS) { const d = o.fuera ? 9 : Math.hypot(o.malla.position.x - q.x, o.malla.position.z - q.z); if (d < cd) { cd = d; c = o; } } if (c && !quieto) { p.ve = [c.malla.position.x * U, (c.malla.position.y + 0.28) * U, c.malla.position.z * U]; p.atento = Math.max(p.atento, 0.3); } continue; } // miran al paso
        const [x, y, z, g, fuera] = sitio(q.q); empuna(q, x, y, z, g, p ? p.alto : 1.7, fuera); if (!p) continue; p.fuera = fuera; p.x = x * U; p.y = y * U; p.z = z * U; p.puesto.giro = p.rumbo = p.quiere = g; p.puesto.vel = fija ? 0 : VEL * U * marcha * prisa;
      }
      llamas.acaba(); if (cirios) cirios.instanceMatrix.needsUpdate = true; for (const k in utiles) utiles[k].instanceMatrix.needsUpdate = true;
    },
    luz(u, V) { cal = u; for (const f of [...PASOS.map((c) => c.fuego), ...(llamas ? [llamas] : [])]) { f.u.uE.value = u.uE.value; f.u.uLejos.value.copy(u.uLejos.value); } charcoM.uniforms.uF.value = V.lamp * 0.3; charcos.visible = V.lamp > 0.03; },
    brilla(u) { for (const f of [...PASOS.map((c) => c.fuego), ...(llamas ? [llamas] : [])]) { f.u.uT.value = u.uT.value; f.u.uPx.value = u.uPx.value; } },
    suelta() { vivo = false; clearTimeout(tareas); raiz.remove(grupo); for (const c of PASOS) { for (const g of c.geo) if (g) g.dispose(); c.fuego.suelta(); if (c.im) c.im.suelta(); } sombras.suelta(); charcos.dispose(); charcoG.dispose(); charcoM.dispose(); pies.dispose(); pieG.dispose(); for (const k in utiles) utiles[k].dispose(); for (const k in geos) geos[k].dispose(); if (cirios) cirios.dispose(); cirioG.dispose(); cirioM.dispose(); if (llamas) llamas.suelta(); },
  };
}
