# Real Betis: jugadores, entrenadores y momentos del equipo. Lo lee tools/build_content.py (pack_betis).
# Las fotos son de Wikimedia Commons. Antes de añadir una hay que mirarla (que sea quien dice y que se le vea claro) y comprobar en
# su página que la licencia es libre. Nadie con la camiseta de otro equipo ni de una selección: con la del Betis o de calle. Una sola
# foto por persona: en los juegos sale con el nombre debajo, y dos caras con el mismo nombre confundirían. El nombre hace de
# identificador (bet-j-…): si se cambia, se pierde en lo guardado.
#
# Cada foto es (archivo, autor, licencia, foco[, PUZLE]). El foco es hacia dónde se recorta cuando no cabe entera, para que no se
# pierda la cara («50% 10%», arriba y en el centro); None la deja por el centro. PUZLE la deja salir también en el puzle y para colorear.
PUZLE = 'puzle'

# Quien no tiene foto libre, o solo con otra camiseta, se queda sin ella (None) y no sale en los juegos de imágenes.
# (nombre, puesto, época en el Betis, foto)
JUGADORES = [
    ('Luis del Sol', 'centrocampista', 'años 50', None),
    ('José Ramón Esnaola', 'portero', 'años 70 y 80', ('Esnaola 2013 002.jpg', 'Anual', 'CC BY-SA 3.0', '50% 5%', PUZLE)),
    ('Julio Cardeñosa', 'centrocampista', 'años 70 y 80', ('Cardeñosa década 1970.jpg', 'Autor desconocido', 'Dominio público', '60% 20%')),
    ('Rafael Gordillo', 'defensa', 'años 70 y 80', ('Rgordillo.jpg', 'Fran1515', 'CC BY-SA 4.0', '50% 20%')),
    ('Hipólito Rincón', 'delantero', 'años 80', ('Princon2014.jpg', 'Anual', 'CC BY-SA 3.0', '50% 40%')),
    ('Roberto Ríos', 'defensa', 'años 90', ('Roberto Ríos, 2013.jpg', 'Anual', 'CC BY-SA 3.0', '55% 40%', PUZLE)),
    ('Alfonso Pérez', 'delantero', 'años 90 y 2000', None),
    ('Finidi George', 'centrocampista', 'años 90', None),
    ('Toni Prats', 'portero', 'años 90 y 2000', None),
    ('Vlada Stošić', 'centrocampista', 'años 90', ('Stosic 2013 001.jpg', 'Anual', 'CC BY-SA 3.0', '50% 22%')),
    ('Denílson', 'centrocampista', 'años 90 y 2000', ('CASA ONZE - DENILSON.jpg', 'RicardoGuedesP', 'CC BY-SA 4.0', '50% 5%')),
    ('Joaquín Sánchez', 'centrocampista', 'años 2000 a 2020', ('Joaquín Sánchez 2022.jpg', 'Кирилл Венедиктов', 'CC BY-SA 3.0', '50% 10%', PUZLE)),
    ('Juanito Gutiérrez', 'defensa', 'años 2000', ('Juanito (Betis) 2008 01.jpg', 'Bartito y Anual', 'CC BY-SA 3.0', '50% 40%', PUZLE)),
    ('Capi', 'centrocampista', 'años 2000', ('Capi betis (cropped).JPG', 'Bartito', 'CC BY 3.0', '50% 30%', PUZLE)),
    ('Arzu', 'centrocampista', 'años 2000', ('Arzu betis.JPG', 'Bartito', 'CC BY-SA 3.0', '62% 50%')),
    ('Marcos Assunção', 'centrocampista', 'años 2000', ('Marcos Assunção.JPG', 'DanteCan', 'CC BY-SA 3.0', '50% 30%', PUZLE)),
    ('Toni Doblas', 'portero', 'años 2000', ('Doblas betis.JPG', 'Bartito', 'CC BY-SA 3.0', '50% 50%', PUZLE)),
    ('Ricardo Oliveira', 'delantero', 'años 2000', None),
    ('Edu', 'delantero', 'años 2000', ('Edu (R Betis) 2008.jpg', 'Bartito y Anual', 'CC BY-SA 3.0', '45% 40%')),
    ('Nano', 'defensa', 'años 2000 y 2010', ('Nano betis.JPG', 'Bartito', 'CC BY-SA 3.0', '30% 50%')),
    ('Fernando Vega', 'defensa', 'años 2000 y 2010', ('Fernandovegabetis.jpg', 'Gabrielpfm', 'CC0', '50% 10%', PUZLE)),
    ('Ricardo', 'portero', 'años 2000 y 2010', ('Ricardo Betis.JPG', 'Bartito', 'CC BY 3.0', '40% 25%', PUZLE)),
    ('Nélson', 'defensa', 'años 2000 y 2010', ('Nelson Betis.JPG', 'Bartito', 'CC BY 3.0', '45% 40%', PUZLE)),
    ('Rubén Castro', 'delantero', 'años 2010', ('RubénCastro.jpg', 'Gabrielcorbachobermejo', 'CC BY-SA 3.0', '75% 15%', PUZLE)),
    ('Salva Sevilla', 'centrocampista', 'años 2010', ('Salva sevilla.jpg', 'Anual', 'CC BY 3.0', '72% 20%', PUZLE)),
    ('David Belenguer', 'defensa', 'años 2000 y 2010', ('Belenguer betis.jpg', 'Anual', 'CC BY 3.0', '45% 20%', PUZLE)),
    ('Iriney', 'centrocampista', 'años 2010', ('Iriney 2.jpg', 'Anual', 'CC BY 3.0', '50% 5%', PUZLE)),
    ('Cañas', 'centrocampista', 'años 2010', ('Cañas.jpg', 'Anual', 'CC BY-SA 3.0', '50% 15%', PUZLE)),
    ('Álvaro Vadillo', 'delantero', 'años 2010', ('Álvaro Vadillo.jpg', 'Gabrielcorbachobermejo', 'CC BY-SA 3.0', '50% 30%', PUZLE)),
    ('Germán Pezzella', 'defensa', 'años 2010 y 2020', ('Germán Pezzella 2015001.jpg', 'Anual', 'CC BY-SA 4.0', '40% 15%', PUZLE)),
    ('Fabián Ruiz', 'centrocampista', 'años 2010', ('Fabian 2015001.jpg', 'Anual', 'CC BY-SA 4.0', '40% 12%', PUZLE)),
    ('Dani Ceballos', 'centrocampista', 'años 2010 y 2020', ('Ceballos 15001.jpg', 'Anual', 'CC BY-SA 4.0', '45% 20%', PUZLE)),
    ('Andrés Guardado', 'centrocampista', 'años 2010 y 2020', ('Guardado FC Zenit vs Real Betis, 17 February 2022, UEFA Europa League 03 (cropped).jpg', 'Vyacheslav Evdokimov / FC Zenit', 'CC BY-SA 3.0', '60% 10%', PUZLE)),
    ('Marc Bartra', 'defensa', 'años 2010 y 2020', ('Marc Bartra, durante un encuentro con el Real Betis Balompié (cropped).jpg', 'Gabriel Corbacho', 'CC BY-SA 4.0', '50% 5%', PUZLE)),
    ('Pau López', 'portero', 'años 2010', ('Pau Lopez 2019.jpg', 'הגמל התימני', 'CC BY-SA 4.0', '50% 2%')),
    ('Giovani Lo Celso', 'centrocampista', 'años 2010 y 2020', ('Giovani Lo Celso 2019 03 17 1.jpg', 'הגמל התימני', 'CC BY-SA 4.0', '68% 5%', PUZLE)),
    ('Nabil Fekir', 'centrocampista', 'años 2020', None),
    ('Borja Iglesias', 'delantero', 'años 2020', ('Borja iglesias presentación 002.jpg', 'Anual', 'CC BY-SA 4.0', '50% 40%', PUZLE)),
    ('Juanmi', 'delantero', 'años 2020', ('Juanmi vs Wendel FC Zenit vs Real Betis, 17 February 2022, UEFA Europa League 01.jpg', 'Vyacheslav Evdokimov / FC Zenit', 'CC BY-SA 3.0', '28% 40%', PUZLE)),
    ('Guido Rodríguez', 'centrocampista', 'años 2020', ('Guido vs Barrios FC Zenit vs Real Betis, 17 February 2022, UEFA Europa League 03 (cropped).jpg', 'Vyacheslav Evdokimov / FC Zenit', 'CC BY-SA 3.0', '55% 6%')),
    ('Claudio Bravo', 'portero', 'años 2020', None),
    ('Antony', 'delantero', 'años 2020', ('Antony - Betis - Partido Betis vs Valencia.jpg', 'FotosLaLiga', 'CC BY-SA 4.0', '65% 40%', PUZLE)),
    ('Álvaro Valles', 'portero', 'años 2020', ('Álvaro Valles 25002.jpg', 'Anual', 'CC BY-SA 4.0', '60% 45%')),
]

