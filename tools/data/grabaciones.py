"""Fragmentos de grabaciones históricas que usa el juego «Parejas de sonidos».

Todas salen del National Jukebox de la Biblioteca del Congreso de Estados Unidos
(www.loc.gov/collections/national-jukebox) y son anteriores a 1923: allí están en el dominio
público desde el 1 de enero de 2022, y en España sus derechos también han caducado.
Antes de añadir una hay que mirar tres cosas: que el DISCO sea anterior a 1923, que el
COMPOSITOR muriera hace más de 80 años y, si se canta, que también el LIBRETISTA.
Por eso no están, por ejemplo, «O mio babbino caro» (Forzano, 1970), «La alegría de la huerta»
(Antonio Paso, 1958) ni «El guitarrico» (Fernández de la Puente, 1955).

Cada línea: nombre del archivo, número en el National Jukebox, segundo inicial y final,
título (vacío si el disco solo dice la obra), obra, autor, intérpretes, año del disco, tipo de voz o conjunto, «o» ópera o «z» zarzuela.
"""
GRABACIONES = [
    # Tenores
    ('donna', 126158, 11.0, 18.3, 'La donna è mobile', 'Rigoletto', 'Verdi', 'Enrico Caruso', 1908, 'tenor', 'o'),
    ('pira', 122539, 9.0, 15.6, 'Di quella pira', 'Il trovatore', 'Verdi', 'Enrico Caruso', 1906, 'tenor', 'o'),
    ('lucevan', 128039, 88.9, 97.9, 'E lucevan le stelle', 'Tosca', 'Puccini', 'Enrico Caruso', 1909, 'tenor', 'o'),
    ('lagrima', 296220, 39.4, 47.2, 'Una furtiva lagrima', 'L’elisir d’amore', 'Donizetti', 'Enrico Caruso', 1911, 'tenor', 'o'),
    ('manina', 134198, 6.6, 14.8, 'Che gelida manina', 'La bohème', 'Puccini', 'Giovanni Martinelli', 1913, 'tenor', 'o'),
    ('cielo', 128657, 14.5, 22.9, 'Cielo e mar', 'La Gioconda', 'Ponchielli', 'Enrico Caruso', 1910, 'tenor', 'o'),
    ('werther', 131263, 22.9, 31.2, 'Pourquoi me réveiller', 'Werther', 'Massenet', 'Edmond Clément', 1911, 'tenor', 'o'),
    ('payaso', 11941, 96.7, 104.5, 'Vesti la giubba', 'Pagliacci', 'Leoncavallo', 'Giovanni Martinelli', 1914, 'tenor', 'o'),
    ('marina', 761549, 8.1, 14.6, '', 'Marina', 'Arrieta', 'Florencio Constantino', 1909, 'tenor', 'z'),
    ('flores', 134890, 82.8, 89.2, 'Flores purísimas', 'El milagro de la Virgen', 'Chapí', 'Enrico Caruso', 1914, 'tenor', 'z'),
    ('hungara', 188437, 39.4, 47.6, 'Canción húngara', 'Alma de Dios', 'José Serrano', 'Carlos Mejía', 1918, 'tenor', 'z'),
    # Sopranos y contraltos
    ('caro', 20153, 29.9, 36.6, 'Caro nome', 'Rigoletto', 'Verdi', 'Amelita Galli-Curci', 1917, 'soprano', 'o'),
    ('voce', 24071, 82.2, 88.8, 'Una voce poco fa', 'Il barbiere di Siviglia', 'Rossini', 'Amelita Galli-Curci', 1917, 'soprano', 'o'),
    ('beldi', 134649, 5.0, 13.0, 'Un bel dì, vedremo', 'Madama Butterfly', 'Puccini', 'Ema Destinnová', 1914, 'soprano', 'o'),
    ('vissi', 127858, 6.9, 15.1, 'Vissi d’arte', 'Tosca', 'Puccini', 'Geraldine Farrar', 1913, 'soprano', 'o'),
    ('lucia', 20110, 220.4, 229.7, 'Escena de la locura', 'Lucia di Lammermoor', 'Donizetti', 'Amelita Galli-Curci', 1917, 'soprano', 'o'),
    ('lakme', 20144, 102.8, 110.8, 'Aria de las campanillas', 'Lakmé', 'Delibes', 'Amelita Galli-Curci', 1917, 'soprano', 'o'),
    ('julieta', 21633, 13.6, 22.2, 'Je veux vivre', 'Roméo et Juliette', 'Gounod', 'Amelita Galli-Curci', 1917, 'soprano', 'o'),
    ('muneca', 18033, 9.2, 15.2, 'Canción de la muñeca', 'Los cuentos de Hoffmann', 'Offenbach', 'Mabel Garrison', 1916, 'soprano', 'o'),
    ('brunilda', 124121, 4.0, 12.3, 'Hojotoho!', 'La valquiria', 'Wagner', 'Johanna Gadski', 1916, 'soprano', 'o'),
    ('musetta', 16462, 6.9, 15.1, 'Vals de Musetta', 'La bohème', 'Puccini', 'Alma Gluck', 1916, 'soprano', 'o'),
    ('habanera', 11761, 5.5, 11.8, 'Habanera', 'Carmen', 'Bizet', 'Geraldine Farrar', 1914, 'soprano', 'o'),
    ('sanson', 123821, 81.9, 89.5, 'Mon cœur s’ouvre à ta voix', 'Samson et Dalila', 'Saint-Saëns', 'Louise Homer', 1914, 'contralto', 'o'),
    ('vampa', 123811, 2.2, 9.4, 'Stride la vampa', 'Il trovatore', 'Verdi', 'Louise Homer', 1909, 'contralto', 'o'),
    ('fuego', 9164, 9.9, 16.5, 'Romanza', 'Jugar con fuego', 'Barbieri', 'Adelina Vehí', 1910, 'soprano', 'z'),
    ('margaux', 6851, 52.0, 59.9, 'Vals', 'Château Margaux', 'Fernández Caballero', 'Juana Ramón', 1907, 'soprano', 'z'),
    ('cabo', 6844, 10.0, 17.2, 'Romanza', 'El cabo primero', 'Fernández Caballero', 'Juana Ramón', 1907, 'soprano', 'z'),
    ('magyares', 190348, 22.3, 29.6, '', 'Los magyares', 'Gaztambide', 'Emilia Vergeri', 1909, 'soprano', 'z'),
    ('bohemios', 9132, 47.7, 56.9, 'Romanza', 'Bohemios', 'Vives', 'Adelina Vehí', 1910, 'soprano', 'z'),
    ('pancha', 134835, 37.4, 43.6, '', 'Niña Pancha', 'Romea y Valverde', 'Lucrezia Bori', 1914, 'soprano', 'z'),
    ('gatita', 6852, 6.0, 14.0, '', 'La gatita blanca', 'Giménez y Vives', 'Esperanza Iris', 1907, 'soprano', 'z'),
    # Barítonos y bajos
    ('figaro', 188720, 5.4, 12.8, 'Largo al factotum', 'Il barbiere di Siviglia', 'Rossini', 'Titta Ruffo', 1920, 'barítono', 'o'),
    ('toreador', 131050, 69.9, 77.3, 'Canción del toreador', 'Carmen', 'Bizet', 'Pasquale Amato', 1911, 'barítono', 'o'),
    ('cortigiani', 131231, 2.8, 8.6, 'Cortigiani, vil razza dannata', 'Rigoletto', 'Verdi', 'Pasquale Amato', 1911, 'barítono', 'o'),
    ('lucero', 251933, 13.8, 21.9, 'Canción a la estrella', 'Tannhäuser', 'Wagner', 'Emilio de Gogorza', 1909, 'barítono', 'o'),
    ('calumnia', 125865, 8.6, 17.4, 'La calunnia è un venticello', 'Il barbiere di Siviglia', 'Rossini', 'Marcel Journet', 1912, 'bajo', 'o'),
    ('becerro', 122693, 7.9, 15.2, 'Le veau d’or', 'Faust', 'Gounod', 'Marcel Journet', 1912, 'bajo', 'o'),
    ('tempestad', 121760, 46.9, 54.6, 'Monólogo', 'La tempestad', 'Chapí', 'Emilio de Gogorza', 1905, 'barítono', 'z'),
    ('bretana', 6232, 6.0, 13.9, 'Salve, costa de Bretaña', 'La tempestad', 'Chapí', 'Rafael Gil', 1905, 'tenor', 'z'),
    ('juramento', 123648, 15.2, 22.6, 'Cuál brilla el sol', 'El juramento', 'Gaztambide', 'Carlos Cáceres', 1906, 'barítono', 'z'),
    ('bruja', 123655, 5.6, 12.0, '', 'La bruja', 'Chapí', 'Carlos Cáceres', 1906, 'barítono', 'z'),
    ('reyes', 127771, 22.8, 31.1, '', 'La noche de Reyes', 'José Serrano', 'Félix La Sierra', 1909, 'tenor', 'z'),
    ('gracia', 121079, 13.6, 21.4, 'Caballero de Gracia', 'La Gran Vía', 'Chueca y Valverde', 'Emilio de Gogorza', 1905, 'barítono', 'z'),
    # Dúos, conjuntos y coros
    ('traviata', 135031, 19.0, 27.4, 'Brindis', 'La traviata', 'Verdi', 'Enrico Caruso y Alma Gluck', 1914, 'dúo', 'o'),
    ('barcarola', 135172, 5.6, 15.3, 'Barcarola', 'Los cuentos de Hoffmann', 'Offenbach', 'Alma Gluck y Louise Homer', 1914, 'dúo', 'o'),
    ('cuarteto', 124497, 104.8, 112.4, 'Cuarteto', 'Rigoletto', 'Verdi', 'Abott, Homer, Caruso y Scotti', 1907, 'conjunto', 'o'),
    ('sexteto', 21582, 80.4, 87.9, 'Sexteto', 'Lucia di Lammermoor', 'Donizetti', 'Galli-Curci, Caruso, De Luca y otros', 1917, 'conjunto', 'o'),
    ('yunques', 134560, 63.5, 71.0, 'Coro de los yunques', 'Il trovatore', 'Verdi', 'Victor Male Chorus', 1914, 'coro', 'o'),
    ('peregrinos', 134562, 90.0, 97.5, 'Coro de peregrinos', 'Tannhäuser', 'Wagner', 'Victor Male Chorus', 1914, 'coro', 'o'),
    ('miserere', 13020, 11.0, 18.7, 'Miserere', 'Il trovatore', 'Verdi', 'Coro del Metropolitan', 1915, 'coro', 'o'),
    ('brindis', 6196, 2.5, 10.5, 'Brindis', 'Marina', 'Arrieta', 'Rafael Gil y José Torres Ovando', 1905, 'dúo', 'z'),
    ('africana', 340004, 45.0, 52.4, 'Dúo de Giuseppini y Querubini', 'El dúo de La Africana', 'Fernández Caballero', 'Emilio Sagi-Barba y López', 1915, 'dúo', 'z'),
    ('rosas', 12998, 39.6, 47.6, 'Dúo', 'El puñao de rosas', 'Chapí', 'Lucrezia Bori y Andrés de Segurola', 1915, 'dúo', 'z'),
    ('anillo', 6830, 34.9, 42.9, 'Dúo', 'El anillo de hierro', 'Marqués', 'Juana Ramón y Rafael Gil', 1907, 'dúo', 'z'),
    ('campanas', 127766, 44.9, 51.0, 'Dúo', 'Ruido de campanas', 'Lleó', 'Emilia Vergeri y Félix La Sierra', 1909, 'dúo', 'z'),
    ('ratas', 6280, 11.7, 19.0, 'Jota de los Ratas', 'La Gran Vía', 'Chueca y Valverde', 'Gil, Torres Ovando y Hermosa', 1905, 'conjunto', 'z'),
    # Orquestas y bandas
    ('tell', 223277, 25.7, 32.2, 'Obertura: el galope', 'Guillermo Tell', 'Rossini', 'Banda de Arthur Pryor', 1909, 'banda', 'o'),
    ('alba', 189403, 13.4, 22.4, 'Obertura: la calma', 'Guillermo Tell', 'Rossini', 'Orquesta Victor', 1916, 'orquesta', 'o'),
    ('lohengrin', 26022, 0.0, 7.9, 'Preludio del acto III', 'Lohengrin', 'Wagner', 'Orquesta Sinfónica de Boston', 1917, 'orquesta', 'o'),
    ('boda', 23475, 61.3, 69.6, 'Marcha nupcial', 'Lohengrin', 'Wagner', 'Orquesta de Victor Herbert', 1918, 'orquesta', 'o'),
    ('valquirias', 134379, 37.4, 44.5, 'Cabalgata de las valquirias', 'La valquiria', 'Wagner', 'Banda Vessella', 1914, 'banda', 'o'),
    ('cancan', 131072, 180.4, 187.9, 'Cancán', 'Orfeo en los infiernos', 'Offenbach', 'Banda de Arthur Pryor', 1911, 'banda', 'o'),
    ('horas', 130884, 78.0, 85.1, 'Danza de las horas', 'La Gioconda', 'Ponchielli', 'Orquesta de Victor Herbert', 1913, 'orquesta', 'o'),
    ('intermezzo', 337398, 69.4, 78.2, 'Intermezzo', 'Cavalleria rusticana', 'Mascagni', 'Orquesta Victor', 1912, 'orquesta', 'o'),
    ('aida', 131831, 70.0, 78.4, 'Marcha triunfal', 'Aida', 'Verdi', 'Banda de Sousa', 1912, 'banda', 'o'),
    ('goyescas', 18375, 22.9, 30.0, 'Intermedio', 'Goyescas', 'Granados', 'Orquesta McKee', 1916, 'orquesta', 'o'),
    ('granvia', 262008, 35.3, 42.6, 'Selección', 'La Gran Vía', 'Chueca y Valverde', 'Banda Vessella', 1912, 'banda', 'z'),
    ('pasodoble', 126886, 20.7, 28.8, 'Pasodoble', 'El puñao de rosas', 'Chapí', 'Orquesta Victor y Banda de Sousa', 1908, 'banda', 'z'),
    ('cadiz', 6866, 1.0, 8.8, 'Marcha', 'Cádiz', 'Chueca y Valverde', 'Banda de Policía de México', 1907, 'banda', 'z'),
    ('bateo', 6674, 15.3, 22.6, '', 'El bateo', 'Chueca', 'Banda Gascón', 1907, 'banda', 'z'),
    ('paraguas', 1062729, 31.8, 39.5, 'Mazurca de los paraguas', 'El año pasado por agua', 'Chueca y Valverde', 'Banda Española', 1906, 'banda', 'z'),
]
