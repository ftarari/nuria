// Sinónimos y antónimos: dificultad|palabras que significan lo mismo|lo contrario|despistes
// Dos cualesquiera de la primera lista tienen que ser sinónimas, y cualquiera de la segunda, lo contrario de cualquiera de la primera.
// Los despistes se parecen en la forma o van del mismo asunto, pero no son ni una cosa ni la otra. En un tablero nunca se juntan dos
// grupos que compartan una palabra.
export const BANCO = `
1|alegre, contento, feliz|triste, apenado|gracioso, amable
1|rápido, veloz, ligero|lento, pausado|puntual, ruidoso
1|bonito, bello, hermoso, lindo|feo, horrible|bueno, limpio
1|cansado, agotado, rendido|descansado, fresco|dormido, enfermo
1|miedo, temor, pavor|valor, valentía|peligro, sorpresa
1|empezar, comenzar, iniciar|acabar, terminar|esperar, seguir
1|enfadado, enojado, molesto|calmado, sereno|nervioso, celoso
1|grande, enorme, inmenso|pequeño, diminuto|gordo, lejano
1|listo, inteligente, despierto|tonto, torpe|sabio, culto
1|regalar, obsequiar, donar|quitar, robar|prestar, vender
1|andar, caminar|pararse, detenerse|correr, subir
1|antiguo, viejo|nuevo, reciente|roto, clásico
1|raro, extraño|normal, corriente|difícil, feroz
1|fuerte, robusto, fornido|débil, flojo|alto, duro
1|barato, económico, asequible|caro, costoso|gratis, vulgar
1|sucio, manchado|limpio, impecable|oscuro, desordenado
1|callar, enmudecer|hablar, charlar|escuchar, dormir
1|subir, ascender|bajar, descender|saltar, volar
1|querer, amar|odiar, detestar|echar de menos, cuidar
1|error, fallo, equivocación|acierto|duda, despiste
1|jaleo, alboroto, bullicio|silencio, calma|fiesta, música
1|pelea, riña, disputa|paz, acuerdo|carrera, broma
1|cariñoso, afectuoso, tierno|frío, arisco|guapo, blando
1|romper, partir, quebrar|arreglar, reparar|cortar, doblar
1|mojado, empapado|seco|frío, resbaladizo
1|juntar, unir, reunir|separar, apartar|ordenar, contar
1|esconder, ocultar|enseñar, mostrar|perder, guardar
1|largo, extenso|corto, breve|ancho, lejano
1|tranquilo, sosegado, relajado|inquieto, nervioso|dormido, solo
1|valiente, audaz, osado|cobarde, miedoso|fuerte, famoso
1|encontrar, hallar|perder, extraviar|buscar, ver
1|amigo, compañero, camarada|enemigo, rival|vecino, primo
1|llenar, colmar|vaciar|cubrir, pesar
1|vago, perezoso, holgazán|trabajador, aplicado|cansado, lento
1|educado, cortés, correcto|grosero, maleducado|callado, elegante
1|contestar, responder|preguntar|gritar, repetir
1|sano, saludable|enfermo, malo|joven, delgado
1|delgado, flaco|gordo, grueso|alto, bajito
1|famoso, célebre, conocido|desconocido, anónimo|rico, simpático
1|engaño, trampa, timo|verdad|broma, sorpresa
1|cercano, próximo|lejano, distante|alto, siguiente
1|igual, idéntico|distinto, diferente|parecido, doble
1|permitir, dejar|prohibir, impedir|pedir, mandar
1|frío, helado|caliente, ardiente|húmedo, invierno
1|gracioso, divertido, chistoso|aburrido, soso|alegre, listo
1|aumentar, crecer, ampliar|disminuir, reducir|levantar, contar
1|entero, completo|incompleto, partido|perfecto, redondo
1|fácil, sencillo|difícil, complicado|corto, cómodo
1|asustar, atemorizar|tranquilizar, calmar|sorprender, gritar
1|claro, evidente|confuso, dudoso|blanco, seguro

2|terco, testarudo, tozudo, obstinado|dócil, flexible|serio, orgulloso
2|avaro, tacaño, agarrado|generoso, espléndido|pobre, ahorrador
2|efímero, fugaz, pasajero|eterno, duradero|repentino, ligero
2|osadía, audacia, atrevimiento|cobardía, timidez|fuerza, locura
2|sagaz, astuto, avispado|ingenuo, simplón|culto, ágil
2|escaso, insuficiente|abundante, copioso|barato, caro
2|ruido, estruendo, estrépito|silencio|eco, melodía
2|aprobar, admitir, aceptar|rechazar, rehusar|estudiar, corregir
2|esclavitud, servidumbre|libertad|pobreza, prisión
2|disimular, fingir, aparentar|confesar, sincerarse|callar, olvidar
2|modesto, humilde, sencillo|engreído, presumido|tímido, pobre
2|arcaico, primitivo, anticuado|moderno, actual|histórico, solemne
2|torcido, ladeado, inclinado|recto, derecho|roto, redondo
2|aplazar, posponer, retrasar|adelantar, anticipar|anular, olvidar
2|prolongar, alargar, extender|acortar, abreviar|aplazar, engordar
2|veraz, sincero, franco|mentiroso, falso|seguro, exacto
2|angosto, estrecho|ancho, amplio|bajo, corto
2|sosiego, quietud, reposo|agitación, ajetreo|sueño, soledad
2|enriquecer, mejorar|empobrecer, arruinar|gastar, cambiar
2|perjudicar, dañar, lastimar|beneficiar, favorecer|molestar, asustar
2|elogio, alabanza, halago|crítica, insulto|regalo, consejo
2|robusto, vigoroso, recio|enclenque, endeble|gordo, bruto
2|locuaz, hablador, parlanchín|callado, reservado|elocuente, chistoso
2|amparar, proteger, defender|atacar, abandonar|vigilar, esconder
2|necio, bobo, simple|sabio, listo|loco, terco
2|vanidad, presunción, engreimiento|humildad, modestia|riqueza, elegancia
2|turbio, borroso|nítido, transparente|sucio, mojado
2|censurar, reprochar, criticar|alabar, aplaudir|prohibir, corregir
2|adversario, contrincante, rival|aliado, socio|árbitro, desconocido
2|cima, cumbre, cúspide|fondo, base|ladera, montaña
2|vacilar, titubear, dudar|decidirse|temblar, preguntar
2|escuálido, esquelético, enjuto|obeso, corpulento|débil, pálido
2|hábil, diestro, mañoso|torpe, patoso|rápido, listo
2|fértil, fecundo, productivo|estéril, yermo|verde, húmedo
2|mitigar, aliviar, calmar|agravar, empeorar|curar, dormir
2|minucioso, detallista, meticuloso|descuidado, chapucero|lento, delicado
2|lujoso, suntuoso, fastuoso|austero, modesto|bonito, caro
2|desdén, desprecio|aprecio, estima|olvido, envidia
2|poseer, tener|carecer|pedir, buscar
2|incrementar, acrecentar|menguar, disminuir|subir, ganar
2|afable, amable, cordial|antipático, huraño|tímido, educado
2|fatigoso, agotador, extenuante|descansado, relajante|largo, difícil
2|estimular, animar, alentar|desanimar, desalentar|ayudar, obligar
2|sutil, tenue, leve|intenso, fuerte|fino, corto
2|revuelta, motín, rebelión|sumisión, obediencia|guerra, huelga
2|recelo, sospecha, desconfianza|confianza, seguridad|miedo, secreto
2|anhelo, deseo, ansia|desgana, apatía|sueño, promesa
2|ocioso, desocupado, inactivo|ocupado, atareado|cansado, libre
2|vencer, derrotar, ganar|perder|luchar, empatar
2|huir, escapar, fugarse|permanecer, quedarse|correr, esconderse
2|insípido, soso, desabrido|sabroso, apetitoso|crudo, dulce
2|legal, lícito, permitido|ilegal, prohibido|justo, obligatorio
2|gélido, glacial, helado|tórrido, abrasador|nevado, duro
2|ocaso, anochecer, crepúsculo|amanecer, alba|noche, sombra
2|colérico, furioso, iracundo|sereno, apacible|nervioso, triste
2|erróneo, equivocado, falso|cierto, correcto|dudoso, raro
2|obligatorio, forzoso|voluntario, opcional|urgente, difícil
2|imitar, copiar, remedar|crear, inventar|repetir, dibujar
2|dispersar, esparcir, desperdigar|agrupar, concentrar|perder, soltar
2|optimista, ilusionado, esperanzado|pesimista, derrotista|alegre, soñador
2|frágil, quebradizo, delicado|resistente, irrompible|ligero, pequeño
2|pena, tristeza, aflicción|alegría, gozo|rabia, envidia
2|cuerdo, sensato, juicioso|loco, insensato|serio, sabio
2|desafiar, retar, provocar|obedecer, respetar|ganar, insultar
2|súbito, repentino, inesperado|previsto, esperado|breve, veloz
2|ameno, entretenido|tedioso, aburrido|útil, breve
2|alejar, distanciar, apartar|acercar, aproximar|empujar, olvidar
2|sujetar, agarrar, asir|soltar|tocar, atar
2|exacto, preciso|aproximado, impreciso|verdadero, igual
2|vicio, defecto|virtud, cualidad|costumbre, error

3|lacónico, conciso, escueto, sucinto|prolijo, extenso|directo, seco
3|altruista, desprendido, desinteresado|egoísta, interesado|rico, valiente
3|taciturno, callado, reservado|locuaz, dicharachero|triste, tímido
3|vetusto, añejo, ancestral|novedoso, flamante|ruinoso, polvoriento
3|exiguo, ínfimo, insignificante|ingente, colosal|escondido, frágil
3|ecuánime, imparcial, neutral|parcial, partidista|indiferente, bondadoso
3|locura, demencia, enajenación|cordura, sensatez|rareza, ira
3|dilapidar, derrochar, despilfarrar|ahorrar, escatimar|invertir, comprar
3|mendaz, embustero, falaz|veraz, sincero|astuto, infiel
3|impávido, imperturbable, impasible|impresionable, asustadizo|serio, inmóvil
3|vilipendiar, denostar, injuriar|ensalzar, encomiar|discutir, desafiar
3|ímprobo, arduo, penoso|llevadero, liviano|largo, absurdo
3|óbice, impedimento, obstáculo|facilidad, ventaja|excusa, peligro
3|perspicaz, sagaz, agudo|obtuso, corto|curioso, precavido
3|indolencia, desidia, dejadez|diligencia, esmero|cansancio, lentitud
3|sosegar, apaciguar, aplacar|enfurecer, soliviantar|adormecer, vencer
3|diáfano, nítido, cristalino|opaco, turbio|brillante, limpio
3|pusilánime, apocado, cobarde|intrépido, resuelto|débil, prudente
3|soez, grosero, ordinario|refinado, distinguido|violento, sucio
3|vislumbrar, entrever, atisbar|pasar por alto|adivinar, mirar
3|execrable, abominable, aborrecible|admirable, encomiable|feo, terrible
3|parco, frugal, sobrio|glotón, desmedido|pobre, delgado
3|inexorable, implacable, inflexible|clemente, indulgente|inevitable, injusto
3|quimera, utopía, fantasía|realidad|mentira, deseo
3|estupor, asombro, pasmo|indiferencia|susto, sueño
3|incipiente, naciente|consolidado, veterano|joven, urgente
3|perenne, perpetuo, imperecedero|caduco, efímero|antiguo, verde
3|acérrimo, tenaz, incondicional|tibio, inconstante|agrio, violento
3|inocuo, inofensivo|nocivo, dañino|inútil, insípido
3|ostentar, alardear, presumir|esconder, disimular|enriquecerse, poseer
3|dirimir, zanjar, resolver|enredar, embrollar|discutir, juzgar
3|copioso, cuantioso, profuso|escaso, mísero|gordo, valioso
3|menoscabo, deterioro, detrimento|mejora, provecho|olvido, desprecio
3|perplejo, atónito, estupefacto|indiferente, impasible|confundido, distraído
3|subrepticio, furtivo, clandestino|público, manifiesto|ilegal, nocturno
3|elocuencia, labia, oratoria|parquedad|simpatía, sinceridad
3|encono, inquina, animadversión|simpatía, afecto|envidia, venganza
3|holgura, desahogo, amplitud|estrechez, apretura|comodidad, pereza
3|desistir, renunciar, claudicar|perseverar, persistir|descansar, negarse
3|solícito, servicial, atento|desatento, desconsiderado|sumiso, puntual
3|ambiguo, equívoco|inequívoco, unívoco|falso, secreto
3|magnánimo, generoso, noble|mezquino, ruin|importante, rico
3|tosco, basto, rústico|pulido, primoroso|antiguo, pesado
3|precoz, prematuro, temprano|tardío|infantil, veloz
3|litigio, pleito, contienda|avenencia, concordia|delito, sentencia
3|osado, temerario, arrojado|precavido, cauto|fuerte, loco
3|infringir, vulnerar, transgredir|acatar, cumplir|infligir, prohibir
3|absolver, exculpar|condenar, inculpar|absorber, juzgar
3|erudito, docto, versado|ignorante, lego|inteligente, profesor
3|colmar, rebosar|vaciar, agotar|flotar, cubrir
3|adusto, huraño, arisco|afable, sociable|feo, solitario
3|reacio, remiso, renuente|dispuesto, propenso|cansado, contrario
3|disparidad, desigualdad, divergencia|semejanza, similitud|discusión, distancia
3|enmendar, corregir, rectificar|empeorar, estropear|tachar, añadir
3|cándido, ingenuo, crédulo|malicioso, desconfiado|blanco, cariñoso
3|ajar, marchitar, deslucir|reverdecer, florecer|cortar, ensuciar
3|mengua, merma, disminución|aumento, incremento|pérdida, defecto
3|corroborar, ratificar, confirmar|desmentir, refutar|colaborar, repetir
3|lóbrego, tenebroso, sombrío|luminoso, radiante|húmedo, secreto
3|presuroso, apresurado, raudo|parsimonioso, cachazudo|puntual, nervioso
3|contumaz, pertinaz, recalcitrante|voluble, transigente|culpable, violento
3|fútil, baladí, trivial|trascendental, crucial|inútil, falso
3|locuacidad, verborrea, charlatanería|mutismo, laconismo|elocuencia, mentira
3|recóndito, apartado, remoto|cercano, accesible|oscuro, profundo
3|hastío, tedio, aburrimiento|entusiasmo, interés|sueño, tristeza
3|sobrio, comedido, moderado|excesivo, desmesurado|abstemio, sencillo
`;
// Grupos que tratan de lo mismo (se nombran por su primera palabra): no salen juntos, porque se podrían cruzar
export const PARIENTES = `
rápido, súbito, presuroso, efímero, precoz
cansado, fatigoso, ímprobo, fácil
miedo, valiente, osadía, osado, pusilánime, vacilar, asustar, recelo, impávido
listo, sagaz, perspicaz, necio, erudito, hábil, cándido, cuerdo, locura
tranquilo, sosiego, sosegar, mitigar, impávido, colérico, enfadado, jaleo, ruido, asustar, estimular
querer, desdén, encono, amigo, adversario, afable, cariñoso
error, erróneo, exacto, claro, ambiguo, veraz, engaño, mendaz, disimular, corroborar
pelea, litigio, revuelta, desafiar, encono, dirimir, vencer, disparidad
sucio, turbio, diáfano, claro, lóbrego, ambiguo
largo, prolongar, aplazar, efímero, lacónico
vago, ocioso, indolencia, minucioso, reacio, cansado
educado, afable, soez, adusto, solícito, cariñoso, tosco
delgado, escuálido, robusto, fuerte, frágil, grande, sutil
grande, exiguo, escaso, copioso, fútil, holgura, sutil
aumentar, incrementar, mengua, prolongar, menoscabo, enriquecer, subir
antiguo, arcaico, vetusto, incipiente, empezar
avaro, altruista, magnánimo, dilapidar, regalar
locuaz, locuacidad, elocuencia, taciturno, lacónico, callar, ruido, jaleo
modesto, vanidad, ostentar, lujoso, parco, sobrio
terco, contumaz, acérrimo, reacio, desistir, inexorable, obligatorio
elogio, censurar, vilipendiar, execrable, desdén, perjudicar
frío, gélido, mojado
esconder, vislumbrar, subrepticio, recóndito, encontrar, disimular, ostentar, cercano
alegre, pena, hastío, ameno, gracioso, optimista, cariñoso, estupor
romper, perjudicar, enmendar, ajar, menoscabo, enriquecer, juntar
bonito, lujoso, ajar, tosco
ocaso, lóbrego
legal, infringir, absolver, permitir, aprobar, obligatorio, amparar
juntar, dispersar, alejar, sujetar, cercano, recóndito
lujoso, parco, sobrio, copioso, escaso
raro, igual, disparidad, imitar, perplejo
aprobar, permitir, legal, desistir, censurar, corroborar
perplejo, estupor, súbito
llenar, colmar, poseer, dilapidar
cima, subir, vicio, execrable, inocuo, perjudicar, sano
contestar, desafiar
ecuánime, inexorable, magnánimo
óbice, fácil, dirimir, amparar
huir, desistir, esclavitud, sujetar
quimera, engaño, anhelo, optimista
perenne, efímero, vetusto, incipiente, antiguo
barato, avaro, lujoso, escaso
fútil, exiguo
`;
