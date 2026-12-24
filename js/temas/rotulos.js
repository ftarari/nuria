// Los letreros del campo de fútbol: la entrada, el ambigú, la taquilla, los vestuarios y las vallas, que anuncian lo que hay en el pueblo.
// Todos van en un solo lienzo y en una sola malla.
import * as THREE from '../lib/three.min.js';
import { byId } from '../pueblo-datos.js';
import { letras } from '../visitas/laminas.js';
import { FRENTE, PUERTA } from './estadio.js';

const PI = Math.PI, W = 512, H = 128, LISA = 'Figtree,system-ui,sans-serif', SERIF = 'Fraunces,Georgia,serif', css = (c) => '#' + c.toString(16).padStart(6, '0');
// Lo que puede anunciarse: [edificio, debajo del nombre, fondo, letra]
const ANUNCIOS = [['bar', 'Tapas y raciones', 0x7B3A30, 0xFBEFD2], ['almazara', 'Aceite de la sierra', 0xE3C44A, 0x24432C], ['cine', 'Sesión continua', 0x1D2A44, 0xF6D27A], ['tienda', 'Ultramarinos finos', 0xF7F1E2, 0x8E2F3B], ['bodega', 'Vinos de la tierra', 0x5A1F33, 0xF3E4C8], ['farmacia', 'Siempre de guardia', 0xFFFFFF, 0x0B7A3E], ['horno', 'Pan de leña', 0xD9A845, 0x4A2C17], ['teatro', 'Ópera y zarzuela', 0x6E1F33, 0xF6E7C1], ['ferreteria', 'Todo para la casa', 0x24507F, 0xFFFFFF], ['churreria', 'Churros con chocolate', 0xF3E9D2, 0xA8322B], ['restaurante', 'Cocina de siempre', 0x2F5E46, 0xF7EBCB], ['museo', 'Los grandes maestros', 0xEFE8DA, 0x2A3A52], ['hotel', 'Habitaciones con vistas', 0x33384A, 0xF1DFB2], ['libreria', 'Libros y papelería', 0xE9DDC2, 0x2F5C7A], ['peluqueria', 'Señoras y caballeros', 0xF4D9DE, 0x7A2B4A], ['ropa', 'Modas', 0x1F5A6E, 0xFFFFFF], ['quiosco', 'Helados y prensa', 0x5FA08A, 0xFFFFFF], ['caja', 'Tus ahorros, en el pueblo', 0x0D4A36, 0xE9D9A6]];
const CUANTOS = 9;

