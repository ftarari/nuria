// Los personajes que se crean en la app: qué se puede elegir, cómo se guardan y cómo se convierten en la ficha que dibuja js/gente-fichas.js.
// El primero de la lista es el de quien juega (yo: 1). Son de la app, no de un pueblo: viven en el que esté abierto.
import { get, set } from './store.js';
import { PELOS, ESTILOS, DIBUJOS } from './gente-fichas.js';
import { RASGOS } from './gente-cuerpo.js';
import { vecino } from './gente-vecinos.js';

export const TOPE = 30, LARGO = 24; // personajes como mucho y letras del nombre
const F = 1, H = 2, T = 3; // a quién le sirve cada cosa: mujeres y niñas, hombres y niños, todos

// ---------------- Cuerpo y cara ----------------
export const PIELES = [['Muy clara', [255, 251, 249]], ['Clara', [252, 240, 233]], ['Rosada', [250, 230, 219]], ['Trigueña', [240, 220, 206]], ['Dorada', [228, 203, 184]], ['Morena', [212, 184, 164]], ['Tostada', [172, 138, 114]], ['Oscura', [116, 88, 72]]];
export const OJOS = [['Castaños', '#5B3A22'], ['Miel', '#9A6A32'], ['Verdes', '#5F7A3C'], ['Verdeazules', '#3F7F7A'], ['Azules', '#4C7FB5'], ['Grises', '#7F8C94']];
export const CARAS = ['Natural', 'Redonda', 'Ovalada', 'Cuadrada', 'Triangular', 'Alargada'];
export const CEJAS = ['Finas', 'Pobladas', 'Rectas'];
// [clave, nombre, extremo de menos, extremo de más, a quién]. Los de un solo sentido empiezan en 0
export const CUERPO = [['edad', 'Edad'], ['alto', 'Estatura', 'Más baja', 'Más alta'], ['peso', 'Complexión', 'Delgada', 'Gruesa'], ['musculo', 'Fuerza', 'Suave', 'Fuerte'], ['pecho', 'Pecho', 'Menos', 'Más', F]];
export const CARA = {
  forma: ['Forma', [['frente', 'Frente', 'Corta', 'Alta'], ['pomulos', 'Pómulos', 'Suaves', 'Marcados'], ['mejillas', 'Mejillas', 'Hundidas', 'Llenas'], ['relleno', 'Contorno', 'Fino', 'Lleno'], ['menton', 'Barbilla', 'Corta', 'Larga'], ['mandibula', 'Mandíbula', 'Fina', 'Ancha'], ['papada', 'Papada', 'Sin', 'Con'], ['cabeza', 'Cabeza', 'Pequeña', 'Grande'], ['cuello', 'Cuello', 'Fino', 'Ancho']]],
  ojos: ['Ojos', [['ojos', 'Tamaño', 'Pequeños', 'Grandes'], ['separacion', 'Separación', 'Juntos', 'Separados'], ['inclina', 'Forma', 'Caídos', 'Rasgados'], ['parpado', 'Párpado', 'Ligero', 'Pesado'], ['ojeras', 'Ojeras', 'Sin', 'Con'], ['cejas', 'Altura de las cejas', 'Bajas', 'Altas'], ['arco', 'Curva de las cejas', 'Caídas', 'Arqueadas']]],
  nariz: ['Nariz', [['nariz', 'Tamaño', 'Pequeña', 'Grande'], ['aleta', 'Anchura', 'Fina', 'Ancha'], ['perfil', 'Perfil', 'Respingona', 'Aguileña'], ['punta', 'Punta', 'Recta', 'Caída']]],
  boca: ['Boca', [['boca', 'Tamaño', 'Pequeña', 'Grande'], ['labios', 'Labios', 'Finos', 'Gruesos'], ['sonrisa', 'Expresión', 'Seria', 'Sonriente']]],
  piel: ['Piel', [['arrugas', 'Arrugas', 'Sin', 'Con']]],
  orejas: ['Orejas', [['orejas', 'Tamaño', 'Normales', 'Grandes'], ['soplillo', 'Separación', 'Pegadas', 'Salidas']]],
};
export const soloMas = (k) => !!RASGOS[k] && !RASGOS[k][0]; // rasgos que solo van hacia un lado
export const edadTxt = (e, m) => (e < 0.35 ? (m ? 'Niña' : 'Niño') : e < 0.75 ? 'Adolescente' : e < 1.3 ? 'Joven' : e < 1.72 ? (m ? 'Madura' : 'Maduro') : 'Mayor');

