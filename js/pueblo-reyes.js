// La cabalgata de Reyes: por dónde pasa, los heraldos, el Cartero Real y los camellos, las carrozas y quién va en ellas, la banda y los caramelos que tiran.
// La monta js/pueblo-fiestas.js. El recorrido sale de las calles que haya: si se puede, da la vuelta a unas manzanas y no para.
import * as THREE from './lib/three.min.js';
import { N } from './pueblo-datos.js';
import { toCell, hash2 } from './pueblo-terreno.js';
import { camino, traza, aparca } from './pueblo-ruta.js';
import { Builder } from './pueblo-modelos.js';
import { crearLuces, crearCharco } from './pueblo-luces.js';
import { REGIAS, ANCHO, LARGO, carroza } from './pueblo-carrozas.js';
import { crearManchas } from './gente-lejos.js';
import { SEQUITO, CAMELLOS, cortejo, cierre, publico } from './gente-fiestas.js';
import { CABEZA, PECHO, MANO, PIES, pieza } from './pueblo-galas.js';
import { crearCuadra } from './pueblo-caballos.js';
import { UTILES } from './pueblo-utiles.js';

const PI = Math.PI, U = 10, A = ANCHO / U + 0.01, L = LARGO / U + 0.02; // metros por unidad: las personas van en metros · medio ancho y medio largo de una carroza
const VEL = 0.09, HUECO = [1.02, 1.42], EJE = 0.18; // unidades por segundo · entre una carroza y la siguiente, según lo que dé la calle · de su centro a cada eje
const lim = (x, a, b) => (x < a ? a : x > b ? b : x);

