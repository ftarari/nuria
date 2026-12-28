// Música tranquila de fondo, por toda la app. Empieza con el primer toque y se calla sola en el pueblo, en «Mi voz en el
// coro», en los juegos de música y cuando suenan las canciones propias; al acabar eso, sigue por donde iba.
// Cada pieza (musica/<id>.bin, unos 2 MB) se descarga cuando le toca y se queda guardada en el móvil (sw.js). Dentro lleva mp3
// de 12 segundos, y solo se descomprimen dos o tres a la vez: así ocupa unos 15 MB de memoria y no 80.
import { get, set, settings } from './store.js';
import { PIEZAS, TROZO, MARGEN } from './musica-lista.js';
import { altavoz, enciende, ocupa } from './altavoz.js';

export const VOLUMENES = [[0, 'Baja', .25], [1, 'Normal', .45], [2, 'Alta', .8]]; // [id, nombre, por cuánto se multiplica]
const DESCANSO = 9;        // segundos entre pieza y pieza
const ESPERA = 1200;       // milisegundos desde que se puede hasta que empieza: que no salte al pasar de una pantalla a otra
const ANTES = 40;          // con cuántos segundos de adelanto se pide la pieza siguiente

const motivos = new Set(); // por qué está callada: 'juego', 'pueblo', 'coro'
let pieza = null, luego = null, pos = 0;  // la que suena, la siguiente (promesa) y por qué segundo va cuando está parada
let t0 = 0, vez = 0, suena = false;       // hora del altavoz en que cae el segundo 0; cambia con cada arranque o parada
let sale = null, baja = null, vivos = new Map(), reloj = 0, cuenta = 0, tocado = false, falla = 0;
const oyentes = new Set();
const avisa = () => { for (const f of oyentes) f(); };

const quiere = () => { const s = settings(); return s.sound !== false && s.musica && tocado && !motivos.size && !document.hidden; };
const volumen = () => (VOLUMENES[settings().musicaVol] || VOLUMENES[1])[2];

