"""Recorta las escenas de los cines del pueblo y escribe pelis/*.mp4 y pelis/*.jpg. Qué es cada una está en js/temas/cartelera.js.

    python3 tools/make_pelis.py CARPETA_PELIS CARPETA_MUSICA [id…]
En CARPETA_PELIS va cada película entera, y en CARPETA_MUSICA el piano que la acompaña (<id>.mp3); de archive.org las dos:
https://archive.org/details/ELEMENTO. Las películas son de dominio público en Estados Unidos (hasta 1930) y en España.
Las bandas sonoras que llevan esas copias no se usan: pueden tener derechos. Los rótulos en inglés se saltan.
"""
import os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ALTO, FPS, CRF = 360, 20, 31
GRIS = 'format=gray'
# id: (archivo, tramos [desde, hasta] en segundos, color, fotograma del cartel (segundo del recorte), elemento de la película, piano, elemento del piano)
TABLA = {
    'luna': ('luna', [(322, 424)], GRIS, 58, 'a-trip-to-the-moon-le-voyage-dans-la-lune-1902', 'Gran vals brillante, op. 18', 'musopen-chopin'),
    'hotel': ('hotel2', [(24.5, 95.5), (231, 272)], GRIS, 74, 'silent-the-electric-hotel', 'Vals op. 70 n.º 1', 'musopen-chopin'),
    'rana': ('rana', [(8, 108)], 'null', 32.6, 'LaGrenouille', 'Vals del minuto, op. 64 n.º 1', 'musopen-chopin'),
    'sherlock': ('sherlock', [(1205, 1305)], GRIS, 40, 'sherlockjr1924_201909', 'Maple Leaf Rag', 'MapleLeafRag'),
    'mosca': ('mosca1', [(100, 213)], GRIS, 80, 'safety-last-1923-silent-film-noir-comedy-short', 'Vals op. 34 n.º 3', 'musopen-chopin'),
    'general': ('general', [(1306, 1410)], 'null', 50, 'The_General_Buster_Keaton', 'Tarantela, op. 43', 'musopen-chopin'),
    'sangre': ('sangre', [(71.2, 75.7), (972, 1080)], GRIS, 89, 'BloodAndSand1922', 'Vals op. 64 n.º 2', 'musopen-chopin'),
    'vapor': ('vapor', [(3432, 3556)], GRIS, 60, 'STEAMBOATBILLJR.1928BusterKeaton', 'Fantasía-Impromptu op. 66', 'musopen-chopin'),
    'fantasma': ('fantasma', [(256, 284), (1697, 1750.1), (1757.7, 1806)], GRIS, 61, 'ThePhantomoftheOpera', 'Preludio op. 28 n.º 24', 'musopen-chopin'),
}


def hacer(arg):
    pelis, musica, nom = arg
    f, tramos, col, foto = TABLA[nom][:4]
    dura = sum(b - a for a, b in tramos)
    v = f"scale=-2:{ALTO}:flags=lanczos,crop='min(iw,480)':{ALTO},setsar=1,hqdn3d=3:2:6:5,{col},fps={FPS},format=yuv420p"
    ent, n = [], len(tramos)
    for a, b in tramos: ent += ['-ss', str(a), '-t', str(b - a), '-i', os.path.join(pelis, f + '.mp4')]
    g = ';'.join(f'[{i}:v]{v},setpts=PTS-STARTPTS[v{i}]' for i in range(n)) + ';' + ''.join(f'[v{i}]' for i in range(n))
    g += f'concat=n={n}:v=1,fade=t=in:d=0.6,fade=t=out:st={dura - 1.2}:d=1.2[v];[{n}:a]aloop=loop=1:size=2e9,atrim=0:{dura},loudnorm=I=-19:TP=-2,aresample=32000,afade=t=in:d=0.3,afade=t=out:st={dura - 3}:d=3[a]'
    sale = os.path.join(ROOT, 'pelis', nom)
    subprocess.run(['nice', 'ffmpeg', '-v', 'error', '-y', *ent, '-i', os.path.join(musica, nom + '.mp3'), '-filter_complex', g, '-map', '[v]', '-map', '[a]', '-map_metadata', '-1',
                    '-c:v', 'libx264', '-preset', 'slow', '-profile:v', 'main', '-level', '3.0', '-crf', str(CRF), '-g', '100', '-threads', '2', '-c:a', 'aac', '-b:a', '56k', '-ac', '1', '-movflags', '+faststart', sale + '.mp4'], check=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(foto), '-i', sale + '.mp4', '-frames:v', '1', '-vf', 'scale=400:-2', '-q:v', '5', sale + '.jpg'], check=True)
    return f'{nom:10s} {dura:5.0f} s {os.path.getsize(sale + ".mp4") / 1e6:4.1f} MB, foto {os.path.getsize(sale + ".jpg") / 1024:3.0f} KB'


if __name__ == '__main__':
    os.makedirs(os.path.join(ROOT, 'pelis'), exist_ok=True)
    with ThreadPoolExecutor(2) as ex:
        for s in ex.map(hacer, [(sys.argv[1], sys.argv[2], k) for k in TABLA if not sys.argv[3:] or k in sys.argv[3:]]): print(s, flush=True)
