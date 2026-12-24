// Las temáticas de la app en el pueblo, por fuera: el partido, los carteles y la pantalla del cine de verano.
// Lo usa js/pueblo3d.js, que lo llama al rehacer el pueblo y en cada imagen. Nada de esto se guarda: sale de js/temas/programa.js.
import { crearCampo } from './campo.js';
import { crearFachadas } from './fachadas.js';
import { partido, sigue } from './programa.js';
import './sala-cine.js'; // los edificios de las temáticas por dentro: se añaden a los que se pueden visitar
import './sala-museo.js';
import './sala-teatro.js';

export function crearTemas({ raiz, quieto = false, rehaz = () => {}, avisa = () => {} }) {
  const fachadas = crearFachadas({ raiz, quieto, avisa }), campo = crearCampo({ raiz, quieto }); let otro = false;
  return {
    campo, fachadas,
    // recs: los edificios que hay, con su sitio · nivel: de 0 a 6. Devuelve la gente que hace falta
    monta({ recs, nivel, vecinos }) {
      fachadas.monta(recs); const r = recs.find((q) => q.o.b === 'futbol'); return campo.monta(r || null, r ? partido() : null, vecinos, recs);
    },
    luz(V) { campo.luz(V.lamp); fachadas.luz(V.lamp); },
    paso(dt, vecinos, cam, dentro = false) { campo.paso(dt, vecinos, cam); fachadas.paso(dt, cam, dentro); if (campo.hay && sigue() && !otro) { otro = true; setTimeout(() => { otro = false; rehaz(); }, 0); } },
    suelta() { campo.suelta(); fachadas.suelta(); },
  };
}
