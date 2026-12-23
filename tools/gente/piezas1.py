from ropa import *
from concurrent.futures import ProcessPoolExecutor
COLA=[]
def haz(*a,**k): COLA.append((a,k))
def hace(n,ruta,comp,V,tris,**k):
    p=mh(ruta); l=comps(p.f,len(p.v))[p.f[:,0]]; k.setdefault('fuera',.06 if ruta.startswith('clothes/') and 'shoes' not in ruta and 'fedora' not in ruta else 0); s=np.isin(l,comp) if comp is not None else np.ones(len(p.f),bool); r=pieza(p,s,V,tris,cambia=k.pop('cambia',None) or (cortina(n) if n in CORT else None),**k); r['src']=ruta; info(n,r); return n,r
c='clothes/'
# El flequillo de MakeHuman tapa un ojo: se recorta como una cortina que cae hacia la sien
CORT={'pelo_short03':44,'pelo_bob01':46,'pelo_bob02':46}
def cortina(n):
    def f(M):
        P=M['P']; a=np.degrees(np.arctan2(P[:,0],P[:,2]-.45)); y=P[:,1]; fr=(abs(a)<70)&(y<7.9)&(y>7.3); lado=1. if np.median(a[fr])>0 else -1.; s=lambda q:np.clip(q,0,1)**2*(3-2*np.clip(q,0,1)); b_=a*lado
        yf=np.where(b_>-8,8.13-.36*np.clip((b_+8)/50,0,1)**1.35,8.13-.12*np.clip((-b_-8)/40,0,1)); return recorta(M,np.where(abs(a)<100,np.maximum(y-yf,(abs(a)-(CORT[n]+7*s((7.7-y)/.6)))/55),1.))
    return f
haz('vaquero_f',c+'female_casualsuit01/female_casualsuit01',[1],VF,[1500,500,110])
haz('vaquero_m',c+'male_casualsuit04/male_casualsuit04',[1],VM,[1500,500,110])
haz('camiseta_f',c+'female_casualsuit01/female_casualsuit01',[0],VF,[1900,560,120])
haz('camiseta_m',c+'male_casualsuit06/male_casualsuit06',[0],VM,[2100,600,120])
haz('jersey_m',c+'male_casualsuit02/male_casualsuit02',[1],VM,[2000,620,130])
haz('camisa_m',c+'male_casualsuit03/male_casualsuit03',[0],VM,[2700,800,150])
haz('blusa_f',c+'female_elegantsuit01/female_elegantsuit01',[1],VF,[2800,800,150])
haz('falda_tubo',c+'female_elegantsuit01/female_elegantsuit01',[0],VF,[640,240,60])
SOBRE={'peto':(['camisa_m','camiseta_m'],.06),'chaqueta_m':(['camisa_m','camiseta_m'],.07)}
haz('chaqueta_m',c+'male_casualsuit05/male_casualsuit05',[1],VM,[2700,850,160])
haz('traje_chaq',c+'male_elegantsuit01/male_elegantsuit01',[1],VM,[4200,1100,190])
haz('traje_pant',c+'male_elegantsuit01/male_elegantsuit01',[0],VM,[1400,480,110])
haz('peto',c+'male_worksuit01/male_worksuit01',[2],VM,[3400,1000,190])
haz('remetida',c+'male_casualsuit01/male_casualsuit01',None,VM,[4600,1200,220])
haz('zapato',c+'shoes04/shoes04',[0,1],V0,[1500,360,60])
haz('calcetin',c+'shoes04/shoes04',[2,3],V0,[400,140,36])
haz('mocasin',c+'shoes03/shoes03',[5,11],V0,[1500,360,60])
haz('zapatilla',c+'shoes05/shoes05',[0,1],V0,[1500,360,60])
haz('fedora',c+'fedora01/fedora',None,V0,[1000,300,70])
for h,t in dict(short03=1900,short04=1000,bob01=3400,bob02=2100,long01=2600,ponytail01=3000,braid01=3200).items(): haz('pelo_'+h,f'hair/{h}/{h}',None,V0,[t,int(t*.32),110],tapar=False,fuera=.07 if h in('braid01','ponytail01') else 0)
haz('pelo_recogido','hair/ponytail01/ponytail01',list(range(38,48)),V0,[1300,420,90],tapar=False,fuera=.07) # la coleta sin coleta, para el moño
haz('ojos','eyes/low-poly/low-poly',None,V0,[172,60,12],tapar=False)
haz('cejas','eyebrows/eyebrow001/eyebrow001',None,V0,[192,60,0],tapar=False)
haz('pestanas','eyelashes/eyelashes02/eyelashes02',None,V0,[368,100,0],tapar=False)
if __name__=='__main__':
    with ProcessPoolExecutor(4) as e: R=dict(f.result() for f in [e.submit(hace,*a,**k) for a,k in COLA if a[0] not in SOBRE])
    for a,k in COLA:
        if a[0] in SOBRE: o,mn=SOBRE[a[0]]; R.update([hace(*a,cambia=lambda M:encima(M,[R[x] for x in o],mn),**k)])
    a,b=[np.array(R[k]['bb'],float) for k in('pelo_recogido','pelo_ponytail01')]; r=R['pelo_recogido']; r['uv']=(r['uv']*(a[2:]-a[:2])+a[:2]-b[:2])/(b[2:]-b[:2]); r['bb']=R['pelo_ponytail01']['bb'] # comparten lámina
    pickle.dump(R,open(SAL+'piezas1.pkl','wb')); print(sum(len(r['uv']) for r in R.values()))
