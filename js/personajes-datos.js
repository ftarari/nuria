// Los personajes que se crean en la app: qué se puede elegir, cómo se guardan y cómo se convierten en la ficha que dibuja js/gente-fichas.js.
// El primero de la lista es el de quien juega (yo: 1). Son de la app, no de un pueblo: viven en el que esté abierto.
import { get, set } from './store.js';
import { gasta } from './retales.js';
import { PELOS, ESTILOS, DIBUJOS } from './gente-fichas.js';
import { RASGOS } from './gente-cuerpo.js';
import { vecino } from './gente-vecinos.js';
import { sanea, lee, presenta, ADULTO } from './parentesco.js';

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
export const PEINADOS = [['larga', 'Larga', T], ['rayamedio', 'Con raya al medio', F], ['rayalado', 'Con raya al lado', F], ['ondas', 'Ondas', F], ['flequillolargo', 'Larga con flequillo', F], ['semi', 'Semirrecogido', F], ['melena', 'Media melena', T], ['recta', 'Melena recta', F], ['bobondas', 'Melenita ondulada', F], ['bobrecto', 'Melenita recta', F], ['garcon', 'Melenita con flequillo', F],
  ['coleta', 'Coleta', T], ['alta', 'Coleta alta', F], ['coletas', 'Dos coletas', F], ['trenza', 'Trenza', F], ['trenzalado', 'Trenza de lado', F], ['trenzas', 'Dos trenzas', F], ['coronatrenza', 'Trenza en corona', F], ['mono', 'Moño', F], ['monobajo', 'Moño bajo', F], ['monoalto', 'Moño alto', F], ['rizos', 'Rizos', F], ['permanente', 'Rizada', T],
  ['pixie', 'Corto con flequillo', T], ['corto', 'Corto', T], ['raya', 'Con raya', T], ['cepillo', 'De punta', T], ['entradas', 'Con entradas', H], ['corona', 'Solo a los lados', H], ['rapado', 'Rapado', T], ['calvo', 'Sin pelo', T]];
const col = (a) => (a[0] << 16) | (a[1] << 8) | a[2];
export const TINTES = [['Negro', col(PELOS.negro)], ['Castaño oscuro', 0x352219], ['Castaño', col(PELOS.castano)], ['Castaño claro', col(PELOS.claro)], ['Rubio', col(PELOS.rubio)], ['Rubio claro', 0xD2B482], ['Cobrizo', col(PELOS.pelirrojo)], ['Caoba', 0x5E2320], ['Gris', col(PELOS.gris)], ['Blanco', col(PELOS.blanco)]];

