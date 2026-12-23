from ropa import *
from PIL import Image, ImageFilter
from scipy import ndimage as nd
from rutas import TEX as OUT
def img(p,m='RGB'): return Image.open(p).convert(m)
# --- piel: seis láminas de 1024 (cabeza a la izquierda; tronco, manos y ojos a la derecha)
CAB=(.638,.147,.998,.820); TRO=(.006,.136,.755,.977); MAN=(.359,.009,.766,.199) # u0,v0,u1,v1
HC=(0,0,640,1024); HT=(644,0,1024,430); HM=(644,434,1024,614) # destino en píxeles (x0,y0,x1,y1)
def uvpiel(uv,z,nuevo=True): # del plano de MakeHuman a la lámina (v hacia abajo, 0..1)
    s,h={'cabeza':(CAB,HC),'tronco':(TRO,HT),'manos':(MAN,HM)}[z]; u=(uv[:,0]-s[0])/(s[2]-s[0]); v=(s[3]-uv[:,1])/(s[3]-s[1]); q=np.stack([(h[0]+u*(h[2]-h[0])),(h[1]+v*(h[3]-h[1]))],1); return (cara(q) if z=='cabeza' and nuevo else q)/1024
_X=lambda a,b,x:np.interp(x,a,b)
# la cara ocupa poco en el plano de MakeHuman: se le da el doble de sitio y se encoge el cuero cabelludo
def cara(u): # px dentro de HC, del reparto igual al nuevo
    return np.stack([_X([0,270,320,540,580,640],[0,128,200,560,600,640],u[:,0]),_X([0,300,350,674,724,1024],[0,150,220,804,874,1024],u[:,1])],1)
def raster(uv,tri,val,W,H): # pinta valores por vértice en el plano (uv en píxeles)
    out=np.zeros((H,W,val.shape[1])); hay=np.zeros((H,W),bool)
    for t in tri:
        p=uv[t]; x0,y0=np.floor(p.min(0)).astype(int); x1,y1=np.ceil(p.max(0)).astype(int); x0=max(x0,0);y0=max(y0,0);x1=min(x1,W-1);y1=min(y1,H-1)
        if x1<x0 or y1<y0: continue
        X,Y=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5); a,b_,c=p; d=(b_[1]-c[1])*(a[0]-c[0])+(c[0]-b_[0])*(a[1]-c[1])
        if abs(d)<1e-9: continue
        l0=((b_[1]-c[1])*(X-c[0])+(c[0]-b_[0])*(Y-c[1]))/d; l1=((c[1]-a[1])*(X-c[0])+(a[0]-c[0])*(Y-c[1]))/d; l2=1-l0-l1; m=(l0>=-.02)&(l1>=-.02)&(l2>=-.02)
        q=l0[...,None]*val[t[0]]+l1[...,None]*val[t[1]]+l2[...,None]*val[t[2]]; out[y0:y1+1,x0:x1+1][m]=q[m]; hay[y0:y1+1,x0:x1+1]|=m
    return out,hay
def rellena(a,m): # lleva el color de las islas hacia fuera
    i=nd.distance_transform_edt(~m,return_distances=False,return_indices=True); r=a[i[0],i[1]]; s=np.stack([nd.gaussian_filter(r[...,k].astype(float),9) for k in range(r.shape[2])],2) if r.ndim==3 else nd.gaussian_filter(r.astype(float),9); d=nd.distance_transform_edt(~m); w=np.clip((d-6)/14,0,1); w=w[...,None] if r.ndim==3 else w; return r*(1-w)+s*w
def isla(z):
    P=C['piezas'][z]; return uvpiel(P['uv'],z)*1024,P['lod'][0],P['c']
