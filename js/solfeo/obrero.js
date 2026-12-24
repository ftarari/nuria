// Lee y dibuja partituras fuera del hilo de la pantalla, para que la app no se pare mientras tanto. Todo ocurre en el aparato.
//   lector-1.bin   el lector de PDF: copyist (MIT o Apache-2.0), en WebAssembly. Cómo se hace: tools/lector/LEEME.md
//   verovio-1.bin  Verovio (LGPL-3.0), sin cambios: dibuja la partitura y dice cuándo suena cada nota
// Los dos van comprimidos y se descargan la primera vez que hacen falta (sw.js los guarda, por estar en musica/)
const DE = '../../musica/solfeo/';
const pide = async (f) => {
  const r = await fetch(new URL(DE + f, self.location.href));
  if (!r.ok) throw new Error('red');
  return r.body.pipeThrough(new DecompressionStream('gzip'));
};

let lector = null;
const elLector = () => lector || (lector = pide('lector-1.bin').then((s) => new Response(s).arrayBuffer()).then((b) => WebAssembly.instantiate(b, {})).then((m) => m.instance.exports).catch((e) => { lector = null; throw e; }));
async function leePdf(bytes) {
  const m = await elLector(), n = bytes.byteLength, p = m.pide(n);
  new Uint8Array(m.memory.buffer, p, n).set(new Uint8Array(bytes));
  let q;
  try { q = m.lee(p, n); } catch (e) { lector = null; throw new Error('roto'); } // se ha quedado a medias: la próxima vez, uno nuevo
  const l = new DataView(m.memory.buffer).getUint32(q, true);
  const r = JSON.parse(new TextDecoder().decode(new Uint8Array(m.memory.buffer, q + 4, l)));
  m.suelta(p, n); m.suelta(q, l + 4);
  if (r.no) return { no: r.no };
  const vozs = new Set(r.marks.map((x) => x.staff)).size || 1, cual = new Map(r.bars.map((b, i) => [b.bar, i + 1])); // hay partituras que empiezan a contar en 0
  return { xml: r.reading.musicxml, compases: r.reading.bars, huecos: r.reading.unread.map((u) => cual.get(String(u.bar)) || +u.bar), partes: r.reading.bars * vozs, sospechas: sospechas(r) };
}
// Compases (el primero es el 1) en los que el lector no avisa, pero puede haberse equivocado
function sospechas(r) {
  const de = r.bars.map((b) => new Set(b.staves.map((s) => s[0]))), todos = new Set(de.flatMap((s) => [...s])), sale = new Set(), tinta = {};
  // Trazos que no son de ninguna nota, a la vez en la mitad de los pentagramas o más: ahí falta algo
  for (const q of r.questions) if (q.kind === 'ink') (tinta[q.bar] ||= new Set()).add(q.staves.join());
  r.bars.forEach((b, i) => { if (tinta[b.bar] && tinta[b.bar].size >= Math.max(2, todos.size / 2)) sale.add(i + 1); });
  // Un renglón que esconde voces y solo enseña el sistema de dos pentagramas, cuando ese sistema también es de voces: pueden ser otras
  const doble = [...todos].filter((s) => s.includes('.')), sueltas = [...todos].filter((s) => !s.includes('.'));
  if (doble.length && sueltas.length) {
    const golpes = {}; for (const m of r.marks) if (doble.includes(m.staff)) { const k = `${m.bar}|${m.staff}|${Math.round(m.at[0])}`; golpes[k] = (golpes[k] || 0) + 1; }
    const l = Object.values(golpes), acordes = l.filter((n) => n > 1).length / Math.max(1, l.length); // un piano toca acordes; las voces, casi nunca
    if (acordes < 0.1) de.forEach((s, i) => { if (!sueltas.some((x) => s.has(x)) && [...s].some((x) => doble.includes(x))) sale.add(i + 1); });
  }
  return [...sale];
}

let dibujante = null;
const elDibujante = () => dibujante || (dibujante = pide('verovio-1.bin').then((s) => new Response(s).blob()).then((b) => new Promise((ok, mal) => {
  const u = URL.createObjectURL(new Blob([b], { type: 'text/javascript' }));
  importScripts(u); URL.revokeObjectURL(u);
  const V = self.verovio.module, listo = () => { try { ok(new self.verovio.toolkit()); } catch (e) { mal(e); } };
  if (V.calledRun) listo(); else V.onRuntimeInitialized = listo;
})).catch((e) => { dibujante = null; throw e; }));

// Pone la partitura en renglones del ancho de la pantalla, cada uno en su página, para dibujar solo los que se ven
const OPC = { breaks: 'auto', header: 'none', footer: 'none', adjustPageHeight: true, svgViewBox: true, pageHeight: 100, pageMarginLeft: 20, pageMarginRight: 20, pageMarginTop: 30, pageMarginBottom: 30, spacingSystem: 0, lyricSize: 5, lyricTopMinMargin: 3, spacingStaff: 8, mnumInterval: 1, justifyVertically: false, svgAdditionalAttribute: ['staff@n', 'verse@n'] };
let ahora = '';
async function pon({ clave, xml, ancho, escala, compases }) {
  const tk = await elDibujante();
  tk.resetOptions(); tk.setOptions({ ...OPC, scale: escala, pageWidth: Math.max(400, Math.round(ancho * 100 / escala)) });
  if (!tk.loadData(xml)) throw new Error('raro');
  ahora = clave;
  // En qué renglón está cada compás. El primero puede salir vacío, porque nada cabe en una página tan baja
  const donde = []; for (let k = 0, p; k < compases && (p = tk.getPageWithElement('c' + k)); k++) donde.push(p);
  return { paginas: tk.getPageCount(), donde };
}
async function tiempos() {
  const tk = await elDibujante(), t = tk.renderToTimemap({ includeMeasures: true }), notas = {};
  for (const e of t) for (const i of e.on || []) { const b = i.replace(/-rend\d+$/, ''); if (!(b in notas)) notas[b] = tk.getMIDIValuesForElement(b).pitch; }
  return { mapa: t.map((e) => ({ t: e.tstamp, q: e.qstamp, on: e.on, off: e.off, c: e.measureOn, v: e.tempo })), alturas: notas };
}
const HACE = {
  prepara: async ({ que }) => { await (que === 'pdf' ? elLector() : elDibujante()); return 1; },
  pdf: ({ bytes }) => leePdf(bytes),
  pon,
  tiempos,
  pagina: async ({ clave, n }) => { if (clave !== ahora) return null; return (await elDibujante()).renderToSVG(n); },
};
let cola = Promise.resolve(); // de una en una: Verovio solo tiene una partitura puesta
self.onmessage = ({ data }) => {
  const { id, que } = data;
  cola = cola.then(() => HACE[que](data.con || {})).then((r) => self.postMessage({ id, r }), (e) => self.postMessage({ id, mal: String((e && e.message) || e) }));
};
