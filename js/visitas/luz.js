// La luz de dentro de los edificios que se visitan. Se calcula una vez al entrar y se guarda en dos dibujos pequeños vistos desde arriba:
// uno con la claridad que entra por puertas y ventanas, y otro con la de las lámparas. Así no hace falta ninguna luz más de verdad.
import * as THREE from '../lib/three.min.js';
import { materialMuebles } from '../casa-taller.js';

export const NS = 112; // puntos por lado
const DIA = 0.78, NOCHE = 0.5; // claridad media a la que se llevan todos los sitios
const lim = (x, a, b) => (x < a ? a : x > b ? b : x);

// salas: [{ P, h, claro }] · bocas: ventanas, puertas y pasos { x, z, n: [x, z] hacia dentro, s: metros cuadrados, y: altura del centro, sala } · pasos: { a, b, x, z, n: de a hacia b, s }
// lamparas: { x, y, z, f: fuerza, sala } · bultos: contornos de los muebles, que oscurecen el suelo a su alrededor
export function* sonda({ salas, bocas, pasos, lamparas, bultos, caja, dentroDe, cercaDe }) {
  const [x0, x1, z0, z1] = caja, w = x1 - x0, h = z1 - z0, A = new Uint8Array(NS * NS * 4), B = new Uint8Array(NS * NS * 4), CA = new Float32Array(NS * NS), CB = new Float32Array(NS * NS), F = new Map(salas.map((s) => [s.id, bocas.filter((b) => b.sala === s.id)]));
  const de = (L, x, z, alto) => { let r = 0, dx = 0, dz = 0; for (const f of L) { const a = x - f.x, b = z - f.z, y = Math.max(0, f.y - 1.1), d2 = a * a + b * b + y * y * 0.6 + 0.5, l = Math.sqrt(a * a + b * b) || 1, co = Math.max(0.14, (a * f.n[0] + b * f.n[1]) / Math.sqrt(d2)), v = (f.s * co * 1.05) / (d2 + f.s * 0.9); r += v; dx -= (a / l) * v; dz -= (b / l) * v; } void alto; return [r, dx, dz]; };
  // por los pasos entra luz de la sala más clara a la más oscura; dos vueltas bastan
  for (let k = 0; k < 2; k++) { const N = []; for (const p of pasos) { const a = de(F.get(p.a), p.x, p.z)[0], b = de(F.get(p.b), p.x, p.z)[0]; if (a > b * 1.1) N.push([p.b, { x: p.x, z: p.z, n: p.n, s: p.s * a, y: 1.4 }]); else if (b > a * 1.1) N.push([p.a, { x: p.x, z: p.z, n: [-p.n[0], -p.n[1]], s: p.s * b, y: 1.4 }]); } for (const [id, f] of N) F.get(id).push(f); if (!pasos.length) break; }
  const areaDe = (P) => { let s = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; s += p[0] * q[1] - q[0] * p[1]; }); return Math.abs(s) / 2; };
  const bola = new Map(salas.map((s) => [s.id, Math.min(0.55, F.get(s.id).reduce((a, f) => a + f.s, 0) / (areaDe(s.P) * 0.8 + 6))])), L = new Map(salas.map((s) => [s.id, lamparas.filter((l) => l.sala === s.id || (l.sala2 && l.sala2.includes(s.id)))])), fondo = new Map(salas.map((s) => [s.id, Math.min(0.32, L.get(s.id).reduce((a, l) => a + l.f, 0) / (areaDe(s.P) * 0.7 + 12))]));
  const G = bultos.map((P) => ({ P, x: P.reduce((a, p) => a + p[0], 0) / P.length, z: P.reduce((a, p) => a + p[1], 0) / P.length, r: Math.max(...P.map((p) => Math.hypot(p[0] - P[0][0], p[1] - P[0][1]))) }));
  let sa = 0, sb = 0, ns = 0; for (let j = 0; j < NS; j++) { if (j % 4 === 0) yield; for (let i = 0; i < NS; i++) {
    const x = x0 + ((i + 0.5) / NS) * w, z = z0 + ((j + 0.5) / NS) * h; let s = salas.find((q) => dentroDe(q.P, x, z)), d = 0; if (s) d = cercaDe(s.P, x, z); else { let m = 1e9; for (const q of salas) { const c = cercaDe(q.P, x, z); if (c < m) { m = c; s = q; } } }
    const [r, dx, dz] = de(F.get(s.id), x, z), V = ((s.claro ?? 0.3) + bola.get(s.id) * 0.75 + Math.min(1.3, r) * 0.8) * (1 - 0.2 * Math.exp(-d / 0.25)), l = Math.max(r, 0.06); let oc = 1;
    for (const m of G) { if (Math.abs(m.x - x) + Math.abs(m.z - z) > m.r + 1.2) continue; const q = dentroDe(m.P, x, z) ? 0 : cercaDe(m.P, x, z); oc = Math.min(oc, 1 - 0.44 * Math.exp(-q / 0.15)); }
    const c = j * NS + i, o = c * 4; CA[c] = V; if (d > 0.25 && dentroDe(s.P, x, z)) { sa += V; ns++; } A[o + 1] = lim(0.5 + (dx / l) * 0.5, 0, 1) * 255; A[o + 2] = lim(0.5 + (dz / l) * 0.5, 0, 1) * 255; A[o + 3] = oc * 255;
    let t = fondo.get(s.id), lx = 0, lz = 0; for (const q of L.get(s.id)) { const a = x - q.x, b = z - q.z, y = Math.max(0.5, q.y - 1), v = (q.f * 1.25) / (a * a + b * b + y * y + 0.4), n = Math.sqrt(a * a + b * b + 0.3); t += v; lx -= (a / n) * v; lz -= (b / n) * v; } const m = Math.max(t, 0.05);
    CB[c] = t; if (d > 0.25 && dentroDe(s.P, x, z)) sb += t; B[o + 1] = lim(0.5 + (lx / m) * 0.5, 0, 1) * 255; B[o + 2] = lim(0.5 + (lz / m) * 0.5, 0, 1) * 255; B[o + 3] = lim(s.h / 16, 0, 1) * 255;
  } }
  // Como el ojo, que se hace a la luz de cada sitio: uno con muchas ventanas no deslumbra ni uno con pocas queda a oscuras
  const ma = sa / (ns || 1), mb = sb / (ns || 1), ka = ((DIA * 0.75 + ma * 0.25) / (ma || 1)), kb = ((NOCHE * 0.75 + mb * 0.25) / (mb || 1)); for (let c = 0; c < NS * NS; c++) { A[c * 4] = lim((CA[c] * ka) / 2, 0, 1) * 255; B[c * 4] = lim((CB[c] * kb) / 2, 0, 1) * 255; }
  const hace = (D) => { const t = new THREE.DataTexture(D, NS, NS, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }; return { dia: hace(A), lamp: hace(B), media: [ma, mb] };
}

