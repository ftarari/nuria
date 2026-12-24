// Los equipos del campo de fútbol: sus colores, los jugadores, el árbitro y la afición. Los jugadores son inventados: no son personas de verdad.
import { vecino } from '../gente-vecinos.js';
import { deLejos } from '../gente-fichas.js';
import { libra } from '../gente-lejos.js';

const H = 1, VERDE = 0x0B7A3E, BLANCO = 0xF6F6F2, ROJO = 0xC21F2B;
// camiseta: [color, segundo color, dibujo] · portero: la suya
export const EQUIPOS = [
  { id: 'guadalcanal', nombre: 'Guadalcanal', corto: 'GUADALCANAL', camiseta: [ROJO, BLANCO, 'bastones'], calzon: ROJO, medias: BLANCO, portero: [0x4C535B, 0x26262C, 'liso'], tinte: '#C9313B' },
  { id: 'betis', nombre: 'Betis', corto: 'BETIS', camiseta: [VERDE, BLANCO, 'bastones'], calzon: BLANCO, medias: VERDE, portero: [0x2F6FB5, BLANCO, 'liso'], tinte: '#0B7A3E' },
];
const PUESTO = ['Portero', 'Defensa', 'Defensa', 'Centrocampista', 'Delantero', 'Delantero'];
const PIEL = ['clara', 'trigo', 'trigo', 'morena', 'trigo', 'tostada', 'clara', 'oscura', 'trigo', 'morena', 'clara', 'trigo'], PELO = [['corto', 'negro'], ['raya', 'castano'], ['cepillo', 'negro'], ['rapado', 'negro'], ['corto', 'castano'], ['corto', 'negro'], ['raya', 'claro'], ['rapado', 'negro'], ['cepillo', 'castano'], ['corto', 'negro'], ['entradas', 'castano'], ['corto', 'claro']];
const rnd = (n, k) => { const x = Math.sin(n * 91.7 + k * 47.3) * 43758.5453; return x - Math.floor(x); };
const mozo = (n) => ({ torso: 1, hombre: H, edad: 1 + rnd(n, 1) * 0.3, peso: rnd(n, 2) * 0.3 - 0.3, musculo: 0.15 + rnd(n, 3) * 0.4, alto: rnd(n, 4) * 1.2 - 0.5, ovalo: Math.floor(rnd(n, 5) * 6), tono: PIEL[n % 12], ojos: rnd(n, 6) < 0.75 ? 0 : 1 + Math.floor(rnd(n, 7) * 4), pelo: PELO[(n * 5 + 2) % 12], barba: rnd(n, 8) < 0.4 ? 0.5 : 0.12, cejas: 1, cara: { sonrisa: 0.15 + rnd(n, 9) * 0.3, nariz: rnd(n, 10) * 1.2 - 0.6, menton: rnd(n, 11) - 0.4, pomulos: rnd(n, 12) * 0.6 } });
const N0 = 5200; // números de vecino que no usa nadie más