// ---------------- Ropa ----------------
export const TELAS = [['Blanco', 0xF1EEE6], ['Crudo', 0xE7DCC4], ['Amarillo', 0xE8C44A], ['Mostaza', 0xC9A05A], ['Teja', 0xC8503C], ['Rojo', 0xB3202A], ['Granate', 0x7A2430], ['Rosa', 0xD9788A], ['Malva', 0x8C6A9E], ['Morado', 0x4A2A66], ['Celeste', 0x9FB4C8], ['Azul', 0x3E5C86], ['Marino', 0x2B3448], ['Turquesa', 0x3F8C8C], ['Verde Betis', 0x0B7A3E], ['Verde oscuro', 0x2F5E46], ['Oliva', 0x6B7048], ['Marrón', 0x5A3A22], ['Topo', 0x6E655A], ['Gris', 0x8A8C90], ['Marengo', 0x3E4148], ['Negro', 0x17171B]];
export const ESTAMPADOS = [['liso', 'Liso'], ['rayas', 'Rayas'], ['marinera', 'Marinera'], ['milrayas', 'Mil rayas'], ['vichy', 'Vichy'], ['lunares', 'Lunares'], ['topos', 'Lunares grandes'], ['flores', 'Flores'], ['florones', 'Flores grandes'], ['lana', 'Cuadros'], ['gallo', 'Pata de gallo'], ['leopardo', 'Leopardo']];
// Los sitios donde se pone algo. pide: siempre hay que llevar algo
export const SITIOS = {
  arriba: { n: 'Arriba', pide: 1 }, abajo: { n: 'Abajo', pide: 1 }, encima: { n: 'Encima' }, pies: { n: 'Calzado', pide: 1 }, medias: { n: 'Medias' },
  cabeza: { n: 'Sombreros' }, flor: { n: 'En el pelo' }, gafas: { n: 'Gafas' }, pendientes: { n: 'Pendientes' }, collar: { n: 'Collar' }, cuello: { n: 'Al cuello' }, cintura: { n: 'Cintura' }, muneca: { n: 'Pulseras' }, mano: { n: 'Bolsos' },
};
// Los vestidos se guardan en «arriba», pero en el editor de una mujer tienen su propio apartado
export const DE_ROPA = ['vestidos', 'arriba', 'abajo', 'encima', 'pies', 'medias'], DE_ADORNO = ['flor', 'cabeza', 'pendientes', 'collar', 'cuello', 'cintura', 'muneca', 'mano', 'gafas'];
export const sitioDe = (g) => (g === 'vestidos' ? 'arriba' : g), nombreDe = (g) => (g === 'vestidos' ? 'Vestidos' : SITIOS[g].n);
// id: [sitio, nombre, a quién, piezas, colores de salida, opciones]
// piezas: lista, o una para cada uno {F, H}. Cada pieza: nombre, o [nombre, qué color (1, 2 o fijo), segundo color, 'd' = con el dibujo elegido, brillo]
// opciones: dos = nombre del segundo color aunque sea liso · dib = se le pueden poner dibujos · dibujo = con el que sale · entero = ocupa también la parte de abajo
// mayor = no es de niñas · alto = va en lo alto de la cabeza y no cabe con un sombrero
// p: cuántos carretes cuesta (js/retales.js); lo que no lo lleva está desde el principio
export const PRENDAS = {
  camiseta: ['arriba', 'Camiseta', T, { F: 'camiseta_f', H: 'camiseta_m' }, [0xB8433A, 0xF1EEE6], { dib: 1 }],
  tirantes: ['arriba', 'De tirantes', F, 'tirantes', [0xE8C44A, 0xF1EEE6], { dib: 1 }],
  blusa: ['arriba', 'Blusa', F, 'blusa_f', [0xF1EEE6, 0x7A2F3E], { dib: 1 }],
  blusa_corta: ['arriba', 'Blusa de manga corta', F, 'blusa_corta', [0xC8503C, 0xF1EEE6], { dib: 1 }],
  camisa: ['arriba', 'Camisa', T, 'camisa_m', [0xC9D6E2, 0x7C93AE], { dib: 1 }],
  remetida: ['arriba', 'Camisa remetida', H, 'remetida', [0xF1EEE6, 0x7C93AE], { dib: 1 }],
  jersey: ['arriba', 'Jersey', T, { F: 'jersey_f', H: 'jersey_m' }, [0x6B8FA8, 0xF1EEE6], { dib: 1 }],
  sin_mangas: ['arriba', 'Sin mangas', F, 'cuerpo_ancho', [0x9FB4C8, 0xF1EEE6], { dib: 1 }],
  tirantes_finos: ['arriba', 'De tirantes finos', F, 'cuerpo_tirantes', [0x17171B, 0xF1EEE6], { dib: 1, p: 20 }],
  manga_larga: ['arriba', 'Camiseta de manga larga', T, 'manga_larga', [0x2F5E46, 0xF1EEE6], { dib: 1 }],
  cuello_alto: ['arriba', 'De cuello alto', T, 'cuello_alto', [0x7A2430, 0xF1EEE6], { dib: 1, p: 20 }],
  vestido_corto: ['arriba', 'Vestido corto', F, ['blusa_corta', 'falda_corta'], [0xD9788A, 0xF1EEE6], { dib: 1, entero: 1 }],
  vestido: ['arriba', 'Vestido', F, ['blusa_corta', 'falda_midi'], [0x3A4A6B, 0xF1EEE6], { dib: 1, entero: 1 }],
  vestido_largo: ['arriba', 'Vestido largo', F, ['blusa_corta', 'falda_larga'], [0xC8503C, 0xF4E6D0], { dib: 1, entero: 1 }],
  vestido_vuelo: ['arriba', 'Con vuelo', F, 'vestido_vuelo', [0xB3202A, 0xF1EEE6], { dib: 1, entero: 1, dibujo: 'lunares' }],
  vestido_tirantes: ['arriba', 'De tirantes', F, 'vestido_tirantes', [0xE8C44A, 0xF1EEE6], { dib: 1, entero: 1 }],
  vestido_camisero: ['arriba', 'Camisero', F, 'vestido_camisero', [0x9FB4C8, 0xF1EEE6], { dib: 1, entero: 1, dibujo: 'milrayas', p: 30 }],
  vestido_manga: ['arriba', 'De manga larga', F, 'vestido_manga', [0x2F5E46, 0xF1EEE6], { dib: 1, entero: 1, p: 30 }],
  vestido_ajustado: ['arriba', 'Ajustado', F, 'vestido_ajustado', [0x17171B, 0xF1EEE6], { mayor: 1, dib: 1, entero: 1, p: 30 }],
  vestido_punto: ['arriba', 'De punto', F, 'vestido_punto', [0x8C6A9E, 0xF1EEE6], { dib: 1, entero: 1, p: 30 }],
  vestido_plisado: ['arriba', 'Plisado', F, 'vestido_plisado', [0xD9788A, 0xF1EEE6], { dib: 1, entero: 1, p: 35 }],
  vestido_playa: ['arriba', 'Largo de verano', F, 'vestido_playa', [0xC8503C, 0xF4E6D0], { dib: 1, entero: 1, dibujo: 'florones', p: 35 }],
  vestido_volantes: ['arriba', 'De hombros caídos', F, 'vestido_volantes', [0xF1EEE6, 0x3E5C86], { dib: 1, entero: 1, dibujo: 'flores', p: 45 }],
  pichi: ['arriba', 'Pichi', F, 'pichi', [0x3F5878, 0xE8C44A], { dos: 'Camiseta', entero: 1, p: 30 }],
  mono_ancho: ['arriba', 'Mono', F, 'mono_ancho', [0x2F5E46, 0xF1EEE6], { dib: 1, entero: 1, p: 35 }],
  mono_tirantes: ['arriba', 'Mono de tirantes', F, 'mono_tirantes', [0x17171B, 0xF1EEE6], { dib: 1, entero: 1, dibujo: 'florones', p: 35 }],
  vestido_noche: ['arriba', 'De noche', F, 'vestido_noche', [0x7A2430, 0xF1EEE6], { mayor: 1, dib: 1, entero: 1, p: 90 }],
  vestido_gala: ['arriba', 'De gala', F, 'vestido_gala', [0x2F5E46, 0xF1EEE6], { mayor: 1, dib: 1, entero: 1, p: 110 }],
  flamenca: ['arriba', 'De flamenca', F, 'traje_flamenca', [0xB3202A, 0xFFFFFF], { dib: 1, entero: 1, dibujo: 'lunares' }],
  flamenca_larga: ['arriba', 'Flamenca de manga larga', F, 'flamenca_larga', [0x17171B, 0xF1EEE6], { dib: 1, entero: 1, dibujo: 'topos', p: 110 }],
  flamenca_hombros: ['arriba', 'Flamenca de hombros caídos', F, 'flamenca_hombros', [0x3F8C8C, 0xF1EEE6], { dib: 1, entero: 1, dibujo: 'lunares', p: 110 }],
  novia: ['arriba', 'De novia', F, 'novia', [0xF6F3EC], { mayor: 1, entero: 1, p: 150 }],
  novia_hombros: ['arriba', 'De novia, con volante', F, 'novia_hombros', [0xF6F3EC], { mayor: 1, entero: 1, p: 150 }],
  tunica: ['arriba', 'Túnica de nazareno', T, 'tunica', [0x3C1F55], { entero: 1 }],

  vaqueros: ['abajo', 'Vaqueros', T, { F: 'vaquero_f', H: 'vaquero_m' }, [0x3E5C86], {}],
  pantalon: ['abajo', 'Pantalón de vestir', T, 'traje_pant', [0x4A4A52, 0x7A7A84], { dib: 1 }],
  corto: ['abajo', 'Pantalón corto', T, { F: 'corto_f', H: 'corto_m' }, [0x5E7A99], {}],
  peto: ['abajo', 'Peto', T, 'peto', [0x3F5878], {}],
  ancho: ['abajo', 'Pantalón ancho', F, 'ancho', [0x5A3A22, 0xF1EEE6], { dib: 1, p: 20 }],
  acampanado: ['abajo', 'Vaqueros acampanados', F, 'acampanado', [0x3E5C86], { p: 20 }],
  pirata: ['abajo', 'Pirata', F, 'pirata', [0x26282E], {}],
  mallas: ['abajo', 'Mallas', T, 'mallas', [0x17171B, 0xF1EEE6], { dib: 1 }],
  bermudas: ['abajo', 'Bermudas', F, 'bermudas', [0xC9A05A, 0xF1EEE6], { dib: 1 }],
  falda_corta: ['abajo', 'Falda corta', F, 'falda_corta', [0x7A2430, 0xF1EEE6], { dib: 1 }],
  falda_tubo: ['abajo', 'Falda de tubo', F, 'falda_tubo', [0x2B3448, 0xF1EEE6], { dib: 1 }],
  falda: ['abajo', 'Falda', F, 'falda_midi', [0x33384A, 0xF1EEE6], { dib: 1 }],
  falda_larga: ['abajo', 'Falda larga', F, 'falda_larga', [0x5A3A22, 0xF1EEE6], { dib: 1 }],
  falda_vuelo: ['abajo', 'Falda con vuelo', F, 'falda_vuelo', [0xB3202A, 0xF1EEE6], { dib: 1 }],
  falda_lapiz: ['abajo', 'Falda de lápiz', F, 'falda_lapiz', [0x3E4148, 0xF1EEE6], { dib: 1, p: 20 }],
  falda_plisada: ['abajo', 'Falda plisada', F, 'falda_plisada', [0x2B3448, 0xF1EEE6], { dib: 1, p: 25 }],
  falda_rociera: ['abajo', 'Falda de volantes', F, 'falda_rociera', [0xD9788A, 0xF1EEE6], { dib: 1, dibujo: 'topos', p: 50 }],
  falda_raso: ['abajo', 'Falda larga de raso', F, 'falda_raso', [0x17171B, 0xF1EEE6], { dib: 1, p: 50 }],

  rebeca: ['encima', 'Rebeca', T, 'rebeca', [0x7A2F3E], {}],
  chaleco: ['encima', 'Chaleco', T, 'chaleco', [0x5B5347, 0x3A342C], { dib: 1 }],
  cazadora: ['encima', 'Cazadora', T, 'chaqueta_m', [0x55604E], {}],
  americana: ['encima', 'Chaqueta y corbata', T, 'traje_chaq', [0x2B3448, 0x7A2430], { dos: 'Corbata' }],
  chaquetilla: ['encima', 'Chaquetilla corta', T, 'chaquetilla', [0x2E2A30, 0x7A2430], { dos: 'Corbata' }],
  manton: ['encima', 'Mantón', F, 'manton', [0x1C1A20, 0xC8402F], { dib: 1, dibujo: 'flores' }],
  capa: ['encima', 'Capa', T, 'capa', [0xEDE8DA], {}],
  abrigo: ['encima', 'Abrigo largo', T, 'abrigo_largo', [0xB08A5A, 0x4A2E20], { dib: 1, dos: 'Botones', p: 90 }],
  gabardina: ['encima', 'Gabardina', T, 'gabardina_larga', [0xC9B08A], { p: 80 }],
  blazer: ['encima', 'Americana abierta', F, 'americana_f', [0x2B3448, 0xF1EEE6], { dib: 1, p: 45 }],
  punto_largo: ['encima', 'Chaqueta larga de punto', F, 'punto_largo', [0x8C6A9E], { p: 30 }],
  torera: ['encima', 'Torera', F, 'torera', [0xF1EEE6], { p: 25 }],
  plumas: ['encima', 'Plumas', T, 'plumas', [0xB3202A], { p: 30 }],
  poncho: ['encima', 'Poncho', F, 'poncho', [0xC8503C, 0xE7DCC4], { dib: 1, dibujo: 'rayas', p: 35 }],

  zapato: ['pies', 'Zapatos de cordones', T, 'zapato', [0x4A3426], {}],
  mocasin: ['pies', 'Zapato plano', T, 'mocasin', [0x2A2220], {}],
  zapatilla: ['pies', 'Zapatillas', T, 'zapatilla', [0xEEEAE0], {}],
  bailarinas: ['pies', 'Bailarinas', F, 'bailarinas', [0xB3202A, 0x2A2220], { dos: 'Lazo' }],
  hebilla: ['pies', 'Merceditas', F, 'hebilla', [0x17171B], {}],
  tacones: ['pies', 'Tacones', F, 'tacones', [0x17171B], { mayor: 1, p: 25 }],
  tacon_flamenco: ['pies', 'Zapatos de flamenca', F, 'tacon_flamenco', [0xB3202A], { mayor: 1, p: 25 }],
  sandalias: ['pies', 'Sandalias', T, 'sandalias', [0x8A5A34], {}],
  sandalias_tacon: ['pies', 'Sandalias de tacón', F, 'sandalias_tacon', [0xD9B45A], { mayor: 1, p: 25 }],
  alpargatas: ['pies', 'Alpargatas', T, 'alpargatas', [0x2B3448], {}],
  alpargatas_cuna: ['pies', 'Alpargatas de cuña', F, 'alpargatas_cuna', [0xF1EEE6], { mayor: 1, p: 20 }],
  botines: ['pies', 'Botines', T, 'botines', [0x5A3A22], { p: 25 }],
  botas: ['pies', 'Botas altas', F, 'botas', [0x2A2220], { p: 35 }],
  camperas: ['pies', 'Botas camperas', T, 'camperas', [0x8A5A34], { p: 30 }],

  medias: ['medias', 'Medias', F, 'medias', [0x33302E], {}],
  calcetines: ['medias', 'Calcetines', T, 'calcetines', [0xF1EEE6], {}],

  gorra: ['cabeza', 'Gorra', T, 'gorra', [0x6A6258, 0x4A4038], { dib: 1, dibujo: 'lana' }],
  boina: ['cabeza', 'Boina', T, 'boina', [0x24242A], {}],
  sombrero: ['cabeza', 'Sombrero', T, 'fedora', [0x5A4A3A, 0x2A2018], { dos: 'Cinta' }],
  cordobes: ['cabeza', 'Cordobés', T, 'cordobes', [0x26221F, 0x121010], { dos: 'Cinta' }],
  panuelo: ['cabeza', 'Pañuelo', F, 'panuelo', [0x5B2F3A, 0xF1EEE6], { dib: 1 }],
  mantilla: ['cabeza', 'Mantilla y peineta', F, 'mantilla', [0x101014], {}],
  capirote: ['cabeza', 'Capirote', T, 'capirote', [0x3C1F55], {}],
  pamela: ['cabeza', 'Pamela', F, 'pamela_cinta', [0xE7DCC4, 0x17171B], { dos: 'Cinta', p: 45 }],
  paja: ['cabeza', 'Sombrero de paja', T, 'paja_cinta', [0xD9BE86, 0x2B3448], { dos: 'Cinta', p: 25 }],
  gorro: ['cabeza', 'Gorro de lana', T, 'gorro_lana', [0x7A2430, 0xE7DCC4], { dos: 'Pompón', p: 20 }],
  velo: ['cabeza', 'Velo de novia', F, 'velo', [0xF6F3EC], { p: 80 }],
  gafas: ['gafas', 'De pasta', T, [['gafas', 1, 0, 0, 0.55]], [0x1A1A1E], {}],
  redondas: ['gafas', 'Redondas', T, [['gafas_redondas', 1, 0, 0, 0.55]], [0x7A3A24], {}],
  sol: ['gafas', 'De sol', T, 'gafas_sol', [0x3A1F14], {}],
  gafas_gato: ['gafas', 'De ojo de gato', F, 'gafas_gato', [0x7A2430], { p: 20 }],
  gafas_grandes: ['gafas', 'De sol grandes', F, 'gafas_grandes', [0x4A2412], { p: 20 }],
  aros: ['pendientes', 'Aros', T, [['aros', 1, 0, 0, 0.8]], [0xD9B45A], {}],
  perlas: ['pendientes', 'Perlas', T, [['perlas', 1, 0, 0, 0.7]], [0xF3EEE2], {}],
  aros_grandes: ['pendientes', 'Aros grandes', F, [['aros_grandes', 1, 0, 0, 0.8]], [0xD9B45A], { p: 20 }],
  pen_largos: ['pendientes', 'Largos', F, [['pen_largos', 1, 0, 0, 0.7]], [0xD9B45A], { p: 20 }],
  pen_flamenca: ['pendientes', 'De flamenca', F, [['pen_flamenca', 1, 0, 0, 0.4]], [0xD02A30], { p: 20 }],
  collar: ['collar', 'Collar', F, [['collar', 1, 0, 0, 0.7]], [0xF3EEE2], {}],
  collar_bolas: ['collar', 'De bolas grandes', F, [['collar_bolas', 1, 0, 0, 0.7]], [0xB3202A], { p: 20 }],
  collar_largo: ['collar', 'Largo de perlas', F, [['collar_largo', 1, 0, 0, 0.7]], [0xF3EEE2], { p: 25 }],
  cadena: ['collar', 'Cadena con medalla', F, [['cadena', 1, 0, 0, 0.8]], [0xD9B45A], {}],
  gargantilla: ['collar', 'Gargantilla', F, 'gargantilla', [0x17171B], { p: 20 }],
  flor: ['flor', 'Flor en el pelo', F, 'flor', [0xD02A30], {}],
  flor_peinas: ['flor', 'Flor en lo alto y peinecillos', F, 'flor_peinas', [0xD02A30, 0x4A2412], { alto: 1, dos: 'Peinecillos', p: 25 }],
  ramillete: ['flor', 'Ramillete', F, 'ramillete_pelo', [0xE79AA8, 0xF3EEE2], { dos: 'Flores pequeñas', p: 25 }],
  corona_flores: ['flor', 'Corona de flores', F, 'corona_de_flores', [0xF3EEE2, 0xE79AA8], { alto: 1, dos: 'Otras flores', p: 45 }],
  diadema: ['flor', 'Diadema', F, [['diadema', 1, 0, 0, 0.3]], [0xB3202A], { alto: 1 }],
  diadema_perlas: ['flor', 'Diadema de perlas', F, [['diadema_perlas', 1, 0, 0, 0.7]], [0xF3EEE2], { alto: 1, p: 30 }],
  cinta_pelo: ['flor', 'Cinta ancha', F, 'bandeau', [0xB3202A, 0xF1EEE6], { alto: 1, dib: 1, dibujo: 'lunares' }],
  lazo: ['flor', 'Lazo detrás', F, [['lazo_pelo', 1, 0, 0, 0.3]], [0x2B3448], { alto: 1 }],
  lazo_lado: ['flor', 'Lazo de lado', F, [['lazo_lado', 1, 0, 0, 0.3]], [0xB3202A], { alto: 1 }],
  tocado: ['flor', 'Tocado', F, 'tocado', [0x2F5E46, 0xE7DCC4], { alto: 1, dos: 'Plumas', p: 50 }],
  bufanda: ['cuello', 'Bufanda', T, 'bufanda', [0x0B7A3E, 0xF6F6F2], { dib: 1, dibujo: 'rayas' }],
  panuelo_cuello: ['cuello', 'Pañuelo', T, 'panuelo_cuello', [0xB3202A, 0xF1EEE6], { dib: 1, dibujo: 'lunares', p: 20 }],
  lazo_cuello: ['cuello', 'Lazo', F, 'lazo_cuello', [0x7A2430], { p: 20 }],
  mantoncillo: ['cuello', 'Mantoncillo de flamenca', F, 'mantoncillo_flecos', [0xF1EEE6, 0xB3202A], { dib: 1, dibujo: 'florones', dos: 'Broche', p: 60 }],
  pajarita: ['cuello', 'Pajarita', H, 'pajarita', [0x7A2430], { p: 20 }],
  faja: ['cintura', 'Faja', H, 'faja', [0x8E1F28], {}],
  delantal: ['cintura', 'Delantal', T, 'delantal', [0xF0EDE4, 0xC8503C], { dib: 1 }],
  cinturon: ['cintura', 'Cinturón fino', F, 'cinturon_fino', [0x5A3A22], {}],
  cinturon_ancho: ['cintura', 'Cinturón ancho', F, 'cinturon_ancho', [0x17171B], { p: 20 }],
  pulseras: ['muneca', 'Pulseras', F, [['pulseras', 1, 0, 0, 0.8]], [0xD9B45A], { p: 20 }],
  reloj: ['muneca', 'Reloj', T, 'reloj_pulsera', [0x3A2412, 0xD9B45A], { dos: 'Caja', p: 20 }],
  bandolera: ['mano', 'Bandolera', F, 'bolso_bandolera', [0x8A5A34], { p: 30 }],
  bolso: ['mano', 'Bolso de mano', F, 'bolso_mano', [0xB3202A], { p: 30 }],
  cesta: ['mano', 'Cesta de mimbre', F, 'cesta_mimbre', [0xC9A86A], { p: 25 }],
  mochila: ['mano', 'Mochila', T, 'mochila', [0x2F5E46, 0x5A3A22], { dos: 'Correas', p: 25 }],
  abanico: ['mano', 'Abanico', F, 'abanico', [0x17171B, 0xB3202A], { dib: 1, dibujo: 'florones', p: 40 }],
};
export const quien = (f) => (f.hombre > 0.5 ? H : F);
export const valePara = (id, f) => !!(PRENDAS[id][2] & quien(f)) && !(PRENDAS[id][5].mayor && f.edad < 0.35);
// g: un sitio, o «vestidos». A una mujer, los vestidos se le enseñan aparte de lo demás de arriba
export const prendasDe = (g, f) => Object.keys(PRENDAS).filter((id) => PRENDAS[id][0] === sitioDe(g) && valePara(id, f) && (sitioDe(g) !== 'arriba' || f.hombre ? g !== 'vestidos' : !!PRENDAS[id][5].entero === (g === 'vestidos')));
const op = (r) => (r ? PRENDAS[r[0]][5] : {});
// Lo que no pega: con un traje entero no hay nada abajo; con sombrero no caben una diadema o un tocado
const CUBRE = /^(gorra|boina|sombrero|cordobes|panuelo|capirote|pamela|paja|gorro)$/, sinAlto = (p, x) => !!(x && op(x).alto && p.r.cabeza && CUBRE.test(p.r.cabeza[0]));
export function tapado(p, g) {
  const a = p.r.arriba && p.r.arriba[0], entero = op(p.r.arriba).entero;
  if (g === 'abajo' && entero) return `Con ${a === 'tunica' ? 'la túnica' : /^mono/.test(a) ? 'el mono' : 'el vestido'} no hace falta nada abajo.`;
  return g === 'flor' && sinAlto(p, p.r.flor) ? 'Con lo que lleva en la cabeza no se ve.' : '';
}
// Al elegir algo que estaba tapado se quita lo que lo tapaba
export const destapa = (p, g) => { if (g === 'abajo' && op(p.r.arriba).entero) pon(p, 'arriba', 'camiseta'); if (g === 'flor' && sinAlto(p, p.r.flor)) delete p.r.cabeza; };
// Las medias y los calcetines solo se ven si la ropa deja la pierna al aire
const CORTAS = /^(vestido|vestido_(corto|vuelo|tirantes|camisero|manga|ajustado|punto|plisado)|pichi|corto|bermudas|falda|falda_(corta|tubo|vuelo|lapiz|plisada))$/;
const deLargo = (p) => { const a = p.r.arriba, r = op(a).entero ? a : p.r.abajo; return !!r && !CORTAS.test(r[0]); };
export const tapaPiernas = (p) => (deLargo(p) ? 'Con lo que lleva puesto apenas se le ven las piernas.' : /^(botas|camperas)$/.test(p.r.pies && p.r.pies[0]) ? 'Con las botas apenas se ven.' : '');
// Para enseñar en las muestras cómo quedan
export const piernas = (p) => { if (deLargo(p)) { if (op(p.r.arriba).entero) pon(p, 'arriba', 'camiseta'); pon(p, 'abajo', p.f.hombre ? 'corto' : 'falda_corta'); } if (/^(botines|botas|camperas)$/.test(p.r.pies && p.r.pies[0])) pon(p, 'pies', 'zapatilla'); };
// Y los pendientes, si el pelo deja las orejas al aire
export const tapaOrejas = (p) => (/^(larga|rayamedio|rayalado|ondas|flequillolargo|melena|recta|bobondas|bobrecto|garcon|trenza|rizos)$/.test(p.f.pelo[0]) ? 'Con este peinado, el pelo los tapa en parte.' : '');

