// El campo de fútbol en el pueblo: pone en pie a los jugadores del partido (js/temas/partido.js), el balón, las redes, el marcador y
// la afición. Los jugadores son vecinos como los demás (js/gente.js): aquí solo se les dice dónde están y cómo corren.
import * as THREE from '../lib/three.min.js';
import { crearLejanos } from '../gente-lejos.js';
import { crearPartido, LARGO, POSTE, LISTON } from './partido.js';
import { EQUIPOS, plantilla, hincha, aficion, delCampo } from './equipos.js';
import { FILAS, MITAD, HUECO, PUERTA, asiento, piso, hayButaca, pisa, altura, camina, dentro } from './estadio.js';
import { crearRotulos } from './rotulos.js';

const U = 10, PI = Math.PI, PI2 = PI * 2, lim = (x, a, b) => (x < a ? a : x > b ? b : x), Z0 = 3.4, SUELO = 0.21; // el centro del campo y su suelo, en metros, dentro del solar
const CUPO = [26, 40, 60, 90, 110, 130, 150], AFORO = [...Array(FILAS)].flatMap((_, f) => [...Array(MITAD * 2 + 1)].map((_, i) => [f, i - MITAD]).filter(([, s]) => hayButaca(s))); // cuánta gente va y las butacas que hay: [fila, sitio]

// Cómo corre: hacia dónde apuntan los muslos, las piernas y los brazos en cada momento de la zancada. s: cuánto corre, de 0 a 1
const HUESOS = ['spine_01', 'thigh_l', 'calf_l', 'thigh_r', 'calf_r', 'upperarm_l', 'lowerarm_l', 'upperarm_r', 'lowerarm_r'];
const nuevaFuerza = () => HUESOS.map((h) => [h, 0, -1, 0, 0]);
const pon = (q, x, a) => { q[1] = x; q[2] = -Math.cos(a); q[3] = Math.sin(a); };
function corre(F, f, s, brazos, patea) {
  const w = f * PI2, incl = 0.08 + 0.16 * s; F[0][1] = 0; F[0][2] = Math.cos(incl); F[0][3] = Math.sin(incl);
  for (const [i, l, d] of [[1, 1, 0], [3, -1, PI]]) {
    let m = 0.16 + (0.3 + 0.5 * s) * Math.sin(w + d), r = 0.22 + (0.5 + 1.15 * s) * Math.max(0, Math.cos(w + d + 0.45)) ** 1.3;
    if (patea > 0 && l < 0) { const u = 1 - patea / 0.36; m = u < 0.35 ? -0.5 : -0.5 + ((u - 0.35) / 0.65) * 1.7; r = u < 0.35 ? 1.2 : 1.2 * Math.max(0, 1 - (u - 0.35) * 3); }
    pon(F[i], 0.05 * l, m); pon(F[i + 1], 0.02 * l, m - r);
  }
  for (const [i, l, d] of [[5, 1, PI], [7, -1, 0]]) { const a = -0.12 + (0.25 + 0.55 * s) * Math.sin(w + d); pon(F[i], 0.24 * l, a); pon(F[i + 1], -0.12 * l, a + 0.9 + 0.55 * s); }
  if (brazos > 0.04) alza(F, brazos, f, 5);
}
// Los brazos en alto, de alegría o para parar un balón
function alza(F, k, f, i) { for (const [j, l] of [[i, 1], [i + 2, -1]]) { const v = Math.sin(f * PI2 * 2 + l) * 0.12; for (const [q, x, y, z] of [[F[j], 0.5 * l, 0.8 + v, 0.12], [F[j + 1], 0.22 * l + v * 0.5, 0.95, 0.1]]) { q[1] += (x - q[1]) * k; q[2] += (y - q[2]) * k; q[3] += (z - q[3]) * k; } } }

