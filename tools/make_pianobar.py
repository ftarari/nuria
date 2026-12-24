#!/usr/bin/env python3
"""La música de la casa del piano bar: baja las doce piezas, las iguala a -17 LUFS y las deja en pianobar/*.mp3.

    python3 tools/make_pianobar.py CARPETA [id…]

CARPETA guarda los originales (no están en el repositorio). Hace falta ffmpeg. Las fichas que enseña la app están en js/piano/casa.js:
si se cambia una pieza, se cambia también allí, y con otro nombre de archivo, porque el aparato guarda para siempre la que ya tiene.
Todas tienen licencia para publicarse en la app: CC0 o CC BY 4.0 en la ficha de su propio autor o intérprete, y obra sin derechos
(Chopin, Satie) o del mismo que la toca."""
import os, re, subprocess, sys, urllib.parse, urllib.request
KM = 'KevinMacLeod_2019-04_Discography/Kevin MacLeod/'
PIEZAS = {  # id: archivo en archive.org
    'backbay': KM + 'Teh Jazzes/Kevin MacLeod - 01 - Backbay Lounge.mp3',
    'dreamer': KM + 'Mesmerize/Kevin MacLeod - 03 - Dreamer.mp3',
    'samba': KM + 'Teh Jazzes/Kevin MacLeod - 04 - Samba Isobel.mp3',
    'crinoline': KM + 'Teh Jazzes/Kevin MacLeod - 06 - Crinoline Dreams.mp3',
    'deuces': KM + 'Teh Jazzes/Kevin MacLeod - 08 - Deuces.mp3',
    'noel': KM + 'Teh Jazzes/Kevin MacLeod - 05 - Nouvelle Noel.mp3',
    'figleaf': KM + 'Royalty Free/Kevin MacLeod - 00 - Fig Leaf Rag.mp3',
    'osanpo': 'osanpo-rag/OsanpoRag.flac',
    'atardecer': 'KleineAbendimprovisationen2010/WolfDSchreiber-KleineAbendimprovisation-20101128.mp3',
    'nocturno': 'musopen-chopin/NocturneOp9No2.mp3',
    'vals': 'musopen-chopin/Waltz Op. 64 no. 2 in C sharp minor.mp3',
    'gnossienne': 'satie-gnossienne-gymnopedie/Satie Gnossienne 1.mp3',
}
NIVEL = -17

def baja(ruta, dest):
    if not os.path.exists(dest):
        with urllib.request.urlopen('https://archive.org/cors/' + urllib.parse.quote(ruta), timeout=300) as r, open(dest + '.parte', 'wb') as f: f.write(r.read())
        os.rename(dest + '.parte', dest)

def ff(*a): return subprocess.run(['ffmpeg', '-hide_banner', '-nostdin', '-y', *a], capture_output=True, text=True, check=True).stderr

def main():
    carpeta, ids = sys.argv[1], sys.argv[2:] or list(PIEZAS)
    sal = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'pianobar'); os.makedirs(sal, exist_ok=True); os.makedirs(carpeta, exist_ok=True)
    for i in ids:
        o = os.path.join(carpeta, i + os.path.splitext(PIEZAS[i])[1]); baja(PIEZAS[i], o)
        # Sin el silencio del principio ni el del final; a una frecuencia y un volumen iguales para todas, sin que recorte
        limpia = 'silenceremove=start_periods=1:start_threshold=-52dB:start_silence=0.15,areverse,silenceremove=start_periods=1:start_threshold=-56dB:start_silence=0.6,areverse,aresample=44100'
        t = os.path.join(carpeta, i + '.wav'); ff('-i', o, '-af', limpia, '-ac', '2', t)
        lufs = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', ff('-i', t, '-af', 'ebur128', '-f', 'null', '-'))[-1]); g = NIVEL - lufs
        d = os.path.join(sal, i + '.mp3')
        ff('-i', t, '-af', f'volume={g:.2f}dB,alimiter=limit=0.87:level=disabled:attack=4:release=80', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-q:a', '5', '-joint_stereo', '1', d); os.remove(t)
        s = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', d], capture_output=True, text=True).stdout)
        m = ff('-i', d, '-af', 'ebur128=peak=true', '-f', 'null', '-'); print(f'{i:11} {s:6.1f} s  {os.path.getsize(d) / 1e6:4.2f} MB  {os.path.getsize(d) * 8 / s / 1000:4.0f} kbps  antes {lufs} → {re.findall(r"I:\s+(-?[\d.]+) LUFS", m)[-1]} LUFS, pico {re.findall(r"Peak:\s+(-?[\d.]+)", m)[-1]}', flush=True)

if __name__ == '__main__': main()
