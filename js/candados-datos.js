// Los juegos que al principio están cerrados y el vecino que guarda cada uno: se abre al hacerle un encargo (js/candados.js).
// Cada línea: [juego, vecino (su puesto en VECINOS, js/encargos-datos.js), lo que dice de él]. Un vecino abre los suyos en este orden,
// salvo que se le haya pedido el otro. Los que no están aquí están abiertos desde el principio.
//   · A todos los vecinos les tiene que quedar algún encargo de jugar a un juego abierto que no suene, o no habría manera de abrirlos.
//   · Quedan abiertos 16 de los 48, un tercio, con algo de cada grupo y dos retos por familia para la misión: anagrama, escondida, parejas,
//     memoria, sudoku, solitario, hilera, puzle, parchis, cinquillo y los seis de música.
//   · Dos por vecino, y uno por vuelta: nadie abre el segundo hasta que casi todos han abierto el primero.
//   · Los de música no se cierran nunca, ni los que enseña la visita guiada (js/visita-datos.js).
//   · Al quitar uno de aquí queda abierto para todo el mundo. Al añadirlo, sigue abierto para quien ya haya jugado a él.
// Aquí no se importa nada: lo usa store.js, que es de donde parten todos los demás.
export const CANDADOS = [
  // Primera vuelta
  ['combinar', 0, 'Se hace como el pan: de dos masas iguales sale otra mayor.'],
  ['gemelas', 1, 'Yo contaba las ovejas de dos en dos. Estas, al menos, no se mueven.'],
  ['crucigrama', 2, 'Hago uno en cada recreo, y a lápiz, que es de sabias.'],
  ['bloques', 3, 'Que todo encaje y no quede un hueco: eso es media carpintería.'],
  ['tablero', 4, 'Cuando se acaba el servicio, en la cocina nos ponemos a cruzar palabras.'],
  ['caminos', 5, 'Hay que juntar los colores sin pisar las rayas de los demás.'],
  ['logica', 6, 'Es como diagnosticar: se descarta hasta que solo queda una cosa.'],
  ['formar', 7, 'De un puñado de letras salen más palabras de las que una cree.'],
  ['domino', 8, 'En la mesa del fondo no se ha dejado de jugar desde que abrí.'],
  ['reversi', 9, 'Las fichas cambian de color, como cambia un acorde por una sola nota.'],
  ['diferencias', 10, 'Los detectives nos entrenamos así. Fíjate en todo.'],
  ['colorear', 11, 'Los números dicen el color. Lo demás aparece solo, como al pintar.'],
  ['nonograma', 12, 'Losa a losa, como una solería, y al final sale un dibujo.'],
  ['escoba', 13, 'Sumar quince y barrer la mesa. Me la enseñó mi madre.'],
  ['backgammon', 14, 'Mitad suerte y mitad cabeza. Igual que sembrar.'],
  ['vias', 15, 'Lo que vendo llegaba en tren, y me sé de memoria todas las estaciones.'],
  // Segunda vuelta
  ['sopa', 0, 'Donde hay pan, hay sopa. La mía lleva las palabras escondidas.'],
  ['zorro', 1, 'He pasado muchas noches guardando el gallinero. Aquí te toca a ti.'],
  ['analogias', 2, 'Con esto empiezo yo la clase los lunes, para desperezarnos.'],
  ['damas', 3, 'El tablero lo hice yo, de nogal y de olivo.'],
  ['mancala', 4, 'Se va repartiendo de hoyo en hoyo. Yo lo juego con garbanzos.'],
  ['tresraya', 5, 'Lo pintamos con tiza en el recreo, y casi siempre gano.'],
  ['ajedrez', 6, 'Una partida al día, y la cabeza como nueva. Es mi única receta.'],
  ['intrusa', 7, 'En cada estante hay un libro que no es de allí. Con las palabras, igual.'],
  ['brisca', 8, 'La baraja está siempre en la barra, al lado de los cafés.'],
  ['sinonimos', 9, 'Dos palabras que dicen lo mismo son como dos voces al unísono.'],
  ['cuatro', 10, 'Cuatro en fila y ganas. El truco es que no te vean venir.'],
  ['oca', 11, 'Este tablero lo pinté yo, casilla a casilla. Las ocas son lo mejor.'],
  ['deslizante', 12, 'Un azulejo fuera de sitio se arregla moviendo los de al lado.'],
  ['damaschinas', 13, 'Las fichas van a saltos, como las puntadas.'],
  ['go', 14, 'Es como repartir la huerta: gana quien cerca más terreno.'],
  ['molino', 15, 'Hay un tablero debajo del mostrador, para las tardes de poca venta.'],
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
