import pickle,gzip,struct,json,os,sys
import numpy as np
from ciclos import *
from huesos import rig, punto
class Caja:
    def __init__(s): s.b=[]; s.o=0
    def pon(s,a):
        a=np.round(np.asarray(a)).astype(int); assert abs(a).max()<32768; n,c=a.shape; out=[]
        for k in range(c):
            x=np.diff(a[:,k],prepend=0); x=(x+32768)%65536-32768; x=np.where(x>=0,x*2,-x*2-1)&65535; out+=[(x&255).astype('u1').tobytes(),(x>>8).astype('u1').tobytes()]
        d=b''.join(out); s.b.append(d); o=s.o; s.o+=len(d); return [o,n,c,'i16',1]
USA=[i for i,h in enumerate(HUESOS) if not(h.startswith('dedos') or h.startswith('pulgar'))]; COL=[i*3+k for i in USA for k in range(3)]+[84,85,86]
K_=Caja(); H=dict(huesos=HUESOS,padre=PADRE,usa=USA,pierna=PIERNA,tobillo=.097,anda={},quieta={})
AND={'normal':'Neutral','mayor':'Old','bolsillos':'HandsInPockets','cruzados':'ArmsFolded','atras':'ArmsBehindBack','baston':'WalkingStickRight','orgullosa':'Proud','corpulento':'Heavyset','garbosa':'GracefulArms','coqueta':'Strutting','caderas':'WiggleHips','movil':'OnPhoneRight','prisa':'Rushed','suelta':'SwingShoulders','barre':'Sweep','saluda':'Waving','ligera':'BouncyLeft','jarras':'Akimbo','pasitos':'FairySteps','zancadas':'BigSteps'}
MEZ={'mayor':.45,'corpulento':.7,'orgullosa':.7,'coqueta':.6,'caderas':.6,'charla_b':.7}
BRIO=[('Elated',.35),('BouncyLeft',.3),('Neutral',.35)]
def igual(r):
    # El mismo paso con las dos piernas: la media del ciclo y su espejo, medio ciclo después
    G=np.zeros_like(r['F']); signo=(-1.)**np.arange(len(G))[:,None]
    for i,h in enumerate(HUESOS):
        j=HUESOS.index(h[:-1]+'lr'[h[-1]=='l']) if h.endswith(('_l','_r')) else i
        G[:,i*3:i*3+3]=r['F'][:,j*3:j*3+3]*[1,-1,-1]
    G[:,84:87]=r['F'][:,84:87]*[-1,1,1]
    return dict(r,F=(r['F']+G*signo)/2)
def brio():
    # «Con brío». BouncyLeft da el bote, pero el actor solo bota con la pierna izquierda y parecía una cojera: se iguala, y Elated pone el braceo. La cadencia es la de BouncyLeft
    R=[(igual(anda(s)),w) for s,w in BRIO]
    return dict(F=sum(r['F']*w for r,w in R),L=sum(r['L']*w for r,w in R),t=R[1][0]['t'])
for n,s in AND.items():
    if not os.path.exists(B+s+'_FW.bvh'): print('falta',s); continue
    try: r=brio() if n=='ligera' else anda(s)
    except Exception as e: print('mal',s,repr(e)); continue
    if n=='normal': NOR=r
    if n in MEZ: w=MEZ[n]; r=dict(F=r['F']*w+NOR['F']*(1-w),t=r['t']*w+NOR['t']*(1-w),L=r['L']*w+NOR['L']*(1-w)) # imitaciones exageradas: se rebajan
    F=r['F'][:,COL]; A=np.concatenate([F.real,F.imag[1:]]); e=abs(A).max(0); e=np.maximum(e,1e-6); esc=[float(x) for x in (e/32000)]
    H['anda'][n]=dict(c=K_.pon((A/(e/32000)).T),e=[float(f'{x:.4g}') for x in esc],t=round(r['t'],3),L=round(r['L']/PIERNA,3))
P=pickle.load(open(SAL+'posturas.pkl','rb'))
for n in ('mayor','corpulento','orgullosa','charla_b'): P[n]=P[n]*MEZ[n]+P['neutra'].mean(0)*(1-MEZ[n])
for n,M in P.items(): H['quieta'][n]=dict(c=K_.pon(M[:,COL]*8000),e=1/8000,hz=7 if n.startswith('sentada') else 10,n=len(M))
A_=articula(b_['v']+.5*macro(0)+.5*macro(1))
def u(v): return (v/np.linalg.norm(v)).round(4).tolist()
H['ejes']={} # ejes sobre los que se cierra la mano (giro positivo = cerrar)
for l in 'lr':
    n=A_['palma_'+l]; a,b1=A_['dedos1_'+l]; c,d1=A_['pulgar_'+l]; f=b1-a; H['ejes'][l]=dict(dedos=u(np.cross(f,n)),pulgar=u(np.cross(d1-c,n)))
h=json.dumps(H,separators=(',',':')).encode(); raw=struct.pack('<I',len(h))+h+b''.join(K_.b); g=gzip.compress(raw,9,mtime=0); from rutas import AQUI; open(AQUI+'andares-crudo.bin','wb').write(g); print(len(h),len(raw),len(g)) # crudo: lo afina pisa.mjs, que es quien escribe gente/andares.bin
