// Service worker de NurIA: la app funciona sin conexión y se actualiza entera, de una vez.
// La línea siguiente la escribe tools/sellar.py a partir de los archivos de la app: si no cambia, los móviles no se enteran
// de que hay una versión nueva.
const VERSION = 'v13.0-5e8ee2b963';
const SHELL = 'nuria-shell-' + VERSION;
const IMG = 'nuria-img';
// Cuerpos, ropa y movimientos de los personajes: 3 MB que casi nunca cambian. Van en una caja aparte, que solo se vuelve a
// descargar si cambia esta marca, también escrita por tools/sellar.py
const GENTE = 'nuria-gente-312058debf';
// Los sonidos del pueblo y las voces de los vecinos, 4 MB, igual: en su caja y con su marca
const AMBIENTE = 'nuria-ambiente-74d9ab8a5e';
const AUDIO = 'nuria-audio'; // no cambia con la versión. Si se rehace un fragmento, hay que darle otro nombre de archivo
const MUSICA = 'nuria-musica'; // la música de fondo (musica/), igual: cada pieza se guarda la primera vez que suena
const TEMAS = 'nuria-temas'; // las películas (pelis/), las óperas y zarzuelas (funciones/) y la música del piano bar (pianobar/), igual: cada una se guarda la primera vez que se ve
const SITIOS = 'nuria-sitios'; // a qué suena cada edificio por dentro (sonidos/), igual: cada sonido se guarda la primera vez que se entra donde suena
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'manifest-tableta.webmanifest', 'css/app.css', 'css/temas.css', 'css/progreso.css', 'css/pueblo.css', 'css/articulos.css', 'css/duelo.css', 'css/juegos.css', 'css/caso.css', 'css/catalogo.css', 'css/mio.css', 'css/ancho.css',
  'js/main.js', 'js/iconos.js', 'js/ui.js', 'js/util.js', 'js/store.js', 'js/niveles.js', 'js/medias.js', 'js/porque.js', 'js/tema.js', 'js/anim.js', 'js/progreso.js', 'js/reloj.js', 'js/content.js', 'js/engine.js', 'js/ayuda.js', 'js/zoom.js', 'js/arrastre.js', 'js/ver-imagen.js', 'js/botones.js', 'js/pueblo.js', 'js/monedas.js', 'js/retales.js', 'js/catalogo.js', 'js/catalogo-pantalla.js', 'js/baremo.js', 'js/favoritos.js', 'js/instalar.js', 'css/visita.css', 'js/visita.js', 'js/visita-datos.js', 'js/actualizar.js', 'js/anexos.js', 'js/anexos-datos.js', 'js/version.js', 'css/novedades.css', 'js/novedades.js', 'js/novedades-datos.js', 'js/pueblo-datos.js', 'js/pueblo3d.js', 'js/pueblo-modelos.js', 'js/pueblo-modelos2.js', 'js/pueblo-modelos3.js', 'js/pueblo-modelos4.js', 'js/lib/three.min.js', 'js/articulos.js',
  'js/ex/common.js', 'js/ex/intrusa.js', 'js/ex/intrusa-banco.js', 'js/ex/sinonimos.js', 'js/ex/sinonimos-banco.js', 'js/ex/anagrama.js', 'js/ex/letras-banco.js', 'js/ex/letras.js', 'js/ex/analogias.js', 'js/ex/analogias-banco.js', 'js/ex/mem.js', 'js/ex/logica.js', 'js/ex/logica-motor.js', 'js/ex/caso.js', 'js/ex/caso-motor.js', 'js/ex/caso-datos.js', 'js/ex/logica-datos.js',
  'js/ex/palabras.js', 'js/ex/crucigrama.js', 'js/ex/crucigrama-motor.js', 'js/ex/crucigrama-rejillas.js', 'js/ex/crucigrama-temas.js', 'js/ex/crucigrama-banco.js', 'js/ex/vocab.js', 'js/ex/tablero.js', 'js/ex/caminos.js', 'js/ex/gemelas.js', 'js/ex/sudoku.js', 'js/ex/nonograma.js', 'js/ex/mosaico-lineas.js', 'js/ex/mosaico-galeria.js', 'js/ex/mosaico-banco.js', 'js/ex/bloques.js', 'js/ex/bloques-formas.js', 'js/ex/solitario.js', 'js/ex/hilera.js', 'js/ex/hilera-motor.js', 'js/motivos.js', 'js/ex/imagen.js', 'js/ex/mesa.js', 'js/ex/musica.js', 'css/lectura.css', 'js/ex/lectura.js', 'js/ex/lectura-melodias.js', 'js/ex/lectura-escenas.js', 'js/ex/lectura-dibujos.js', 'js/ex/campanas.js', 'js/ex/parejas.js',
  'js/mio.js', 'js/mio-entrada.js', 'js/mio-sonido.js', 'js/mio-musica.js', 'js/mio-pantalla.js', 'js/zip.js', 'js/laminas.js', 'js/zonas.js', 'js/zonas-taller.js', 'js/ex/diferencias.js', 'js/ex/colorear.js', 'js/ex/puzle.js',
  'js/pueblo-libre.js', 'js/pueblo-accesos.js', 'js/pueblo-favoritos.js', 'js/pueblo-suelto.js', 'js/pueblo-obra.js', 'js/pueblo-calles.js', 'js/pueblo-rotulos.js', 'js/pueblo-plano.js', 'js/pueblo-plazas.js', 'js/pueblo-guia.js', 'js/pueblo-red.js', 'js/pueblo-luz.js', 'js/lib/earcut.js', 'js/libre/trazado.js', 'js/libre/firmes.js', 'js/libre/casillas.js', 'js/libre/solares.js', 'js/libre/pueblo.js', 'js/libre/planos.js', 'js/libre/fachadas.js', 'js/libre/hogar.js', 'js/libre/casa-fuera.js', 'js/libre/lotes.js', 'js/libre/malla.js', 'js/libre/marcas.js', 'js/libre/plazas.js', 'js/libre/suelos.js', 'js/libre/interior.js', 'js/libre/casa-dentro.js', 'js/libre/muebla.js',
  'js/pueblo-terreno.js', 'js/pueblo-toma.js', 'js/pueblo-paisaje.js', 'js/fiestas.js', 'js/pueblo-fiestas.js', 'js/pueblo-navidad.js', 'js/pueblo-luces.js', 'js/pueblo-reyes.js', 'js/pueblo-carrozas.js', 'js/pueblo-galas.js', 'js/pueblo-tribuna.js', 'js/tribuna.js', 'css/tribuna.css', 'js/pueblo-ruta.js', 'js/semana-santa.js', 'js/pueblo-semana.js', 'js/pueblo-utiles.js', 'js/pueblo-coronacion.js', 'js/pueblo-altar.js', 'js/gente-coronacion.js', 'js/pueblo-pasos.js', 'js/pueblo-colgaduras.js', 'js/pueblo-caballos.js', 'js/pueblo-feria.js', 'js/pueblo-ferial.js', 'js/pueblo-ermita.js', 'js/pueblo-campo.js', 'js/pueblo-romeria.js', 'js/gente-fiestas.js',
  'css/casa.css', 'js/casa.js', 'js/casa-datos.js', 'js/casa-dibujos.js', 'js/casa-enseres.js', 'js/casa-luz.js', 'js/casa-medidas.js', 'js/casa-muebles.js', 'js/casa-muebles2.js', 'js/casa-muebles3.js', 'js/casa-muebles4.js', 'js/casa-reformas.js', 'js/casa-solera.js', 'js/casa-taller.js', 'js/casa-texturas.js', 'js/casa3d.js', 'js/andar.js', 'js/pueblo-pie.js', 'js/pueblo-cerca.js', 'js/paseo.js',
  'css/union.css', 'js/union/mezcla.js', 'js/union/caja.js', 'js/union/bd.js', 'js/union/union.js', 'js/union/pantalla.js',
  'js/union/avisos.js', 'js/union/indice.js', 'js/union/cosas.js', 'js/union/estantes.js', 'js/union/trozos.js', 'js/union/trozos-obrero.js',
  'js/calidad.js', 'js/graficos.js', 'js/acabado.js',
  'js/ambiente.js', 'js/ambiente-banda.js', 'js/ambiente-lista.js', 'js/ambiente-mezcla.js', 'js/ambiente-volumen.js',
  'js/ambiente-sitios.js', 'js/ambiente-sitios-lista.js',
  'js/altavoz.js', 'js/efectos.js', 'js/musica-fondo.js', 'js/musica-lista.js', 'js/ajustes-sonido.js', 'js/boton-sonido.js',
  'js/pueblo-modelos5.js', 'js/dulces.js',
  'css/personajes.css', 'css/encargos.css', 'css/agenda.css', 'css/candados.css', 'js/candados.js', 'js/candados-datos.js', 'js/candados-pantalla.js', 'js/encargos.js', 'js/encargos-datos.js', 'js/mision-datos.js', 'js/mision.js', 'js/encargos-pantalla.js', 'js/actos.js', 'js/agenda.js', 'js/agenda-pantalla.js', 'js/pueblo-actos.js', 'js/personajes.js', 'js/personajes3d.js', 'js/personajes-datos.js', 'js/parentesco.js', 'js/familias.js', 'js/gente-familia.js', 'js/gente.js', 'js/gente-andares.js', 'js/gente-casa.js', 'js/gente-cuerpo.js', 'js/gente-dibujo.js', 'js/gente-faena.js', 'js/gente-fichas.js', 'js/gente-lejos.js', 'js/gente-obrero.js', 'js/gente-taller.js', 'js/gente-tarjeta.js', 'js/gente-usos.js', 'js/gente-usos-casa.js', 'js/gente-vecinos.js', 'js/gente-vida.js', 'js/pueblo-animales.js',
  'js/escenas/indice.js', 'js/escenas/base.js', 'js/escenas/guadalcanal.js', 'js/escenas/semanasanta.js', 'js/escenas/betis.js', 'js/escenas/pintura.js', 'js/escenas/cine.js', 'js/escenas/musica.js',
  'js/duelo/juegos.js', 'js/duelo/comun.js', 'js/duelo/mesa-motor.js', 'js/duelo/tablero.js', 'js/duelo/escondida.js', 'js/duelo/formar.js',
  'js/duelo/sopa.js', 'js/duelo/hilera.js', 'js/duelo/parejas.js', 'js/duelo/eco.js',
  'css/juntos.css', 'js/juntos/avisos.js', 'js/juntos/azar.js', 'js/juntos/buzon.js', 'js/juntos/fichas.js', 'js/juntos/nube.js', 'js/juntos/pantalla.js', 'js/juntos/partida.js', 'js/juntos/red.js',
  'css/clasicos.css', 'js/clasicos/nucleo.js', 'js/clasicos/fichas.js', 'js/clasicos/dado.js', 'js/clasicos/salta.js', 'js/clasicos/mano.js', 'js/clasicos/tablero.js', 'js/clasicos/busca.js',
  'js/clasicos/parchis.js', 'js/clasicos/parchis-reglas.js', 'js/clasicos/oca.js', 'js/clasicos/oca-reglas.js', 'js/clasicos/domino.js', 'js/clasicos/domino-mesa.js', 'js/clasicos/domino-reglas.js', 'js/clasicos/damas.js', 'js/clasicos/damas-reglas.js',
  'js/clasicos/obrero.js', 'js/clasicos/ajedrez.js', 'js/clasicos/ajedrez-reglas.js', 'js/clasicos/ajedrez-motor.js', 'js/clasicos/tresraya.js', 'js/clasicos/tresraya-reglas.js', 'js/clasicos/molino.js', 'js/clasicos/molino-reglas.js', 'js/clasicos/zorro.js',
  'js/clasicos/zorro-reglas.js', 'js/clasicos/mancala.js', 'js/clasicos/mancala-reglas.js', 'js/clasicos/damaschinas.js', 'js/clasicos/damaschinas-reglas.js', 'js/clasicos/backgammon.js', 'js/clasicos/backgammon-reglas.js', 'js/clasicos/backgammon-red.js', 'js/clasicos/go.js', 'js/clasicos/go-reglas.js', 'js/clasicos/go-motor.js',
  'js/clasicos/reversi.js', 'js/clasicos/reversi-reglas.js', 'js/clasicos/cuatro.js', 'js/clasicos/cuatro-reglas.js',
  'js/clasicos/baraja.js', 'js/clasicos/cartas.js', 'js/clasicos/cinquillo.js', 'js/clasicos/cinquillo-reglas.js', 'js/clasicos/escoba.js', 'js/clasicos/escoba-reglas.js', 'js/clasicos/brisca.js', 'js/clasicos/brisca-reglas.js',
  'css/vias.css', 'js/vias/vias.js', 'js/vias/reglas.js', 'js/vias/datos.js', 'js/vias/mapa.js', 'js/vias/plano.js', 'js/vias/dibujos.js', 'js/vias/rival.js', 'vias/relieve.webp',
  'css/cartelera.css', 'js/temas/campo.js', 'js/temas/cantantes.js', 'js/temas/cartelera.js', 'js/temas/carteles.js', 'js/temas/decorados.js', 'js/temas/equipos.js', 'js/temas/estadio.js', 'js/temas/fachadas.js', 'js/temas/ficha.js', 'js/temas/figuras.js', 'js/temas/funcion.js', 'js/temas/partido.js', 'js/temas/piezas.js', 'js/temas/programa.js', 'js/temas/rotulos.js', 'js/temas/proyector.js', 'js/temas/sala-cine.js', 'js/temas/sala-museo.js', 'js/temas/sala-teatro.js', 'js/temas/sonido-campo.js', 'js/temas/temas3d.js', 'js/temas/visor.js', 'js/temas/mia.js', 'js/temas/visor-mia.js',
  'css/karaoke.css', 'js/karaoke/entrada.js', 'js/karaoke/pantalla.js', 'js/karaoke/canta.js', 'js/karaoke/canciones.js', 'js/karaoke/arreglo.js', 'js/karaoke/banda.js', 'js/karaoke/micro.js', 'js/karaoke/dibujos.js', 'js/karaoke/mias.js', 'js/karaoke/propias.js', 'js/karaoke/letra.js', 'js/karaoke/filtro.js',
  'css/solfeo.css', 'js/solfeo/entrada.js', 'js/solfeo/pantalla.js', 'js/solfeo/avisos.js', 'js/solfeo/dudas.js', 'js/solfeo/lecciones.js', 'js/solfeo/clase.js', 'js/solfeo/grabado.js', 'js/solfeo/tocador.js', 'js/solfeo/frases.js', 'js/solfeo/genera.js', 'js/solfeo/oido.js', 'js/solfeo/pasos.js', 'js/solfeo/practica.js', 'js/solfeo/medida.js', 'js/solfeo/curso.js', 'js/solfeo/camino.js', 'js/solfeo/pruebas.js', 'js/solfeo/cuenta.js', 'js/solfeo/progreso.js', 'js/solfeo/comun.js', 'js/solfeo/teclado.js', 'js/solfeo/etapa2.js', 'js/solfeo/etapa3.js', 'js/solfeo/etapa4.js', 'js/solfeo/etapa5.js', 'js/solfeo/etapa6.js', 'js/solfeo/pauta.js', 'js/solfeo/atril.js', 'js/solfeo/obra.js', 'js/solfeo/obras.js', 'js/solfeo/voces.js', 'js/solfeo/instrumentos.js', 'js/solfeo/almacen.js', 'js/solfeo/alcance.js', 'js/solfeo/taller.js', 'js/solfeo/obrero.js',
  'css/coro.css', 'icons/elena.webp', 'js/pueblo-coro.js', 'js/coro/adornos.js', 'js/coro/canto.js', 'js/coro/concierto.js', 'js/coro/elenco.js', 'js/coro/encargo.js', 'js/coro/gradas.js', 'js/coro/palco.js', 'js/coro/partitura.js', 'js/coro/partituras.js', 'js/coro/programa.js', 'js/coro/ronda.js', 'js/coro/suyas.js',
  'css/piano.css', 'js/pueblo-modelos6.js', 'js/piano/almacen.js', 'js/piano/casa.js', 'js/piano/musica.js', 'js/piano/panel.js', 'js/piano/sala.js',
  'js/sonido.js', 'js/sintes.js', 'js/melodias.js', 'js/grabaciones.js',
  'fonts/figtree-latin.woff2', 'fonts/figtree-latin-ext.woff2', 'fonts/fraunces-latin.woff2',
  'fonts/outfit-latin.woff2', 'fonts/nunito-latin.woff2', 'fonts/playfair-latin.woff2', 'fonts/literata-latin.woff2', 'fonts/lexend-latin.woff2',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png', 'icons/logo.svg', 'icons/vecinos.webp', 'icons/caso.webp', 'icons/caso-suelos.webp', 'icons/caso-caras.webp', 'icons/juegos/ajedrez.webp', 'icons/juegos/crucigrama.webp', 'icons/juegos/gemelas.webp', 'icons/juegos/oca.webp', 'icons/juegos/sopa.webp', 'icons/juegos/tablero.webp', 'icons/juegos/vias.webp', 'icons/juegos/analogias.webp', 'icons/juegos/backgammon.webp', 'icons/juegos/bloques.webp', 'icons/juegos/brisca.webp', 'icons/juegos/caminos.webp', 'icons/juegos/caso.webp', 'icons/juegos/colorear.webp', 'icons/juegos/combinar.webp', 'icons/juegos/cuatro.webp', 'icons/juegos/damas.webp', 'icons/juegos/damaschinas.webp', 'icons/juegos/deslizante.webp', 'icons/juegos/diferencias.webp', 'icons/juegos/domino.webp', 'icons/juegos/escoba.webp', 'icons/juegos/formar.webp', 'icons/juegos/go.webp', 'icons/juegos/intrusa.webp', 'icons/juegos/karaoke.webp', 'icons/juegos/logica.webp', 'icons/juegos/mancala.webp', 'icons/juegos/molino.webp', 'icons/juegos/nonograma.webp', 'icons/juegos/reversi.webp', 'icons/juegos/sinonimos.webp', 'icons/juegos/tresraya.webp', 'icons/juegos/zorro.webp',
  // Los edificios del pueblo por dentro
  'js/visitas/cosas.js', 'js/visitas/cosas2.js', 'js/visitas/cosas3.js', 'js/visitas/cosas4.js', 'js/visitas/cosas5.js', 'js/visitas/cosas6.js', 'js/visitas/cosas7.js', 'js/visitas/despacho.js', 'js/visitas/detalles.js', 'js/visitas/genero.js', 'js/visitas/gente.js', 'js/visitas/huecos.js', 'js/visitas/laminas.js', 'js/visitas/laminas2.js', 'js/visitas/luz.js', 'js/visitas/montaje.js', 'js/visitas/obra.js', 'js/visitas/oficios.js', 'js/visitas/pedidos.js', 'js/visitas/protagonista.js', 'js/visitas/sitios.js', 'js/visitas/sitios2.js', 'js/visitas/sitios3.js', 'js/visitas/sitios4.js', 'js/visitas/sitios5.js', 'js/visitas/sitios6.js', 'js/visitas/sitios7.js', 'js/visitas/sitios8.js', 'js/visitas/sol.js', 'js/visitas/visitas.js', 'js/visitas/voces.js',
];
const PERSONAS = [
  'gente/andares.bin', 'gente/blusa_f.webp', 'gente/calzado.webp', 'gente/camisa_m.webp', 'gente/camiseta_f.webp', 'gente/camiseta_m.webp', 'gente/chaqueta_m.webp', 'gente/cuerpos.bin', 'gente/encaje.webp',
  'gente/falda_corta.webp', 'gente/falda_larga.webp', 'gente/falda_midi.webp', 'gente/falda_tubo.webp', 'gente/jersey_m.webp', 'gente/mascaras.webp', 'gente/pelo_bob01.webp', 'gente/pelo_bob02.webp', 'gente/pelo_braid01.webp',
  'gente/pelo_liso.webp', 'gente/pelo_long01.webp', 'gente/pelo_mechas.webp', 'gente/pelo_ponytail01.webp', 'gente/pelo_rizo.webp', 'gente/pelo_short03.webp', 'gente/pelo_short04.webp', 'gente/peto.webp', 'gente/piel0.webp', 'gente/piel1.webp',
  'gente/piel2.webp', 'gente/piel3.webp', 'gente/piel4.webp', 'gente/piel5.webp', 'gente/plisado.webp', 'gente/remetida.webp', 'gente/traje_chaq.webp', 'gente/traje_pant.webp', 'gente/vaquero_f.webp', 'gente/vaquero_m.webp',
  'gente/varios.webp', 'gente/volantes.webp',
];
const SONIDOS = [
  'ambiente/pueblo.bin', 'ambiente/voces.bin',
];
// Se descarga entera antes de usarse. La versión en la dirección evita que llegue algún archivo de la anterior, guardado por el
// camino en los primeros minutos tras publicar.
const download = async () => {
  await Promise.all([[SHELL, FILES, VERSION], [GENTE, PERSONAS, GENTE], [AMBIENTE, SONIDOS, AMBIENTE]].map(async ([caja, lista, marca]) => {
    const c = await caches.open(caja);
    await Promise.all(lista.map(async (f) => {
      if (caja !== SHELL && await c.match(f)) return; // ya estaba, de la versión anterior
      const r = await fetch(`${f}?v=${marca}`, { cache: 'reload' });
      if (!r.ok) throw new Error(`${f}: ${r.status}`);
      await c.put(f, new Response(r.body, { headers: { 'Content-Type': r.headers.get('Content-Type') || '' } })); // sin la dirección con la versión
    }));
  }));
};
self.addEventListener('install', (e) => {
  // Queda esperando a que se pida el cambio (js/actualizar.js) o a que se cierre la app. Las versiones 2.x no sabían avisar:
  // si la que hay es una de ellas, se pone sola y se ve la próxima vez que se abra, como hasta entonces.
  e.waitUntil(download().then(() => caches.keys()).then((ks) => (ks.some((k) => k.startsWith('nuria-shell-v2.')) ? self.skipWaiting() : null)));
});
self.addEventListener('message', (e) => { if (e.data === 'activar') self.skipWaiting(); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => (k.startsWith('nuria-shell-') && k !== SHELL) || (k.startsWith('nuria-gente-') && k !== GENTE) || (k.startsWith('nuria-ambiente-') && k !== AMBIENTE)).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hash === '#directo') return; // las que guarda la propia app: precacheImages(), en js/content.js
  // Imágenes de Wikimedia y cuadros retocados: primero la copia guardada
  if (url.hostname === 'upload.wikimedia.org' || (url.origin === location.origin && url.pathname.includes('/content/img/'))) {
    e.respondWith(caches.open(IMG).then(async (c) => {
      const hit = await c.match(req.url);
      if (hit) return hit;
      try {
        const r = await fetch(req.url, { mode: 'cors', credentials: 'omit' });
        if (r.ok) c.put(req.url, r.clone());
        return r;
      } catch (err) { return Response.error(); }
    }));
    return;
  }
  if (url.origin !== location.origin) return;
  // Grabaciones de «Parejas de sonidos», música de fondo, películas, funciones, piano bar y sonidos de los edificios: se guardan la primera vez que se piden
  if (/\/(audio|musica|sonidos|pelis|funciones|pianobar)\//.test(url.pathname)) {
    e.respondWith(caches.open(url.pathname.includes('/audio/') ? AUDIO : url.pathname.includes('/musica/') ? MUSICA : url.pathname.includes('/sonidos/') ? SITIOS : TEMAS).then(async (c) => {
      const hit = await c.match(req.url);
      if (hit) return hit;
      try {
        const r = await fetch(req);
        if (r.status === 200) c.put(req.url, r.clone());
        return r;
      } catch (err) { return Response.error(); }
    }));
    return;
  }
  // El contenido lo gestiona la propia app (js/content.js)
  if (url.pathname.includes('/content/')) return;
  e.respondWith(caches.open(url.pathname.includes('/gente/') ? GENTE : url.pathname.includes('/ambiente/') ? AMBIENTE : SHELL).then(async (c) => {
    const hit = await c.match(req, { ignoreSearch: true });
    if (hit) return hit;
    try { return await fetch(req); }
    catch (err) { return (await c.match('index.html')) || Response.error(); }
  }));
});
