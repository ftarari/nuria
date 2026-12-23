// Prepara js/escenas/indice.js a partir de los dibujos de js/escenas/: la lista de escenas y, de cada diferencia, dónde
// se ve de verdad (se pinta la escena con y sin el cambio y se comparan los píxeles). Hay que repetirlo al tocar un dibujo.
//   npm i playwright-core  ·  CHROME=/usr/bin/google-chrome node tools/indice_escenas.mjs
import { createRequire } from 'node:module';
import { readFile, writeFile } from 'node:fs/promises';
const { chromium } = createRequire(process.cwd() + '/')('playwright-core');

const DIR = new URL('../js/escenas/', import.meta.url);
const FILES = ['guadalcanal', 'semanasanta', 'betis', 'pintura', 'cine', 'musica'];
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await b.newPage();
p.on('pageerror', (e) => { console.error(e); process.exitCode = 1; });
await p.route('http://escenas.test/**', async (r) => {
  const f = new URL(r.request().url()).pathname.slice(1);
  if (!f) return r.fulfill({ contentType: 'text/html', body: '<!doctype html>' });
  return r.fulfill({ contentType: 'text/javascript', body: await readFile(new URL(f, DIR), 'utf8') });
});
await p.goto('http://escenas.test/');
const work = async (file) => {
  const S = (await import(`/${file}.js`)).default, K = .5, out = [], bad = [];
  const ras = async (e, m) => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${e.W} ${e.H}" width="${e.W}" height="${e.H}">${e.draw((k, d) => (m && k in m ? m[k] : d))}</svg>`;
    const u = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })), im = new Image(); im.src = u; await im.decode();
    const c = new OffscreenCanvas(e.W * K, e.H * K), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
    return x.getImageData(0, 0, c.width, c.height).data;
  };
  for (const e of S) {
    const A = await ras(e, null), W = e.W * K, H = e.H * K, dif = [];
    for (const [k, v, nv, que] of e.dif) {
      const B = await ras(e, { [k]: v }), on = new Uint8Array(W * H), G = 7; let n = 0;
      for (let i = 0; i < on.length; i++) { const j = i * 4; if (Math.abs(A[j] - B[j]) + Math.abs(A[j + 1] - B[j + 1]) + Math.abs(A[j + 2] - B[j + 2]) > 40) { on[i] = 1; n++; } }
      if (n < 28) { bad.push(`${e.id}/${k}: casi no se ve (${n}), fuera`); continue; }
      // Grupos de píxeles cambiados que están juntos (a menos de G): cada uno, una caja
      let bs = [];
      for (let i = 0; i < on.length; i++) {
        if (on[i] !== 1) continue;
        const st = [i], q = [W, H, 0, 0]; on[i] = 2;
        while (st.length) { const t = st.pop(), x = t % W, y = (t - x) / W; q[0] = Math.min(q[0], x); q[1] = Math.min(q[1], y); q[2] = Math.max(q[2], x + 1); q[3] = Math.max(q[3], y + 1); for (let b = Math.max(0, y - G); b <= Math.min(H - 1, y + G); b++) for (let a = Math.max(0, x - G); a <= Math.min(W - 1, x + G); a++) if (on[b * W + a] === 1) { on[b * W + a] = 2; st.push(b * W + a); } }
        bs.push(q);
      }
      // Las que se tocan, juntas; y como mucho cuatro, juntando siempre las dos más cercanas
      const gap = (a, c) => Math.max(0, a[0] - c[2], c[0] - a[2]) + Math.max(0, a[1] - c[3], c[1] - a[3]);
      for (;;) { let m = null; bs.forEach((a, i) => bs.forEach((c, j) => { if (j > i) { const g = gap(a, c); if (!m || g < m[0]) m = [g, i, j]; } })); if (!m || (m[0] > 12 && bs.length <= 4)) break; const [, i, j] = m, a = bs[i], c = bs[j]; bs[i] = [Math.min(a[0], c[0]), Math.min(a[1], c[1]), Math.max(a[2], c[2]), Math.max(a[3], c[3])]; bs.splice(j, 1); }
      bs = bs.filter((q) => (q[2] - q[0]) * (q[3] - q[1]) > 6);
      dif.push([k, nv, que, bs.map((q) => q.map((t) => Math.round(t / K)))]);
    }
    out.push({ id: e.id, file, theme: e.theme, label: e.label, W: e.W, H: e.H, dif });
  }
  return { out, bad };
};
const res = await Promise.all(FILES.map(async (f) => { const q = await b.newPage(); await q.route('http://escenas.test/**', async (r) => { const n = new URL(r.request().url()).pathname.slice(1); return n ? r.fulfill({ contentType: 'text/javascript', body: await readFile(new URL(n, DIR), 'utf8') }) : r.fulfill({ contentType: 'text/html', body: '<!doctype html>' }); }); await q.goto('http://escenas.test/'); return q.evaluate(work, f); }));
await b.close();
const all = res.flatMap((r) => r.out);
res.flatMap((r) => r.bad).forEach((x) => console.log('!!', x));
await writeFile(new URL('indice.js', DIR), `// GENERADO por tools/indice_escenas.mjs: no editar a mano.\n// Escenas dibujadas y, de cada una, sus diferencias: [clave, dificultad 1-3, qué cambia, dónde ([x0, y0, x1, y1]…)]\nexport default [\n${all.map((e) => `  ${JSON.stringify(e)},`).join('\n')}\n];\n`);
for (const e of all) console.log(`${e.id}: ${e.dif.length} diferencias (${[1, 2, 3].map((n) => e.dif.filter((d) => d[1] === n).length).join(' / ')}: fáciles, medias y sutiles)`);
