// Los personajes vistos de lejos: un muñeco sencillo con los colores de cada uno, todos en una sola orden de dibujo,
// y la mancha de sombra que los asienta en el suelo. Medidas en metros.
import * as THREE from './lib/three.min.js';

// Partes: 0 tronco y cabeza · 1, 2 piernas · 3, 4 brazos · 5 falda · 6 melena · 7 gorra · 8 capirote. Colores: 0 piel · 1 pelo · 2 arriba · 3 abajo · 4 calzado · 5 gorra o capirote
const ALTO = 1.65, CADERA = 0.86, HOMBRO = 1.34;
function muneco() {
  const P = [], Q = [], Z = [], I = []; let n = 0; const m = new THREE.Matrix4(), v = new THREE.Vector3();
  const pon = (g, parte, color, x, y, z, sx = 1, sy = 1, sz = 1, rz = 0) => {
    m.makeRotationZ(rz).scale(v.set(sx, sy, sz)).setPosition(x, y, z); g.applyMatrix4(m); const p = g.attributes.position.array, q = g.attributes.normal.array;
    for (let i = 0; i < p.length; i += 3) { P.push(p[i], p[i + 1], p[i + 2]); Q.push(q[i], q[i + 1], q[i + 2]); Z.push(parte, color); } for (const i of g.index.array) I.push(i + n); n += p.length / 3; g.dispose();
  };
  const tubo = (a, b, h, l = 7) => new THREE.CylinderGeometry(a, b, h, l, 1, true), bola = (r, w = 8, h = 6) => new THREE.SphereGeometry(r, w, h);
  pon(tubo(0.165, 0.15, 0.34, 9), 0, 2, 0, 1.19, 0, 1, 1, 0.66); pon(bola(0.166, 9, 5), 0, 2, 0, 1.36, 0, 1, 0.45, 0.66); pon(tubo(0.15, 0.17, 0.18, 9), 0, 3, 0, 0.94, 0, 1, 1, 0.72);
  pon(tubo(0.052, 0.06, 0.12, 6), 0, 0, 0, 1.44, 0); pon(bola(0.102, 9, 7), 0, 0, 0, 1.55, 0.012, 0.86, 1.16, 1); pon(bola(0.108, 9, 6), 0, 1, 0, 1.578, -0.014, 0.92, 1.04, 0.98);
  for (const s of [-1, 1]) {
    const k = s < 0 ? 0 : 1; pon(tubo(0.085, 0.058, 0.8, 7), 1 + k, 3, s * 0.085, 0.47, 0, 1, 1, 1.05); pon(bola(0.055, 6, 4), 1 + k, 4, s * 0.088, 0.045, 0.045, 0.85, 0.8, 2.1);
    pon(tubo(0.05, 0.036, 0.52, 6), 3 + k, 2, s * 0.205, 1.09, 0, 1, 1, 1, s * 0.09); pon(bola(0.043, 6, 4), 3 + k, 0, s * 0.235, 0.79, 0.01, 0.8, 1.4, 1);
  }
  pon(tubo(0.165, 0.27, 0.62, 10), 5, 3, 0, 0.71, 0, 1, 1, 0.8); pon(bola(0.115, 8, 5), 6, 1, 0, 1.46, -0.05, 0.95, 1.5, 0.6); pon(new THREE.CylinderGeometry(0.1, 0.125, 0.06, 9, 1), 7, 5, 0, 1.655, 0.012, 1, 1, 1.15);
  pon(tubo(0.012, 0.128, 0.65, 8), 8, 5, 0, 1.895, -0.01); pon(tubo(0.128, 0.215, 0.44, 8), 8, 5, 0, 1.35, 0.01, 1, 1, 0.8); // el cono y lo que tapa la cara y cae por los hombros
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Q, 3)); g.setAttribute('pz', new THREE.Float32BufferAttribute(Z, 2)); g.setIndex(I); return g;
}
const VERT = /* glsl */`
attribute vec2 pz; attribute vec4 iCol; attribute vec4 iMas; attribute vec4 iMov; varying vec3 vCol; varying vec3 vCam; varying vec3 vPie; varying vec3 vMed;
vec3 deUno( float f ) { vec3 c = vec3( floor( f / 65536.0 ), mod( floor( f / 256.0 ), 256.0 ), mod( f, 256.0 ) ) / 255.0; return mix( c / 12.92, pow( ( c + 0.055 ) / 1.055, vec3( 2.4 ) ), step( 0.04045, c ) ); }
bool lleva( float f, float b ) { return mod( floor( f / b ), 2.0 ) > 0.5; }`;
const GIRA = /* glsl */`
	float parte = pz.x, ang = 0.0, eje = 0.0, paso = iMov.x * 6.2831853; bool sienta = lleva( iMas.z, 4.0 );
	if ( parte > 0.5 && parte < 2.5 ) { eje = ${CADERA.toFixed(3)}; ang = sin( paso + ( parte > 1.5 ? 3.14159 : 0.0 ) ) * 0.42 * iMov.y; } else if ( parte > 2.5 && parte < 4.5 ) { eje = ${HOMBRO.toFixed(3)}; ang = sin( paso + ( parte > 3.5 ? 0.0 : 3.14159 ) ) * 0.34 * iMov.y - ( sienta ? 0.5 : iMov.z ); }
	float cs = cos( ang ), sn = sin( ang ); objectNormal.yz = vec2( objectNormal.y * cs - objectNormal.z * sn, objectNormal.y * sn + objectNormal.z * cs );`;
