// Las canciones de serie del karaoke. Todas son populares o de autores que ya están en dominio público; de dónde sale
// cada melodía está en musica/karaoke/LICENCIAS.txt. Los acordes y el acompañamiento son nuestros.
//
// frases: cada frase lleva su melodía y sus acordes. «G4:.5 A4 B4:1» son notas con lo que duran en negras; la que no
//   lleva duración dura lo que la anterior; «r» es silencio y «:1/3», un tercio de negra. Los acordes, igual («G7:2»).
// letra: un renglón por verso, con el nombre de la frase delante. El guion parte sílabas, «~» junta dos vocales en una
//   nota y cada «_» alarga la sílaba una nota más. «@» delante es que esa frase la tocan los instrumentos; una línea en
//   blanco empieza estrofa. Entre el nombre y el verso puede ir quién canta: «J1 Julián: ¿Dón-de vas…».
// entra: cuántas negras suenan antes del primer tiempo fuerte (la anacrusa).
// base: cuánto se sube o se baja lo escrito para que le venga bien a una contralto; ella lo puede cambiar.
// tools/karaoke/comprueba.mjs mira que las sílabas, las notas y los acordes cuadren.

export const GRUPOS = [
  ['villancicos', 'Villancicos'],
  ['teatro', 'Ópera y zarzuela'],
  ['populares', 'Populares'],
  ['espirituales', 'Góspel y espirituales'],
];

