# -*- coding: utf-8 -*-
"""Lecturas breves y configuración de fichas para NurIA.

Los temas son solo ambientación: todas las respuestas están en el propio texto
o en la ficha que se muestra en pantalla. Los datos de los textos están
contrastados (Wikipedia en español y fuentes oficiales), pero el ejercicio
nunca exige saberlos de antemano.

TEXTOS[tema] = [(título, texto, [(pregunta, respuesta, [tres opciones falsas]), ...]), ...]
"""

TEXTOS = {
    'guadalcanal': [
        ('Un pueblo en la sierra',
         'Guadalcanal es un pueblo de la Sierra Norte de Sevilla, a unos 80 kilómetros de la capital. '
         'Está a 662 metros de altitud, entre la Sierra del Agua y la Sierra del Viento. '
         'En otoño, los castaños y las encinas tiñen el campo de tonos dorados.',
         [('¿A cuántos kilómetros de Sevilla está el pueblo?', 'Unos 80', ['Unos 40', 'Unos 120', 'Unos 200']),
          ('¿Entre qué dos sierras está?', 'Sierra del Agua y Sierra del Viento', ['Sierra del Sol y Sierra del Viento', 'Sierra del Agua y Sierra Blanca', 'Sierra Alta y Sierra del Fuego']),
          ('¿Qué árboles tiñen el campo en otoño?', 'Castaños y encinas', ['Pinos y olmos', 'Naranjos y limoneros', 'Chopos y sauces']),
          ('¿A qué altitud está el pueblo?', '662 metros', ['262 metros', '1.062 metros', '462 metros'])]),
        ('La mina de plata',
         'En 1555 se descubrió cerca del pueblo una mina de plata muy rica, a la que llamaron Pozo Rico. '
         'Llegaron mineros de muchos lugares y Guadalcanal se llenó de vida. '
         'Durante unos años fue una de las minas de plata más importantes de España.',
         [('¿En qué año se descubrió la mina?', '1555', ['1505', '1575', '1655']),
          ('¿Cómo llamaron a la mina?', 'Pozo Rico', ['Pozo Hondo', 'Mina Grande', 'Cueva de la Plata']),
          ('¿Qué metal se sacaba de ella?', 'Plata', ['Oro', 'Cobre', 'Hierro'])]),
        ('Una isla con el mismo nombre',
         'En 1568, el navegante Pedro de Ortega Valencia, nacido en Guadalcanal, viajaba en una expedición por el océano Pacífico. '
         'Al llegar a una gran isla del archipiélago de las Salomón, le puso el nombre de su pueblo. '
         'Por eso hoy hay una isla llamada Guadalcanal al otro lado del mundo.',
         [('¿En qué año llegó a la isla?', '1568', ['1528', '1586', '1658']),
          ('¿Por qué océano viajaba la expedición?', 'Por el Pacífico', ['Por el Atlántico', 'Por el Índico', 'Por el Ártico']),
          ('¿Qué nombre le puso a la isla?', 'El de su pueblo', ['El de su barco', 'El de un santo', 'El de su capitán']),
          ('¿Cómo se llamaba el navegante?', 'Pedro de Ortega Valencia', ['Pedro de Valencia Ortega', 'Juan de Ortega Valencia', 'Pedro de Ortega Sevilla'])]),
        ('Romería de Guaditoca',
         'La ermita de Guaditoca está en el campo, a unos 11 kilómetros del pueblo. '
         'Cada año los vecinos acuden en romería, con carretas engalanadas y a caballo, '
         'para acompañar a la Virgen de Guaditoca entre encinas y caminos de tierra.',
         [('¿A cuántos kilómetros del pueblo está la ermita?', 'A unos 11', ['A unos 3', 'A unos 25', 'A unos 40']),
          ('¿Cómo van los vecinos a la romería?', 'Con carretas y a caballo', ['En tren', 'En barca', 'En bicicleta']),
          ('¿A quién acompañan?', 'A la Virgen de Guaditoca', ['Al santo patrón', 'Al alcalde', 'A la banda de música'])]),
        ('Dulces de Semana Santa',
         'Por Semana Santa, en muchas casas de Guadalcanal se preparan gañotes. '
         'Son dulces de masa fina, enrollada y alargada, que se fríen en aceite '
         'y se endulzan con miel o con azúcar.',
         [('¿Cuándo se preparan los gañotes?', 'Por Semana Santa', ['En Navidad', 'En la feria de agosto', 'En carnaval']),
          ('¿Cómo se cocinan?', 'Se fríen en aceite', ['Se cuecen en agua', 'Se asan al horno', 'Se hacen a la plancha']),
          ('¿Qué forma tienen?', 'Enrollada y alargada', ['Redonda y plana', 'De estrella', 'Cuadrada'])]),
        ('Un escritor del pueblo',
         'Adelardo López de Ayala nació en Guadalcanal en 1828. Escribió obras de teatro y se dedicó a la política. '
         'Una de sus comedias más conocidas es «El tanto por ciento», estrenada en 1861. '
         'En 1878 fue elegido presidente del Congreso de los Diputados.',
         [('¿En qué año nació el escritor?', '1828', ['1818', '1882', '1861']),
          ('¿Qué obra se estrenó en 1861?', '«El tanto por ciento»', ['«El nuevo don Juan»', '«Consuelo»', '«El tejado de vidrio»']),
          ('¿Qué cargo tuvo en 1878?', 'Presidente del Congreso', ['Alcalde de Sevilla', 'Embajador en Roma', 'Rector de la universidad'])]),
    ],
    'semanasanta': [
        ('El Señor de Sevilla',
         'La imagen de Jesús del Gran Poder fue tallada por Juan de Mesa en 1620. '
         'Los sevillanos la llaman con cariño «el Señor de Sevilla». '
         'Sale en la Madrugá, la noche del Jueves al Viernes Santo.',
         [('¿Quién talló la imagen?', 'Juan de Mesa', ['Juan de Sevilla', 'Pedro de Mesa', 'Juan del Poder']),
          ('¿En qué año?', '1620', ['1602', '1720', '1660']),
          ('¿Cómo la llaman los sevillanos?', 'El Señor de Sevilla', ['El Señor del Barrio', 'El Cristo de la Noche', 'El Señor del Río']),
          ('¿Cuándo sale?', 'En la Madrugá', ['El Domingo de Ramos', 'El Lunes Santo', 'El Sábado Santo'])]),
        ('El Cachorro',
         'El Cristo de la Expiración, al que todos llaman el Cachorro, es obra de Francisco Antonio Ruiz Gijón, de 1682. '
         'Cada Viernes Santo por la tarde cruza el puente de Triana camino de la Catedral.',
         [('¿Cómo llaman al Cristo de la Expiración?', 'El Cachorro', ['El Moreno', 'El Pequeño', 'El Marinero']),
          ('¿En qué año se talló?', '1682', ['1628', '1782', '1662']),
          ('¿Qué puente cruza?', 'El de Triana', ['El de la Barqueta', 'El del Alamillo', 'El de San Telmo']),
          ('¿Qué día sale?', 'El Viernes Santo', ['El Miércoles Santo', 'El Martes Santo', 'El Domingo de Ramos'])]),
        ('Debajo del paso',
         'Los pasos los llevan los costaleros, que van debajo y no ven la calle. '
         'El capataz los guía con la voz y con el llamador, un aldabón de metal en la parte delantera del paso. '
         'Cuando dice «¡A esta es!», todos levantan el paso a la vez: es la levantá.',
         [('¿Quién guía a los costaleros?', 'El capataz', ['El nazareno', 'El monaguillo', 'El músico']),
          ('¿Dónde está el llamador?', 'En la parte delantera del paso', ['En la parte de atrás', 'En el techo del palio', 'En la mano del costalero']),
          ('¿Cómo se llama el momento en que levantan el paso?', 'La levantá', ['La chicotá', 'La revirá', 'La parada']),
          ('¿Qué frase dice el capataz para levantar?', '«¡A esta es!»', ['«¡Ahora sí!»', '«¡Todos arriba!»', '«¡Vamos allá!»'])]),
        ('Olor de primavera',
         'En primavera, cuando florecen los naranjos, las calles de Sevilla huelen a azahar. '
         'A ese aroma se suman el del incienso y el de la cera de los cirios. '
         'En las casas no faltan las torrijas: pan empapado en leche o en vino, frito y endulzado con miel o azúcar.',
         [('¿A qué huelen las calles en primavera?', 'A azahar', ['A jazmín', 'A romero', 'A lavanda']),
          ('¿Qué árboles florecen?', 'Los naranjos', ['Los almendros', 'Los cerezos', 'Los olivos']),
          ('¿En qué se empapa el pan de las torrijas?', 'En leche o en vino', ['En aceite', 'En agua', 'En café'])]),
        ('La Esperanza de Triana',
         'La Esperanza de Triana tiene su casa en la Capilla de los Marineros, en el barrio de Triana. '
         'Sale en la Madrugá, acompañada por el paso de Jesús de las Tres Caídas.',
         [('¿Cómo se llama su capilla?', 'Capilla de los Marineros', ['Capilla del Puerto', 'Capilla de los Pescadores', 'Capilla del Río']),
          ('¿En qué barrio está?', 'En Triana', ['En la Macarena', 'En San Bernardo', 'En el Arenal']),
          ('¿Qué paso la acompaña?', 'El de Jesús de las Tres Caídas', ['El del Gran Poder', 'El del Cachorro', 'El de la Sentencia'])]),
        ('Camino de la Catedral',
         'Las hermandades recorren la Carrera Oficial, que empieza en La Campana y termina en la Catedral. '
         'Los nazarenos caminan en silencio, con su túnica, su antifaz y un cirio encendido en la mano.',
         [('¿Dónde empieza la Carrera Oficial?', 'En La Campana', ['En la Giralda', 'En el puente de Triana', 'En la Alameda']),
          ('¿Dónde termina?', 'En la Catedral', ['En el Ayuntamiento', 'En la Maestranza', 'En San Lorenzo']),
          ('¿Qué llevan los nazarenos en la mano?', 'Un cirio encendido', ['Una flor', 'Un abanico', 'Un libro'])]),
    ],
    'betis': [
        ('Unos estudiantes y un balón',
         'El Betis nació en 1907, cuando un grupo de estudiantes fundó el Sevilla Balompié. '
         'En 1914 se unió con el Betis Foot-ball Club y así nació el Real Betis Balompié.',
         [('¿En qué año se fundó el Sevilla Balompié?', '1907', ['1917', '1897', '1904']),
          ('¿Quiénes lo fundaron?', 'Un grupo de estudiantes', ['Unos marineros', 'Unos profesores', 'Unos ferroviarios']),
          ('¿En qué año se unieron los dos clubes?', '1914', ['1941', '1910', '1924'])]),
        ('La primera Liga',
         'En la temporada 1934-35 el Betis ganó su primera Liga. '
         'Su entrenador era el irlandés Patrick O\'Connell, que había llegado a Sevilla unos años antes.',
         [('¿En qué temporada ganó su primera Liga?', '1934-35', ['1943-44', '1924-25', '1953-54']),
          ('¿De dónde era el entrenador?', 'De Irlanda', ['De Escocia', 'De Inglaterra', 'De Gales']),
          ('¿Cómo se llamaba?', 'Patrick O\'Connell', ['Peter O\'Neill', 'Patrick O\'Brien', 'Paul O\'Connor'])]),
        ('Copa en La Cartuja',
         'En 2022 el Betis ganó la Copa del Rey en el estadio de La Cartuja, en Sevilla. '
         'La final se decidió en los penaltis, y el último lo marcó Juan Miranda, formado en la cantera del club.',
         [('¿En qué año fue?', '2022', ['2012', '2020', '2002']),
          ('¿En qué estadio se jugó?', 'En La Cartuja', ['En el Calderón', 'En Mestalla', 'En el Bernabéu']),
          ('¿Quién marcó el último penalti?', 'Juan Miranda', ['Juan Moreno', 'Luis Miranda', 'Joaquín Miranda'])]),
        ('Un estadio en Heliópolis',
         'El estadio del Betis está en el barrio de Heliópolis. Se inauguró en 1929 con el nombre de Estadio de la Exposición, '
         'por la Exposición Iberoamericana que se celebró en Sevilla ese año. Hoy se llama Benito Villamarín.',
         [('¿En qué barrio está el estadio?', 'En Heliópolis', ['En Nervión', 'En Triana', 'En Los Remedios']),
          ('¿En qué año se inauguró?', '1929', ['1992', '1909', '1939']),
          ('¿Cómo se llamaba al principio?', 'Estadio de la Exposición', ['Estadio del Río', 'Estadio de Sevilla', 'Estadio de la Feria'])]),
        ('La Copa de 2005',
         'En 2005 el Betis ganó la Copa del Rey al Osasuna por 2 a 1, en el estadio Vicente Calderón de Madrid. '
         'Los goles los marcaron Ricardo Oliveira y Dani.',
         [('¿Contra qué equipo jugó la final?', 'Contra el Osasuna', ['Contra el Valencia', 'Contra el Zaragoza', 'Contra el Mallorca']),
          ('¿Cuál fue el resultado?', '2 a 1', ['1 a 0', '3 a 1', '2 a 0']),
          ('¿En qué estadio se jugó?', 'En el Vicente Calderón', ['En La Cartuja', 'En el Villamarín', 'En Montjuïc'])]),
        ('El gran goleador',
         'Rubén Castro, delantero canario, es el máximo goleador de la historia del Betis. '
         'Marcó 148 goles con la camiseta verdiblanca.',
         [('¿Cuántos goles marcó?', '148', ['184', '118', '84']),
          ('¿De dónde era?', 'Canario', ['Gallego', 'Asturiano', 'Vasco']),
          ('¿En qué puesto jugaba?', 'Delantero', ['Portero', 'Defensa', 'Centrocampista'])]),
    ],
    'pintura': [
        ('El pintor del rey',
         'Diego Velázquez nació en Sevilla en 1599. Fue pintor de cámara del rey Felipe IV, en Madrid. '
         'En 1656 pintó Las Meninas, donde se retrató a sí mismo con el pincel en la mano.',
         [('¿En qué año nació Velázquez?', '1599', ['1559', '1699', '1609']),
          ('¿De qué rey fue pintor?', 'De Felipe IV', ['De Felipe II', 'De Carlos III', 'De Felipe V']),
          ('¿Qué cuadro pintó en 1656?', 'Las Meninas', ['Las hilanderas', 'La fragua de Vulcano', 'Los borrachos'])]),
        ('Ternura sevillana',
         'Bartolomé Esteban Murillo nació en Sevilla en 1617. '
         'Pintó muchas Inmaculadas y también escenas de niños de la calle, llenas de ternura y de luz.',
         [('¿En qué año nació Murillo?', '1617', ['1671', '1599', '1627']),
          ('¿En qué ciudad nació?', 'En Sevilla', ['En Cádiz', 'En Córdoba', 'En Granada']),
          ('¿Qué escenas pintó además de Inmaculadas?', 'Niños de la calle', ['Batallas navales', 'Paisajes nevados', 'Bodegones de caza'])]),
        ('Las paredes de la Quinta',
         'Francisco de Goya nació en Fuendetodos, un pueblo de Zaragoza, en 1746. '
         'Ya mayor, pintó en las paredes de su casa, la Quinta del Sordo, las llamadas Pinturas negras.',
         [('¿En qué pueblo nació Goya?', 'En Fuendetodos', ['En Fuentevaqueros', 'En Fuenteheridos', 'En Fuencarral']),
          ('¿En qué año nació?', '1746', ['1764', '1646', '1774']),
          ('¿Dónde pintó las Pinturas negras?', 'En las paredes de su casa', ['En una iglesia', 'En el palacio real', 'En un barco'])]),
        ('La luz del Mediterráneo',
         'Joaquín Sorolla era valenciano. Es famoso por pintar la luz del Mediterráneo: '
         'playas, barcas de pesca, niños jugando en el agua y velas blancas al sol.',
         [('¿De dónde era Sorolla?', 'De Valencia', ['De Bilbao', 'De Zaragoza', 'De Salamanca']),
          ('¿Por qué luz es famoso?', 'Por la del Mediterráneo', ['Por la de la luna', 'Por la de las velas', 'Por la del norte']),
          ('¿Qué barcas pintaba?', 'Barcas de pesca', ['Barcas de remo de competición', 'Barcos de guerra', 'Góndolas'])]),
        ('Pintar un techo',
         'Miguel Ángel pintó la bóveda de la Capilla Sixtina, en el Vaticano, entre 1508 y 1512. '
         'Trabajó durante años subido a un andamio, pintando sobre su cabeza.',
         [('¿Qué pintó Miguel Ángel?', 'La bóveda de la Capilla Sixtina', ['El suelo de una catedral', 'Un retablo de madera', 'La fachada de un palacio']),
          ('¿Entre qué años?', 'Entre 1508 y 1512', ['Entre 1408 y 1412', 'Entre 1580 y 1582', 'Entre 1518 y 1522']),
          ('¿Dónde se subía para pintar?', 'A un andamio', ['A una torre', 'A un árbol', 'A un caballo'])]),
        ('De Creta a Toledo',
         'El Greco nació en la isla de Creta. Después de vivir en Venecia y en Roma, se instaló en Toledo, '
         'donde pintó El entierro del conde de Orgaz para la iglesia de Santo Tomé.',
         [('¿En qué isla nació El Greco?', 'En Creta', ['En Sicilia', 'En Mallorca', 'En Chipre']),
          ('¿En qué ciudad se instaló?', 'En Toledo', ['En Sevilla', 'En Valencia', 'En Burgos']),
          ('¿Para qué iglesia pintó El entierro del conde de Orgaz?', 'Para Santo Tomé', ['Para San Pedro', 'Para Santa Ana', 'Para San Juan'])]),
    ],
    'cine': [
        ('Siempre nos quedará París',
         'Casablanca se estrenó en 1942. La dirigió Michael Curtiz y la protagonizaron Humphrey Bogart e Ingrid Bergman. '
         'En español es famosa su frase «Siempre nos quedará París».',
         [('¿En qué año se estrenó?', '1942', ['1924', '1952', '1940']),
          ('¿Quién la dirigió?', 'Michael Curtiz', ['Michael Bergman', 'Martin Curtiz', 'Michael Bogart']),
          ('¿Qué ciudad aparece en la frase famosa?', 'París', ['Roma', 'Londres', 'Viena'])]),
        ('Una carrera de cuadrigas',
         'Ben-Hur, de 1959, ganó 11 premios Óscar. Su protagonista, Charlton Heston, '
         'conduce un carro tirado por caballos en una carrera que se hizo legendaria.',
         [('¿De qué año es la película?', '1959', ['1995', '1949', '1969']),
          ('¿Cuántos Óscar ganó?', '11', ['7', '9', '13']),
          ('¿Qué conduce el protagonista?', 'Un carro tirado por caballos', ['Un barco de vela', 'Un tren de vapor', 'Un coche antiguo'])]),
        ('Un pueblo en fiestas',
         'En 1953 Luis García Berlanga estrenó «¡Bienvenido, Mister Marshall!». '
         'Cuenta cómo un pequeño pueblo se prepara con mucha ilusión para recibir a los americanos.',
         [('¿En qué año se estrenó?', '1953', ['1935', '1963', '1950']),
          ('¿Quién la dirigió?', 'Luis García Berlanga', ['Luis García Marshall', 'Juan García Berlanga', 'José Luis Berlanga']),
          ('¿Para qué se prepara el pueblo?', 'Para recibir a los americanos', ['Para una boda', 'Para la vendimia', 'Para unas elecciones'])]),
        ('El vagabundo del bombín',
         'Charles Chaplin creó a Charlot, un vagabundo con bombín, bastón y bigote. '
         'En 1940 estrenó «El gran dictador», su primera película completamente hablada.',
         [('¿Cómo se llama el personaje de Chaplin?', 'Charlot', ['Pamplinas', 'Cantinflas', 'Tarzán']),
          ('¿Qué lleva en la cabeza?', 'Un bombín', ['Una boina', 'Una chistera', 'Un sombrero de paja']),
          ('¿En qué año estrenó «El gran dictador»?', '1940', ['1914', '1930', '1950'])]),
        ('Paseo en Vespa',
         'En «Vacaciones en Roma», de 1953, Audrey Hepburn y Gregory Peck recorren la ciudad en una Vespa. '
         'Audrey Hepburn ganó el Óscar a la mejor actriz por este papel.',
         [('¿En qué recorren la ciudad?', 'En una Vespa', ['En un coche de caballos', 'En bicicleta', 'En autobús']),
          ('¿Qué premio ganó Audrey Hepburn?', 'El Óscar a la mejor actriz', ['Un premio de canto', 'La Concha de Oro', 'Ningún premio']),
          ('¿De qué año es la película?', '1953', ['1935', '1963', '1943'])]),
        ('Canciones de cuplé',
         '«El último cuplé», dirigida por Juan de Orduña en 1957, fue un gran éxito del cine español. '
         'En ella Sara Montiel cantaba canciones como «El relicario» y «La violetera».',
         [('¿Quién la dirigió?', 'Juan de Orduña', ['Juan de Montiel', 'Luis de Orduña', 'José de Orduña']),
          ('¿En qué año?', '1957', ['1975', '1947', '1967']),
          ('¿Quién cantaba en la película?', 'Sara Montiel', ['Sara Orduña', 'Lola Montiel', 'Carmen Montiel'])]),
        ('Baldosas amarillas',
         'En «El mago de Oz», de 1939, Judy Garland es Dorothy, una niña que viaja a un mundo de fantasía '
         'siguiendo un camino de baldosas amarillas. Allí canta «Over the Rainbow».',
         [('¿Cómo se llama la niña?', 'Dorothy', ['Judy', 'Rainbow', 'Olivia']),
          ('¿De qué color son las baldosas?', 'Amarillas', ['Rojas', 'Verdes', 'Azules']),
          ('¿De qué año es la película?', '1939', ['1993', '1949', '1929'])]),
    ],
    'musica': [
        ('Un nombre entre zarzas',
         'La zarzuela debe su nombre a un palacio. Entre 1627 y 1635, el rey Felipe IV mandó construir un pabellón de caza cerca de Madrid, '
         'en un lugar lleno de zarzas: por eso se llamó la Zarzuela. En su teatro nacieron las obras con partes habladas y partes cantadas '
         'que hoy llamamos zarzuelas.',
         [('¿De dónde viene el nombre del palacio?', 'De las zarzas que había allí', ['De un río cercano', 'De su arquitecto', 'De una reina']),
          ('¿Qué rey mandó construirlo?', 'Felipe IV', ['Felipe II', 'Carlos III', 'Felipe V']),
          ('¿Para qué se construyó?', 'Como pabellón de caza', ['Como teatro', 'Como convento', 'Como cuartel']),
          ('¿Cómo son las zarzuelas?', 'Con partes habladas y cantadas', ['Solo cantadas', 'Solo bailadas', 'Sin música'])]),
        ('La verbena de la Paloma',
         '«La verbena de la Paloma», con música de Tomás Bretón y letra de Ricardo de la Vega, se estrenó en el Teatro Apolo de Madrid en 1894. '
         'La historia ocurre la noche del 14 de agosto, durante las fiestas de la Virgen de la Paloma. '
         'Julián, un cajista de imprenta, tiene celos porque su novia Susana se va a la verbena con don Hilarión, un viejo boticario.',
         [('¿Quién compuso la música?', 'Tomás Bretón', ['Ricardo de la Vega', 'Ruperto Chapí', 'Federico Chueca']),
          ('¿En qué teatro se estrenó?', 'En el Teatro Apolo', ['En el Teatro Real', 'En el Teatro de la Zarzuela', 'En el Teatro Español']),
          ('¿Qué noche ocurre la historia?', 'La del 14 de agosto', ['La del 24 de junio', 'La del 15 de mayo', 'La del 31 de diciembre']),
          ('¿Qué oficio tiene don Hilarión?', 'Boticario', ['Cajista de imprenta', 'Tabernero', 'Guardia'])]),
        ('Carmen, cigarrera de Sevilla',
         'La ópera «Carmen», del francés Georges Bizet, se estrenó en París en 1875. Está basada en una novela de Prosper Mérimée '
         'y transcurre en Sevilla hacia 1820. Carmen trabaja con las cigarreras de la Fábrica de Tabacos, el edificio que hoy ocupa '
         'la Universidad de Sevilla. Su famosa habanera se inspira en «El arreglito», una canción del español Sebastián Iradier.',
         [('¿Dónde se estrenó la ópera?', 'En París', ['En Sevilla', 'En Madrid', 'En Roma']),
          ('¿Dónde trabaja Carmen?', 'En la Fábrica de Tabacos', ['En una taberna', 'En un teatro', 'En el mercado']),
          ('¿Qué hay hoy en aquel edificio?', 'La Universidad de Sevilla', ['Un museo', 'El ayuntamiento', 'Un hotel']),
          ('¿En qué canción se inspira la habanera?', 'En «El arreglito»', ['En «La paloma»', 'En «Ojos verdes»', 'En «La violetera»'])]),
        ('Un barbero con prisa',
         'Gioachino Rossini compuso «El barbero de Sevilla» en menos de tres semanas. El estreno fue en Roma, en 1816, y salió fatal: '
         'el público silbó y hubo varios accidentes en el escenario. Pero en la segunda función la ópera triunfó, y hoy todo el mundo '
         'conoce el aria de Fígaro, el barbero, que empieza «Largo al factotum».',
         [('¿Cuánto tardó Rossini en componerla?', 'Menos de tres semanas', ['Tres meses', 'Un año', 'Dos días']),
          ('¿En qué ciudad fue el estreno?', 'En Roma', ['En Sevilla', 'En Milán', 'En Viena']),
          ('¿Cómo fue el estreno?', 'Salió fatal', ['Fue un gran éxito', 'Se suspendió', 'No fue nadie']),
          ('¿Qué oficio tiene Fígaro?', 'Barbero', ['Sastre', 'Boticario', 'Cochero'])]),
        ('Sevilla, ciudad de ópera',
         'Muchas óperas famosas pasan en Sevilla o muy cerca. Allí viven Carmen, la cigarrera, y Fígaro, el barbero. '
         'El palacio de «Las bodas de Fígaro», de Mozart, está muy cerca de la ciudad. Beethoven solo escribió una ópera, «Fidelio», '
         'y la situó en una prisión a pocos kilómetros de Sevilla. Y «La forza del destino», de Verdi, empieza en una casa sevillana.',
         [('¿Cuántas óperas escribió Beethoven?', 'Una', ['Ninguna', 'Tres', 'Diez']),
          ('¿Dónde transcurre «Fidelio»?', 'En una prisión', ['En un palacio', 'En una barbería', 'En una plaza de toros']),
          ('¿De quién es «Las bodas de Fígaro»?', 'De Mozart', ['De Verdi', 'De Beethoven', 'De Rossini']),
          ('¿Qué ópera empieza en una casa sevillana?', '«La forza del destino»', ['«Fidelio»', '«Las bodas de Fígaro»', '«La traviata»'])]),
        ('El primer Almaviva',
         'El tenor Manuel García nació en Sevilla en 1775. En 1816 estrenó en Roma «El barbero de Sevilla», de Rossini, '
         'en el papel del conde de Almaviva. Nueve años después llevó la ópera italiana a Nueva York, donde su compañía dio unas ochenta funciones. '
         'Dos de sus hijas también fueron cantantes famosas: María Malibrán y Pauline Viardot.',
         [('¿Dónde nació Manuel García?', 'En Sevilla', ['En Roma', 'En Nueva York', 'En París']),
          ('¿Qué papel hizo en «El barbero de Sevilla»?', 'El conde de Almaviva', ['Fígaro', 'Don Bartolo', 'Don Basilio']),
          ('¿A qué ciudad llevó la ópera italiana?', 'A Nueva York', ['A Buenos Aires', 'A La Habana', 'A Londres']),
          ('¿Cuántas funciones dieron allí?', 'Unas ochenta', ['Unas ocho', 'Unas veinte', 'Unas doscientas'])]),
        ('La melodía secreta',
         'En marzo de 1851, Verdi iba a estrenar «Rigoletto» en el teatro La Fenice de Venecia. Temía que le copiaran '
         '«La donna è mobile», así que el tenor tuvo que jurar que no la cantaría ni la silbaría fuera de los ensayos, '
         'y la orquesta no la aprendió hasta unas horas antes. A la mañana siguiente del estreno, ya se cantaba por las calles.',
         [('¿Qué ópera iba a estrenar Verdi?', '«Rigoletto»', ['«Aida»', '«Nabucco»', '«La traviata»']),
          ('¿En qué ciudad fue el estreno?', 'En Venecia', ['En Milán', 'En Roma', 'En Nápoles']),
          ('¿Qué temía Verdi?', 'Que le copiaran la melodía', ['Que el tenor enfermara', 'Que no fuera nadie', 'Que se quemara el teatro']),
          ('¿Cuándo aprendió la orquesta la melodía?', 'Unas horas antes', ['Un mes antes', 'Un año antes', 'Al día siguiente'])]),
        ('La noche de «Turandot»',
         'Puccini no llegó a terminar su última ópera, «Turandot»: el final lo escribió Franco Alfano. Se estrenó en La Scala de Milán en 1926, '
         'con el tenor aragonés Miguel Fleta. Aquella noche, en mitad del tercer acto, el director Arturo Toscanini paró la orquesta, '
         'y dijo al público que la ópera acababa allí, donde la había dejado el maestro. Y bajó el telón.',
         [('¿Quién escribió el final de «Turandot»?', 'Franco Alfano', ['Giacomo Puccini', 'Miguel Fleta', 'Arturo Toscanini']),
          ('¿En qué teatro se estrenó?', 'En La Scala de Milán', ['En La Fenice de Venecia', 'En el Teatro Real', 'En el Liceo']),
          ('¿De dónde era el tenor Miguel Fleta?', 'De Aragón', ['De Sevilla', 'De Milán', 'De Valencia']),
          ('¿En qué acto paró Toscanini la orquesta?', 'En el tercero', ['En el primero', 'En el segundo', 'En el cuarto'])]),
        ('La maestra de la Callas',
         'Elvira de Hidalgo nació en Valderrobres, un pueblo de Teruel. Debutó en Nápoles en 1908, cuando tenía 16 años, '
         'con el papel de Rosina en «El barbero de Sevilla». Muchos años después dio clases de canto en Atenas. '
         'Allí tuvo una alumna que llegaría a ser una de las sopranos más famosas del siglo: María Callas.',
         [('¿Dónde está Valderrobres?', 'En Teruel', ['En Huesca', 'En Nápoles', 'En Atenas']),
          ('¿Cuántos años tenía Elvira al debutar?', '16', ['8', '26', '36']),
          ('¿Qué papel cantó en su debut?', 'Rosina', ['Carmen', 'Violeta', 'Norma']),
          ('¿En qué ciudad dio clase a María Callas?', 'En Atenas', ['En Nápoles', 'En Roma', 'En Madrid'])]),
        ('Del ut al do',
         'Los nombres de las notas vienen de un himno a San Juan. En el siglo XI, el monje Guido de Arezzo tomó la primera sílaba '
         'de cada verso: ut, re, mi, fa, sol, la. Más tarde, el ut se cambió por do, que se canta mejor, y se añadió el si, '
         'por «Sancte Ioannes», San Juan en latín.',
         [('¿A quién está dedicado el himno?', 'A San Juan', ['A San Pedro', 'A la Virgen', 'A Santa Cecilia']),
          ('¿Quién puso nombre a las notas?', 'Guido de Arezzo', ['Juan de Arezzo', 'Guido de Milán', 'Santo Tomás']),
          ('¿Qué sílaba se cambió por do?', 'Ut', ['Re', 'La', 'Si']),
          ('¿De dónde viene el si?', 'De «Sancte Ioannes»', ['De «Sol y Luna»', 'De «Silencio»', 'De «Sevilla»'])]),
        ('Las voces del coro',
         'En un coro mixto, las voces se reparten en cuatro cuerdas. Las sopranos cantan lo más agudo y las contraltos, más grave; '
         'entre los hombres, los tenores cantan agudo y los bajos, muy grave. El director marca el compás con las manos '
         'y cada cantor sigue su parte en la partitura.',
         [('¿En cuántas cuerdas se reparten las voces?', 'En cuatro', ['En dos', 'En tres', 'En seis']),
          ('¿Quiénes cantan lo más agudo?', 'Las sopranos', ['Las contraltos', 'Los tenores', 'Los bajos']),
          ('¿Con qué marca el compás el director?', 'Con las manos', ['Con un tambor', 'Con los pies', 'Con la voz']),
          ('¿Dónde sigue cada cantor su parte?', 'En la partitura', ['En una pantalla', 'En el programa', 'En una pizarra'])]),
        ('Los autores de la copla',
         'Antonio Quintero, Rafael de León y Manuel Quiroga escribieron juntos muchas de las coplas más conocidas. '
         'Rafael de León nació en Sevilla en 1908, y Quiroga también era sevillano. '
         'De ellos son «Ojos verdes», de 1937, «Tatuaje», de 1941, y «A tu vera», de 1962.',
         [('¿Cuántos autores eran?', 'Tres', ['Dos', 'Cuatro', 'Cinco']),
          ('¿En qué año nació Rafael de León?', '1908', ['1918', '1937', '1898']),
          ('¿De qué año es «Tatuaje»?', '1941', ['1937', '1962', '1951']),
          ('¿De dónde era Quiroga?', 'De Sevilla', ['De Madrid', 'De Valencia', 'De Cádiz'])]),
        ('Un sevillano en París',
         'Joaquín Turina nació en Sevilla en 1882. De 1905 a 1914 vivió en París, donde estudió composición y se hizo amigo de Manuel de Falla. '
         'En 1914 volvieron juntos a Madrid. Entre sus obras más conocidas están las «Danzas fantásticas», de 1919, y «La oración del torero».',
         [('¿En qué ciudad nació Turina?', 'En Sevilla', ['En Madrid', 'En Cádiz', 'En París']),
          ('¿Dónde estudió composición?', 'En París', ['En Viena', 'En Roma', 'En Londres']),
          ('¿Con quién volvió a Madrid?', 'Con Manuel de Falla', ['Con Isaac Albéniz', 'Con Enrique Granados', 'Con Pablo Sarasate']),
          ('¿De qué año son las «Danzas fantásticas»?', '1919', ['1914', '1905', '1882'])]),
    ],
}

