from texturas import *
from concurrent.futures import ProcessPoolExecutor
P1=pickle.load(open(SAL+'piezas1.pkl','rb')) if os.path.exists(SAL+'piezas1.pkl') else {}; T=512
def corta(ruta,bb,modo='RGB',s=T):
    I=Image.open(ruta); I=I.convert(modo); W=I.width; q=(int(round(bb[0]*W)),int(round((1-bb[3])*W)),int(round(bb[2]*W)),int(round((1-bb[1])*W))); return np.array(I.crop(q).resize((s,s),Image.LANCZOS)).astype(float)
def huella(r,s=T): # dónde hay tela en la lámina
    uv=r['uv'].copy(); uv[:,1]=1-uv[:,1]; _,h=raster(uv*s,r['lod'][0],np.zeros((len(uv),1)),s,s); return h
def junta(nx,ny,sh,ma,m,n,q=78,nor=True): # cuatro planos grises en un cuadrado
    f=lambda a:np.clip(rellena(a,m),0,255); a=[f(x) for x in(nx,ny,sh,ma)]; im=np.block([[a[0],a[1]],[a[2],a[3]]]); Image.fromarray(im.astype('u1')).save(OUT+n+'.webp',quality=q,method=6); return n,os.path.getsize(OUT+n+'.webp')
def suave(a,m,s): w=nd.gaussian_filter(m.astype(float),s); return nd.gaussian_filter(np.where(m,a,0),s)/np.maximum(w,1e-4)
def prenda(n,carpeta,nor=True,dif=0.,ao=1.,masc=None,contraste=1.,fino=None,s=T,nk=1.):
    r=P1[n]; m=huella(r,s); d=MHD+'clothes/'+carpeta+'/'+carpeta; D=corta(d+'_diffuse.png',r['bb'],s=s); L=D@np.array([.3,.59,.11]); med=np.median(L[m])
    AO=corta(d+'_ao.png',r['bb'],'L',s=s)/255 if ao and os.path.exists(d+'_ao.png') else np.ones((s,s)); AO=np.clip(AO,.35,1)
    if nor and os.path.exists(d+'_normal.png'): N=corta(d+'_normal.png',r['bb'],s=s); nx,ny=N[...,0],N[...,1]; nx=127.5+(nx-np.median(nx[m]))*nk; ny=127.5+(ny-np.median(ny[m]))*nk
    else: nx=ny=np.full((s,s),127.5)
    rel=np.clip(L/max(med,8),.2,2.2); sh=(1+(rel-1)*dif)*(1+(AO-1)*ao)
    ma=np.full((s,s),255.); 
    if masc: sh,ma,nx,ny=masc(D,L,sh,ma,nx,ny,m,**(dict(ruta=d+'_diffuse.png',bb=r['bb']) if masc is botones else {}))
    return junta(nx,ny,np.clip(sh*150,0,255),ma,m,n)
def relieve(L,k=1.): # normal a partir de la luminancia: arrugas finas
    h=nd.gaussian_filter(L,1.); return np.clip(127.5-nd.sobel(h,1)*k,0,255),np.clip(127.5+nd.sobel(h,0)*k,0,255)
def botones(D,L,sh,ma,nx,ny,m,ruta=None,bb=None):
    I=Image.open(ruta).convert('RGB'); W=I.width; D=np.array(I.crop((int(round(bb[0]*W)),int(round((1-bb[3])*W)),int(round(bb[2]*W)),int(round((1-bb[1])*W))))).astype(float); L=D@np.array([.3,.59,.11]); b=(L>105)&(D[...,2]>=D[...,0]-4); y,x=np.mgrid[-5:6,-5:6]; b=nd.binary_opening(b,x*x+y*y<=26); l,k=nd.label(b); g=np.zeros_like(b); n=0
    for i,o in enumerate(nd.find_objects(l)):
        h,w=o[0].stop-o[0].start,o[1].stop-o[1].start
        if 9<h<44 and 9<w<44 and .55<h/w<1.8: g[o]|=l[o]==i+1; n+=1
    if ruta and 'casualsuit03' in ruta: k=sh.shape[0]/512; sh=sh.copy(); F=np.zeros_like(sh); F[int(346*k):,int(436*k):]=1; F[int(240*k):int(316*k),int(283*k):int(346*k)]=1; F[int(424*k):,:int(57*k)]=1; F=nd.gaussian_filter(F,3); sh=np.where(sh<.85,sh*(1-F)+.85*F,sh) # el forro de los puños, tan claro como la manga: si asoma, no se nota
    print('botones',n); b=np.array(Image.fromarray((g*255).astype('u1')).resize(sh.shape[::-1],Image.LANCZOS))>90; return np.where(b,1.3,sh),np.where(b,20.,ma),nx,ny
