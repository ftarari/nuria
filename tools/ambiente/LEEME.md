# El sonido del pueblo

Aquí se fabrica lo que hay en `ambiente/`. No hace falta para usar la app: solo para añadir o cambiar sonidos y frases.

1. `python3 bajar.py ORIGINALES` baja las grabaciones de `fuentes.json` (de archive.org y, por trozos, de FSD50K en Zenodo: unos 100 MB).
2. `python3 cortes.py ORIGINALES CORTES [nombres]` las recorta, limpia y nivela. Necesita numpy, scipy y ffmpeg.
3. `python3 voces.py MODELOS VOCES [voces o clips]` lee en voz alta `voces.json`. Necesita `onnxruntime`, `piper-tts` (solo por su conversión a fonemas, espeak-ng)
   y el modelo `kokoro-multi-lang-v1_0`, de https://github.com/k2-fsa/sherpa-onnx/releases. Si además están `sherpa-onnx` y
   `sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8`, comprueba que cada frase se entiende y elige la mejor de seis tomas.
4. `python3 paquetes.py CORTES VOCES` hace los dos paquetes, `js/ambiente-lista.js` y `CREDITOS.md`.
5. `python3 ../sellar.py`.

**Licencias.** Solo dominio público, CC0, CC BY y CC BY-SA, comprobadas en la página de cada grabación. Nunca NC (uso no comercial) ni ND (sin obras
derivadas): aquí todo está recortado. En las de FSD50K la licencia es la que da su ficha, clip por clip.

**Acento.** Lo pone `habla.py`, cambiando los fonemas antes de leerlos: la «s» final aspirada, la jota suave, «cantá», «usté», «cansao». Sigue lo que se
oye en las entrevistas de Berlanga y Alanís del [COSER](https://corpusrural.es), que solo han servido de referencia. En `voces.json`, `seseo` dice quién
sesea (cinco de las doce voces) y `mezcla`, qué voces de Kokoro se juntan. Los abuelos lo llevan más marcado.

**Quién habla con qué voz.** Cada vecino tiene siempre la misma: los dieciséis fijos, la de `VOZ` en `js/gente-vecinos.js`; los demás, una que sale de sus
datos (`voz()` en `js/ambiente.js`). Cada charla está grabada con dos parejas de voces, y solo la tienen los vecinos que hablan con una de ellas.

**Textos.** Los saludos y lo que dicen los personajes propios están también escritos en `js/paseo.js` y `js/gente-tarjeta.js`: si se cambia uno hay que
cambiar el otro. Las charlas entre vecinos solo están aquí.

**Volumen.** Los que se repiten sin fin quedan a −24 LUFS y ningún momento sobresale más de 5 LU; los sueltos, a −18 LUFS en su momento más fuerte.
Lo que suena cada uno en la app se decide en `js/ambiente-mezcla.js`.

## Lo que suena dentro de los edificios

Está en `sonidos/`, un archivo por sonido, y se descarga al entrar donde suena. Cuál suena en cada sitio y cuánto, en `js/ambiente-sitios.js`.

1. `python3 sitios.py ORIGINALES [nombres]` recorta y nivela lo que dice `fuentes-sitios.json`, escribe `sonidos/*.bin`, `js/ambiente-sitios-lista.js`
   y `CREDITOS-SITIOS.md`. Los originales se bajan a mano de las direcciones de los créditos (radio aporee, de archive.org/cors/; Freesound, de FSD50K).
2. `python3 coral.py` hace antes el coro y el órgano: corales de Bach de las partituras de la app, el coro con las notas de `musica/solfeo/`
   y el órgano calculado.

El móvil guarda cada archivo para siempre: **si cambia un sonido, hay que subir el número de su nombre** en `fuentes-sitios.json` (`bar-1.bin`,
`bar-2.bin`…), o quien ya lo tenga seguirá oyendo el viejo. Los `.bin` son mp3 con 16 bytes delante (`CABECERA`).