// uTenue: 1, o menos cuando se apagan las luces de una sala (el cine, el teatro) · uEscena: más allá de esa z del edificio no se apagan (el escenario)
// uSitio: dónde está el edificio y hacia dónde mira · uCaja: lo que abarca la luz · uAlto: altura del suelo de dentro, en unidades del pueblo · uLampara: de 0, de día, a 1, de noche
const PRE = ` uniform sampler2D uDia, uLamp; uniform vec4 uSitio, uCaja; uniform float uAlto, uLampara, uTenue, uEscena;
	vec2 aqui( vec3 p ) { vec2 q = ( p.xz - uSitio.xy ) * 10.0; return vec2( dot( q, vec2( uSitio.z, - uSitio.w ) ), dot( q, uSitio.wz ) ); }
	float tenue( vec3 p ) { return mix( 1.0, uTenue, smoothstep( uEscena - 0.25, uEscena + 0.25, aqui( p ).y ) ); }
	vec2 enCaja( vec2 p ) { return clamp( ( p - uCaja.xy ) * uCaja.zw, 0.006, 0.994 ); }`;
const FIN = ` { vec3 nW = inverseTransformDirection( normal, viewMatrix ); vec2 nn = vec2( dot( nW.xz, vec2( uSitio.z, - uSitio.w ) ), dot( nW.xz, uSitio.wz ) ), st = enCaja( aqui( vPosW ) + nn * 0.17 ); vec4 so = texture2D( uDia, st ), la = texture2D( uLamp, st );
	float hh = ( vPosW.y - uAlto ) * 10.0, techo = la.a * 16.0, pared = 1.0 - smoothstep( 0.3, 0.8, abs( nW.y ) ), rin = 1.0 - pared * ( 0.2 * exp( - max( 0.0, hh ) / 0.16 ) + 0.14 * exp( - max( 0.0, techo - hh ) / 0.25 ) ); if ( hh < 0.06 && nW.y > 0.5 ) rin *= so.a;
	float D = so.r * 2.0 * ( 1.0 + 0.42 * dot( nn, so.gb * 2.0 - 1.0 ) - 0.1 * max( 0.0, - nW.y ) ) * rin, T = la.r * 2.0 * ( 0.8 + 0.4 * dot( nn, la.gb * 2.0 - 1.0 ) + 0.2 * nW.y ) * rin;
	outgoingLight = reflectedLight.directDiffuse + reflectedLight.directSpecular + ( reflectedLight.indirectDiffuse + reflectedLight.indirectSpecular ) * D * 1.65 * mix( 1.0, 0.4, uLampara ) + ( diffuseColor.rgb * ( 1.0 - vCapa.z * 0.6 ) * 0.62 + reflectedLight.indirectSpecular * 0.5 ) * vec3( 1.0, 0.8, 0.55 ) * T * mix( 0.42, 1.7, uLampara ) + totalEmissiveRadiance; float br = max( outgoingLight.r, max( outgoingLight.g, outgoingLight.b ) ); if ( br > 0.55 ) outgoingLight *= ( 0.55 + ( br - 0.55 ) / ( 1.0 + ( br - 0.55 ) * 1.5 ) ) / br; outgoingLight *= tenue( vPosW ); }`;