# (nombre, época en el banquillo, foto)
ENTRENADORES = [
    ('Luis Aragonés', 'años 80 y 90', ('Luis Aragones 2011.jpg', 'Doha Stadium Plus Qatar', 'CC BY 2.0', '45% 10%', PUZLE)),
    ('Lorenzo Serra Ferrer', 'años 90 y 2000', ('Serraferrer20019.jpg', 'RICKY2233', 'CC BY-SA 4.0', '40% 10%', PUZLE)),
    ('Paco Chaparro', 'años 2000', ('Chaparro betis.JPG', 'Bartito', 'CC BY-SA 3.0', '50% 50%', PUZLE)),
    ('Pepe Mel', 'años 2010', ('Pepe mel 2011 001.jpg', 'Anual', 'CC BY 3.0', '55% 40%', PUZLE)),
    ('Juan Merino', 'años 2010', ('Merino v2011.jpg', 'Bartito y Anual', 'CC BY-SA 3.0', '50% 10%', PUZLE)),
    ('Quique Setién', 'años 2010', ('Quique setién.jpg', 'Doxcumenta', 'CC0', '45% 20%')),
    ('Manuel Pellegrini', 'años 2020', ('Manuel pellegrini 2022m recepción.jpg', 'Junta de Andalucía', 'CC BY-SA 4.0', '50% 25%')),
]

