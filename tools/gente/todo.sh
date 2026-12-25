#!/bin/bash
# Rehace gente/ desde las fuentes. Uso: ./todo.sh [cuerpos] [texturas] [andares]   (sin nada, las tres cosas)
set -e; cd "$(dirname "$0")"; export OPENBLAS_NUM_THREADS=1; Q="${*:-andares cuerpos texturas}"
[[ $Q == *andares* ]] && { python posturas.py; python empaca_andares.py; }
[[ $Q == *cuerpos* || $Q == *texturas* ]] && { python arma.py; python formas.py; python piezas1.py; python piezas2.py; python piezas3.py; python peinados.py; python piezas4.py; python piezas5.py; python adornos.py; }
[[ $Q == *texturas* ]] && { python texturas.py; python mapas.py; python texturas3.py; python texturas4.py; }
[[ $Q == *cuerpos* || $Q == *texturas* ]] && python empaqueta.py
# Los andares se afinan con las medidas de los cuerpos: van al final, y se repiten si cambian los cuerpos
[[ $Q == *andares* || $Q == *cuerpos* ]] && node pisa.mjs andares-crudo.bin "$(python -c 'from rutas import GENTE; print(GENTE)')andares.bin"
exit 0
