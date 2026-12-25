// El probador: un personaje de cuerpo entero sobre una losa, con la cámara que gira a su alrededor, y las muestras de ropa y peinados.
// La pantalla (botones, bandejas y listas) está en js/personajes.js.
import * as THREE from './lib/three.min.js';
import { crearTaller } from './gente-taller.js';
import { crearPersona } from './gente-vida.js';
import { crearEsqueleto, posa, huesoDe } from './gente-andares.js';
import { ficha } from './personajes-datos.js';
import { aparato } from './calidad.js';

const FOV = 24, RAD = Math.PI / 180, LOSA = 0.68, lim = (x, a, b) => (x < a ? a : x > b ? b : x), suave = (x) => x * x * (3 - 2 * x);
const MUESTRA = 208; // lado de las muestras, en puntos
// Qué se mira en cada encuadre: altura del centro y alto que ha de caber, en metros. c: altura de los ojos · a: alto con sombrero y todo
const ENCUADRE = {
  cuerpo: (c, a) => [a * 0.5 - 0.06, a * 1.1 + 0.16, 0.85, 0], torso: (c) => [c - 0.33 * (c / 1.55), 0.86 * (c / 1.55), 0.7, 0.02], piernas: (c) => [c * 0.31, c * 0.72, 0.6, 0], pies: (c) => [c * 0.06, c * 0.3, 0.42, 0.04], medias: (c) => [c * 0.17, c * 0.4, 0.5, 0.02], manos: (c) => [c * 0.55, 0.5 * (c / 1.55), 0.74 * (c / 1.55), 0],
  cara: (c) => [c - 0.012, 0.34, 0.27, 0.05], pelo: (c) => [c - 0.03, 0.47, 0.36, 0.03], cabeza: (c, a) => [(c - 0.2 + a) / 2, Math.max(0.47, a - c + 0.26), 0.38, 0.04],
  // Solo para las muestras, con su giro, su altura de cámara y cuánto se va a un lado: lo pequeño, de cerca; lo que va por detrás, por detrás
  oreja: (c) => [c - 0.045, 0.24, 0.2, 0.02, 0.98, 0.02, 0.02], escote: (c) => [c - 0.2 * (c / 1.55), 0.42 * (c / 1.55), 0.4, 0.04, 0.32, 0.1], nuca: (c) => [c - 0.02, 0.47, 0.36, -0.02, 2.55, 0.12], espalda: (c) => [c - 0.3 * (c / 1.55), 0.8 * (c / 1.55), 0.7, -0.05, 2.5, 0.08],
  sien: (c) => [c - 0.03, 0.47, 0.36, 0.03, -0.75, 0.08], munecad: (c) => [c * 0.545, 0.3 * (c / 1.55), 0.3, 0, -0.75, 0.05, -0.15 * (c / 1.55)],
  velo: (c, a) => [(c - 0.75 + a) / 2, a - c + 0.86, 0.7, -0.05, 2.35, 0.05], muneca: (c) => [c * 0.545, 0.3 * (c / 1.55), 0.3, 0, 0.75, 0.05, 0.15 * (c / 1.55)],
};
const ojosDe = (y) => y + 0.04 * (y / 1.45); // de la articulación de la cabeza a los ojos

