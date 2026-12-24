// A qué suena cada edificio por dentro. Al entrar, la calle se queda fuera, casi apagada, y suena lo del sitio con el eco de su sala.
// Aquí solo se decide qué y cuánto; el sonido lo hace js/ambiente.js y las grabaciones están en js/ambiente-sitios-lista.js.
//
// Una ficha:
//   calle    [volumen, hercios] de lo que se cuela de fuera: a más hercios, menos apagado
//   eco      [segundos, cuánto] de la sala
//   fondos   { sonido: volumen } que suenan sin parar. Los de gente bajan si hay poca
//   sueltos  [[sonidos], volumen, veces por minuto, de dónde]: a ratos y al azar. Lo primero de la lista, además, al poco de entrar
//            de dónde: 'atiende', de quien atiende; 'gente', de alguno de los que hay; nada, de cualquier sitio
//   entra    lo que suena al pasar la puerta (la campanilla de las tiendas)
//   habla    si se oye charlar a quienes están juntos
//   calla    aquí no se oye hablar a nadie, ni siquiera a los de la calle: las iglesias, las capillas y las ermitas
//   campana  cuánto se oye desde dentro la campana del pueblo
const GENTE = new Set(['bar', 'cubiertos', 'abastos', 'bullicio', 'caja', 'ventanilla', 'aula', 'piscina']);

const TIENDA = { calle: [0.13, 850], eco: [0.45, 0.22], fondos: { aire: 0.34 }, entra: 'campanilla', habla: true };
const tienda = (sueltos, mas = {}) => ({ ...TIENDA, sueltos, ...mas });
const COBRA = [['registradora'], 0.34, 0.7, 'atiende'], SUELTO = [['monedas'], 0.3, 1, 'atiende'], TAZAS = ['tazas1', 'tazas2', 'tazas3'], ORGANO = [['organo1', 'organo2'], 0.36, 1.6];
const TEMPLO = { calle: [0.06, 480], eco: [3, 0.95], fondos: { aire: 0.12 }, sueltos: [ORGANO, [['madera1', 'madera2'], 0.22, 0.9, 'gente'], [['puerta'], 0.3, 0.3]], habla: false, calla: true, campana: 0.5 };
const CAPILLA = { calle: [0.14, 800], eco: [1.5, 0.7], fondos: { aire: 0.16 }, sueltos: [[['madera1', 'madera2'], 0.22, 0.9, 'gente'], [['puerta'], 0.2, 0.25]], habla: false, calla: true, campana: 0.55 };
const OFICINA = { calle: [0.12, 800], eco: [0.7, 0.3], fondos: { ventanilla: 0.4, aire: 0.2 }, sueltos: [[['hojas1', 'hojas2'], 0.26, 1.4, 'atiende'], [['telefono'], 0.26, 0.5, 'atiende']], habla: true };
const DESPACHO = { calle: [0.12, 800], eco: [0.6, 0.25], fondos: { aire: 0.28, tictac: 0.3 }, sueltos: [[['hojas1', 'hojas2'], 0.26, 1.4, 'gente'], [['telefono'], 0.24, 0.4]], habla: true };
const COMEDOR = { calle: [0.12, 850], eco: [0.5, 0.25], fondos: { cubiertos: 0.62, bar: 0.24 }, sueltos: [[['brindis'], 0.28, 1, 'gente'], [TAZAS, 0.24, 2.5, 'gente']], habla: true };
const CAFE = { calle: [0.13, 850], eco: [0.45, 0.22], fondos: { cubiertos: 0.42, aire: 0.2 }, sueltos: [[['cafetera'], 0.26, 0.9, 'atiende'], [TAZAS, 0.28, 4, 'gente'], SUELTO], habla: true };
const VESTIBULO = { calle: [0.1, 700], eco: [1, 0.4], fondos: { bullicio: 0.55, aire: 0.3 }, sueltos: [SUELTO, [['puerta'], 0.3, 0.6]], habla: true };
const FUNCION = { calle: [0.4, 500], eco: [1.2, 0.3], fondos: {}, sueltos: [], habla: false }; // en la sala del cine o del teatro solo se oye lo que echan