// ---------------- La cabalgata ----------------
// raiz: de dónde cuelga · mat: el material de los edificios · quieto: «Reducir animaciones», y entonces está parada delante del belén
const caramelo = () => { const b = new Builder(143, 0), o = { noao: true, rz: PI / 2 }, r = 0.0046; b.liso = true; b.sph(r, 7, 5, 0, 0, 0, 0xFFFFFF, { noao: true, sx: 1.25 }); b.cyl(r * 1.02, r * 1.02, r * 0.5, 7, 0, 0, 0, 0xF4EBDD, { ...o, center: true, open: 1 }); for (const s of [-1, 1]) b.cyl(r * 0.95, r * 0.12, r * 1.05, 6, s * r * 1.65, 0, 0, 0xF2F2F2, { noao: true, rz: -s * PI / 2, center: true }); return b.build().geo; };
export function crearCabalgata({ raiz, mat, quieto }) {
  const grupo = new THREE.Group(), sombras = crearManchas(REGIAS.length), S = new THREE.Group(), { g: charcoG, m: charcoM } = crearCharco(), charcos = new THREE.InstancedMesh(charcoG, charcoM, REGIAS.length), CAR = []; raiz.add(grupo); S.scale.setScalar(1 / U); S.add(sombras.malla); grupo.add(S, charcos); charcos.frustumCulled = false; charcos.renderOrder = 1; charcoM.uniforms.uF.value = 0; grupo.visible = false;
  let ruta = null, fino = false, nivel = 3, s = 0, prisa = 1, paso = 0, reloj = 0, largo = true, hueco = HUECO[1], C = cortejo(3, true), fin = 0, cuadra = null; /* s: dónde va quien la abre */ const a = {}, b = {}, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), E = new THREE.Vector3(1, 1, 1), eu = new THREE.Euler(0, 0, 0, 'YXZ'), ve = [0, 0, 0];
  // Los caramelos, con su papel: vuelan a puñados, botan, se quedan un rato en el suelo y desaparecen
  const DULCES = 460, CUPO = [110, 160, 230, 320, 400, 460, 460], dulceG = caramelo(), dulceM = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x2E2620 }), dulces = new THREE.InstancedMesh(dulceG, dulceM, DULCES), D = []; dulces.frustumCulled = false; dulces.count = 0; grupo.add(dulces); { const c = new THREE.Color(); [0xF0383C, 0xFFD02E, 0x3CC46A, 0x4A93F5, 0xFF8FC4, 0xFF9A2A, 0xB06AE0].forEach((h, i, T) => { for (let k = i; k < DULCES; k += T.length) dulces.setColorAt(k, c.set(h)); }); } let turno = 0, vuelan = 0;
  // Un puñado de n desde un punto, hacia el rumbo w. abre: cuánto se desparraman · lejos: con cuánta fuerza · y0: el suelo
  const tira = (x, y, z, w, n, abre, lejos, y0) => { for (let i = 0; i < n; i++) { const g = w + (Math.random() - 0.5) * abre, v = lejos * (0.45 + Math.random() * 0.75); D[turno = (turno + 1) % CUPO[nivel]] = { x, y, z, vx: Math.sin(g) * v, vz: Math.cos(g) * v, vy: 0.3 + Math.random() * 0.24, t: 0, y0: y0 + Math.random() * 0.002, g: Math.random() * 6, r: 7 + Math.random() * 9 }; } vuelan = 1; };
  function caen(dt, cam) {
    if (!vuelan) return; let n = 0; const C = cam.position; for (let i = 0; i < CUPO[nivel]; i++) { const d = D[i]; let e = 0; if (d) { d.t += dt; if (d.y > d.y0 || d.vy > 0) { d.vy -= 0.98 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; if (d.y <= d.y0) { d.y = d.y0; d.r *= 0.5; if (d.vy < -0.12) { d.vy *= -0.32; d.vx *= 0.45; d.vz *= 0.45; } else { d.vy = 0; d.para = 1; } } } e = lim((13 - d.t) * 2, 0, 1); if (e) n++; else D[i] = null; e *= lim((Math.hypot(d.x - C.x, d.y - C.y, d.z - C.z) - 0.1) * 6, 0, 1); /* pegados a la cámara taparían la vista */ } dulces.setMatrixAt(i, M.compose(P.set(d ? d.x : 0, d ? d.y : -9, d ? d.z : 0), Q.setFromEuler(eu.set(d && !d.para ? d.g + d.t * d.r : 0, d ? d.g : 0, d && !d.para ? d.t * d.r * 0.6 : 0)), E.setScalar(e || 0.0001))); } E.set(1, 1, 1);
    dulces.count = n ? CUPO[nivel] : 0; dulces.instanceMatrix.needsUpdate = true; if (!n) { D.length = 0; vuelan = 0; }
  }
  REGIAS.forEach((r, i) => { const { geo, T } = carroza(i, 1), malla = new THREE.Mesh(geo, mat), luces = crearLuces(T.length); malla.receiveShadow = true; malla.rotation.order = 'YXZ'; luces.empieza(); T.forEach(([p, q, comba, k, junto], j) => luces.pon(p, q, comba, k, (j * 0.37 + i) % 1, junto)); luces.acaba(); malla.add(luces.malla); grupo.add(malla); CAR.push({ malla, luces, geo: [geo], ve: 0, a: 0, s: 0, fuera: false }); });
  // Tres modelos de cada una: el de lejos, el normal y, si la calidad da para ello, el de cerca. Se hacen cuando hacen falta, uno por imagen
  const HASTA = [0, 5.5, 2.7];
  function detalla(cam) { let hecho = false; CAR.forEach((c, i) => { const d = c.fuera ? 99 : c.malla.position.distanceTo(cam.position); let k = fino ? 2 : 1; while (k && d > HASTA[k] + (c.ve >= k ? 0.3 : 0)) k--; if (!c.geo[k]) { if (hecho) return; hecho = true; c.geo[k] = carroza(i, 1 - k).geo; } if (k !== c.ve) { c.ve = k; c.malla.geometry = c.geo[k]; } }); }
  // Lo que llevan puesto o en la mano, sin ser de tela. Cada clase se dibuja una vez, y cada persona tiene la suya
  const GEO = {}, SUYO = new Map(), RUEDAS = []; let giro = 0;
  const hecho = (donde, [k, ...c]) => { const id = [k, ...c].join('|'); return (GEO[id] ||= donde ? pieza((b) => donde[k](b, ...c)) : (() => { const b = new Builder(142, 0); b.liso = true; UTILES[k](b); return b.build().geo; })()); };
  function ajuar(q, nivel) {
    let e = SUYO.get(q.k); if (e) return e; const L = [], va = (donde, que, mas = {}) => { const malla = new THREE.Mesh(hecho(donde, que), mat); malla.castShadow = true; L.push({ malla, ...mas }); return malla; }; e = { corona: null, prendas: null };
    if (q.tocado && nivel >= (q.min || 0)) { e.corona = new THREE.Mesh(hecho(CABEZA, q.tocado), mat); e.corona.userData.gorro = 1; } if (q.armino) va(PECHO, ['armino'], { hueso: 'spine_03' }); if (q.lleva) va(MANO, [q.lleva], { hueso: 'hand_l', recto: 1 });
    if (q.pies) { const m = va(PIES[q.pies[0]] ? PIES : null, q.pies); if (q.ruedas) for (const l of [-1, 1]) { const r = new THREE.Mesh(hecho(PIES, ['rueda']), mat); r.position.set(l * 0.0345, 0.0277, 0.078); m.add(r); RUEDAS.push(r); } } if (L.length) e.prendas = L; SUYO.set(q.k, e); return e;
  }
  // Dónde va cada cosa; todas siguen a quien la abre. Si no da la vuelta entera, entran por un extremo y salen por el otro
  const total = () => C.carrozas + (REGIAS.length - 1) * hueco + 0.47 + fin, ciclo = () => (ruta.cerrado ? ruta.largo : ruta.largo + total() + 1.5), BULTOS = []; // lo que ocupa la calle: { x, z, a, A: medio ancho, L: medio largo }
  const enPunta = (q, m) => (ruta.cerrado ? 1 : lim(Math.min(q - m, ruta.largo - q - m) / 0.16, 0, 1)); // cuánto le falta para entrar o salir
  function coloca() {
    sombras.empieza(); BULTOS.length = 0; CAR.forEach((c, i) => {
      const q = s - C.carrozas - i * hueco, m = c.malla; ruta.punto(q + EJE, a); ruta.punto(q - EJE, b); const dx = a.x - b.x, dz = a.z - b.z, l = Math.hypot(dx, dz) || 1, borde = enPunta(q, 0.36); c.fuera = borde <= 0; m.visible = !c.fuera; c.a = Math.atan2(dx, dz); c.s = q;
      m.position.set((a.x + b.x) / 2, (a.y + b.y) / 2 + 0.018, (a.z + b.z) / 2); m.rotation.set(-Math.atan2(a.y - b.y, l), c.a, 0); m.scale.setScalar(Math.max(0.01, borde)); m.updateMatrixWorld();
      if (!c.fuera) { sombras.pon(m.position.x * U, m.position.y * U, m.position.z * U, 1.9 * borde, 3.8 * borde, c.a); BULTOS.push({ id: i ? REGIAS[i].nombre.toLowerCase() : 'estrella', H: 0.5, x: m.position.x, z: m.position.z, a: c.a, A, L }); } charcos.setMatrixAt(i, M.compose(P.set(m.position.x, m.position.y + 0.012, m.position.z), Q.setFromEuler(m.rotation), E.set(1.15 * borde, 1, 1.65 * borde))); E.set(1, 1, 1);
    }); sombras.acaba(); charcos.instanceMatrix.needsUpdate = true;
    for (const [id, d, w, l] of [['heraldos', 0, 0.1, 0.05], ['cartero', C.cartero, 0.03, 0.03], ['cartero', C.buzon - 0.078, 0.04, 0.06]]) { const q = s - d; if (enPunta(q, 0.05) <= 0) continue; ruta.punto(q, a); ruta.punto(q - 0.05, b); BULTOS.push({ id, x: a.x, z: a.z, a: Math.atan2(a.x - b.x, a.z - b.z), A: w, L: l }); }
  }
  // Los camellos. cam: desde dónde se mira
  function monta3(cam) {
    if (!cuadra) return; cuadra.empieza(); C.camellos.forEach((d, i) => { const q = s - d, borde = enPunta(q, 0.16); if (borde <= 0) return; ruta.punto(q + 0.055, a); ruta.punto(q - 0.055, b); const x = (a.x + b.x) / 2, y = (a.y + b.y) / 2 + 0.018, z = (a.z + b.z) / 2, g = Math.atan2(a.x - b.x, a.z - b.z); BULTOS.push({ id: `camello${i}`, x, z, a: g, A: 0.05, L: 0.15 }); cuadra.pon('camello', x * U, y * U, z * U, g, paso + i * 0.37, quieto ? 0 : prisa, quieto ? i * 2 : reloj + i * 3, CAMELLOS[i], fino && P.set(x, y, z).distanceTo(cam.position) < 3.2, Math.atan2(a.y - b.y, 0.11), borde); }); cuadra.acaba();
  }
  // Los niños que la ven pasar levantan los brazos cuando caen caramelos y luego se agachan a cogerlos. f: a cuánto les queda la carroza más cercana
  function pesca(q, p, f, dt) {
    if (quieto || p.dist > 30) { if (p.fuerza) { p.fuerza = p.toca = p.tronco = p.apoyo = null; } return; } const H = p.alto; q.dobla = q.dobla || 0; q.agacha = q.agacha || 0;
    if (q.agacha > 0) { q.agacha -= dt; if (q.agacha < 0.9 && q.dulce) { q.dulce.t = 13.5; q.dulce = null; } } else if ((q.busca = (q.busca || Math.random()) - dt) < 0) { q.busca = 0.7 + Math.random(); let m = null, md = 0.15; for (const d of D) if (d && d.para && d.t < 11) { const l = Math.hypot(d.x - q.x, d.z - q.z); if (l < md) { md = l; m = d; } } if (m && Math.random() < 0.7) { q.dulce = m; q.agacha = 2; p.quiere = Math.atan2(m.x - q.x, m.z - q.z); } }
    q.dobla += ((q.agacha > 0.55 ? 1 : 0) - q.dobla) * (1 - Math.exp(-dt * 6)); const k = q.dobla, w = f < 1.15 && !(q.agacha > 0) ? 1 : 0; q.alza = (q.alza || 0) + (w - (q.alza || 0)) * (1 - Math.exp(-dt * 5)); const s = Math.sin(reloj * 7 + q.x * 9) * 0.12, y = q.alza, B = (l, m) => [['upperarm' + l, m * (0.3 + 0.12 * y), -0.95 + y * 1.6 + s * y, 0.12 + 0.35 * y], ['lowerarm' + l, m * (0.1 - 0.2 * y), -0.95 + y * 1.9, 0.25 + s * y], ['hand' + l, m * -0.1 * y, -0.9 + y * 1.8, 0.3 + 0.2 * y]];
    p.fuerza = y > 0.02 ? [...B('_l', 1), ...B('_r', -1)] : null; if (k > 0.02) { p.tronco = { cad: 0.75 * k, inc: 0.4 * k, gir: 0, lad: 0, cuello: -0.15 * k }; p.apoyo = { alto: H * (0.52 - 0.24 * k), pies: { l: [0.07, 0.06], r: [-0.07, -0.1, 0, 0.03 * k, 0.5 * k] }, w: k }; p.toca = { r: { p: [-0.09, 0.1, 0.32], w: k } }; } else if (p.apoyo) p.tronco = p.apoyo = p.toca = null; if (q.agacha <= 0) p.quiere = q.a;
  }
  // En qué punto del pueblo queda alguien que va en la carroza c, detrás de ella o a d de quien la abre
  const aPie = (q, x) => { ruta.punto(q, a); ruta.punto(q + 0.05, b); const g = Math.atan2(b.x - a.x, b.z - a.z); return [a.x + x * Math.cos(g), a.y + 0.018, a.z - x * Math.sin(g), g, enPunta(q, 0.03) <= 0]; };
  const sitio = (q) => { if (q.d != null) return aPie(s - q.d, q.x); const c = CAR[q.c]; if (q.pie) { const r = aPie(c.s + q.z, q.x); r[4] = r[4] || c.fuera; return r; } P.set(q.x, q.y, q.z).applyMatrix4(c.malla.matrixWorld); return [P.x, P.y, P.z, c.a + q.a, c.fuera]; };
  let gente = [], mirones = [], balcones = null;
  // Quien va en ella mira a la cámara, saluda y, si es un rey, le tira caramelos. donde: [x, y, z]
  function llamale(k, donde) { const q = gente.find((o) => o.q && o.q.k === k); if (!q) return; const m = CAR[q.q.c || 0].malla.position; q.hacia = Math.atan2(donde[0] - m.x, donde[2] - m.z); q.sig = 0; q.mira = 3.5; q.a3 = donde; }
  // Si en ese punto hay una carroza, un camello o a alguien abriendo paso, sin contar los de id
  const estorba = (x, y, z, id) => BULTOS.some((c) => { if (c.id === id) return false; const dx = x - c.x, dz = z - c.z; if (Math.abs(dx) + Math.abs(dz) > 0.75) return false; const k = Math.cos(c.a), n = Math.sin(c.a); return Math.abs(dx * k - dz * n) < c.A + 0.03 && Math.abs(dx * n + dz * k) < c.L + 0.03 && y - ruta.punto(ruta.en, P).y < (c.H || 0.3); });
  // Verla pasar desde un balcón: sitios donde ponerse, delante del belén, y los puntos de la calle que tienen que verse; y qué es lo que está pasando por allí
  function balcon() { if (balcones) return balcones; const L = [], ve = []; for (const y of [0.44, 0.34, 0.6]) for (const g of [0.3, 0, -0.3, 0.7, -0.7, 1.2, -1.2, 1.8, -1.8]) for (const l of [0.24, -0.24, 0.18, -0.18]) { const q = ruta.en + g; if (!ruta.cerrado && (q < 0.5 || q > ruta.largo - 0.5)) continue; const [X, Y, Z] = aPie(q, l); L.push([X, Y + y, Z]); } for (const g of [-1.1, -0.7, -0.3, 0, 0.3, 0.7, 1.1]) { const [X, Y, Z] = aPie(ruta.en + g, 0); ve.push([X, Y + 0.12, Z]); } return (balcones = { L, ve }); }
  const pasando = () => { const q = ruta.en + 0.3, L = [0.03, C.cartero, C.buzon, ...C.camellos, ...CAR.map((c, i) => C.carrozas + i * hueco), total()], v = (d) => { let k = s - d - q; if (ruta.cerrado) k -= Math.round(k / ruta.largo) * ruta.largo; return k; }; let m = null; for (const d of L) { const k = v(d), w = k > 0.12 ? 0.5 + k * 1.6 : -k; if (!ruta.cerrado && enPunta(s - d, 0.05) <= 0) continue; if (!m || w < m[0]) m = [w, d, k]; } return m && Math.abs(m[2]) < 1.7 ? s - m[1] : q - 0.7; };

  return {
    // Los tambores van detrás de la última carroza (js/ambiente.js); si aún no han entrado o ya han salido, donde la última que se vea
    banda() { if (!ruta || quieto) return null; const q = s - total() + fin / 2; if (enPunta(q, 0) > 0) { ruta.punto(q, a); return { x: a.x, z: a.z, toque: prisa > 0.3 ? 'reyes' : null }; } const c = CAR.filter((o) => !o.fuera).pop(); return c ? { x: c.malla.position.x, z: c.malla.position.z, toque: prisa > 0.3 ? 'reyes' : null } : null; },
    get hay() { return !!ruta; }, get ruta() { return ruta; }, pasa: (i) => !!ruta && ruta.celdas.has(i), get carrozas() { return CAR; },
    // Lo que se mira al ir a verla: la primera carroza que se vea o, atras unidades por detrás de ella, el hueco hasta la segunda
    foco(atras) { if (!ruta) return null; const c = CAR.find((o) => !o.fuera), p = ruta.punto(c ? c.s - atras : ruta.en, {}); return { x: p.x, y: p.y, z: p.z, a: c ? c.a : 0 }; },
    // Lo que se puede mirar de cerca (js/pueblo-tribuna.js), de quien la abre a quien la cierra: lo que está en la calle en ese momento
    planos() {
      const a = {}, b = {}, en = (d) => () => { const q = s - d; ruta.punto(q, a); ruta.punto(q + 0.06, b); return { x: a.x, y: a.y, z: a.z, a: Math.atan2(b.x - a.x, b.z - a.z) }; }, sale = (d) => enPunta(s - d, 0.05) > 0, L = [], de = (id, d, nombre, texto, mas) => { if (sale(d)) L.push({ id, nombre, texto, foco: en(d), tapa: (x, y, z) => estorba(x, y, z, id), ancho: 0.34, alto: 0.3, sube: 0.12, el: 0.12, ...mas }); }, llama = (k, texto) => ({ accion: { texto, haz: (donde) => llamale(k, donde) } });
      L.push({ id: 'balcon', aparte: 1, nombre: 'Desde un balcón', texto: 'Para verla pasar entera por la calle.', foco: () => en(s - pasando())(), fija: balcon, ancho: 0.6, alto: 0.4, sube: 0.13 });
      de('heraldos', 0.06, 'Los heraldos', 'Abren la cabalgata con sus trompetas.', { ancho: 0.3, alto: 0.3 }); de('cartero', (C.cartero + C.buzon) / 2 - 0.03, 'El Cartero Real', 'Va recogiendo las últimas cartas, con el buzón de los Reyes detrás.', { ancho: 0.3, alto: 0.28, ...llama('cartero', '¡Aquí, cartero!') });
      C.camellos.forEach((d, i) => de(`camello${i}`, d - 0.08, `El camello de ${REGIAS[i + 1].nombre}`, 'Lleva los cofres y los regalos.', { ancho: 0.4, alto: 0.32, az: 0.35, sube: 0.14 }));
      CAR.forEach((c, i) => de(i ? REGIAS[i].nombre.toLowerCase() : 'estrella', C.carrozas + i * hueco - (i ? -0.1 : 0), i ? REGIAS[i].nombre : 'La Estrella de Oriente', ['Guía a los Reyes por las calles, entre nubes y con su cola de luz.', 'Trae el oro, en un castillo con un cisne.', 'Trae el incienso, en un templete con un elefante.', 'Trae la mirra, en una jaima con palmeras y un león.'][i], i ? { frente: 1, ancho: 0.5, alto: 0.62, sube: 0.26, el: 0.14, az: 0.12, ...llama(REGIAS[i].nombre.toLowerCase(), `¡Aquí, ${REGIAS[i].nombre}!`) } : { frente: 1, ancho: 0.5, alto: 0.6, sube: 0.26, el: 0.1 }));
      de('banda', total() - fin / 2, 'La banda', 'Cierra la cabalgata con sus tambores.', { ancho: 0.34, alto: 0.28 }); return L;
    },
    choca: (x, z, r) => !!ruta && BULTOS.some((c) => { const dx = x - c.x, dz = z - c.z, k = Math.cos(c.a), n = Math.sin(c.a); return Math.abs(dx * k - dz * n) < c.A + r && Math.abs(dx * n + dz * k) < c.L + r; }),
    // W: como en monta() de js/pueblo-fiestas.js · x, z: delante de qué tiene que pasar · postes: los de los arcos. Devuelve quién sale en ella
    monta(W, x, z, postes, calidad) {
      nivel = calidad;
      const K = camino(W.red, x, z, W.despejado), era = ruta; ruta = K && traza(K, W.suelo, W.red); grupo.visible = !!ruta; gente = []; mirones = []; fino = nivel > 2; if (!ruta) return [];
      largo = !ruta.cerrado || ruta.largo > 7.6; C = cortejo(nivel, largo); fin = nivel > 1 ? 0.125 : 0; hueco = ruta.cerrado ? lim((ruta.largo - C.carrozas - 1.1) / (REGIAS.length - 1), HUECO[0], HUECO[1]) : HUECO[1]; const F = cierre(nivel, C.carrozas + (REGIAS.length - 1) * hueco + 0.47); if (C.camellos.length && !cuadra) cuadra = crearCuadra(S, ['camello'], CAMELLOS.length);
      if (quieto) s = aparca(ruta, total(), 0.05); else if (!era) s = ruta.en - 1.2; s = ruta.cerrado ? ((s % ruta.largo) + ruta.largo) % ruta.largo : quieto ? s : ((s % ciclo()) + ciclo()) % ciclo(); coloca();
      for (const q of [...SEQUITO, ...C.gente, ...F]) { if (nivel < (q.desde || 0)) continue; const [X, Y, Z, g] = sitio(q); gente.push({ ...q, ...ajuar(q, nivel), k: `r${q.k}`, q, x: X, y: Y, z: Z, a: g, sube: q.sube || 0 }); }
      balcones = null;
      // El público, a los dos lados de la calle, delante del belén
      let n = 0; const cuantos = nivel > 3 ? 22 : nivel > 1 ? 16 : 12; for (let k = 0; k < 24 && n < cuantos; k++) for (const lado of [-1, 1]) {
        const h = hash2(k, lado, 63), q = ruta.en + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.17 + (h - 0.5) * 0.07; if (n >= cuantos || (!ruta.cerrado && (q < 0.6 || q > ruta.largo - 0.6))) continue; ruta.punto(q + 0.12, a); ruta.punto(q, P); ruta.punto(q - 0.12, b); const g1 = Math.atan2(a.x - P.x, a.z - P.z), g2 = Math.atan2(P.x - b.x, P.z - b.z); if (Math.abs(g1 - g2) > 0.15) continue;
        const X = P.x + Math.cos(g1) * lado * 0.212, Z = P.z - Math.sin(g1) * lado * 0.212; if (postes.some(([u, v]) => Math.hypot(u - X, v - Z) < 0.06) || W.map[toCell(Z) * N + toCell(X)] >= 0) continue; const o = publico(n++), nene = o.v.f.edad < 0.5, p = { nene, k: `rp${k}${lado}`, x: X, y: null, z: Z, a: g1 - (lado * PI) / 2, v: o.v, n: o.n, publico: 1, s: q, sig: h * 5 }; mirones.push(p); gente.push(p);
      }
      return gente;
    },
    // dt: segundos · gente: los vecinos (js/gente.js) · cam: desde dónde se mira · yo: quien pasea, { x, z }, o null
    paso(dt, vecinos, cam, yo) {
      if (!ruta) return; detalla(cam); reloj += dt;
      if (!quieto) { // si quien pasea se pone delante, esperan
        const tapa = yo && BULTOS.some((c) => { const dx = yo.x - c.x, dz = yo.z - c.z, k = Math.cos(c.a), n = Math.sin(c.a), f = dx * n + dz * k; return f > 0 && f < c.L + 0.3 && Math.abs(dx * k - dz * n) < c.A + 0.025; }), v = VEL * prisa * dt; prisa += lim((tapa ? 0 : 1) - prisa, -dt * 1.6, dt * 0.6); s = (s + v) % ciclo(); paso = (paso + (v * U) / 1.85) % 1; giro += (v * U) / 0.277; for (const r of RUEDAS) r.rotation.x = giro; coloca();
      } monta3(cam);
      const cerca = (p) => dt > 0 && Math.hypot(p.x / U - cam.position.x, p.y / U - cam.position.y, p.z / U - cam.position.z) < 3.6; // de lejos no se verían
      for (const q of gente) {
        const p = vecinos.fijo(q.k); if (!p) continue;
        if (q.s != null) { // el público mira al rey que tiene más cerca y lo saluda
          let c = null, cd = 1.5; for (const o of CAR) { const d = o.fuera ? 9 : Math.hypot(o.malla.position.x - q.x, o.malla.position.z - q.z); if (d < cd) { cd = d; c = o; } } if (c && !quieto) { p.ve = [c.malla.position.x * U, (c.malla.position.y + 0.2) * U, c.malla.position.z * U]; p.atento = Math.max(p.atento, 0.3); if (!q.nene && (q.sig -= dt) < 0) { q.sig = 2.5 + Math.random() * 5; p.saluda(); } } if (q.nene) pesca(q, p, cd, dt); continue;
        }
        const [x, y, z, g, fuera] = sitio(q.q); p.fuera = fuera; p.x = x * U; p.y = y * U; p.z = z * U; p.puesto.giro = g; p.puesto.vel = q.q.pie ? VEL * U * prisa : 0; if (quieto) { p.puesto.vel = 0; continue; } if (!q.q.pie) p.rumbo = g; else if (Math.abs(p.rumbo - g) > 1.5) p.rumbo = g;
        if (fuera || (q.q.fuerza && !q.q.rey && !q.q.saluda)) continue; if (q.mira > 0) { q.mira -= dt; p.ve = q.a3.map((v) => v * U); p.atento = Math.max(p.atento, 0.3); } if (q.sig == null) q.sig = Math.random() * 3; if ((q.sig -= dt) < 0) { q.sig = q.q.rey ? 2.6 + Math.random() * 1.6 : 1.9 + Math.random() * 1.9; p.saluda(); q.tira = q.q.pie && !q.q.saluda ? 0 : 0.5; }
        if (q.tira > 0 && (q.tira -= dt) <= 0 && cerca(p)) { const h = q.hacia, rey = q.q.rey, lado = h != null ? h - g : rey ? (q.turno = -(q.turno || 1)) * (0.9 + Math.random() * 0.7) : Math.random() - 0.5; q.hacia = null; tira(x + Math.sin(g + lado) * 0.03, y + (rey ? 0.13 : 0.1), z + Math.cos(g + lado) * 0.03, g + lado, h != null ? 26 : rey ? 14 : nivel > 2 ? 9 : 6, h != null ? 0.8 : rey ? 1.5 : 1.1, rey || h != null ? 0.34 : 0.22, ruta.punto(q.q.d != null ? s - q.q.d : CAR[q.q.c].s, a).y + 0.022); }
      }
      caen(dt, cam);
    },
    luz(u, V) { for (const c of CAR) { c.luces.u.uE.value = u.uE.value; c.luces.u.uLejos.value.copy(u.uLejos.value); } charcoM.uniforms.uF.value = V.lamp * 0.34; charcos.visible = V.lamp > 0.03; },
    brilla(u) { for (const c of CAR) { c.luces.u.uT.value = u.uT.value; c.luces.u.uPx.value = u.uPx.value; } },
    suelta() { raiz.remove(grupo); for (const c of CAR) { for (const g of c.geo) if (g) g.dispose(); c.luces.suelta(); } sombras.suelta(); charcos.dispose(); charcoG.dispose(); charcoM.dispose(); dulces.dispose(); dulceG.dispose(); dulceM.dispose(); for (const e of SUYO.values()) { if (e.corona) e.corona.removeFromParent(); for (const q of e.prendas || []) q.malla.removeFromParent(); } for (const k in GEO) GEO[k].dispose(); if (cuadra) cuadra.suelta(); },
  };
}