// ---------- Qué pieza toca y de dónde sale ----------
const dir = (id) => `musica/${id}.bin`;
async function guardadas() {
  try { const c = await caches.open('nuria-musica'), l = await Promise.all(PIEZAS.map(async ([id]) => (await c.match(dir(id))) && id)); return l.filter(Boolean); } catch (e) { return []; }
}
// Sin conexión, con ahorro de datos o con los datos del móvil, se toca lo que ya esté guardado, si lo hay
async function elige() {
  const red = navigator.connection || {}, g = await guardadas(), solo = !navigator.onLine || red.saveData || (red.type === 'cellular' && g.length > 1);
  const vale = solo ? g : PIEZAS.map(([id]) => id), ant = get('musicaUltima', null);
  if (!vale.length) return null;
  let quedan = get('musicaQuedan', null); // las que faltan por sonar en esta vuelta. La primera de todas es siempre la primera de la lista
  if (!Array.isArray(quedan)) quedan = [PIEZAS[0][0], ...baraja(PIEZAS.slice(1).map(([id]) => id))];
  let id = quedan.find((x) => vale.includes(x) && x !== ant);
  if (!id) { quedan = baraja(PIEZAS.map(([x]) => x)); id = quedan.find((x) => vale.includes(x) && x !== ant) || vale[0]; }
  set('musicaQuedan', quedan.filter((x) => x !== id)); set('musicaUltima', id);
  return id;
}
function baraja(l) { const a = l.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
async function trae() {
  const ant = get('musicaUltima', null), id = await elige(); if (!id) return null;
  let r = null; try { r = await fetch(dir(id)); } catch (e) { /* sin conexión */ }
  if (r && r.ok) return abre(id, await r.arrayBuffer());
  // No se ha podido: otra de las que ya hay, y mejor que no sea la que acaba de sonar
  const l = baraja((await guardadas()).filter((x) => x !== id)), g = l.find((x) => x !== ant) || l[0]; if (!g) return null;
  set('musicaUltima', g); return abre(g, await (await fetch(dir(g))).arrayBuffer());
}
// Cabecera de 16 bytes, número de trozos, lo que ocupa cada uno y los mp3 seguidos (lo escribe tools/musica/piezas.py)
function abre(id, b) {
  const v = new DataView(b), n = v.getUint32(16, true), trozos = []; let p = 20 + n * 4;
  for (let i = 0; i < n; i++) { const l = v.getUint32(20 + i * 4, true); trozos.push([p, l]); p += l; }
  const [, titulo, autor, dura] = PIEZAS.find((x) => x[0] === id);
  return { id, titulo, autor, dura, b, trozos };
}

// ---------- Sonar ----------
function prepara(ac) {
  if (sale) return;
  sale = ac.createGain(); sale.gain.value = 0; baja = ac.createGain(); sale.connect(baja); baja.connect(ac.destination);
}
async function arranca() {
  cuenta = 0; if (suena || !quiere()) return;
  const yo = ++vez, ac = enciende(); if (!ac) return;
  suena = true; ocupa('musica', true); prepara(ac);
  if (!pieza) {
    const q = (luego = luego || trae()), p = await q.catch(() => null);
    if (luego === q) luego = null;
    if (!pieza) { pieza = p; pos = 0; }
  }
  const j = Math.floor(pos / TROZO), b = pieza && await descomprime(j).catch(() => null);
  if (yo !== vez) return;
  if (!b) { pieza = null; para(); if (++falla < 4) espera(45000 * falla); return; }
  falla = 0; t0 = ac.currentTime + .2 + (j || pos ? 0 : MARGEN) - pos;
  sube(pos ? 1.5 : .4); programa(j, b);
  reloj = setInterval(sigue, 1000); sigue(); avisa(); anuncia();
}
function espera(ms) { clearTimeout(cuenta); cuenta = setTimeout(arranca, ms); }
function sube(seg) { const g = sale.gain, t = altavoz().currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(volumen(), t + .25 + seg); }
function sigue() {
  const ac = altavoz(), p = ac.currentTime - t0;
  if (p > pieza.dura + .5) { otraPieza(DESCANSO); return; }
  const k = Math.max(0, Math.floor(p / TROZO));
  for (const j of [k, k + 1]) if (j < pieza.trozos.length && !vivos.has(j)) programa(j);
  if (p > pieza.dura - ANTES && !luego) { luego = trae(); luego.catch(() => {}); }
}
function descomprime(j) {
  const [a, l] = pieza.trozos[j];
  return new Promise((si, no) => { const q = altavoz().decodeAudioData(pieza.b.slice(a, a + l), si, no); if (q && q.catch) q.catch(no); });
}
async function programa(j, b) {
  const yo = vez, ac = altavoz(), v = { s: null }; vivos.set(j, v);
  if (!b) try { b = await descomprime(j); } catch (e) { if (yo === vez) { if (++falla < 4) otraPieza(2); else { pieza = null; para(); } } return; }
  if (yo !== vez) return;
  const t = t0 + j * TROZO - MARGEN, fin = t + TROZO, ya = Math.max(t, ac.currentTime + .02);
  if (ya >= fin) return; // ha llegado tarde: ya va por el siguiente
  // Los trozos se pisan durante dos márgenes y ahí llevan lo mismo: uno sube lo que el otro baja y la unión no se nota
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.connect(g); g.connect(sale); v.s = s;
  g.gain.setValueAtTime(0, ya); g.gain.linearRampToValueAtTime(1, ya + (ya > t ? .05 : 2 * MARGEN));
  g.gain.setValueAtTime(1, fin); g.gain.linearRampToValueAtTime(0, fin + 2 * MARGEN);
  s.start(ya, ya - t); s.stop(fin + 2 * MARGEN);
  s.onended = () => { g.disconnect(); v.s = null; };
}
function corta(seg) {
  const ac = altavoz(), t = ac.currentTime, g = sale.gain, l = [...vivos.values()].map((v) => v.s).filter(Boolean);
  g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + seg);
  for (const s of l) try { s.stop(t + seg + .02); } catch (e) { /* ya parado */ }
  vivos = new Map(); clearInterval(reloj);
}
function para(seg = .6) {
  clearTimeout(cuenta); cuenta = 0; ocupa('musica', false);
  if (!suena) return;
  vez++; suena = false;
  if (pieza && vivos.size) { pos = Math.max(0, Math.min(pieza.dura - 1, altavoz().currentTime - t0 - .5)); corta(seg); }
  avisa();
}
// Pasa a la siguiente, con un rato de silencio en medio
async function otraPieza(descanso) {
  const yo = ++vez, q = (luego = luego || trae()); clearInterval(reloj); vivos = new Map(); pieza = null; pos = 0; suena = true; avisa();
  const p = await q.catch(() => null);
  if (yo !== vez) return; // se ha callado mientras tanto: la siguiente espera en «luego»
  luego = null; suena = false; pieza = p; avisa();
  if (p) espera(descanso * 1000); else ocupa('musica', false);
}
function revisa() {
  if (!quiere()) para(document.hidden ? .15 : .6);
  else if (!suena) espera(ESPERA);
}

