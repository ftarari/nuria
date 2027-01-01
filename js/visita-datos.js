// Lo que enseñan las visitas guiadas. El motor (velo, foco, tarjeta y botones) está en js/visita.js y no sabe nada de la app:
// para añadir, quitar o cambiar una parada solo hay que tocar este archivo.
//
// Cada visita: { n: nombre, de: cómo se la llama en medio de una frase, portada: [título, texto], fin: [título, texto], avisa: texto
// del interruptor, otra: la otra visita, otraAqui: se llega a ella desde la portada de esta, boton y final: en qué pantalla acaba, partes }.
// Cada parte: { id, n: nombre, i: dibujo, paradas }. El id no se cambia: con él se recuerda por dónde se iba.
// Cada parada:
//   ruta      pantalla en la que está
//   t, x      título y texto. xr: el texto cuando se maneja con ratón, si es distinto
//   foco      lo que se ilumina: un selector, [selector, texto que contiene] o una lista { junto: [selectores] } que se ilumina de una pieza.
//             Con @ delante se busca solo en la página abierta de las pestañas de arriba.
//             Si no aparece, la tarjeta sale igual, sin iluminar nada: un cambio en una pantalla no rompe la visita
//   pestana   pestaña de arriba que hay que abrir antes (el texto que lleva)
//   antes     [selector, texto] de un botón que tiene que estar puesto al llegar: se toca si no lo está
//   bandeja   [botón que la abre, cómo es ya abierta]: se abre al llegar y se cierra al irse
//   pulsa     [selector, texto]: otro toque más, con la bandeja ya abierta
//   asoma     [selector, texto]: lo que tiene que verse dentro de la bandeja, si queda más abajo
//   tresD     se salta (la parada o la parte entera) en un aparato que no puede con el 3D
//   opcional  se salta si lo que ilumina no está ahora en la pantalla
//   claro     velo suave, para que se vea el fondo
//   sabe      avisos de la primera vez que ya no hacen falta después de esta parada (nombres de store.js)
// Al cambiar una pantalla, node tools/visita_paradas.mjs dice qué parada se ha quedado sin foco.

const PESTANA = '.segtab[aria-selected=true]';
const pagina = (dentro = '.games') => ({ junto: [PESTANA, '@' + dentro] });
const dibujo = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const I = {
  inicio: dibujo('<path d="M4 10.5L12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z"/>'),
  juegos: dibujo('<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>'),
  jugar: dibujo('<path d="M8 5.5v13l10.5-6.5z"/>'),
  voz: dibujo('<path d="M9 17.5V6.5l10-2v11"/><circle cx="6.6" cy="17.5" r="2.4"/><circle cx="16.6" cy="15.5" r="2.4"/>'),
  progreso: dibujo('<path d="M5 20v-8M12 20V5M19 20v-9"/>'),
  ajustes: dibujo('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>'),
  pueblo: dibujo('<path d="M3 20h18M5 20v-8l4.5-4L14 12v8"/><path d="M14 13V6l3-2.5L20 6v14M8.5 20v-4h2v4"/>'),
  construir: dibujo('<path d="M4 11.5 12 5l8 6.5"/><path d="M6.5 10v9h11v-9"/><path d="M12 12v5M9.5 14.5h5"/>'),
  casa: dibujo('<path d="M5 12V8.5A2.5 2.5 0 0 1 7.5 6h9A2.5 2.5 0 0 1 19 8.5V12"/><path d="M3.5 12.5a1.7 1.7 0 0 1 3.4 0V15h10.2v-2.5a1.7 1.7 0 0 1 3.4 0V18h-17z"/>'),
  gente: dibujo('<circle cx="9" cy="8" r="3.2"/><path d="M3.5 19c.6-3.2 3-5 5.5-5s4.9 1.8 5.5 5"/><circle cx="17" cy="9" r="2.4"/><path d="M16 14.2c2.4 0 4.2 1.5 4.6 4.3"/>'),
};

const PASEANDO = ['.pv-modos button', 'Pasear'], CATALOGO = ['.pv-modos [data-modo=construir]', '.pv-tray.m-catalog']; // los dos modos del pueblo

