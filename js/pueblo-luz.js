// La luz del pueblo según la hora y el material de los edificios. Lo usan la vista del pueblo (pueblo3d.js) y las calles libres (libre/).
import * as THREE from './lib/three.min.js';
import { smooth } from './pueblo-terreno.js';
import { cerca, CERCA_PUEBLO, CRISTAL } from './pueblo-cerca.js';

const lerp = (a, b, t) => a + (b - a) * t;

// ---------------- Luz según la hora ----------------
export const LIGHTS = {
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
export function lightAt(mode, d = new Date()) {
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

// ---------------- Materiales compartidos ----------------
// cityMat: el color de los modelos viene como raíz cuadrada (más precisión en 8 bits) y su alfa 0 marca
// lo que brilla: cristales y faroles, que toman el color de la hora del día.
export const uGlow = { value: new THREE.Color(0x3E4A53) }, uTint = { value: new THREE.Color(0xFFFFFF) };
export function cityShader(mat, tint) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uGlow = uGlow; if (tint) sh.uniforms.uTint = uTint;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vGlow, vCapa; flat varying vec3 vVid;').replace('#include <color_vertex>', '#include <color_vertex>\n\tvVid = vec3( color.rg, 0.0 );\n\t#ifdef USE_INSTANCING\n\tvVid.z = fract( dot( instanceMatrix[ 3 ].xz, vec2( 0.731, 0.417 ) ) );\n\t#endif\n\tvGlow = color.a < 0.1 ? 1.0 : 0.0; vCapa = ( 1.0 - vGlow ) * ( 1.0 - color.a ) * 31.875; vColor.rgb *= vColor.rgb; vColor.a = 1.0;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uGlow; varying float vGlow, vCapa; flat varying vec3 vVid;' + (tint ? ' uniform vec3 uTint;' : '')).replace('#include <opaque_fragment>', CRISTAL + (tint ? '\n\toutgoingLight *= uTint;' : '') + '\n\t#include <opaque_fragment>\n\t#ifdef HIERBA\n\tgl_FragColor.a = 0.4;\n\t#endif');
    cerca(sh, CERCA_PUEBLO, true);
  };
  mat.customProgramCacheKey = () => (tint ? 'pueblo-ghost' : 'pueblo');
  return mat;
}
