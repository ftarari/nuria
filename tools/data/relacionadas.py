# Palabras del diccionario relacionadas con cada tema (además de VOCABULARIO, LEXICO y NOMBRES, que ya son suyos).
# Al elegir una temática en un juego de palabras, el juego propone solo palabras suyas, y en el Tablero valen el doble. Solo van
# las que por sí solas recuerdan al tema: «cirio» sí, «mesa» no. Una palabra puede ser de varios
# («banda»: Semana Santa y música). El generador añade las formas y comprueba que existan:
#   cirio      nombre: se añade el plural          dorado/a   adjetivo: masculino, femenino y plurales
#   pintar~    verbo: se añaden sus formas         gres!      sin plural
RELACIONADAS = {
'guadalcanal': '''
sierra serrano/a cerro loma ladera cumbre cima pico peña peñón peñasco roca piedra risco tajo barranco cañada vaguada llano llanura vega valle monte montaña
collado puerto alto cuesta senda sendero vereda camino trocha pista atajo ruta paseo caminante río ribera orilla cauce caudal arroyo regato charca laguna balsa alberca pantano
presa manantial fuente fontana pilar pilón caño chorro agua pozo noria acequia aljibe cántaro cubo cuba botijo sed charco barro lodo fango polvo tierra terrón arena grava
campo campero/a campestre campesino/a rural agrario/a finca cortijo cortijero/a hacienda dehesa huerta huerto hortelano/a parcela linde cerca cercado valla tapia muro mojón era pajar granero
establo cuadra corral gallinero chiquero zahúrda majada aprisco redil choza chozo cabaña casa caserío casona casita aldea pueblo villa villano/a lugareño/a vecino/a barrio calle calleja callejón
callejuela plaza plazuela plazoleta esquina acera adoquín empedrado/a farola fachada zaguán portal puerta portón cerrojo llave llavín aldaba ventana reja cierro balcón azotea tejado teja tejar alero chimenea hogar
lumbre leña leñador/a hoguera brasa ascua ceniza humo candela fuego fogón patio maceta geranio jazmín parra emparrado sombra cal encalar~ encalado/a blanquear~ adobe ladrillo viga
bodega bodeguero/a lagar tinaja barril bota vino vinatero/a mosto uva viña viñedo vid cepa racimo sarmiento pámpano vendimia vendimiar~ aceite aceitera aceituna olivo olivar olivarero/a almazara molino molinero/a muela
prensa alpechín garrote vara varear~ vareo verdeo oliva encina encinar bellota alcornoque corcho corchero/a descorche pino pinar piña piñón castaña castaño castañar castañero/a nuez nogal roble quejigo
álamo alameda chopo fresno sauce olmo almendra almendro higo higuera breva granada granado membrillo naranja naranjo limón limonero ciruela ciruelo cerezo cereza peral pera manzana manzano melocotón
jara jaral tomillo romero lavanda poleo orégano hinojo menta hierbabuena albahaca laurel manzanilla retama zarza zarzal mora brezo adelfa cardo ortiga malva amapola margarita lirio espino junco juncal caña cañaveral mimbre
esparto helecho musgo liquen seta hongo níscalo espárrago espliego hierba yerba pasto pastizal paja rastrojo heno forraje pienso trébol matorral mata maleza arbusto árbol arboleda bosque tronco rama hoja raíz
corteza semilla brote flor flora florido/a florecer~ polen savia resina trigo trigal cebada avena centeno espiga maíz mies grano garbanzo haba lenteja habichuela ajo cebolla tomate pimiento pepino calabaza
calabacín patata berenjena lechuga acelga espinaca melón sandía rábano zanahoria alcachofa sembrar~ siembra segar~ siega segador/a arar~ arado yunta surco regar~ riego labrar~ labrador/a labranza labriego/a
cosecha cosechar~ cosechero/a cultivo cultivar~ podar~ poda injerto abono estiércol azada azadón hoz guadaña rastrillo horca trillo trillar~ trilla tractor remolque carro carreta carretero/a yugo arreo aparejo alforja serón
espuerta cesto cesta canasto canasta capacho burro/a asno mulo/a yegua caballo potro/a jaca jinete rienda silla estribo herradura herrero herrar~ fragua yunque forja galope trote relincho establo
vaca toro buey ternero/a novillo/a becerro/a manso/a bravo/a ganado ganadero/a ganadería vaquero/a oveja carnero cordero/a borrego/a lana esquilar~ esquila cencerro pastor/a pastoreo pastorear~ zagal/a cayado zurrón manta rebaño
cabra cabrero/a cabrito chivo/a cerdo/a cochino/a ibérico/a lechón piara montanera porquero/a verraco matanza matarife jamón jamonero/a paleta lomo caña chorizo morcilla salchichón tocino chicharrón manteca embutido salazón
sal secadero curar~ curado/a queso quesero/a leche lechero/a cuajo suero requesón nata mantequilla gallo gallina pollo/a polluelo huevo nido pavo/a pato/a ganso/a oca paloma palomo palomar pichón conejo/a gazapo madriguera
liebre galgo/a perro/a podenco/a mastín ladrido gato/a gatito/a ratón rata zorro/a lobo/a jabalí ciervo/a corzo/a gamo lince gineta tejón erizo topo comadreja nutria lirón ardilla murciélago
águila halcón gavilán milano buitre búho mochuelo lechuza autillo cuco cigüeña grulla garza perdiz perdigón codorniz tórtola zorzal mirlo gorrión jilguero ruiseñor verderón golondrina vencejo abubilla
abejaruco cernícalo cuervo grajo urraca alondra pájaro ave plumaje pluma vuelo volar~ trino trinar~ abeja abejorro avispa colmena colmenar colmenero/a miel cera panal enjambre mariposa grillo cigarra
saltamontes! hormiga hormiguero araña telaraña mosca mosquito escarabajo libélula luciérnaga caracol lombriz lagarto/a lagartija culebra víbora serpiente rana sapo galápago tortuga salamanquesa pez trucha barbo
caza cazador/a cazar~ montería montero/a escopeta coto reclamo cepo trampa pesca pescador/a pescar~ guarda forestal parque sendero mirador paisaje horizonte naturaleza silvestre
sol soleado/a solana umbría sombra viento brisa aire nube nublado/a niebla neblina bruma lluvia lluvioso/a llover~ llovizna chaparrón aguacero tormenta trueno relámpago rayo granizo helada helar~ hielo escarcha nieve nevar~ rocío
frío fresco/a calor caluroso/a bochorno sequía invierno otoño verano primavera estío enero agosto alba aurora amanecer~ mediodía siesta tarde ocaso atardecer anochecer noche luna lunar estrella lucero cielo
mina minero/a minería mineral plata plomo galería galerista vagón vagoneta veta filón pico pala escoria carbón carbonero/a cisco picón cantera cantero/a barita
iglesia ermita ermitaño/a convento monasterio torre campanario campana campanada espadaña veleta reloj ábside mudéjar castillo muralla almena torreón arco puente calzada ruina romano/a árabe moro/a mora moruno/a
morisco/a alcázar medina conquista conquistar~ reconquista caballero hidalgo/a blasón pergamino crónica
crónica cronista leyenda antiguo/a antaño abuelo/a bisabuelo/a anciano/a raíces!
alcalde alcaldesa concejo concejal ayuntamiento cabildo pregón pregonero/a alguacil cura párroco sacristán monaguillo maestro/a escuela médico/a boticario/a botica herrador/a albañil carpintero/a carpintería zapatero/a sastre costurera panadero/a panadería
panadero/a pan hogaza mollete rosca harina masa amasar~ horno hornear~ hornada hornero/a levadura miga migas! mendrugo tahona tienda tendero/a mercado mercader mercadillo arriero/a trajinante venta ventero/a posada posadero/a mesón mesonero/a taberna tabernero/a tasca
bar casino peña tapa ración aperitivo cocina cocinero/a cocinar~ cocido puchero olla cazuela perol sartén trébede caldero caldereta navaja jarra jarro porrón gazpacho gazpachuelo salmorejo ajoblanco sopa
potaje guiso guisar~ guisado estofado asado asar~ aliño aliñar~ adobo revuelto tortilla croqueta ensalada picadillo pisto conserva mermelada compota arrope pestiño torta tortas rosco roscón buñuelo gañote polvorón mantecado perrunilla flor magdalena bizcocho dulce anís aguardiente licor aguardentero/a
feria feriante fiesta festejo romería romero/a peregrino/a peregrinar~ simpecado virgen patrona patrón santo/a procesión ofrenda promesa verbena baile bailar~ sevillana fandango jota castañuela palma palmas! copla cante cantar~ cantaor/a cantaora caseta farolillo farol cohete
rebujito cabalgata traca jornada jornal jornalero/a faena faenar~ peón peonada capataz mayoral aperador/a manijero/a gañán labor laborar~ temporal cuadrilla tajo descanso merienda merendar~ almuerzo talega fiambrera
sombrero gorra pañuelo delantal alpargata bota botas! zahón chaleco faja refajo mantón chal toca saya percal lino bordar~ bordado bordadora encaje bolillo aguja hilo ovillo rueca telar tejer~ tejedor/a colcha baúl arca arcón
cesta cestero/a alfarero/a alfarería torno vasija lebrillo orza cántara loza cerámica azulejo talabartero/a cuero correa curtido/a
comadre compadre charla tertulia saludo paz calma sosiego silencio tranquilo/a tranquilidad reposo quietud
''',
'semanasanta': '''
semana santo/a pasión pascua pascual cuaresma cuaresmal ceniza miércoles! jueves! viernes! sábado domingo ramos! gloria aleluya resurrección resucitar~ resucitado/a sepulcro sepultura entierro víspera vigilia triduo quinario novena septenario octava
ayuno ayunar~ abstinencia penitencia penitente penitencial pecado pecador/a perdón perdonar~ promesa voto exvoto fe fiel creyente devoto/a devoción devocionario culto rito ritual liturgia litúrgico/a
misa misal oficio oficiar~ sermón homilía plática prédica predicar~ predicador/a evangelio evangelista salmo salmista rezo rezar~ oración orar~ rosario credo ruego rogar~ rogativa plegaria letanía súplica bendición bendecir~ bendito/a consagrar~ hostia cáliz copón
custodia sagrario altar retablo ara presbiterio púlpito coro atril bóveda cúpula cripta claustro sacristía sacristán atrio pórtico campanario torre campana campanilla repique repicar~ redoble tañer~ templo basílica catedral catedralicio/a capilla
iglesia parroquia parroquial párroco parroquiano/a convento conventual monasterio monja monje fraile hermano/a hermandad cofradía cofrade cofradiero/a archicofradía cabildo mayordomo/a prioste diputado/a censor costalero/a costal costalería faja
trabajadera cuadrilla capataz contraguía contraguías! llamador martillo martillazo llamada levantá chicotá chicote racheo racheado/a racheo relevo igualá igualar~ ensayo ensayar~ mudá parihuela zanco pateros! peana canasto canastilla respiradero faldón
faldones! maniguetas! manigueta manigueto varal palio bambalina bambalinón crestería manto saya corona coronar~ coronación aureola diadema ráfaga puñal pañuelo encaje rostrillo mantilla peineta luto luctuoso/a morado/a púrpura
candelabro candelero candelería candela vela velón cirio cera cerero/a cerería mecha pabilo llama tulipa guardabrisa guardabrisas! farol faroles! luz luminoso/a alumbrar~ lumbre encender~ encendido/a goterón
flor flores! florero floral clavel clavellina claveles! lirio azucena rosa azahar jazmín orquídea calas! nardo iris! ramo ramillete jarrita ánfora friso exorno exornar~ adorno adornar~ monte calvario gólgota
cruz cruces! crucifijo crucificar~ crucificado/a crucifixión cruceta clavo lanza lanzada espina corona azote azotar~ flagelo flagelación columna esparto sudario escalera martillo hiel
nazareno/a túnica capa capirote capuz antifaz capuchón capillo cíngulo escapulario medalla cordón descalzo/a escudo botonadura papeleta vara varita insignia estandarte bandera banderín banderola guion simpecado senatus!
lábaro ciriales! cirial pértiga pertiguero/a acólito/a monaguillo/a turiferario/a incensario incienso naveta humo aroma perfume dalmática casulla alba ropón librea servidor/a paje bocina corneta cornetín trompeta tambor tamboril bombo platillo
timbal redoblar~ redoblante banda música músico/a marcha marchas! compás son saeta saetero/a cantar~ cante quejío capilla fagot oboe clarinete bombardino trompa partitura acorde silencio silencioso/a rumor bulla bullicio gentío
multitud muchedumbre cortejo comitiva procesión procesional procesionar~ desfile desfilar~ tramo itinerario carrera estación estacional salida entrada recogida revirá revirar~
balcón balconada palco tribuna acera adoquín arrabal barrio collación compás! dintel ojiva rampa
madrugada madrugá madrugar~ madrugador/a noche nocturno/a alba amanecer ocaso crepúsculo luna plenilunio estrella lluvia llover~ primavera primaveral abril marzo aroma olor brisa
imagen imaginero/a imaginería talla tallar~ tallista tallado/a escultor/a escultura escultórico/a gubia cedro ciprés policromía policromado/a policromar~ estofar~ estofado/a encarnadura dorar~ dorado/a dorador/a áureo/a plata plateado/a platero/a orfebre orfebrería repujar~ repujado/a cincel
cincelar~ cincelado/a bordar~ bordado/a bordador/a terciopelo seda raso damasco tisú brocado malla blonda tul lentejuela pedrería joya alhaja broche brocado restauración restaurador/a boceto barroco/a neobarroco/a neogótico/a clásico/a
virgen madre señora dolorosa dolor doloroso/a esperanza soledad amargura amargo/a lágrima llanto llorar~ lloroso/a angustia piedad caridad consuelo consolar~ misericordia merced gracia estrella refugio amparo rocío rosario salud victoria paz candelaria concepción encarnación
cristo jesús señor nazareno mesías! redentor salvador cautivo/a cautiverio agonía agonizar~ expiración expirar~ muerte poder amor sangre herida llaga yacente descendimiento piedad traslado mortaja mortajas! caída cirineo/a verónica
apóstol discípulo cena cenar~ cenáculo cordero vino traición traidor/a traicionar~ beso besar~ gallo negación prendimiento huerto olivo oliva ángel arcángel querubín serafín ala alas! sayón soldado centurión romano/a legión legionario/a plumero
penacho armadura coraza sanedrín sacerdote pontífice túnica juicio sentencia sentenciar~ condena condenar~ burro/a borriquita borrico/a palma palmas! palmera rama olivos! hosanna
besamanos! besapiés! viacrucis! pregón pregonero/a pregonar~ cartel cartelera programa azulejo devocionario estampa estampita capiller camarín camarera camarero vestidor/a altarero/a
torrija miel pestiño bacalao buñuelo caramelo tradición tradicional emoción emotivo/a solemne solemnidad sobrio/a sobriedad elegancia elegante recogimiento fervor fervoroso/a alegría
''',
'betis': '''
fútbol futbolista futbolístico/a balón bola pelota cuero esférico campo césped estadio cancha grada graderío gradería anfiteatro fondo gol goleador/a goleada golear~ golazo marcar~ marcador anotar~ portería portero/a
guardameta meta arquero/a guante palo poste larguero escuadra red malla área punto penalti penal córner esquina saque sacar~ banda cal centro central mediapunta mitad volante lateral
extremo/a delantero/a ariete atacante atacar~ ataque defensa defensor/a defender~ defensivo/a ofensivo/a zaga zaguero/a líbero carrilero/a pivote mediocentro mediocampista capitán capitana brazalete titular titularidad suplente suplencia reserva cantera canterano/a filial juvenil infantil alevín
cadete benjamín promesa fichar~ fichaje traspaso traspasar~ cesión plantilla once equipo equipación club socio/a abono abonado/a carné entrada taquilla
taquillero/a pase pasar~ regate regatear~ regateador/a caño finta rabona tacón taconazo vaselina volea chilena cabezazo cabecear~ chut chutar~ chute disparo disparar~ tiro tirar~ tiros! trallazo zurdazo derechazo zurdo/a
pie bota tacos! taco espinillera media calcetín camiseta elástica dorsal verde verdiblanco/a blanco/a blanquiverde escudo corona trece triángulo bandera banderín bufanda
bombo tambor himno cántico cantar~ corear~ animar~ ánimo aliento alentar~ aplauso aplaudir~ ovación palmas! ola pancarta tifo mosaico hinchada hincha afición aficionado/a forofo/a seguidor/a peña peñista bético/a beticismo
fiel fidelidad lealtad leal sufrimiento sufridor/a esperanza orgullo orgulloso/a corazón magia técnico/a
toque control remate rematar~ rematador/a centrar~ centro asistencia asistir~ asistente jugada jugar~ jugador/a juego jugón jugona combinación pared triangulación desmarque desmarcar~ marcaje entrada despeje despejar~ parada paradón
estirada salida barrera falta fuera fuera! tarjeta amarilla roja expulsar~ expulsión expulsado/a sanción sancionado/a árbitro/a arbitral arbitrar~ arbitraje silbato pitar~ pitido pito pitada linier protesta
partido encuentro duelo amistoso/a derbi clásico/a rival rivalidad adversario/a contrincante local visitante previa descanso prórroga prorrogar~ tanda desempate empate empatar~ victoria victorioso/a vencer~ vencedor/a ganar~ ganador/a triunfo triunfar~
triunfal derrota derrotar~ perder~ perdedor/a remontar~ remontada resultado golaveraje punto tabla clasificación clasificar~ líder liderato ascenso ascender~ descenso descender~ permanencia salvación división primera segunda tercera liga liguero/a copa copero/a final finalista semifinal cuartos! octavos!
eliminatoria sorteo jornada temporada torneo trofeo título campeón campeona campeonato medalla podio fuente vitrina gesta hazaña leyenda legendario/a mito mítico/a ídolo ídola estrella
centenario fundación fundador/a fundar~ presidente presidenta presidencia directiva directivo/a palco tribuna banquillo banquillazo entrenador/a entrenar~ entrenamiento entreno táctica táctico/a pizarra estrategia presión contraataque contragolpe posesión posición
cambio sustituir~ sustitución sustituto/a convocar~ convocatoria convocado/a alineación alinear~ vestuario ducha utillero/a masajista fisio lesión lesionado/a lesionar~ preparador/a físico/a corredor/a sprint fuerza
salto calentar~ calentamiento esfuerzo sudor periodista radio narrador/a narración locutor/a megafonía videomarcador
palmera heliópolis! deporte deportivo/a deportista deportividad atleta atlético/a selección seleccionador/a internacional mundial europeo/a olímpico/a compañerismo
''',
'pintura': '''
pintar~ pintor/a pintura pictórico/a pintada cuadro lienzo tela tabla tablilla cartón papel lámina panel mural fresco óleo temple acuarela acuarelista pastel tinta aguada gouache! carboncillo carbón sanguina grafito lápiz lapicero pluma plumilla
tiza pincel pincelada brocha brochazo espátula paleta caballete bastidor marco enmarcar~ moldura taller estudio modelo modelar~ posar~ pose postura barniz barnizar~ veladura aceite linaza trementina aguarrás! pigmento mezcla capa imprimación
yeso aglutinante mancha manchar~ trazo trazar~ trazado línea lineal curva contorno contornear~ perfil silueta sombra sombrear~ sombreado/a luz luminoso/a luminosidad brillo brillante claridad oscuro/a oscuridad
penumbra tenebrismo tenebrista claroscuro contraste contrastar~ tono tonalidad tonal matiz matizar~ gama color colorear~ colorido colorista cromático/a cromatismo pálido/a cálido/a intenso/a opaco/a opacidad transparente transparencia
blanco/a negro/a gris rojo/a rojizo/a azul azulado/a celeste añil índigo cobalto marino turquesa verde verdoso/a verdor esmeralda oliva amarillo/a amarillento/a ocre siena almagre pardo/a marrón tostado/a anaranjado/a rosa rosado/a violeta morado/a lila malva magenta púrpura
carmín carmesí bermellón granate escarlata cárdeno/a dorado/a dorar~ oro plata plateado/a marfil nácar sepia ébano albayalde lapislázuli
dibujo dibujar~ dibujante boceto bosquejo bosquejar~ esbozo esbozar~ apunte croquis! borrador copia copiar~ copista réplica original auténtico/a autoría falsificar~ falso/a falsificación falsario/a firma firmar~ firmado/a autor/a anónimo/a mecenas! mecenazgo marchante coleccionista colección
coleccionar~ subasta subastar~ tasar~ museo museístico/a pinacoteca galería galerista sala exposición exponer~ muestra catálogo catalogar~ comisario/a guía vitrina cartela pedestal restaurar~ restaurador/a restauración craquelado obra maestro/a maestría maestra aprendiz aprendiza discípulo/a
gremio academia académico/a escuela corriente estilo estilista manera arte artista artístico/a artesano/a artesanía genio genial creador/a crear~ creación creativo/a inspirar~ inspiración musa belleza bello/a hermoso/a hermosura estética estético/a sublime gracia
retrato retratar~ retratista retratado/a autorretrato busto rostro mirada sonrisa sonreír~ desnudo/a figura figurar~ figurativo/a anatomía anatómico/a escorzo proporción canon gesto expresión expresivo/a expresar~ expresivo/a
corte cortesano/a infanta infante príncipe princesa menina bufón cardenal obispo santa mártir madona ángel querubín apóstol mito mitología mitológico/a diosa ninfa sátiro héroe venus! baco gracias! fauno
maja majo dama hilandera lechera aguador/a bañista bailarina jinete lanza
paisaje paisajista marina marinista vista veduta canal góndola florero ramo rosa lirio girasol ruina arquitectura columna templo
bodegón bodegonista fruta frutero reflejo espejo calavera vanidad
escena escénico/a costumbrista costumbrismo fondo plano primer perspectiva fuga horizonte profundidad volumen volumétrico/a relieve composición componer~ equilibrio equilibrado/a simetría simétrico/a geometría geométrico/a forma formal detalle detallista textura superficie materia matérico/a empaste empastar~ drapeado/a pliegue
paño mantilla
renacimiento renacentista barroco/a gótico/a románico/a manierismo manierista clásico/a clasicismo clasicista neoclásico/a rococó romántico/a romanticismo realista realismo naturalista naturalismo impresionista impresionismo expresionista expresionismo cubista cubismo surrealista surrealismo abstracto/a abstracción moderno/a modernismo modernista vanguardia vanguardista
veneciano/a florentino/a romano/a flamenco/a italiano/a español/a sevillano/a toledano/a cretense lombardo/a boloñés boloñesa napolitano/a holandés holandesa
retablo retablista tríptico díptico políptico altar capilla cúpula bóveda cartuja anunciación adoración piedad crucifixión inmaculada epifanía natividad ascensión asunción coronación sibila profeta alegoría alegórico/a símbolo simbólico/a simbolismo tema tapiz tapicero/a cartón
grabado grabar~ grabador/a aguafuerte estampa estampar~ litografía litógrafo/a plancha buril punzón xilografía escultura escultor/a esculpir~ mosaico tesela azulejo vidriera esmalte miniatura miniaturista iluminar~ ilustrar~ ilustración ilustrador/a cartelista dorador/a
''',
'cine': '''
cine cinéfilo/a cinefilia cineasta cinematográfico/a cinematografía cinemateca filmoteca película peli filme filmar~ filmación fílmico/a filmografía largometraje cortometraje metraje celuloide rollo bobina carrete negativo fotograma formato panorámico/a pantalla
proyectar~ proyección proyector proyeccionista cabina sala butaca platea acomodador/a linterna taquilla taquillero/a taquillazo entrada boleto sesión matiné noche estreno estrenar~ reestreno preestreno cartel cartelera cartelista afiche anuncio tráiler avance avances! programa intermedio descanso palomitas! caramelo
espectador/a público aplauso aplaudir~ ovación emoción emocionante risa carcajada susto miedo beso besar~
actor actriz artista estrella estrellato divo/a diva galán dama héroe heroína heroico/a villano/a malvado/a protagonista protagonizar~ secundario/a figurante extra doble especialista reparto elenco papel personaje interpretar~ interpretación intérprete actuar~ actuación caracterizar~ caracterización
director/a dirigir~ dirección productor/a producir~ producción guion guionista argumento argumental sinopsis! trama tramar~ diálogo dialogar~ monólogo réplica escena secuencia toma plano contraplano picado contrapicado/a primerísimo/a zoom travelín grúa trípode cámara camarógrafo/a operador/a
objetivo lente óptica foco enfocar~ enfoque desenfoque encuadre encuadrar~ iluminar~ iluminación iluminador/a luz contraluz reflector fotografía fotógrafo/a foto rodar~ rodaje claqueta acción acciones! corten motor plató estudio set decorado decorador/a decorar~ escenario escenografía escenógrafo/a maqueta telón
atrezo utilería utilero/a vestuario vestido/a traje disfraz disfrazar~ sastre sastra peluca peluquero/a peinado maquillaje maquillar~ maquillador/a máscara antifaz bigote sombrero gabardina pistola revólver espada bombín
montaje montar~ montador/a empalme fundido fundir~ elipsis! ritmo efecto trucaje truco animación animador/a animado/a dibujos! doblar~ doblaje doblador/a voz subtítulo subtitular~ versión original banda sonoro/a sonora sonido micrófono jirafa mudo/a muda música musical partitura compositor/a canción
rótulo crédito créditos! título titular~ prólogo epílogo final desenlace clímax! moraleja sorpresa
género comedia cómico/a comediante humor humorista gag gracia gracioso/a chiste payaso/a drama dramático/a dramatismo melodrama tragedia trágico/a romance romántico/a romanticismo enamorar~ enamorado/a celos! celoso/a celosa
aventura aventurero/a pirata corsario/a tesoro safari explorador/a expedición espadachín duelo mosquetero princesa
oeste vaquero/a pistolero/a forajido/a bandido/a comisario sheriff! alguacil diligencia caravana rancho ranchero/a salón cantina saloon! jinete galope galopar~ espuela indio/a flecha desierto rifle caballería duelo recompensa
policiaco/a policía detective investigar~ investigador/a inspector/a crimen criminal asesino/a asesinato ladrón ladrona botín atraco atracador/a gánster mafia mafioso/a espía espiar~ espionaje misterio misterioso/a intriga intrigar~ intrigante suspense sospecha sospechoso/a
coartada testigo fuga fugarse! fugitivo/a persecución trampa
terror terrorífico/a monstruo monstruoso/a vampiro/a fantasma fantasmal momia zombi bruja brujo/a hechizo cripta murciélago pesadilla ficción científico/a robot nave espacial planeta marciano/a platillo fantasía fantástico/a mago maga magia dragón hada
guerra bélico/a trinchera aviador/a prisionero/a gladiador peplo faraón cuadriga emperador emperatriz esclavo/a trapecio trapecista acróbata
baile bailarín bailarina coreografía coreógrafo/a claqué cantante orquesta cabaré revista estrado vedete espectáculo espectacular función teatro teatral escena camerino bambalina
festival premio premiar~ premiado/a galardón galardonar~ galardonado/a gala alfombra estatuilla león nominar~ nominación nominado/a ganador/a crítica crítico/a reseña éxito exitoso/a fracaso fama famoso/a célebre legendario/a mito mítico/a clásico/a glamour! elegancia elegante
censura censurar~ censor/a tupé fumar~ champán motel descapotable persecución rascacielos! periodista portada fan autógrafo
''',
'musica': '''
música músico/a musical musicalidad musicar~ musicólogo/a melómano/a melodía melódico/a melodioso/a armonía armónico/a armonioso/a armonizar~ ritmo rítmico/a compás tempo pulso metrónomo contratiempo síncopa sincopado/a acento acentuar~ nota notación pentagrama pauta clave armadura
sostenido bemol becuadro redonda blanca negra corchea semicorchea fusa semifusa puntillo ligadura calderón silencio tresillo tono tonal tonalidad semitono atonal escala arpegio intervalo tercera cuarta quinta sexta séptima octava acorde cadencia modo modal grave agudo/a alto/a bajo/a
fuerte suave piano pianísimo forte fortísimo! crescendo! diminuendo! allegro! andante adagio presto vivace! dinámica fraseo frase tema coda preludio obertura interludio intermedio postludio
partitura partichela atril batuta podio director/a dirigir~ dirección orquesta orquestal orquestar~ orquestación sinfonía sinfónico/a filarmónica filarmónico/a banda bandolina dúo dueto trío cuarteto quinteto sexteto septeto octeto solista solo acompañar~ acompañamiento acompañante
compositor/a componer~ composición autor/a letra letrista arreglista ensayo ensayar~ ensayista tocar~ toque tañer~ tañido afinar~ afinado/a afinación afinador/a desafinar~ desafinado/a sonar~ sonido sonoro/a sonoridad son resonar~ resonancia eco acústica acústico/a volumen timbre vibrar~ vibración vibrato!
interpretar~ interpretación intérprete recital concierto concertista actuación actuar~ estreno estrenar~ auditorio teatro sala platea escenario telón foso camerino público aplauso aplaudir~ ovación bis! bravo/a silbido silbar~ programa festival abono taquilla
cantar~ cante canto cantante cantor/a cantaor/a cantaora canción cancionero cántico cantata cantinela tararear~ tarareo entonar~ entonación voz vocal vocalista vocalizar~ coro coral coralista corista corear~ soprano mezzosoprano! contralto tenor barítono bajo contratenor castrato falsete garganta diafragma
ópera operístico/a opereta zarzuela sainete revista libreto libretista aria arioso romanza recitativo cavatina cabaleta acto entreacto diva divo prima personaje escenografía verismo verista bufo/a
copla coplero/a tonadilla tonadillero/a cuplé cupletista pasodoble bolero balada tango milonga vals! polca mazurca minué gavota chotis! habanera jota seguidilla sevillana fandango fandanguillo bulería soleá alegrías! tarantela tanguillo rumba salsa mambo cha! samba merengue ranchera corrido bossa! jazz! blues! swing! rock!
pop! folclore folclórico/a villancico nana saeta himno marcha serenata nocturno rondó rondalla tuna tunante tuno balalaica sonata sonatina concierto fuga tocata cantata misa réquiem! oratorio madrigal motete salmo gregoriano/a suite! fantasía rapsodia estudio impromptu! capricho divertimento romance trova trovador/a trovar~ juglar
juglaresco/a ministril bardo barroco/a romántico/a clásico/a romanticismo clasicismo impresionista flamenco/a duende palmas! palma palmero/a palmear~ jaleo jalear~ zapateado tablao castañuela castañuelas! bailaor/a baile bailar~ bailarín bailarina danza danzar~ danzante ballet! coreografía coreógrafo/a
instrumento instrumental instrumentista instrumentar~ cuerda viento percusión percusionista tecla teclado teclista pedal piano pianista pianola clavecín clavecinista clave órgano organista organillo organillero/a armonio acordeón acordeonista
violín violinista viola violista violonchelo violonchelista chelo chelista contrabajo contrabajista arco mástil clavija traste guitarra guitarrista guitarrero/a cejilla púa rasgueo rasguear~ punteo puntear~ laúd laudista bandurria mandolina ukelele banjo! arpa arpista lira cítara salterio rabel vihuela zanfona
flauta flautista flautín oboe oboísta clarinete clarinetista fagot fagotista saxofón saxofonista saxo trompeta trompetista trompa trombón trombonista tuba corneta cornetín bugle! bombardino gaita gaitero/a dulzaina ocarina armónica zampoña caramillo pífano silbato pito boquilla lengüeta embocadura sordina soplar~
tambor tamborilero/a tamboril tamborileo timbal timbalero/a bombo caja platillo platillos! gong! triángulo pandero pandereta panderetero/a maraca güiro! bongo bongó conga cajón batería baquetas! baqueta maza redoble redoblar~ repique repicar~ xilófono marimba vibráfono! celesta campana campanilla carillón cascabel cencerro sonajero sonaja matraca carraca
disco discográfico/a vinilo tocadiscos! gramola gramófono casete radio grabar~ grabación estudio micrófono altavoz auricular pista elepé! sencillo single! carátula
solfeo solfear~ conservatorio profesor/a maestro/a virtuoso/a virtuosismo genio talento oído oyente escuchar~ escucha digitación
inspirar~ inspiración musa emoción emocionar~ sentimiento melancolía melancólico/a verbena romería bohemio/a ruiseñor trino trinar~
''',
}