def traje(D,L,sh,ma,nx,ny,m):
    bl=(L>110); sat=D[...,2]-D[...,0]; cor=(sat>14); cor=nd.binary_closing(cor,iterations=4)&~nd.binary_erosion(bl,iterations=6); a,b_=relieve(L,3.); ma=np.where(bl,0.,ma); sh=np.where(bl,np.clip(L/215,.5,1.15)*1.3,sh)
    l,k=nd.label(cor); g=np.zeros_like(cor)
    for i in range(1,k+1):
        c=l==i
        if c.sum()>250: g|=c
    g=nd.binary_fill_holes(nd.binary_closing(g,iterations=5)); ma=np.where(g,128.,ma); sh=np.where(g,np.clip(L/70,.5,1.7),sh); return sh,ma,a,b_
def peto(D,L,sh,ma,nx,ny,m):
    bl=(L>200)&((D.max(2)-D.min(2))<30); ma=np.where(bl,128.,ma); sh=np.where(bl,1.05,sh); return sh,ma,nx,ny
def remetida(D,L,sh,ma,nx,ny,m):
    s=D[...,2]-D[...,0]; camisa=nd.gaussian_filter(s,3)>26; ma=np.where(camisa,255.,128.); a=np.median(L[m&camisa]); b_=np.median(L[m&~camisa]); sh=np.where(camisa,np.clip(1+(L/a-1)*.7,.35,1.6),np.clip(L/b_,.2,1.2)*.5); ma=np.where(camisa,255.,0.); return sh,ma,nx,ny # del pantalón solo queda el cinturón, de cuero oscuro
def cuadr(n,ruta,rutan,i,dst,s=256): # varias piezas pequeñas comparten lámina, una por cuadrante
    r=P1[n]; m=huella(r,s); D=corta(MHD+ruta,r['bb'],s=s); L=D@np.array([.3,.59,.11]); med=np.median(L[m]); sh=np.clip(L/max(med,10),.15,2)*135
    if rutan: N=corta(MHD+rutan,r['bb'],s=s); nx,ny=N[...,0],N[...,1]
    else: nx,ny=relieve(L,1.2)
    x,y=i%2*s,i//2*s
    for k,a in enumerate((nx,ny,sh,np.full((s,s),255.))): dst[k][y:y+s,x:x+s]=rellena(a,m)
def pelo(h):
    r=P1['pelo_'+h]; f=glob.glob(MHD+f'hair/{h}/*diffuse.png')[0]; m=huella(r); A=corta(f,r['bb'],'RGBA'); al=A[...,3]; L=A[...,:3]@np.array([.3,.59,.11]); v=nd.binary_erosion((al>150)&m,iterations=2); med=np.median(L[v]); w=nd.gaussian_filter(v.astype(float),1); 
    base=suave(L,v,40); rel=np.clip(L/np.maximum(base,8),.25,2.5)*(.55+.45*np.clip(base/med,.5,1.6)) if h!='braid01' else np.clip(.35+.65*(L+6)/(suave(L,v,8)+6),.45,1.7)*np.clip(suave(L,v,8)/np.maximum(base,8),.75,1.25); i_=nd.distance_transform_edt(~v,return_distances=False,return_indices=True); rel=np.where(v,rel,nd.gaussian_filter(rel[i_[0],i_[1]],1.)); Image.fromarray(np.clip(np.block([[rel*115,al]]),0,255).astype('u1')).save(OUT+f'pelo_{h}.webp',quality=74,method=6); return h,os.path.getsize(OUT+f'pelo_{h}.webp')