const general = {
  n: 'Visita guiada', de: 'la visita', otra: 'pueblo', otraAqui: 1,
  portada: ['Te enseño NurIA', 'Hay juegos de muchas clases, un artículo cada día, una sala de música, un pueblo que construir… Te lo enseño parte por parte. Puedes parar cuando quieras: otro día sigue por donde iba.'],
  avisa: 'Enseñarla al abrir NurIA',
  fin: ['Ya conoces NurIA', '¿Quieres que la visita salga otra vez la próxima vez que la abras? Si no, la tendrás siempre en Ajustes.'],
  partes: [
    { id: 'inicio', n: 'Inicio', i: I.inicio, paradas: [
      { ruta: 'inicio', foco: '.appbar .brand', t: 'Qué significa NurIA', x: 'NurIA es tu nombre, Nuria, con dos sorpresas dentro. «Nur» significa luz en árabe, y por eso el logo es una estrella. «IA» es inteligencia artificial, que ha ayudado a hacerla. Todo lo demás está pensado para ti.' },
      { ruta: 'inicio', foco: '.tabbar', t: 'Las cinco secciones', x: 'Con estos botones se va de un sitio a otro. Desde cualquier sección se vuelve a Inicio.' },
      { ruta: 'inicio', foco: '.art-card', opcional: 1, t: 'Un artículo cada día', x: 'Una historia real de Guadalcanal, la Semana Santa, el Betis, la pintura, el cine o la música, con unas preguntas al final. Al tocar su imagen, se amplía. Y se puede dejar a medias.' },
      { ruta: 'inicio', foco: '.art-prev', opcional: 1, t: 'Los artículos de otros días', x: 'Aquí se guardan los que ya han salido, para leerlos cuando apetezca.' },
      { ruta: 'inicio', foco: '.hero', t: 'La misión de hoy', x: 'Unos cuantos retos variados, cada uno de un juego y distintos cada día. Si la dejas a medias, luego sigue en el mismo punto, y al completarla da monedas de más.' },
      { ruta: 'inicio', foco: '.tiles .tile.tt', t: 'Tu pueblo', x: 'Con las monedas que ganas jugando se construye un pueblo de la sierra. Es tan grande que tiene su propia visita: sale al entrar en él.' },
      { ruta: 'inicio', foco: '.pillbtn.streak', t: 'Los días seguidos', x: 'Cuántos días llevas jugando o leyendo sin saltarte ninguno. Al lado está el botón de tu progreso.' },
      { ruta: 'inicio', foco: '.appbar .sonbtn', sabe: ['musicaDicho'], t: 'Música y efectos, a mano', x: 'Con el altavoz se ponen y se quitan en cualquier momento, también en mitad de un juego.' },
    ] },
    { id: 'juegos', n: 'Juegos', i: I.juegos, paradas: [
      { ruta: 'juegos', pestana: 'Mentales', foco: '.segtabs', t: 'Todos los juegos, en su sitio', x: 'Mentales, de mesa y de música: cada juego está en una sola pestaña. Se cambia tocándola o pasando el dedo hacia un lado.', xr: 'Mentales, de mesa y de música: cada juego está en una sola pestaña. Pulsa una para ver los suyos.' },
      { ruta: 'juegos', pestana: 'Mentales', foco: '@.gazar', t: 'Juegos al azar', x: 'Un juego detrás de otro, sin tener que elegir, hasta que quieras parar.' },
      { ruta: 'juegos', pestana: 'Mentales', foco: pagina('.cat-g'), t: 'Mentales', x: 'De palabras, de memoria, de atención, de lógica y de visión espacial, cada grupo con su título. Salen palabras e imágenes de tus temas.' },
      { ruta: 'juegos', pestana: 'Mentales', foco: '@.gcard', sabe: ['nivelVisto', 'marcasVisto', 'plusVisto'], t: 'Lo que dice cada tarjeta', x: 'El nivel es la dificultad, del 1 al 50, y cambia solo según te salga. La moneda o el carrete dicen qué da, y las dos figuras, que se puede jugar con más gente. La etiqueta dorada son monedas de más.' },
      { ruta: 'juegos', pestana: 'Mentales', foco: '@.gcard.cerrado', opcional: 1, sabe: ['candadoVisto'], t: 'Los que llevan candado', x: 'Cada uno lo guarda un vecino del pueblo. Hay que dar con él y hacerle un encargo, y entonces lo abre. Al tocarlos se ve de qué van.' },
      { ruta: 'juegos', pestana: 'De mesa', foco: pagina('.cat-g'), t: 'De mesa', x: 'Parchís, oca, dominó, damas, ajedrez y muchos más. Se juega con más gente o contra los vecinos. No dan monedas para el pueblo, sino carretes, con los que se consigue ropa para tus personajes.' },
      { ruta: 'juegos', pestana: 'De mesa', foco: '@.jn-lista', opcional: 1, t: 'Con alguien que está lejos', x: 'Los juegos con las dos figuras también se juegan cada uno en su dispositivo. La primera vez, con un código que se escribe aquí; después, la invitación llega sola, y se acepta o no.' },
      { ruta: 'juegos', pestana: 'De mesa', foco: '@.cat-g:nth-last-child(2)', t: 'Cartas y trenes', x: 'Cinquillo, escoba y brisca. No hace falta conocerlos: la partida guiada aconseja una carta en cada turno y explica por qué. Y debajo, Ferrocarriles del Sur.' },
      { ruta: 'juegos', pestana: 'De música', foco: pagina(':is(.cat-g,.card)'), t: 'De música', x: 'Tocar una melodía conocida leyéndola, descubrir la nota cambiada, repetir un toque de campanas, seguir un ritmo…' },
      { ruta: 'juegos', pestana: 'Todos', foco: pagina('.cat-sel'), t: 'Elegir con los selectores', x: 'Aquí están todos juntos. Con estos cuatro botones la lista se va reduciendo: de memoria o de lógica, con monedas o con carretes, para una persona o para varias…' },
      { ruta: 'juegos', foco: { junto: ['.appbar h1', '.monlink'] }, t: 'Las monedas', x: 'Cuánto da cada juego y por qué. Los que se eligen poco dan más, para que compense variar.' },
      { ruta: 'juegos', foco: ['.appbar .pillbtn', 'Favoritos'], t: 'Tus favoritos', x: 'Marca con una estrella los que más te gusten: saldrán en Inicio, y en Juegos llevarán su estrella.' },
      { ruta: 'juegos', foco: ['.appbar .pillbtn', 'Lo mío'], t: 'Tus fotos y canciones', x: 'Añádelas aquí. Las fotos salen en los juegos de imágenes, en el tema que digas, junto a las de la app o en su lugar. Son solo tuyas: si unes varios dispositivos, pasan de uno a otro, cifradas.' },
    ] },
    { id: 'jugar', n: 'Al abrir un juego', i: I.jugar, paradas: [
      { ruta: 'juego/escondida', foco: '.gs-how', t: 'Sola o con más gente', x: 'Antes de empezar se elige todo. En los juegos que lo permiten, lo primero es si juegas sola o con más gente: personas o vecinos del pueblo.' },
      { ruta: 'juego/escondida', foco: '.gs-th', t: 'La temática', x: 'De qué van las palabras o las imágenes. Es solo ambientación: nunca hace falta saber nada del tema.' },
      { ruta: 'juego/escondida', foco: { junto: ['.gs-body:not([hidden]) .nv-caja', '.gs-body:not([hidden]) .lvinfo'] }, t: 'El nivel', x: 'Es el que te toca, y debajo se lee qué tiene. Sube cuando te sale bien y baja si cuesta. Tócalo para ver por qué estás en ese y qué hace falta para subir.' },
      { ruta: 'juego/escondida', foco: ['.gs-body .lrow', 'reloj'], t: 'Con reloj, si apetece', x: 'Cuenta lo que tardas y guarda tu mejor tiempo. No hay límite ni quita puntos.' },
      { ruta: 'juego/escondida', foco: '.appbar .helpbtn', t: 'Las instrucciones', x: 'Salen antes de empezar, hasta que se ocultan. Después están siempre en este botón. La estrella de al lado lo hace favorito.' },
      { ruta: 'juego/parchis', foco: '.me-sitios', t: 'Los sitios de la mesa', x: 'En los juegos de mesa y de cartas, en cada sitio se pone a una persona o a un vecino del pueblo, que juega solo.' },
      { ruta: 'juego/parchis', foco: '.me-donde', t: 'Aquí o a distancia', x: 'A distancia, cada uno juega en su dispositivo, por turnos y sin tener que coincidir. A quien ya haya jugado contigo le llega la invitación; si no, sale un código para mandárselo.' },
    ] },
    { id: 'solfeo', n: 'Sala de música', i: I.voz, paradas: [
      { ruta: 'inicio', foco: ['.tabbar .tab', 'Música'], t: 'Sala de música', x: 'Para aprender a leer música desde cero y para ensayar una partitura. Se entra por este botón o por su tarjeta de Inicio.' },
      { ruta: 'solfeo', pestana: 'Aprender', foco: pagina('.sol-hero'), t: 'Leer música, desde cero', x: 'Lecciones cortas y con sonido, en seis etapas: de las cinco líneas del pentagrama a cantar tu voz dentro de un coral de Bach. Cada una acaba con unos ejercicios: cuando salen, se abre la siguiente. Y de vez en cuando, un repaso.' },
      { ruta: 'solfeo/leccion/pentagrama', foco: '.sol-son', t: 'Con el sonido que prefieras', x: 'Piano, coro, órgano, cuerda o viento: se cambia con este botón, en cualquier lección. Las partituras llevan el suyo, que se elige en sus Opciones.' },
      { ruta: 'solfeo', pestana: 'Practicar', foco: pagina('.sol-sube'), t: 'Un poco cada día', x: 'Ejercicios que no se acaban: leer, cantar, palmear, escribir lo que se oye. Se van abriendo con las lecciones, y el nivel sube y baja solo, según te va saliendo.' },
      { ruta: 'solfeo', pestana: 'Jugar', foco: pagina('.games'), t: 'Leer música jugando', x: 'Los juegos de música, también aquí a mano, con sus niveles y sus monedas. Si alguno pone una lección, es para cuando llegues a ella, pero se puede jugar igual. En la misión van saliendo según las lecciones que lleves.' },
      { ruta: 'solfeo', pestana: 'Partituras', foco: pagina('.sol-sube'), t: 'Tus partituras', x: 'Añade el PDF de una partitura, si está hecho con un programa de música, y la app la lee y la canta. Es solo tuya. Por Navidad, también la canta el coro del pueblo. Debajo hay cinco corales de Bach para empezar.' },
      { ruta: 'solfeo/obra/navidad', foco: '.at-mez', t: 'Tu voz, por encima de las demás', x: 'Aquí se elige qué se oye: tu voz destacada, solo la tuya, todas, o todas menos la tuya, para cantarla tú. Y en Opciones, arriba, cada voz tiene su volumen.' },
      { ruta: 'solfeo', foco: '.kar-ir', t: 'Karaoke', x: 'Se abre al poner el piano bar en el pueblo. Son dieciocho canciones con la letra que se ilumina a compás: villancicos, zarzuela, ópera y populares. El tono se cambia, y también puedes cantar las tuyas.' },
    ] },
    { id: 'progreso', n: 'Progreso', i: I.progreso, paradas: [
      { ruta: 'estadisticas', pestana: 'Resumen', foco: { junto: [PESTANA, '@.kpis'] }, t: 'Tu progreso', x: 'Los días seguidos, los retos de hoy y el rato que juegas. Solo lo ves tú.' },
      { ruta: 'estadisticas', pestana: 'Resumen', foco: '.segtabs', t: 'Con más detalle', x: 'Las otras pestañas lo cuentan por juegos, por tipos de ejercicio, por temas y por semanas.' },
    ] },
    { id: 'ajustes', n: 'Ajustes', i: I.ajustes, paradas: [
      { ruta: 'ajustes/aspecto', foco: { junto: ['.segtabs', '@>*'] }, t: 'A tu gusto', x: 'Los colores, el modo oscuro, el tipo de letra y su tamaño, el dibujo de fondo y cuánto se mueven las cosas. Se ve al momento.' },
      { ruta: 'ajustes/sonido', foco: '.son', sabe: ['musicaDicho'], t: 'Música y sonidos', x: 'La música de fondo, los efectos y los sonidos del pueblo, cada uno con su interruptor. El de arriba lo apaga todo. Es lo mismo que cambia el altavoz de las demás pantallas.' },
      { ruta: 'ajustes/opciones', foco: '.list.howto', t: 'Cómo se juega', x: 'Cuántos retos trae la misión, si las imágenes de memoria se tapan solas, si se ve el tiempo… Cada opción explica lo que hace.' },
      { ruta: 'ajustes', foco: { junto: [['.lrow', 'Temas'], ['.lrow', 'Tipos de ejercicio'], ['.settings .lrow', 'Juegos']] }, t: 'Qué sale y qué no', x: 'Aquí se decide qué temas salen más o menos y se quitan los juegos que no gusten. En «Juegos» también se pueden abrir todos los que llevan candado.' },
      { ruta: 'ajustes/aparatos', foco: { junto: ['.un-que .btn'] }, t: 'En más de un dispositivo', x: 'Si usas también la tableta o el ordenador, únelos aquí con un código y llevarán lo mismo: pueblos, monedas, niveles, y también tus fotos, tus canciones y tus partituras. Las películas del cine y los ajustes de cada uno no pasan.' },
      { ruta: 'ajustes/copia', foco: '.view .card', t: 'La copia de seguridad', x: 'Lo que haces se guarda aquí dentro. Con una copia no se pierde, aunque se estropee el dispositivo.' },
      { ruta: 'ajustes/acerca', foco: ['.view .btn', 'Buscar actualizaciones'], t: 'Las versiones nuevas', x: 'NurIA avisa sola cuando hay una versión nueva. También se puede buscar desde aquí.' },
      { ruta: 'ajustes', foco: '.vs-abre', t: 'Y esta visita', x: 'Se queda en este botón, para repetirla entera o solo una parte.' },
    ] },
  ],
};