# (qué es, pie, foto)
MOMENTOS = [
    ('El equipo de 1975', 'En el Villamarín, contra el Salamanca', ('Alineación real betis 1975 Betis-Salamanca.jpg', 'Autor desconocido', 'Dominio público', None)),
    ('El equipo de 1983', 'En el Villamarín', ('Real Betis 1983.jpg', 'Autor desconocido', 'Dominio público', None, PUZLE)),
    ('El equipo de 2011', 'La noche del 3 a 1 al Barcelona', ('Betis Copa 3-1.jpg', 'Erbudetriana', 'CC BY-SA 3.0', '35% 50%', PUZLE)),
    ('La Copa de 1977', 'En el estadio Benito Villamarín', ('Copa del Rey de 1977.jpg', 'CarlosVdeHabsburgo', 'CC BY-SA 4.0', '50% 30%', PUZLE)),
    ('Los campeones de Liga de 1935', 'Monumento en Sevilla', ('Monumento a los Campeones de 1935 02.jpg', 'CarlosVdeHabsburgo', 'CC BY-SA 4.0', '50% 40%', PUZLE)),
    ('La Copa de 2022', 'La celebración en La Cartuja', ('Betiscoparey2022.jpg', 'Junta de Andalucía', 'CC BY-SA 2.0', '55% 30%', PUZLE)),
    ('Celebrando un gol', 'Contra el Milan, en 2017', ('Fabián Ruiz 2-1.jpg', 'Bulopzt', 'CC BY-SA 4.0', '45% 50%', PUZLE)),
]