def mascaras():
    X=np.load(OUT+'pos.npy')[:, :640]; M=abs(X).sum(2)>0; x,y,z=X[...,0],X[...,1],X[...,2]; rng=np.random.default_rng(3)
    # referencias de la cara en la forma media
    uv,t,c=isla('cabeza'); q=np.linalg.norm(target('mouth/mouth-upperlip-volume-incr')+target('mouth/mouth-lowerlip-volume-incr'),axis=1); qi=q[JB][c]; vv=V0[JB][c]; boca=vv[qi>.4*qi.max()]; by,bz=boca[:,1].mean(),boca[:,2].mean(); print('boca',boca.min(0),boca.max(0))
    I=np.array(img(OUT+'piel0.webp'))[:, :640].astype(float); rojo=I[...,0]-(I[...,1]+I[...,2])/2; bo=(abs(x)<.36)&(abs(y-by)<.24)&(z>1.1)&M; lab=np.clip((nd.gaussian_filter(rojo,1.5)-52)/30,0,1)*bo; lab=nd.gaussian_filter(lab,1.2)
    s=lambda a,b_,v:np.clip((v-a)/(b_-a),0,1)**2*(3-2*np.clip((v-a)/(b_-a),0,1))
    ax=abs(x); oreja=.0
    bigote=s(.46,.34,ax)*s(by+.36,by+.27,y)*s(by+.02,by+.07,y)*s(1.05,1.2,z)
    ment=s(by-.02,by-.16,y+ax*.18)*s(by-1.05,by-.62,y)*s(.15,.45,z)*s(.92,.8,ax-.1)
    pat=s(.5,.7,ax)*s(by+.75,by+.55,y)*s(by-.75,by-.4,y)*s(.55,.75,z)*s(1.12,.9,z)
    barba=np.clip(np.maximum(np.maximum(bigote,ment),pat),0,1)*(1-lab)
    ru=rng.random(M.shape); ru=nd.gaussian_filter(ru,(.45,1.5)); ru=(ru-ru.mean())/ru.std(); barba=np.clip(barba*(.62+.24*ru),0,1)
    lu=I@np.array([.3,.59,.11]); cu=np.clip((205-nd.gaussian_filter(np.array(img(OUT+'piel4.webp'))[:, :640].astype(float)@np.array([.3,.59,.11]),5))/38,0,1)*s(by+1.15,by+1.5,y+np.maximum(0,.9-z)*1.4)
    col=np.exp(-(((ax-.52)/.26)**2+((y-(by+.42))/.24)**2))*(z>.8)
    a=[barba*255,lab*255,cu*255,col*255]; f=[np.array(Image.fromarray(np.where(M,k,0).astype('u1')).resize((320,512),Image.LANCZOS)) for k in a]; Image.fromarray(np.block([[f[0],f[1]],[f[2],f[3]]])).save(OUT+'mascaras.webp',quality=80,method=6); print('mascaras',os.path.getsize(OUT+'mascaras.webp'))
def varios(): # cejas (cuatro formas, llevadas al sitio de la primera) y pestañas
    L=np.full((512,512),110.);A=np.zeros((512,512)); caja=None
    for i,(p) in enumerate(['eyebrows/eyebrow001/eyebrow001','eyebrows/eyebrow012/eyebrow012','eyebrows/eyebrow004/eyebrow004','eyelashes/eyelashes02/eyelashes02']):
        a=np.array(Image.open(MHD+p+'.png').convert('RGBA').resize((512,512),Image.LANCZOS)).astype(float)[...,3]; x,y=i%2*256,i//2*256
        if i<3:
            l,k=nd.label(nd.binary_dilation(a>40,iterations=9)); q=sorted([(int((l==j).sum()),j) for j in range(1,k+1)])[-2:]; bb=sorted([nd.find_objects((l==j).astype(int))[0] for _,j in q],key=lambda o:o[0].start)
            if caja is None: caja=bb
            else: # cada ceja, a la caja de la primera (un poco más alta)
                n=np.zeros_like(a)
                for o,d in zip(bb,caja): h=d[0].stop-d[0].start; w=d[1].stop-d[1].start; c=np.array(Image.fromarray(np.clip(a[o],0,255).astype('u1')).resize((w,h),Image.LANCZOS)); n[d]=np.maximum(n[d],c)
                a=n
        a=np.array(Image.fromarray(np.clip(a,0,255).astype('u1')).resize((256,256),Image.LANCZOS)).astype(float); A[y:y+256,x:x+256]=np.clip(a*(1.25 if i==3 else 1.05),0,255); L[y:y+256,x:x+256]=95
    Image.fromarray(np.block([[L,A]]).astype('u1')).save(OUT+'varios.webp',quality=80,method=6); print('varios',os.path.getsize(OUT+'varios.webp'))
def igual(a): o=np.argsort(np.argsort(a.ravel())); return (o/len(o)).reshape(a.shape)
def lic(ang,n,rng,s=512,ruido=None): # ruido estirado a lo largo de un campo de direcciones
    r=rng.random((s,s)) if ruido is None else ruido; y,x_=np.mgrid[0:s,0:s].astype(float); o=r.copy(); 
    for sg in(1,-1):
        px,py=x_.copy(),y.copy()
        for k in range(n):
            a=ang[py.astype(int)%s,px.astype(int)%s]; px+=sg*np.cos(a); py+=sg*np.sin(a); o+=nd.map_coordinates(r,[py,px],order=1,mode='wrap')
    return o
