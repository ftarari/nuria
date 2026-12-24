// Lo que se elige de una casa por fuera, con sus colores. Una casa guarda solo los números de cada lista.
export const CAL = [['Blanca', 0xF7F3EA], ['Hueso', 0xEFE6D2], ['Albero', 0xE9C67C], ['Almagra', 0xC9785A], ['Rosa', 0xEBC9BC], ['Añil claro', 0xC3D5E2], ['Verde agua', 0xCBDDCB], ['Piedra', 0xDCCDAE]];
export const ZOCALO = [['Sin zócalo', 0], ['Almagra', 0x9C4A33], ['Ocre', 0xC9983F], ['Gris', 0x9A968C], ['Añil', 0x5B7DA6], ['Piedra', 0xC5B490], ['Verde', 0x55775F], ['Granate', 0x7B3A30]];
export const TEJADO = [['Teja', 0], ['Azotea', 1]];
export const TEJA = [['Roja', 0xB9643F, 0xA9573A], ['Vieja', 0xAE7F5C, 0x9A6E50], ['Clara', 0xCC8A62, 0xBD7B55], ['Oscura', 0x8B4B38, 0x7C4231], ['Verde vidriada', 0x3F7458, 0x376850]];
export const MADERA = [['Castaño', 0x6E4B2F], ['Verde', 0x2F5E46], ['Azul', 0x3F6791], ['Granate', 0x7B3A30], ['Blanca', 0xF2EDE1], ['Negra', 0x33302E], ['Miel', 0xA5713F]];
export const PUERTA = [['De cuarterones', 0], ['Con montante', 1], ['Con portada de piedra', 2], ['De cristal', 3]];
export const VENTANA = [['Con reja', 0], ['Con reja volada', 1], ['Con postigos', 2], ['Sencilla', 3]];
export const BALCON = [['Sin balcón', 'no'], ['Uno', 'uno'], ['En cada hueco', 'sueltos'], ['Corrido', 'corrido'], ['Cierro de cristales', 'cierro']];
export const CERCO = [['Sin cercos', 0], ['Blancos', 0xFBF8F0], ['De albero', 0xDDAF52], ['De almagra', 0x9C4A33], ['De piedra', 0xCDBB97], ['Añil', 0x5B7DA6]];
export const PATIO = [['Con macetas', 'tiestos'], ['Con limonero', 'limonero'], ['Con pozo', 'pozo'], ['Sin patio', 'no']];
// Casas ya pensadas, para partir de una
export const MODELOS = [
  { n: 'Encalada', d: 'Blanca, con rejas y zócalo gris', o: { pl: 2, cub: 0, colT: 0, cal: 0, zoc: 3, mad: 0, pta: 0, ven: 0, bal: 'uno', cer: 0, pat: 'tiestos' } },
  { n: 'Señorial', d: 'Portada de piedra y balcón corrido', o: { pl: 2, cub: 0, colT: 0, cal: 0, zoc: 5, mad: 0, pta: 2, ven: 1, bal: 'corrido', cer: 4, pat: 'pozo' } },
  { n: 'De labor', d: 'Una planta, almagra y teja vieja', o: { pl: 1, cub: 0, colT: 1, cal: 0, zoc: 1, mad: 1, pta: 0, ven: 0, bal: 'no', cer: 0, pat: 'pozo' } },
  { n: 'Con cierro', d: 'Albero y cierro de cristales', o: { pl: 2, cub: 0, colT: 0, cal: 0, zoc: 2, mad: 1, pta: 1, ven: 1, bal: 'cierro', cer: 2, pat: 'limonero' } },
  { n: 'De azotea', d: 'Terraza arriba, con tendedero', o: { pl: 2, cub: 1, colT: 0, cal: 0, zoc: 4, mad: 2, pta: 1, ven: 2, bal: 'sueltos', cer: 0, pat: 'tiestos' } },
  { n: 'De tres plantas', d: 'Alta, con balcones', o: { pl: 3, cub: 0, colT: 0, cal: 1, zoc: 5, mad: 0, pta: 2, ven: 0, bal: 'sueltos', cer: 1, pat: 'limonero' } },
];