function redes() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.clearRect(0, 0, 64, 64); g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 0); g.lineTo(64, 0); g.moveTo(0, 0); g.lineTo(0, 64); g.stroke();
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const P = [], T = [], I = [], m = 0.16; // lado de cada cuadro
  const cara = (a, b, d, e) => { const n = P.length / 3, l1 = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l2 = Math.hypot(e[0] - a[0], e[1] - a[1], e[2] - a[2]); P.push(...a, ...b, ...d, ...e); T.push(0, 0, l1 / m, 0, l1 / m, l2 / m, 0, l2 / m); I.push(n, n + 1, n + 2, n, n + 2, n + 3); };
  for (const s of [-1, 1]) { const x = s * (LARGO + 0.1), u = x + s * 0.35, v = x + s * 0.95, p = POSTE; cara([x, LISTON, -p], [x, LISTON, p], [u, LISTON, p], [u, LISTON, -p]); cara([u, LISTON, -p], [u, LISTON, p], [v, 0, p], [v, 0, -p]); for (const z of [-p, p]) { const n = P.length / 3; P.push(x, 0, z, x, LISTON, z, u, LISTON, z, v, 0, z); T.push(0, 0, 0, LISTON / m, 0.35 / m, LISTON / m, 0.95 / m, 0); I.push(n, n + 1, n + 2, n, n + 2, n + 3); } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); geo.setIndex(I); return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false }));
}
function bola() {
  const g = new THREE.IcosahedronGeometry(0.135, 2).toNonIndexed(), p = g.attributes.position, c = new Float32Array(p.count * 3), V = new THREE.Vector3(), PENT = []; const f = (1 + Math.sqrt(5)) / 2; for (const a of [-1, 1]) for (const b of [-1, 1]) PENT.push(new THREE.Vector3(0, a, b * f), new THREE.Vector3(a, b * f, 0), new THREE.Vector3(b * f, 0, a)); PENT.forEach((q) => q.normalize());
  for (let i = 0; i < p.count; i += 3) { V.set(0, 0, 0); for (let k = 0; k < 3; k++) V.x += p.getX(i + k), V.y += p.getY(i + k), V.z += p.getZ(i + k); V.normalize(); const n = PENT.some((q) => q.dot(V) > 0.955) ? 0.03 : 0.92; for (let k = 0; k < 9; k++) c[i * 3 + k] = n; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); return new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }));
}

// El marcador: un lienzo que solo se vuelve a pintar cuando cambia algo
function crearMarcador() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 224; const g = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; let clave = '';
  const m = new THREE.Mesh(new THREE.PlaneGeometry(10.4, 2.275), new THREE.MeshBasicMaterial({ map: t })), espalda = new THREE.Mesh(new THREE.BoxGeometry(10.7, 2.5, 0.22), new THREE.MeshLambertMaterial({ color: 0x1B2B23 })); m.position.z = 0.125; const G = new THREE.Group(); G.add(m, espalda); for (const x of [-4.2, 4.2]) { const q = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.9, 0.16), espalda.material); q.position.set(x, -2, -0.1); G.add(q); }
  return { malla: G, mat: m.material, pinta(P) {
    const k = P ? [P.goles, P.fase, P.minuto(), P.parte].join() : 'no'; if (k === clave) return; clave = k; g.fillStyle = '#12211a'; g.fillRect(0, 0, 1024, 224); g.textBaseline = 'middle'; g.textAlign = 'center';
    if (!P) { g.fillStyle = '#e9dfc4'; g.font = '600 84px Figtree, sans-serif'; g.fillText('CAMPO MUNICIPAL', 512, 116); t.needsUpdate = true; return; }
    EQUIPOS.forEach((E, e) => { const x = e ? 1024 - 300 : 0; g.fillStyle = E.tinte; g.fillRect(e ? 1008 : 0, 0, 16, 224); g.fillStyle = '#f3ead2'; g.font = '700 56px Figtree, sans-serif'; g.fillText(E.corto, e ? 836 : 200, 74, 330); g.fillStyle = '#ffc94a'; g.font = '800 104px Figtree, sans-serif'; g.fillText(P.goles[e], e ? 836 : 200, 162); });
    g.fillStyle = '#0a1510'; g.fillRect(392, 34, 240, 156); g.fillStyle = '#ff7a4a'; const s = P.fase === 'descanso' ? 'DESC.' : P.fase === 'final' ? 'FINAL' : `${P.minuto()}'`; g.font = `800 ${s.length > 4 ? 72 : 104}px Figtree, sans-serif`; g.fillText(s, 512, 116); t.needsUpdate = true;
  }, suelta() { t.dispose(); } };
}