// ---------------- Pelo ----------------
export const PEINADOS = [['larga', 'Larga', T], ['melena', 'Media melena', T], ['recta', 'Melena recta', F], ['coleta', 'Coleta', T], ['trenza', 'Trenza', F], ['mono', 'Moño', F], ['permanente', 'Rizada', T], ['pixie', 'Corto con flequillo', T], ['corto', 'Corto', T], ['raya', 'Con raya', T], ['cepillo', 'De punta', T], ['entradas', 'Con entradas', H], ['corona', 'Solo a los lados', H], ['rapado', 'Rapado', T], ['calvo', 'Sin pelo', T]];
const col = (a) => (a[0] << 16) | (a[1] << 8) | a[2];
export const TINTES = [['Negro', col(PELOS.negro)], ['Castaño oscuro', 0x352219], ['Castaño', col(PELOS.castano)], ['Castaño claro', col(PELOS.claro)], ['Rubio', col(PELOS.rubio)], ['Rubio claro', 0xD2B482], ['Cobrizo', col(PELOS.pelirrojo)], ['Caoba', 0x5E2320], ['Gris', col(PELOS.gris)], ['Blanco', col(PELOS.blanco)]];

// ---------------- Ropa ----------------
export const TELAS = [['Blanco', 0xF1EEE6], ['Crudo', 0xE7DCC4], ['Amarillo', 0xE8C44A], ['Mostaza', 0xC9A05A], ['Teja', 0xC8503C], ['Rojo', 0xB3202A], ['Granate', 0x7A2430], ['Rosa', 0xD9788A], ['Malva', 0x8C6A9E], ['Morado', 0x4A2A66], ['Celeste', 0x9FB4C8], ['Azul', 0x3E5C86], ['Marino', 0x2B3448], ['Turquesa', 0x3F8C8C], ['Verde Betis', 0x0B7A3E], ['Verde oscuro', 0x2F5E46], ['Oliva', 0x6B7048], ['Marrón', 0x5A3A22], ['Topo', 0x6E655A], ['Gris', 0x8A8C90], ['Marengo', 0x3E4148], ['Negro', 0x17171B]];
export const ESTAMPADOS = [['liso', 'Liso'], ['rayas', 'Rayas'], ['marinera', 'Marinera'], ['milrayas', 'Mil rayas'], ['vichy', 'Vichy'], ['lunares', 'Lunares'], ['flores', 'Flores'], ['lana', 'Cuadros']];
// Los sitios donde se pone algo. pide: siempre hay que llevar algo
export const SITIOS = {
  arriba: { n: 'Arriba', pide: 1 }, abajo: { n: 'Abajo', pide: 1 }, encima: { n: 'Encima' }, pies: { n: 'Calzado', pide: 1 },
  cabeza: { n: 'Cabeza' }, gafas: { n: 'Gafas' }, pendientes: { n: 'Pendientes' }, collar: { n: 'Collar' }, flor: { n: 'Flor' }, cuello: { n: 'Al cuello' }, cintura: { n: 'Cintura' },
};
export const DE_ROPA = ['arriba', 'abajo', 'encima', 'pies'], DE_ADORNO = ['cabeza', 'gafas', 'pendientes', 'collar', 'flor', 'cuello', 'cintura'];
// id: [sitio, nombre, a quién, piezas, colores de salida, opciones]
// piezas: lista, o una para cada uno {F, H}. Cada pieza: nombre, o [nombre, qué color (1, 2 o fijo), segundo color, 'd' = con el dibujo elegido, brillo]
// opciones: dos = nombre del segundo color aunque sea liso · dib = se le pueden poner dibujos · entero = ocupa también la parte de abajo · ata = sigue los colores de otra prenda
export const PRENDAS = {
  camiseta: ['arriba', 'Camiseta', T, { F: 'camiseta_f', H: 'camiseta_m' }, [0xB8433A, 0xF1EEE6], { dib: 1 }],
  tirantes: ['arriba', 'De tirantes', F, 'tirantes', [0xE8C44A, 0xF1EEE6], { dib: 1 }],
  blusa: ['arriba', 'Blusa', F, 'blusa_f', [0xF1EEE6, 0x7A2F3E], { dib: 1 }],
  blusa_corta: ['arriba', 'Blusa de manga corta', F, 'blusa_corta', [0xC8503C, 0xF1EEE6], { dib: 1 }],
  camisa: ['arriba', 'Camisa', T, 'camisa_m', [0xC9D6E2, 0x7C93AE], { dib: 1 }],
  remetida: ['arriba', 'Camisa remetida', H, 'remetida', [0xF1EEE6, 0x7C93AE], { dib: 1 }],
  jersey: ['arriba', 'Jersey', T, { F: 'jersey_f', H: 'jersey_m' }, [0x6B8FA8, 0xF1EEE6], { dib: 1 }],
  vestido_corto: ['arriba', 'Vestido corto', F, ['blusa_corta', 'falda_corta'], [0xD9788A, 0xF1EEE6], { dib: 1, entero: 1 }],
  vestido: ['arriba', 'Vestido', F, ['blusa_corta', 'falda_midi'], [0x3A4A6B, 0xF1EEE6], { dib: 1, entero: 1 }],
  vestido_largo: ['arriba', 'Vestido largo', F, ['blusa_corta', 'falda_larga'], [0xC8503C, 0xF4E6D0], { dib: 1, entero: 1 }],
  flamenca: ['arriba', 'De flamenca', F, 'traje_flamenca', [0xB3202A, 0xFFFFFF], { dib: 1, entero: 1, dibujo: 'lunares' }],
  tunica: ['arriba', 'Túnica de nazareno', T, 'tunica', [0x3C1F55], { entero: 1 }],

  vaqueros: ['abajo', 'Vaqueros', T, { F: 'vaquero_f', H: 'vaquero_m' }, [0x3E5C86], {}],
  pantalon: ['abajo', 'Pantalón de vestir', T, 'traje_pant', [0x4A4A52, 0x7A7A84], { dib: 1 }],
  corto: ['abajo', 'Pantalón corto', T, { F: 'corto_f', H: 'corto_m' }, [0x5E7A99], {}],
  peto: ['abajo', 'Peto', T, 'peto', [0x3F5878], {}],
  falda_corta: ['abajo', 'Falda corta', F, 'falda_corta', [0x7A2430, 0xF1EEE6], { dib: 1 }],
  falda_tubo: ['abajo', 'Falda de tubo', F, 'falda_tubo', [0x2B3448, 0xF1EEE6], { dib: 1 }],
  falda: ['abajo', 'Falda', F, 'falda_midi', [0x33384A, 0xF1EEE6], { dib: 1 }],
  falda_larga: ['abajo', 'Falda larga', F, 'falda_larga', [0x5A3A22, 0xF1EEE6], { dib: 1 }],

  rebeca: ['encima', 'Rebeca', T, 'rebeca', [0x7A2F3E], {}],
  chaleco: ['encima', 'Chaleco', T, 'chaleco', [0x5B5347, 0x3A342C], { dib: 1 }],
  cazadora: ['encima', 'Cazadora', T, 'chaqueta_m', [0x55604E], {}],
  americana: ['encima', 'Chaqueta y corbata', T, 'traje_chaq', [0x2B3448, 0x7A2430], { dos: 'Corbata' }],
  chaquetilla: ['encima', 'Chaquetilla corta', T, 'chaquetilla', [0x2E2A30, 0x7A2430], { dos: 'Corbata' }],
  manton: ['encima', 'Mantón', F, 'manton', [0x1C1A20, 0xC8402F], { dib: 1, dibujo: 'flores' }],
  capa: ['encima', 'Capa', T, 'capa', [0xEDE8DA], {}],

  zapato: ['pies', 'Zapatos de cordones', T, 'zapato', [0x4A3426], {}],
  mocasin: ['pies', 'Zapato plano', T, 'mocasin', [0x2A2220], {}],
  zapatilla: ['pies', 'Zapatillas', T, 'zapatilla', [0xEEEAE0], {}],

  gorra: ['cabeza', 'Gorra', T, 'gorra', [0x6A6258, 0x4A4038], { dib: 1, dibujo: 'lana' }],
  boina: ['cabeza', 'Boina', T, 'boina', [0x24242A], {}],
  sombrero: ['cabeza', 'Sombrero', T, 'fedora', [0x5A4A3A, 0x2A2018], { dos: 'Cinta' }],
  cordobes: ['cabeza', 'Cordobés', T, 'cordobes', [0x26221F, 0x121010], { dos: 'Cinta' }],
  panuelo: ['cabeza', 'Pañuelo', F, 'panuelo', [0x5B2F3A, 0xF1EEE6], { dib: 1 }],
  mantilla: ['cabeza', 'Mantilla y peineta', F, 'mantilla', [0x101014], {}],
  capirote: ['cabeza', 'Capirote', T, 'capirote', [0x3C1F55], {}],
  gafas: ['gafas', 'De pasta', T, [['gafas', 1, 0, 0, 0.55]], [0x1A1A1E], {}],
  redondas: ['gafas', 'Redondas', T, [['gafas_redondas', 1, 0, 0, 0.55]], [0x7A3A24], {}],
  sol: ['gafas', 'De sol', T, 'gafas_sol', [0x3A1F14], {}],
  aros: ['pendientes', 'Aros', T, [['aros', 1, 0, 0, 0.8]], [0xD9B45A], {}],
  perlas: ['pendientes', 'Perlas', T, [['perlas', 1, 0, 0, 0.7]], [0xF3EEE2], {}],
  collar: ['collar', 'Collar', F, [['collar', 1, 0, 0, 0.7]], [0xF3EEE2], {}],
  flor: ['flor', 'Flor en el pelo', F, 'flor', [0xD02A30], {}],
  bufanda: ['cuello', 'Bufanda', T, 'bufanda', [0x0B7A3E, 0xF6F6F2], { dib: 1, dibujo: 'rayas' }],
  faja: ['cintura', 'Faja', H, 'faja', [0x8E1F28], {}],
  delantal: ['cintura', 'Delantal', T, 'delantal', [0xF0EDE4, 0xC8503C], { dib: 1 }],
};
export const quien = (f) => (f.hombre > 0.5 ? H : F);
export const valePara = (id, f) => !!(PRENDAS[id][2] & quien(f));
export const prendasDe = (sitio, f) => Object.keys(PRENDAS).filter((id) => PRENDAS[id][0] === sitio && valePara(id, f));
const op = (r) => (r ? PRENDAS[r[0]][5] : {});
// Lo que no pega: con un traje entero no hay nada abajo; el capirote y el pañuelo tapan lo demás de la cabeza
export const tapado = (p, sitio) => (sitio === 'abajo' && op(p.r.arriba).entero ? `Con ${op(p.r.arriba).entero && p.r.arriba[0] === 'tunica' ? 'la túnica' : 'el vestido'} no hace falta nada abajo.` : '');

