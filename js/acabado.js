// Acabado de la imagen en los niveles altos de calidad (js/calidad.js): se dibuja la escena aparte y, antes de enseñarla, se
// le añaden sombras de contacto en rincones y bajo los aleros, un resplandor suave en lo que brilla y un poco de contraste.
// Lo usan el pueblo, el paseo y la casa. En los niveles de móvil no se usa y no cuesta nada.
import * as THREE from './lib/three.min.js';

const VERT = 'varying vec2 v; void main() { v = uv; gl_Position = vec4( position.xy, 0., 1. ); }';
// Posición de un punto de la imagen respecto a la cámara, a partir de la profundidad
const POS = `varying vec2 v; uniform highp sampler2D tD; uniform vec4 uP; uniform vec2 uQ, uTam, uD;
vec2 centro( vec2 t ) { return ( floor( t * uD + .25 ) + .5 ) / uD; } // siempre el centro de un punto de la imagen: a mitad de tamaño, si no, salen rayas
float hondo( vec2 t ) { return uQ.y / ( texture2D( tD, t ).r * 2. - 1. + uQ.x ); }
vec3 sitio( vec2 t ) { t = centro( t ); float z = hondo( t ); return vec3( ( t * 2. - 1. + uP.zw ) / uP.xy * z, - z ); }`;

const SOMBRA = `precision highp float; ${POS} uniform float uR, uFza, uPx; uniform vec2 uLejos;
void main() {
	vec3 p = sitio( v ); if ( - p.z > uLejos.y ) { gl_FragColor = vec4( 1. ); return; }
	vec2 e = 1. / uTam; // la inclinación de la cara, con el vecino que menos se aparte: así no se ensucian los bordes
	vec3 a = sitio( v + vec2( e.x, 0. ) ) - p, b = p - sitio( v - vec2( e.x, 0. ) ), c = sitio( v + vec2( 0., e.y ) ) - p, d = p - sitio( v - vec2( 0., e.y ) );
	vec3 n = normalize( cross( abs( a.z ) < abs( b.z ) ? a : b, abs( c.z ) < abs( d.z ) ? c : d ) );
	float suelta = 1. - smoothstep( 0., - p.z * .006, max( min( - a.z, b.z ), min( - c.z, d.z ) ) ); // briznas y ramitas, más estrechas que un punto: sin sombra, o salen negras
	float g = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) ) * 6.2832, s = 0., r = min( uPx * uR / - p.z, 90. );
	if ( r < 1.5 ) { gl_FragColor = vec4( 1. ); return; }
	for ( int i = 0; i < N; i ++ ) {
		float k = ( float( i ) + .5 ) / float( N ), t = g + k * 6.2832 * 4.; vec2 o = vec2( cos( t ), sin( t ) ) * ( k * r + 1. ) * e;
		vec3 q = sitio( v + o ) - p; float qq = dot( q, q ), f = max( uR * uR - qq, 0. ) / ( uR * uR ); s += f * f * f * max( ( dot( q, n ) + p.z * .0012 ) / ( qq + uR * uR * .004 ), 0. );
	}
	// Se acerca a un fondo sin llegar al negro: en un rincón de verdad siempre entra algo de luz
	float o = .34 + .66 * exp( - s * suelta * uFza * uR * 3.6 / float( N ) ); gl_FragColor = vec4( vec3( mix( o, 1., smoothstep( uLejos.x, uLejos.y, - p.z ) ) ), 1. );
}`;
const ALISA = `precision highp float; ${POS} uniform sampler2D tS; uniform vec2 uDir;
void main() { float z = hondo( centro( v ) ), s = texture2D( tS, v ).r * .26, w = .26; for ( int i = 1; i < 5; i ++ ) { float k = i < 2 ? .2 : i < 3 ? .14 : i < 4 ? .08 : .04; for ( float j = -1.; j < 2.; j += 2. ) { vec2 t = v + uDir * float( i ) * j; float q = k * max( 0., 1. - abs( hondo( centro( t ) ) - z ) / ( z * .012 + .004 ) ); s += texture2D( tS, t ).r * q; w += q; } } gl_FragColor = vec4( vec3( s / w ), 1. ); }`;
const BRILLO = 'precision highp float; varying vec2 v; uniform sampler2D tC; uniform vec2 uDir; uniform float uU; void main() { vec3 c = vec3( 0. ); for ( float i = -1.5; i < 2.; i += 1. ) for ( float j = -1.5; j < 2.; j += 1. ) c += min( texture2D( tC, v + vec2( i, j ) * uDir ).rgb, vec3( 6. ) ); c /= 16.; float m = max( c.r, max( c.g, c.b ) ); gl_FragColor = vec4( c * smoothstep( uU, uU + .5, m ), 1. ); }';
const HALO = 'precision highp float; varying vec2 v; uniform sampler2D tC; uniform vec2 uDir; void main() { vec3 c = texture2D( tC, v ).rgb * .16; float k[6]; k[0] = .15; k[1] = .12; k[2] = .08; k[3] = .045; k[4] = .018; k[5] = .007; for ( int i = 0; i < 6; i ++ ) { vec2 o = uDir * ( float( i ) * 1.6 + 1.2 ); c += ( texture2D( tC, v + o ).rgb + texture2D( tC, v - o ).rgb ) * k[i]; } gl_FragColor = vec4( c, 1. ); }';
const FINAL = `varying vec2 v; uniform sampler2D tC, tS, tB; uniform float uS, uB, uCon, uSat, uOpaco; uniform vec3 uTono;
void main() {
	vec4 c = texture2D( tC, v ); float libre = 0.; if ( uOpaco > .5 ) { libre = 1. - smoothstep( .4, 1., c.a ); c.a = 1.; } vec3 k = c.a > .001 ? c.rgb / c.a : vec3( 0. ); // con cielo detrás, el alfa no cuenta: a medias, dice que ahí (hojas, hierba) la sombra de rincón sobra
	#ifdef CON_SOMBRA
	float o = mix( 1., texture2D( tS, v ).r, uS * ( 1. - libre * .85 ) ); k *= mix( uTono, vec3( 1. ), o ) * mix( o, 1., .25 );
	#endif
	#ifdef CON_BRILLO
	k += texture2D( tB, v ).rgb * uB;
	#endif
	float l = dot( k, vec3( .2126, .7152, .0722 ) ); k = max( mix( vec3( l ), k, uSat ), 0. ); k = mix( k, k * smoothstep( -.12, .62, l ) * 1.06, uCon );
	gl_FragColor = vec4( k, c.a );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	gl_FragColor.rgb += ( fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) ) - .5 ) / 255.; gl_FragColor.rgb *= gl_FragColor.a;
}`;

