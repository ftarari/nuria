# Todo en un archivo: cabecera JSON + arrays (por planos y en diferencias) comprimidos con gzip
from formas import *
import gzip, struct
from rutas import GENTE, TEX
from texturas import uvpiel
class Caja:
    def __init__(s): s.h={}; s.b=[]; s.o=0
    def pon(s,a,t,dif=True):
        a=np.asarray(a); c=1 if a.ndim==1 else a.shape[1]; a=a.reshape(len(a),c); lim=dict(u8=(0,255),i8=(-128,127),u16=(0,65535),i16=(-32768,32767))[t]; r=np.round(a).astype(np.int64); assert r.size==0 or (r.min()>=lim[0] and r.max()<=lim[1]),(t,r.min(),r.max())
        w=8 if '8' in t else 16; out=[]
        for k in range(c):
            x=r[:,k]; 
            if dif: x=np.diff(x,prepend=0)
            x=x&((1<<w)-1)
            if dif: # zigzag
                m=np.where(x>=(1<<(w-1)),x-(1<<w),x); x=np.where(m>=0,m*2,-m*2-1)
            out+=[(x&255).astype('u1').tobytes()]+([(x>>8).astype('u1').tobytes()] if w==16 else [])
        d=b''.join(out); s.b.append(d); o=s.o; s.o+=len(d); return [o,len(r),c,t,1 if dif else 0]
def esc(a,q): m=float(abs(a).max()) or 1.; return m/q
K=Caja(); H={}
D=pickle.load(open(SAL+'formas.pkl','rb')); C=pickle.load(open(SAL+'cuerpo.pkl','rb'))
e=esc(D['base'],32767); H['huesos']=HUESOS; H['jaula']=dict(v=K.pon(D['base']/e,'i16'),e=e,t=K.pon(C['jaula'],'u16')); H['jun']=D['jun'].round(4).ravel().tolist()
H['cu']={}
for k,(d,j) in D['cu'].items():
    t='i16' if abs(d).max()>.6 else 'i8'; e=esc(d,32767 if t=='i16' else 127); H['cu'][k]=dict(v=K.pon(d/e,t),e=e,j=j.round(4).ravel().tolist())
H['ca']={}
for k,d in D['ca'].items(): i=np.where(abs(d).max(1)>.0025)[0]; e=esc(d,127); H['ca'][k]=dict(i=K.pon(i,'u16'),v=K.pon(d[i]/e,'i8'),e=e)
from ropa import cuatro
def orden(lods,n): # los vértices, por orden de uso
    m=-np.ones(n,int); k=0
    for x in lods:
        for i in x.ravel():
            if m[i]<0: m[i]=k; k+=1
    return m,k
H['cuerpo']={}
V=V0; yn=lambda y:y
for z in('cabeza','tronco','manos'):
    P=C['piezas'][z]; L=P['lod']
    if z=='tronco': # nunca se ve: del pecho a medio muslo
        W=W28[JB[P['c']]]; dom=W.argmax(1); y=V0[JB][P['c'],1]; tr=np.isin(dom,[0,1,2,3,6,13]) ; mus=np.isin(dom,[20,24]); nunca=(tr&(y<4.3))|(mus&(y>-2.2)); L=[x[~nunca[x].all(1)] for x in L]
    m,k=orden(L,len(P['c'])); inv=np.argsort(np.where(m<0,1<<30,m))[:k]; c=P['c'][inv]; i,w=cuatro(W28[JB[c]]); uv=uvpiel(P['uv'][inv],z)
    H['cuerpo'][z]=dict(c=K.pon(c,'u16'),uv=K.pon(uv*65535,'u16'),si=K.pon(i,'u8'),sw=K.pon(w,'u8'),lod=[K.pon(m[x].ravel(),'u16') for x in L])
