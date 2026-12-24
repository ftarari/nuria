# Los instrumentos de la Sala de música

Aquí se hacen `musica/solfeo/{coro,piano,organo,cuerda,viento}-2.bin`: notas sueltas grabadas de verdad, que `js/solfeo/voces.js` afina, une y mezcla en el móvil. No hace falta para usar la app.

**De dónde salen.** En la carpeta `FUENTES`:
- `epic-choir/S`, `A`, `T` y `B`: los cuatro zip de https://github.com/thepok/epic-choir/releases (v1.0; unos 165 MB cada uno), descomprimidos. Solo se usan las notas `*_ah_mf_*`.
- `VocalSet/`: los `.wav` de la vocal «a» de `long_tones/straight`, y de `scales` y `arpeggios` en `slow_forte`, `slow_piano` y `straight`, todos juntos, de https://doi.org/10.5281/zenodo.1442513. Solo para las seis notas más graves del coro.
- `VCSL/`, de https://github.com/sgossner/VCSL (commit c1ea7bc): `Chordophones/Zithers/Grand Piano, Steinway B` y `Aerophones/Edge-blown Aerophones/Pipe Organ`.
- `VSCO-2-CE/`, de https://github.com/sgossner/VSCO-2-CE (commit 4403009): `Strings` y `Woodwinds`.

**Hacerlos** (menos de un minuto; numpy, scipy, soundfile, pyworld y ffmpeg):
```
FUENTES=/ruta/fuentes python3 coro.py
FUENTES=/ruta/fuentes python3 otros.py [piano organo cuerda viento]
```
Si cambia un archivo hay que darle otro número, aquí y en `INSTRUMENTOS` (`voces.js`): los móviles guardan los de `/musica/` y no vuelven a pedirlos.

**Qué se les hace** (`comun.py`). Se mide la altura de cada nota y se corrige; se igualan de volumen, a medias entre las ponderaciones A y K; y a las que se sostienen se les prepara un trozo que se repite sin costura. El piano se apaga solo.

**Cosas que conviene saber**
- El coro canta siempre «a». Se probó a cambiar de vocal con la letra, y los cambios chirriaban.
- Las notas del coro van sin su entrada: `voces.js` las hace entrar ya sostenidas y funde cada una con la siguiente. Empezar de nuevo en cada nota es lo que hacía sonar a sintetizador el de antes.
- Los nombres de VCSL y de VSCO llaman do3 al do central, una octava menos que epic-choir.
- Licencias: solo dominio público, CC0 y CC BY. Los corpus de coro de verdad (Choral Singing Dataset, Dagstuhl ChoirSet, ESMUC, Cantoría) son para uso no comercial y no valen. Las que se usan, en `musica/solfeo/LICENCIAS.txt`.