export const FICHAS = {
  // De rezar y de callar
  iglesia: TEMPLO, gotica: TEMPLO, barroca: TEMPLO, mudejar: { ...TEMPLO, eco: [2.3, 0.85], salas: { torre: { ...CAPILLA, campana: 0.9 } } },
  convento: { ...TEMPLO, eco: [2.2, 0.85], sueltos: [[['coro2', 'coro1'], 0.24, 0.6], ...TEMPLO.sueltos.slice(1)], salas: { torno: { ...CAPILLA, eco: [0.8, 0.4] }, locutorio: { ...CAPILLA, eco: [0.8, 0.4] } } },
  ermita: CAPILLA, guaditoca: { ...CAPILLA, calle: [0.16, 1000] }, cementerio: CAPILLA,
  hermandad: { ...CAPILLA, eco: [0.8, 0.35], fondos: { aire: 0.32, tictac: 0.2 }, habla: true, calla: false },
  museo: { calle: [0.05, 480], eco: [1.9, 0.7], fondos: { sala: 0.34, aire: 0.3 }, sueltos: [[['puerta'], 0.2, 0.3], [['tos'], 0.2, 0.3, 'gente'], [['madera1'], 0.18, 0.4, 'gente']], habla: false },
  biblioteca: { calle: [0.06, 550], eco: [0.9, 0.35], fondos: { sala: 0.38, aire: 0.18 }, sueltos: [[['hojas1', 'hojas2'], 0.32, 3, 'gente'], [['tos'], 0.2, 0.3, 'gente'], [['madera2'], 0.18, 0.7, 'gente']], habla: false },
  // De comer y de pasar el rato
  bar: { calle: [0.15, 900], eco: [0.45, 0.22], fondos: { bar: 0.8, cubiertos: 0.2 }, sueltos: [[['cafetera'], 0.3, 1.1, 'atiende'], [TAZAS, 0.3, 4, 'gente'], [['brindis'], 0.3, 0.9, 'gente'], [['domino1', 'domino2'], 0.26, 0.8, 'gente'], SUELTO], habla: true },
  restaurante: COMEDOR, confiteria: { ...CAFE, entra: 'campanilla' },
  churreria: { ...CAFE, fondos: { freir: 0.5, bar: 0.45 } },
  casino: { calle: [0.1, 700], eco: [0.8, 0.35], fondos: { bar: 0.3, tictac: 0.2 }, sueltos: [[['domino1', 'domino2'], 0.32, 2.4, 'gente'], [['naipes1', 'naipes2'], 0.3, 1.8, 'gente'], [TAZAS, 0.24, 2, 'gente'], [['hojas1'], 0.24, 0.8, 'gente'], [['tos'], 0.2, 0.25, 'gente']], habla: true },
  // La música la pone js/piano/sala.js: aquí, solo la barra y las copas, muy por debajo
  pianobar: { calle: [0.06, 550], eco: [0.6, 0.28], fondos: { bar: 0.26 }, sueltos: [[['brindis'], 0.24, 1.1, 'gente'], [TAZAS, 0.18, 1.6, 'gente']], habla: true },
  pena: { calle: [0.14, 900], eco: [0.5, 0.25], fondos: { bullicio: 0.6, bar: 0.2 }, sueltos: [[['brindis'], 0.32, 1.4, 'gente'], [TAZAS, 0.26, 2.5, 'gente'], [['domino1', 'domino2'], 0.26, 1, 'gente']], habla: true },
  caseta: { calle: [0.35, 2600], eco: [0.3, 0.12], fondos: { bullicio: 0.62 }, sueltos: [[['brindis'], 0.32, 1.6, 'gente'], [TAZAS, 0.24, 1.5, 'gente']], habla: true },
  // De comprar
  abastos: { calle: [0.16, 950], eco: [1.3, 0.45], fondos: { abastos: 0.95 }, sueltos: [[['monedas'], 0.3, 1.5, 'atiende'], [['registradora'], 0.3, 0.8, 'atiende']], habla: true },
  mercado: { calle: [0.25, 1600], eco: [0.9, 0.3], fondos: { abastos: 0.9 }, sueltos: [[['monedas'], 0.3, 1.8, 'atiende']], habla: true },
  super: { calle: [0.08, 650], eco: [0.7, 0.25], fondos: { caja: 0.75, motor: 0.3 }, sueltos: [[['registradora'], 0.3, 1.5, 'atiende'], SUELTO], habla: true },
  tienda: tienda([COBRA, SUELTO], { fondos: { aire: 0.26, motor: 0.3 } }), farmacia: tienda([COBRA, [['hojas2'], 0.22, 0.8, 'atiende']]),
  ropa: tienda([[['tijeras1', 'tijeras2'], 0.26, 0.8, 'atiende'], COBRA]), estanco: tienda([SUELTO, [['hojas2'], 0.24, 0.9, 'atiende'], [['registradora'], 0.3, 0.4, 'atiende']]),
  ferreteria: tienda([[['llaves'], 0.3, 1.4, 'atiende'], COBRA, [['madera2'], 0.2, 0.5]]), libreria: tienda([[['hojas1', 'hojas2'], 0.32, 2.6, 'gente'], COBRA]),
  merceria: tienda([[['coser1', 'coser2'], 0.32, 1.8, 'atiende'], [['tijeras1', 'tijeras2'], 0.28, 1.4, 'atiende'], SUELTO]), horno: tienda([SUELTO, COBRA], { fondos: { motor: 0.55, aire: 0.2 } }),
  azulejos: tienda([[['tazas3', 'tazas2'], 0.2, 1.6, 'atiende'], [['madera2'], 0.2, 0.6]]), peluqueria: { ...TIENDA, entra: null, sueltos: [[['tijeras1', 'tijeras2'], 0.36, 8, 'atiende'], [['secador'], 0.34, 1.1, 'atiende']] },
  gasolinera: { ...TIENDA, calle: [0.22, 1300], entra: null, fondos: { motor: 0.45, aire: 0.2 }, sueltos: [COBRA, SUELTO] },
  // De hacer gestiones
  correos: OFICINA, caja: { ...OFICINA, sueltos: [[['monedas'], 0.28, 1.2, 'atiende'], ...OFICINA.sueltos] },
  ayuntamiento: { ...OFICINA, eco: [1.2, 0.45], fondos: { aire: 0.32, tictac: 0.12 }, sueltos: [[['escribir1', 'escribir2'], 0.26, 1.8, 'atiende'], ...OFICINA.sueltos, [['puerta'], 0.24, 0.4]], salas: { plenos: { ...DESPACHO, eco: [1.4, 0.5], sueltos: [[['madera1'], 0.2, 0.8, 'gente'], [['tos'], 0.2, 0.3, 'gente']] }, alcaldia: DESPACHO } },
  cuartel: { ...OFICINA, fondos: { aire: 0.32 }, sueltos: [[['escribir1', 'escribir2'], 0.28, 2, 'atiende'], [['telefono'], 0.26, 0.6, 'atiende'], [['llaves'], 0.24, 0.6]], salas: { despacho: DESPACHO, calabozo: { calle: [0.05, 450], eco: [1.2, 0.6], fondos: { aire: 0.3 }, sueltos: [[['llaves'], 0.26, 0.8], [['puerta'], 0.26, 0.4]], habla: false } } },
  salud: { ...OFICINA, sueltos: [[['tos'], 0.26, 0.9, 'gente'], ...OFICINA.sueltos, [['puerta'], 0.2, 0.5]], salas: { consulta: { ...DESPACHO, fondos: { aire: 0.32, ventanilla: 0.08 } }, curas: { ...DESPACHO, fondos: { aire: 0.32, ventanilla: 0.08 } }, rehab: { ...DESPACHO, fondos: { aire: 0.32, ventanilla: 0.08 } } } },
  bomberos: { calle: [0.3, 1900], eco: [1.2, 0.5], fondos: { aire: 0.34 }, sueltos: [[['llaves'], 0.26, 1.1], [['telefono'], 0.24, 0.35], [['puerta'], 0.24, 0.4]], habla: true },
  estacion: { calle: [0.22, 1400], eco: [1.4, 0.5], fondos: { anden: 0.6 }, sueltos: [[['tren'], 0.55, 0.7], [['puerta'], 0.24, 0.5], [['telefono'], 0.2, 0.25]], habla: true, salas: { cantina: { ...CAFE, fondos: { bar: 0.5, anden: 0.16 }, sueltos: [...CAFE.sueltos, [['tren'], 0.22, 0.4]] } } },
  // De aprender y de vivir
  colegio: { calle: [0.2, 1100], eco: [1.1, 0.4], fondos: { aula: 0.24, aire: 0.2 }, sueltos: [[['puerta'], 0.24, 0.8]], habla: true, salas: { aula: { calle: [0.16, 1000], eco: [0.6, 0.25], fondos: { aula: 0.4 }, sueltos: [[['tiza1', 'tiza2'], 0.34, 2.6, 'atiende'], [['hojas2'], 0.24, 1, 'gente']], habla: false }, peques: { calle: [0.16, 1000], eco: [0.6, 0.25], fondos: { aula: 0.66 }, sueltos: [], habla: false } } },
  escuela: { calle: [0.18, 1000], eco: [0.7, 0.3], fondos: { aula: 0.5 }, sueltos: [[['tiza1', 'tiza2'], 0.34, 2.6, 'atiende'], [['hojas2'], 0.24, 1, 'gente']], habla: false },
  residencia: { ...DESPACHO, sueltos: [[['naipes1', 'naipes2'], 0.26, 0.9, 'gente'], [['domino1', 'domino2'], 0.26, 0.9, 'gente'], [['tos'], 0.2, 0.4, 'gente']], salas: { comedor: { ...COMEDOR, fondos: { cubiertos: 0.45 } }, taller: { ...DESPACHO, fondos: { aire: 0.3 }, sueltos: [[['coser1', 'coser2'], 0.3, 1.6, 'gente'], [['tijeras1'], 0.24, 0.8, 'gente']] }, alcoba: { ...DESPACHO, sueltos: [] } } },
  hotel: { ...DESPACHO, eco: [0.8, 0.3], sueltos: [[['llaves'], 0.28, 0.9, 'atiende'], [['telefono'], 0.26, 0.6, 'atiende'], [['puerta'], 0.2, 0.4]], salas: { cafe: CAFE, cuarto: { ...DESPACHO, calle: [0.25, 1300], sueltos: [] } } },
  musica: { calle: [0.1, 700], eco: [1.2, 0.55], fondos: { aire: 0.26 }, sueltos: [[['coro1', 'coro2'], 0.5, 2, 'gente'], [['afinan'], 0.3, 0.8, 'gente'], [['hojas2'], 0.24, 0.8, 'gente']], habla: false },
  // De trabajar y de asomarse
  almazara: { calle: [0.1, 800], eco: [1, 0.35], fondos: { maquinas: 0.62, motor: 0.4 }, sueltos: [[['puerta'], 0.24, 0.4]], habla: true },
  bodega: { calle: [0.05, 420], eco: [1.8, 0.75], fondos: { goteo: 0.4, aire: 0.22 }, sueltos: [[['madera1', 'madera2'], 0.26, 1], [['brindis'], 0.2, 0.3, 'gente']], habla: true },
  torre: { calle: [0.3, 2200], eco: [1.5, 0.6], fondos: { tictac: 0.5 }, sueltos: [[['madera1', 'madera2'], 0.24, 0.9]], habla: false, campana: 1 },
  castillo: { calle: [0.18, 1200], eco: [2, 0.75], fondos: { aire: 0.3, goteo: 0.12 }, sueltos: [[['puerta'], 0.24, 0.35]], habla: true, salas: { guarda: { ...DESPACHO, sueltos: [[['llaves'], 0.26, 0.7, 'gente']] } } },
  piscina: { calle: [0.25, 1300], eco: [1.1, 0.6], fondos: { piscina: 0.24, goteo: 0.16 }, sueltos: [[['chapuzon'], 0.2, 1.6]], habla: true, fuera: { fondos: { piscina: 0.75 }, sueltos: [[['chapuzon'], 0.34, 2.4]] } },
  // De ver
  cine: { ...VESTIBULO, salas: { sala: FUNCION } }, teatro: { ...VESTIBULO, salas: { sala: FUNCION, escena: FUNCION } },
  futbol: { calle: [0.45, 3500], eco: [0.6, 0.12], fondos: {}, sueltos: [], habla: true },
  // Una casa a medida, y lo que no esté en la lista
  casa: { calle: [0.24, 1100], eco: [0.4, 0.2], fondos: { aire: 0.24 }, sueltos: [], habla: true },
};

