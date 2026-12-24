// Palabra intrusa: dificultad|palabras que van juntas|intrusas|qué tienen en común las demás|razón falsa que tienta|por qué sobra la intrusa
// Todas parecen encajar: la gracia está en dar con lo que las une. En cada partida salen unas cuantas de las buenas y una intrusa.
// Lo que une a un grupo no puede valer para la intrusa, ni la razón falsa ser verdad de todas las buenas y solo de ellas.
export const BANCO = `
1|peine, ajo, sierra, cremallera, tenedor, engranaje|martillo|Tienen dientes|Son herramientas|El martillo tiene mango y cabeza, pero no dientes
1|aguja, queso, puente, cerradura, huracán, tigre|botón|Tienen ojo, o más de uno|Se usan para coser|El botón tiene agujeros, no ojos
1|libro, árbol, puerta, ventana, cuaderno, cuchillo|pincel|Tienen hojas|Se hacen con madera|El pincel tiene pelos y mango, pero no hojas
1|mesa, silla, araña, cangrejo, cama, banco|serpiente|Tienen patas|Son muebles|La serpiente se arrastra: no tiene patas
1|botella, camisa, jirafa, jersey, vasija|pantalón|Tienen cuello|Son prendas de vestir|El pantalón tiene cintura y perneras, no cuello
1|lámpara, página, montaña, copa, foto|mesa|Tienen pie|Están en el salón|La mesa tiene patas, no pie
1|alfiler, clavo, ajo, cerilla, tornillo|aguja|Tienen cabeza|Pinchan|La aguja tiene ojo y punta, pero no cabeza
1|avión, mosca, sombrero, ángel, palacio|cometa|Tienen alas|Van por el aire|La cometa vuela, pero no tiene alas
1|piano, avión, perro, cometa, vestido de novia|violín|Tienen cola|Son instrumentos|El violín tiene mástil y cuerdas, no cola
1|sillón, río, cruz, grúa, candelabro|taburete|Tienen brazos|Sirven para sentarse|El taburete no tiene brazos ni respaldo
1|tío, primo, abuelo, sobrino, hermano, nieto|cuñado, suegro, yerno|Son familia de sangre|Son mayores que tú|Ese parentesco viene de una boda, no de la sangre
1|delfín, ballena, foca, orca, manatí|tiburón|Son mamíferos|Son peces|El tiburón es un pez y respira por branquias
1|hormiga, abeja, mosca, escarabajo, libélula, grillo|araña|Son insectos, con seis patas|Todos vuelan|La araña tiene ocho patas y no es un insecto
1|un paseo, un beso, un susto, la lata, una vuelta|una siesta|Van detrás de «dar»|Son cosas agradables|La siesta se echa o se duerme, no se da
1|la mesa, la lavadora, la tele, pegas, un huevo|la cama|Van detrás de «poner»|Son tareas de la casa|La cama se hace, no se pone
1|la cama, la compra, la maleta, cola, las paces|la mesa|Van detrás de «hacer»|Son tareas de la casa|La mesa se pone o se quita, no se hace
1|el tren, la paciencia, el hilo, la cabeza, el norte|la risa|Van detrás de «perder»|Son viajes|La risa da o entra, no se pierde
1|enero, marzo, mayo, julio, agosto, octubre|septiembre, junio, noviembre|Tienen treinta y un días|Son meses de calor|Ese mes solo tiene treinta días
1|naranja, rosa, violeta, lila, malva|margarita|También son nombres de colores|Son flores|La margarita es blanca y amarilla, pero no da nombre a un color
1|rosa, pilar, consuelo, dolores, ángel, mercedes|clavel|También son nombres de persona|Son cosas de iglesia|Nadie se llama Clavel
1|lustro, década, siglo, quincena, milenio, semestre|docena|Miden el tiempo|Son grupos de diez|La docena cuenta cosas, no tiempo
1|ladrar, maullar, relinchar, balar, croar, mugir|galopar|Son voces de animales|Son cosas de caballos|Galopar es correr, no una voz
1|potro, ternero, cachorro, lechón, cordero, pollito|mulo|Son crías|Son animales de carga|El mulo es un animal adulto
1|higuera, nogal, peral, olivo, almendro, naranjo|castaña|Son árboles|Son frutos de otoño|La castaña es el fruto; el árbol es el castaño
1|gorra, boina, sombrero, turbante, montera|bufanda|Se llevan en la cabeza|Son de abrigo|La bufanda va al cuello
1|silla, sofá, taburete, butaca, mecedora, banco|repisa|Sirven para sentarse|Tienen respaldo|En la repisa se ponen cosas, no personas
1|freír, cocer, asar, guisar, hornear|amasar|Se hacen con calor|Se hacen con aceite|Para amasar solo hacen falta las manos
1|llovizna, chaparrón, aguacero, chubasco, tormenta|escarcha|Son formas de llover|Son cosas del invierno|La escarcha es rocío helado: no cae como la lluvia
1|rebaño, enjambre, manada, bandada, piara, jauría|establo|Son grupos de animales|Son sitios donde viven animales|El establo es el lugar, no el grupo
1|sardina, merluza, dorada, atún, lenguado|gamba|Son pescados|Son mariscos|La gamba es un marisco
1|volante, freno, embrague, claxon, retrovisor|timón|Son partes del coche|Sirven para girar|El timón es del barco
1|lápiz, tiza, bolígrafo, pluma, rotulador|goma|Sirven para escribir|Se guardan en un estuche|La goma sirve para borrar lo escrito
1|codo, rodilla, muñeca, tobillo, hombro|muslo|Son articulaciones: por ahí nos doblamos|Son partes de la pierna|El muslo es un músculo entre dos articulaciones
1|violín, guitarra, arpa, bandurria, laúd|flauta|Tienen cuerdas|Se tocan con los dedos|La flauta es de viento
1|perejil, laurel, orégano, tomillo, romero|sal|Son hojas o plantas para dar sabor|Son picantes|La sal es un mineral, no una planta
1|reír, llorar, gritar, suspirar, bostezar|estornudo|Son verbos|Se hacen con la boca|«Estornudo» es un nombre; el verbo es «estornudar»
1|zapatilla, bota, sandalia, alpargata, zueco|calcetín|Son calzado|Se llevan en verano|El calcetín va dentro del calzado
1|la pata, prisa, miedo, un gol, ruido|la mesa|Van detrás de «meter»|Son cosas del fútbol|La mesa se pone
1|cocina, dormitorio, salón, pasillo, baño|azotea|Están dentro de la casa|Tienen puerta|La azotea está al aire libre
1|leche, zumo, caldo, café, vinagre|harina|Son líquidos|Se toman en el desayuno|La harina es un polvo
1|ayer, anteayer, anoche, antaño, antes|mañana|Hablan de lo que ya ha pasado|Son días de la semana|Mañana está por llegar
1|centímetro, kilómetro, milímetro, decámetro, hectómetro|termómetro|Miden lo largo que es algo|Son aparatos de medir|El termómetro es un aparato y mide la temperatura
1|uñas, pelo, bigote, barba, flequillo|orejas|Se cortan cuando crecen|Están en la cabeza|Las orejas no se cortan, por suerte
1|nevera, hielo, abanico, ventilador, sombra|manta|Sirven para estar o ponerse más frescos|Son aparatos de la casa|La manta da calor
1|tambor, campana, maracas, castañuelas, pandereta|trompeta|Suenan al golpearlas o agitarlas|Son instrumentos de cuerda|A la trompeta hay que soplarle
1|pan, barro, ladrillo, bizcocho, cerámica|helado|Pasan por el horno|Son cosas de comer|El helado va al congelador
1|globo, neumático, colchoneta, balón, flotador|cometa|Se hinchan|Son juguetes|La cometa solo necesita viento
1|faro, vela, bombilla, linterna, farola|espejo|Dan luz propia|Son cosas del mar|El espejo solo devuelve la luz que le llega
1|rey, dama, caballo, torre, alfil, peón|sota|Son piezas del ajedrez|Son cartas de la baraja|La sota es de la baraja
1|guante, calcetín, zapato, pendiente, manopla|bufanda|Van a pares|Son de invierno|Bufanda se lleva solo una
1|hielo, mantequilla, vela, chocolate, nieve|papel|Se derriten con el calor|Son cosas frías|El papel arde, pero no se derrite
1|cuchilla, navaja, bisturí, tijeras, guadaña|martillo|Cortan|Son herramientas del campo|El martillo golpea
2|agua, alma, águila, hacha, aula|aroma|Son femeninas, aunque lleven «el»|Se pueden oler|«El aroma» es masculino de verdad: los aromas
2|problema, mapa, clima, planeta, día|diadema|Son masculinas, aunque acaben en «a»|Tienen que ver con la Tierra|Se dice «la diadema»
2|mano, moto, foto, polio, libido|faro|Son femeninas, aunque acaben en «o»|Son palabras recortadas|«El faro» es masculino
2|paraguas, crisis, lunes, virus, abrelatas|autobús|Se escriben igual en singular y en plural|Son palabras compuestas|El plural es «autobuses»
2|sierra, lima, gato, pico, paleta, llave|cabra|Son también herramientas|Son también animales|La cabra es solo un animal
2|falda, manga, capa, chaqueta, solapa, cuello|collar|Son prendas o partes de una prenda|Rodean el cuello|El collar es una joya
2|capital, cura, cometa, orden, frente, pendiente|cantante|Cambian de significado con «el» y con «la»|Son personas|«El cantante» y «la cantante» hacen lo mismo
2|término, depósito, círculo, diálogo, capítulo|sábado|Sin tilde también son una palabra: «termino», «circulo»|Son partes de un libro|«Sabado», sin tilde, no existe
2|vaca, hola, tuvo, hierba, votar|vela|Suenan igual que otra palabra que se escribe distinto|Se escriben con uve|No hay ninguna «bela»
2|inútil, incapaz, injusto, inmóvil, infeliz|inquilino|El «in-» del principio quiere decir «no»|Describen a personas|En «inquilino» no se niega nada
2|deshacer, desatar, desmontar, destapar, desandar|desear|El «des-» del principio quita o da marcha atrás|Se hacen con las manos|Desear no es dar marcha atrás a nada
2|sacacorchos, rascacielos, saltamontes, girasol, cortacésped|sacerdote|Están hechas con dos palabras|Sirven para cortar o sacar|«Sacerdote» no es «sacar» más otra palabra
2|parasol, paragolpes, paracaídas, paraguas, pararrayos|paraíso|Sirven para parar algo|Protegen de la lluvia|El paraíso no para nada
2|corazón, jabón, melón, camión, ratón|sillón|Parecen aumentativos, pero no lo son|Son cosas pequeñas|El sillón sí es una silla más grande
2|delito, apetito, requisito, favorito, circuito|pajarito|Parecen diminutivos, pero no lo son|Son cosas prohibidas|Un pajarito sí es un pájaro pequeño
2|toro, caballo, carnero, hombre, yerno|león|Su femenino es otra palabra distinta|Son animales de granja|Del león sale «leona», casi la misma palabra
2|vino, río, traje, nada, cuento, camino|puente|También son formas de un verbo|Tienen que ver con el agua|No hay ningún verbo que dé «puente»
2|dominó, reloj, mirada, farola, solapa|camino|Empiezan por una nota musical|Llevan una nota al final|Ninguna nota empieza por «ca»
2|globo, prisa, plata, coro, trama|cielo|Sin la primera letra queda otra palabra|Tienen cinco letras|«Ielo» no significa nada
2|amor, azar, animal, sabor, asir, abad|color|Al revés se lee otra palabra|Acaban en erre o en ele|«Roloc» no significa nada
2|oso, reconocer, radar, somos, seres, salas|sosas|Se leen igual del derecho y del revés|Llevan alguna ese|Del revés se lee «sasos»
2|murciélago, eucalipto, educación, republicano, ayuntamiento|mariposa|Llevan las cinco vocales|Son animales o plantas|A la mariposa le faltan la «e» y la «u»
2|bronceado, entonces, doncella, concejo, concepto|cuento|Esconden el número once|Empiezan por «con»|Dentro de «cuento» no hay ningún once
2|familia, milagro, similar, humilde, asimilar|minuto|Esconden el número mil|Empiezan por «mi»|En «minuto» no hay ningún mil
2|paciente, ciencia, suficiente, conciencia, eficiencia|quinientos|Esconden el número cien|Son cosas de médicos|En «quinientos» no aparece «cien»
2|vacaciones, pulgada, zapato, toronja, monosílabo, osadía|gallina|Esconden un animal que no tiene nada que ver|Son animales de granja|La gallina no esconde nada: ella es el animal
2|hermano, manopla, caracol, codorniz, bocadillo|rodeo|Esconden una parte del cuerpo|Son animales|En «rodeo» no hay ninguna parte del cuerpo
2|el sol, el pelo, café, nota, una decisión|un vistazo|Van detrás de «tomar»|Se hacen por la mañana|El vistazo se echa
2|una siesta, una mano, raíces, humo, la culpa|un paseo|Van detrás de «echar»|Son cosas del campo|El paseo se da
2|el hielo, una promesa, el silencio, un récord, filas|un secreto|Van detrás de «romper»|Se hacen en silencio|El secreto se guarda o se cuenta, no se rompe
2|silencio, cama, rencor, las apariencias, un secreto|memoria|Van detrás de «guardar»|Son cosas de enfermos|Memoria se hace
2|razón, gafas, la contraria, la cuenta, ventaja|caso|Van detrás de «llevar»|Se hacen en una discusión|Caso se hace
2|peligro, riesgo, la voz, las cortinas, prisa|pena|Van detrás de «correr»|Son cosas malas|Pena se da
2|el pelo, el césped, la luz, por lo sano, la leche|el viento|Van detrás de «cortar»|Son cosas naturales|El viento sopla o amaina: nadie lo corta
2|página, lista, hambre, el rato, la aspiradora|asco|Van detrás de «pasar»|Son cosas del colegio|El asco se da o se tiene
2|la voz, el castigo, sospechas, la sesión, pesas|confianza|Van detrás de «levantar»|Son cosas de un juez|La confianza se da o se gana
2|la toalla, la basura, un dado, un penalti, una piedra|un gol|Van detrás de «tirar»|Son cosas del deporte|El gol se marca o se mete
2|pocilga, gallinero, cuadra, perrera, palomar|madriguera|Las construyen las personas|Son sitios donde duermen animales|La madriguera la hace el propio animal
2|brisa, cierzo, levante, poniente, tramontana|marea|Son vientos|Son cosas del mar|La marea es la subida y la bajada del agua
2|carpintero, ebanista, tonelero, tallista, leñador|herrero|Trabajan con madera|Hacen muebles|El herrero trabaja el hierro
2|buey, juez, diez, fiel, miau|país|Tienen una sola sílaba|Tienen cuatro letras|«País» tiene dos: pa-ís
2|joven, imagen, examen, crisis, virus|reloj|Se pronuncian con fuerza en la penúltima sílaba|Son cosas de médicos|En «reloj» la fuerza va en la última
2|pared, feliz, ciudad, papel, amistad|árbol|Se pronuncian con fuerza en la última sílaba|Acaban en ele o en de|En «árbol» la fuerza va en la primera
2|sábana, batalla, campana, cáscara, palabra|panorama|Solo llevan la vocal «a»|Llevan tilde|En «panorama» hay una «o»
2|marea, marino, marisma, marejada, submarino|marido|Vienen de «mar»|Son cosas de barcos|El marido no viene del mar, salvo que sea marinero
2|panadero, empanada, panecillo, panera, compañero|pantalla|Vienen de «pan»|Son cosas de comer|«Pantalla» no viene del pan; «compañero» sí: es con quien se comparte
2|librería, librero, libreta, librito, librillo|libertad|Vienen de «libro»|Vienen de «libre»|«Libertad» viene de «libre», no de «libro»
2|fila, taquilla, butaca, entreacto, telón|partitura|Son cosas de un teatro|Son partes del escenario|La partitura es de los músicos, no de la sala
2|corona, libra, peso, real, duro|quintal|También son monedas|Son medidas de peso|El quintal es una medida de peso y nada más
2|piña, manzana, granada, mora, lima|ciruela|También significan otra cosa que no se come|Son frutas de verano|La ciruela es solo una fruta
2|muñeca, planta, palma, gemelo, yema|tobillo|Son partes del cuerpo y también otra cosa|Son partes de la pierna|«Tobillo» solo es una parte del cuerpo
2|ratón, ventana, red, nube, virus|gaviota|Son también cosas de la informática|Son cosas del aire|La gaviota sigue siendo solo un pájaro
2|estrella, planeta, cometa, luna, satélite|horizonte|Son cuerpos del cielo|Brillan con luz propia|El horizonte es una línea que no está en ningún sitio
2|vela, ancla, mástil, quilla, timón|remolque|Son partes de un barco|Se usan en el puerto|El remolque va detrás, no es parte del barco
2|coser, zurcir, hilvanar, bordar, pespuntear|planchar|Se hacen con aguja e hilo|Se hacen con la ropa mojada|Para planchar no hace falta hilo
2|susurrar, murmurar, musitar, cuchichear, bisbisear|vocear|Son hablar bajito|Son hablar mal de alguien|Vocear es dar voces
2|trotar, correr, galopar, esprintar, volar|pasear|Son ir deprisa|Son cosas de caballos|Pasear es ir sin prisa
2|tulipán, clavel, azucena, jazmín, geranio|hiedra|Dan flores que se regalan o se lucen|Trepan por la pared|De la hiedra se lucen las hojas, no las flores
2|alcalde, juez, rey, presidente, director|vecino|Son cargos|Son personas elegidas por votación|Ser vecino no es un cargo
2|puntual, casual, genial, normal, mortal|señal|Sirven para describir a alguien o algo|Son cosas buenas|«Señal» es un nombre: no se puede ser «muy señal»
2|colofón, epílogo, desenlace, remate, broche|prólogo|Van al final|Son partes de un libro|El prólogo va al principio
2|alba, aurora, amanecer, albor, madrugada|ocaso|Son del principio del día|Son horas con el cielo rojo|El ocaso es la puesta de sol
2|cabezota, bocazas, manazas, narizotas, orejudo|zampabollos|Llaman a alguien por una parte de su cuerpo|Son personas que comen mucho|«Zampabollos» va por lo que come
2|cardiólogo, geólogo, biólogo, zoólogo, psicólogo|diálogo|Son personas que estudian algo|Son médicos|El diálogo es una conversación
2|pluma, cabo, banco, bota, cola, copa|bolígrafo|Tienen varios significados|Sirven para escribir|Un bolígrafo es solo un bolígrafo
2|zorro, lince, burro, gallina, víbora, cerdo|cebra|Se usan para decir cómo es una persona|Son animales de granja|De nadie se dice que sea una cebra
2|cebolla, alcachofa, lechuga, repollo, puerro|patata|Están hechas de capas|Hacen llorar|La patata es toda igual por dentro
2|zanahoria, rábano, remolacha, nabo, boniato|calabacín|Crecen bajo tierra|Son de color rojo o naranja|El calabacín crece al aire, junto a la flor
2|ajedrez, damas, parchís, oca, tres en raya|dominó|Se juegan en un tablero|Se juegan con dados|El dominó se juega sobre la mesa, sin tablero
2|fútbol, baloncesto, balonmano, hockey, waterpolo|voleibol|Se marca metiendo la pelota en un sitio|Se juegan con las manos|En el voleibol hay que tirarla al suelo del otro campo
2|tenis, pádel, bádminton, pimpón, frontenis|golf|Se juegan con raqueta o con pala|Se juegan con una red en medio|En el golf se usa un palo
2|sombra, eco, humo, luz, voz|arena|No se pueden coger con la mano|Son cosas de la noche|Un puñado de arena sí se puede coger
2|cima, cumbre, cúspide, cénit, apogeo|ladera|Son el punto más alto|Son partes de una montaña|La ladera es la cuesta que lleva arriba
2|abismo, sima, precipicio, barranco, despeñadero|colina|Tienen una buena caída|Son sitios altos|La colina es una cuesta suave
2|fulgor, destello, resplandor, centelleo, brillo|penumbra|Son luz|Son cosas del cielo de noche|La penumbra es casi oscuridad
2|remiendo, parche, arreglo, apaño, reparación|adorno|Sirven para lo que está roto|Son cosas de costura|El adorno se pone donde no hacía falta nada
2|médico, doctor, cirujano, galeno, pediatra|boticario|Tratan a los enfermos|Trabajan en la farmacia|El boticario prepara y vende las medicinas
3|locuaz, parlanchín, hablador, charlatán, dicharachero|elocuente|Hablan mucho|Hablan bien|El elocuente habla bien, aunque diga poco
3|avaro, tacaño, roñoso, cicatero, agarrado|austero|No sueltan un euro por egoísmo|Viven con poco|El austero vive con poco porque quiere, y no por tacañería
3|efímero, fugaz, pasajero, transitorio, momentáneo|repentino|Duran poco|Llegan de golpe|Lo repentino llega sin avisar, pero puede durar mucho
3|terco, obstinado, tozudo, testarudo, contumaz|taciturno|No dan su brazo a torcer|Están de mal humor|El taciturno habla poco, pero puede ceder
3|lacónico, conciso, escueto, sucinto, parco|prolijo|Usan pocas palabras|Usan palabras difíciles|El prolijo se extiende demasiado
3|indolente, holgazán, gandul, haragán, vago|lento|No quieren trabajar|Van despacio|El lento tarda, pero trabaja
3|ira, cólera, furia, rabia, enojo|rencor|Son enfados del momento|Son enfados que duran años|El rencor se guarda mucho tiempo
3|cauto, precavido, prudente, cauteloso, previsor|tímido|Miran bien antes de actuar|Tienen miedo de la gente|El tímido no calcula riesgos: le da vergüenza
3|aroma, fragancia, perfume, bálsamo, esencia|tufo|Huelen bien|Se compran en frascos|El tufo huele mal
3|diminuto, minúsculo, ínfimo, exiguo, menudo|angosto|Son muy pequeños|Son muy finos|Angosto es estrecho, y puede ser larguísimo
3|astuto, sagaz, ladino, pícaro, taimado|erudito|Tienen picardía|Han leído mucho|El erudito sabe mucho, pero igual lo engañan
3|colosal, ingente, descomunal, titánico, gigantesco|grandilocuente|Son enormes de tamaño|Son importantes|Grandilocuente es una forma de hablar
3|diáfano, nítido, claro, cristalino, transparente|brillante|Dejan ver bien|Dan luz|Lo brillante deslumbra, y a veces no deja ver
3|perplejo, atónito, estupefacto, pasmado, boquiabierto|despistado|Se han quedado asombrados|No se enteran de nada|El despistado no está asombrado, sino en otra cosa
3|vetusto, añejo, arcaico, ancestral, remoto|raído|Son muy antiguos|Están estropeados|Lo raído está gastado, aunque sea de ayer
3|ímprobo, arduo, penoso, trabajoso, laborioso|prolongado|Cuestan mucho esfuerzo|Tardan mucho|Lo prolongado dura, pero puede no costar nada
3|mendaz, embustero, trolero, falaz, farsante|escéptico|Engañan|No se fían de nadie|El escéptico duda de lo que oye, no miente
3|altivo, soberbio, engreído, arrogante, altanero|ambicioso|Se creen más que los demás|Quieren tener más que nadie|El ambicioso quiere más, pero no por eso se cree mejor
3|añorar, extrañar, echar de menos, echar en falta, suspirar por|envidiar|Son sentir la falta de algo o de alguien|Son querer lo que es de otro|Se envidia lo que tiene otro, no lo que falta
3|mitigar, aliviar, paliar, atenuar, calmar|curar|Hacen que duela menos|Quitan el mal del todo|Curar acaba con el mal; las demás solo lo suavizan
3|otear, divisar, avistar, columbrar, vislumbrar|intuir|Se hacen con los ojos|Son adivinar algo|Intuir es sospecharlo sin haber visto nada
3|asentir, acceder, consentir, transigir, conceder|disentir|Son decir que sí|Son cosas del corazón|Disentir es no estar de acuerdo
3|hojear, ojear, leer, repasar, consultar|escribir|Se hacen con un libro ya hecho|Se hacen deprisa|Escribir es hacerlo, no usarlo
3|nupcias, víveres, enseres, añicos, andurriales|pantalones|Solo se usan en plural|Son cosas de una casa|«Pantalón» también se dice en singular
3|hola, hasta, hecho, honda, hojear, huso|huevo|Sin la hache también son una palabra: «ola», «asta»|Son formas de un verbo|«Uevo» no existe
3|público, líquido, médico, cálculo, árbitro, número|plátano|Si la tilde cambia de sitio, salen otras palabras: «publico», «publicó»|Son cosas de la escuela|No existen «platano» ni «platanó»
3|sobre, bajo, para, entre, contra|desde|Son preposiciones y, además, otra cosa: un sobre, el piso bajo|Dicen dónde está algo|«Desde» solo es una preposición
3|luna de miel, media naranja, cabeza de turco, patas de gallo, lengua de gato|zumo de naranja|No son lo que dicen al pie de la letra|Se comen o se beben|El zumo de naranja es justo eso
3|tomar el pelo, meter la pata, estirar la pata, costar un ojo, dar la lata|cortar el pelo|No quieren decir lo que parecen|Son cosas del cuerpo|Cortar el pelo es, sin más, cortar el pelo
3|dar calabazas, poner verde, hacer novillos, ir al grano, irse por las ramas|regar las plantas|No tienen nada que ver con el campo|Son tareas del huerto|Regar las plantas sí es regarlas
3|pan comido, coser y cantar, chupado, tirado, sencillo|en ayunas|Quieren decir que algo es fácil|Tienen que ver con la comida|Estar en ayunas es no haber comido
3|en un santiamén, en un periquete, volando, de golpe, enseguida|de higos a brevas|Quieren decir «muy deprisa»|Tienen que ver con la comida|«De higos a brevas» es muy de tarde en tarde
3|a cántaros, a mares, a chuzos, a chorros, con ganas|a cuentagotas|Sirven para decir que llueve mucho|Llevan agua|A cuentagotas es muy poco a poco
3|estar en Babia, estar en la luna, estar en las nubes, estar a por uvas, pensar en musarañas|estar al loro|Son andar distraído|Son estar lejos de casa|Quien está al loro no se distrae
3|caer redondo, quedarse frito, planchar la oreja, echar una cabezada, coger el sueño|quedarse helado|Son dormir|Son ponerse enfermo|Quedarse helado es de frío o de sorpresa
3|no pegar ojo, contar ovejas, dar mil vueltas, desvelarse, estar en vela|echar una cabezada|Son no poder dormir|Son dormir poco rato|Echar una cabezada sí es dormir
3|hablar por los codos, no callar, dar la paliza, enrollarse, irse de la lengua|morderse la lengua|Son hablar de más|Son hacerse daño|Morderse la lengua es callarse
3|estar sin blanca, no tener un duro, estar a dos velas, andar justo, estar pelado|estar forrado|Son no tener dinero|Son tener frío|Estar forrado es tener de sobra
3|jamás, nunca, nadie, tampoco, ninguno|apenas|Niegan del todo|Hablan del tiempo|Apenas es casi nada, no nada
3|quizá, acaso, tal vez, igual, a lo mejor|sin duda|Dejan la duda abierta|Son formas de decir que no|«Sin duda» lo da por seguro
3|sin embargo, aunque, pero, no obstante, ahora bien|por eso|Llevan la contraria a lo que se acaba de decir|Suman una idea más|«Por eso» saca una consecuencia
3|caducar, prescribir, vencer, expirar, cumplirse|ganar|Son llegar al final del plazo|Son cosas de un combate|Ganar no tiene que ver con ningún plazo
3|biblioteca, discoteca, filmoteca, pinacoteca, hemeroteca|hipoteca|Son sitios donde se guardan cosas|Son sitios para leer|La hipoteca se paga; no es ningún sitio
3|telaraña, bocacalle, sobremesa, mediodía, altavoz|maravilla|Están hechas con dos palabras|Son lugares|«Maravilla» no es la unión de «mar» y «villa»
3|submarino, subterráneo, subsuelo, subrayar, subtítulo|subida|El «sub-» del principio quiere decir «debajo»|Son cosas del mar|«Subida» viene de «subir»: no es ir por debajo
3|bisabuelo, bisnieto, bimestre, bicicleta, bilingüe|bisagra|El principio de la palabra quiere decir «dos»|Son cosas de familia|En «bisagra» no hay dos de nada
3|enjuto, escuálido, esmirriado, demacrado, chupado|esbelto|Están demasiado delgados|Son altos y delgados|El esbelto es delgado, pero tiene buena figura
3|vilipendiar, denostar, injuriar, difamar, ultrajar|contradecir|Son ofender a alguien|Son llevar la contraria|Se puede contradecir a alguien con toda educación
3|elogiar, alabar, ensalzar, encomiar, loar|agradecer|Son hablar bien de alguien|Son devolver un favor|Agradecer es dar las gracias, no echar flores
3|dilapidar, derrochar, despilfarrar, malgastar, fundir|invertir|Son gastar sin cabeza|Son gastar mucho dinero|Quien invierte espera recuperarlo
3|sosiego, calma, quietud, serenidad, placidez|pereza|Son tranquilidad|Son no hacer nada|La pereza son pocas ganas, no paz
3|vacilar, titubear, dudar, no decidirse, darle vueltas|negarse|Son no acabar de decidirse|Son decir que no|Quien se niega ya lo ha decidido
3|ecuánime, imparcial, justo, objetivo, neutral|indiferente|Juzgan sin ponerse de parte de nadie|No les importa lo que pase|Al indiferente le da igual, y ni siquiera juzga
3|ingenuo, cándido, crédulo, incauto, inocente|ignorante|Se lo creen todo|No han estudiado|El ignorante no sabe, pero puede ser desconfiado
3|nómada, errante, ambulante, itinerante, trashumante|forastero|No paran en un sitio|Vienen de fuera|El forastero es de otro lugar, pero puede haber venido para quedarse
3|eco, reflejo, sombra, huella, retrato|espejo|Son la copia o la señal de otra cosa|Necesitan luz|El espejo no es la copia: es donde se ve
3|lapso, plazo, periodo, intervalo, rato|instante|Tienen principio y final|Son muy cortos|El instante es un punto: casi no dura
3|bumerán, péndulo, yoyó, marea, golondrina|flecha|Van y vuelven|Se lanzan con la mano|La flecha solo va
3|poeta, bardo, trovador, rapsoda, juglar|novelista|Son gente de versos|Son gente de la Edad Media|El novelista escribe en prosa
3|abogado, letrado, jurista, notario, fiscal|testigo|Han estudiado leyes|Hablan en los juicios|El testigo solo cuenta lo que vio
3|tibio, templado, moderado, suave, comedido|insípido|No llegan a los extremos|No saben a nada|Insípido es sin sabor, no a medio camino
3|recalcar, subrayar, insistir, remarcar, hacer hincapié|repetir|Son decir que algo importa|Son decirlo dos veces|Se puede repetir sin darle importancia
3|escabullirse, escaquearse, zafarse, escurrir el bulto, hacer mutis|esconderse|Son quitarse de en medio para no hacer algo|Son no dejarse ver|Quien se esconde puede hacerlo por juego
3|improvisar, repentizar, inventar, salir del paso, sobre la marcha|ensayar|Se hacen sin preparar|Son cosas de músicos|Ensayar es prepararlo antes
3|rozar, acariciar, palpar, tantear, tocar|agarrar|Se hacen sin sujetar|Se hacen a oscuras|Agarrar es coger con fuerza
3|suponer, sospechar, creer, imaginar, barruntar|comprobar|Se hacen sin estar seguro|Son pensar mal de alguien|Comprobar es salir de dudas
`;
