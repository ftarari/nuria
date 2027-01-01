// Novedades de cada versión, para quien usa la app: es lo que se abre solo al entrar por primera vez después de actualizar, y lo
// que se vuelve a ver en Ajustes → Acerca de NurIA → Novedades. La hoja está en js/novedades.js.
//
// CADA VERSIÓN NUEVA LLEVA AQUÍ SU LÍNEA, arriba del todo. Sin ella, tools/sellar.py no la cierra. Si no trae nada que se note
// (solo arreglos), se deja la lista vacía, cosas: [], y en vez de la hoja sale un aviso de una línea.
//
// { v: número, igual que en js/version.js, cosas: [[dibujo, título, texto], …] }
//   dibujo   calle, casa, fiesta, gente, lectura, mueble, musica, pueblo o nuria (la app en general); o el id de un juego, y sale su icono
//   título   hasta 30 letras
//   texto    una frase, hasta 70 letras (dos renglones en un móvil). Qué hay y dónde está, sin palabras técnicas
// De 1 a 5 cosas por versión, primero la más vistosa: con más, en un móvil pequeño hay que desplazar la lista.
// Quien se haya saltado versiones las ve todas juntas, y quien estrene la app puede leerlas también: mejor decir lo que hay
// («Un juego de memoria…») que lo que había antes.
export const NOVEDADES = [
  { v: '13.0', cosas: [
    ['nuria', 'Cincuenta niveles', 'Cada juego empieza en el 1, y sube o baja según te vaya saliendo.'],
    ['nuria', 'Cada nivel, con su porqué', 'Toca «Nivel» en un juego, o mira su ficha en tu progreso.'],
    ['musica', 'Música, paso a paso', 'Cada lección acaba con ejercicios: si salen, se abre la siguiente.'],
    ['musica', 'Repasos a tu medida', 'De vez en cuando toca repasar, sobre todo lo que más te cuesta.'],
    ['pueblo', 'Tu pueblo, como estaba', 'Las monedas, los juegos abiertos y los días seguidos no cambian.'],
  ] },
  { v: '12.9', cosas: [] },
  { v: '12.8', cosas: [
    ['musica', 'Música a tu medida', 'En «Practicar» y «Jugar» verás qué va con las lecciones que llevas.'],
    ['lectura', 'Lo que va por delante, avisa', 'Te dice qué lección viene antes. Puedes hacerlo igualmente.'],
  ] },
  { v: '12.7', cosas: [
    ['gente', '¿Jugamos la revancha?', 'Al pedirla, a los demás les sale el aviso, y la aceptan o no.'],
    ['nuria', 'Invitar sin código', 'A quien ya ha jugado contigo le llega la invitación a su NurIA.'],
    ['parchis', 'Aquí o a distancia', 'Se elige arriba del todo, antes de empezar la partida.'],
  ] },
  { v: '12.6', cosas: [
    ['musica', 'Música y efectos, a mano', 'Con el altavoz de arriba los pones y los quitas, también jugando.'],
    ['gente', 'Varias partidas, de una vez', 'En «Partidas a distancia», «Quitar» te deja marcar las que quieras.'],
  ] },
  { v: '12.5', cosas: [
    ['tablero', 'Cada letra, lo suyo', 'En el Tablero de palabras, cuanto menos sale una letra, más vale.'],
  ] },
  { v: '12.4', cosas: [
    ['tablero', 'Metas más a mano', 'Las del Tablero de palabras son más fáciles de alcanzar.'],
  ] },
  { v: '12.3', cosas: [
    ['casa', 'A cocinar', 'Toca la cocina de tu casa y prepara la comida, o un café.'],
    ['casa', 'Mucho más que hacer en casa', 'Come, haz la cama, plancha, barre, ve la tele o juega a las cartas.'],
    ['nuria', 'Cámbiate en el armario', 'Toca tu armario y elige qué te pones, de lo que ya tienes.'],
    ['mueble', 'Escoba y plancha', 'Dos cosas nuevas en «Amueblar»: en Cocina y en Dormitorio.'],
  ] },
  { v: '12.2', cosas: [
    ['caso', '¿Quién ha sido?', 'Un juego nuevo: sitúa a cada sospechoso con sus pistas.'],
    ['nonograma', 'Más Mosaico escondido', 'Marca arrastrando, pide pistas por líneas y elige tú el dibujo.'],
    ['gente', 'Una vecina más', 'En el cuartel hay quien no da abasto. Cuando se abra, ve a verla.'],
    ['logica', 'Problemas con ambiente', 'El problema lógico va de cine, de música, de pintura o del pueblo.'],
    ['sudoku', 'Quizá, y a otra cosa', 'Pon con «Quizá» lo que no tengas claro, y arrastra desde abajo.'],
  ] },
  { v: '12.1', cosas: [
    ['fiesta', 'La cabalgata de Reyes', 'El 5 de enero, a las seis. Llama a los Reyes y te tirarán caramelos.'],
    ['pueblo', 'La Virgen de Guaditoca', 'Su coronación, el 3 de julio, ya está en el calendario de la Agenda.'],
  ] },
  { v: '12.0', cosas: [
    ['fiesta', 'Convoca una verbena', 'O un concierto, una película o un partido, cuando tú digas.'],
    ['pueblo', 'Qué hay hoy en el pueblo', 'En la Agenda sale todo. Con «Ir», tu personaje entra y se sienta.'],
    ['lectura', 'Lo que falta para cada fiesta', 'Está en el calendario de la Agenda, con lo que hay que construir.'],
  ] },
  { v: '11.1', cosas: [
    ['musica', 'Un coro a tu gusto', 'Tócalo: canta a sus horas o cuando digas, y tú eliges el programa.'],
    ['memoria', 'Mucho más Betis', 'Jugadores, entrenadores y copas, en los juegos de imágenes.'],
    ['puzle', 'El cine, en fotogramas', 'Audrey Hepburn, Fred Astaire, Buster Keaton… Muchos, en color.'],
    ['colorear', 'Tus fotos, en su tema', 'En «Lo mío», di de qué son y ponlas en lugar de las de la app.'],
  ] },
  { v: '11.0', cosas: [
    ['fiesta', 'El coro canta en la plaza', 'Hasta Reyes. Elena, su directora, te busca por el pueblo.'],
    ['casa', 'Usa las cosas de tu casa', 'Toca el piano o la cama y los usas. A tu familia, pídele algo.'],
    ['pueblo', 'Pide en tiendas y bares', 'Pan, churros, un café… Y siéntate un rato en un banco o una silla.'],
    ['musica', 'Tus partituras, mejor', 'Las canta el coro del pueblo. Y las notas ligadas suenan como una.'],
    ['combinar', 'Escalera, con el teclado', 'En el ordenador, mueve las letras con las flechas del teclado.'],
  ] },
  { v: '10.3', cosas: [
    ['pueblo', 'Mira de cerca, paseando', 'En primera persona, separa dos dedos y se acerca lo que miras.'],
    ['lectura', 'Las imágenes, de cerca', 'Toca la del artículo del día y amplíala con dos dedos.'],
    ['musica', 'La música, a tu paso', 'La misión solo trae juegos de música que ya sepas por las lecciones.'],
    ['nuria', 'Una misión sin repetidos', 'Cada reto es un juego distinto, aunque cambies alguno por otro.'],
    ['casa', 'Pasear sin atascos', 'Arreglado lo que a veces no te dejaba andar por el pueblo o tu casa.'],
  ] },
  { v: '10.2', cosas: [
    ['calle', 'Elige el suelo de cada calle', 'Adoquín, alquitrán… Toca una calle en «Construir» y pulsa «Suelo».'],
  ] },
  { v: '10.1', cosas: [
    ['calle', 'Las calles, con su nombre', 'Tócalas en «Construir» para ponérselo. Sale en azulejo en la esquina.'],
    ['gente', 'Los vecinos, cara a cara', 'Paseando, al hablar con alguien se le ve la cara mientras te cuenta.'],
  ] },
  { v: '10.0', cosas: [
    ['pueblo', 'La misión de hoy del pueblo', 'Al cumplirla se abre una tienda o un servicio. Cada día, algo nuevo.'],
    ['gente', 'Treinta y dos vecinos', 'Hay que dar con ellos. Cada uno pide algo y, a cambio, abre un juego.'],
    ['casa', 'Familias de personajes', 'Se parecen y pasean juntos. Y los conjuntos, del color que quieras.'],
    ['logica', 'Los juegos, mejor ordenados', 'Mentales, de mesa y de música, con selectores para encontrarlos.'],
    ['nuria', 'Fotos y música, en todos', 'Lo que añades en un dispositivo llega a los demás que tengas unidos.'],
  ] },
  { v: '9.1', cosas: [
    ['pueblo', 'Los vecinos guardan juegos', 'Muchos llevan candado: se abren al hacer encargos en el pueblo.'],
    ['ajedrez', 'Toca uno para ver de qué va', 'Sale cómo es, quién lo guarda y qué encargo lo abre.'],
    ['fiesta', 'El karaoke, con el piano bar', 'Se abre al poner el piano bar en el pueblo.'],
    ['nuria', 'Lo tuyo sigue abierto', 'Los juegos que ya conoces no se cierran. Y en Ajustes se abren todos.'],
  ] },
  { v: '9.0', cosas: [
    ['pueblo', 'Pasear o construir', 'Dos modos, con accesos directos a tu casa y a tus sitios favoritos.'],
    ['fiesta', 'Piano bar y karaoke', 'Ponlo en el pueblo: eliges qué suena y puedes cantar en el karaoke.'],
    ['musica', '69 lecciones de solfeo', 'Con un coro de verdad, cinco instrumentos y práctica para cada día.'],
    ['tocar', 'Leer música jugando', 'Una melodía que tocar, un gallo que cazar y un tren de compases.'],
    ['nuria', 'Tus dispositivos', 'Lleva lo mismo en el móvil y en la tableta. En Ajustes, Tus datos.'],
  ] },
  { v: '8.1', cosas: [
    ['pueblo', 'Cada sitio suena a lo suyo', 'La iglesia, el bar, el mercado, la escuela, el campo de fútbol…'],
    ['tablero', 'Entre varios', 'Ocho juegos, de dos a cuatro personas. También con quien esté lejos.'],
    ['musica', 'Cada voz, a su volumen', 'En Opciones de la partitura. Y un botón lleva al principio.'],
    ['musica', 'Partituras, más claras', 'Te dice cuáles puede leer y qué compases conviene mirar en el papel.'],
    ['nuria', 'Inicio, más a mano', 'El pueblo y la Sala de música, juntos. «Juegos al azar», en Juegos.'],
  ] },
  { v: '8.0', cosas: [
    ['musica', 'Sala de música', 'Aprende a leer partituras desde cero y ensaya cada obra con tu voz.'],
    ['gente', 'Más pelo, ropa y complementos', 'Peinados, vestidos, abrigos y trajes de flamenca para los personajes.'],
    ['calle', 'Ir paseando', 'Elige un sitio en el mapa y ve a pie hasta él, o míralo desde arriba.'],
    ['fiesta', 'Tu película, en el cine', 'Toca el cine, «Poner una mía», y elige un vídeo de tu dispositivo.'],
    ['mueble', 'Máquina de coser antigua', 'Con su mesa y su pedal de hierro, en los muebles de «Mi casa».'],
  ] },
  { v: '7.3', cosas: [
    ['pueblo', 'Se entra en los edificios', 'En la iglesia, el bar, las tiendas, la escuela y casi todos los demás.'],
    ['fiesta', 'Cine, teatro y museo', 'Películas clásicas, ópera, zarzuela y cuadros de grandes pintores.'],
    ['gente', 'Partido en El Coso', 'Los domingos juegan el Guadalcanal y el Betis, y se ve desde la grada.'],
    ['casa', 'Siete edificios nuevos', 'Casino, confitería, mercería, estanco, azulejos, peña y música.'],
  ] },
  { v: '7.2', cosas: [
    ['memoria', '¿Qué recuerdas?', 'Recordar qué imágenes han salido, dónde estaban y en qué orden.'],
    ['formar', 'Formar palabras', 'Con fichas sueltas o con un cuadro que esconde una palabra.'],
    ['nonograma', 'Mosaico escondido', 'Al resolverlo aparece un dibujo.'],
    ['caminos', 'Caminos de colores', 'El tablero es un paño de azulejos que toma color al unir cada pareja.'],
    ['intrusa', 'Palabra intrusa', 'Al subir de nivel hay más palabras, y puede sobrar más de una.'],
  ] },
  { v: '7.1', cosas: [
    ['mueble', 'Muebles con solera', 'Cama de aros, armario de dos lunas, baúl, mecedora… para «Mi casa».'],
    ['casa', 'Azulejos y suelos antiguos', 'Un zócalo de azulejos y dos suelos con dibujo, en «Reformas».'],
  ] },
  { v: '7.0', cosas: [
    ['calle', 'Calles y plazas a tu gusto', 'Se trazan con el dedo, rectas o en curva, con puentes y cuestas.'],
    ['casa', 'Casas de cualquier forma', 'Se arrastra a lo largo de una calle y sale la fila entera.'],
    ['pueblo', 'Por dentro, como por fuera', 'Paseando se entra en todas las casas, y en algunas se sube a la azotea.'],
    ['gente', 'Tu personaje, desde arriba', 'Toca su nombre y después un sitio, y va andando por las calles.'],
    ['fiesta', 'Cine de sala', 'Un edificio más para el pueblo. Está en «Plazas y ocio».'],
  ] },
];