const lim = (x, a, b) => Math.max(a, Math.min(b, x));
export const fichaDe = (s) => { const f = FICHAS[s.b] || FICHAS.casa; return (s.sala && f.salas && f.salas[s.sala]) || f; };

// s: dónde se está (sitio(), en js/visitas/visitas.js) · cuántos hay. Devuelve cómo tiene que sonar ahora mismo:
//   dentro: 1 en la sala, 0 en la calle; delante de la puerta abierta se oyen las dos cosas
//   calle: [volumen, hercios] · fondos · f: la ficha
export function interior(s, cuantos) {
  const f = fichaDe(s), k = lim(1 - s.puerta / 3.2, 0, 1) ** 2, n = cuantos ? lim(0.55 + cuantos * 0.07, 0.6, 1) : 0.45, F = {}, dentro = s.dentro ? 1 : f.fuera ? 0 : 0.4 * lim(1 - s.puerta / 4, 0, 1);
  const L = s.dentro || !f.fuera ? f.fondos : f.fuera.fondos, g = s.dentro ? 1 : f.fuera ? 1 / (1 + (s.puerta / 12) ** 2) : 1; for (const q in L) F[q] = L[q] * g * (GENTE.has(q) ? n : 1);
  return { f, fondos: F, dentro: f.fuera && !s.dentro ? 1 : dentro, calle: s.dentro ? [f.calle[0] + Math.max(0, 0.5 - f.calle[0]) * k, f.calle[1] + 3200 * k] : [1, 20000], sueltos: s.dentro ? f.sueltos : f.fuera ? f.fuera.sueltos : [] };
}