export const CANCIONES = [
  {
    id: 'noche', titulo: 'Noche de paz', de: 'Franz Xaver Gruber', grupo: 'villancicos', dibujo: 'luna',
    compas: 3, pulso: 82, entra: 0, base: -5, estilo: 'nana', guia: 'flauta',
    frases: {
      a: ['G4:1.5 A4:.5 G4:1 E4:3 G4:1.5 A4:.5 G4:1 E4:3', 'C:12'],
      b: ['D5:2 D5:1 B4:2 B4:1 C5:2 C5:1 G4:3', 'G7:6 C:6'],
      c: ['A4:1.5 A4:.5 A4:1 C5:1.5 B4:.5 A4:1 G4:1.5 A4:.5 G4:1 E4:3', 'F:6 C:6'],
      d: ['D5:1.5 D5:.5 D5:1 F5:1.5 D5:.5 B4:1 C5:3 E5:3', 'G7:6 C:6'],
      e: ['C5:1.5 G4:.5 E4:1 G4:1.5 F4:.5 D4:1 C4:3 r:3', 'C:3 G7:3 C:6'],
      d1: ['D5:1.5 D5:.5 D5:1 F5:1.5 D5:.5 B4:1 C5:6', 'G7:6 C:6'],
    },
    letra: `
@d
@e
a No-che de paz, no-che de~a-mor,
b to-do duer-me~en de-rre-dor.
c En-tre los as-tros que~es-par-cen su luz
c be-lla~a-nun-cian-do~al ni-ñi-to Je-sús
d bri-lla la~es-tre-lla de paz,_
e bri-lla la~es-tre-lla de paz.

a No-che de paz, no-che de~a-mor,
b o-ye~hu-mil-de~el fiel pas-tor
c co-ros ce-les-tes que~a-nun-cian sa-lud,
c gra-cias y glo-rias en gran ple-ni-tud
d por nues-tro buen Re-den-tor,_
e por nues-tro buen Re-den-tor.

a No-che de paz, no-che de~a-mor,
b ved qué be-llo res-plan-dor
c lu-ce~en el ros-tro del ni-ño Je-sús,
c en el pe-se-bre del mun-do la luz,
d as-tro de~e-ter-no ful-gor,_
e as-tro de~e-ter-no ful-gor.`,
  },
  {
    id: 'campana', titulo: 'Campana sobre campana', de: 'Popular andaluza', grupo: 'villancicos', dibujo: 'campana',
    compas: 2, pulso: 104, entra: 0, base: -5, estilo: 'villancico', guia: 'clarinete',
    frases: {
      a: ['F4:1 F4:.5 F4 F4:1 E4:.5 F4 G4:1.5 E4:.5 C4:2', 'F:4 C7:4'],
      b: ['G4:1 G4:.5 A4 Bb4:1 A4:.5 G4 A4:1.5 G4:.5 F4:1 r:1', 'C7:4 F:4'],
      b1: ['G4:1 G4:.5 A4 Bb4:1 A4:.5 G4 A4:1.5 G4:.5 F4:1 r:.5', 'C7:4 F:3.5'],
      c: ['A4:.5 C5:1 r:.5 C5:.5 D5 C5 Bb4 D5 C5:1 r:.5', 'F:2.5 Bb:2 F:1.5'],
      d: ['C5:.5 D5 C5 D5 E5 F5 C5 A4', 'F:.5 Bb:1 C7:1 F:1.5'],
      d1: ['D5:.5 C5 Bb4 A4 G4 F4:1 r:1', 'Bb:.5 C7:2 F:2'],
      e: ['A4:1.5 Bb4:.5 A4 G4 F4:1 C5:1.5 D5:.5 C5 Bb4 A4:1', 'F:8'],
      e1: ['A4:1 A4:.5 Bb4 A4 G4 F4:1 C5:1.5 D5:.5 C5 Bb4 A4:1', 'F:8'],
      f: ['C5:1 C5:.5 C5 B4 A4 G4:1 C5:1.5 Bb4:.5 A4 G4 F4:1', 'C:2 G7:1 C:1 C7:2 F:2'],
      f1: ['C5:1.5 C5:.5 B4 A4 G4:1 C5:1.5 Bb4:.5 A4 G4 F4', 'C:2 G7:1 C:1 C7:2 F:1.5'],
    },
    letra: `
@a
@b
a Cam-pa-na so-bre cam-pa_-na
b y so-bre cam-pa-na u_-na,
a a-só-ma-te~a la ven-ta_-na,
b1 ve-rás al Ni-ño~en la cu_-na.

c Be-lén, cam-pa-nas de Be-lén,
d que los án-ge-les to_-can,
d1 ¿qué nue-va me tra-éis?

e Re-co-gi_-do tu re-ba_-ño,
f ¿a dón-de vas,__ pas-tor-ci_-to?
e1 Voy a lle-var__ al por-tal__
f1 re-que-són,_ man-te-ca~y vi_-no.

c Be-lén, cam-pa-nas de Be-lén,
d que los án-ge-les to_-can,
d1 ¿qué nue-va me tra-éis?

a Cam-pa-na so-bre cam-pa_-na
b y so-bre cam-pa-na dos,__
a a-só-ma-te~a la ven-ta_-na,
b1 por-que~es-tá na-cien-do Dios.__

c Be-lén, cam-pa-nas de Be-lén,
d que los án-ge-les to_-can,
d1 ¿qué nue-va me tra-éis?

e Ca-mi-nan_-do~a me-dia-no_-che,
f ¿dón-de ca-mi_-nas, pas_-tor?__
e1 Le lle-vo~al Ni_-ño que_ na_-ce
f1 co-mo~a Dios_ mi co-ra-zón.__

c Be-lén, cam-pa-nas de Be-lén,
d que los án-ge-les to_-can,
d1 ¿qué nue-va me tra-éis?`,
  },
  {
    id: 'peces', titulo: 'Los peces en el río', de: 'Popular española', grupo: 'villancicos', dibujo: 'peces',
    compas: 2, pulso: 112, entra: 0, base: 0, estilo: 'villancico', guia: 'clarinete',
    frases: {
      a: ['F4:1 F4:.5 F4 F4:1 E4:.5 D4 E4:1.5 C#4:.5 A3:2', 'Dm:4 A7:4'],
      b: ['G4:1 G4:.5 G4 G4:1 F4:.5 E4 F4:1.5 E4:.5 D4:2', 'Gm:3 A7:1 Dm:4'],
      b1: ['G4:1 G4:.5 G4 G4:1 F4:.5 E4 F4:1.5 E4:.5 D4:1 r:.5', 'Gm:3 A7:1 Dm:3.5'],
      c: ['D4:.25 E4 F4:.5 F4 F4 F4 F4:1 F4:.5 F4 G4 F4 G4 F4 E4:1 E4:.5', 'Dm:4.5 Gm:2 A7:1.5'],
      c1: ['E4:.25 F4 G4:.5 F4 G4 F4 E4:1 E4:.5 D4 C#4 D4 E4 F4 D4:1 D4', 'A7:.5 Gm:2 A7:4 Dm:2'],
      d: ['F4:1 F4:.5 F4 F4:1 F4:.5 F4 G4 F4 G4 F4 E4:1 r:.5', 'Dm:4 Gm:2 A7:1.5'],
      d1: ['E4:.25 F4 G4:.5 F4 G4 F4 E4:1 E4:.5 D4 C#4 D4 E4 F4 D4:2', 'A7:.5 Gm:2 A7:4 Dm:2'],
    },
    letra: `
@d
@d1
a La Vir-gen se~es-tá pei-nan_-do
b en-tre cor-ti-na~y cor-ti_-na.
a Los ca-be-llos son de o_-ro
b1 y~el pei-ne de pla-ta fi_-na.

c Pe-ro mi-ra có-mo be-ben los pe-ces en el rí-o,
c1 pe-ro mi-ra có-mo be-ben por ver al Dios na-ci-do.
d Be-ben y be-ben y vuel-ven a be-ber,
d1 los_ pe-ces en el rí-o por ver a Dios na-cer.

@a
@b
a La Vir-gen es-tá la-van_-do
b y ten-dien-do~en el ro-me_-ro,
a los pa-ja-ri-llos can-tan_-do
b1 y~el ro-me-ro flo-re-cien_-do.

c Pe-ro mi-ra có-mo be-ben los pe-ces en el rí-o,
c1 pe-ro mi-ra có-mo be-ben por ver al Dios na-ci-do.
d Be-ben y be-ben y vuel-ven a be-ber,
d1 los_ pe-ces en el rí-o por ver a Dios na-cer.`,
  },
  {
    id: 'burra', titulo: 'Hacia Belén va una burra', de: 'Popular española', grupo: 'villancicos', dibujo: 'burra',
    compas: 3, pulso: 172, entra: 1, base: -3, estilo: 'villancico', guia: 'acordeon',
    frases: {
      a: ['D4:1 G4 G4 G4 G4:2 B4:1 D5 C5 B4 A4', 'D7:1 G:9 D7:1'],
      b: ['A4:.5 G4 F#4 G4 A4 B4 A4 G4 F#4 G4 A4:1', 'D7:6'],
      b1: ['A4:.5 G4 F#4 G4 A4 B4 A4 G4 F#4 G4 A4:3 r:2', 'D7:10'],
      c: ['A4:1 B4 C5 E5 D5:2 C5:1 B4:2 A4:1 G4:2', 'D7:1 G:1 C:2 G:3 D7:3 G:2'],
      d: ['B4:.5 B4 D5:1 D5 A4 B4 r:1', 'G:1 D7:3 G:2'],
      e: ['G4:.5 G4 C5:1 C5 A4 B4 B4 G4 A4 A4 F#4 G4:2', 'G:1 C:3 G:3 D7:3 G:2'],
    },
    letra: `
@d
@e
a Ha-cia Be-lén va~u-na bu-rra, rin, rin,
b yo me re-men-da-ba, yo me re-men-dé,
b1 yo me~e-ché~un re-mien-do, yo me lo qui-té,
c car-ga-da de cho-co-la_-te.

a Lle-va su cho-co-la-te-ra, rin, rin,
b yo me re-men-da-ba, yo me re-men-dé,
b1 yo me~e-ché~un re-mien-do, yo me lo qui-té,
c su mo-li-ni-llo~y su~a-na_-fre.

d Ma-rí-a, Ma-rí-a,
d ven a-cá co-rrien-do,
e que~el cho-co-la-ti-llo se lo~es-tán co-mien-do.
d Ma-rí-a, Ma-rí-a,
d ven a-cá co-rrien-do,
e que~el cho-co-la-ti-llo se lo~es-tán co-mien-do.

a En el por-tal de Be-lén,_ rin, rin,
b yo me re-men-da-ba, yo me re-men-dé,
b1 yo me~e-ché~un re-mien-do, yo me lo qui-té,
c han en-tra-do los ra-to_-nes,

a y~al bue-no de San Jo-sé,_ rin, rin,
b yo me re-men-da-ba, yo me re-men-dé,
b1 yo me~e-ché~un re-mien-do, yo me lo qui-té,
c le~han ro-í-do los cal-zo_-nes.

d Ma-rí-a, Ma-rí-a,
d ven a-cá co-rrien-do,
e que los cal-zon-ci-llos los es-tán ro-yen-do.
d Ma-rí-a, Ma-rí-a,
d ven a-cá co-rrien-do,
e que los cal-zon-ci-llos los es-tán ro-yen-do.`,
  },
  {
    id: 'nanita', titulo: 'A la nanita nana', de: 'José Ramón Gomis · Juan F. Muñoz y Pabón', grupo: 'villancicos', dibujo: 'cuna',
    compas: 3, pulso: 78, entra: 0, base: -2, estilo: 'nana', guia: 'flauta',
    frases: {
      a: ['D4:1 D4:.5 E4 F4 G4 A4:1 A4:.5', 'Dm:4.5'],
      a1: ['A4:.5 Bb4 G4 A4:1 A4:.5 A4 Bb4 G4 D5:1 A4:2', 'Gm:1.5 Dm:1.5 Gm:1.5 Dm:3'],
      b: ['G4:1 A4:.5 Bb4 C5 Bb4 A4 G4 F4', 'Gm:3 Dm:1.5'],
      b1: ['G4:.5 A4 F4 G4 F4 E4 F4 G4 E4 F4 E4 D4:2', 'Dm:1.5 A7:3 Dm:3'],
      c: ['F#4:.5 A4 D5:1 C#5:.5 B4 C#5:1 A4:2', 'D:3 A:3'],
      c1: ['B4:1 A4 G4 F#4:.5 G4 A4:2', 'G:1 D:1 A7:1 D:3'],
      d: ['Bb4:1 Bb4:.5 Bb4 Bb4 Bb4 A4:1 A4:2', 'Gm:3 Dm:3'],
      d1: ['G4:1 G4 G4 F4:.5 G4 A4:2', 'C7:3 F:3'],
      e: ['G4:1 G4:.5 G4 G4 G4 F4:1 F4:2', 'Gm:3 Dm:3'],
      e1: ['E4:1 E4 E4 F4:.5 E4 D4:2', 'A7:3 Dm:3'],
    },
    letra: `
@e
@e1
a A la na-ni-ta na-na,
a1 na-ni-ta e-a, na-ni-ta e-a.
b Mi Je-sús tie-ne sue_-ño,
b1 ben-di-to se_-a, ben-di-to se_-a.

c Fuen-te-ci-lla que co-rres
c1 cla-ra~y so-no_-ra,
c rui-se-ñor que~en la sel-va
c1 can-tan-do llo_-ras,

d ca-llad mien-tras la cu-na
d1 se ba-lan-ce_-a.
e A la na-ni-ta na-na,
e1 na-ni-ta e_-a.

@a
@a1
c Pa-ja-ri-tos y fuen-tes,
c1 au-ras y bri_-sas,
c res-pe-tad e-se sue-ño
c1 y~e-sas son-ri_-sas.

d Ca-llad mien-tras la cu-na
d1 se ba-lan-ce_-a,
e que~el Ni-ño~es-tá so-ñan-do,
e1 ben-di-to se_-a.`,
  },
  {
    id: 'adeste', titulo: 'Adeste fideles', de: 'John Francis Wade', grupo: 'villancicos', dibujo: 'estrella', idioma: 'en latín',
    compas: 4, pulso: 104, entra: 1, base: -2, estilo: 'himno', guia: 'flauta',
    frases: {
      a: ['G4:1 G4:2 D4:1 G4 A4:2 D4:1 r', 'G:5 D7:4'],
      b: ['B4:1 A4 B4 C5 B4:2 A4:1', 'G:1 D7:1 G:1 C:1 G:2 D7:1'],
      b1: ['G4:1 G4:2 F#4:1 E4 F#4 G4 A4 B4:.5 G4 F#4:2 E4:1.5 D4:.5 D4:3 r:1', 'G:3 D:1 A7:1 D:1 G:1 D:1 G:1 D:2 A7:2 D:4'],
      c: ['D5:2 C5:1 B4 C5:2 B4 A4:1 B4 G4 A4 G4 F#4:.5 E4 D4:1', 'G:4 C:2 G:2 D7:1 G:1 Em:1 D7:1 Em:1 D7:2'],
      d: ['G4:1 G4 F#4 G4 A4 G4:2 D4:1', 'G:2 D7:1 G:1 D7:1 G:2 D7:1'],
      d1: ['B4:1 B4 A4 B4 C5 B4:2 A4:1', 'G:2 D7:1 G:1 C:1 G:2 D7:1'],
      e: ['B4:1 C5 B4 A4 G4 F#4:2 G4:1 C5 B4:2 A4:1.5 G4:.5 G4:3', 'G:1 C:1 G:1 D7:1 Em:1 D7:2 G:1 C:1 G:2 D7:2 G:3'],
    },
    letra: `
@d1
@e
a A-dé-ste, fi-dé-les,
b laé-ti tri-um-phán-tes,
b1 ve-ní-te, ve-ní_-te in_ Béth_-le-hem.
c Ná-tum vi-dé-te Ré-gem an-ge-ló__-rum.

d Ve-ní-te a-do-ré-mus,
d1 ve-ní-te a-do-ré-mus,
e ve-ní-te a-do-ré-mus_ Dó_-mi-num.

a En gré-ge re-líc-to
b hú-mi-les ad cú-nas
b1 vo-cá-ti pas-tó_-res ap_-pró_-pe-rant.
c Et nos o-ván-ti grá-du fes-ti-né__-mus.

d Ve-ní-te a-do-ré-mus,
d1 ve-ní-te a-do-ré-mus,
e ve-ní-te a-do-ré-mus_ Dó_-mi-num.`,
  },
  {
    id: 'manton', titulo: '¿Dónde vas con mantón de Manila?', de: 'Tomás Bretón · Ricardo de la Vega', obra: 'La verbena de la Paloma', grupo: 'teatro', dibujo: 'manton',
    compas: 2, pulso: 62, entra: .5, base: -2, estilo: 'habanera', guia: 'clarinete',
    frases: {
      a: ['G4:.25 E4 G4:.5 G4:.25 E4 G4:.5 G4:.25 E4 C5:.5 E4:1', 'C:4'],
      b: ['G4:.25 E4 G4:.5 G4:.25 E4 G4:.5 G4:.25 G4 B4:1.5', 'C:2.5 G7:1.5'],
      c: ['G4:.25 F4 G4:.5 G4:.25 F4 G4:.5 G4:.25 F4 D5:.5 F4:1', 'G7:4'],
      d: ['D4:.25 E4 F4:.5 G4:.25 F4 E4:.5 D4:.25 F4 E4:1 r:.5', 'G7:2.5 C:1.5'],
      e: ['G4:.25 E4 G4:.5 G4:.25 E4 A4:.5 G4:.25 F#4 F4:1.5', 'C:1.5 D7:1 G7:1.5'],
      f: ['G4:.25 E4 G4:.5 G4:.25 E4 G4:.5 G4:.25 E4 C5:.5 F4:1', 'C:2.5 F:1.5'],
      g: ['A4:.25 F4 A4:.5 A4:.25 F#4 A4:.5 A4:.25 F#4 D5:1.5', 'F:.5 D7:2 G7:1.5'],
      h: ['G4:.25 F4 G4:.5 G4:.25 F4 G4:.5 G4:.25 F4 C5:.5 E4:1', 'G7:2.5 C:1.5'],
      i: ['D4:.25 E4 F4:.5 G4:.25 F4 E4:.5 D4:.25 E4 C4:1.5', 'G7:2.5 C:1.5'],
    },
    letra: `
@c
@d
@h
@i
a Julián: ¿Dón-de vas con man-tón de Ma-ni-la?
b Julián: ¿Dón-de vas con ves-ti-do chi-né?
c Susana: A lu-cir-me~y a ver la ver-be-na
d Susana: y~a me-ter-me~en la ca-ma des-pués.

a Julián: ¿Y por qué no~has ve-ni-do con-mi-go
b Julián: cuan-do tan-to te lo su-pli-qué?
c Susana: Por-que voy a gas-tar-me~en bo-ti-ca
d Susana: lo que me~has he-cho tú pa-de-cer.

a Julián: ¿Y quién es e-se chi-co tan gua-po
e Julián: con quien lue-go la vais a co-rrer?
c Susana: Un su-je-to que tie-ne ver-güen-za,
d Susana: pun-do-nor y lo que~hay que te-ner.

f Julián: ¿Y si~a mí no me die-ra la ga-na
g Julián: de que fue-ras del bra-zo con él?
h Susana: Pues me~i-rí-a con él de ver-be-na
i Susana: y~a los to-ros de Ca-ra-ban-chel.

@f
@g
h Susana: Pues me~i-rí-a con él de ver-be-na
i Susana: y~a los to-ros de Ca-ra-ban-chel.`,
  },
  {
    id: 'carmen', titulo: 'Habanera de «Carmen»', de: 'Georges Bizet · Henri Meilhac y Ludovic Halévy', obra: 'Carmen', grupo: 'teatro', dibujo: 'rosa', idioma: 'en francés',
    compas: 2, pulso: 62, entra: 0, base: -3, estilo: 'habanera', guia: 'clarinete',
    frases: {
      x: ['r:5', 'Dm:5'],
      a: ['D5:.5 C#5 C5:1/3 C5 C5 B4:.5 Bb4 A4 A4:.25', 'Dm:3.75'],
      b: ['A4:.25 G#4:.5 G4 F4:1/6 G4 F4 E4:.25 F4 G4:.5 F4 E4 r', 'Dm:2.25 A7:2'],
      b1: ['A4:.25 G#4:.5 G4 F4:1/6 G4 F4 E4:.25 F4 G4:.5 F4 E4:1', 'Dm:2.25 A7:2'],
      c: ['D5:.5 C#5 C5:1/3 C5 C5 B4:.5 Bb4 A4:.25 A4 r', 'Dm:3.75'],
      d: ['A4:.25 G4:.5 F4 E4:1/6 F4 E4 D4:.25 E4 F4:.5 E4 D4:1', 'Dm:1.25 A7:2 Dm:1'],
      d1: ['A4:.25 G4:.5 F4 E4:1/6 F4 E4 D4:.25 E4 F4:.5 E4 D4:1.5 r', 'Dm:1.25 A7:2 D:3'],
      e: ['F#4:1 A4:1.5 r D5:1 B4:1.5 r', 'D:5 G:3'],
      e1: ['E4:1 E5:1.5 r A4:1 D5:.5 r:.25', 'G:1 A7:4 D:.75'],
      f: ['A4:.25 D4:.5 E4 F#4:.75 A4:.25 F#4:.5 E4 D4:.75', 'D:4'],
      g: ['E4:.25 F#4:.5 G4 A4:.25 A4 A4 A4 B4:.5 A4 G4 r:.25', 'D:2.25 A7:1.75'],
      h: ['B4:.25 E4:.5 F#4 G4:.75 B4:.25 G4:.5 F#4 E4:.75 F#4:.25 G4 r', 'A7:1.25 Em:2 A7:1.5'],
      i: ['A4:.5 B4:.25 B4 B4 B4 C#5:.5 B4 A4:1.5 r:1.25', 'A7:.5 G:1 A7:1 D:2.75'],
      j: ['A4:.25 F#4:.5 E4 D4:.75 E4:.25 F#4:.5', 'D:2.75'],
      j1: ['G4:.5 A4:.25 A4 A4 A4 D5:.5 C#5 G4:1 G4:.5 r:1.25', 'D:2 A7:.5 Em:2.75'],
      k: ['B4:.25 G4:.5 F#4 E4 F#4:.25 r', 'Em:2.25'],
      k1: ['G4:.5 A4 C#5:1/3 B4 A4 G4 F#4 E4 D4:2.5 r:1.5', 'Em:1 A7:2 D:4'],
    },
    letra: `
@x
a L'a-mour est un oi-seau re-bel-le
b que nul ne peut__ ap_-pri-voi-ser,
c et c'est bien en vain qu'on l'ap-pel-le
d s'il lui con-vient__ de_ re-fu-ser.

c Rien n'y fait, me-na-ce~ou pri-è-re,
b1 l'un par-le bien,__ l'au_-tre se tait;
c et c'est l'au-tre que je pré-fè-re,
d1 il n'a rien dit,__ mais_ il me plaît.

e L'a-mour! L'a-mour!
e1 L'a-mour! L'a-mour!

f L'a-mour est en-fant de Bo-hême,
g il n'a ja-mais, ja-mais con-nu de loi;
h si tu ne m'ai-mes pas, je t'ai_-me;
i si je t'ai-me, prends garde à toi!

j Si tu ne m'ai-mes pas,
j1 si tu ne m'ai-mes pas, je t'ai-me;
k mais si je t'ai-me,
k1 si je t'ai-me, prends gar_-de~à toi!

@x
a L'oi-seau que tu cro-yais sur-pren-dre
b bat-tit de l'aile__ et_ s'en-vo-la;
c l'a-mour est loin, tu peux l'at-ten-dre,
d tu ne l'at-tends__ plus,_ il est là.

c Tout au-tour de toi, vi-te, vi-te,
b1 il vient, s'en va,__ puis_ il re-vient;
c tu crois le te-nir, il t'é-vi-te,
d1 tu crois l'é-vi__-ter,_ il te tient.

e L'a-mour! L'a-mour!
e1 L'a-mour! L'a-mour!

f L'a-mour est en-fant de Bo-hême,
g il n'a ja-mais, ja-mais con-nu de loi;
h si tu ne m'ai-mes pas, je t'ai_-me;
i si je t'ai-me, prends garde à toi!

j Si tu ne m'ai-mes pas,
j1 si tu ne m'ai-mes pas, je t'ai-me;
k mais si je t'ai-me,
k1 si je t'ai-me, prends gar_-de~à toi!`,
  },
  {
    id: 'donna', titulo: 'La donna è mobile', de: 'Giuseppe Verdi · Francesco Maria Piave', obra: 'Rigoletto', grupo: 'teatro', dibujo: 'pluma', idioma: 'en italiano',
    compas: 1.5, pulso: 70, entra: 0, base: 0, estilo: 'vals', guia: 'clarinete',
    frases: {
      a: ['E4:.5 E4 E4 G4:.375 F4:.125 D4:1', 'C:1.5 G7:1.5'],
      a1: ['D4:.5 D4 D4 F4:.375 E4:.125 C4:1', 'G7:1.5 C:1.5'],
      b: ['E4:.5 D4 C4 C4:.375 B3:.125 B3:1', 'C:1.5 G:1.5'],
      b1: ['D4:.5 C4 A3 A3:.375 G3:.125 G3:1', 'D7:1.5 G7:1.5'],
      c: ['D4:.375 E4:.125 D4:.5 D4 G4:.25 r D4:1', 'G7:3'],
      c1: ['E4:.375 F4:.125 E4:.5 E4 A4:.25 r E4:1', 'C:3'],
      c2: ['G4:.375 A4:.125 G4:.5 G4 A4:1 G4:.5', 'C7:1.5 F:1.5'],
      d: ['F4:1/6 G4 F4 E4:.25 r D4 r C4:1 r:.5', 'G7:1.5 C:1.5'],
      e: ['G4:4 G#4:.5 B4:.375 A4:.125 G4:.375 F4:.125 E4:.375 D4:.125 C4:1.5', 'C:4.5 G7:1.5 C:1.5'],
      y: ['r:3', 'G7:1.5 C:1.5'],
    },
    letra: `
@a
@a1
@b
@b1
a La don-na~è mo-bi-le
a1 qual piu-ma~al ven_-to,
b mu-ta d'ac-cen_-to
b1 e di pen-sie_-ro.
a Sem-pre~un a-ma-bi-le
a1 leg-gia-dro vi_-so,
b in pian-to~o~in ri_-so,
b1 è men-zo-gne_-ro.

c La_ don-na~è mo-bil
c1 qual_ piu-ma~al ven-to,
c2 mu_-ta d'ac-cen-to
d e__ di pen-sier,
@y
d e__ di pen-sier,
e e___ di_ pen_-sier!

@a
@a1
@b
@b1
a È sem-pre mi-se-ro
a1 chi~a lei s'af-fi_-da,
b chi le con-fi_-da
b1 mal cau-to~il co_-re!
a Pur mai non sen-te-si
a1 fe-li-ce~ap-pie_-no
b chi su quel se_-no
b1 non li-ba~a-mo_-re!

c La_ don-na~è mo-bil
c1 qual_ piu-ma~al ven-to,
c2 mu_-ta d'ac-cen-to
d e__ di pen-sier,
@y
d e__ di pen-sier,
e e___ di_ pen_-sier!`,
  },
  {
    id: 'brindis', titulo: 'Brindis de «La traviata»', de: 'Giuseppe Verdi · Francesco Maria Piave', obra: 'La traviata', grupo: 'teatro', dibujo: 'copa', idioma: 'en italiano',
    compas: 3, pulso: 192, entra: 1, base: 3, estilo: 'vals', guia: 'clarinete',
    frases: {
      a: ['G3:1 E4:4 G3:1 E4 E4 G3 E4 E4:.5 F4:.25 E4 D#4:1 E4 G4:4 F4:1', 'C:18'],
      a1: ['E4:1 D4 D4:.5 C#4 D4 E4 D4:1 D4:.5 C#4 D4 E4 D4:2 C4:1 r:2', 'C:1 G7:8 C:3'],
      b: ['G3:1 E4:4 G3:1 E4 E4 G3 E4 E4:.5 F4:.25 E4 D#4:1 E4', 'C:13'],
      b1: ['A4:4 G4:1 F4 E4 E4:.5 D#4 E4 F4 D4:1 D4:.5 C#4 D4 E4 C4:2', 'F:6 C:3 G7:3 C:2'],
      c: ['G3:1 C4:3 r:2 C4:1 F4:2 F4:1 F4 F4:.5 E4 F4 G4 F4:2', 'C:7 G7:8'],
      c1: ['E4:1 E4:2 G3:1 D4:2 D4:1 D4 D4:.5 C#4 D4 E4 D4:3 C4:2', 'C:4 G7:9 C:2'],
      d: ['C4:1 F4:2 F4:1 F4 F4:.5 E4 F4 G4 F4:3 E4:2', 'C:1 G7:9 C:2'],
      d1: ['G3:1 B3:2 B3:1 B3 B3:.5 A#3 B3 C4 B3:4 r:1', 'C:1 G:6 G7:5'],
      e: ['G3:1 E4:4 G3:1 E4 E4 G3 E4 E4:.5 F4:.25 E4 D#4:1', 'C:12'],
      e1: ['E4:1 A4:4 G4:1 F4 E4 E4:.5 D#4 E4 F4 D4:1 D4:.5 C#4 D4 E4 C4:4 r:1', 'C:1 F:6 C:3 G7:3 C:5'],
    },
    letra: `
@b
@b1
a Li-bia-mo, li-bia-mo ne' lie__-ti ca-li-ci
a1 che la bel___-lez-za~in___-fio-ra;
b e la fug_-ge-vol, fug-ge__-vol_
b1 o-ra s'i-neb-bri~a___ vo-lut___-tà.

c Li-biam ne' dol-ci fre-mi___-ti
c1 che su-sci-ta l'a-mo_____-re,
d poi-ché quel-l'oc-chio~al___ co-re
d1 on-ni-po-ten-te___ va.
e Li-bia-mo,~a_-mo-re,~a-mor fra__ i
e1 ca-li-ci più cal-di___ ba-ci~a___-vrà.

@b
@b1
a Li-bia-mo, li-bia-mo ne' lie__-ti ca-li-ci
a1 che la bel___-lez-za~in___-fio-ra;
b e la fug_-ge-vol, fug-ge__-vol_
b1 o-ra s'i-neb-bri~a___ vo-lut___-tà.

c Li-biam ne' dol-ci fre-mi___-ti
c1 che su-sci-ta l'a-mo_____-re,
d poi-ché quel-l'oc-chio~al___ co-re
d1 on-ni-po-ten-te___ va.
e Li-bia-mo,~a_-mo-re,~a-mor fra__ i
e1 ca-li-ci più cal-di___ ba-ci~a___-vrà.`,
  },
  {
    id: 'pensiero', titulo: 'Va, pensiero', de: 'Giuseppe Verdi · Temistocle Solera', obra: 'Nabucco', grupo: 'teatro', dibujo: 'lira', idioma: 'en italiano',
    compas: 4, pulso: 58, entra: 1, base: -4, estilo: 'tresillos', guia: 'clarinete',
    frases: {
      a: ['A4:.75 G4:.25 F4:1 C4:.5 r:.25 C5 C5:1 A4:.75 F4:.25 F4:1/3 E4 G4 Bb4:1 r', 'F:5 C7:3'],
      a1: ['C4:.75 C4:.25 C4:1 F4:.75 A4:.25 A4:.75 G4:.25 A4:.75 G4:.25 F4:1 E4 r', 'C7:1 F:5 C7:2'],
      b: ['A4:.75 G4:.25 F4:1 C4:.75 C5:.25 C5:1 A4:.75 F4:.25 F4:1/3 E4 G4 Bb4:1 r', 'F:5 C7:3'],
      b1: ['C4:.75 C4:.25 C4:1/3 F4 A4 C5 Bb4 G4 F4:1 E4:1/3 A4 G4 F4:2 r:1', 'C7:1 F:1 C7:1 F:1 C7:1 F:3'],
      c: ['A4:.75 A4:.25 G4:1 B4:1/3 A4 G4 F4:1 A4:1/3 G4 F4 E4:.75 F4:.25 G4:1 r', 'F:1 G7:4 C:3'],
      c1: ['A4:.75 B4:.25 C5:1 B4:.75 A4:.25 A4:1/3 G4 F#4 A4 G4 F4 E4:.75 D4:.25 C4:2', 'D7:1 C:1 G7:1 D7:1 G7:1 C:2 C7:1'],
      d: ['C5:.75 C5:.25 E5:1 E5:.75 E5:.25 E5:1 E5:1/3 D5 C5 B4:1 A4:1/3 B4 C5 G4:1 r:1/3', 'C:5 G7:2 C:4/3'],
      d1: ['G4:1/3 G4 F4:.5 r F4 r:.25 F4 F4:.5 r F4 r:.25 F4 A4:1 G4 r', 'C:2/3 G7:5 C:2'],
      d2: ['G4:.75 G4:.25 E5:1 E5:.75 E5:.25 E5:1 E5:1/3 D5 C5 B4:1 A4:1/3 B4 C5 G4:1 r:1/3', 'C:5 G7:2 C:4/3'],
      d3: ['G4:1/3 G4 F4:.5 r F4 r:.25 F4 F4:.5 r F4:1/3 A4 G4 E4:2 r:1', 'C:2/3 G7:4 C7:3'],
      e: ['C4:.75 C4:.25 Bb4:1 Bb4:.75 Bb4:.25 Ab4:1 Ab4:.75 Ab4:.25 G4:2 C4:.5 r', 'C7:3 Fm:2 C7:3'],
      e1: ['C4:.75 C4:.25 Bb4:1 Bb4:.75 Bb4:.25 Ab4:1 Ab4:.75 Ab4:.25 G4:1 C4:2', 'C7:3 Fm:2 C7:3'],
      f: ['C4:.75 C4:.25 C4:1/3 F4 A4 C5 Bb4 G4 F4:1 E4:1/3 A4 G4 F4:.5 r', 'C7:1 F:1 C7:1 F:1 C7:1 F:1'],
      g: ['A4:.75 A4:.25 A4:1 A4:.75 A4:.25 D5:7/3 C5:1/3 Bb4 A4 Bb4 G4 F4:.5 r', 'F:3 Bb:3 C7:1 F:1'],
      h: ['A4:.75 A4:.25 A4:1 A4:.75 A4:.25 A4:4 r:1', 'F:8'],
    },
    letra: `
@e
@f
a Va, pen-sie-ro, sul-l'a-li do-ra__-te;
a1 va, ti po-sa sui cli_-vi, sui col-li,
b o-ve~o-lez-za-no te-pi-de~e mol__-li
b1 l'au-re dol__-ci_ del suo-lo_ na-tal!

c Del Gior-da-no_ le ri-ve_ sa-lu_-ta,
c1 di Si-on-ne le tor__-ri at-ter-ra_-te.
b Oh, mia pa-tria sì bel-la~e per-du__-ta!
b1 Oh, mem-bran__-za_ sì ca-ra~e_ fa-tal!

d Ar-pa d'or dei fa-ti-di_-ci va___-ti,
d1 per-ché mu-ta dal sa-li-ce pen-di?
d2 Le me-mo-rie nel pet-to_ rac-cen___-di,
d3 ci fa-vel-la del tem-po_ che fu!

e O si-mi-le di So-li-ma~ai fa-ti,
e1 trag-gi~un suo-no di cru-do la-men-to,
b o t'i-spi-ri~il Si-gno-re~un con-cen__-to
f che ne~in-fon__-da~al_ pa-ti-re_ vir-tù,
g che ne~in-fon-da~al pa-ti__-re_ vir-tù,
g che ne~in-fon-da~al pa-ti__-re_ vir-tù,
h al pa-ti-re vir-tù!`,
  },
  {
    id: 'paloma', titulo: 'La paloma', de: 'Sebastián Iradier', grupo: 'populares', dibujo: 'paloma',
    compas: 2, pulso: 66, entra: 0, base: 5, estilo: 'habanera', guia: 'acordeon',
    frases: {
      a: ['G3:.5 G3:2.25 E3:.5 F3:.25 G3:.5 A3 B3:.25 C4:.5', 'C:5.25'],
      a1: ['A3:.25 B3:.5 G3 F3:3 r:.5', 'C:1.25 G7:3.5'],
      b: ['D4:.5 D4:2.25 E4:.5 C4:.25 D4:.5 B3 C4:.25 B3:.5', 'G7:5.25'],
      b1: ['A3:.25 G3:.5 F3 E3:3 r:.5', 'G7:1.25 C:3.5'],
      b2: ['A3:.25 G3:.5 F3 E3:3 r:1', 'G7:1.25 C:4'],
      c: ['C4:.25 C4:.5 C4:.25 C4:.5 B3 D4:.25 D4:.5 C4:.25 B3:.5 A3 A3:.25 G3:3.25 r:.5', 'C:2 G7:6'],
      c1: ['B3:.25 B3:.5 B3:.25 B3:.5 A3 A3:.25 G3:.5 G3:.25 G3:.5 A3 G3:.25 F3 E3:3 r:.5', 'G7:4 C:4'],
      d: ['r:.25 G3:.5 G3:.25 G3 A3:.5 F#3:.25 G3:2', 'C:4'],
      d1: ['r:.25 G3:.5 G3:.25 G3 G3:.5 A3:.25 B3:1', 'C:2 G7:1'],
      e: ['D4:1.25 E4:.5 C4:.25 D4 B3:.5 C4:.25 A3 B3:.5 C4:.25 E4:.5 D4', 'G7:5'],
      e1: ['r:.25 D3 E3 F3 A3:.75 G3:.25 E3:1.5 r:.5', 'G7:2 C:2'],
      e2: ['r:.25 D3 E3 F3 A3:.75 G3:.25 E3:1 r:.5', 'G7:2 C:1.5'],
    },
    letra: `
@d
@d1
@e
@e2
a Cuan-do sa-lí de La~Ha-ba-na,
a1 ¡vál-ga-me Dios!,
b na-die me~ha vis-to sa-lir_
b1 si no fui yo.
a Y~u-na lin-da gua-chi-nan-ga,
a1 a-llá voy yo,
b que se vi-no tras de mí,_
b2 que sí, se-ñor.

c Si~a tu ven-ta-na lle-ga u-na pa-lo-ma,
c1 trá-ta-la con ca-ri-ño que~es mi per-so_-na.
c Cuén-ta-le tus a-mo-res, bien de mi vi-da,
c1 co-ró-na-la de flo-res, que~es co-sa mí_-a.

d ¡Ay, chi-ni-ta, que sí!
d1 ¡Ay, que da-me tu~a-mor!
e ¡Ay,_ que ven-te con-mi-go, chi-ni-ta,
e1 a-don-de vi-vo yo!

d ¡Ay, chi-ni-ta, que sí!
d1 ¡Ay, que da-me tu~a-mor!
e ¡Ay,_ que ven-te con-mi-go, chi-ni-ta,
e1 a-don-de vi-vo yo!`,
  },
  {
    id: 'colores', titulo: 'De colores', de: 'Popular', grupo: 'populares', dibujo: 'gallo',
    compas: 3, pulso: 132, entra: 1, base: -2, estilo: 'seisocho', guia: 'acordeon',
    frases: {
      a: ['G4:2.5 F4:.5 F4 E4:1', 'C:4.5'],
      b: ['r:.5 E4 F4 G4 G4:.75 G4:.25 G4:.5 F4 E4 G4 G4:.75', 'C:5.75'],
      b1: ['G4:.25 G4:.5 F4 E4 G4 F4:2 r:.5', 'C:1.75 G7:3'],
      c: ['F4:2.5 E4:.5 E4 D4:1', 'G7:4.5'],
      d: ['r:.5 F4 G4 A4 A4:.75 A4:.25 A4:.5 G4 F4 A4 A4:.75', 'G7:5.75'],
      d1: ['A4:.25 A4:.5 G4 F4 A4 G4:2 r:.5', 'G7:1.75 C:3'],
      e: ['G4:.25 G4:.5 A4 Bb4 A4:1.5 r:.5', 'C7:1.75 F:2'],
      f: ['F4:.5 G4 A4 A4 A4 A4 B4:.75 A4:.25 A4:.5 G4:.75', 'F:2.5 G7:1.5 C:1.25'],
      g: ['G4:.25 G4:.5 A4 G4 G4 F4 G4 A4 G4 F4 E4:1.5 r:.5', 'C:.25 Am:1.5 Dm:1.5 G7:1.5 C:2'],
      g1: ['G4:.25 G4:.5 A4 G4 G4 F4 G4 A4 G4 B4 C5:2 r:1', 'C:.25 Am:1.5 Dm:1.5 G7:1.5 C:3'],
    },
    letra: `
@f
@g1
a De co-lo-res,
b de co-lo-res se vis-ten los cam-pos
b1 en la pri-ma-ve-ra.
c De co-lo-res,
d de co-lo-res son los pa-ja-ri-tos
d1 que vie-nen de~a-fue-ra.

a De co-lo-res,
b de co-lo-res es el ar-co i-ris
e que ve-mos lu-cir.
f Y por e-so los gran-des a-mo-res
g de mu-chos co-lo-res me gus-tan a mí.
f Y por e-so los gran-des a-mo-res
g1 de mu-chos co-lo-res me gus-tan a mí.

a Can-ta~el ga-llo,
b can-ta~el ga-llo con el qui-ri qui-ri
b1 qui-ri qui-ri qui-rí.
c La ga-lli-na,
d la ga-lli-na con el ca-ra ca-ra
d1 ca-ra ca-ra ca-rá.

a Los po-llue-los,
b los po-llue-los con el pí-o pí-o
e pí-o pí-o pí.
f Y por e-so los gran-des a-mo-res
g de mu-chos co-lo-res me gus-tan a mí.
f Y por e-so los gran-des a-mo-res
g1 de mu-chos co-lo-res me gus-tan a mí.`,
  },
  {
    id: 'lucia', titulo: 'Santa Lucía', de: 'Popular napolitana · Teodoro Cottrau', grupo: 'populares', dibujo: 'barca', idioma: 'en italiano',
    compas: 1.5, pulso: 58, entra: 0, base: -5, estilo: 'barcarola', guia: 'acordeon',
    frases: {
      a: ['G4:.5 G4:.75 C5:.25 C5 B4 B4:1', 'C:1.5 G7:1.5'],
      b: ['F4:.5 F4:.75 A4:.25 A4 G4 G4:1', 'G7:1.5 C:1.5'],
      c: ['E4:.5 A4 G4 G4:.25 F#4 F4:1', 'C:1.5 G7:1.5'],
      d: ['F4:.5 E4 D4 A4 G4:1', 'G7:1.5 C:1.5'],
      e: ['E5:.5 D5 C5 B4:.25 A4 D5:1', 'C:1.5 G7:1.5'],
      f: ['D5:.5 C5 A4 F#4:.25 G4 C5:1', 'G7:1.5 C:1.5'],
      g: ['E5:.25 C5 C5 G4 G4 E4 F4 D5 D5:1', 'C:1.5 G7:1.5'],
      h: ['D5:.5 A4:.75 B4:.25 D5:.5 C5:1', 'G7:1.5 C:1.5'],
      h1: ['D5:.5 E5:.75 D5:.25 D5:.5 C5:1', 'G7:1.5 C:1.5'],
    },
    letra: `
@e
@f
@g
@h1
a Sul ma-re luc-ci-ca
b l'a-stro d'ar-gen_-to,
c pla-ci-da~è l'on_-da,
d pro-spe-ro~è~il ven-to.
a Sul ma-re luc-ci-ca
b l'a-stro d'ar-gen_-to,
c pla-ci-da~è l'on_-da,
d pro-spe-ro~è~il ven-to.

e Ve-ni-te~al-l'a-gi-le
f bar-chet-ta mi_-a,
g San_-ta_ Lu_-ci_-a,
h San-ta Lu-ci-a!
e Ve-ni-te~al-l'a-gi-le
f bar-chet-ta mi_-a,
g San_-ta_ Lu_-ci_-a,
h1 San-ta Lu-ci-a!

@a
@b
@c
@d
a Con que-sto zef-fi-ro
b co-sì so-a_-ve,
c oh, co-m'è bel_-lo
d star su la na-ve!
a Con que-sto zef-fi-ro
b co-sì so-a_-ve,
c oh, co-m'è bel_-lo
d star su la na-ve!

e Su, pas-seg-gie_-ri,
f ve-ni-te vi_-a!
g San_-ta_ Lu_-ci_-a,
h San-ta Lu-ci-a!
e Su, pas-seg-gie_-ri,
f ve-ni-te vi_-a!
g San_-ta_ Lu_-ci_-a,
h1 San-ta Lu-ci-a!`,
  },
  {
    id: 'danny', titulo: 'Danny Boy', de: 'Popular irlandesa · Frederic Weatherly', grupo: 'populares', dibujo: 'trebol', idioma: 'en inglés',
    compas: 4, pulso: 72, entra: 1.5, base: -7, estilo: 'balada', guia: 'flauta',
    frases: {
      a: ['D4:.5 Eb4 F4 G4:1.5 F4:.5 G4 C5 Bb4 G4 F4 Eb4 C4:1.5', 'Bb7:1.5 Eb:2 Eb7:2 Ab:2.5'],
      b: ['Eb4:.5 G4 Ab4 Bb4:1.5 C5:.5 Bb4 G4 Eb4 G4 F4:2.5', 'Ab:1.5 Eb:2 Cm:2 Bb7:2.5'],
      d: ['D4:.5 Eb4 F4 G4:1.5 Ab4:.5 G4 F4 Eb4 F4 Eb4:2.5', 'Bb7:1.5 Eb:2 Bb7:2 Eb:2.5'],
      e: ['Bb4:.5 C5 D5 Eb5:1.5 D5:.5 D5 C5 Bb4 C5 Bb4 G4 Eb4:1.5', 'Eb:1.5 Cm:2 Ab:2 Eb:2.5'],
      f: ['Bb4:.5 C5 D5 Eb5:1.5 D5:.5 D5 C5 Bb4 G4 F4:2.5', 'Eb:1.5 Cm:2 F7:2 Bb7:2.5'],
      g: ['Bb4:.5 Bb4 Bb4 G5:1.5 F5:.5 F5 Eb5 C5 Eb5 Bb4 G4 Eb4:1.5', 'Bb7:1.5 Eb:2 Ab:2 Eb:2.5'],
      h: ['D4:.5 Eb4 F4 G4 C5 Bb4 G4 F4 Eb4 C4 D4 Eb4:2.5', 'Bb7:1.5 Eb:2 Bb7:2 Eb:2.5'],
    },
    letra: `
@g
@h
a Oh, Dan-ny boy, the pipes, the pipes are cal_-ling
b from glen to glen, and down the moun-tain side.
a The sum-mer's gone, and all the ro-ses fal_-ling,
d it's you, it's you must go, and I must bide.

e But come ye back when sum-mer's in the mea_-dow,
f or when the val-ley's hushed and white with snow,
g it's I'll be here in sun-shine or in sha_-dow,
h oh, Dan-ny boy, oh, Dan-ny boy, I love you so!

@e
@f
a But when ye come, and all the flow'rs are dy_-ing,
b if I am dead, as dead I well may be,
a ye'll come and find the place where I am ly_-ing,
d and kneel and say an A-ve there for me.

e And I shall hear, though soft you tread a-bove_ me,
f and all my grave will war-mer, swee-ter be,
g for you will bend and tell me that you love_ me,
h and I shall sleep in peace un-til you come to me.`,
  },
  {
    id: 'amazing', titulo: 'Amazing Grace', de: 'Popular · John Newton', grupo: 'espirituales', dibujo: 'sol', idioma: 'en inglés',
    compas: 3, pulso: 84, entra: 1, base: -3, estilo: 'gospel', guia: 'clarinete',
    frases: {
      a: ['D4:1 G4:2 B4:.5 G4 B4:2 A4:1 G4:2 E4:1 D4:2', 'G:4 G7:3 C:3 G:2'],
      b: ['D4:1 G4:2 B4:.5 G4 B4:2 A4:1 D5:5', 'G:4 Em:3 D7:5'],
      c: ['B4:1 D5:1.5 B4:.5 D5 B4 G4:2 D4:1 E4:1.5 G4:.5 G4 E4 D4:2', 'G:4 G7:3 C:3 G:2'],
      d: ['D4:1 G4:2 B4:.5 G4 B4:2 A4:1 G4:5', 'G:1 Em:3 D7:3 G:5'],
    },
    letra: `
@c
@d
a A-ma-zing_ grace, how sweet the sound
b that saved a_ wretch like me!
c I once_ was_ lost, but now_ am_ found,
d was blind, but_ now I see.

a 'Twas grace that_ taught my heart to fear,
b and grace my_ fears re-lieved;
c how pre_-cious_ did that grace_ ap_-pear
d the hour I_ first be-lieved.

@a
@b
a Through ma-ny_ dan-gers, toils and snares
b I have al_-rea-dy come;
c 'tis grace_ hath_ brought me safe_ thus_ far,
d and grace will_ lead me home.`,
  },
  {
    id: 'saints', titulo: 'When the Saints Go Marching In', de: 'Espiritual tradicional', grupo: 'espirituales', dibujo: 'trompeta', idioma: 'en inglés',
    compas: 4, pulso: 176, entra: 3, base: 2, estilo: 'dixie', guia: 'clarinete',
    frases: {
      a: ['C4:1 E4 F4 G4:5', 'C:8'],
      a1: ['C4:1 E4 F4 G4:4 r:1', 'C:8'],
      b: ['C4:1 E4 F4 G4:2 E4 C4 E4 D4:4 r:1', 'C:11 G7:5'],
      c: ['E4:1 E4 D4 C4:3 C4:1 E4:2 E4:1 G4 G4 F4:5', 'G7:3 C:4 C7:5 F:5'],
      d: ['E4:1 F4 G4:2 E4 C4 D4 C4:4 r:1', 'F:2 C:6 G7:2 C:5'],
    },
    letra: `
@b
@c
@d
a Oh, when the saints
a1 go mar-ching in,
b oh, when the saints go mar-ching in,
c oh, Lord, I want to be in that num-ber
d when the saints go mar-ching in.

a Oh, when the drums
a1 be-gin to bang,
b oh, when the drums be-gin to bang,
c oh, Lord, I want to be in that num-ber
d when the drums be-gin to bang.

@a
@a1
@b
@c
@d
a Oh, when the saints
a1 go mar-ching in,
b oh, when the saints go mar-ching in,
c oh, Lord, I want to be in that num-ber
d when the saints go mar-ching in.`,
  },
  {
    id: 'swing', titulo: 'Swing Low, Sweet Chariot', de: 'Espiritual tradicional', grupo: 'espirituales', dibujo: 'carro', idioma: 'en inglés',
    compas: 4, pulso: 84, entra: 0, base: 0, estilo: 'gospel4', guia: 'clarinete',
    frases: {
      a: ['F#4:1 D4:2 F#4:1 D4:1.5 D4:.5 B3 A3:1.5', 'D:4 G:2 D:2'],
      b: ['D4:.5 D4 D4 D4 F#4 F#4 A4:1 A4:3 r:1', 'D:4 A7:4'],
      a1: ['B4:.5 A4 F#4:2 A4:1 D4:1.5 D4:.5 B3 A3:1.5', 'D:4 G:2 D:2'],
      c: ['D4:.5 D4 D4 D4 F#4 F#4 E4:1 D4:3', 'D:2 A7:2 D:3'],
      d: ['F#4:1 A4 D4:.5 A3 D4:1 D4:.5', 'D:4.5'],
      d1: ['D4:.5 D4 D4 D4:1 B3:.5 A3:1.5', 'D:.5 G:2 D:2'],
      b1: ['D4:.5 D4 D4 D4 F#4 F#4 A4:1 A4:3', 'D:4 A7:3'],
      e: ['A4:1 B4:.5 A4 F#4:1 F#4 D4', 'D:5'],
      e1: ['D4:.5 D4 D4 D4 B3 A3:1.5', 'G:2 D:2'],
      c1: ['D4:.5 D4 D4 D4 F#4 F#4 E4:1 D4:3 r:1', 'D:2 A7:2 D:4'],
    },
    letra: `
@a1
@c1
a Swing low, sweet cha-ri-ot,_
b co-min' for to car-ry me home.
a1 Swing_ low, sweet cha-ri-ot,_
c co-min' for to car-ry me home.

d I looked o-ver Jor-dan,
d1 and what did I see,_
b1 co-min' for to car-ry me home?
e A band_ of an-gels
e1 co-min' af-ter me,_
c1 co-min' for to car-ry me home.

a Swing low, sweet cha-ri-ot,_
b co-min' for to car-ry me home.
a1 Swing_ low, sweet cha-ri-ot,_
c1 co-min' for to car-ry me home.`,
  },
];

