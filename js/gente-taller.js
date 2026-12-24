// El taller de los personajes: lee los datos, encarga los cuerpos al obrero (js/gente-obrero.js) y entrega figuras listas para la escena.
// Lo comparten el pueblo, la casa y el editor.
import { cargaAndares } from './gente-andares.js';
import { crearFigura, crearLaminas, crearMaterial } from './gente-dibujo.js';

const BASE = new URL('../gente/', import.meta.url).href;
let obrero = null, sinObrero = false, num = 0, sueno = 0; const espera = new Map();

// Si el navegador no admite obreros con módulos, se hace aquí mismo
async function aqui(ficha) { const [c, f] = await Promise.all([import('./gente-cuerpo.js'), import('./gente-fichas.js')]); await c.cargaCuerpos(BASE + 'cuerpos.bin'); return f.arma(ficha); }
function abre() {
  if (obrero || sinObrero) return;
  try {
    obrero = new Worker(new URL('./gente-obrero.js', import.meta.url), { type: 'module' });
    obrero.onmessage = ({ data: { n, g, mal } }) => { const q = espera.get(n); espera.delete(n); if (!q) return; if (mal) q.no(new Error(mal)); else q.si(g); };
    obrero.onerror = (e) => { if (e && e.preventDefault) e.preventDefault(); sinObrero = true; if (obrero) obrero.terminate(); obrero = null; for (const q of espera.values()) aqui(q.ficha).then(q.si, q.no); espera.clear(); };
  } catch (e) { sinObrero = true; obrero = null; }
}
// La malla de un personaje. Al rato de no pedir ninguna, se suelta la memoria del obrero
export function malla(ficha) {
  abre(); if (!obrero) return aqui(ficha);
  clearTimeout(sueno); sueno = setTimeout(() => { if (obrero && !espera.size) { obrero.terminate(); obrero = null; } }, 90000);
  return new Promise((si, no) => { const n = ++num; espera.set(n, { si, no, ficha }); obrero.postMessage({ n, ficha, url: BASE + 'cuerpos.bin' }); });
}

let lam = null, tam = '', usa = null, olvido = 0; const mats = new Map();
// nivel: el de js/calidad.js · donde: quién lo usa. Cada sitio tiene su propio lienzo, y las láminas hay que subirlas a cada uno
export const finura = (nivel) => (nivel >= 5 ? 2 : nivel >= 3 ? 1 : 0);
export function crearTaller({ nivel = 3, donde = 'pueblo' } = {}) {
  clearTimeout(olvido); const t = [[2, 2, 2], [1, 2, 4], [1, 1, 8]][finura(nivel)];
  if (!lam || tam !== t.join()) { if (lam) lam.dispose(); lam = crearLaminas(BASE, { piel: t[0], tela: t[1], finas: t[2] }); tam = t.join(); mats.clear(); } else if (usa !== donde) lam.entera(); usa = donde;
  const L = lam;
  return {
    finura: finura(nivel),
    // Con luces de verdad (fino) solo donde sobra fuerza; bordes del pelo suaves en todos los que tengan suavizado
    material(fino, suave = true) { const k = `${fino ? 1 : 0}${suave ? 1 : 0}`; if (!mats.has(k)) mats.set(k, crearMaterial(L, { fino, suave })); return mats.get(k); },
    // El de la casa, con sus lámparas. clave: otro nombre, si es el de otro sitio con otra luz
    deCasa(luz, clave = 'casa') { if (!mats.has(clave)) mats.set(clave, crearMaterial(L, { fino: true, suave: true, casa: luz })); return mats.get(clave); },
    alCambiar(f) { L.alCambiar = f; },
    // Al salir: se suelta la gráfica y, si no se vuelve en un par de minutos, también lo leído
    deja() { if (L !== lam || usa !== donde) return; for (const m of mats.values()) m.dispose(); mats.clear(); L.duerme(); clearTimeout(olvido); olvido = setTimeout(() => { if (lam === L) { lam = null; tam = ''; usa = null; } }, 120000); },
    listo: () => cargaAndares(BASE + 'andares.bin'),
    // Una figura vestida, con todas sus láminas ya leídas
    async figura(ficha, mat) { const g = await malla(ficha); await Promise.all([L.trae(g), cargaAndares(BASE + 'andares.bin')]); return { fig: crearFigura(g, mat), g }; },
  };
}