const MUEVE = /* glsl */`
	transformed.y -= eje; transformed.yz = vec2( transformed.y * cs - transformed.z * sn, transformed.y * sn + transformed.z * cs ); transformed.y += eje;
	if ( sienta ) { if ( parte > 0.5 && parte < 2.5 || parte > 4.5 && parte < 5.5 ) { float h = position.y; if ( h > 0.46 ) transformed = vec3( position.x, 0.5 + position.z * 0.8, ( 0.86 - h ) * 1.05 ); else transformed = vec3( position.x * ( parte > 4.5 ? 0.7 : 1.0 ), h, 0.42 + position.z ); } else transformed.y -= 0.36; }
	if ( parte > 4.5 && ! lleva( iMas.z, parte < 5.5 ? 1.0 : parte < 6.5 ? 2.0 : parte < 7.5 ? 8.0 : 32.0 ) ) transformed = vec3( 0.0, 1.0, 0.0 );
	bool suelo = parte > 4.5 && parte < 5.5 && lleva( iMas.z, 16.0 ) && ! sienta; if ( suelo && position.y < 0.5 ) transformed.y = 0.05; // la túnica y la falda larga llegan al suelo
	float cu = pz.y; if ( lleva( iMas.z, 64.0 ) && parte > 4.5 && parte < 5.5 && position.z < 0.04 ) cu = 2.0; // la capa, por detrás
	vCol = deUno( cu < 0.5 ? iCol.x : cu < 1.5 ? iCol.y : cu < 2.5 ? iCol.z : cu < 3.5 ? ( lleva( iMas.z, 1.0 ) && ! lleva( iMas.z, 16.0 ) && parte > 0.5 && parte < 2.5 ? iCol.x : iCol.w ) : cu < 4.5 ? iMas.x : iMas.y );
	vCam = vec3( position.x, position.y, cu > 1.5 && cu < 2.5 ? mod( floor( iMas.z / 128.0 ), 4.0 ) * ( position.z < 0.0 ? -1.0 : 1.0 ) : lleva( iMas.z, 512.0 ) && parte > 0.5 && parte < 2.5 && cu < 3.5 ? 3.0 : 0.0 ); vPie = deUno( iCol.x ); vMed = deUno( iMas.y ); // la camiseta de los equipos: 1 a rayas, 2 con banda cruzada`;

const CAMISETA = /* glsl */`
	diffuseColor.rgb = vCol; float cam = abs( vCam.z );
	if ( cam > 2.5 ) diffuseColor.rgb = vCam.y > 0.56 ? vCol : vCam.y > 0.44 ? vPie : vMed; // calzón corto, rodilla y media
	else if ( cam > 0.5 ) { float w = fwidth( vCam.x ) * 18.0, d = cam < 1.5 ? abs( fract( vCam.x * 9.0 ) - 0.5 ) * 2.0 : 1.0 - abs( ( vCam.y - 1.2 ) * 0.74 - vCam.x * sign( vCam.z ) * 0.67 ) * 9.6, k = cam < 1.5 ? mix( smoothstep( 0.5 - w, 0.5 + w, d ), 0.5, clamp( w - 0.4, 0.0, 1.0 ) ) : smoothstep( 0.44, 0.56, d ) * step( abs( vCam.x ), 0.17 ); diffuseColor.rgb = mix( vCol, vec3( 0.92 ), k ); }`;