// ---------------------------------------------------------------------------------------------------------- lectura

const num = (x) => { const [a, b] = x.split('/'); return b ? a / b : +a; };
const TONO = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const alt = (x) => (x === '#' ? 1 : x === 'b' ? -1 : 0);

export function midi(n) {
  const m = /^([A-G])(#|b)?(\d)$/.exec(n);
  return m ? TONO[m[1]] + alt(m[2]) + 12 * (+m[3] + 1) : null;
}

// «G4:.5 A4 r:1» -> [{ n: 67, d: .5 }, …], con n = null en los silencios
function notas(txt) {
  let d = 1;
  return txt.trim().split(/\s+/).map((x) => { const [n, l] = x.split(':'); if (l) d = num(l); return { n: midi(n), d }; });
}

const CLASES = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], 6: [0, 4, 7, 9], dim: [0, 3, 6] };
function acordes(txt) {
  let d = 1;
  return txt.trim().split(/\s+/).map((x) => {
    const [a, l] = x.split(':'); if (l) d = num(l);
    const m = /^([A-G])(#|b)?(.*)$/.exec(a);
    return { nombre: a, raiz: (TONO[m[1]] + alt(m[2]) + 12) % 12, clase: CLASES[m[3]], d };
  });
}

// «be-llo~en el rí_-o» -> [{ t: 'be', mas: 1 }, …]: lo que se ve de cada sílaba (con su espacio detrás si acaba palabra) y cuántas notas dura
export function silabas(txt) {
  const l = [];
  for (const palabra of txt.trim().split(/\s+/)) {
    const partes = palabra.split('-');
    partes.forEach((p, i) => l.push({ t: p.replace(/_/g, '').replace(/~/g, ' ') + (i === partes.length - 1 ? ' ' : ''), mas: 1 + (p.match(/_/g) || []).length }));
  }
  return l;
}

// Desarrolla una canción, con todos los tiempos en negras desde el principio:
// versos [{ t, d, texto, quien, estrofa, sil: [{ t, d, txt, notas: [{ t, d, n }] }] }], guia [{ t, d, n, canta }] (la melodía entera),
// acordes [{ t, d, raiz, clase }], solos [{ t, d }] (lo que tocan solos los instrumentos) y fallos (para tools/karaoke/comprueba.mjs)
const hechas = new Map();
export function desarrolla(c) {
  if (hechas.has(c.id)) return hechas.get(c.id);
  const versos = [], guia = [], ac = [], solos = [], fallos = [];
  let t = 0, estrofa = 0;
  for (const cruda of c.letra.trim().split('\n')) {
    const linea = cruda.trim();
    if (!linea) { estrofa++; continue; }
    const m = /^(@?)(\w+)(?: ([^\s:]+):)?(?: (.*))?$/.exec(linea), f = m && c.frases[m[2]];
    if (!f) { fallos.push(`no hay frase para «${linea}»`); continue; }
    const ns = notas(f[0]), cs = acordes(f[1]), suma = (l) => l.reduce((s, x) => s + x.d, 0), largo = suma(ns);
    if (Math.abs(largo - suma(cs)) > 1e-6) fallos.push(`${m[2]}: la melodía dura ${largo} y los acordes ${suma(cs)}`);
    let u = t;
    for (const x of cs) { ac.push({ ...x, t: u }); u += x.d; }
    const tocadas = []; u = t;
    for (const x of ns) { if (x.n != null) tocadas.push({ t: u, d: x.d, n: x.n }); u += x.d; }
    for (const x of tocadas) guia.push({ ...x, canta: !m[1] });
    if (m[1]) {
      const antes = solos[solos.length - 1];
      if (antes && Math.abs(antes.t + antes.d - t) < 1e-6) antes.d += largo; else solos.push({ t, d: largo });
    } else {
      const v = { t, d: largo, frase: m[2], quien: m[3] || '', estrofa, sil: [], texto: '' };
      let i = 0;
      for (const s of silabas(m[4] || '')) {
        const suyas = tocadas.slice(i, i + s.mas); i += s.mas;
        if (!suyas.length) break;
        const fin = suyas[suyas.length - 1];
        v.sil.push({ t: suyas[0].t, d: fin.t + fin.d - suyas[0].t, txt: s.t, notas: suyas });
        v.texto += s.t;
      }
      if (i !== tocadas.length) fallos.push(`${m[2]}: ${i} notas en la letra y ${tocadas.length} en la melodía: «${m[4]}»`);
      v.texto = v.texto.trim();
      versos.push(v);
    }
    t += largo;
  }
  const r = { versos, guia, acordes: ac, solos, largo: t, fallos };
  hechas.set(c.id, r);
  return r;
}

export const cancion = (id) => CANCIONES.find((c) => c.id === id);
