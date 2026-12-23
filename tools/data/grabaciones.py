"""Fragmentos de grabaciones reales que usa el juego «Parejas de sonidos».

Antes de añadir una hay que mirar dos cosas, porque la app se publica en Estados Unidos y en España:
  La OBRA. El compositor y, si se canta, también el libretista murieron hace más de 80 años. Por eso no están, por ejemplo,
    «O mio babbino caro» (Forzano, 1970), «La alegría de la huerta» (Antonio Paso, 1958), «El guitarrico» (Fernández de la
    Puente, 1955) ni la canción a la luna de «Rusalka» (Kvapil, 1950).
  La GRABACIÓN. Vale una de estas:
    - Publicada hasta 1925 (en Estados Unidos, cada 1 de enero se añade un año: las de 1926, desde el 1-1-2027).
    - De un organismo del Gobierno de Estados Unidos, como sus bandas militares: nacen en el dominio público.
    - Cedida por quien canta o toca con CC0, CC BY o CC BY-SA. También valdría CC BY-NC-SA mientras la app sea gratis; nunca una ND,
      porque aquí se recorta. No basta con que un desconocido ponga «dominio público» a un disco comercial.
No valen las de los años 30 a 60 que en Europa ya son libres: en Estados Unidos aún tienen derechos.

FUENTES: quién la publica, licencia, trato que le da tools/make_audio.py (moderna, concierto o disco) y dirección.
GRABACIONES, una por línea: id (y nombre del archivo; si se rehace, otro nuevo, porque el móvil guarda los antiguos), fuente,
archivo (número en el National Jukebox, o «elemento/archivo» de archive.org), segundo inicial y final, título (vacío si no se sabe),
obra, autor, intérpretes, año (de la grabación o, si no consta, de su publicación), tipo de voz o conjunto, «o» ópera o «z» zarzuela.
"""
FUENTES = {
    'smce': dict(nombre='Coro de St Matthew’s y West London Sinfonia (Londres), conciertos de 2008 y 2011', licencia='CC0', trato='moderna',
                 url='https://archive.org/details/OperaAriasChorusesAndRossiniStabatMater'),
    'kala': dict(nombre='Recital de Patricia Rozario, Joanne D’Mello y Susanna Hurrell, con Mark Troop al piano (Goa, 2012)', licencia='CC BY 3.0', trato='concierto',
                 url='https://archive.org/details/TheStunningStratosphericSopranosAtTheKala'),
    'somerville': dict(nombre='ARTSomerville: Coro de Somerville y recital de Rachel Rynick y Eleuthera Sa (2008)', licencia='CC BY 3.0', trato='moderna',
                       url='https://archive.org/details/SongsInAutumn'),
    'estabrooks': dict(nombre='Jonathan Estabrooks', licencia='CC BY 2.5', trato='moderna',
                       url='https://archive.org/details/JonathanEstabrooksRivolgetealuilosguardo'),
    'martinez': dict(nombre='James Martinez', licencia='CC BY-SA 3.0', trato='moderna', url='https://archive.org/details/MozartSungByJamesMartinez'),
    'paris': dict(nombre='Conservatorio de París, para Open Book Publishers', licencia='CC BY 4.0', trato='moderna', url='https://archive.org/details/PORPORAPolifemoAltoGiove'),
    'laporte': dict(nombre='Michèle y Jo Laporte, Taller vocal de Les Herbiers', licencia='dominio público', trato='moderna', url='https://archive.org/details/AirDesBijoux'),
    'bandas': dict(nombre='Bandas de los Marines y de la Armada de Estados Unidos', licencia='dominio público', trato='moderna', url='https://archive.org/details/Retrospective_738'),
    'musopen': dict(nombre='Musopen', licencia='dominio público', trato='moderna', url='https://archive.org/details/MusopenCollectionAsFlac'),
    'gbia': dict(nombre='Discos de 1925 pasados por George Blood para Internet Archive', licencia='dominio público', trato='disco', cal=2, url='https://archive.org/details/georgeblood'),
    'loc': dict(nombre='National Jukebox, Biblioteca del Congreso de EE. UU.: discos de 1905 a 1920', licencia='dominio público', trato='disco',
                url='https://www.loc.gov/collections/national-jukebox/'),
}
GRABACIONES = [
    # ---------- Modernas ----------
    # Tenores
    ('aura', 'martinez', 'MozartSungByJamesMartinez/Mozart.mp3', 4.3, 13.4, 'Un’aura amorosa', 'Così fan tutte', 'Mozart', 'James Martinez', 2011, 'tenor', 'o'),
    ('bollenti', 'smce', 'OperaAriasChorusesAndRossiniStabatMater/05LungeDaLei-DeMieiBollenti.mp3', 131.3, 140.9, 'De’ miei bollenti spiriti', 'La traviata', 'Verdi', 'Alberto Sousa', 2011, 'tenor', 'o'),
    ('donna25', 'gbia', '78_la-donna-mobile-woman-is-fickle-act-3_tito-schipa-verdi_gbia0275497a/0275497a.flac', 17.3, 25.1, 'La donna è mobile', 'Rigoletto', 'Verdi', 'Tito Schipa', 1925, 'tenor', 'o'),
    # Barítonos
    ('conde', 'smce', 'OperaAriasChorusesAndRossiniStabatMater/03HaiGiaVintaLaCausa.mp3', 108.5, 115.6, 'Vedrò, mentr’io sospiro', 'Le nozze di Figaro', 'Mozart', 'Ricardo Panela', 2011, 'barítono', 'o'),
    ('onegin', 'estabrooks', 'JonathanEstabrooksOnegin_sAria_Kogdab_zhizndomashnimkrugom_-Tchaikovsky/06onegin2.wav', 201.0, 210.1, 'Aria de Oneguin', 'Eugenio Oneguin', 'Chaikovski', 'Jonathan Estabrooks', 2009, 'barítono', 'o'),
    ('rivolgete', 'estabrooks', 'JonathanEstabrooksRivolgetealuilosguardo/Rivolgetealuilosguardo3_22_07Reverb_vbr.mp3', 82.6, 90.8, 'Rivolgete a lui lo sguardo', 'Così fan tutte', 'Mozart', 'Jonathan Estabrooks', 2007, 'barítono', 'o'),
    ('papageno', 'estabrooks', 'JonathanEstabrooksPapagenoSuicideAria/papagenosuicide_small_mp4.mp4', 189.0, 198.2, 'Aria de Papageno', 'La flauta mágica', 'Mozart', 'Jonathan Estabrooks', 2009, 'barítono', 'o'),
    # Sopranos y mezzosopranos
    ('dehvieni', 'smce', 'OperaAriasChorusesAndRossiniStabatMater/01GiunseAlFinDehVieni.mp3', 95.0, 102.7, 'Deh vieni, non tardar', 'Le nozze di Figaro', 'Mozart', 'Susana Gaspar', 2011, 'soprano', 'o'),
    ('dido', 'smce', 'OperaAriasChorusesAndRossiniStabatMater/06WhenIAmLaid.mp3', 49.2, 60.0, 'Lamento de Dido', 'Dido y Eneas', 'Purcell', 'Cátia Moreso', 2011, 'mezzo', 'o'),
    ('vivre', 'kala', 'TheStunningStratosphericSopranosAtTheKala/01-firstpart.mp3', 2542.2, 2551.7, 'Je veux vivre', 'Roméo et Juliette', 'Gounod', 'Susanna Hurrell', 2012, 'soprano', 'o'),
    ('musetta12', 'kala', 'TheStunningStratosphericSopranosAtTheKala/01-firstpart.mp3', 2765.6, 2772.8, 'Vals de Musetta', 'La bohème', 'Puccini', 'Joanne D’Mello', 2012, 'soprano', 'o'),
    ('reina', 'kala', 'TheStunningStratosphericSopranosAtTheKala/02-secondpart.mp3', 158.3, 165.9, 'Aria de la Reina de la Noche', 'La flauta mágica', 'Mozart', 'Patricia Rozario', 2012, 'soprano', 'o'),
    ('adieu', 'kala', 'TheStunningStratosphericSopranosAtTheKala/02-secondpart.mp3', 730.6, 740.0, 'Adieu, notre petite table', 'Manon', 'Massenet', 'Susanna Hurrell', 2012, 'soprano', 'o'),
    ('piangero', 'kala', 'TheStunningStratosphericSopranosAtTheKala/01-firstpart.mp3', 1766.4, 1775.7, 'Piangerò la sorte mia', 'Giulio Cesare', 'Händel', 'Joanne D’Mello', 2012, 'soprano', 'o'),
    ('leila', 'kala', 'TheStunningStratosphericSopranosAtTheKala/01-firstpart.mp3', 1568.8, 1577.3, 'Comme autrefois', 'Los pescadores de perlas', 'Bizet', 'Patricia Rozario', 2012, 'soprano', 'o'),
    ('lamero', 'somerville', 'SomervilleCommunityChorus2008/7-LameroSaroCosante.flac', 221.7, 228.4, 'L’amerò, sarò costante', 'Il re pastore', 'Mozart', 'Adriana Repetto', 2008, 'soprano', 'o'),
    ('joyas', 'laporte', 'AirDesBijoux/Gounod-AirDesBijouxroyan.mp3', 112.9, 120.8, 'Aria de las joyas', 'Faust', 'Gounod', 'Michèle Laporte', 2008, 'soprano', 'o'),
    ('altogiove', 'paris', 'PORPORAPolifemoAltoGiove/PORPORA_-_Polifemo-Alto_Giove.mp3', 73.4, 82.1, 'Alto Giove', 'Polifemo', 'Porpora', 'Victoire Bunel', 2016, 'soprano', 'o'),
    ('beaute', 'paris', 'RAMEAUEverythingOnEarthGivesWayToBeauty/RAMEAU.mp3', 28.6, 37.9, 'À la beauté tout cède', 'Les fêtes de Polymnie', 'Rameau', 'Dania El Zein', 2016, 'soprano', 'o'),
    ('seguidilla', 'gbia', '78_carmen-seguidilla-near-the-walls-of-seville_jeanne-gordon-bizet_gbia0186800a/0186800a.flac', 17.9, 26.6, 'Seguidilla', 'Carmen', 'Bizet', 'Jeanne Gordon', 1925, 'contralto', 'o'),
    # Dúos y coros
    ('lakme-duo', 'somerville', 'SongsInAutumn/06FromLakme-LeoDelibes.flac', 67.4, 76.5, 'Dúo de las flores', 'Lakmé', 'Delibes', 'Rachel Rynick y Eleuthera Sa', 2008, 'dúo', 'o'),
    ('sullaria', 'somerville', 'SongsInAutumn/03FromLeNozzeDiFigaro-Mozart.flac', 141.6, 150.4, 'Sull’aria', 'Le nozze di Figaro', 'Mozart', 'Rachel Rynick y Eleuthera Sa', 2008, 'dúo', 'o'),
    ('laci', 'somerville', 'SomervilleCommunityChorus2008/5-LaCiDarumLaMano.flac', 75.9, 84.7, 'Là ci darem la mano', 'Don Giovanni', 'Mozart', 'Rob Woodin y Mary Gerbi', 2008, 'dúo', 'o'),
    ('brunettino', 'kala', 'TheStunningStratosphericSopranosAtTheKala/01-firstpart.mp3', 2083.8, 2093.0, 'Prenderò quel brunettino', 'Così fan tutte', 'Mozart', 'Susanna Hurrell y Joanne D’Mello', 2012, 'dúo', 'o'),
    ('asno', 'laporte', 'DuoDeLane/AtelierVocal-Ardelay-199.-Messager-DuoDeLne.mp3', 21.9, 30.5, 'Dúo del asno', 'Véronique', 'Messager', 'Taller vocal de Les Herbiers', 1990, 'dúo', 'o'),
    ('regimiento', 'laporte', 'TheDaughterOfTheRegiment/Donizetti_-_Le_beau_vingt-et-unime.mp3', 113.3, 123.2, 'El hermoso veintiuno', 'La hija del regimiento', 'Donizetti', 'Conjunto Amarante', 2000, 'coro', 'o'),
    ('nupcial', 'smce', 'OperaAriasChorusesAndRossiniStabatMater/02BridalChorusWagner.mp3', 8.1, 14.7, 'Coro nupcial', 'Lohengrin', 'Wagner', 'Coro de St Matthew’s, Londres', 2011, 'coro', 'o'),
    ('vapensiero', 'smce', 'OperaAriasChorusesAndRossiniStabatMater/04ChorusOfHebrewSlaves.mp3', 72.9, 81.9, 'Va, pensiero', 'Nabucco', 'Verdi', 'Coro de St Matthew’s, Londres', 2011, 'coro', 'o'),
    # Orquestas y bandas
    ('aida02', 'bandas', 'Retrospective_738/08TriumphalMarchFromAida.mp3', 91.3, 99.8, 'Marcha triunfal', 'Aida', 'Verdi', 'Banda de los Marines de EE. UU.', 2002, 'banda', 'o'),
    ('horas02', 'bandas', 'Retrospective_738/07DanceOfTheHoursFromLaGioconda.mp3', 230.6, 238.6, 'Danza de las horas', 'La Gioconda', 'Ponchielli', 'Banda de los Marines de EE. UU.', 2002, 'banda', 'o'),
    ('zampa', 'bandas', 'Overtures/ZampaOverture.mp3', 0.0, 8.6, 'Obertura', 'Zampa', 'Hérold', 'Banda de la Armada de EE. UU.', 2003, 'banda', 'o'),
    ('guarani', 'bandas', 'Overtures/IlGuaranyOverture.mp3', 0.2, 9.4, 'Obertura', 'El guaraní', 'Carlos Gomes', 'Banda de la Armada de EE. UU.', 2003, 'banda', 'o'),
    ('oberon', 'bandas', 'LightCavalryOvertureAndOtherWarhorses/OberonOverture.mp3', 174.6, 183.2, 'Obertura', 'Oberon', 'Weber', 'Banda de la Armada de EE. UU.', 2005, 'banda', 'o'),
    ('argel', 'bandas', 'LightCavalryOvertureAndOtherWarhorses/TheItalianGirlInAlgiersOverture.mp3', 117.3, 126.0, 'Obertura', 'La italiana en Argel', 'Rossini', 'Banda de la Armada de EE. UU.', 2005, 'banda', 'o'),
    ('factotum', 'bandas', 'BarberOfSeville_719/Rossini_Largo_Al_Factotum_Barber_of_Seville.mp3', 29.0, 38.0, 'Largo al factotum', 'Il barbiere di Siviglia', 'Rossini', 'Banda de la Armada de EE. UU.', 2012, 'banda', 'o'),
    ('luisa', 'bandas', 'OvertureToLuisaMiller/overture_to_louisa_miller.mp3', 42.0, 51.0, 'Obertura', 'Luisa Miller', 'Verdi', 'Banda de los Marines de EE. UU.', 2009, 'banda', 'o'),
    ('juana', 'bandas', 'OvertureToGiovannaDarco/overture_to_giovanna.mp3', 40.0, 49.0, 'Obertura', 'Juana de Arco', 'Verdi', 'Banda de los Marines de EE. UU.', 2010, 'banda', 'o'),
    ('saba', 'bandas', 'FromFifeAndDrum/09GrandMarchFromTheQueenOfSheba.mp3', 27.0, 36.4, 'Gran marcha', 'La reina de Saba', 'Gounod', 'Banda de los Marines de EE. UU.', 2011, 'banda', 'o'),
    ('polonesa', 'bandas', 'ftePolonaiseFromLeRoiMalgLui/06_fetePolonaise_FromLeRoiMalgreLui.mp3', 64.5, 73.5, 'Fiesta polaca', 'El rey a su pesar', 'Chabrier', 'Banda de los Marines de EE. UU.', 2009, 'banda', 'o'),
    ('parsifal', 'bandas', 'Parsifal/parsifal.mp3', 294.4, 303.8, 'Preludio', 'Parsifal', 'Wagner', 'Banda de los Marines de EE. UU.', 2013, 'banda', 'o'),
    ('figaro12', 'musopen', 'MusopenCollectionAsFlac/WolfgangAmadeusMozart-MarriageOfFigaro.flac', 5.5, 14.0, 'Obertura', 'Le nozze di Figaro', 'Mozart', 'Orquesta de Musopen', 2012, 'orquesta', 'o'),
    ('flauta12', 'musopen', 'MusopenCollectionAsFlac/WolfgangAmadeusMozart-MagicFluteOverture.flac', 93.6, 102.6, 'Obertura', 'La flauta mágica', 'Mozart', 'Orquesta de Musopen', 2012, 'orquesta', 'o'),
    ('polonesa-onegin', 'smce', 'smce2008-06-07.EugeneOnegin/203_Polonaise.mp3', 28.0, 37.4, 'Polonesa', 'Eugenio Oneguin', 'Chaikovski', 'West London Sinfonia', 2008, 'orquesta', 'o'),
    ('vals-onegin', 'smce', 'smce2008-06-07.EugeneOnegin/112_Entracte_And_Waltz_With_Chorus.mp3', 157.1, 166.2, 'Vals', 'Eugenio Oneguin', 'Chaikovski', 'West London Sinfonia', 2008, 'orquesta', 'o'),
    # ---------- Discos antiguos: los que mejor se conservan ----------
    # Tenores
    ('d-pira', 'loc', '122539', 9.0, 15.6, 'Di quella pira', 'Il trovatore', 'Verdi', 'Enrico Caruso', 1906, 'tenor', 'o'),
    ('d-lucevan', 'loc', '128039', 88.9, 97.9, 'E lucevan le stelle', 'Tosca', 'Puccini', 'Enrico Caruso', 1909, 'tenor', 'o'),
    ('d-lagrima', 'loc', '296220', 39.4, 47.2, 'Una furtiva lagrima', 'L’elisir d’amore', 'Donizetti', 'Enrico Caruso', 1911, 'tenor', 'o'),
    ('d-manina', 'loc', '134198', 6.6, 14.8, 'Che gelida manina', 'La bohème', 'Puccini', 'Giovanni Martinelli', 1913, 'tenor', 'o'),
    ('d-cielo', 'loc', '128657', 14.5, 22.9, 'Cielo e mar', 'La Gioconda', 'Ponchielli', 'Enrico Caruso', 1910, 'tenor', 'o'),
    ('d-werther', 'loc', '131263', 22.9, 31.2, 'Pourquoi me réveiller', 'Werther', 'Massenet', 'Edmond Clément', 1911, 'tenor', 'o'),
    ('d-payaso', 'loc', '11941', 96.7, 104.5, 'Vesti la giubba', 'Pagliacci', 'Leoncavallo', 'Giovanni Martinelli', 1914, 'tenor', 'o'),
    ('d-marina', 'loc', '761549', 8.1, 14.6, '', 'Marina', 'Arrieta', 'Florencio Constantino', 1909, 'tenor', 'z'),
    ('d-flores', 'loc', '134890', 82.8, 89.2, 'Flores purísimas', 'El milagro de la Virgen', 'Chapí', 'Enrico Caruso', 1914, 'tenor', 'z'),
    ('d-hungara', 'loc', '188437', 39.4, 47.6, 'Canción húngara', 'Alma de Dios', 'José Serrano', 'Carlos Mejía', 1918, 'tenor', 'z'),
    ('d-reyes', 'loc', '127771', 22.8, 31.1, '', 'La noche de Reyes', 'José Serrano', 'Félix La Sierra', 1909, 'tenor', 'z'),
    # Barítonos y bajos
    ('d-figaro', 'loc', '188720', 5.4, 12.8, 'Largo al factotum', 'Il barbiere di Siviglia', 'Rossini', 'Titta Ruffo', 1920, 'barítono', 'o'),
    ('d-toreador', 'loc', '131050', 69.9, 77.3, 'Canción del toreador', 'Carmen', 'Bizet', 'Pasquale Amato', 1911, 'barítono', 'o'),
    ('d-cortigiani', 'loc', '131231', 2.8, 8.6, 'Cortigiani, vil razza dannata', 'Rigoletto', 'Verdi', 'Pasquale Amato', 1911, 'barítono', 'o'),
    ('d-lucero', 'loc', '251933', 13.8, 21.9, 'Canción a la estrella', 'Tannhäuser', 'Wagner', 'Emilio de Gogorza', 1909, 'barítono', 'o'),
    ('d-calumnia', 'loc', '125865', 8.6, 17.4, 'La calunnia è un venticello', 'Il barbiere di Siviglia', 'Rossini', 'Marcel Journet', 1912, 'bajo', 'o'),
    ('d-becerro', 'loc', '122693', 7.9, 15.2, 'Le veau d’or', 'Faust', 'Gounod', 'Marcel Journet', 1912, 'bajo', 'o'),
    ('d-tempestad', 'loc', '121760', 46.9, 54.6, 'Monólogo', 'La tempestad', 'Chapí', 'Emilio de Gogorza', 1905, 'barítono', 'z'),
    ('d-juramento', 'loc', '123648', 15.2, 22.6, 'Cuál brilla el sol', 'El juramento', 'Gaztambide', 'Carlos Cáceres', 1906, 'barítono', 'z'),
    ('d-bruja', 'loc', '123655', 5.6, 12.0, '', 'La bruja', 'Chapí', 'Carlos Cáceres', 1906, 'barítono', 'z'),
    ('d-gracia', 'loc', '121079', 13.6, 21.4, 'Caballero de Gracia', 'La Gran Vía', 'Chueca y Valverde', 'Emilio de Gogorza', 1905, 'barítono', 'z'),
    # Sopranos
    ('d-voce', 'loc', '24071', 82.2, 88.8, 'Una voce poco fa', 'Il barbiere di Siviglia', 'Rossini', 'Amelita Galli-Curci', 1917, 'soprano', 'o'),
    ('d-beldi', 'loc', '134649', 5.0, 13.0, 'Un bel dì, vedremo', 'Madama Butterfly', 'Puccini', 'Ema Destinnová', 1914, 'soprano', 'o'),
    ('d-vissi', 'loc', '127858', 6.9, 15.1, 'Vissi d’arte', 'Tosca', 'Puccini', 'Geraldine Farrar', 1913, 'soprano', 'o'),
    ('d-habanera', 'loc', '11761', 5.5, 11.8, 'Habanera', 'Carmen', 'Bizet', 'Geraldine Farrar', 1914, 'soprano', 'o'),
    ('d-brunilda', 'loc', '124121', 4.0, 12.3, 'Hojotoho!', 'La valquiria', 'Wagner', 'Johanna Gadski', 1916, 'soprano', 'o'),
    ('d-fuego', 'loc', '9164', 9.9, 16.5, 'Romanza', 'Jugar con fuego', 'Barbieri', 'Adelina Vehí', 1910, 'soprano', 'z'),
    ('d-margaux', 'loc', '6851', 52.0, 59.9, 'Vals', 'Château Margaux', 'Fernández Caballero', 'Juana Ramón', 1907, 'soprano', 'z'),
    ('d-cabo', 'loc', '6844', 10.0, 17.2, 'Romanza', 'El cabo primero', 'Fernández Caballero', 'Juana Ramón', 1907, 'soprano', 'z'),
    ('d-magyares', 'loc', '190348', 22.3, 29.6, '', 'Los magyares', 'Gaztambide', 'Emilia Vergeri', 1909, 'soprano', 'z'),
    ('d-bohemios', 'loc', '9132', 47.7, 56.9, 'Romanza', 'Bohemios', 'Vives', 'Adelina Vehí', 1910, 'soprano', 'z'),
    ('d-pancha', 'loc', '134835', 37.4, 43.6, '', 'Niña Pancha', 'Romea y Valverde', 'Lucrezia Bori', 1914, 'soprano', 'z'),
    ('d-gatita', 'loc', '6852', 6.0, 14.0, '', 'La gatita blanca', 'Giménez y Vives', 'Esperanza Iris', 1907, 'soprano', 'z'),
    # Dúos, conjuntos y coros
    ('d-traviata', 'loc', '135031', 19.0, 27.4, 'Brindis', 'La traviata', 'Verdi', 'Enrico Caruso y Alma Gluck', 1914, 'dúo', 'o'),
    ('d-sexteto', 'loc', '21582', 80.4, 87.9, 'Sexteto', 'Lucia di Lammermoor', 'Donizetti', 'Galli-Curci, Caruso, De Luca y otros', 1917, 'conjunto', 'o'),
    ('d-yunques', 'loc', '134560', 63.5, 71.0, 'Coro de los yunques', 'Il trovatore', 'Verdi', 'Victor Male Chorus', 1914, 'coro', 'o'),
    ('d-peregrinos', 'loc', '134562', 90.0, 97.5, 'Coro de peregrinos', 'Tannhäuser', 'Wagner', 'Victor Male Chorus', 1914, 'coro', 'o'),
    ('d-brindis', 'loc', '6196', 2.5, 10.5, 'Brindis', 'Marina', 'Arrieta', 'Rafael Gil y José Torres Ovando', 1905, 'dúo', 'z'),
    ('d-africana', 'loc', '340004', 45.0, 52.4, 'Dúo de Giuseppini y Querubini', 'El dúo de La Africana', 'Fernández Caballero', 'Emilio Sagi-Barba y López', 1915, 'dúo', 'z'),
    ('d-rosas', 'loc', '12998', 39.6, 47.6, 'Dúo', 'El puñao de rosas', 'Chapí', 'Lucrezia Bori y Andrés de Segurola', 1915, 'dúo', 'z'),
    ('d-anillo', 'loc', '6830', 34.9, 42.9, 'Dúo', 'El anillo de hierro', 'Marqués', 'Juana Ramón y Rafael Gil', 1907, 'dúo', 'z'),
    ('d-campanas', 'loc', '127766', 44.9, 51.0, 'Dúo', 'Ruido de campanas', 'Lleó', 'Emilia Vergeri y Félix La Sierra', 1909, 'dúo', 'z'),
    ('d-ratas', 'loc', '6280', 11.7, 19.0, 'Jota de los Ratas', 'La Gran Vía', 'Chueca y Valverde', 'Gil, Torres Ovando y Hermosa', 1905, 'conjunto', 'z'),
    # Orquestas y bandas
    ('d-lohengrin', 'loc', '26022', 0.0, 7.9, 'Preludio del acto III', 'Lohengrin', 'Wagner', 'Orquesta Sinfónica de Boston', 1917, 'orquesta', 'o'),
    ('d-tell', 'loc', '223277', 25.7, 32.2, 'Obertura: el galope', 'Guillermo Tell', 'Rossini', 'Banda de Arthur Pryor', 1909, 'banda', 'o'),
    ('d-valquirias', 'loc', '134379', 37.4, 44.5, 'Cabalgata de las valquirias', 'La valquiria', 'Wagner', 'Banda Vessella', 1914, 'banda', 'o'),
    ('d-cancan', 'loc', '131072', 180.4, 187.9, 'Cancán', 'Orfeo en los infiernos', 'Offenbach', 'Banda de Arthur Pryor', 1911, 'banda', 'o'),
    ('d-intermezzo', 'loc', '337398', 69.4, 78.2, 'Intermezzo', 'Cavalleria rusticana', 'Mascagni', 'Orquesta Victor', 1912, 'orquesta', 'o'),
    ('d-granvia', 'loc', '262008', 35.3, 42.6, 'Selección', 'La Gran Vía', 'Chueca y Valverde', 'Banda Vessella', 1912, 'banda', 'z'),
    ('d-pasodoble', 'loc', '126886', 20.7, 28.8, 'Pasodoble', 'El puñao de rosas', 'Chapí', 'Orquesta Victor y Banda de Sousa', 1908, 'banda', 'z'),
    ('d-cadiz', 'loc', '6866', 1.0, 8.8, 'Marcha', 'Cádiz', 'Chueca y Valverde', 'Banda de Policía de México', 1907, 'banda', 'z'),
]