const GENTE = ` { vec3 nW = inverseTransformDirection( normal, viewMatrix ); vec2 nn = vec2( dot( nW.xz, vec2( uSitio.z, - uSitio.w ) ), dot( nW.xz, uSitio.wz ) ), st = enCaja( aqui( vPosW ) ); vec4 so = texture2D( uDia, st ), la = texture2D( uLamp, st );
	irradiance *= so.r * 2.0 * ( 1.0 + 0.4 * dot( nn, so.gb * 2.0 - 1.0 ) ) * 1.45 * mix( 1.0, 0.42, uLampara ) * tenue( vPosW ); reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3( 1.0, 0.82, 0.6 ) * la.r * 1.15 * ( 0.8 + 0.45 * dot( nn, la.gb * 2.0 - 1.0 ) + 0.2 * nW.y ) * mix( 0.42, 1.65, uLampara ) * tenue( vPosW ); }`;

export const LUZ = { uDia: { value: null }, uLamp: { value: null }, uSitio: { value: new THREE.Vector4() }, uCaja: { value: new THREE.Vector4() }, uAlto: { value: 0 }, uLampara: { value: 0 }, uTenue: { value: 1 }, uEscena: { value: -999 } };
export const luzGente = { pre: PRE, luces: GENTE, uni: LUZ, clave: 'v' };
const viste = (m) => { m.userData.pre = PRE; m.userData.fin = FIN; m.userData.clave = 'visita'; m.userData.uni = LUZ; return m; };
let MAT = null;
export const material = (tex, env) => (MAT && MAT.envMap === env ? MAT : (MAT = viste(materialMuebles(tex, { on: true, extra: { envMap: env, envMapIntensity: 0.34 } }))));
// El de los rótulos y los cuadros: igual, pero con su propio dibujo
export const materialLaminas = (tex, env) => viste(materialMuebles(tex, { on: true, extra: { envMap: env, envMapIntensity: 0.34 } }));
export const vidrio = new THREE.MeshLambertMaterial({ color: 0xE6F0F2, transparent: true, opacity: 0.15, depthWrite: false, side: THREE.DoubleSide });
export function ponLuz(s, { x, z, a, caja, alto }) { suelta(); LUZ.uDia.value = s.dia; LUZ.uLamp.value = s.lamp; LUZ.uSitio.value.set(x, z, Math.cos(a), Math.sin(a)); LUZ.uCaja.value.set(caja[0], caja[2], 1 / (caja[1] - caja[0]), 1 / (caja[3] - caja[2])); LUZ.uAlto.value = alto; }
export function suelta() { LUZ.uTenue.value = 1; LUZ.uEscena.value = -999; for (const k of ['uDia', 'uLamp']) if (LUZ[k].value) { LUZ[k].value.dispose(); LUZ[k].value = null; } }
