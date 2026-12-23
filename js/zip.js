// Archivos .zip sin comprimir (las fotos y la música ya lo están), para la copia de seguridad con fotos y canciones.
// Se escriben y se leen por trozos: ni al guardar ni al recuperar hace falta tener el archivo entero en memoria.
const TABLA = new Uint32Array(256).map((_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
export function crc32(b) { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = TABLA[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }

// partes: [[nombre, Blob]…] → Blob del archivo
export async function haz(partes, avisa = () => {}) {
  const out = [], dir = [], d = new Date();
  const hora = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), dia = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  let pos = 0;
  for (const [i, [nombre, blob]] of partes.entries()) {
    const n = new TextEncoder().encode(nombre), crc = crc32(new Uint8Array(await blob.arrayBuffer()));
    const comun = (v, at) => { v.setUint16(at, 20, true); v.setUint16(at + 2, 0x800, true); v.setUint16(at + 4, 0, true); v.setUint16(at + 6, hora, true); v.setUint16(at + 8, dia, true); v.setUint32(at + 10, crc, true); v.setUint32(at + 14, blob.size, true); v.setUint32(at + 18, blob.size, true); v.setUint16(at + 22, n.length, true); };
    const a = new DataView(new ArrayBuffer(30)); a.setUint32(0, 0x04034B50, true); comun(a, 4);
    const c = new DataView(new ArrayBuffer(46)); c.setUint32(0, 0x02014B50, true); c.setUint16(4, 20, true); comun(c, 6); c.setUint32(42, pos, true);
    out.push(a.buffer, n, blob); dir.push(c.buffer, n); pos += 30 + n.length + blob.size;
    avisa(i + 1, partes.length);
  }
  const largo = dir.reduce((a, x) => a + (x.byteLength ?? x.length), 0), f = new DataView(new ArrayBuffer(22));
  if (pos + largo > 0xFFFFFFFE || partes.length > 0xFFFE) throw new Error('demasiado grande');
  f.setUint32(0, 0x06054B50, true); f.setUint16(8, partes.length, true); f.setUint16(10, partes.length, true); f.setUint32(12, largo, true); f.setUint32(16, pos, true);
  return new Blob([...out, ...dir, f.buffer], { type: 'application/zip' });
}
// Blob del archivo → Map de nombre a Blob. Falla si no es un .zip o si está cortado
export async function abre(blob) {
  const cola = Math.min(blob.size, 66000), v = new DataView(await blob.slice(blob.size - cola).arrayBuffer());
  let e = v.byteLength - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054B50) e--;
  if (e < 0) throw new Error('no es un zip');
  const n = v.getUint16(e + 10, true), largo = v.getUint32(e + 12, true), ini = v.getUint32(e + 16, true), out = new Map();
  if (ini + largo > blob.size) throw new Error('cortado');
  const d = new DataView(await blob.slice(ini, ini + largo).arrayBuffer());
  for (let i = 0, p = 0; i < n; i++) {
    if (d.getUint32(p, true) !== 0x02014B50) throw new Error('dañado');
    const modo = d.getUint16(p + 10, true), tam = d.getUint32(p + 20, true), nl = d.getUint16(p + 28, true), at = d.getUint32(p + 42, true);
    const nombre = new TextDecoder().decode(new Uint8Array(d.buffer, p + 46, nl)), cab = new DataView(await blob.slice(at, at + 30).arrayBuffer());
    if (cab.getUint32(0, true) !== 0x04034B50) throw new Error('dañado');
    const de = at + 30 + cab.getUint16(26, true) + cab.getUint16(28, true);
    let b = blob.slice(de, de + tam);
    // Por si se ha vuelto a comprimir en un ordenador
    if (modo === 8) b = await new Response(b.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob(); else if (modo !== 0) throw new Error('dañado');
    if (!nombre.endsWith('/')) out.set(nombre.replace(/^.*?(?=(?:mio\/|copia\.json$))/, ''), b);
    p += 46 + nl + d.getUint16(p + 30, true) + d.getUint16(p + 32, true);
  }
  return out;
}