// Losa hidráulica: el dibujo se repite y, al andar, se desliza bajo los pies
function dibujoLosa() {
  const n = 256, c = Object.assign(document.createElement('canvas'), { width: n, height: n }), g = c.getContext('2d'); g.fillStyle = '#E9E0CC'; g.fillRect(0, 0, n, n);
  const m = n / 2, pet = (x, y, r, col, k = 8, gi = 0) => { g.fillStyle = col; g.beginPath(); for (let i = 0; i <= k * 2; i++) { const a = (i / (k * 2)) * Math.PI * 2 + gi, q = i % 2 ? r * 0.52 : r; g[i ? 'lineTo' : 'moveTo'](x + Math.sin(a) * q, y + Math.cos(a) * q); } g.fill(); };
  for (const [x, y] of [[0, 0], [n, 0], [0, n], [n, n]]) { g.fillStyle = '#2F5E46'; g.beginPath(); g.arc(x, y, 62, 0, 7); g.fill(); g.fillStyle = '#E9E0CC'; g.beginPath(); g.arc(x, y, 50, 0, 7); g.fill(); pet(x, y, 42, '#B4573C'); g.fillStyle = '#E9E0CC'; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); }
  pet(m, m, 74, '#2F5E46', 8, Math.PI / 8); pet(m, m, 56, '#E9E0CC', 8, Math.PI / 8); pet(m, m, 44, '#C99A4A'); g.fillStyle = '#B4573C'; g.beginPath(); g.arc(m, m, 13, 0, 7); g.fill();
  g.strokeStyle = 'rgba(80,70,55,.35)'; g.lineWidth = 2; g.strokeRect(0, 0, n, n); for (let i = 0; i < 2600; i++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,.07)' : 'rgba(60,45,30,.07)'; g.fillRect(Math.random() * n, Math.random() * n, 2 + Math.random() * 3, 2 + Math.random() * 3); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function borroso() { const n = 128, c = Object.assign(document.createElement('canvas'), { width: n, height: n }), g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 20, 64, 64, 64); q.addColorStop(0, 'rgba(30,24,16,.42)'); q.addColorStop(0.6, 'rgba(30,24,16,.16)'); q.addColorStop(1, 'rgba(30,24,16,0)'); g.fillStyle = q; g.fillRect(0, 0, n, n); return new THREE.CanvasTexture(c); }