// ¿Puede este navegador dibujar la escena aparte con colores de más precisión? Si no, no hay acabado
export function admiteAcabado(renderer) { const x = renderer.extensions; return !!(x.get('EXT_color_buffer_float') || x.get('EXT_color_buffer_half_float')); }

export function crearAcabado(renderer) {
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), sc = new THREE.Scene(), tri = new THREE.BufferGeometry(), tam = new THREE.Vector2();
  tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const cara = new THREE.Mesh(tri); cara.frustumCulled = false; sc.add(cara);
  const mat = (fragmentShader, uniforms, defines = {}) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, defines, depthTest: false, depthWrite: false, blending: THREE.NoBlending, toneMapped: false });
  const U = { tD: { value: null }, uP: { value: new THREE.Vector4() }, uQ: { value: new THREE.Vector2() }, uTam: { value: new THREE.Vector2() }, uD: { value: new THREE.Vector2() } }, u = (v) => ({ value: v });
  const mS = mat(SOMBRA, { ...U, uR: u(1), uFza: u(1), uPx: u(1), uLejos: u(new THREE.Vector2(1, 2)) }, { N: 12 }), mA = mat(ALISA, { ...U, tS: u(null), uDir: u(new THREE.Vector2()) });
  const mB = mat(BRILLO, { tC: u(null), uDir: u(new THREE.Vector2()), uU: u(0.9) }), mH = mat(HALO, { tC: u(null), uDir: u(new THREE.Vector2()) });
  const mF = mat(FINAL, { tC: u(null), tS: u(null), tB: u(null), uS: u(1), uB: u(1), uCon: u(0), uSat: u(1), uOpaco: u(0), uTono: u(new THREE.Vector3(0.5, 0.42, 0.42)) }, {}); mF.toneMapped = true;
  let W = 0, H = 0, media = -1, A = null, S = [], B = [];
  const lienzo = (w, h, o = {}) => { const r = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o }); r.texture.colorSpace = THREE.NoColorSpace; return r; };
  function suelta() { for (const r of [A, ...S, ...B]) if (r) { if (r.depthTexture) r.depthTexture.dispose(); r.dispose(); } A = null; S = []; B = []; W = H = 0; }
  function prepara(w, h, m) {
    if (w === W && h === H && m === media && A) return; suelta(); W = w; H = h; media = m; const k = m ? 0.5 : 1, a = Math.max(1, Math.round(w * k)), b = Math.max(1, Math.round(h * k)), c = Math.max(1, w >> 2), d = Math.max(1, h >> 2);
    const D = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); D.format = THREE.DepthFormat; A = lienzo(w, h, { type: THREE.HalfFloatType, samples: 4, depthBuffer: true, depthTexture: D });
    S = [lienzo(a, b), lienzo(a, b)]; B = [lienzo(c, d, { type: THREE.HalfFloatType }), lienzo(c, d, { type: THREE.HalfFloatType })];
  }
  const pasa = (m, destino) => { cara.material = m; renderer.setRenderTarget(destino); renderer.render(sc, cam); };
  const define = (m, k, v) => { if (m.defines[k] === v) return; if (v == null) delete m.defines[k]; else m.defines[k] = v; m.needsUpdate = true; };
  return {
    suelta() { suelta(); tri.dispose(); for (const m of [mS, mA, mB, mH, mF]) m.dispose(); },
    // q: { ao: muestras por punto, media: a mitad de tamaño, brillo } · o: { radio: hasta dónde llega la sombra de rincón, en unidades de la escena,
    // fuerza, lejos: [empieza a irse, se acaba], brillo, umbral, contraste, color, opaco: si la imagen llena todo (con cielo), luz: exposición, tono: mapa de tonos }
    pinta(escena, camara, q, o) {
      renderer.getDrawingBufferSize(tam); prepara(tam.x, tam.y, q.media); const P = camara.projectionMatrix.elements, antes = renderer.toneMapping, luzAntes = renderer.toneMappingExposure;
      renderer.setRenderTarget(A); renderer.render(escena, camara); const inf = { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles };
      if (q.ao) {
        U.tD.value = A.depthTexture; U.uP.value.set(P[0], P[5], P[8], P[9]); U.uQ.value.set(P[10], P[14]); U.uTam.value.set(S[0].width, S[0].height); U.uD.value.set(W, H);
        define(mS, 'N', q.ao); mS.uniforms.uR.value = o.radio; mS.uniforms.uFza.value = o.fuerza; mS.uniforms.uPx.value = (P[5] * S[0].height) / 2; mS.uniforms.uLejos.value.set(...o.lejos); pasa(mS, S[0]);
        mA.uniforms.tS.value = S[0].texture; mA.uniforms.uDir.value.set(1 / S[0].width, 0); pasa(mA, S[1]); mA.uniforms.tS.value = S[1].texture; mA.uniforms.uDir.value.set(0, 1 / S[0].height); pasa(mA, S[0]);
      }
      if (q.brillo) {
        mB.uniforms.tC.value = A.texture; mB.uniforms.uU.value = o.umbral; mB.uniforms.uDir.value.set(1 / W, 1 / H); pasa(mB, B[0]);
        mH.uniforms.tC.value = B[0].texture; mH.uniforms.uDir.value.set(1 / B[0].width, 0); pasa(mH, B[1]); mH.uniforms.tC.value = B[1].texture; mH.uniforms.uDir.value.set(0, 1 / B[0].height); pasa(mH, B[0]);
      }
      define(mF, 'CON_SOMBRA', q.ao ? 1 : null); define(mF, 'CON_BRILLO', q.brillo ? 1 : null); const f = mF.uniforms; f.tC.value = A.texture; f.tS.value = S[0].texture; f.tB.value = B[0].texture; f.uB.value = o.brillo; f.uCon.value = o.contraste || 0; f.uSat.value = o.color || 1; f.uOpaco.value = o.opaco ? 1 : 0;
      if (o.tono != null) renderer.toneMapping = o.tono; if (o.luz) renderer.toneMappingExposure = o.luz; pasa(mF, null); renderer.toneMapping = antes; renderer.toneMappingExposure = luzAntes; return inf;
    },
  };
}