// ---------- Desde fuera ----------
// Callarla por algo ('juego', 'pueblo', 'coro') o dejar de hacerlo
export function calla(motivo, si) { if (si === motivos.has(motivo)) return; if (si) motivos.add(motivo); else motivos.delete(motivo); revisa(); }
// Después de cambiar un ajuste
export function ajusta() { falla = 0; if (suena && quiere() && sale && pieza) sube(.3); revisa(); }
export function otra() { if (!pieza) { revisa(); return; } if (suena) corta(.6); clearTimeout(cuenta); cuenta = 0; otraPieza(.8); }
// Baja un poco mientras suena un efecto
export function agacha(seg) {
  if (!suena || !baja) return; const g = baja.gain, t = altavoz().currentTime;
  g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(.6, t + .05); g.setValueAtTime(.6, t + .05 + seg * .4); g.linearRampToValueAtTime(1, t + .05 + seg);
}
export const queSuena = () => ({ suena: suena && !!pieza, pieza, motivo: motivos.size ? [...motivos][0] : null, sinRed: falla > 0 });
// f se llama cuando cambia algo. Devuelve cómo dejar de avisar
export function alCambiar(f) { oyentes.add(f); return () => oyentes.delete(f); }
// La primera vez que suena se dice dónde se quita, pero no en mitad de un juego: ahí espera a que se salga. El aviso tarda un
// momento en salir, y si para entonces ya no suena (se ha entrado en el pueblo o en la Sala de música) se deja para cuando vuelva a sonar
let di = null, porDecir = 0, alSalir = false;
const sinAviso = () => /^#(juego|mision|libre|duelo|pueblo)/.test(location.hash);
function anuncia() {
  if (!di || porDecir || !suena || get('musicaDicho', 0)) return;
  if (sinAviso()) { if (!alSalir) { alSalir = true; addEventListener('hashchange', () => { alSalir = false; anuncia(); }, { once: true }); } return; }
  porDecir = setTimeout(() => {
    porDecir = 0; if (!suena || get('musicaDicho', 0)) return; // o ya ha dado con el altavoz por su cuenta
    if (sinAviso()) { anuncia(); return; }
    set('musicaDicho', 1); di('Suena una música tranquila de fondo. Se quita cuando quieras con el botón del altavoz.', 6000);
  }, 900);
}
export function empieza(toast) {
  di = toast;
  const toque = () => { tocado = true; if (!suena && !cuenta && falla < 4 && quiere()) revisa(); else if (suena && altavoz() && altavoz().state !== 'running') enciende(); };
  for (const ev of ['pointerup', 'click', 'keydown']) document.addEventListener(ev, toque, true);
  document.addEventListener('visibilitychange', revisa);
  addEventListener('online', () => { falla = 0; if (tocado) revisa(); });
}
export const dbg = { get estado() { return { suena, pos: suena && pieza ? altavoz().currentTime - t0 : pos, vivos: [...vivos.keys()], motivos: [...motivos], id: pieza && pieza.id, siguiente: !!luego }; }, salta(s) { t0 = altavoz().currentTime - s; vez++; for (const v of vivos.values()) if (v.s) v.s.stop(); vivos = new Map(); sigue(); }, get nodo() { return baja; } };
