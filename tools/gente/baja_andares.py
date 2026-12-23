# Trae de 100STYLE (1,4 GB) solo los movimientos que se usan, leyendo el zip de Zenodo por trozos
import os, concurrent.futures as cf
from rutas import FUENTES
from trozos_zip import abrir
URL = 'https://zenodo.org/api/records/8127870/files/100STYLE.zip/content'
S = '''Neutral Old HandsInPockets ArmsFolded ArmsBehindBack Heavyset Proud GracefulArms Strutting WalkingStickRight Waving WiggleHips OnPhoneRight Rushed Sweep Akimbo FairySteps ArmsBySide LookUp SwingShoulders BouncyLeft Elated BigSteps Monk Stiff'''.split()
def baja(s):
    z = abrir(URL, 1468515354); D = FUENTES + 'bvh/'; os.makedirs(D, exist_ok=True)
    for k in ('FW', 'ID'):
        f = f'{D}{s}_{k}.bvh'
        if not os.path.exists(f):
            try: d = z.read(f'100STYLE/{s}/{s}_{k}.bvh')
            except KeyError: continue
            open(f, 'wb').write(d)
    if s == 'Neutral':
        for n in ('Dataset_List.csv', 'Frame_Cuts.csv'): open(D + n, 'wb').write(z.read('100STYLE/' + n))
    return s
with cf.ThreadPoolExecutor(4) as e:
    for s in e.map(baja, S): print(s, flush=True)
