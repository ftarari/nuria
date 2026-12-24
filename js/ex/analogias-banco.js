// Analogías: dificultad|A|B|C|D|palabras que tientan en lugar de D|en qué se parecen las dos parejas
// «A es a B como C es a D». La que hay que buscar es siempre D. Las que tientan van del mismo asunto que C, pero no guardan esa relación.
export const BANCO = `
1|pincel|pintor|batuta|director|pianista, orquesta, cantante|La herramienta y quien la usa
1|pez|agua|pájaro|aire|nido, árbol, pluma|El animal y por dónde se mueve
1|perro|ladrar|gato|maullar|arañar, saltar, dormir|El animal y su voz
1|pie|zapato|mano|guante|anillo, dedo, reloj|Una parte del cuerpo y lo que la abriga
1|vaca|ternero|oveja|cordero|lana, rebaño, pastor|La madre y su cría
1|ojo|ver|oído|oír|hablar, oler, pensar|El sentido y lo que hace
1|abeja|colmena|hormiga|hormiguero|madriguera, tela, establo|El animal y donde vive
1|frío|invierno|calor|verano|playa, sol, primavera|Lo que se siente en cada estación
1|libro|biblioteca|cuadro|museo|marco, pintor, pared|La cosa y donde se guarda para que la vean
1|panadero|pan|sastre|traje|aguja, tela, percha|El oficio y lo que hace
1|grande|pequeño|alto|bajo|delgado, ancho, largo|Contrarios
1|uva|vino|aceituna|aceite|hueso, olivo, vinagre|El fruto y lo que se saca de él
1|coche|carretera|tren|vía|estación, vagón, billete|El vehículo y por dónde va
1|lunes|semana|enero|año|mes, invierno, febrero|El primero de cada serie y la serie entera
1|gallina|huevo|vaca|leche|cuerno, prado, queso|El animal y lo que da
1|sed|beber|hambre|comer|cocinar, comprar, pedir|Lo que se siente y cómo se remedia
1|médico|hospital|maestro|escuela|alumno, pizarra, libro|El oficio y donde se ejerce
1|dedo|mano|pétalo|flor|tallo, jardín, maceta|La parte y el todo
1|lápiz|escribir|tijeras|cortar|coser, papel, filo|El objeto y para qué sirve
1|noche|luna|día|sol|nube, mañana, tarde|El momento y el astro que se ve
1|sombrero|cabeza|bufanda|cuello|lana, frío, abrigo|La prenda y donde se pone
1|guitarra|cuerda|piano|tecla|pedal, banqueta, música|El instrumento y lo que se toca
1|padre|madre|rey|reina|princesa, corona, palacio|Él y ella
1|caballo|relinchar|león|rugir|cazar, morder, trotar|El animal y su voz
1|cuchara|sopa|tenedor|ensalada|plato, cuchillo, agua|El cubierto y lo que se come con él
1|limón|ácido|azúcar|dulce|blanco, terrón, salado|La cosa y su sabor
1|bombero|incendio|policía|robo|sirena, pistola, uniforme|El oficio y lo que le hace acudir
1|bosque|árbol|rebaño|oveja|pastor, perro, lana|El conjunto y cada uno de los que lo forman
1|nieve|blanco|carbón|negro|duro, caliente, mina|La cosa y su color
1|llave|cerradura|corcho|botella|vino, tapón, alcornoque|Lo que se mete y donde se mete
1|entrar|salir|subir|bajar|saltar, trepar, llegar|Acciones contrarias
1|kilo|pesar|metro|medir|contar, correr, cinta|La unidad y lo que se hace con ella
1|araña|tela|pájaro|nido|rama, pluma, jaula|El animal y lo que construye
1|barco|puerto|avión|aeropuerto|ala, piloto, cielo|El vehículo y adonde llega
1|actor|teatro|torero|plaza|capote, toro, valor|El artista y donde actúa
1|leña|chimenea|gasolina|motor|garaje, rueda, surtidor|El combustible y donde arde
1|ajo|diente|naranja|gajo|cáscara, zumo, pepita|El alimento y cada parte en que se separa
1|reír|alegría|llorar|pena|pañuelo, lágrima, grito|Lo que se hace y lo que se siente
1|pescador|caña|cazador|escopeta|perro, perdiz, monte|El oficio y su instrumento
1|puerta|abrir|luz|encender|bombilla, alumbrar, cable|La cosa y lo que se hace con ella
1|jersey|lana|mesa|madera|silla, comedor, mantel|La cosa y de qué está hecha
1|dormir|cama|sentarse|silla|mesa, descansar, cojín|Lo que se hace y dónde
1|manzana|manzano|bellota|encina|cerdo, bosque, pino|El fruto y su árbol
1|reloj|hora|termómetro|temperatura|fiebre, mercurio, calor|El aparato y lo que mide

2|panadero|horno|herrero|fragua|martillo, hierro, herradura|El oficio y donde se calienta el material
2|lobo|manada|abeja|enjambre|colmena, miel, zumbido|El animal y su grupo
2|capitán|barco|alcalde|pueblo|bando, bastón, vecino|El que manda y lo que gobierna
2|susurro|grito|llovizna|diluvio|paraguas, nube, rocío|Lo mismo, muy flojo y muy fuerte
2|libro|prólogo|ópera|obertura|telón, tenor, aplauso|La obra y lo que va delante
2|semilla|planta|huevo|pollo|gallinero, cáscara, corral|Lo que hay al principio y lo que sale de ello
2|sordo|oír|mudo|hablar|escuchar, señas, silencio|La persona y lo que no puede hacer
2|arroyo|río|sendero|carretera|bosque, paso, mapa|El pequeño y el grande de la misma clase
2|partitura|músico|plano|albañil|ladrillo, casa, escala|El papel que se sigue y quien lo sigue
2|cáscara|nuez|corteza|árbol|leña, raíz, hoja|Lo que cubre y lo cubierto
2|jinete|caballo|ciclista|bicicleta|casco, carrera, pedal|Quien va montado y en qué va
2|hambre|gula|ahorro|avaricia|hucha, pobreza, banco|Lo normal y su exceso
2|carta|sobre|espada|vaina|filo, escudo, duelo|La cosa y donde se mete
2|veneno|antídoto|pregunta|respuesta|duda, examen, signo|Una cosa y la que la resuelve
2|juez|sentencia|médico|diagnóstico|receta, bata, paciente|Quien decide y lo que dictamina
2|estrofa|poema|capítulo|novela|página, autor, título|La parte y la obra
2|albañil|paleta|cirujano|bisturí|quirófano, herida, anestesia|El oficio y su instrumento
2|ciego|vista|calvo|pelo|peine, sombrero, cabeza|La persona y lo que le falta
2|enero|diciembre|alba|ocaso|mañana, rocío, gallo|El primero y el último
2|viña|uva|olivar|aceituna|molino, aceite, jornalero|El campo y lo que se recoge en él
2|abanico|calor|paraguas|lluvia|bastón, varilla, nube|La cosa y contra qué se usa
2|brújula|norte|reloj|hora|correa, muñeca, cuerda|El aparato y lo que señala
2|zapatero|zapato|relojero|reloj|tiempo, lupa, muñeca|Quien arregla y lo que arregla
2|puente|río|túnel|montaña|tren, oscuridad, faro|La obra y lo que permite cruzar
2|ayuno|comer|insomnio|dormir|noche, almohada, bostezo|El estado y lo que no se hace en él
2|actor|papel|cantante|canción|micrófono, gira, coro|El artista y lo que interpreta
2|rebaño|pastor|orquesta|director|violín, concierto, atril|El grupo y quien lo guía
2|pluma|pájaro|escama|pez|anzuelo, aleta, red|Lo que cubre el cuerpo y el animal
2|vela|cera|botijo|barro|agua, sombra, verano|La cosa y de qué está hecha
2|tacto|piel|olfato|nariz|perfume, flor, pañuelo|El sentido y su órgano
2|ladrón|robo|pirómano|incendio|cerilla, bombero, humo|El culpable y lo que comete
2|inocente|culpable|cobarde|valiente|miedoso, héroe, fuerte|Contrarios
2|hilo|tejido|letra|palabra|tinta, alfabeto, carta|La pieza y lo que se forma con muchas
2|marinero|mar|minero|mina|carbón, pico, lámpara|El oficio y dónde trabaja
2|corona|rey|mitra|obispo|catedral, báculo, misa|Lo que lleva en la cabeza y quién
2|receta|plato|patrón|vestido|aguja, dedal, costurera|Las instrucciones y lo que se hace con ellas
2|tos|garganta|estornudo|nariz|pañuelo, alergia, resfriado|El síntoma y de dónde sale
2|siembra|cosecha|estudio|aprobado|examen, libro, pupitre|El esfuerzo y su fruto
2|agua|hielo|lava|roca|volcán, cráter, fuego|Lo líquido y lo que es al enfriarse
2|telón|teatro|párpado|ojo|pestaña, sueño, lágrima|Lo que baja y lo que tapa
2|gota|lluvia|grano|arena|playa, reloj, duna|Cada parte mínima y el conjunto
2|tío|sobrino|abuelo|nieto|hijo, primo, anciano|El parentesco, visto por cada uno
2|cantar|coro|bailar|ballet|puntillas, escenario, pareja|Lo que se hace y el grupo que lo hace
2|tijera|barbero|hoz|segador|trigo, era, campo|La herramienta y quien la usa
2|lunar|luna|solar|sol|lunes, terreno, playa|El adjetivo y de dónde viene
2|libreta|apuntar|caja fuerte|guardar|dinero, robar, clave|La cosa y para qué se usa
2|torero|capote|domador|látigo|circo, león, jaula|El oficio y lo que lleva en la mano
2|ladrillo|muro|eslabón|cadena|perro, hierro, candado|La pieza y lo que se hace con muchas
2|raíz|árbol|cimiento|edificio|cemento, obra, vecino|Lo que está bajo tierra y lo que sostiene
2|sed|agua|curiosidad|respuesta|gato, pregunta, misterio|Las ganas y lo que las calma
2|prólogo|epílogo|saludo|despedida|mano, visita, encuentro|Lo que va al principio y lo que va al final
2|espina|rosa|aguijón|avispa|picadura, miel, veneno|Lo que pincha y quien lo tiene
2|vocal|a|consonante|b|e, i, o|La clase y un ejemplo
2|pintor|lienzo|escultor|mármol|estatua, cincel, taller|El artista y sobre qué trabaja
2|bostezo|aburrimiento|temblor|miedo|terremoto, mano, manta|El gesto y lo que lo causa
2|oculista|vista|dentista|muelas|empaste, sillón, sonrisa|El médico y lo que cuida
2|noria|agua|molino|trigo|aspas, viento, molinero|La máquina y lo que pasa por ella
2|aplaudir|manos|silbar|labios|árbitro, melodía, viento|Lo que se hace y con qué
2|huérfano|padres|viudo|esposa|luto, hijo, soledad|La persona y a quién ha perdido
2|cuerda|violín|parche|tambor|ojo, baqueta, procesión|Lo que vibra y su instrumento
2|bautizo|nombre|boda|anillo|novia, arroz, banquete|La ceremonia y lo que se recibe en ella
2|mapa|país|callejero|ciudad|esquina, acera, taxi|El papel y lo que representa

3|tibio|ardiente|fresco|helado|pescado, abanico, nuevo|Lo suave y lo extremo
3|esbozo|cuadro|borrador|novela|goma, tinta, pizarra|El primer intento y la obra acabada
3|mecenas|artista|padrino|ahijado|bautizo, tutor, boda|Quien protege y su protegido
3|elogio|halagar|insulto|ofender|perdonar, callar, enfado|Lo que se dice y lo que consigue
3|efímero|duración|diminuto|tamaño|átomo, peso, lupa|«De muy poca duración» y «de muy poco tamaño»
3|prudente|temerario|humilde|soberbio|pobre, sencillo, tímido|La virtud y el defecto opuesto
3|filatelia|sellos|numismática|monedas|números, bancos, joyas|La afición y lo que colecciona
3|políglota|idiomas|erudito|saberes|libros, maestros, latín|La persona y lo que domina
3|leer|analfabeto|ver|invidente|gafas, oculista, paisaje|Lo que se hace y quien no puede
3|yunque|herrero|diván|psicoanalista|sueño, sofá, turco|Lo que no falta en su lugar de trabajo
3|equino|caballo|felino|gato|perro, bigote, ratón|El adjetivo y su animal
3|acelerador|freno|estímulo|obstáculo|premio, ánimo, carrera|Lo que impulsa y lo que detiene
3|nómada|casa|apátrida|patria|bandera, viaje, extranjero|La persona y lo que no tiene
3|insípido|sabor|incoloro|color|agua, cristal, gris|El adjetivo y lo que falta
3|preludio|sinfonía|aperitivo|comida|aceituna, postre, vermú|Lo que abre boca y lo principal
3|avaro|dinero|glotón|comida|postre, báscula, barriga|La persona y lo que ansía
3|embalse|presa|rebaño|cerca|oveja, lana, prado|Lo retenido y lo que lo retiene
3|pusilánime|valor|perezoso|ganas|sofá, trabajo, siesta|La persona y lo que le falta
3|matrimonio|divorcio|contrato|rescisión|firma, cláusula, notario|El acuerdo y su final
3|lustro|cinco|década|diez|siglo, cien, veinte|El periodo y sus años
3|catarata|ojo|caries|diente|dentista, dulce, boca|El mal y donde aparece
3|onomatopeya|sonido|caricatura|rostro|risa, lápiz, periódico|La imitación y lo que imita
3|chispa|incendio|desliz|escándalo|resbalón, secreto, tacón|Lo pequeño y lo grande que puede causar
3|timón|rumbo|batuta|compás|orquesta, madera, músico|Lo que se maneja y lo que marca
3|amnesia|recuerdos|afonía|voz|garganta, silencio, coro|El mal y lo que se pierde
3|archipiélago|isla|constelación|estrella|planeta, telescopio, noche|El conjunto y cada uno de sus elementos
3|cardiólogo|corazón|dermatólogo|piel|crema, lunar, hueso|El médico y lo que cuida
3|hiperbólico|exagerar|lacónico|resumir|callar, hablar, mentir|El estilo y lo que hace
3|sonámbulo|andar|ventrílocuo|hablar|muñeco, comer, vientre|La persona y lo que hace de un modo raro
3|disfraz|identidad|eufemismo|crudeza|palabra, educación, mentira|Lo que se pone delante y lo que disimula
3|oasis|desierto|claro|bosque|oscuro, luna, río|Lo distinto y lo que lo rodea
3|monarca|abdicar|empleado|dimitir|despedir, cobrar, fichar|Quien tiene un puesto y lo que hace al dejarlo
3|biógrafo|vida|cartógrafo|territorio|carta, mapa, correo|El autor y lo que describe
3|tacaño|ahorrador|temerario|valiente|cobarde, prudente, herido|El que se pasa y el que se queda en lo justo
3|botánico|plantas|ornitólogo|aves|insectos, orejas, montes|El estudioso y lo que estudia
3|cenit|sol|clímax|drama|actor, telón, temperatura|El punto más alto y de qué
3|perjurio|juramento|traición|lealtad|enemigo, secreto, espía|La falta y lo que se rompe con ella
3|zarpar|barco|despegar|avión|sello, pista, piloto|La salida y lo que sale
3|cincel|escultura|pluma|poema|ave, tinta, ligereza|La herramienta y la obra
3|apogeo|decadencia|pleamar|bajamar|oleaje, orilla, marea|El punto alto y el bajo
3|lazarillo|ciego|muleta|cojo|torero, escayola, bastón|Lo que ayuda y a quién
3|leña|ceniza|nieve|agua|frío, trineo, montaña|La cosa y en qué acaba con el calor
3|solsticio|estación|medianoche|día|luna, sueño, campanada|El momento en que empieza y lo que empieza
3|carcoma|madera|óxido|hierro|pintura, clavo, imán|Lo que estropea y lo estropeado
3|palabra|sinónimo|persona|doble|gemela, espejo, familia|Una cosa y otra que vale por ella
3|rienda|caballo|volante|coche|falda, tenis, motor|Lo que se lleva en la mano y lo que se guía
3|desierto|árido|selva|húmeda|verde, tigre, salvaje|El lugar y su clima
3|remordimiento|culpa|nostalgia|ausencia|foto, alegría, viaje|El sentimiento y su causa
3|metáfora|poeta|bulo|embustero|noticia, verdad, pregonero|Lo que inventa y quién
3|sobremesa|comida|posguerra|guerra|soldado, tregua, hambre|Lo que viene después y de qué
3|ancla|barco|raíz|planta|tierra, cuadrada, muela|Lo que sujeta y lo sujeto
3|cónclave|papa|elecciones|presidente|urna, partido, campaña|La votación y a quién se elige
3|eclipse|luz|apagón|electricidad|vela, enchufe, noche|El suceso y lo que falta un rato
3|guion|película|libreto|ópera|soprano, palco, cuaderno|El texto y la obra
3|asceta|lujo|ermitaño|compañía|cueva, barba, rezo|La persona y a lo que renuncia
3|granizo|cosecha|polilla|ropa|armario, bombilla, alcanfor|Lo que hace daño y lo dañado
3|pedestal|estatua|peana|santo|cirio, vela, altar|Lo de debajo y lo que sostiene
3|anacrónico|época|forastero|lugar|viaje, maleta, vecino|Fuera de su época y fuera de su lugar
3|lince|vista|sabueso|olfato|rastro, caza, orejas|El animal y el sentido por el que es famoso
3|cicatriz|herida|huella|pisada|camino, zapato, detective|La señal que queda y lo que la dejó
3|zurcir|calcetín|soldar|tubería|agua, fontanero, estaño|El arreglo y lo que se arregla
3|abecedario|letra|baraja|naipe|tapete, trampa, partida|La serie y cada uno de sus elementos
3|quilate|oro|grado|alcohol|resaca, copa, militar|La medida y de qué
3|centinela|vigilar|heraldo|anunciar|escudo, gritar, coronar|El oficio y lo que hace
3|umbral|casa|prefacio|libro|lector, estante, autor|Por donde se entra y adonde
`;