def pieles():
    M=np.zeros((1024,1024),bool); X=np.zeros((1024,1024,3))
    for z in('cabeza','tronco','manos'): uv,t,c=isla(z); o,h=raster(uv,t,V0[JB][c],1024,1024); X[h]=o[h]; M|=h
    # máscaras de la cara: barba, labios, cuero cabelludo, colorete
    H=V0.copy(); lab=[target('mouth/mouth-upperlip-volume-incr'),target('mouth/mouth-lowerlip-volume-incr')]; q=np.linalg.norm(lab[0]+lab[1],axis=1); q/=q.max()
    uv,t,c=isla('cabeza'); L,h=raster(uv,t,q[JB][c][:,None],1024,1024); x,y,z=X[...,0],X[...,1],X[...,2]
    np.save(OUT+'pos.npy',X.astype('f4')); return M,X
if __name__=='__main__':
    M,X=pieles(); uv,t,c=isla('cabeza'); o,h=raster(uv,t,np.stack([C['piezas']['cabeza']['uv'][:,0],1-C['piezas']['cabeza']['uv'][:,1]],1),1024,1024); i_=nd.distance_transform_edt(~h,return_distances=False,return_indices=True); ORI=o[i_[0],i_[1]]; print(X[M].min(0),X[M].max(0)); ref=np.array([228,190,169.])
    ojos=['brown','brownlight','green','bluegreen','blue','grey']; O=[]
    for o in ojos: O.append(np.array(img(MHD+f'eyes/materials/{o}_eye.png').crop((0,0,1024,1024) if Image.open(MHD+f'eyes/materials/{o}_eye.png').width==1024 else (0,0)+Image.open(MHD+f'eyes/materials/{o}_eye.png').size).resize((126,126),Image.LANCZOS)))
    for k in(0,1): o=O[k].astype(float); sa=np.clip((o.max(2)-o.min(2)-26)/40,0,1)[...,None]; lu=o@np.array([.3,.59,.11]); O[k]=np.clip(o*(1-sa)+sa*(lu[...,None]*np.array([1.5,1.02,.62])*(1.25 if k==0 else 1.)+6),0,255)
    yy,xx=np.mgrid[0:1024,0:1024]
    for n,g in enumerate(('female','male')):
        for k,e in enumerate(('young','middleage','old')):
            I=img(MHD+f'skins/textures/{e}_lightskinned_{g}_diffuse.png'); W=I.width; A=np.zeros((1024,1024,3))
            for s,h in((CAB,HC),(TRO,HT),(MAN,HM)):
                c=I.crop((int(s[0]*W),int((1-s[3])*W),int(s[2]*W),int((1-s[1])*W))).resize((h[2]-h[0],h[3]-h[1]),Image.LANCZOS); A[h[1]:h[3],h[0]:h[2]]=np.array(c)
            G=np.array(I).astype(float); G=nd.gaussian_filter(G,(.6,.6,0)); q=ORI*[W,W]; A[:, :640]=np.stack([nd.map_coordinates(G[...,i],[q[:, :640,1],q[:, :640,0]],order=1,mode='nearest') for i in range(3)],2)
            # tronco sin detalle: solo hacen falta brazos, escote y piernas
            tr=np.zeros((1024,1024),bool); tr[HT[1]:HT[3],HT[0]:HT[2]]=True; tapado=tr&M&(abs(X[...,0])<1.75)&(X[...,1]<V0[8000:8001,1].max()*0+4.2)&(X[...,1]>-1.2); sua=np.stack([nd.gaussian_filter(np.where(tr,A[...,i],0),26)/np.maximum(1e-6,nd.gaussian_filter(tr.astype(float),26)) for i in range(3)],2); w=nd.gaussian_filter(tapado.astype(float),5)[...,None]; A=A*(1-w)+sua*w
            cr=M&(xx<640)&(X[...,2]>.75); med=np.median(A[cr],0); A=A*(ref/med); print(g,e,med.round())
            A=rellena(A,M); lu=(A@np.array([.3,.59,.11]))[...,None]; A=lu+(A-lu)*.86
            for i,o in enumerate(O): x0=646+(i%3)*126;y0=618+(i//3)*126; A[y0:y0+126,x0:x0+126]=o
            Image.fromarray(np.clip(A,0,255).astype('u1')).save(OUT+f'piel{n*3+k}.webp',quality=82,method=6); print(os.path.getsize(OUT+f'piel{n*3+k}.webp'))
