// Los juegos que al principio están cerrados y el vecino que guarda cada uno: se abre al hacerle un encargo (js/candados.js).
// Cada línea: [juego, vecino (su puesto en VECINOS, js/encargos-datos.js), lo que dice de él]. Uno por vecino, y ninguno sin el suyo:
// treinta y tres vecinos y treinta y tres juegos. Los que no están aquí están abiertos desde el principio.
//   · A todos los vecinos les tiene que quedar algún encargo de jugar a un juego abierto que no suene, o no habría manera de abrir el suyo.
//   · Quedan abiertos 16 de los 49, un tercio, con algo de cada grupo y dos retos por familia para la misión: anagrama, escondida, parejas,
//     memoria, sudoku, solitario, hilera, puzle, parchis, cinquillo y los seis de música.
//   · En qué día llega cada vecino, y con él su juego, lo dice el orden de las tiendas (ORDEN, en js/mision-datos.js).
//   · Los de música no se cierran nunca, ni los que enseña la visita guiada (js/visita-datos.js).
//   · Al quitar uno de aquí queda abierto para todo el mundo. Al añadirlo, sigue abierto para quien ya haya jugado a él.
// Aquí no se importa nada: lo usa store.js, que es de donde parten todos los demás.
export const CANDADOS = [
  ['combinar', 0, 'Se hace como el pan: de dos masas iguales sale otra mayor.'],
  ['gemelas', 1, 'Yo contaba las ovejas de dos en dos. Estas, al menos, no se mueven.'],
  ['crucigrama', 2, 'Hago uno en cada recreo, y a lápiz, que es de sabias.'],
  ['bloques', 3, 'Que todo encaje y no quede un hueco: eso es media carpintería.'],
  ['mancala', 4, 'Se va repartiendo de hoyo en hoyo. Yo lo juego con garbanzos.'],
  ['caminos', 5, 'Hay que juntar los colores sin pisar las rayas de los demás.'],
  ['ajedrez', 6, 'Una partida al día, y la cabeza como nueva. Es mi única receta.'],
  ['intrusa', 7, 'En cada estante hay un libro que no es de allí. Con las palabras, igual.'],
  ['tablero', 8, 'En la mesa del fondo se cruzan palabras desde el día en que abrí.'],
  ['sinonimos', 9, 'Dos palabras que dicen lo mismo son como dos voces al unísono.'],
  ['cuatro', 10, 'Cuatro en fila y ganas. El truco es que no te vean venir.'],
  ['diferencias', 11, 'Quien ha copiado un cuadro sabe que hay que mirarlo todo dos veces.'],
  ['deslizante', 12, 'Un azulejo fuera de sitio se arregla moviendo los de al lado.'],
  ['escoba', 13, 'Sumar quince y barrer la mesa. Me la enseñó mi madre.'],
  ['go', 14, 'Es como repartir la huerta: gana quien cerca más terreno.'],
  ['vias', 15, 'Lo que vendo llegaba en tren, y me sé de memoria todas las estaciones.'],
  ['logica', 16, 'Es como dar con un catarro: se descarta hasta que solo queda una cosa.'],
  ['reversi', 17, 'Blancas y negras, como las teclas. Y cambian de color cuando menos te lo esperas.'],
  ['formar', 18, 'De un puñado de letras sueltas sale una carta entera. O casi.'],
  ['brisca', 19, 'La baraja está siempre en el mostrador, para cuando afloja la cola.'],
  ['colorear', 20, 'A cada número, su color. Yo hago lo mismo con los glaseados.'],
  ['sopa', 21, 'Viene una en todas las revistas de la peluquería, y nadie se levanta sin acabarla.'],
  ['nonograma', 22, 'Cuadrito a cuadrito va saliendo el dibujo, como en las vidrieras.'],
  ['backgammon', 23, 'Mitad suerte y mitad cabeza. A mí me lo enseñó un viajante.'],
  ['oca', 24, 'Encontré el tablero dentro de un libro muy viejo. De oca a oca, ya sabes.'],
  ['tresraya', 25, 'Se juega en la sala de espera, y más de uno se cura antes de entrar.'],
  ['zorro', 26, 'Unas persiguen y otro se escapa. No le falta nada para ser una película.'],
  ['damaschinas', 27, 'Todas cruzan el escenario, y a saltos. Es puro teatro.'],
  ['damas', 28, 'Entre tren y tren da tiempo a una partida. A veces, a diez.'],
  ['domino', 29, 'Antes del partido, dominó. Y después, si hemos perdido, también.'],
  ['analogias', 30, 'La tinta es al tampón como el café a la mañana. Me relaja muchísimo.'],
  ['molino', 31, 'Es antiquísimo. Hay tableros grabados en las piedras de iglesias muy viejas.'],
  ['caso', 32, 'Todos estaban allí y nadie ha visto nada. Con un plano y unas cuantas pistas, sale.'],
];
// Los encargos que ya había en la 9.0 y piden un juego de los de arriba: si alguno estaba pendiente al llegar los candados, su juego se queda abierto
export const PIDEN = {
  'cuentas-pan': 'logica', 'ovejas-ojo': 'diferencias', veredas: 'caminos', fila: 'logica', serie: 'sinonimos', 'caza-palabras': 'formar',
  'escalera-letras': 'combinar', tablas: 'bloques', celosia: 'nonograma', 'carta-dia': 'formar', 'sobra-una': 'intrusa',
  'sin-lapices': 'colorear', 'colores-lucia': 'deslizante', rayuela: 'caminos', comparacion: 'analogias', estantes: 'logica',
  imprenta: 'formar', 'sin-repetir': 'sinonimos', contar: 'bloques', detective: 'logica', copia: 'diferencias', lienzo: 'colorear',
  boceto: 'analogias', mosaico: 'nonograma', canerias: 'caminos', retablo: 'deslizante', cenefa: 'nonograma', bordado: 'colorear',
  abuela: 'formar', cajas: 'bloques', semillas: 'intrusa',
  'sopa-clase': 'sopa', almanaque: 'sopa', montones: 'gemelas', cromos: 'gemelas', botes: 'gemelas', 'crucigrama-dm': 'crucigrama',
  'lectura-julia': 'crucigrama', platos: 'tablero', 'partida-bar': 'tablero',
};