// raiz: dónde se cuelga, en unidades del pueblo · quieto: «Reducir animaciones»
export function crearCampo({ raiz, quieto = false }) {
  const G = new THREE.Group(); G.matrixAutoUpdate = false; G.visible = false; raiz.add(G); // dentro, metros desde el centro del solar
  const red = redes(), balon = bola(), panel = crearMarcador(), publico = crearLejanos(170); red.position.set(0, SUELO, Z0); panel.malla.position.set(0, 10.1, -7.4); publico.sombra.visible = false; G.add(red, balon, panel.malla, publico.malla);
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.006), panel.mat), e = new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.2, 0.16), new THREE.MeshLambertMaterial({ color: 0x1B2B23 })), g = new THREE.Group(); m.position.z = 0.09; g.add(m, e); for (const x of [-1.8, 1.8]) { const q = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.5, 0.12), e.material); q.position.set(x, -1, -0.04); g.add(q); } g.position.set(-18.3, 4.3, 2); g.rotation.y = 2.11; G.add(g); } // otro marcador pequeño, sobre los vestuarios, para los de la grada
  const plano = new THREE.Mesh(new THREE.CircleGeometry(0.2, 14).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: 0x0A1A08, transparent: true, opacity: 0.42, depthWrite: false })); plano.renderOrder = 1; G.add(plano);
  let rec = null, P = null, papeles = [], gente = [], nivel = 3, hinchas = [], animo = [0, 0], ocupadas = new Set(), rotulos = null, ultima = 0, cerca = 1e9, oculto = true; const F = new Map(), V = new THREE.Vector3(), Vb = new THREE.Vector3(), rueda = new THREE.Quaternion(), giro = new THREE.Vector3();
  const local = (x, z) => { const c = Math.cos(rec.a), s = Math.sin(rec.a), a = (x - rec.x) * U, b = (z - rec.z) * U; return [a * c - b * s, a * s + b * c]; };
  const mundo = (x, y, z, o = V) => o.set(x / U, y / U, z / U).applyMatrix4(rec.m);

  function asientos() { // quién se sienta dónde: más gente hacia el centro
    const L = [], n = P && !P.amistoso ? CUPO[nivel] : 7, al = (i, k) => { const r = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return r - Math.floor(r); }, libres = AFORO.filter(([f, s]) => n <= 7 || f < FILAS - 2 || Math.abs(s) > 8).map((q, i) => [al(i, 1) - Math.abs(q[1]) * 0.006, q]).sort((a, b) => b[0] - a[0]);
    aficion(n).forEach((h, i) => { const q = libres[i]; if (!q) return; const [f, s] = q[1]; ocupadas.add(f * 100 + s); L.push({ ...h, x: s * HUECO, f, sube: 0 }); }); return L;
  }
  function reparte() { // los que van con cuerpo entero: los que juegan, unos cuantos de las primeras filas y los que trabajan en el campo
    papeles = plantilla(P.amistoso); const L = papeles.map((q) => ({ ...q })), en = (x, y, z) => { mundo(x, y, z); return { x: V.x, y: V.y, z: V.z }; };
    if (!P.amistoso && !quieto) for (let i = 0; i < (nivel > 2 ? 8 : 4); i++) { const e = i % 2, f = FILAS - (i % 3 === 2 ? 2 : 1), s = [-7, -5, -4, -2, 1, 3, 5, 6][nivel > 2 ? i : i * 2 + 1], q = hincha(e, i), y = asiento(f); ocupadas.add(f * 100 + s); L.push({ k: `ph${i}`, ...q, ...en(s * HUECO, piso(f), y.z), a: rec.a, sienta: 1, alto: 0.46, hincha: e, mira: [rec.x, rec.y, rec.z] }); }
    if (!quieto) for (const q of delCampo(P.amistoso, nivel)) L.push({ ...q, ...en(q.x, q.y, q.z), a: rec.a + q.a }); return L;
  }
  const enButaca = (f, n) => { const q = asiento(f), X = n * HUECO; mundo(X, 0, q.z + 0.43); const ante = [V.x, V.z]; mundo(X, 0, q.z + 0.12); return { ante, sitio: { x: V.x, z: V.z, y: 1.22, giro: rec.a, alza: -0.14 } }; };
  const sitioDe = (p) => mundo(p.x, SUELO, p.z + Z0);

  return {
    get hay() { return !!rec && !!P; }, get partido() { return P; }, get rec() { return rec; },
    // r: el campo, de los edificios que hay en el pueblo, o null · partido: el que se juega (js/temas/programa.js)
    monta(r, partido, calidad, recs = []) {
      rec = r; ocupadas = new Set(); if (r) { const q = crearRotulos(r, recs, rotulos); if (q !== rotulos) { if (rotulos) { G.remove(rotulos.malla); rotulos.suelta(); } rotulos = q; G.add(q.malla); q.luz(ultima); } } nivel = calidad; P = r ? partido : null; G.visible = !!r; if (!r) { gente = []; return gente; } const s = 1 / U; G.matrix.copy(r.m).multiply(new THREE.Matrix4().makeScale(s, s, s)); G.matrixWorldNeedsUpdate = true;
      panel.pinta(P && !P.amistoso ? P : null); balon.visible = plano.visible = !!P; hinchas = P ? asientos() : []; if (!P) { gente = []; return gente; }
      gente = reparte(); gente.slice(0, papeles.length).forEach((q, i) => { const p = P.J[i] || P.A; sitioDe(p); Object.assign(q, { x: V.x, y: V.y, z: V.z, a: rec.a + p.a }); if (!F.has(q.k)) F.set(q.k, { F: nuevaFuerza(), f: i * 0.17 }); }); return gente;
    },
    // Dónde está el balón y hacia dónde se mira el campo, para que lo siga la cámara
    foco() { if (!rec || !P) return null; const b = P.B; mundo(lim(b.x * 0.78, -9.5, 9.5), 0, Z0 + b.z * 0.4 - 0.8); return { x: V.x, z: V.z }; },
    luz(lamp) { ultima = lamp; if (rotulos) rotulos.luz(lamp); panel.mat.color.setScalar(lamp > 0.5 ? 0.95 : 1); red.material.color.setScalar(lamp > 0.8 ? 0.42 : lamp > 0.3 ? 0.75 : 1); },
    // cada imagen. vecinos: js/gente.js · cam: la cámara
    paso(dt, vecinos, cam) {
      if (!rec) return; V.set(rec.x, rec.y + 0.3, rec.z); cerca = cam.position.distanceTo(V); V.applyMatrix4(cam.matrixWorldInverse); const ty = Math.tan((cam.fov * PI) / 360) / (cam.zoom || 1), tx = ty * cam.aspect, R = 2.4; const ve = -V.z > -R && Math.abs(V.x) < -V.z * tx + R * Math.hypot(1, tx) && Math.abs(V.y) < -V.z * ty + R * Math.hypot(1, ty) && cerca < 60; oculto = !ve; G.visible = ve;
      if (P && !quieto && dt) P.avanza(Math.min(dt, 0.12)); if (!P) return; const B = P.B; if (!P.amistoso) panel.pinta(P);
      for (const q of P.sucesos) if (!q.oido) { q.oido = 1; if (q.q === 'gol') { animo[q.e] = 1; animo[1 - q.e] = 0; } else if (q.q === 'parada' || q.q === 'palo') animo = [0.25, 0.25]; else if (q.q === 'final') animo = [0.8, 0.8]; } animo = animo.map((v) => Math.max(0, v - dt / 7));
      // Jugadores
      const L = [...P.J, P.A]; papeles.forEach((q, i) => {
        const o = L[i], p = vecinos.fijo(q.k), m = F.get(q.k); if (!p || !o || !m) return; sitioDe(o); p.x = V.x * U; p.z = V.z * U; const a = rec.a + o.a, v = quieto ? 0 : o.v; p.puesto.giro = p.rumbo = p.quiere = a; p.puesto.vel = p.vel = v; p.atento = 0.5;
        mundo(B.x, SUELO + B.y + 0.1, B.z + Z0, Vb); p.ve = [Vb.x * U, Vb.y * U, Vb.z * U]; const corriendo = v > 1.5 || o.patea > 0, s = lim((v - 1.2) / 3.2, 0.12, 1), z = 1.15 + 0.3 * v; m.f = (m.f + (dt * Math.max(v, o.patea > 0 ? 1.4 : 0)) / z) % 1; p.fase = m.f; const cuerpo = p.fig && p.quiso;
        if (cuerpo && (corriendo || o.brazos > 0.05)) { if (corriendo) { corre(m.F, m.f, s, o.brazos, o.patea); p.fuerza = m.F; } else { m.B = m.B || nuevaFuerza().slice(5); for (const [k, l] of [[0, 1], [2, -1]]) { pon(m.B[k], 0.2 * l, 0); pon(m.B[k + 1], 0.1 * l, 0.2); } alza(m.B, o.brazos, P.reloj * 0.8 + i * 0.13, 0); p.fuerza = m.B; } } else p.fuerza = null;
        if (cuerpo) p.k = corriendo ? 1 : Math.min(1, p.k); else p.k = Math.max(p.k, lim(v / 2.6, 0, 1.75)); p.puesto.brazo = o.brazos > 0.5 ? 2.7 : 0; p.y = V.y * U + (corriendo ? 0.045 * s * Math.abs(Math.sin(m.f * PI2 + 0.5)) : 0) + (o.brazos > 0.6 && v < 1 ? 0.16 * Math.abs(Math.sin(P.reloj * 7 + i)) : 0);
      });
      // Los de la grada con cuerpo entero: se levantan con los goles de los suyos
      for (const q of gente) if (q.hincha != null) { const p = vecinos.fijo(q.k); if (!p) continue; p.atento = 0.5; mundo(B.x, SUELO + B.y, B.z + Z0, Vb); p.ve = [Vb.x * U, Vb.y * U, Vb.z * U]; const k = animo[q.hincha]; if (k > 0.12) { const m = F.get(q.k) || F.set(q.k, { B: nuevaFuerza().slice(5) }).get(q.k); for (const [j, l] of [[0, 1], [2, -1]]) { pon(m.B[j], 0.25 * l, 0.5); pon(m.B[j + 1], -0.1 * l, 1.2); } alza(m.B, lim(k * 2.4, 0, 1), P.reloj * 0.9 + p.n * 0.3, 0); p.fuerza = m.B; } else p.fuerza = null; }
      if (!ve) return;
      // Balón
      const r = 0.135; balon.position.set(B.x, SUELO + B.y + r, B.z + Z0); const vb = Math.hypot(B.vx, B.vz); if (vb > 0.1) { giro.set(B.vz / vb, 0, -B.vx / vb); balon.quaternion.premultiply(rueda.setFromAxisAngle(giro, (vb * dt) / r)); } plano.position.set(B.x, SUELO + 0.035, B.z + Z0); plano.scale.setScalar(1 + B.y * 0.25); plano.material.opacity = 0.42 / (1 + B.y * 0.8); const lejos = lim(cerca / 7, 1, 2.1); balon.scale.setScalar(lejos); // desde arriba se vería como un punto
      // Afición
      publico.empieza(); const T = P.reloj; for (const h of hinchas) { const f = asiento(h.f), y = piso(h.f), k = animo[h.e] * 1.25 - h.k * 0.25; h.sube += (lim(k * 4, 0, 1) - h.sube) * Math.min(1, dt * 5); const pie = h.sube > 0.45; publico.pon(h.x, y - (pie ? 0 : 0.04) + (pie ? Math.abs(Math.sin(T * (6 + h.f) + h.k * 9)) * 0.14 * h.sube : 0), f.z + (pie ? 0.3 : 0.05), lim((B.x - h.x) * 0.045, -0.6, 0.6), h.alto, h.c, h.f + T * 0.1, 0, 1, pie ? 0 : 1, pie ? 2.5 + Math.sin(T * 8 + h.k * 9) * 0.25 : 0); } publico.acaba();
    },
    // ---------- a pie: por dónde se anda, dónde hay butaca libre y cómo se llega (js/pueblo-pie.js y js/pueblo3d.js) ----------
    // Alto del suelo en ese punto del pueblo, sobre el del solar: un número, null si estorba algo, o undefined si no es de aquí. todo: el alto, aunque estorbe
    pisa(x, z, todo = false) { if (!rec || Math.hypot(x - rec.x, z - rec.z) > 2.6) return undefined; const [u, v] = local(x, z), y = pisa(u, v); return y === undefined ? undefined : todo ? altura(u, v) / U : y === null ? null : y / U; },
    // Estando en el campo, qué se pone en la cabecera
    estado(x, z) { if (!rec || Math.hypot(x - rec.x, z - rec.z) > 2.6 || !dentro(...local(x, z))) return null; return { id: 'futbol', dentro: true, k: 0, tope: 0, azotea: false, sala: null, titulo: P && !P.amistoso ? `Partido: ${P.goles[0]} - ${P.goles[1]}` : rec.o.n || 'En el campo de fútbol' }; },
    // La entrada, en la calle, mirando hacia dentro
    calle() { mundo(PUERTA[0], 0, PUERTA[1] + 0.9); return { x: V.x, z: V.z, giro: rec.a }; },
    // De un punto del pueblo a otro, los dos dentro del solar. Desde la calle se empieza en la entrada
    camina(a, b) { const L = camina(a ? local(...a) : [PUERTA[0], PUERTA[1] + 0.35], local(...b)); return L && L.map(([x, z]) => { mundo(x, 0, z); return [V.x, V.z]; }); },
    // La butaca libre que hay bajo el dedo, o la más cercana a donde se toca. o, d: el rayo. Devuelve { t, sitio: dónde se sienta, ante: [x, z] dónde se pone de pie }
    butaca(o, d) {
      if (!rec) return null; const [x, z] = local(o.x, o.z), y = (o.y - rec.y) * U, c = Math.cos(rec.a), s = Math.sin(rec.a), dx = d.x * c - d.z * s, dz = d.x * s + d.z * c, dy = d.y; let m = null, mv = 1;
      for (const [f, n] of AFORO) { if (ocupadas.has(f * 100 + n)) continue; const q = asiento(f), a = n * HUECO - x, b = q.y + 0.25 - y, e = q.z + 0.1 - z, t = a * dx + b * dy + e * dz; if (t < 0.5 || t > 60) continue; const v = Math.hypot(a - dx * t, b - dy * t, e - dz * t) / Math.min(1.1, 0.36 + t * 0.055); if (v < mv) { mv = v; m = { t: t / U, f, n }; } }
      return m && { t: m.t, ...enButaca(m.f, m.n) };
    },
    // Una butaca libre de las buenas: a media altura y cerca del centro
    buena() { if (!rec) return null; let m = null, mv = 1e9; for (const [f, n] of AFORO) if (!ocupadas.has(f * 100 + n)) { const v = Math.abs(n) + Math.abs(f - 2) * 3; if (v < mv) { mv = v; m = [f, n]; } } return m && enButaca(...m); },
    // Lo que se oye: dónde está y lo que acaba de pasar
    suena() { return P && !quieto ? { x: rec.x, z: rec.z, hay: !P.amistoso, animo: Math.max(...animo), sucesos: P.sucesos } : null; },
    suelta() { raiz.remove(G); if (rotulos) rotulos.suelta(); publico.suelta(); panel.suelta(); red.material.map.dispose(); G.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); },
    dbg: { get animo() { return animo; }, set animo(v) { animo = v; }, get oculto() { return oculto; }, get cerca() { return cerca; } },
  };
}