const uno = (c) => (c[0] << 16) | (c[1] << 8) | c[2], pinta = (h) => (Array.isArray(h) ? uno(h) : h);
// Lo que no cambia de un personaje, ya empaquetado
export const libra = (c) => ({ col: [pinta(c.piel), pinta(c.pelo), pinta(c.arriba), pinta(c.abajo)], pies: pinta(c.pies), gorro: c.gorro || c.medias ? pinta(c.gorro || c.medias) : 0, señas: c.falda + c.melena * 2 + (c.gorro ? (c.capirote ? 32 : 8) : 0) + (c.larga ? 16 : 0) + (c.capa ? 64 : 0) + (c.camiseta || 0) * 128 + (c.medias ? 512 : 0) });

// La mancha de sombra: oscura en el centro y nada en el borde. También la usan los animales y los coches
export function crearManchas(tope) {
  const disco = new THREE.CircleGeometry(1, 18).rotateX(-Math.PI / 2), nv = disco.attributes.position.count, co = new Float32Array(nv * 4); for (let i = 0; i < nv; i++) co[i * 4 + 3] = i ? 0 : 1; disco.setAttribute('color', new THREE.BufferAttribute(co, 4));
  const malla = new THREE.InstancedMesh(disco, new THREE.MeshBasicMaterial({ color: 0x000000, vertexColors: true, transparent: true, opacity: 0.42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), tope); malla.instanceMatrix.setUsage(THREE.DynamicDrawUsage); malla.frustumCulled = false; malla.count = 0; malla.renderOrder = 1;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0); let n = 0;
  return {
    malla, empieza() { n = 0; }, pon(x, y, z, r, largo = r, giro = 0) { if (n < tope) malla.setMatrixAt(n++, m.compose(p.set(x, y + 0.03, z), q.setFromAxisAngle(Y, giro), s.set(r, 1, largo))); },
    acaba() { malla.count = n; malla.visible = n > 0; malla.instanceMatrix.needsUpdate = true; }, suelta() { malla.dispose(); disco.dispose(); malla.material.dispose(); },
  };
}

export function crearLejanos(tope) {
  const geo = muneco(), at = (n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(tope * 4), 4); a.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(n, a); return a; }, A = at('iCol'), B = at('iMas'), C = at('iMov');
  const mat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  mat.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + VERT).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>' + GIRA).replace('#include <begin_vertex>', '#include <begin_vertex>' + MUEVE); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCol; varying vec3 vCam; varying vec3 vPie; varying vec3 vMed;').replace('#include <color_fragment>', CAMISETA); };
  mat.customProgramCacheKey = () => 'lejanos'; const malla = new THREE.InstancedMesh(geo, mat, tope); malla.instanceMatrix.setUsage(THREE.DynamicDrawUsage); malla.frustumCulled = false; malla.receiveShadow = true; malla.count = 0;
  const manchas = crearManchas(tope);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0); let n = 0;
  return {
    malla, sombra: manchas.malla, mancha: manchas.pon, empieza() { n = 0; manchas.empieza(); },
    // c: lo que devuelve libra() · gordo: anchura · sienta: 1 sentado · brazo: brazo alzado al saludar
    pon(x, y, z, rumbo, alto, c, fase, k, gordo = 1, sienta = 0, brazo = 0) {
      if (n >= tope) return; const e = alto / ALTO; malla.setMatrixAt(n, m.compose(p.set(x, y, z), q.setFromAxisAngle(Y, rumbo), s.set(e * gordo, e, e * gordo)));
      A.array.set(c.col, n * 4); B.array[n * 4] = c.pies; B.array[n * 4 + 1] = c.gorro; B.array[n * 4 + 2] = c.señas + sienta * 4; C.array[n * 4] = fase; C.array[n * 4 + 1] = k; C.array[n * 4 + 2] = brazo; n++;
    },
    acaba() { malla.count = n; malla.visible = n > 0; manchas.acaba(); malla.instanceMatrix.needsUpdate = A.needsUpdate = B.needsUpdate = C.needsUpdate = true; },
    suelta() { malla.dispose(); manchas.suelta(); geo.dispose(); mat.dispose(); },
  };
}