# Campos que se muestran en «Recuerda la ficha» (atributo, etiqueta, pregunta)
FICHAS = {
    'pintura': [
        {'kind': 'cuadro', 'fields': [['autor', 'Pintor', '¿Quién lo pintó?'], ['año', 'Año', '¿En qué año se pintó?'], ['museo', 'Museo', '¿En qué museo está?']]},
    ],
    'cine': [
        {'kind': 'pelicula', 'fields': [['director', 'Dirección', '¿Quién la dirigió?'], ['año', 'Año', '¿De qué año es?'], ['reparto', 'Protagonistas', '¿Quiénes la protagonizan?']]},
    ],
    'semanasanta': [
        {'kind': 'imagen', 'fields': [['hermandad', 'Hermandad', '¿De qué hermandad es?'], ['dia', 'Día', '¿Qué día sale?']]},
        {'kind': 'templo', 'fields': [['hermandades', 'Hermandades', '¿Qué hermandades tienen aquí su sede?']]},
    ],
    'betis': [
        {'kind': 'jugador', 'fields': [['posicion', 'Puesto', '¿En qué puesto jugaba?'], ['epoca', 'Época', '¿En qué época jugó?']]},
    ],
    'guadalcanal': [
        {'kind': 'lugar', 'fields': [['tipo', 'Tipo', '¿Qué tipo de lugar es?'], ['siglo', 'Siglo', '¿De qué siglo es?']]},
    ],
    'musica': [
        {'kind': 'instrumento', 'fields': [['familia', 'Familia', '¿De qué familia es?'], ['toca', 'Se toca', '¿Cómo se toca?']]},
        {'kind': 'musico', 'fields': [['oficio', 'Fue', '¿A qué se dedicó?'], ['ciudad', 'Nació en', '¿Dónde nació?'], ['vida', 'Vivió', '¿Cuándo vivió?']]},
        {'kind': 'obra', 'fields': [['genero', 'Género', '¿Qué tipo de obra es?'], ['autor', 'Autor', '¿Quién es el autor?'], ['año', 'Año', '¿De qué año es?']]},
    ],
}