def mechones(): # pelo corto: claro | largo de cada pelo
    rng=np.random.default_rng(5); y,x_=np.mgrid[0:512,0:512]-255.5; ang=np.arctan2(y,x_); w=nd.gaussian_filter(rng.normal(size=(512,512)),22); w/=w.std(); a=igual(nd.gaussian_filter(lic(ang+.35*w,16,rng),.45)); g=lic(ang+.35*w,34,rng,ruido=nd.gaussian_filter(rng.random((512,512)),1.6)); L=70+90*igual(g)*.6+60*a*.6
    Image.fromarray(np.clip(np.block([[L,a*255]]),0,255).astype('u1')).resize((640,320),Image.LANCZOS).save(OUT+'pelo_liso.webp',quality=70,method=6)
    q=nd.gaussian_filter(rng.normal(size=(512,512)),7,mode='wrap'); q/=q.std(); gy,gx=np.gradient(q); ang=np.arctan2(gx,-gy); r=lic(ang,14,rng); a=igual(nd.gaussian_filter(r,.6)); L=60+95*igual(q)*.7+70*a*.6; a=np.clip(a*.75+.25*igual(q),0,1)
    Image.fromarray(np.clip(np.block([[L,igual(a)*255]]),0,255).astype('u1')).resize((640,320),Image.LANCZOS).save(OUT+'pelo_rizo.webp',quality=70,method=6); print('mechones',os.path.getsize(OUT+'pelo_liso.webp'),os.path.getsize(OUT+'pelo_rizo.webp'))
def faldas_():
    import piezas2 as p2
    for n,k in p2.FAL.items():
        v,u=np.mgrid[0:512,0:512]/511.; ys=k['y0']+(k['y1']-k['y0'])*v; t=np.clip((.35-ys)/(.35-k['y1']),0,1); f=p2.pliegues((u*2-1)*np.pi,t,1.,k['ond'],k.get('sem',1)); rng=np.random.default_rng(2); z=nd.gaussian_filter(rng.normal(size=(512,512)),(46,7),mode=['reflect','wrap']); z/=z.std(); z*=.25+.75*np.clip((ys<1)*1.,0,1); frunce=np.cos(u*2*np.pi*46+3*z)*np.exp(-np.clip(v,0,1)*9)
        h=z*.8+frunce*1.2; nx=127.5-np.gradient(h,axis=1)*190; ny=127.5+np.gradient(h,axis=0)*190; sh=150*(1+.17*f+.05*z+.05*frunce-.18*np.exp(-v*26)); sh=np.where(v>.982,sh*.9,sh); m=np.ones((512,512),bool)
        im=np.block([[nx,ny],[sh,np.full((512,512),255.)]]); Image.fromarray(np.clip(im,0,255).astype('u1')).save(OUT+n+'.webp',quality=72,method=6); print(n,os.path.getsize(OUT+n+'.webp'))
if __name__=='__main__':
    J=[('vaquero_f','female_casualsuit01',dict(dif=.8)),('vaquero_m','male_casualsuit04',dict(dif=.8)),('camiseta_m','male_casualsuit06',dict(dif=0,nk=1.5)),('jersey_m','male_casualsuit02',dict(dif=.0,ao=.35)),('camisa_m','male_casualsuit03',dict(masc=botones,nk=1.6)),('blusa_f','female_elegantsuit01',dict(masc=botones,nk=1.4)),('camiseta_f','female_casualsuit01',dict(dif=0)),('falda_tubo','female_elegantsuit01',dict(dif=.3)),('chaqueta_m','male_casualsuit05',dict(dif=.9)),('traje_chaq','male_elegantsuit01',dict(dif=.6,masc=traje)),('traje_pant','male_elegantsuit01',dict(dif=.0,ao=.4)),('peto','male_worksuit01',dict(dif=.8,masc=peto)),('remetida','male_casualsuit01',dict(masc=remetida))]
    with ProcessPoolExecutor(4) as e:
        F=[e.submit(prenda,n,c,**k) for n,c,k in J]+[e.submit(pelo,h) for h in ['short03','short04','bob01','bob02','long01','ponytail01','braid01']]+[e.submit(k) for k in (mechones,faldas_,mascaras,varios)]
        for f in F: print(f.result(),flush=True)
    q=[np.zeros((512,512)) for _ in range(4)]
    for i,(n,a,b_) in enumerate([('zapato','clothes/shoes04/shoes04_diffuse.png','clothes/shoes04/shoes04_normal.png'),('mocasin','clothes/shoes03/shoes03_diffuse.png',None),('zapatilla','clothes/shoes05/shoes05_diffuse.png',None),('fedora','clothes/fedora01/materials/fedora_texture_grey.png','clothes/fedora01/materials/fedora_normal.png')]): cuadr(n,a,b_,i,q)
    Image.fromarray(np.clip(np.block([[q[0],q[1]],[q[2],q[3]]]),0,255).astype('u1')).save(OUT+'calzado.webp',quality=80,method=6); print('calzado',os.path.getsize(OUT+'calzado.webp'))