// alTocar(id): se ha tocado a uno de los que están juntos · rotula(l): dónde queda en la imagen la cabeza de cada uno de ellos, para ponerle el nombre
export async function crearEscena(caja, { quieto = false, alFallar = () => {}, alPerder = () => {}, alTocar = null, rotula = null } = {}) {
  const ap = aparato(), pobre = ap.id === 'sin', render = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }), lienzo = render.domElement; lienzo.className = 'cs-lienzo'; lienzo.tabIndex = -1; lienzo.setAttribute('aria-hidden', 'true');
  render.setClearColor(0, 0); render.shadowMap.enabled = true; render.shadowMap.type = THREE.PCFShadowMap; caja.append(lienzo);
  const taller = crearTaller({ nivel: pobre ? 3 : 5, donde: 'editor' }), mat = taller.material(!pobre), esc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(FOV, 1, 0.1, 40), camM = new THREE.PerspectiveCamera(FOV, 1, 0.1, 40);
  let vivo = true, W = 1, H = 1, libre = [70, 20, 0], sucio = 3, raf = 0, antes = 0, calma = 0;
  // Luz de patio: el cielo por arriba, el sol de lado y un contraluz suave que separa la figura del fondo
  esc.add(new THREE.HemisphereLight(0xFFF9F0, 0xB9A68C, 1.75)); const sol = new THREE.DirectionalLight(0xFFF1DC, 2.4); sol.position.set(2.1, 3.9, 3.6); sol.castShadow = true; sol.shadow.mapSize.setScalar(pobre ? 1024 : 2048); Object.assign(sol.shadow.camera, { left: -1.1, right: 1.1, top: 1.6, bottom: -1.5, near: 1, far: 9 }); sol.shadow.bias = -0.0006; sol.shadow.normalBias = 0.01; sol.shadow.radius = 3; sol.target.position.set(0, 1, 0); esc.add(sol, sol.target); const contra = new THREE.DirectionalLight(0xDDE8F4, 0.9); contra.position.set(-2.5, 2.6, -3); esc.add(contra);
  const dib = dibujoLosa(), losa = new THREE.Mesh(undefined, new THREE.MeshLambertMaterial({ map: dib })); losa.receiveShadow = true; const canto = new THREE.Mesh(new THREE.CylinderGeometry(1, 0.985, 0.05, 72, 1, true).translate(0, -0.025, 0), new THREE.MeshLambertMaterial({ color: 0xCDBD9F })), pozo = new THREE.Mesh(new THREE.PlaneGeometry(3, 3).rotateX(-Math.PI / 2).translate(0, -0.052, 0), new THREE.MeshBasicMaterial({ map: borroso(), transparent: true, depthWrite: false })); esc.add(pozo, canto, losa);
  // La losa crece para que quepa una familia. Las baldosas son siempre del mismo tamaño
  function ensancha(rx, rz) { const t = new THREE.CircleGeometry(1, 72).rotateX(-Math.PI / 2).scale(rx, 1, rz), uv = t.attributes.uv, po = t.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, po.getX(i) / 0.34, -po.getZ(i) / 0.34); losa.geometry.dispose(); losa.geometry = t; canto.scale.set(rx, 1, rz); pozo.scale.set(rx, 1, rz); const c = sol.shadow.camera, l = Math.max(1.1, rx * 1.15); c.left = -l; c.right = l; c.updateProjectionMatrix(); } ensancha(LOSA, LOSA);

  // ---------------- El personaje ----------------
  let per = null, enc = 'cuerpo', ojos = 1.55, alto = 1.7, pend = null, haciendo = false, anda = false, paseo = 0; const espera = [];
  const pasos = { x: 0, z: 0 };
  function pone(p, fig, g) {
    if (per && per.fig) { esc.remove(per.fig.malla); per.fig.dispose(); per.fig = null; }
    if (!per || per.id !== p.id) { per = crearPersona(ficha(p), { anda: p.anda, quieta: p.quieta }); per.id = p.id; per.rumbo = 0; }
    per.anda = p.anda; per.propia = p.quieta; per.postura(p.quieta); per.sep = Math.max(0, p.f.peso) * 0.13; per.encarna(fig, g); fig.malla.material = mat; fig.malla.castShadow = fig.malla.receiveShadow = true; fig.malla.frustumCulled = false; esc.add(fig.malla);
    ojos = ojosDe(g.J[huesoDe('head') * 3 + 1]); alto = g.alto; meta(); per.vive(0); per.dibuja(); if (corro) fig.malla.visible = false; sucio = 3; render.shadowMap.needsUpdate = true;
  }
  async function viste(p) {
    pend = p; if (haciendo) return new Promise((si) => espera.push(si)); haciendo = true;
    while (pend && vivo) { const q = pend; pend = null; try { const { fig, g } = await taller.figura(ficha(q), mat); if (!vivo) { fig.dispose(); break; } if (pend && pend.id !== q.id) { fig.dispose(); continue; } pone(q, fig, g); } catch (e) { if (vivo && !pend) alFallar(e); } }
    haciendo = false; for (const si of espera.splice(0)) si();
  }

  // ---------------- Varios a la vez ----------------
  // l: [{ p, x, z, r }]: cada uno en su sitio y hacia dónde mira (js/familias.js). Los que ya estaban y no han cambiado no se rehacen; los nuevos saludan al llegar
  let corro = null, vez = 0, ancho = 1, techo = 1.8, abajo = false;
  const pies = (q) => q.z > 0.05 && corro.some((k) => k.z < q.z - 0.2 && Math.abs(k.x - q.x) < 0.5);
  const fuera = (q) => { if (q.per.fig) { esc.remove(q.per.fig.malla); q.per.fig.dispose(); q.per.fig = null; } };
  async function reune(l) {
    const n = ++vez, antes = corro || []; if (!l || !l.length) { corro = null; for (const q of antes) fuera(q); if (per && per.fig) per.fig.malla.visible = true; ensancha(LOSA, LOSA); if (rotula) rotula([]); if (antes.length) { enc = 'cuerpo'; meta(); } sucio = 3; return; }
    corro = l.map((q) => { const F = ficha(q.p), k = JSON.stringify(F), y = antes.find((z) => z.id === q.p.id && z.k === k); if (y) return Object.assign(y, { x: q.x, z: q.z, r: q.r, p: q.p }); const v = crearPersona(F, { anda: q.p.anda, quieta: q.p.quieta }); v.rumbo = v.quiere = q.r; v.sep = Math.max(0, q.p.f.peso) * 0.13; return { id: q.p.id, k, F, per: v, x: q.x, z: q.z, r: q.r, p: q.p, sale: antes.length > 0 }; });
    for (const q of antes) if (!corro.includes(q)) fuera(q); if (per && per.fig) per.fig.malla.visible = false; const X = corro.map((q) => Math.abs(q.x)), Z = corro.map((q) => Math.abs(q.z)); ancho = Math.max(...X) * 2 + 0.75; abajo = corro.some(pies); techo = Math.max(...corro.map((q) => q.per.alto)) + 0.06; ensancha(Math.max(LOSA, Math.max(...X) + 0.5), Math.max(LOSA * 0.8, Math.max(...Z) + 0.45)); enc = 'corro'; meta(); sucio = 3;
    for (const q of corro) { if (q.per.fig) continue; try { while (haciendo && vivo) await new Promise((si) => setTimeout(si, 30)); const { fig, g } = await taller.figura(q.F, mat); if (!vivo || n !== vez || !corro.includes(q)) { fig.dispose(); if (n !== vez) return; continue; } q.per.encarna(fig, g); fig.malla.material = mat; fig.malla.castShadow = fig.malla.receiveShadow = true; fig.malla.frustumCulled = false; if (corro.length > 4) fig.nivel(1); esc.add(fig.malla); q.per.vive(0); if (q.sale && !quieto) q.per.saluda(); sucio = 3; } catch (e) { if (vivo && n === vez) alFallar(e); return; } }
  }
  const V = new THREE.Vector3();
  // Quién hay bajo el dedo: el que tiene el cuerpo más cerca
  function cual(x, y) { const c = lienzo.getBoundingClientRect(); let b = null, bv = 46; for (const q of corro) { if (!q.per.fig) continue; for (const k of [0.25, 0.55, 0.85]) { V.set(q.x, q.per.alto * k, q.z).project(cam); const d = Math.hypot((V.x + 1) / 2 * W - (x - c.left), (1 - V.y) / 2 * H - (y - c.top)) + (q.z < 0 ? 6 : 0); if (d < bv) { bv = d; b = q; } } } return b; }

  // ---------------- Cámara ----------------
  const o = { th: 0.32, ph: 0.06, y: 0.85, h: 2, w: 0.85, z: 0, zoom: 1 }, m = { y: 0.85, h: 2, w: 0.85, z: 0 }; let va = null, inercia = 0, puesta = false;
  function meta(ya) { const [y, h, w, z] = enc === 'corro' ? (abajo ? [techo * 0.5 - 0.02, techo * 1.1 + 0.64, ancho, 0] : [techo * 0.5 + 0.05, techo * 1.1 + 0.46, ancho, 0]) : ENCUADRE[enc](ojos, alto); const dif = Math.abs(m.y - y) + Math.abs(m.h - h) + Math.abs(m.w - w); if (dif < 1e-3 && puesta) return; m.y = y; m.h = h; m.w = w; m.z = z; if (ya || !puesta || quieto) { Object.assign(o, m); va = null; puesta = true; } else va = { de: { y: o.y, h: o.h, w: o.w, z: o.z, th: o.th, ph: o.ph, zoom: o.zoom }, a: va && va.a.th != null ? { ...va.a, ...m } : { ...m }, t: 0 }; sucio = 3; }
  function mira(c, q, w, h, L) {
    const [ar, ab, de] = L, vw = Math.max(80, w - de), vh = Math.max(80, h - ar - ab), t = Math.tan((FOV * RAD) / 2), d = Math.max(q.h / (2 * t) * (h / vh), q.w / (2 * t) * (h / vw)) / q.zoom;
    c.aspect = w / h; c.position.set(Math.sin(q.th) * Math.cos(q.ph) * d, q.y + Math.sin(q.ph) * d, Math.cos(q.th) * Math.cos(q.ph) * d + q.z); c.lookAt(0, q.y, q.z); c.near = Math.max(0.05, d - 2.5); c.far = d + 4; c.setViewOffset(w, h, w / 2 - vw / 2, h / 2 - (ar + vh / 2), w, h); c.updateProjectionMatrix();
  }
  function mide() { const r = caja.getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height); const dpr = window.devicePixelRatio || 1; render.setPixelRatio(pobre ? 1 : lim(dpr, 1, W * H > 1.2e6 ? 1.75 : 2.5)); render.setSize(W, H, false); sucio = 3; }
  const ro = new ResizeObserver(mide); ro.observe(caja); mide();

  // Un dedo o el ratón giran; dos dedos o la rueda acercan
  const dedos = new Map(); let sep0 = 0, z0 = 1, vel = 0, movido = 0;
  const baja = (e) => { if (e.button > 0) return; lienzo.setPointerCapture(e.pointerId); dedos.set(e.pointerId, [e.clientX, e.clientY]); vel = inercia = 0; movido = 0; if (dedos.size === 2) { const [a, b] = [...dedos.values()]; sep0 = Math.hypot(a[0] - b[0], a[1] - b[1]); z0 = o.zoom; } }, mueve = (e) => {
    const p = dedos.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; dedos.set(e.pointerId, [e.clientX, e.clientY]); movido += Math.abs(dx) + Math.abs(dy); if (va && va.a.th != null) va = null;
    if (dedos.size === 2) { const [a, b] = [...dedos.values()], s = Math.hypot(a[0] - b[0], a[1] - b[1]); if (sep0 > 10) o.zoom = lim((z0 * s) / sep0, 0.75, 2.6); } else { vel = -dx * 0.0095; o.th += vel; o.ph = lim(o.ph + dy * 0.004, -0.12, 0.6); } calma = 0; sucio = 3;
  }, sube = (e) => { if (!dedos.delete(e.pointerId)) return; if (!dedos.size && !quieto && Math.abs(vel) > 0.01) inercia = vel; if (movido < 8 && corro) { const q = cual(e.clientX, e.clientY); if (q) { q.per.saluda(); if (alTocar) alTocar(q.id); } } else if (movido < 8 && per) per.saluda(); }, rueda = (e) => { e.preventDefault(); o.zoom = lim(o.zoom * Math.exp(-e.deltaY * 0.0012), 0.75, 2.6); calma = 0; sucio = 3; };
  lienzo.addEventListener('pointerdown', baja); lienzo.addEventListener('pointermove', mueve); lienzo.addEventListener('pointerup', sube); lienzo.addEventListener('pointercancel', sube); lienzo.addEventListener('wheel', rueda, { passive: false });
  lienzo.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (vivo) alPerder(); });

  // ---------------- Muestras ----------------
  // Cada prenda o peinado, puesto en este mismo personaje: se dibuja en una esquina del lienzo y se copia, antes de pintar la escena
  const cola = [], hechas = new Map(); let turno = 0, lista = null; const lado = MUESTRA;
  function pinta1() {
    if (!lista) return; const { fig, g, q } = lista; lista = null; const pr = render.getPixelRatio(), l = Math.min(lado / pr, W, H), esq = crearEsqueleto(g.J, g), c = ojosDe(g.J[huesoDe('head') * 3 + 1]);
    posa(esq, { anda: 'normal', fase: 0, quieta: 'neutra', t: 1, k: 0, mira: [0, 0], aire: 0, sep: Math.max(0, q.f.peso || 0) * 0.13 }); fig.mueve(esq.m, 0); fig.malla.position.set(30, 0, 0); fig.malla.material = mat; fig.malla.receiveShadow = true; fig.malla.frustumCulled = false; fig.nivel(0); esc.add(fig.malla);
    const [y, h, w, z, th = q.enc === 'pelo' ? 0.62 : 0.42, ph = q.enc === 'pies' ? 0.35 : 0.05, dx = 0] = ENCUADRE[q.enc](c, g.alto); mira(camM, { th, ph, y, h: h * 1.02, w: Math.max(w, h * 0.8), z, zoom: 1 }, 100, 100, [0, 0, 0]); camM.position.x += 30 + dx; camM.updateMatrixWorld();
    const au = render.shadowMap.autoUpdate; render.shadowMap.autoUpdate = false; render.setScissorTest(true); render.setViewport(0, 0, l, l); render.setScissor(0, 0, l, l); losa.visible = canto.visible = pozo.visible = false; const v = corro ? corro.filter((k) => k.per.fig).map((k) => k.per.fig.malla) : per && per.fig ? [per.fig.malla] : []; for (const k of v) k.visible = false; render.render(esc, camM);
    const px = Math.round(l * pr), K = Object.assign(document.createElement('canvas'), { width: lado, height: lado }); K.getContext('2d').drawImage(lienzo, 0, lienzo.height - px, px, px, 0, 0, lado, lado);
    for (const k of v) k.visible = true; losa.visible = canto.visible = pozo.visible = true; render.setScissorTest(false); render.setViewport(0, 0, W, H); render.shadowMap.autoUpdate = au; esc.remove(fig.malla); fig.dispose(); if (hechas.size > 160) hechas.delete(hechas.keys().next().value); hechas.set(q.k, K); q.si(K); sucio = 3; siguiente();
  }
  async function siguiente() {
    if (turno || lista || !vivo) return; while (cola.length && cola[0].viejo && cola[0].viejo()) cola.shift().si(null); const q = cola.shift(); if (!q) return; turno = 1;
    try { while (haciendo && vivo) await new Promise((r) => setTimeout(r, 30)); const { fig, g } = await taller.figura(q.ficha, mat); if (!vivo) fig.dispose(); else { lista = { fig, g, q }; sucio = 3; } } catch (e) { q.si(null); setTimeout(siguiente, 50); } turno = 0; if (!lista) siguiente();
  }

  // ---------------- Cada imagen ----------------
  taller.alCambiar(() => { sucio = 3; }); await taller.listo();
  function cuadro(t) {
    if (!vivo) return; raf = requestAnimationFrame(cuadro); if (document.hidden) { antes = t; return; } const dt = Math.min(0.1, (t - antes) / 1000 || 0.016); calma += dt; if (calma > 2.5 && !va && !inercia && !sucio && !anda && dt < 0.03 && !lista && (corro || (per && !per.gesto))) return; antes = t; // parado, con la mitad de imágenes basta
    if (inercia) { o.th += inercia; inercia *= Math.exp(-4.2 * dt); if (Math.abs(inercia) < 0.0005) inercia = 0; sucio = 2; }
    if (va) { va.t = Math.min(1, va.t + dt / 0.65); const k = suave(va.t); for (const c in va.a) o[c] = va.de[c] + (va.a[c] - va.de[c]) * k; if (va.t >= 1) va = null; sucio = 2; }
    if (corro) {
      const a = Math.atan2(Math.sin(o.th), Math.cos(o.th)); if (!quieto || sucio) for (const q of corro) { const v = q.per; if (!v.fig) continue; v.pide = 0; v.quiere = q.r; v.ve = Math.abs(a) < 1.1 ? [cam.position.x, cam.position.y, cam.position.z] : null; v.vive(quieto ? 0 : dt); v.x = q.x; v.z = q.z; v.dibuja(); }
    } else if (per && per.fig && (!quieto || sucio)) {
      if (paseo > 0 && (paseo -= dt) <= 0) anda = false; per.pide = anda && !quieto ? per.paso() : 0; const x = per.x, z = per.z, frente = enc === 'cara' || enc === 'pelo' || enc === 'cabeza', a = Math.atan2(Math.sin(o.th), Math.cos(o.th)); per.quiere = 0;
      per.ve = frente ? [0, ojos, 4] : Math.abs(a) < 0.95 ? [cam.position.x, cam.position.y, cam.position.z] : null; per.vive(quieto ? 0 : dt); pasos.x += per.x - x; pasos.z += per.z - z; per.x = per.z = 0; dib.offset.set((pasos.x / 0.34) % 1, (-pasos.z / 0.34) % 1); per.dibuja();
    }
    // Los nombres van encima de la cabeza; el de quien tiene a otro detrás, a los pies
    if (lista) pinta1(); if (quieto && !sucio) return; mira(cam, o, W, H, libre); render.render(esc, cam); if (corro && rotula) { cam.updateMatrixWorld(); rotula(corro.filter((q) => q.per.fig).map((q) => { const pie = pies(q); V.set(q.x, pie ? 0 : q.per.alto + 0.06, q.z + (pie ? 0.12 : 0)).project(cam); return { id: q.id, nombre: q.p.n, yo: q.p.yo, x: (V.x + 1) / 2 * W, y: (1 - V.y) / 2 * H + (pie ? 34 : 0), dist: 5 - q.z }; })); } if (sucio) sucio--;
  }
  raf = requestAnimationFrame(cuadro);

  return {
    viste, reune, get juntos() { return !!corro; }, get persona() { return per; }, get ocupado() { return haciendo || (!!corro && corro.some((q) => !q.per.fig)) || !!turno || !!lista || cola.length > 0; }, orb: o,
    enfoca(e, frente) { if (corro) return; enc = e; meta(); if (!va && !quieto) va = { de: { y: o.y, h: o.h, w: o.w, z: o.z, zoom: o.zoom }, a: { ...m }, t: 0 }; if (va) { va.a.zoom = 1; if (frente) { const d = Math.round((o.th - 0.32) / (Math.PI * 2)) * Math.PI * 2 + 0.32; va.de.th = o.th; va.a.th = d; va.de.ph = o.ph; va.a.ph = 0.06; } } else { o.zoom = 1; if (frente) { o.th = 0.32; o.ph = 0.06; } } inercia = 0; sucio = 3; }, get encuadre() { return enc; },
    margen(ar, ab, de) { if (libre[0] === ar && libre[1] === ab && libre[2] === de) return; libre = [ar, ab, de]; sucio = 3; },
    gira(k) { va = { de: { th: o.th }, a: { th: o.th + k }, t: 0 }; if (quieto) { o.th += k; va = null; } sucio = 3; },
    anda(si, seg = 0) { anda = !!si; paseo = si ? seg : 0; calma = 0; }, saluda(id) { if (quieto) return; if (corro) { const q = corro.find((x) => x.id === id); if (q) q.per.saluda(); } else if (per) per.saluda(); },
    // Una muestra: el personaje p, visto desde e. viejo(): ya no hace falta
    muestra(p, e, viejo) { const F = ficha(p), k = e + JSON.stringify(F); if (hechas.has(k)) return Promise.resolve(hechas.get(k)); return new Promise((si) => { cola.push({ f: p.f, ficha: F, enc: e, k, si, viejo }); siguiente(); }); },
    olvida() { for (const q of cola.splice(0)) q.si(null); }, foto() { mira(cam, o, W, H, libre); render.render(esc, cam); return lienzo; },
    suelta() { vivo = false; cancelAnimationFrame(raf); ro.disconnect(); for (const q of cola.splice(0)) q.si(null); if (lista) lista.fig.dispose(); if (per && per.fig) per.fig.dispose(); if (corro) corro.forEach(fuera); corro = null; vez++; taller.alCambiar(() => {}); taller.deja(); esc.traverse((x) => { if (x.geometry && x.isMesh && !x.isSkinnedMesh) { x.geometry.dispose(); if (x.material.map) x.material.map.dispose(); x.material.dispose(); } }); render.dispose(); render.forceContextLoss(); lienzo.remove(); },
  };
}
