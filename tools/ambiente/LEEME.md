# El sonido del pueblo

Aquí se fabrica lo que hay en `ambiente/`. No hace falta para usar la app: solo para añadir o cambiar sonidos y frases.

1. `python3 bajar.py ORIGINALES` baja las grabaciones de `fuentes.json` (de archive.org y, por trozos, de FSD50K en Zenodo: unos 100 MB).
2. `python3 cortes.py ORIGINALES CORTES [nombres]` las recorta, limpia y nivela. Necesita numpy, scipy y ffmpeg.
3. `python3 voces.py MODELOS VOCES [voces]` lee en voz alta `voces.json`. Necesita `sherpa-onnx` 1.12.40 (las 2.x no traen la conversión a fonemas)
   y sus modelos, de https://github.com/k2-fsa/sherpa-onnx/releases: `vits-piper-es_ES-davefx-medium`, `vits-piper-es_ES-sharvard-medium` y
   `kokoro-multi-lang-v1_0` para hablar, y `sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8` para comprobar que se entiende.
4. `python3 paquetes.py CORTES VOCES` hace los dos paquetes, `js/ambiente-lista.js` y `CREDITOS.md`.
5. `python3 ../sellar.py`.

**Licencias.** Solo dominio público, CC0, CC BY y CC BY-SA, comprobadas en la página de cada grabación. Nunca NC (uso no comercial) ni ND (sin obras
derivadas): aquí todo está recortado. En las de FSD50K la licencia es la que da su ficha, clip por clip.

**Textos.** Los saludos y lo que dicen los personajes propios están también escritos en `js/paseo.js` y `js/gente-tarjeta.js`: si se cambia uno hay que
cambiar el otro. Las charlas entre vecinos solo están aquí.

**Volumen.** Los que se repiten sin fin quedan a −24 LUFS y ningún momento sobresale más de 5 LU; los sueltos, a −18 LUFS en su momento más fuerte.
Lo que suena cada uno en la app se decide en `js/ambiente-mezcla.js`.
