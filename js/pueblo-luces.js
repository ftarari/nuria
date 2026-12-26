// Las luces de las fiestas: guirnaldas de bombillas, dibujos hechos con ellas, las llamas de las velas y la mancha de luz que dejan en el suelo.
import * as THREE from './lib/three.min.js';

// Todas las guirnaldas van en una sola orden de dibujo: cada tramo es una cinta que mira a la cámara, y las bombillas las pinta
// el programa de la gráfica. Así, mil casas iluminadas cuestan menos que una casa.
const VERT = /* glsl */`
attribute vec3 iA, iB; attribute vec4 iC; uniform float uPx; varying vec4 vL; varying vec3 vP; varying float vD, vB;
void main() {
	float t = position.x, k = iC.x * 4.0; vec3 A = ( modelMatrix * vec4( iA, 1.0 ) ).xyz, B = ( modelMatrix * vec4( iB, 1.0 ) ).xyz, p = mix( A, B, t ); p.y -= k * t * ( 1.0 - t );
	vec3 T = normalize( B - A - vec3( 0.0, k * ( 1.0 - 2.0 * t ), 0.0 ) ), V = cameraPosition - p; float d = length( V ); V /= d; vec3 S = cross( T, V ); S /= max( length( S ), 0.001 );
	float px = uPx * d, r = max( 0.024, px * 2.4 ); p += S * position.y * r + V * min( 0.02, d * 0.1 ); float n = abs( iC.y ); vL = vec4( t * n, position.y * r, distance( iA, iB ) / n, px ); vP = vec3( iC.z, iC.w, iC.y ); vD = d; vB = position.y;
	gl_Position = projectionMatrix * viewMatrix * vec4( p, 1.0 );
}`;
const FRAG = /* glsl */`
uniform float uE, uT; uniform vec2 uLejos; varying vec4 vL; varying vec3 vP; varying float vD, vB;
float azar( float n ) { return fract( sin( n * 91.345 ) * 47453.5453 ); }
vec3 tinte( float k, float i ) {
	float h = azar( i + vP.y * 17.0 ); vec3 c = vec3( 1.0, 0.62, 0.25 ); // de siempre, cálidas
	if ( k > 0.5 && k < 1.5 ) { float m = mod( i, 5.0 ); c = m < 0.5 ? vec3( 1.0, 0.16, 0.12 ) : m < 1.5 ? vec3( 1.0, 0.68, 0.2 ) : m < 2.5 ? vec3( 0.18, 0.85, 0.34 ) : m < 3.5 ? vec3( 0.25, 0.5, 1.0 ) : vec3( 1.0, 0.42, 0.75 ); }
	else if ( k > 1.5 && k < 2.5 ) c = mod( i, 3.0 ) < 0.5 ? vec3( 1.0, 0.2, 0.14 ) : vec3( 1.0, 0.76, 0.4 );
	else if ( k > 2.5 && k < 3.5 ) c = vec3( 0.72, 0.84, 1.0 ); else if ( k > 3.5 && k < 4.5 ) c = vec3( 1.0, 0.68, 0.2 ); else if ( k > 4.5 && k < 5.5 ) c = vec3( 1.0, 0.18, 0.15 ); else if ( k > 5.5 ) c = vec3( 0.22, 0.88, 0.4 );
	return c * ( 0.86 + h * 0.28 );
}
void main() {
	float i = floor( vL.x ), px = vL.w, rb = 0.0058, rc = max( rb, px * 0.55 ), junto = smoothstep( 0.2, 0.55, rc / vL.z );
	float dx = ( vL.x - i - 0.5 ) * vL.z * ( 1.0 - junto ), dy = vL.y, d = sqrt( dx * dx + dy * dy );
	vec3 c = mix( tinte( vP.x, i ), ( tinte( vP.x, 0.0 ) + tinte( vP.x, 1.0 ) + tinte( vP.x, 2.0 ) + tinte( vP.x, 3.0 ) + tinte( vP.x, 4.0 ) ) * 0.2, junto );
	float vivo = 0.8 + 0.2 * sin( uT * ( 1.3 + azar( i + vP.y ) ) + azar( i * 3.0 + vP.y ) * 6.3 ) * ( 1.0 - junto ); if ( vP.x > 0.5 && vP.x < 2.5 ) vivo *= 0.72 + 0.28 * sin( uT * 1.6 + i * 2.1 + vP.y * 6.3 );
	float bola = 1.0 - smoothstep( rc * 0.62, rc * 1.15, d ), fza = mix( min( 1.0, rb / rc * 1.7 ), 1.0, vP.z < 0.0 ? 0.05 : 0.22 );
	// El resplandor de cada una y el de toda la fila; se apagan del todo antes del borde de la cinta y de los extremos
	float wx = 1.0 - pow( 2.0 * dx / vL.z, 2.0 ), wy = 1.0 - vB * vB, fin = smoothstep( 0.0, 1.2, min( vL.x, abs( vP.z ) - vL.x ) ), aire = ( exp( - d * d / ( rc * rc * 3.6 ) ) * 0.55 * wx * wx + exp( - dy * dy / ( rc * rc * 5.0 ) ) * ( vP.z < 0.0 ? 0.05 : 0.13 ) * fin ) * wy * wy;
	float cable = ( 1.0 - smoothstep( 0.0011, 0.0011 + px, abs( dy ) ) ) * min( 1.0, 0.0022 / px ), niebla = 1.0 - smoothstep( uLejos.x, uLejos.y, vD );
	float tapa = max( bola * ( 1.0 - junto * 0.6 ) * fza, cable * 0.8 ); vec3 dia = mix( vec3( 0.05, 0.07, 0.05 ), c * 0.9, bola ) * tapa, luz = ( mix( c, vec3( 1.0, 0.93, 0.8 ), 0.4 * bola * ( 1.0 - junto ) ) * bola * mix( 1.9, 1.25, junto ) + c * aire * mix( 1.15, 0.7, junto ) ) * vivo * fza;
	gl_FragColor = vec4( ( dia * ( 1.0 - uE * 0.6 ) + luz * ( 0.16 + uE ) ) * niebla, tapa * niebla * 0.9 );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`;