// Quién hay en casa, contando siempre con quien juega aunque todavía no se haya hecho su personaje (sinHacer), como en el pueblo: sin él no habría quien usara las cosas
export function enMiCasa(l = personajes()) { const V = enCasa(l); if (l.some((p) => p.yo)) return V; const v = vivo(nuevo('mujer', 1)); return [{ ...v, id: 'yo', f: { ...v.f, casa: 1 }, visita: false, sinHacer: 1 }, ...V].slice(0, 8); }
// Se pone un traje ya hecho, o la ropa que se diga, desde el armario de casa. Si todavía no tenía personaje, así queda hecho. Devuelve lo que llevaba
export function cambiate(id, t, r) { const l = personajes(); let p = l.find((x) => x.id === id); if (!p) { if (id !== 'yo' || l.some((x) => x.yo)) return null; p = { ...nuevo('mujer', 1), id: 'yo', donde: 'casa' }; l.unshift(p); } const antes = copia(p.r); if (t) ponTraje(p, t); else p.r = copia(r); guarda(l); return antes; }
// ---------------- Lo que se consigue con carretes ----------------
// Lo de siempre está abierto desde el principio. Lo que tiene precio se consigue una vez y ya es de todos los personajes; lo que alguno lleve puesto no se pierde nunca
export const precio = (id) => (get('armario', {})[id] ? 0 : PRENDAS[id][5].p || 0);
export const precioTraje = (t) => Object.values(t[2]).reduce((a, x) => a + precio(x[0]), 0);
export function consigue(ids) {
  if (!gasta(ids.reduce((a, id) => a + precio(id), 0))) return false;
  const a = { ...get('armario', {}) }; for (const id of ids) if (PRENDAS[id][5].p) a[id] = 1; set('armario', a); return true;
}

