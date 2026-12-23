#!/bin/bash
# Rehace gente/ desde las fuentes. Uso: ./todo.sh [cuerpos] [texturas] [andares]   (sin nada, las tres cosas)
set -e; cd "$(dirname "$0")"; export OPENBLAS_NUM_THREADS=1; Q="${*:-andares cuerpos texturas}"
[[ $Q == *andares* ]] && { python posturas.py; python empaca_andares.py; }
[[ $Q == *cuerpos* || $Q == *texturas* ]] && { python arma.py; python formas.py; python piezas1.py; python piezas2.py; python piezas3.py; }
[[ $Q == *texturas* ]] && { python texturas.py; python mapas.py; python texturas3.py; }
[[ $Q == *cuerpos* || $Q == *texturas* ]] && python empaqueta.py