# Clasificar por la fecha que aparece en pantalla
CLASIFICAR = {
    'pintura': [{'kind': 'cuadro', 'attr': 'año', 'what': 'cuadro'}],
    'cine': [{'kind': 'pelicula', 'attr': 'año', 'what': 'película'}],
    'betis': [{'kind': 'evento', 'attr': 'año', 'what': 'momento'}],
    'guadalcanal': [{'kind': 'hito', 'attr': 'año', 'what': 'hecho'}],
    'musica': [{'kind': 'obra', 'attr': 'año', 'what': 'obra'}],
}

# Ordenar con las fechas a la vista (o memorizadas antes, en niveles altos)
CRONO = {
    'pintura': [{'q': 'Ordena los cuadros del más antiguo al más reciente', 'kind': 'cuadro', 'attr': 'año', 'sub': 'autor', 'scale': 1.5}],
    'cine': [{'q': 'Ordena las películas de la más antigua a la más reciente', 'kind': 'pelicula', 'attr': 'año', 'sub': 'director', 'scale': 0.35}],
    'betis': [{'q': 'Ordena estos momentos del más antiguo al más reciente', 'kind': 'evento', 'attr': 'año', 'scale': 1}],
    'guadalcanal': [{'q': 'Ordena estos hechos del más antiguo al más reciente', 'kind': 'hito', 'attr': 'año', 'scale': 1.5}],
    'musica': [{'q': 'Ordena las obras de la más antigua a la más reciente', 'kind': 'obra', 'attr': 'año', 'sub': 'autor', 'scale': 1},
               {'q': 'Ordena a estos músicos del que nació antes al que nació después', 'kind': 'musico', 'attr': 'nacimiento', 'sub': 'oficio', 'scale': 1}],
}