def _plano(w):
    import unicodedata
    w = w.lower().replace('ñ', '\0')
    return ''.join(c for c in unicodedata.normalize('NFD', w) if unicodedata.category(c) != 'Mn').replace('\0', 'ñ')


def _plural(w):
    p = _plano(w)
    if p[-1] in 'sx':
        return p + 'es' if w[-2] in 'áéíóú' else p  # compás, compases; lunes, lunes
    return p[:-1] + 'ces' if p[-1] == 'z' else p + ('s' if p[-1] in 'aeiou' else 'es')


# Terminaciones de los verbos regulares: gerundio, participio, presente, pasados y futuro. Las que no existan se descartan
_AR = 'ar ando ado ada ados adas o as a amos ais an e aste asteis aron aba abas abamos aban are aras ara aremos aran'.split()
_ER = 'er iendo ido ida idos idas o es e emos en i iste io imos ieron ia ias iamos ian ere era eran'.split()
_IR = 'ir iendo ido ida idos idas o es e imos en i iste io ieron ia ias iamos ian ire ira iran'.split()


def formas(token):
    """Formas (sin tildes) de una entrada de RELACIONADAS."""
    if token.endswith('!'):
        return {_plano(token[:-1])}
    if token.endswith('~'):
        p = _plano(token[:-1])
        return {p[:-2] + t for t in {'ar': _AR, 'er': _ER, 'ir': _IR}[p[-2:]]}
    if token.endswith('/a'):
        m = token[:-2]
        f = (_plano(m)[:-1] if _plano(m)[-1] == 'o' else _plano(m)) + 'a'
        return {_plano(m), _plural(m), f, f + 's'}
    return {_plano(token), _plural(token)}