// r: el campo · recs: los edificios del pueblo · antes: los que hay puestos. Si dicen lo mismo, los devuelve
export function crearRotulos(r, recs, antes = null) {
  const de = new Map(); for (const q of recs) if (!de.has(q.o.b) || q.o.n) de.set(q.o.b, q.o.n || (byId[q.o.b] && byId[q.o.b].nom)); // primero, los que están construidos
  const L = [...ANUNCIOS].sort((a, b) => de.has(b[0]) - de.has(a[0])).slice(0, CUANTOS).map(([b, ...q]) => [de.get(b) || byId[b].nom || byId[b].name, ...q]), nombre = r.o.n || byId.futbol.nom, clave = JSON.stringify([nombre, L]); if (antes && antes.clave === clave) return antes;
  const c = document.createElement('canvas'); c.width = W * 2; c.height = H * 8; const g = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const celda = (i, f) => { g.save(); g.translate((i % 2) * W, (i >> 1) * H); g.beginPath(); g.rect(0, 0, W, H); g.clip(); f(g); g.restore(); }, fondo = (a, filo = 0) => { g.fillStyle = css(a); g.fillRect(0, 0, W, H); if (filo) { g.strokeStyle = css(filo); g.lineWidth = 5; g.strokeRect(9, 9, W - 18, H - 18); } };
  const pinta = () => {
    celda(0, () => { fondo(0xFBF7EC, 0x0D6E48); letras(g, 'ESTADIO MUNICIPAL', W / 2, 36, 27, 0x3A3A3A, { fuente: LISA, peso: 700, ancho: W - 60 }); letras(g, nombre.toUpperCase(), W / 2, 84, 52, 0x0D6E48, { fuente: SERIF, peso: 700, ancho: W - 60 }); });
    [['AMBIGÚ', 0x0D6E48, 0xFFFFFF], ['TAQUILLA', 0x0D6E48, 0xFFFFFF], ['LOCAL', 0xB3202A, 0xFFFFFF], ['VISITANTE', 0x0B7A3E, 0xFFFFFF]].forEach(([s, a, l], i) => celda(i + 1, () => { fondo(a, 0xF3E9D2); letras(g, s, W / 2, 68, 74, l, { fuente: LISA, peso: 800, ancho: W - 60 }); }));
    [['¡VAMOS, GUADALCANAL!', 0xB3202A, 0xFFFFFF], ['¡BIENVENIDO, BETIS!', 0x0B7A3E, 0xFFFFFF]].forEach(([s, a, l], i) => celda(i + 5, () => { fondo(a); g.fillStyle = 'rgba(255,255,255,.92)'; g.fillRect(0, 0, W, 12); g.fillRect(0, H - 12, W, 12); letras(g, s, W / 2, 68, 50, l, { fuente: LISA, peso: 800, ancho: W - 36 }); }));
    L.forEach(([n, s, a, l], i) => celda(i + 7, () => { fondo(a); letras(g, n, W / 2, 50, 60, l, { fuente: i % 2 ? LISA : SERIF, peso: 800, ancho: W - 44 }); letras(g, s, W / 2, 101, 29, l, { fuente: LISA, peso: 600, ancho: W - 44 }); })); t.needsUpdate = true;
  };
  pinta(); if (document.fonts && document.fonts.load) Promise.all([document.fonts.load(`700 40px Fraunces`), document.fonts.load(`700 40px Figtree`)]).then(pinta).catch(() => {});
  const P = [], T = [], N = [], I = []; const pon = (i, w, x, y, z, a) => { const h = w / 4, s = Math.sin(a), k = Math.cos(a), n = P.length / 3, u0 = (i % 2) / 2, v1 = 1 - (i >> 1) / 8, e = 0.004; for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(x + (p * w * k) / 2, y + (q * h) / 2, z - (p * w * s) / 2); N.push(s, 0, k); T.push(p < 0 ? u0 + e : u0 + 0.5 - e, q < 0 ? v1 - 0.125 + e : v1 - e); } I.push(n, n + 1, n + 2, n, n + 2, n + 3); };
  pon(0, 3.1, PUERTA[0], 3.41, 12.11, 0); pon(0, 3.1, PUERTA[0], 3.41, 11.89, PI); pon(1, 2.4, 17.44, 3.08, 4.1, -PI / 2); pon(2, 1.2, 18.82, 1.99, 12.07, 0); pon(3, 0.92, -17.47, 2.38, 0, PI / 2); pon(4, 0.92, -17.47, 2.38, 4, PI / 2);
  pon(5, 2.9, 0, 0.52, FRENTE + 0.02, 0); for (const s of [-1, 1]) for (const i of [0, 1]) pon(s < 0 ? 5 : 6, 2.6, s * (10.3 + i * 2.8), 0.5, FRENTE + 0.02, 0);
  for (let i = 0; i < 8; i++) pon(7 + ((i * 4) % CUANTOS), 3.62, 12.67 - i * 3.62, 0.57, 11.58, PI); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) pon(7 + ((i * 2 + (s > 0 ? 3 : 0)) % CUANTOS), 3.62, s * 15.98, 0.57, 0.6 + i * 3.7, -s * PI / 2);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); geo.setIndex(I); const m = new THREE.MeshBasicMaterial({ map: t }), malla = new THREE.Mesh(geo, m);
  return { clave, malla, luz(lamp) { m.color.setScalar(lamp > 0.8 ? 0.6 : lamp > 0.3 ? 0.78 : 0.96); }, suelta() { geo.dispose(); m.dispose(); t.dispose(); } };
}
