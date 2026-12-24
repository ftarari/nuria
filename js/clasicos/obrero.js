// Los rivales que calculan mucho (ajedrez, go…) piensan aparte, en otro hilo, para que la pantalla no se pare mientras tanto. El juego
// lo pide con «aparte: true». Este archivo es las dos cosas: lo que usa la app y, cargado como Worker, quien piensa.
const DENTRO = typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope;
if (DENTRO) self.onmessage = async ({ data: { k, id, e, lv } }) => { const { reglas } = await import(`./${id}-reglas.js`); self.postMessage({ k, j: reglas.piensa(e, lv) }); };

let obrero = null, n = 0; const esperan = new Map();
function contrata() {
  obrero = new Worker(new URL('./obrero.js', import.meta.url), { type: 'module' });
  obrero.onmessage = ({ data: { k, j } }) => { const x = esperan.get(k); esperan.delete(k); if (x) x.ok(j); };
  // Si no se puede (un navegador antiguo), se piensa aquí mismo
  obrero.onerror = () => { obrero = false; const l = [...esperan.values()]; esperan.clear(); for (const x of l) x.aqui(); };
}
// Las mismas reglas, pero piensa() devuelve una promesa
export const aparte = (reglas) => ({ ...reglas, piensa: (e, lv) => new Promise((ok, no) => {
  const aqui = () => { try { ok(reglas.piensa(e, lv)); } catch (x) { no(x); } };
  try { if (obrero === null) contrata(); } catch { obrero = false; }
  if (!obrero) { aqui(); return; }
  esperan.set(++n, { ok, aqui }); obrero.postMessage({ k: n, id: reglas.id, e, lv });
}) });