// ---------------- Trajes ya hechos ----------------
// [nombre, a quién, ropa, qué hace falta que sea: 'm' adultos]
const r = (id, a, b, d) => [id, a, b, d];
export const TRAJES = [
  ['De diario', F, { arriba: r('camiseta', 0xB8433A), abajo: r('vaqueros', 0x3E5C86), pies: r('zapatilla', 0xEEEAE0) }],
  ['De verano', F, { arriba: r('tirantes', 0xE8C44A), abajo: r('corto', 0x5E7A99), pies: r('zapatilla', 0xF1EEE6), gafas: r('sol', 0x3A1F14) }],
  ['De domingo', F, { arriba: r('blusa', 0xF1EEE6), abajo: r('falda', 0x2F5E46), encima: r('rebeca', 0x2F5E46), pies: r('mocasin', 0x2A2220), pendientes: r('perlas', 0xF3EEE2), collar: r('collar', 0xF3EEE2) }],
  ['Vestido de flores', F, { arriba: r('vestido', 0x3A4A6B, 0xF4E6D0, 'flores'), pies: r('mocasin', 0x7A4A2C), pendientes: r('aros', 0xD9B45A) }],
  ['De flamenca', F, { arriba: r('flamenca', 0xB3202A, 0xFFFFFF, 'lunares'), pies: r('mocasin', 0xB3202A), flor: r('flor', 0xD02A30), pendientes: r('aros', 0xD9B45A) }],
  ['De mantilla', F, { arriba: r('jersey', 0x17171B), abajo: r('falda', 0x17171B), pies: r('mocasin', 0x17171B), cabeza: r('mantilla', 0x101014), collar: r('collar', 0xF3EEE2), pendientes: r('perlas', 0xF3EEE2) }],
  ['Con mantón', F, { arriba: r('blusa', 0xE9E1D2), abajo: r('falda_larga', 0x33302E), encima: r('manton', 0x1C1A20, 0xC8402F, 'flores'), pies: r('mocasin', 0x2A2220), flor: r('flor', 0xD02A30) }],
  ['De otra época', F, { arriba: r('blusa', 0xD8CDB8), abajo: r('falda_larga', 0x5A4632), cintura: r('delantal', 0xEFE9DB), cabeza: r('panuelo', 0x6B3A2C, 0xF1EEE6, 'lunares'), pies: r('mocasin', 0x2A2220) }],
  ['Elegante', F, { arriba: r('blusa', 0xF1EEE6), abajo: r('falda_tubo', 0x17171B), encima: r('americana', 0x17171B, 0xEDE8DC), pies: r('mocasin', 0x17171B), pendientes: r('perlas', 0xF3EEE2) }],
  ['De campo', F, { arriba: r('camisa', 0xC8503C, 0xF1EEE6, 'lana'), abajo: r('peto', 0x3F5878), pies: r('zapato', 0x5A3A22), cabeza: r('panuelo', 0xB3202A, 0xF1EEE6, 'lunares') }],
  ['De diario', H, { arriba: r('camiseta', 0x3E5C86), abajo: r('vaqueros', 0x2F4466), pies: r('zapatilla', 0xEEEAE0) }],
  ['De verano', H, { arriba: r('camiseta', 0xF1EEE6, 0x3E5C86, 'marinera'), abajo: r('corto', 0xC9A97A), pies: r('zapatilla', 0xF1EEE6), gafas: r('sol', 0x1A1A1E) }],
  ['De domingo', H, { arriba: r('remetida', 0xC9D6E2, 0x7C93AE, 'milrayas'), abajo: r('pantalon', 0x5A5348), encima: r('chaleco', 0x5B5347), pies: r('zapato', 0x4A3426) }],
  ['Elegante', H, { arriba: r('remetida', 0xF1EEE6), abajo: r('pantalon', 0x2B3448), encima: r('americana', 0x2B3448, 0x7A2430), pies: r('zapato', 0x1C1816) }],
  ['De corto', H, { arriba: r('remetida', 0xF1EEE6), abajo: r('pantalon', 0x3A3A40, 0x6A6A70, 'milrayas'), encima: r('chaquetilla', 0x2E2A30, 0x7A2430), cintura: r('faja', 0x8E1F28), cabeza: r('cordobes', 0x26221F, 0x121010), pies: r('zapato', 0x2A1C14) }],
  ['De otra época', H, { arriba: r('remetida', 0xE4DAC4), abajo: r('pantalon', 0x4A4238), encima: r('chaleco', 0x6A5A44, 0x4A3E30, 'lana'), cabeza: r('gorra', 0x6A6258, 0x4A4038, 'lana'), pies: r('zapato', 0x3A2A20) }],
  ['De campo', H, { arriba: r('camisa', 0x6B7048, 0xE7DCC4, 'lana'), abajo: r('peto', 0x3F5878), cabeza: r('sombrero', 0xC2A56C, 0x5A3A22), pies: r('zapato', 0x5A3A22) }],
  ['De invierno', H, { arriba: r('jersey', 0x6B4A38), abajo: r('pantalon', 0x3E3A36), encima: r('cazadora', 0x55604E), cuello: r('bufanda', 0x7A2430, 0xE7DCC4, 'lana'), cabeza: r('boina', 0x24242A), pies: r('zapato', 0x2E2018) }],
  ['De invierno', F, { arriba: r('jersey', 0xE7DCC4), abajo: r('vaqueros', 0x26282E), encima: r('cazadora', 0x7A2430), cuello: r('bufanda', 0x3E4148, 0xE7DCC4, 'lana'), cabeza: r('boina', 0x7A2430), pies: r('zapato', 0x2E2018) }],
  ['Bética', F, { arriba: r('camiseta', 0x0B7A3E, 0xF6F6F2, 'rayas'), abajo: r('vaqueros', 0x3E5C86), cuello: r('bufanda', 0x0B7A3E, 0xF6F6F2, 'rayas'), pies: r('zapatilla', 0xEEEEEE) }],
  ['Bético', H, { arriba: r('camiseta', 0x0B7A3E, 0xF6F6F2, 'rayas'), abajo: r('vaqueros', 0x3E5C86), cuello: r('bufanda', 0x0B7A3E, 0xF6F6F2, 'rayas'), pies: r('zapatilla', 0xEEEEEE) }],
  ['De nazareno', T, { arriba: r('tunica', 0x3C1F55), cabeza: r('capirote', 0x3C1F55), pies: r('mocasin', 0x1A1614) }],
  ['Nazareno con capa', T, { arriba: r('tunica', 0xF2EFE8), encima: r('capa', 0xF2EFE8), cabeza: r('capirote', 0x2F5E46), pies: r('mocasin', 0x1A1614) }],
];
export const trajesDe = (f) => TRAJES.filter((t) => t[1] & quien(f));
const copia = (x) => JSON.parse(JSON.stringify(x));
// Al ponerse un traje se quita todo lo demás, menos las gafas de ver y los pendientes
export function ponTraje(p, t) { const g = p.r.gafas, e = p.r.pendientes, n = copia(t[2]); if (!n.gafas && g && g[0] !== 'sol') n.gafas = g; if (!n.pendientes && e) n.pendientes = e; if (!n.abajo) n.abajo = p.r.abajo; p.r = n; for (const s in n) n[s] = norma(n[s]); arregla(p); }
export function pon(p, sitio, id) {
  if (!id) { delete p.r[sitio]; return; } const d = PRENDAS[id], a = p.r[sitio]; const sigue = a && a[0] !== id && op(a).dib && d[5].dib; // al cambiar de prenda se conservan la tela y los colores
  p.r[sitio] = [id, sigue ? a[1] : d[4][0], sigue ? a[2] : d[4][1] == null ? null : d[4][1], sigue ? a[3] : d[5].dibujo || null];
}