const pueblo = {
  n: 'Visita al pueblo', de: 'la visita al pueblo', otra: 'general',
  portada: ['Te enseño el pueblo', 'Aquí se construye, se pasea, se decora una casa y se crean personajes. Te enseño cada cosa. Puedes parar cuando quieras: otro día sigue por donde iba.'],
  avisa: 'Ofrecerla al entrar en el pueblo',
  fin: ['El pueblo es tuyo', 'Si quieres repasar algo, la visita está en Ajustes y también en los ajustes del pueblo, en «Cómo funciona».'],
  boton: 'Ir al pueblo', final: 'pueblo',
  partes: [
    { id: 'pueblo', n: 'El pueblo', i: I.pueblo, paradas: [
      { ruta: 'pueblo', foco: '.pv-title', t: 'Tu pueblo', x: 'Empieza siendo un cortijo y crece con lo que construyes. Aquí se ven los vecinos que tiene. Al tocarlo, se le cambia el nombre o se empieza otro pueblo.' },
      { ruta: 'pueblo', foco: '.pv-coins', t: 'Las monedas de plata', x: 'Se ganan jugando y leyendo, y con ellas se construye. Al tocarlas se ve de dónde salen.' },
      { ruta: 'pueblo', foco: '.pv-tools', claro: 1, sabe: ['puebloVisto'], t: 'Mirarlo por todos lados', x: 'Un dedo mueve el pueblo, y con dos se acerca, se gira y se inclina. También se puede con estos botones.', xr: 'Arrastra para mover el pueblo y usa la rueda para acercarlo. También se puede acercar y girar con estos botones.' },
      { ruta: 'pueblo', antes: PASEANDO, foco: '.pv-modos', t: 'Pasear o construir', x: 'Paseando, al tocar el pueblo eliges adónde ir, las veces que quieras. Construyendo, pones, mueves y quitas cosas. Al entrar siempre estás paseando.' },
      { ruta: 'pueblo', antes: PASEANDO, foco: '.gt-nombres .pin', opcional: 1, sabe: ['puebloGuia'], t: 'Aquí estás tú', x: 'Este es tu personaje. Toca un sitio del pueblo y allí que va, andando por las calles. Puedes verlo desde arriba o en primera persona, y cambiar por el camino.' },
      { ruta: 'pueblo', antes: PASEANDO, foco: '.pa', t: 'Accesos directos', x: 'Tu casa, lo primero, y los sitios principales del pueblo. En «Ver todos» están los demás: con la estrella marcas tus favoritos, y saldrán aquí.' },
      { ruta: 'pueblo', antes: PASEANDO, foco: ['.pv-ir button', 'Vista en primera persona'], opcional: 1, t: 'Vista en primera persona', x: 'Baja a la calle y mira el pueblo con tus ojos. Separando dos dedos acercas lo que miras. Los vecinos saludan, y se entra en casi todos los edificios. Dentro se puede pedir: pan en el horno, un café en el bar, unos churros…', xr: 'Baja a la calle y mira el pueblo con tus ojos. Con la rueda del ratón acercas lo que miras. Los vecinos saludan, y se entra en casi todos los edificios. Dentro se puede pedir: pan en el horno, un café en el bar, unos churros…' },
      { ruta: 'pueblo', foco: '.en-chip', sabe: ['encargosVisto'], t: 'Eres la alcaldesa', x: 'En la agenda están la misión de hoy, los encargos y lo que hay en el pueblo: el cine, el teatro, el partido y las fiestas que vienen. También puedes convocar una verbena o un concierto. Y los vecinos: son treinta y tres, y cada uno, al ayudarle, abre un juego.' },
      { ruta: 'pueblo', foco: '.en-sig', opcional: 1, sabe: ['encargosVisto'], t: 'Lo siguiente', x: 'Aquí se lee siempre qué toca ahora. Al tocarlo, te lleva. Con la misión de hoy se abre una tienda o un servicio nuevo, uno al día. Si un día no juegas, te espera.' },
      { ruta: 'pueblo', antes: PASEANDO, foco: '.pa-cosecha', opcional: 1, t: 'La cosecha', x: 'Si hay campos sembrados, una vez al día dan unas monedas.' },
    ] },
    { id: 'construir', n: 'Construir', i: I.construir, paradas: [
      { ruta: 'pueblo', foco: '.pv-modos [data-modo=construir]', t: 'Construir', x: 'Con este botón sale el catálogo, con todo lo que se puede poner: casas, tiendas, iglesias, plazas, calles, ríos y cerros.' },
      { ruta: 'pueblo', bandeja: CATALOGO, foco: '.pv-tray', t: 'Elegir y colocar', x: 'Cada pestaña es un grupo. Se elige un edificio y se arrastra a su sitio. Las tiendas y los servicios se abren con la misión de hoy; las casas grandes, cuando hay más vecinos.' },
      { ruta: 'pueblo', bandeja: CATALOGO, pulsa: ['.pv-tab', 'Calles'], foco: '.pv-tray', t: 'Calles y plazas', x: 'Se dibujan con el dedo: las calles, rectas o en curva y hacia donde quieras, y las plazas, rodeando el sitio. Con «Cuadrícula» se ajustan a las casillas. Ya hechas, tócalas para ponerles nombre o cambiarles el suelo.', xr: 'Se dibujan arrastrando: las calles, rectas o en curva y hacia donde quieras, y las plazas, rodeando el sitio. Con «Cuadrícula» se ajustan a las casillas. Ya hechas, tócalas para ponerles nombre o cambiarles el suelo.' },
      { ruta: 'pueblo', bandeja: CATALOGO, pulsa: ['.pv-tab', 'Casas'], foco: ['.pv-medida', 'Casas a medida'], tresD: 1, t: 'Casas pegadas', x: 'Arrastra a lo largo de una calle y salen casas sin huecos entre ellas, también en las curvas. Luego, a cada una se le cambian el tejado, los colores, las ventanas, los balcones o el patio.' },
      { ruta: 'pueblo', bandeja: CATALOGO, pulsa: ['.pv-tab', 'Plazas y ocio'], asoma: ['.pv-card', 'Piano bar'], foco: '.pv-tray', t: 'Cine, teatro y piano bar', x: 'En el cine echan películas de verdad, o la que tú pongas, y en el teatro, ópera y zarzuela. En el piano bar eliges qué suena y, al ponerlo, se abre el karaoke.' },
      { ruta: 'pueblo', foco: '.pv-modos [data-modo=construir]', claro: 1, t: 'Cambiar lo que ya está', x: 'Construyendo, al tocar un edificio se puede girar, mover, quitar o ponerle nombre. Y al tocar el campo de alrededor, el pueblo se amplía hacia ese lado. Si para crecer hace falta algo, se lee arriba.' },
      { ruta: 'pueblo', bandeja: ['.pv-tool[aria-label="Ajustes y ayuda"]', '.pv-tray.m-opts'], foco: '.pv-tray', sabe: ['puebloOido'], t: 'Las fiestas y los ajustes', x: 'Navidad, la cabalgata de Reyes, Semana Santa, la feria y la romería llegan en su fecha, o cuando tú quieras. Y en julio de 2027, la coronación de la Virgen. Por Navidad, si hay plaza, el coro da en ella tres conciertos al día: tócalo para ver a qué horas o para empezar uno cuando quieras. Aquí se cambian también la hora del día, el sonido y la dificultad.' },
      { ruta: 'pueblo', antes: PASEANDO, foco: ['.pa button', 'Mi casa'], tresD: 1, opcional: 1, t: 'Mi casa', x: 'Al volver a «Pasear» salen los accesos directos. Con el primero se entra en tu casa. Vamos a verla.' },
    ] },
    { id: 'casa', n: 'Tu casa', i: I.casa, tresD: 1, paradas: [
      { ruta: 'casa', foco: '.cs-salas', t: 'Tu casa por dentro', x: 'Cada botón es una habitación, y «Toda la casa» la enseña entera.' },
      { ruta: 'casa', foco: '.pv-bar .pv-build', t: 'Amueblar', x: 'Camas, sillas, armarios, lámparas, cuadros, macetas… Al tocar un mueble que ya está, se mueve, se gira o se cambia.' },
      { ruta: 'casa', bandeja: ['.cs-refo', '.pv-tray:not([hidden])'], foco: '.pv-tray', t: 'Hacer reformas', x: 'Suelos, paredes, techos, zócalos y cortinas, en una habitación o en toda la casa.' },
      { ruta: 'casa', foco: '.cs-anda', sabe: ['casaVista'], t: 'Andar por ella y usar las cosas', x: 'La casa también se recorre en primera persona, y por la puerta se sale a la calle. Toca la cocina, la mesa, la cama o el armario y los usas. Y a quien esté en casa, tócalo y pídele algo.' },
      { ruta: 'casa', foco: '.pv-title', t: 'Mudarse', x: 'Al tocar aquí salen las demás casas, por si algún día quieres una más grande. Y en «Construir», «Casas», se pone en el pueblo, igual por fuera que por dentro.' },
    ] },
    { id: 'gente', n: 'Personajes', i: I.gente, tresD: 1, paradas: [
      { ruta: 'personajes', foco: '.pj-lista', t: 'Tú y quien tú quieras', x: 'Aquí se llega desde el pueblo, paseando, con el botón «Personajes». La primera figura eres tú, y con «Nuevo» se crean más, que viven en el pueblo o en tu casa.' },
      { ruta: 'personajes', bandeja: ['.pv-bar .pv-build', '.pv-tray.m-edita'], pulsa: ['.pv-tab', 'Cara'], foco: '.pv-tray', t: 'La cara', x: 'La forma, los ojos, las cejas, la nariz, la boca, las arrugas… Con paciencia, se parece a quien tú quieras.' },
      { ruta: 'personajes', bandeja: ['.pv-bar .pv-build', '.pv-tray.m-edita'], pulsa: ['.pv-tab', 'Cuerpo'], foco: '.pv-tray', t: 'El cuerpo', x: 'La edad, la estatura, la complexión y el tono de piel. Casi todo se cambia moviendo una barra.' },
      { ruta: 'personajes', bandeja: ['.pv-bar .pv-build', '.pv-tray.m-edita'], pulsa: ['.pv-tab', 'Ropa'], foco: '.pv-tray', t: 'Pelo, ropa y andares', x: 'En las otras pestañas están el peinado, la ropa con sus telas y colores, los conjuntos ya hechos, que también cambian de color, y hasta la manera de andar. Lo que lleva un número se consigue con carretes, y antes se puede probar puesto.' },
      { ruta: 'personajes', foco: ['.pv-bar button', 'Familia'], t: 'Tu familia', x: 'Pareja, hijos, hermanos, padres y abuelos: se parecen entre ellos y pasean juntos. Con «Nuevo», «Una familia», se crea una entera de una vez.' },
      { ruta: 'personajes', foco: ['.pv-bar button', 'Nombre y más'], t: 'Su nombre y dónde vive', x: 'Aquí se le pone nombre y se decide si vive en el pueblo, contigo o se queda guardado.' },
    ] },
  ],
};

export const VISITAS = { general, pueblo };