H['p']={}
BRAZO=W28[JB][:,[i for i,h in enumerate(H['huesos']) if any(q in h for q in('arm','hand','dedos','pulgar'))]].sum(1)>.4
def mete(n,r,extra):
    m,k=orden(r['lod'],len(r['uv'])); inv=np.argsort(np.where(m<0,1<<30,m))[:k]; ti='i16' if abs(r['of']).max()>1.2 else 'i8'; e=esc(r['of'],32767 if ti=='i16' else 127); uv=r['uv'][inv].copy(); uv[:,1]=1-uv[:,1]; q=extra.pop('cua',None)
    if q is not None: s=.5; uv=uv*s*.998+.0005+np.array([(q%2)*s,(q//2)*s])
    we=m[r['weld'][inv]]; prim={}; g=r['weld'][inv]; we=np.array([prim.setdefault(x,i) for i,x in enumerate(g)])
    # metros por unidad de textura, para que los dibujos de la tela salgan a su tamaño
    p=r['pos']; t0=r['lod'][0]; a=.5*np.linalg.norm(np.cross(p[t0[:,1]]-p[t0[:,0]],p[t0[:,2]]-p[t0[:,0]]),axis=1).sum()*.01; U=r['uv']; du,dv=U[t0[:,1]]-U[t0[:,0]],U[t0[:,2]]-U[t0[:,0]]; J=[]
    e1,e2=p[t0[:,1]]-p[t0[:,0]],p[t0[:,2]]-p[t0[:,0]]; det=du[:,0]*dv[:,1]-du[:,1]*dv[:,0]; ok=abs(det)>1e-7; Tu=(e1*dv[:,[1]]-e2*du[:,[1]])[ok]/det[ok,None]; Tv=(e2*du[:,[0]]-e1*dv[:,[0]])[ok]/det[ok,None]; mu,mv=np.median(np.linalg.norm(Tu,axis=1))*.1,np.median(np.linalg.norm(Tv,axis=1))*.1
    H['p'][n]=dict(t=K.pon(r['t'][inv],'u16'),bc=K.pon(np.clip(r['bc'][inv],0,1)*255,'u8'),of=K.pon(r['of'][inv]/e,ti),e=e,uv=K.pon(np.clip(uv,0,1)*65535,'u16'),si=K.pon(r['sw'][0][inv],'u8'),sw=K.pon(r['sw'][1][inv],'u8'),we=K.pon(we,'u16'),lod=[K.pon(m[x].ravel(),'u16') for x in r['lod']],m=[round(float(mu),3),round(float(mv),3)],**extra)
    if 'al' in r: H['p'][n]['al']=K.pon(np.clip(r['al'][inv],0,1)*255,'u8')
    if 'tapa' in r and extra.get('falda'): r['tapa']=r['tapa']&~BRAZO # una falda no esconde la manga ni la mano que caen a su lado
    if 'tapa' in r and ((extra.get('falda') and extra.get('orden',0)>=5) or n in('botin','bota_alta','campera','chaquetilla')): # un abrigo o una bota tapan también los puntos sueltos que se les escapan
        q,T=r['tapa'].astype(bool).copy(),C['jaula']
        k=1 if n=='chaquetilla' else 2
        for v in(True,)*k+(False,)*k: w=q[T]==v; u=q.copy(); u[T[w.any(1)].ravel()]=v; q=u
        r['tapa']=(r['tapa'].astype(bool)|q)&~(BRAZO&~r['tapa'].astype(bool))
        if extra.get('zap'): H['p'][n]['cana']=round(float(np.percentile(p[:,1],99))-{'botin':.55,'bota_alta':.7,'campera':.95}[n],2) # por debajo de aquí, el pantalón no se dibuja
    if n in('abrigo','gabardina','punto_largo'): r['tapa']=r['tapa'].astype(bool)|(R['blazer']['tapa'].astype(bool)&BRAZO) # las mangas, como las de la americana de la que salen
    if n in('abrigo','gabardina','punto_largo','blazer','torera','plumas'): # sin puntos sueltos en el codo, que al doblarlo dejan ver la manga de dentro
        q,T=r['tapa'].astype(bool).copy(),C['jaula']
        for v in(True,True,False,False): w=q[T]==v; u=q.copy(); u[T[w.any(1)].ravel()]=v; q=u
        r['tapa']=r['tapa'].astype(bool)|(q&BRAZO)
    if 'tapa' in r: b_=np.packbits(r['tapa'],bitorder='little'); H['p'][n]['tapa']=K.pon(b_,'u8',False)
R=pickle.load(open(SAL+'piezas1.pkl','rb'))
for f in ('piezas2.pkl','piezas3.pkl','peinados.pkl','piezas4.pkl','piezas5.pkl','adornos.pkl'):
    if os.path.exists(SAL+f): R.update(pickle.load(open(SAL+f,'rb')))
CUA={'zapato':0,'mocasin':1,'zapatilla':2,'fedora':3}
for n,r in R.items():
    x=dict(tex=n,tipo=1)
    if n in CUA: x.update(tex='calzado',cua=CUA[n])
    elif n.startswith('pelo_'): x['tipo']=2; x['tex']='pelo_ponytail01' if n=='pelo_recogido' else n
    elif n=='ojos': x.update(tex='ojos',tipo=3); r['uv']=r['uv']*(r['bb'][2:]-np.array(r['bb'][:2]))+r['bb'][:2] if not isinstance(r['bb'],list) else r['uv']*(np.array(r['bb'][2:])-np.array(r['bb'][:2]))+np.array(r['bb'][:2])
    elif n in('cejas','pestanas'): x.update(tex='varios',tipo=2 if n=='pestanas' else 4); r['uv']=r['uv']*(np.array(r['bb'][2:])-np.array(r['bb'][:2]))+np.array(r['bb'][:2])
    elif n=='calcetin': x['tex']=''
    # qué va encima de qué: calcetín, pantalón o falda, calzado, camisa, jersey, abrigo
    x['orden']={'calcetin':0,'vaquero_f':1,'vaquero_m':1,'traje_pant':1,'zapato':2,'mocasin':2,'zapatilla':2,'camiseta_f':3,'camiseta_m':3,'camisa_m':3,'blusa_f':3,'remetida':3,'peto':4,'jersey_m':4,'chaqueta_m':5,'traje_chaq':5,'blusa_corta':3,'falda_midi':4,'falda_corta':4,'falda_larga':4,'falda_tubo':4,'chaleco':5,'rebeca':6,'delantal':7}.get(n,9 if n in('fedora','gorra','boina') else 8)
    if n=='traje_pant': x['suelto']=1 # el bajo cae por fuera del zapato
    if n in('camiseta_f',): x['gira']=1 # la tela va cruzada en su lámina
    if n in('pelo_long01','pelo_bob02','pelo_braid01','pelo_ponytail01'): x['sobre']=1 # el pelo suelto cae por fuera de la ropa gruesa
    x.update(r.get('x',{})); mete(n,r,x)
h=json.dumps(H,separators=(',',':')).encode(); raw=struct.pack('<I',len(h))+h+b''.join(K.b); g=gzip.compress(raw,9,mtime=0); open(GENTE+'cuerpos.bin','wb').write(g); print('cabecera',len(h),'bruto',len(raw),'gzip',len(g))
import shutil
usadas={x['tex'] for x in H['p'].values() if x.get('tex')}|{'mascaras','varios','calzado'}|{f'piel{i}' for i in range(6)}
for f in glob.glob(TEX+'*.webp'):
    if os.path.basename(f)[:-5] in usadas: shutil.copy(f,GENTE)
print('texturas',sum(os.path.getsize(f) for f in glob.glob(GENTE+'*.webp')))
