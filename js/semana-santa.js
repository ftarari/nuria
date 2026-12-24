// La Semana Santa de Guadalcanal: cuándo cae, qué hermandad sale cada día y cómo viste. Aquí no se dibuja nada: los pasos están
// en js/pueblo-pasos.js y la procesión, en js/pueblo-semana.js.
const DIA = 86400000;
// Domingo de Resurrección del año a (el cálculo del calendario gregoriano)
export function pascua(a) {
  const g = a % 19, c = Math.floor(a / 100), h = (c - Math.floor(c / 4) - Math.floor((8 * c + 13) / 25) + 19 * g + 15) % 30, i = h - Math.floor(h / 28) * (1 - Math.floor(29 / (h + 1)) * Math.floor((21 - g) / 11));
  const j = (a + Math.floor(a / 4) + i + 2 - c + Math.floor(c / 4)) % 7, l = i - j, m = 3 + Math.floor((l + 40) / 44); return new Date(a, m - 1, l + 28 - 31 * Math.floor(m / 4));
}

const BLANCO = 0xF3F0E8, NEGRO = 0x18171B, ESPARTO = 0xC2A56C, CERA = 0xF1E4C4, VERDE = 0x1F6B42, MORADO = 0x4B2573, ROJO = 0xA3182A, DORADO = 0xD9B95A;
// paso: cuál va (js/pueblo-pasos.js) · tunica, capirote, capa, cinto: el hábito de los nazarenos · cirio: de qué color, o palma ·
// traje: van sin túnica · luto: mantillas entre el público · hora: a la que salen en Guadalcanal, según la revista de las hermandades de 2025
export const HERMANDADES = [
  { id: 'borriquita', dia: 'Domingo de Ramos', nombre: 'La Borriquita', hora: 'las doce de la mañana', que: 'Sale la Borriquita, con palmas y ramas de olivo.', tramos: [{ paso: 'borriquita', tunica: BLANCO, capirote: 0x1F7396, cinto: 0x1F7396, palma: true }] },
  { id: 'costalero', dia: 'Miércoles Santo', nombre: 'El Costalero', hora: 'las ocho de la tarde', que: 'Salen el Cristo de la Humildad y Paciencia, sentado en la peña, y la Virgen de la Paz.', tramos: [{ paso: 'pena', tunica: BLANCO, capirote: 0x173F2E, cinto: 0x173F2E, cirio: CERA }, { paso: 'paz', tunica: BLANCO, capirote: 0x173F2E, cinto: 0x173F2E, cirio: CERA }] },
  { id: 'verdes', dia: 'Jueves Santo', nombre: 'Los Verdes', luto: true, hora: 'las siete de la tarde', que: 'Salen los Verdes, la Vera Cruz: Jesús amarrado a la columna y la Virgen de la Cruz.', tramos: [{ paso: 'columna', tunica: ROJO, capirote: ROJO, cinto: VERDE, cirio: 0x2E7A4C }, { paso: 'cruz', tunica: NEGRO, capirote: NEGRO, capa: VERDE, cinto: VERDE, cirio: 0x2E7A4C }] },
  { id: 'morados', dia: 'Madrugada del Viernes Santo', nombre: 'Los Morados', luto: true, hora: 'las cinco de la mañana', que: 'Salen los Morados: Jesús Nazareno con el Cirineo y la Virgen de la Amargura con San Juan.', tramos: [{ paso: 'nazareno', tunica: MORADO, capirote: MORADO, cinto: DORADO, cirio: 0x6A3C96 }, { paso: 'amargura', tunica: BLANCO, capirote: MORADO, capa: MORADO, cinto: DORADO, cirio: 0x6A3C96 }] },
  { id: 'negros', dia: 'Viernes Santo', nombre: 'Los Negros', luto: true, hora: 'las ocho de la tarde', que: 'Salen los Negros: el Santo Entierro y la Soledad.', tramos: [{ paso: 'sepulcro', tunica: NEGRO, capirote: NEGRO, cinto: 0xA3202B, cirio: 0xA62A30 }, { paso: 'soledad', tunica: NEGRO, capirote: NEGRO, cinto: 0xA3202B, cirio: 0xA62A30 }] },
  { id: 'blancos', dia: 'Sábado Santo', nombre: 'Los Blancos', hora: 'las seis de la tarde', que: 'Salen los Blancos: el Cristo de las Aguas y la Virgen de los Dolores con San Juan.', tramos: [{ paso: 'aguas', tunica: BLANCO, capirote: BLANCO, capa: ROJO, cinto: ESPARTO, cirio: CERA }, { paso: 'dolores', tunica: BLANCO, capirote: ROJO, cinto: ROJO, cirio: CERA }] },
  { id: 'resucitado', dia: 'Domingo de Resurrección', nombre: 'El Resucitado', hora: 'las doce y media', que: 'Sale el Resucitado, y quienes lo acompañan van sin túnica.', tramos: [{ paso: 'resucitado', traje: true, cirio: CERA }] },
];
export const hermandad = (id) => HERMANDADES.find((h) => h.id === id);

// Qué hay ese día: { id, sale }. El lunes y el martes no sale ninguna: se ven montados los pasos del miércoles. En el pueblo, cada
// hermandad está en la calle todo su día, para que se pueda ver a cualquier hora. El viernes hay dos: los Morados desde las cinco de
// la mañana (hasta entonces es aún la noche del jueves) y los Negros desde las dos de la tarde
export function deEseDia(fecha) {
  const d = Math.round((Date.UTC(fecha.getFullYear(), fecha.getMonth(), fecha.getDate()) - Date.UTC(fecha.getFullYear(), pascua(fecha.getFullYear()).getMonth(), pascua(fecha.getFullYear()).getDate())) / DIA);
  if (d < -7 || d > 0) return null; const id = d === -7 ? 'borriquita' : d <= -4 ? 'costalero' : d === -3 ? 'verdes' : d === -2 ? (fecha.getHours() < 5 ? 'verdes' : fecha.getHours() < 14 ? 'morados' : 'negros') : d === -1 ? 'blancos' : 'resucitado'; return { id, sale: d !== -6 && d !== -5 };
}
// Fuera de sus fechas, una distinta cada día de la semana, la suya si la tiene
export const porSemana = (fecha) => ['borriquita', 'resucitado', 'morados', 'costalero', 'verdes', 'negros', 'blancos'][fecha.getDay()];