// La mancha de luz que dejan en el suelo
const CHARCO = [/* glsl */`
varying vec2 v;
void main() {
	v = position.xz * 2.0; vec4 p = vec4( position, 1.0 );
	#ifdef USE_INSTANCING
		p = instanceMatrix * p;
	#endif
	gl_Position = projectionMatrix * modelViewMatrix * p;
}`, /* glsl */`
uniform float uF; varying vec2 v;
void main() { float k = max( 0.0, 1.0 - dot( v, v ) ); gl_FragColor = vec4( vec3( 1.0, 0.76, 0.48 ) * k * k * uF, 0.0 ); }`];
export function crearCharco() {
  const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), m = new THREE.ShaderMaterial({ vertexShader: CHARCO[0], fragmentShader: CHARCO[1], uniforms: { uF: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }); m.premultipliedAlpha = true; return { g, m };
}
export function crearLuces(cupo) {
  const g = new THREE.InstancedBufferGeometry(), P = [], I = [], S = 5; for (let i = 0; i <= S; i++) P.push(i / S, -1, 0, i / S, 1, 0); for (let i = 0; i < S; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const A = new Float32Array(cupo * 3), B = new Float32Array(cupo * 3), C = new Float32Array(cupo * 4); for (const [k, a, n] of [['iA', A, 3], ['iB', B, 3], ['iC', C, 4]]) g.setAttribute(k, new THREE.InstancedBufferAttribute(a, n));
  const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { uPx: { value: 0.001 }, uE: { value: 0 }, uT: { value: 0 }, uLejos: { value: new THREE.Vector2(100, 300) } }, transparent: true, depthWrite: false, side: THREE.DoubleSide }); mat.premultipliedAlpha = true;
  const malla = new THREE.Mesh(g, mat); malla.frustumCulled = false; malla.renderOrder = 4; let n = 0;
  return {
    malla, u: mat.uniforms, get n() { return n; }, empieza() { n = 0; },
    // Un tramo de p a q. comba: cuánto cuelga (negativa: sube) · k: colores · junto: bombillas más seguidas, para los dibujos
    pon(p, q, comba, k, fase, junto) { if (n >= cupo) return; const L = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]); if (L < 0.004) return; A.set(p, n * 3); B.set(q, n * 3); C.set([comba, Math.max(1, Math.round(L / (junto ? 0.03 : 0.046))) * (junto ? -1 : 1), k, fase], n * 4); n++; },
    acaba() { g.instanceCount = n; malla.visible = n > 0; for (const k of ['iA', 'iB', 'iC']) g.attributes[k].needsUpdate = true; },
    suelta() { g.dispose(); mat.dispose(); },
  };
}

