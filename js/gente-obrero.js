// Hace los cuerpos en segundo plano, para que la imagen no dé tirones mientras se visten. Lo usa js/gente-taller.js.
import { cargaCuerpos } from './gente-cuerpo.js';
import { arma } from './gente-fichas.js';

self.onmessage = async ({ data: { n, ficha, url } }) => {
  try {
    await cargaCuerpos(url); const g = arma(ficha);
    postMessage({ n, g }, [g.pos, g.nor, g.uv, g.si, g.sw, g.capa, g.c1, g.c2, g.dib, g.par, g.J, ...g.lod].map((a) => a.buffer));
  } catch (e) { postMessage({ n, mal: String((e && e.message) || e) }); }
};