// ---------------- Andares ----------------
export const ANDARES = [['normal', 'Natural', T], ['suelta', 'Despreocupado', T], ['garbosa', 'Garboso', T], ['coqueta', 'Coqueto', F], ['caderas', 'De pasarela', F], ['orgullosa', 'Orgulloso', T], ['bolsillos', 'Manos en los bolsillos', T], ['jarras', 'En jarras', T], ['atras', 'Manos atrás', T], ['cruzados', 'Brazos cruzados', T], ['ligera', 'Con brío', T], ['zancadas', 'A zancadas', T], ['prisa', 'Con prisa', T], ['corpulento', 'Pesado', T], ['mayor', 'Pausado', T], ['baston', 'Como con bastón', T], ['movil', 'Mirando el móvil', T]];
export const POSTURAS = [['neutra', 'Natural'], ['jarras', 'En jarras'], ['cruzados', 'Brazos cruzados'], ['bolsillos', 'Manos en los bolsillos'], ['atras', 'Manos atrás'], ['orgullosa', 'Con la cabeza alta'], ['garbosa', 'Garbosa'], ['corpulento', 'Bien plantada'], ['mayor', 'Tranquila'], ['baston', 'Como con bastón']];
export const DONDE = [['pueblo', 'En el pueblo', 'Pasea por las calles y viene de visita a tu casa.'], ['casa', 'En tu casa', 'Vive contigo: está en tu casa y también sale a la calle.'], ['no', 'Descansando', 'No sale; queda aquí guardado.']];