// ---------------- Las llamas ----------------
// Las de los cirios y las de las velas de los pasos. Cada una es un cuadrado que mira a la cámara; la llama y su resplandor los
// pinta el programa de la gráfica. Las menores de 1 son las de una candelería, muy juntas: resplandecen menos cada una
const LLAMA = [/* glsl */`
attribute vec4 iP; uniform float uPx, uE; varying vec2 v; varying vec4 vK; varying float vF;
void main() {
	vec4 p = modelViewMatrix * vec4( iP.xyz, 1.0 ); float d = max( 0.001, - p.z ), px = uPx * d, k = iP.w, R = max( 0.011 + 0.03 * uE * sqrt( k ), px * 3.0 );
	p.xyz *= 1.0 - min( 0.03, 0.005 / d ); v = position.xy * R; p.xy += v; vK = vec4( R, px, k, d ); gl_Position = projectionMatrix * p; vF = fract( sin( float( gl_InstanceID ) * 12.9898 ) * 4375.8 ) * 6.283;
}`, /* glsl */`
uniform float uE, uT; uniform vec2 uLejos; varying vec2 v; varying vec4 vK; varying float vF;
void main() {
	float R = vK.x, px = vK.y, k = vK.z, fase = vF, tiembla = 1.0 + 0.1 * sin( uT * 9.0 + fase ) + 0.06 * sin( uT * 15.7 + fase * 3.0 );
	float alto = 0.0062 * k * tiembla, ancho = 0.0019 * k, y = v.y + 0.0012, t = clamp( y / alto, 0.0, 1.0 ), w = ancho * sqrt( max( 0.0, t * 1.6 + 0.12 ) ) * ( 1.0 - t * t ), x = v.x - sin( uT * 3.1 + fase ) * 0.0007 * t * k;
	float punto = min( 1.0, ancho * 1.3 / px ), llama = y < - px || y > alto + px ? 0.0 : 1.0 - smoothstep( w - px * 0.6, w + px * 0.6, abs( x ) ); llama = mix( ( 1.0 - smoothstep( px * 0.7, px * 1.5, length( v ) ) ) * max( 0.35, punto ), llama, smoothstep( 0.35, 0.8, punto ) );
	float d = length( v - vec2( 0.0, alto * 0.4 ) ), borde = max( 0.0, 1.0 - d / ( R * 0.98 ) ), halo = borde * borde * ( exp( - d * d / ( 0.00006 * k ) ) * 0.55 + 0.1 ) * ( 0.05 + uE * 0.95 ) * tiembla * mix( 0.16, 1.0, smoothstep( 0.8, 1.0, k ) ), niebla = 1.0 - smoothstep( uLejos.x, uLejos.y, vK.w );
	float directo = step( 0.6, linearToOutputTexel( vec4( 0.5 ) ).r ); halo = pow( halo, mix( 1.0, mix( 1.0, 2.1, directo ), 1.0 - smoothstep( 0.68, 1.0, uE ) ) ); // sin el acabado se suma ya con el color de la pantalla, y con el cielo claro quemaba
	vec3 c = mix( vec3( 1.0, 0.52, 0.12 ), vec3( 1.0, 0.9, 0.62 ), smoothstep( 0.1, 0.55, 1.0 - t ) ); gl_FragColor = vec4( ( c * llama * ( 0.95 + uE * 0.7 ) + vec3( 1.0, 0.6, 0.24 ) * halo ) * niebla, llama * niebla * 0.9 );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`];
export function crearLlamas(cupo) {
  const g = new THREE.InstancedBufferGeometry(), A = new Float32Array(cupo * 4), a = new THREE.InstancedBufferAttribute(A, 4); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('iP', a);
  const mat = new THREE.ShaderMaterial({ vertexShader: LLAMA[0], fragmentShader: LLAMA[1], uniforms: { uPx: { value: 0.001 }, uE: { value: 0 }, uT: { value: 0 }, uLejos: { value: new THREE.Vector2(100, 300) } }, transparent: true, depthWrite: false }); mat.premultipliedAlpha = true;
  const malla = new THREE.Mesh(g, mat); malla.frustumCulled = false; malla.renderOrder = 4; let n = 0;
  return { malla, u: mat.uniforms, empieza() { n = 0; }, pon(x, y, z, k = 1) { if (n < cupo) A.set([x, y, z, k], n++ * 4); }, acaba() { g.instanceCount = n; malla.visible = n > 0; a.needsUpdate = true; }, suelta() { g.dispose(); mat.dispose(); } };
}

// Una estrella de cinco puntas hecha con tramos: [x1, y1, x2, y2, comba, colores]
export const estrella = (x, y, r, k) => { const L = [], p = (i) => { const a = Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.42 : r; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; }; for (let i = 0; i < 10; i++) L.push([...p(i), ...p(i + 1), 0, k]); return L; };