// Quién sale al campo, en el orden de js/temas/partido.js. Con amistoso, los chavales del pueblo con su ropa y unos petos
export function plantilla(amistoso) {
  const L = [];
  for (let e = 0; e < 2; e++) for (let n = 0; n < 6; n++) {
    const id = N0 + e * 6 + n, E = EQUIPOS[e]; let v;
    if (amistoso) { const c = e ? [0x3E5C86, 0x7C93AE, 0x5E7A99, 0x33384A, 0x4F6B8C, 0x2B3448] : [0xC9A05A, 0xD9A92E, 0xE0B86A, 0xC4714E, 0xD98C6A, 0xB87A3A], w = vecino(id + 60); v = { nombre: w.f.hombre > 0.5 ? w.nombre : ['Diego', 'Álvaro', 'Miguel', 'Hugo', 'Juan', 'Mario'][n], f: { ...mozo(id), edad: n % 3 === 1 ? 0.35 : 1, ropa: [['camiseta_m', c[n]], ['corto_m', [0x33384A, 0x26262C, 0x4A4A52][n % 3]], ['zapatilla', [0xF1EEE6, 0xB8433A, 0x3A4A6B][(n + e) % 3]]] } }; } else {
      const c = n ? E.camiseta : E.portero; v = { nombre: `${PUESTO[n]} del ${E.nombre}`, f: { ...mozo(id), ropa: [['medias', n ? E.medias : c[0]], ['calzon', n ? E.calzon : 0x26262C, null, 'calzon'], ['camiseta_m', c[0], c[1], c[2]], ['zapatilla', [0x1C1C20, 0xF1EEE6, 0xD9D23A, 0x1C1C20, 0xE8E8E8, 0xC8402F][(n + e * 2) % 6]]] } };
    }
    L.push({ k: `${amistoso ? 'pa' : 'pt'}${e}${n}`, n: id, callado: amistoso ? 'espera, que voy a tirar.' : 'está en pleno partido.', v: { ...v, anda: 'prisa', quieta: n ? 'neutra' : 'jarras' } });
  }
  if (!amistoso) L.push({ k: 'pta', n: N0 + 12, callado: '¡sigan, sigan!', v: { nombre: 'Árbitro', anda: 'prisa', quieta: 'jarras', f: { ...mozo(N0 + 12), edad: 1.4, pelo: ['entradas', 'negro'], ropa: [['medias', 0x1C1C20], ['calzon', 0x1C1C20, null, 'calzon'], ['camiseta_m', 0xE6C62E], ['zapatilla', 0x1C1C20]] } } });
  return L;
}
// Los que están en la grada de cuerpo entero, con su bufanda. e: de qué equipo · i: cuál
export function hincha(e, i) {
  const n = N0 + 20 + e * 20 + i; let m = n; while (vecino(m).f.edad > 1.8) m += 40; const v = vecino(m), a = e ? VERDE : ROJO, h = v.f.hombre > 0.5, R = v.f.ropa.filter((r) => !/rebeca|chaleco|jersey|delantal|manton/.test(r[0]));
  const con = i % 3 === 0 && v.f.edad < 1.7 ? [[h ? 'camiseta_m' : 'camiseta_f', ...EQUIPOS[e].camiseta], [h ? 'vaquero_m' : 'vaquero_f', 0x3E5C86], ['zapatilla', 0xF1EEE6]] : R; return { n, callado: e ? ['¡Musho Betis!', '¡Vamos, Betis!', '¡Qué bien están jugando!', '¡Eso ha sido falta!'][i >> 1] : ['¡Vamos, Guadalcanal!', '¡Hoy ganamos!', '¡Árbitro, la hora!', '¡Venga, que se puede!'][i >> 1], v: { ...v, f: { ...v.f, ropa: [...con, ['bufanda', a, BLANCO, 'rayas']] } } };
}
// El resto de la grada, muñecos sencillos: el color de cada uno, ya empaquetado
export function aficion(cuantos) {
  const L = []; for (let i = 0; i < cuantos; i++) { const q = rnd(i, 21) < 0.5 ? 0 : 1, v = vecino(5400 + i), c = deLejos(v.f), x = rnd(i, 22); if (x < 0.45) { c.arriba = EQUIPOS[q].camiseta[0]; c.camiseta = 1; } else if (x < 0.58) c.arriba = [238, 236, 228]; L.push({ e: q, c: libra(c), alto: v.f.edad < 0.5 ? 1.25 : v.f.hombre > 0.5 ? 1.74 : 1.62, f: rnd(i, 23), k: rnd(i, 24) }); } return L;
}
// Los demás que hay en un campo: quien atiende el ambigú, quien está en la barra, los entrenadores y los suplentes. x, z: metros desde el centro del solar
export function delCampo(amistoso, nivel) {
  const PI = Math.PI, w = vecino(N0 + 71), bar = { k: 'pcb', n: N0 + 71, x: 18.35, y: 0.1, z: 4.1, a: -PI / 2, callado: '¿qué va a ser? Hay refrescos y pipas.', v: { ...w, nombre: 'En el ambigú', quieta: 'neutra', f: { ...w.f, edad: 1.4, ropa: [...w.f.ropa.filter((r) => !/chaqueta|manton|delantal|rebeca/.test(r[0])), ['delantal', 0xF3EFE4]] } } }; if (amistoso) return [bar];
  const L = [bar], pone = (k, i, x, y, z, a, callado, f, mas = {}) => { const n = N0 + 72 + i, v = vecino(n); L.push({ k, n, x, y, z, a, callado, v: { ...v, nombre: 'Aficionado', quieta: 'neutra', ...mas, f: { ...v.f, ...f } } }); return L[L.length - 1]; };
  if (nivel > 1) pone('pcc', 1, 17.0, 0.1, 3.2, PI / 2, 'un refresco y vuelvo a la grada.', {}, {});
  if (nivel > 2) for (const e of [0, 1]) { const E = EQUIPOS[e], c = E.camiseta[0], s = e ? 1 : -1; pone(`pce${e}`, 2 + e, s * 1.9, 0.12, -4.35, 0, '¡subid la presión!', { ...mozo(N0 + 90 + e), edad: 1.6, ropa: [['jersey_m', e ? 0x0A5C30 : 0x7E1A22], ['vaquero_m', 0x26262C], ['zapatilla', 0xF1EEE6]] }, { nombre: `Entrenador del ${E.nombre}`, quieta: 'jarras' });
    if (nivel > 3) for (const i of [1, 3]) Object.assign(pone(`pcs${e}${i}`, 10 + e * 5 + i, s * 3.1 + (i - 2) * 0.56, 0.02, -5.22, 0, 'esperando mi momento.', { ...mozo(N0 + 95 + e * 5 + i), ropa: [['medias', E.medias], ['calzon', E.calzon, null, 'calzon'], ['camiseta_m', 0xE8902E], ['zapatilla', 0x1C1C20]] }, { nombre: `Suplente del ${E.nombre}` }), { sienta: 1, alto: 0.46 }); }
  return L;
}