// ---------------- Guardar ----------------
const num = (x, a, b, d) => (typeof x === 'number' && x >= a && x <= b ? x : typeof x === 'number' && !isNaN(x) ? Math.min(b, Math.max(a, x)) : d), ent = (x, n, d) => (Number.isInteger(x) && x >= 0 && x < n ? x : d), color = (x, d) => (Number.isInteger(x) && x >= 0 && x <= 0xFFFFFF ? x : d), de = (l, x, d) => (l.some((y) => y[0] === x) ? x : d);
const norma = (x) => { const d = PRENDAS[x[0]]; return [x[0], color(x[1], d[4][0]), color(x[2], d[4][1] == null ? null : d[4][1]), d[5].dib && DIBUJOS.includes(x[3]) && x[3] !== 'liso' ? x[3] : null]; };
// Deja un personaje siempre en condiciones de dibujarse, venga de donde venga (una copia de otro móvil, una versión anterior…)
export function limpia(q) {
  if (!q || typeof q !== 'object' || !q.f) return null; const f = q.f, h = f.hombre ? 1 : 0, cara = {}; for (const k in RASGOS) { const v = num((f.cara || {})[k], soloMas(k) ? 0 : -1, 1, 0); if (v) cara[k] = Math.round(v * 100) / 100; }
  const p = { id: typeof q.id === 'string' && q.id ? q.id.slice(0, 20) : nuevoId(), n: String(q.n || '').replace(/\s+/g, ' ').trim().slice(0, LARGO), donde: de(DONDE, q.donde, 'pueblo'), anda: de(ANDARES, q.anda, 'normal'), quieta: de(POSTURAS, q.quieta, 'neutra') }; if (q.yo) p.yo = 1;
  const pe = Array.isArray(f.pelo) ? f.pelo : []; p.f = { hombre: h, edad: num(f.edad, 0, 2, 1), peso: num(f.peso, -1, 1, 0), musculo: num(f.musculo, -1, 1, 0), alto: num(f.alto, -1, 1, 0), pecho: num(f.pecho, -1, 1, 0), ovalo: ent(f.ovalo, CARAS.length, 0), cara, piel: ent(f.piel, PIELES.length, 1), ojos: ent(f.ojos, OJOS.length, 0), cejas: ent(f.cejas, CEJAS.length, h), pelo: [ESTILOS[pe[0]] ? pe[0] : h ? 'corto' : 'melena', color(pe[1], TINTES[2][1])], barba: h ? num(f.barba, 0, 1, 0) : 0, labios: num(f.labios, 0, 1, 0) };
  p.r = {}; for (const s in SITIOS) { const x = (q.r || {})[s]; if (!Array.isArray(x) || !PRENDAS[x[0]] || PRENDAS[x[0]][0] !== s) continue; p.r[s] = norma(x); }
  arregla(p); return p;
}
// Que todo lo que lleva le sirva (al cambiar de mujer a hombre, por ejemplo) y que no falte nada
const EN_CASO = { arriba: { [F]: 'camiseta', [H]: 'camiseta' }, abajo: { [F]: 'vaqueros', [H]: 'vaqueros' }, pies: { [F]: 'zapatilla', [H]: 'zapatilla' } }, CAMBIO = { blusa: 'camisa', blusa_corta: 'camisa', tirantes: 'camiseta', remetida: 'camisa', falda_corta: 'corto', falda: 'pantalon', falda_tubo: 'pantalon', falda_larga: 'pantalon', manton: 'rebeca', panuelo: 'boina', mantilla: null };
export function arregla(p) {
  for (const s in SITIOS) { const x = p.r[s]; if (x && !valePara(x[0], p.f)) { const c = CAMBIO[x[0]]; if (c && valePara(c, p.f)) p.r[s] = [c, x[1], x[2], op([c]).dib ? x[3] : null]; else delete p.r[s]; } if (!p.r[s] && SITIOS[s].pide) pon(p, s, EN_CASO[s][quien(p.f)]); }
  const e = PEINADOS.find((x) => x[0] === p.f.pelo[0]); if (e && !(e[2] & quien(p.f))) p.f.pelo[0] = p.f.hombre ? 'corto' : 'melena'; if (!p.f.hombre) p.f.barba = 0; const a = ANDARES.find((x) => x[0] === p.anda); if (a && !(a[2] & quien(p.f))) p.anda = 'normal'; return p;
}
let cont = 0; const nuevoId = () => Date.now().toString(36) + (cont++).toString(36) + Math.floor(Math.random() * 1296).toString(36);
export function personajes() { const g = get('personajes', null); return ((g && Array.isArray(g.lista) && g.lista) || []).slice(0, TOPE).map(limpia).filter(Boolean).sort((a, b) => (b.yo || 0) - (a.yo || 0)); }
export const guarda = (lista) => set('personajes', { v: 1, lista });

