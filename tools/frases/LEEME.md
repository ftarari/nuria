# Las frases de Bach del curso de solfeo

`js/solfeo/frases.js` lleva 192 frases a cuatro voces de los corales de J. S. Bach (dominio público), sacadas del corpus de
[music21](https://github.com/cuthbertLab/music21). Las usan las lecciones y «Practicar». Para rehacerlas, en una carpeta vacía:

    python3 -m venv v && v/bin/pip install music21
    v/bin/python3 RUTA/tools/frases/extrae.py     # frases.json: todas, de calderón a calderón
    v/bin/python3 RUTA/tools/frases/elige.py      # sel.json: las que caben en la voz de una contralto, con su nivel
    python3 RUTA/tools/frases/escribe.py          # las pone en js/solfeo/frases.js

Las lecciones piden algunas en concreto, por su BWV y su orden (`coral('70.7', 0)` en `js/solfeo/etapa*.js`): si la selección cambia,
hay que comprobar que siguen estando.