// ---------------- Trajes ya hechos ----------------
// [nombre, a quién, ropa, qué hace falta que sea: 'm' adultos]
const r = (id, a, b, d) => [id, a, b, d];
export const TRAJES = [
  ['De diario', F, { arriba: r('camiseta', 0xB8433A), abajo: r('vaqueros', 0x3E5C86), pies: r('zapatilla', 0xEEEAE0) }],
  ['De verano', F, { arriba: r('tirantes', 0xE8C44A), abajo: r('corto', 0x5E7A99), pies: r('zapatilla', 0xF1EEE6), gafas: r('sol', 0x3A1F14) }],
  ['De domingo', F, { arriba: r('blusa', 0xF1EEE6), abajo: r('falda', 0x2F5E46), encima: r('rebeca', 0x2F5E46), pies: r('mocasin', 0x2A2220), pendientes: r('perlas', 0xF3EEE2), collar: r('collar', 0xF3EEE2) }],
  ['Vestido de flores', F, { arriba: r('vestido', 0x3A4A6B, 0xF4E6D0, 'flores'), pies: r('mocasin', 0x7A4A2C), pendientes: r('aros', 0xD9B45A) }],
  ['De flamenca', F, { arriba: r('flamenca', 0xB3202A, 0xFFFFFF, 'lunares'), pies: r('mocasin', 0xB3202A), flor: r('flor', 0xD02A30), pendientes: r('aros', 0xD9B45A) }],
  ['De mantilla', F, { arriba: r('jersey', 0x17171B), abajo: r('falda', 0x17171B), medias: r('medias', 0x17171B), pies: r('mocasin', 0x17171B), cabeza: r('mantilla', 0x101014), collar: r('collar', 0xF3EEE2), pendientes: r('perlas', 0xF3EEE2) }],
  ['Con mantón', F, { arriba: r('blusa', 0xE9E1D2), abajo: r('falda_larga', 0x33302E), encima: r('manton', 0x1C1A20, 0xC8402F, 'flores'), pies: r('mocasin', 0x2A2220), flor: r('flor', 0xD02A30) }],
  ['De otra época', F, { arriba: r('blusa', 0xD8CDB8), abajo: r('falda_larga', 0x5A4632), cintura: r('delantal', 0xEFE9DB), cabeza: r('panuelo', 0x6B3A2C, 0xF1EEE6, 'lunares'), pies: r('mocasin', 0x2A2220) }],
  ['Elegante', F, { arriba: r('blusa', 0xF1EEE6), abajo: r('falda_tubo', 0x17171B), encima: r('americana', 0x17171B, 0xEDE8DC), pies: r('mocasin', 0x17171B), pendientes: r('perlas', 0xF3EEE2) }],
  ['De campo', F, { arriba: r('camisa', 0xC8503C, 0xF1EEE6, 'lana'), abajo: r('peto', 0x3F5878), pies: r('zapato', 0x5A3A22), cabeza: r('panuelo', 0xB3202A, 0xF1EEE6, 'lunares') }],
  ['Vestido de lunares', F, { arriba: r('vestido_vuelo', 0xB3202A, 0xF1EEE6, 'lunares'), cintura: r('cinturon', 0x17171B), pies: r('bailarinas', 0x17171B, 0x17171B), flor: r('diadema', 0x17171B), pendientes: r('perlas', 0xF3EEE2) }],
  ['De paseo', F, { arriba: r('sin_mangas', 0xF1EEE6, 0x2B3448, 'marinera'), abajo: r('falda_vuelo', 0x2B3448), pies: r('alpargatas', 0xB3202A), flor: r('lazo', 0xB3202A) }],
  ['Con boina', F, { arriba: r('manga_larga', 0xF1EEE6, 0x17171B, 'marinera'), abajo: r('pirata', 0x17171B), pies: r('bailarinas', 0x17171B, 0x17171B), cabeza: r('boina', 0xB3202A) }],
  ['Deportiva', F, { arriba: r('tirantes', 0x3F8C8C), abajo: r('mallas', 0x17171B), pies: r('zapatilla', 0xF1EEE6), flor: r('cinta_pelo', 0x3F8C8C) }],
  ['Con pichi', F, { arriba: r('pichi', 0x7A2430, 0xE7DCC4), medias: r('calcetines', 0xF1EEE6), pies: r('hebilla', 0x17171B), flor: r('lazo_lado', 0x7A2430) }],
  ['Años setenta', F, { arriba: r('manga_larga', 0xC9A05A), abajo: r('acampanado', 0x3E5C86), encima: r('poncho', 0xC8503C, 0xE7DCC4, 'rayas'), pies: r('camperas', 0x8A5A34), flor: r('cinta_pelo', 0x5A3A22, 0xE7DCC4, 'flores'), pendientes: r('aros_grandes', 0xD9B45A) }],
  ['De entretiempo', F, { arriba: r('camiseta', 0xF1EEE6), abajo: r('vaqueros', 0x33465C), encima: r('gabardina', 0xC9B08A), pies: r('botines', 0x5A3A22), cuello: r('panuelo_cuello', 0xB3202A, 0xF1EEE6, 'lunares'), mano: r('bandolera', 0x5A3A22) }],
  ['De mucho frío', F, { arriba: r('cuello_alto', 0xE7DCC4), abajo: r('mallas', 0x26282E), encima: r('abrigo', 0x7A2430, 0x17171B), pies: r('botas', 0x2A2220), cabeza: r('gorro', 0xE7DCC4, 0x7A2430) }],
  ['De oficina', F, { arriba: r('blusa', 0xF1EEE6), abajo: r('falda_lapiz', 0x3E4148, 0xF1EEE6, 'gallo'), encima: r('blazer', 0x17171B), medias: r('medias', 0x33302E), pies: r('tacones', 0x17171B), muneca: r('reloj', 0x17171B, 0xD9B45A), mano: r('bolso', 0x17171B) }],
  ['De playa', F, { arriba: r('vestido_playa', 0x3F8C8C, 0xF4E6D0, 'florones'), pies: r('sandalias', 0x8A5A34), cabeza: r('paja', 0xD9BE86, 0x3F8C8C), gafas: r('gafas_grandes', 0x4A2412), mano: r('cesta', 0xC9A86A) }],
  ['De fiesta', F, { arriba: r('mono_tirantes', 0x17171B, 0xF1EEE6, 'florones'), pies: r('sandalias_tacon', 0xD9B45A), pendientes: r('pen_largos', 0xD9B45A), muneca: r('pulseras', 0xD9B45A) }],
  ['De invitada', F, { arriba: r('vestido_volantes', 0x8C6A9E, 0xF1EEE6), pies: r('tacones', 0xD9B45A), cabeza: r('pamela', 0xE7DCC4, 0x8C6A9E), pendientes: r('perlas', 0xF3EEE2), mano: r('bolso', 0xD9B45A) }],
  ['De noche', F, { arriba: r('vestido_noche', 0x7A2430), pies: r('sandalias_tacon', 0x17171B), pendientes: r('pen_largos', 0xD9B45A), collar: r('gargantilla', 0x17171B) }],
  ['De gala', F, { arriba: r('vestido_gala', 0x2F5E46), pies: r('tacones', 0x17171B), pendientes: r('pen_largos', 0xD9B45A), flor: r('tocado', 0x2F5E46, 0xE7DCC4), muneca: r('pulseras', 0xD9B45A) }],
  ['De romería', F, { arriba: r('blusa', 0xF1EEE6), abajo: r('falda_rociera', 0xD9788A, 0xF1EEE6, 'topos'), pies: r('camperas', 0x8A5A34), flor: r('ramillete', 0xE79AA8, 0xF3EEE2), pendientes: r('aros', 0xD9B45A) }],
  ['De feria', F, { arriba: r('flamenca_hombros', 0x3F8C8C, 0xF1EEE6, 'lunares'), cuello: r('mantoncillo', 0xF1EEE6, 0xB3202A, 'florones'), pies: r('tacon_flamenco', 0xF1EEE6), flor: r('flor_peinas', 0xF1EEE6, 0x4A2412), pendientes: r('pen_flamenca', 0xF1EEE6) }],
  ['De feria, con abanico', F, { arriba: r('flamenca_larga', 0x17171B, 0xF1EEE6, 'topos'), pies: r('tacon_flamenco', 0xB3202A), flor: r('flor_peinas', 0xD02A30, 0x4A2412), pendientes: r('pen_flamenca', 0xD02A30), mano: r('abanico', 0x17171B, 0xB3202A, 'florones') }],
  ['De novia', F, { arriba: r('novia', 0xF6F3EC), pies: r('tacones', 0xF1EEE6), cabeza: r('velo', 0xF6F3EC), flor: r('diadema_perlas', 0xF3EEE2), pendientes: r('perlas', 0xF3EEE2) }],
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
  ['Con pajarita', H, { arriba: r('remetida', 0xF1EEE6), abajo: r('pantalon', 0x26282E), encima: r('chaleco', 0x7A2430, 0x3A342C), cuello: r('pajarita', 0x17171B), muneca: r('reloj', 0x2A1C14, 0xD9B45A), pies: r('zapato', 0x1C1816) }],
  ['De romería', H, { arriba: r('camisa', 0xF1EEE6), abajo: r('vaqueros', 0x33465C), cabeza: r('paja', 0xD9BE86, 0x2B3448), cuello: r('panuelo_cuello', 0xB3202A, 0xF1EEE6, 'lunares'), pies: r('camperas', 0x8A5A34) }],
  ['Excursionista', H, { arriba: r('camisa', 0xB3202A, 0x17171B, 'lana'), abajo: r('corto', 0x6B7048), medias: r('calcetines', 0xE7DCC4), pies: r('zapato', 0x5A3A22), cabeza: r('gorro', 0x3E4148, 0xE7DCC4), mano: r('mochila', 0x2F5E46, 0x5A3A22) }],
  ['De playa', H, { arriba: r('camiseta', 0x3F8C8C, 0xF1EEE6, 'florones'), abajo: r('corto', 0xE7DCC4), pies: r('sandalias', 0x5A3A22), cabeza: r('paja', 0xD9BE86, 0x7A2430), gafas: r('sol', 0x1A1A1E) }],
  ['Con gabardina', H, { arriba: r('remetida', 0xF1EEE6), abajo: r('pantalon', 0x3E4148, 0x5A5D66, 'milrayas'), encima: r('gabardina', 0xC9B08A), cabeza: r('sombrero', 0x4A3E30, 0x2A2018), pies: r('zapato', 0x3A2A20) }],
  ['De mucho frío', H, { arriba: r('cuello_alto', 0xE7DCC4), abajo: r('pantalon', 0x26282E), encima: r('abrigo', 0x2B3448, 0x17171B), cuello: r('bufanda', 0x7A2430, 0xE7DCC4, 'lana'), pies: r('botines', 0x2A2220) }],
  ['De nazareno', T, { arriba: r('tunica', 0x3C1F55), cabeza: r('capirote', 0x3C1F55), pies: r('mocasin', 0x1A1614) }],
  ['Nazareno con capa', T, { arriba: r('tunica', 0xF2EFE8), encima: r('capa', 0xF2EFE8), cabeza: r('capirote', 0x2F5E46), pies: r('mocasin', 0x1A1614) }],
];
export const trajesDe = (f) => TRAJES.filter((t) => t[1] & quien(f) && Object.values(t[2]).every((x) => valePara(x[0], f)));
const copia = (x) => JSON.parse(JSON.stringify(x));
// Al ponerse un traje se quita todo lo demás, menos las gafas de ver y los pendientes
export function ponTraje(p, t) { const g = p.r.gafas, e = p.r.pendientes, n = copia(t[2]); if (!n.gafas && g && g[0] !== 'sol') n.gafas = g; if (!n.pendientes && e) n.pendientes = e; if (!n.abajo) n.abajo = p.r.abajo; p.r = n; for (const s in n) n[s] = norma(n[s]); arregla(p); }
// Qué traje hecho lleva, aunque le hayan cambiado los colores o la tela: el que tiene sus mismas prendas y, si hay varios, el de colores más parecidos. -1 si no es ninguno
export function trajePuesto(p, T = trajesDe(p.f)) {
  let b = -1, bv = -1; T.forEach((t, i) => {
    const q = t[2]; if (Object.keys(q).some((s) => !p.r[s] || p.r[s][0] !== q[s][0]) || Object.keys(p.r).some((s) => !q[s] && !/^(gafas|pendientes)$/.test(s) && !(s === 'abajo' && op(p.r.arriba).entero))) return;
    const v = Object.keys(q).reduce((n, s) => n + (q[s][1] === p.r[s][1]) + (q[s][2] == null || q[s][2] === p.r[s][2]) + ((q[s][3] || null) === (p.r[s][3] || null)), 0); if (v > bv) { bv = v; b = i; }
  }); return b;
}
// Los colores de un traje: lo que sale del mismo color cambia a la vez (la falda y su rebeca, el lazo y las alpargatas); el dibujo de la tela, aparte. [{ n: de qué es, de: [[sitio, 1 o 2]], c: de qué color sale }]
const CORTO = { vestido_noche: 'Vestido', novia: 'Vestido', pichi: 'Pichi', tunica: 'Túnica', manga_larga: 'Camiseta', cuello_alto: 'Jersey', tirantes: 'Camiseta', tirantes_finos: 'Camiseta', sin_mangas: 'Camiseta', blusa_corta: 'Blusa', remetida: 'Camisa', pantalon: 'Pantalón', corto: 'Pantalón', ancho: 'Pantalón', falda_tubo: 'Falda', falda_larga: 'Falda', falda_lapiz: 'Falda', falda_plisada: 'Falda', falda_rociera: 'Falda', falda_raso: 'Falda', falda_vuelo: 'Falda', acampanado: 'Vaqueros', americana: 'Chaqueta', chaquetilla: 'Chaquetilla', blazer: 'Americana', abrigo: 'Abrigo', zapato: 'Zapatos', mocasin: 'Zapatos', tacon_flamenco: 'Zapatos', sandalias_tacon: 'Sandalias', camperas: 'Botas', botas: 'Botas', mantilla: 'Mantilla', paja: 'Sombrero', gorro: 'Gorro', velo: 'Velo', sol: 'Gafas', gafas_grandes: 'Gafas', pen_largos: 'Pendientes', pen_flamenca: 'Pendientes', aros_grandes: 'Aros', flor: 'Flor', flor_peinas: 'Flor', diadema_perlas: 'Diadema', cinta_pelo: 'Cinta', lazo: 'Lazo', lazo_lado: 'Lazo', mantoncillo: 'Mantoncillo', cinturon: 'Cinturón', cesta: 'Cesta', bolso: 'Bolso' };
const ORDEN = ['encima', 'arriba', 'abajo', 'cintura', 'cuello', 'cabeza', 'flor', 'medias', 'pies', 'mano', 'muneca', 'pendientes', 'collar', 'gafas'], enBajo = (t) => t[0].toLowerCase() + t.slice(1);
export function coloresTraje(p, t, todo) { // todo: también lo que queda tapado
  const L = [], en = p.r.encima && p.r.encima[0], entero = op(p.r.arriba).entero;
  const mete = (s, k, n, donde) => { const c = t[2][s][k] == null ? PRENDAS[t[2][s][0]][4][k - 1] : t[2][s][k], g = L.find((x) => x.c === c && x.k === k); if (g) { g.de.push([s, k]); if (!g.N.includes(n)) g.N.push(n); } else { if (L.some((x) => x.N.includes(n))) n += ` (${enBajo(donde)})`; L.push({ c, k, de: [[s, k]], N: [n] }); } };
  for (const s of ORDEN) {
    const x = t[2][s], y = p.r[s]; if (!x || !y || (!todo && ((s === 'abajo' && entero) || (s === 'arriba' && !entero && /^(americana|chaquetilla)$/.test(en))))) continue; const o = op(y), n = CORTO[y[0]] || (o.entero ? (/^mono/.test(y[0]) ? 'Mono' : 'Vestido') : PRENDAS[y[0]][1]); // lo que no se ve no se ofrece
    mete(s, 1, n, n); if (o.dos || y[3]) mete(s, 2, y[3] ? (ESTAMPADOS.find((e) => e[0] === y[3]) || ['', 'Dibujo'])[1].replace(' grandes', '') : o.dos === 'Caja' ? 'Caja del reloj' : o.dos, n);
  }
  return L.map(({ c, de, N }) => ({ c, de, n: N.length > 3 ? `${N[0]}, ${N.slice(1, 3).map(enBajo).join(', ')} y más` : N.map((n, i) => (i ? enBajo(n) : n)).join(', ').replace(/, ([^,]*)$/, ' y $1') }));
}
export function pon(p, sitio, id) {
  if (!id) { delete p.r[sitio]; return; } const d = PRENDAS[id], a = p.r[sitio]; const sigue = a && a[0] !== id && op(a).dib && d[5].dib && !op(a).entero === !d[5].entero; // al cambiar de prenda se conservan la tela y los colores, salvo entre un vestido y lo demás
  p.r[sitio] = [id, sigue ? a[1] : d[4][0], sigue ? a[2] : d[4][1] == null ? null : d[4][1], sigue ? a[3] : d[5].dibujo || null];
  if (id === 'pajarita' && !/^(camisa|remetida)$/.test(p.r.arriba && p.r.arriba[0])) p.r.arriba = ['camisa', 0xF1EEE6, 0xF1EEE6, null]; // con pajarita, camisa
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
const EN_CASO = { arriba: { [F]: 'camiseta', [H]: 'camiseta' }, abajo: { [F]: 'vaqueros', [H]: 'vaqueros' }, pies: { [F]: 'zapatilla', [H]: 'zapatilla' } }, CAMBIO = { blusa: 'camisa', blusa_corta: 'camisa', tirantes: 'camiseta', remetida: 'camisa', falda_corta: 'corto', falda: 'pantalon', falda_tubo: 'pantalon', falda_larga: 'pantalon', manton: 'rebeca', panuelo: 'boina', mantilla: null,
  sin_mangas: 'camiseta', tirantes_finos: 'camiseta', manga_larga: 'jersey', cuello_alto: 'jersey', vestido_noche: 'vestido_vuelo', vestido_gala: 'vestido_vuelo', vestido_ajustado: 'vestido_vuelo', novia: 'vestido', novia_hombros: 'vestido', ancho: 'pantalon', acampanado: 'vaqueros', pirata: 'corto', mallas: 'pantalon', bermudas: 'corto', falda_vuelo: 'pantalon', falda_lapiz: 'pantalon', falda_plisada: 'pantalon', falda_rociera: 'pantalon', falda_raso: 'pantalon',
  abrigo: 'cazadora', gabardina: 'cazadora', blazer: 'americana', punto_largo: 'rebeca', torera: 'rebeca', plumas: 'chaleco', poncho: 'rebeca', bailarinas: 'mocasin', hebilla: 'mocasin', tacones: 'mocasin', tacon_flamenco: 'mocasin', sandalias: 'zapatilla', sandalias_tacon: 'mocasin', alpargatas: 'zapatilla', alpargatas_cuna: 'mocasin', botines: 'zapato', botas: 'zapato', pamela: 'sombrero', aros_grandes: 'aros', panuelo_cuello: 'bufanda' };
export function arregla(p) {
  for (const s in SITIOS) { const x = p.r[s]; if (x && !valePara(x[0], p.f)) { const c = CAMBIO[x[0]]; if (c && valePara(c, p.f)) p.r[s] = [c, x[1], x[2], op([c]).dib ? x[3] : null]; else delete p.r[s]; } if (!p.r[s] && SITIOS[s].pide) pon(p, s, EN_CASO[s][quien(p.f)]); }
  const e = PEINADOS.find((x) => x[0] === p.f.pelo[0]); if (e && !(e[2] & quien(p.f))) p.f.pelo[0] = p.f.hombre ? 'corto' : 'melena'; if (!p.f.hombre) p.f.barba = 0; const a = ANDARES.find((x) => x[0] === p.anda); if (a && !(a[2] & quien(p.f))) p.anda = 'normal'; return p;
}
let cont = 0; const nuevoId = () => Date.now().toString(36) + (cont++).toString(36) + Math.floor(Math.random() * 1296).toString(36);
export function personajes() { const g = get('personajes', null); return ((g && Array.isArray(g.lista) && g.lista) || []).slice(0, TOPE).map(limpia).filter(Boolean).sort((a, b) => (b.yo || 0) - (a.yo || 0)); }
// Quién es qué de quién (js/parentesco.js). Va junto a la lista; quien ya no está se queda en él solo si une a otros
export const arbol = (l = personajes()) => { const g = get('personajes', null); return sanea(g && g.arbol, l); };
export function guarda(lista, A = arbol(lista)) { const a = sanea(A, lista); set('personajes', { v: 1, lista, ...(Object.keys(a).length ? { arbol: a } : {}) }); }

// ---------------- Crear ----------------
// Un vecino cualquiera (js/gente-vecinos.js) convertido en personaje editable
const DE_PIEZA = {}; for (const id in PRENDAS) { const q = PRENDAS[id][3]; for (const x of typeof q === 'string' ? [q] : Array.isArray(q) ? (q.length > 1 ? [] : [q[0][0]]) : [q.F, q.H]) DE_PIEZA[x] = id; }
const TONO = { palida: 0, clara: 1, trigo: 3, morena: 5, tostada: 6, oscura: 7 };
export function deVecino(v) {
  const f = v.f, q = { n: v.nombre, anda: v.anda, quieta: v.quieta, f: { ...f, piel: TONO[f.tono || 'clara'], pelo: [f.pelo[0], typeof f.pelo[1] === 'string' ? col(PELOS[f.pelo[1]]) : f.pelo[1]] }, r: {} };
  for (const x of f.ropa) { const id = DE_PIEZA[x[0]]; if (id && !q.r[PRENDAS[id][0]]) q.r[PRENDAS[id][0]] = [id, x[1], x[2], x[3] || null]; } return limpia(q);
}
// Lo que aún no se ha conseguido se cambia por algo de lo de siempre
const sinCerradas = (p) => { for (const s in p.r) if (precio(p.r[s][0])) delete p.r[s]; return arregla(p); };
export function alAzar({ hombre = null, nino = null } = {}) { for (let i = 0; i < 400; i++) { const p = sinCerradas(deVecino(vecino(100 + Math.floor(Math.random() * 90000)))); if ((hombre == null || p.f.hombre === hombre) && (nino == null || (p.f.edad < 0.5) === nino)) return p; } return deVecino(vecino(0)); }
export function nuevo(tipo, yo) {
  const h = tipo === 'hombre' || tipo === 'nino' ? 1 : 0, nino = tipo === 'nina' || tipo === 'nino';
  if (tipo === 'azar') return alAzar();
  const p = limpia({ n: yo ? 'Nuria' : '', yo: yo ? 1 : 0, anda: nino ? 'ligera' : 'normal', quieta: 'neutra', f: { hombre: h, edad: nino ? 0.1 : 1.1, piel: 2, ojos: 0, cejas: h, pelo: [nino && !h ? 'coleta' : h ? 'corto' : 'larga', TINTES[2][1]], labios: h || nino ? 0 : 0.3, barba: h && !nino ? 0.2 : 0, cara: { sonrisa: 0.5 } }, r: {} });
  ponTraje(p, trajesDe(p.f)[0]); if (nino && !h) p.r.arriba = ['vestido_corto', 0xD9788A, 0xFFFFFF, 'vichy']; return p;
}

// ---------------- Para dibujar ----------------
const aclara = (c) => [16, 8, 0].reduce((s, b) => s | (Math.min(255, Math.round(((c >> b) & 255) * 1.24)) << b), 0); // la lámina de la blusa es más oscura que la de las faldas: en un vestido tienen que ser la misma tela
export function ficha(p) {
  const f = p.f, k = f.hombre ? 'H' : 'F', L = [], entero = op(p.r.arriba).entero, mete = (x) => { const d = PRENDAS[x[0]], q = d[3], P = typeof q === 'string' ? [q] : Array.isArray(q) ? q : [q[k]]; for (const y of P) L.push(typeof y === 'string' ? [y, ...(y === 'blusa_corta' && P.length > 1 ? [aclara(x[1]), x[2] == null ? null : aclara(x[2])] : [x[1], x[2] == null ? null : x[2]]), x[3] || null] : [y[0], y[1] === 1 ? x[1] : y[1], x[2], x[3] || null, y[4]]); };
  const en = p.r.encima && p.r.encima[0], cerrada = /americana|chaleco|cazadora/.test(en || ''), larga = /abrigo|gabardina|blazer|punto_largo|plumas|poncho|americana|cazadora/.test(en || '');
  if (p.r.cuello && p.r.cuello[0] === 'pajarita' && /^(camisa|remetida)$/.test(p.r.arriba[0]) && en !== 'americana') L.push(['tapeta', ...p.r.arriba.slice(1, 3), p.r.arriba[3] || null]); // abrochada hasta arriba
  if (f.hombre && (p.r.arriba[0] === 'remetida' || en === 'chaquetilla') && p.r.abajo && p.r.abajo[0] !== 'peto' && !entero && !(p.r.cintura && p.r.cintura[0] === 'faja' && !cerrada)) L.push(['pretina', p.r.abajo[1], p.r.abajo[2], p.r.abajo[3] || null]); // la camisa por dentro deja ver la cintura del pantalón
  for (const s in SITIOS) {
    const x = p.r[s]; if (!x || (s === 'abajo' && entero)) continue;
    if (s === 'arriba' && en === 'americana' && !entero) continue; // la chaqueta con corbata ya trae su camisa
    if (s === 'arriba' && en === 'chaquetilla' && !entero) { L.push([k === 'H' ? 'remetida' : 'blusa_dentro', 0xF1EEE6]); continue; } // y con la chaquetilla corta se ve el talle
    if (s === 'cintura' && x[0] === 'faja' && (cerrada || !/camis|remetida/.test(p.r.arriba[0]))) continue; // la faja va sobre la camisa y por debajo de lo demás
    if (s === 'cintura' && larga && /cinturon/.test(x[0])) continue; // debajo del abrigo, el cinturón no se ve
    if (s === 'flor' && sinAlto(p, x)) continue;
    mete(x);
  }
  return { hombre: f.hombre, edad: f.edad, peso: f.peso, musculo: f.musculo, alto: f.alto, pecho: f.pecho, ovalo: f.ovalo, cara: f.cara, tono: PIELES[f.piel][1], ojos: f.ojos, cejas: f.cejas, pelo: f.pelo, barba: f.barba, labios: f.labios, ropa: L };
}
// Los que salen a la calle: su ficha y cómo se mueven, listos para js/gente.js. es: qué es de quien juega («madre») · quien: la línea que lo presenta · corro: con quiénes va
const vivo = (p) => ({ id: p.id, nombre: p.n, yo: p.yo, casa: p.donde === 'casa', edad: p.f.edad, hombre: p.f.hombre, f: ficha(p), anda: p.anda, quieta: p.quieta });
function conFamilia(l, V) {
  const A = arbol(l); if (!Object.keys(A).length) return V; const L = lee(A, l), yo = l.find((p) => p.yo), de = new Map(l.map((p) => [p.id, p])), hay = new Set(V.map((v) => v.id)), jefe = {};
  // Las parejas van juntas, y los niños, con sus padres; si no los tienen, con otro mayor de la familia
  for (const v of V) if (v.edad >= ADULTO) { const c = L.par(v.id).find((x) => hay.has(x)); jefe[v.id] = c && jefe[c] ? jefe[c] : v.id; }
  for (const v of V) if (v.edad < ADULTO) { const x = [...L.sube(v.id), ...L.de(v.id).filter((k) => /^(uu|ud|uud)$/.test(k.r)).map((k) => k.p.id)].find((k) => hay.has(k) && jefe[k]); if (x) jefe[v.id] = jefe[x]; }
  return V.map((v) => { const p = de.get(v.id); return p ? { ...v, quien: presenta(A, l, p, yo && yo.id), es: yo && yo !== p ? L.es(yo.id, p.id) : '', tuH: yo ? yo.f.hombre : 0, corro: jefe[v.id] || null } : v; });
}
export const enLaCalle = (l = personajes()) => conFamilia(l, l.filter((p) => p.donde !== 'no').map(vivo));
// Los que se ven en el pueblo. Quien juega sale siempre, aunque todavía no se haya hecho su personaje (sinHacer)
export const enElPueblo = (l = personajes()) => (l.some((p) => p.yo) ? enLaCalle(l) : [{ ...vivo(nuevo('mujer', 1)), id: 'yo', sinHacer: 1 }, ...enLaCalle(l)]);

// ---------------- Visitas ----------------
// Hoy: a quién se ha invitado a casa y a quién se ha despedido. No va en la copia de seguridad: mañana se empieza de nuevo
const hoy = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; }, visitas = () => { const v = get('personajesVisita', null); return v && v.d === hoy() && Array.isArray(v.si) && Array.isArray(v.no) ? v : { d: hoy(), si: [], no: [] }; };
// Con quien se invita o se despide a alguien: su pareja y los niños de los dos; a un niño, con sus padres
function losSuyos(id) { const l = personajes().filter((p) => p.donde === 'pueblo' && !p.yo), v = conFamilia(personajes(), l.map((p) => ({ id: p.id, edad: p.f.edad }))), c = (v.find((q) => q.id === id) || {}).corro; return c ? [id, ...v.filter((q) => q.corro === c && q.id !== id).map((q) => q.id)].slice(0, 6) : [id]; }
export const invita = (id) => { const S = losSuyos(id), v = visitas(), ya = enCasa().filter((p) => p.visita && !S.includes(p.id)).map((p) => p.id); set('personajesVisita', { d: v.d, si: [...ya, ...S].slice(-6), no: v.no.filter((x) => !S.includes(x)) }); return S.length; };
export const despide = (id) => { const S = losSuyos(id), v = visitas(); set('personajesVisita', { d: v.d, si: v.si.filter((x) => !S.includes(x)), no: [...v.no.filter((x) => !S.includes(x)), ...S] }); };
export const invitado = (id) => visitas().si.includes(id);
// Quién hay en casa: los que viven allí, los invitados y, si hoy no se ha invitado ni despedido a nadie, alguno del pueblo que se pasa a ver a Nuria (uno distinto cada dos horas). Como mucho, «tope»
export function enCasa(l = personajes(), tope = 8) {
  const v = visitas(), n = Math.floor(new Date().getHours() / 2), d = new Date().getDate(), azar = (id) => { let h = n * 131 + d * 977; for (const c of id) h = (h * 33 + c.charCodeAt(0)) % 1000003; return h; };
  const A = arbol(l), F = lee(A, l), viven = l.filter((p) => p.donde === 'casa'), si = v.si.map((id) => l.find((p) => p.id === id && p.donde === 'pueblo')).filter(Boolean), solos = l.filter((p) => p.donde === 'pueblo' && !v.si.includes(p.id) && !v.no.includes(p.id)).sort((a, b) => azar(a.id) - azar(b.id)).slice(0, si.length || v.no.length ? 0 : 1);
  const sueltas = (p) => { const { mano, ...r } = p.r; return { ...p, r }; }; // al entrar en casa se deja el bolso
  // Un niño no viene solo, ni sus padres sin él
  for (const p of solos.slice()) { const mayor = p.f.edad < ADULTO ? l.find((q) => F.sube(p.id).includes(q.id)) : p, van = mayor ? [mayor, ...l.filter((q) => F.par(mayor.id).includes(q.id)), ...l.filter((q) => q.f.edad < ADULTO && F.baja(mayor.id).includes(q.id))] : []; for (const q of van) if (q.donde === 'pueblo' && !solos.includes(q) && !v.no.includes(q.id) && solos.length < 4) solos.push(q); }
  return conFamilia(l, [...viven, ...si, ...solos].slice(0, tope).map((p) => { const v = vivo(sueltas(p)); return { ...v, f: { ...v.f, casa: 1 }, visita: p.donde !== 'casa' }; }));
}