// ---------------- Crear ----------------
// Un vecino cualquiera (js/gente-vecinos.js) convertido en personaje editable
const DE_PIEZA = {}; for (const id in PRENDAS) { const q = PRENDAS[id][3]; for (const x of typeof q === 'string' ? [q] : Array.isArray(q) ? (q.length > 1 ? [] : [q[0][0]]) : [q.F, q.H]) DE_PIEZA[x] = id; }
const TONO = { palida: 0, clara: 1, trigo: 3, morena: 5, tostada: 6, oscura: 7 };
export function deVecino(v) {
  const f = v.f, q = { n: v.nombre, anda: v.anda, quieta: v.quieta, f: { ...f, piel: TONO[f.tono || 'clara'], pelo: [f.pelo[0], typeof f.pelo[1] === 'string' ? col(PELOS[f.pelo[1]]) : f.pelo[1]] }, r: {} };
  for (const x of f.ropa) { const id = DE_PIEZA[x[0]]; if (id && !q.r[PRENDAS[id][0]]) q.r[PRENDAS[id][0]] = [id, x[1], x[2], x[3] || null]; } return limpia(q);
}
export function alAzar({ hombre = null, nino = null } = {}) { for (let i = 0; i < 400; i++) { const p = deVecino(vecino(100 + Math.floor(Math.random() * 90000))); if ((hombre == null || p.f.hombre === hombre) && (nino == null || (p.f.edad < 0.5) === nino)) return p; } return deVecino(vecino(0)); }
export function nuevo(tipo, yo) {
  const h = tipo === 'hombre' || tipo === 'nino' ? 1 : 0, nino = tipo === 'nina' || tipo === 'nino';
  if (tipo === 'azar') return alAzar();
  const p = limpia({ n: yo ? 'Nuria' : '', yo: yo ? 1 : 0, anda: nino ? 'ligera' : 'normal', quieta: 'neutra', f: { hombre: h, edad: nino ? 0.1 : 1.1, piel: 2, ojos: 0, cejas: h, pelo: [nino && !h ? 'coleta' : h ? 'corto' : 'larga', TINTES[2][1]], labios: h || nino ? 0 : 0.3, barba: h && !nino ? 0.2 : 0, cara: { sonrisa: 0.5 } }, r: {} });
  ponTraje(p, trajesDe(p.f)[0]); if (nino && !h) p.r.arriba = ['vestido_corto', 0xD9788A, 0xFFFFFF, 'vichy']; return p;
}

// ---------------- Para dibujar ----------------
export function ficha(p) {
  const f = p.f, k = f.hombre ? 'H' : 'F', L = [], entero = op(p.r.arriba).entero, mete = (x) => { const d = PRENDAS[x[0]], q = d[3], P = typeof q === 'string' ? [q] : Array.isArray(q) ? q : [q[k]]; for (const y of P) L.push(typeof y === 'string' ? [y, x[1], x[2] == null ? null : x[2], x[3] || null] : [y[0], y[1] === 1 ? x[1] : y[1], x[2], x[3] || null, y[4]]); };
  const en = p.r.encima && p.r.encima[0], cerrada = /americana|chaleco|cazadora/.test(en || '');
  for (const s in SITIOS) {
    const x = p.r[s]; if (!x || (s === 'abajo' && entero)) continue;
    if (s === 'arriba' && en === 'americana' && !entero) continue; // la chaqueta con corbata ya trae su camisa
    if (s === 'arriba' && en === 'chaquetilla' && !entero) { L.push([k === 'H' ? 'remetida' : 'blusa_dentro', 0xF1EEE6]); continue; } // y con la chaquetilla corta se ve el talle
    if (s === 'cintura' && x[0] === 'faja' && (cerrada || !/camis|remetida/.test(p.r.arriba[0]))) continue; // la faja va sobre la camisa y por debajo de lo demás
    mete(x);
  }
  return { hombre: f.hombre, edad: f.edad, peso: f.peso, musculo: f.musculo, alto: f.alto, pecho: f.pecho, ovalo: f.ovalo, cara: f.cara, tono: PIELES[f.piel][1], ojos: f.ojos, cejas: f.cejas, pelo: f.pelo, barba: f.barba, labios: f.labios, ropa: L };
}
// Los que salen a la calle: su ficha y cómo se mueven, listos para js/gente.js
const vivo = (p) => ({ id: p.id, nombre: p.n, yo: p.yo, casa: p.donde === 'casa', edad: p.f.edad, hombre: p.f.hombre, f: ficha(p), anda: p.anda, quieta: p.quieta });
export const enLaCalle = (l = personajes()) => l.filter((p) => p.donde !== 'no').map(vivo);
// Los que se ven en el pueblo. Quien juega sale siempre, aunque todavía no se haya hecho su personaje (sinHacer)
export const enElPueblo = (l = personajes()) => (l.some((p) => p.yo) ? enLaCalle(l) : [{ ...vivo(nuevo('mujer', 1)), id: 'yo', sinHacer: 1 }, ...enLaCalle(l)]);

// ---------------- Visitas ----------------
// Hoy: a quién se ha invitado a casa y a quién se ha despedido. No va en la copia de seguridad: mañana se empieza de nuevo
const hoy = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; }, visitas = () => { const v = get('personajesVisita', null); return v && v.d === hoy() && Array.isArray(v.si) && Array.isArray(v.no) ? v : { d: hoy(), si: [], no: [] }; };
export const invita = (id) => { const v = visitas(), ya = enCasa().filter((p) => p.visita && p.id !== id).map((p) => p.id); set('personajesVisita', { d: v.d, si: [...ya, id].slice(-6), no: v.no.filter((x) => x !== id) }); };
export const despide = (id) => { const v = visitas(); set('personajesVisita', { d: v.d, si: v.si.filter((x) => x !== id), no: [...v.no.filter((x) => x !== id), id] }); };
export const invitado = (id) => visitas().si.includes(id);
// Quién hay en casa: los que viven allí, los invitados y, si hoy no se ha invitado ni despedido a nadie, alguno del pueblo que se pasa a ver a Nuria (uno distinto cada dos horas). Como mucho, «tope»
export function enCasa(l = personajes(), tope = 8) {
  const v = visitas(), n = Math.floor(new Date().getHours() / 2), d = new Date().getDate(), azar = (id) => { let h = n * 131 + d * 977; for (const c of id) h = (h * 33 + c.charCodeAt(0)) % 1000003; return h; };
  const viven = l.filter((p) => p.donde === 'casa'), si = v.si.map((id) => l.find((p) => p.id === id && p.donde === 'pueblo')).filter(Boolean), solos = l.filter((p) => p.donde === 'pueblo' && !v.si.includes(p.id) && !v.no.includes(p.id)).sort((a, b) => azar(a.id) - azar(b.id)).slice(0, si.length || v.no.length ? 0 : 1);
  return [...viven, ...si, ...solos].slice(0, tope).map((p) => ({ ...vivo(p), visita: p.donde !== 'casa' }));
}
