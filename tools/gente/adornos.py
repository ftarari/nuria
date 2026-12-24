# Complementos: sombreros, flores, lazos, gafas, pendientes, collares, cinturones, pulseras y bolsos
from peinados import *
from piezas4 import cenido, cuello_, tubo, banda, denso, VPF, cintura, corre, un_, hebilla, manga_larga, sin_brazo
import sys
S_=lambda **k:dict(tex='',sinCerrar=1,**k)
HR=lambda P:rigido(P.shape[0]*P.shape[1],'head').reshape(P.shape[:2]+(28,))
def UV(n,m): return np.stack(np.meshgrid(np.linspace(.01,.99,m),np.linspace(.01,.99,n)),2)
def hoja(P,h='head',uv=None): return rejilla(P,UV(*P.shape[:2]) if uv is None else uv,rigido(P.shape[0]*P.shape[1],h).reshape(P.shape[:2]+(28,)))
def cab(M,tris,orden=9.6,**k): t=k.pop('tapar',False); return x(fin(M,V0,tris,tapar=t,err=k.pop('err',.5)),**{**S_(orden=orden),**k})
def base(d,s=0.): d=un(np.array(d,float)); return C0+d*(casco(d)+s),d
def ejes(n,up=(0,1.,0)): n=un(np.array(n,float)); u=np.array(up,float); u=un(u-n*(u@n)); return np.cross(u,n),u,n # lado, arriba, hacia fuera
# ---------------- lazos y flores ----------------
def lazo(c_,n,L=.34,w=.15,cola=.5,h='head',up=(0,1.,0),fondo=.30,caen=(.35,-1.)): # dos lazadas, el nudo y las dos puntas
    a,u,n=ejes(n,up); c_=np.array(c_,float); M=[]; t=np.linspace(0,1,17)[:,None]; v=np.linspace(-1,1,5)[None]
    for s in(1,-1):
        X=L*(1-np.cos(2*PI*t))/2; Z=fondo*L*np.sin(2*PI*t); A=w*(.30+.75*np.sin(PI*t)**1.2); P=c_+a*(s*X)[...,None]+n*(Z+.03*np.cos(v*PI/2))[...,None]+u*(A*v+.12*X*(1-abs(v))*.0+X*.12)[...,None]; M.append(hoja(P,h))
        if cola: q=np.linspace(0,1,9)[:,None]; an=w*(.35+.55*q); d=un(a*(s*caen[0])+u*caen[1]); P=c_+d*(q*cola)[...,None]+n*(.05*np.sin(q*PI)+.02)[...,None]+un(np.cross(d,n))*(an*v)[...,None]; P[-1]+=d*(.07*(abs(v[0])))[:,None]; M.append(hoja(P,h))
    b_=bola(np.zeros(3),1.,h,9,6); P=b_['P']; b_['P']=c_+n*.03+a*(P[:,[0]]*w*.42)+u*(P[:,[1]]*w*.55)+n*(P[:,[2]]*w*.38); return junta_m(*M,b_)
def rosa(c_,d,R,h='head',capas=((1.,.0),(.82,.12),(.58,.22)),NA=24,NR=4,giro=0.,pet=5): # flor abierta, de pocas caras
    a,u,n=ejes(d,(0,1.,.2)); M=[]
    for k,(r1,z) in enumerate(capas): A,V_=np.meshgrid(np.linspace(0,2*PI,NA+1)+giro,np.linspace(0,1,NR)); f=np.cos((A+k*.6)*pet); r=R*r1*V_*(1+.13*f*V_); P=np.array(c_)+n*(R*(z+.55*V_**2*(1-.25*k))+R*.05*f*V_)[...,None]+a*(np.cos(A)*r)[...,None]+u*(np.sin(A)*r)[...,None]; M.append(hoja(P,h))
    return junta_m(*M)
def hojita(c_,d,al,L,h='head'): a,u,n=ejes(d,(0,1.,.2)); e=a*np.cos(al)+u*np.sin(al); f=np.cross(n,e); t=np.linspace(0,1,6)[:,None]; v=np.array([[-1.,0,1.]]); P=np.array(c_)+e*(t*L)[...,None]+f*(np.sin(PI*np.clip(t*.94+.03,0,1))*L*.24*v)[...,None]+n*(.10*L*np.sin(t*PI)-.04*abs(v)*0+.02)[...,None]; return hoja(P,h)
def corona_(): 
    O=[]; 
    for i in range(17): a=i/17*2*PI; y=8.10+.13*np.cos(a)+(.0); d=en(a,y); p=C0+d*(casco(d)+.19); O.append((p,un(d+[0,.25,0]),a,i))
    return O
def corona_flores(c): R=[.17,.13,.15]; return cab(junta_m(*[rosa(p,n,R[i%3],giro=i) for p,n,a,i in corona_() if i%2==c]),[1500 if c==0 else 1300,420,90])
def corona_hojas():
    O=corona_(); C_=np.array([p for p,*_ in O])*1.0; P,uv=tubo(C_,.035,5,True); M=[hoja(P)]
    for i,(p,n,a,j) in enumerate(O): q=(p+O[(i+1)%len(O)][0])/2; M+= [hojita(q,n,.9+i,.22),hojita(q,n,3.9+i*1.3,.20)]
    return cab(junta_m(*M),[700,260,60],9.5)
def flor_alta(): c_,d=base((-.10,1.,.42),.05); d=np.array([-.06,.72,.70]); return cab(junta_m(rosa(c_,d,.36,capas=((1.,0),(.88,.12),(.68,.22),(.44,.30)),NA=36,NR=5,pet=7)),[820,280,70])
def ramillete(k):
    L=[((-.86,.42,.22),.22),((-.95,.10,-.02),.19),((-.66,.72,.30),.17),((-.80,.40,-.28),.16)]; M=[]
    for i,(d,R) in enumerate(L):
        if (i%2)==k: c_,n=base(d,.13); M.append(rosa(c_,n,R,giro=i*.7))
    return cab(junta_m(*M),[640,240,60])
def ramillete_hojas(): M=[]; [M.append(hojita(base(d,.12)[0],d,al,.30)) for d,al in(((-.86,.30,.10),2.4),((-.86,.30,.10),-1.9),((-.7,.68,.05),1.2),((-.92,.05,.15),-.7),((-.8,.5,-.1),3.4))]; return cab(junta_m(*M),[160,80,30],9.5)
def peinecillo(c_,n,k,up): # una peineta pequeña, de la misma lámina
    u,v=np.meshgrid(np.linspace(-1,1,15),np.linspace(0,1,5)); P=(peineta_P(u,v)-CP)*k; a,U,n=ejes(n,up); P=np.array(c_)+a*P[...,[0]]+U*P[...,[1]]+n*P[...,[2]]; return hoja(P,uv=np.stack([(u+1)/4,v*.375],-1))
def peinecillos(): M=[]; [M.append(peinecillo(base(d,.06)[0],d2,k,up)) for d,d2,k,up in(((0,1.,-.35),(0,.25,1.),.52,(0,1.,-.12)),((.80,.58,-.05),(-1.,.3,.1),.34,(.55,1.,0)))]; return x(fin(junta_m(*M),V0,[240,110,40],tapar=False),tex='encaje',tipo=5,orden=9.4,sinCerrar=1)
# ---------------- cabeza ----------------
def cinta_(t0,w,h,ab=1.72,NA=49,NB=7,sub=.10): # banda de oreja a oreja; t0: cuánto se echa atrás (>0 hacia delante)
    f=np.linspace(-ab,ab,NA)[:,None]; v=np.linspace(-1,1,NB)[None]; d=np.stack([np.sin(f)+0*v,np.cos(f)+0*v,np.cos(f)*t0+v*w*(.55+.45*np.cos(f*.9)**2)-.02-sub*abs(np.sin(f))],2); d=un(d); return C0+d*(casco(d)+h+.035*(1-v**2))[...,None]
def diadema(): return cab(hoja(cinta_(.20,.075,.09)),[420,180,50])
def diadema_perlas(): P=cinta_(.20,.0,.17,ab=1.45,NA=31,NB=2)[:,0]; return cab(junta_m(*[bola(p,.055 if i%2 else .075,'head',7,5) for i,p in enumerate(P)]),[900,340,80])
def bandeau(): # pañuelo anudado arriba
    P=cinta_(.42,.19,.16,ab=2.1,sub=.28); c_,n=base((.12,1.,.50),.22); return cab(junta_m(hoja(P),lazo(c_,(.1,.55,1.),.30,.13,0,up=(0,1.,-.3))),[900,320,80])
def lazo_pelo(): c_,n=base((0,.62,-1.),.20); return cab(lazo(c_,(0,.25,-1.),.46,.20,.85),[620,240,60])
def lazo_lado(): c_,n=base((-.75,.80,.28),.16); return cab(lazo(c_,(-.75,.65,.35),.30,.14,0),[420,180,50])
def tocado(): c_,n=base((.52,.95,.42),.15); a,u,n=ejes(n,(0,1.,.0)); A,r=np.meshgrid(np.linspace(0,2*PI,25),np.linspace(0,1,6)); P=c_+a*(np.cos(A)*r*.38)[...,None]+u*(np.sin(A)*r*.28)[...,None]+n*(.10*np.sqrt(np.clip(1-r**2,0,1))+.01)[...,None]; return cab(junta_m(hoja(P),lazo(c_+n*.10,un(n+a*.3),.30,.12,0,up=u)),[560,220,60])
def tocado_plumas():
    c_,n=base((.52,.95,.42),.24); M=[]
    for i,(q,L,cu) in enumerate(((.35,1.15,.5),(.85,1.40,.7),(1.35,1.05,.45))): t=np.linspace(0,1,12)[:,None]; v=np.linspace(-1,1,5)[None]; e=un(np.array([np.cos(q)*.9,np.sin(q),-.35])); f=un(np.cross(e,n)); C_=c_+e*(t*L)[...,None]+np.array([.25,-.45,-.35])*(cu*t**2.2)[...,None]; P=C_+f*(v*.15*np.sin(PI*np.clip(.06+t*.92,0,1))**.7*(1+.12*np.cos(t*40)*abs(v)))[...,None]+n*(.03*(1-v**2))[...,None]; M.append(hoja(P))
    return cab(junta_m(*M),[320,140,40],9.5)
def ala_(copa,ala,caida,onda=0.,baja=.0): # sombrero de ala ancha: copa redonda y ala
    def pf(t,a):
        yb=8.06+.10*np.cos(a); R_=cabeza_r(yb,a)+.15; yb=8.06+.10*np.cos(a)*np.clip(t/.40,0,1)**2; r=np.interp(t,[0,.10,.24,.36,.44,.56,.60,1],[0,.42,.80,.96,1.0,1.02,1.04,2.]); e=np.clip((r-1.04)/.96,0,1); rr=np.where(r<=1.04,R_*r,R_*1.04+ala*e); y=np.interp(t,[0,.10,.24,.36,.44,.56,.60,1],[copa,copa-.02,copa-.12,copa*.62,copa*.40,.06,.0,.0]); return rr,yb+y-caida*e**1.6+onda*np.sin(2*a+.6)*e**1.3+onda*.5*np.sin(5*a)*e**2-baja*np.cos(a)*0,0*t
    t=np.array([0,.05,.10,.17,.24,.30,.36,.44,.50,.56,.60,.66,.74,.82,.90,.96,1.]); M=torno2(pf,56,t); T_,A=np.meshgrid(t,np.linspace(-PI,PI,57),indexing='ij'); M['uv']=np.stack([.5+A.ravel()/PI*.49,T_.ravel()*.98+.01],1); return M
def pamela(): return cab(ala_(.80,1.45,.42,.10),[1500,460,100],9,tapar=True,gira=1)
def paja(): return cab(ala_(.74,.72,.02,.0),[1300,420,90],9,tapar=True,gira=1)
def cinta_ancha(): return cab(junta_m(cinta(.9)),[200,100,40],9.2)
def cinta_lazo(): a=2.5; y=8.10; r=cabeza_r(np.array([y]),np.array([a]))[0]+.22; return cab(junta_m(cinta(.9),lazo((np.sin(a)*r,y+.14,CZ+np.cos(a)*r),(np.sin(a),0,np.cos(a)),.34,.15,.95)),[620,240,60],9.2)
def gorro():
    def cop(t,a): s=np.clip(t/.78,0,1); yb=7.98+.16*np.cos(a); R_=cabeza_r(yb,a)+.15; yb=7.98+.16*np.cos(a)*np.clip(t/.6,0,1)**2; rib=1+.010*np.cos(26*a)*np.clip(s*2,0,1); r=np.where(t<.78,1.06*np.sin(s*PI/2)**.85,np.interp(t,[.78,.82,.86,.97,1.],[1.06,1.12,1.14,1.12,1.03])); y=np.where(t<.78,yb+.34+.62*np.cos(s*PI/2)**.80,yb+np.interp(t,[.78,.82,.86,.97,1.],[.34,.33,.28,.02,.0])); return R_*r*rib,y,-.10*np.cos(s*PI/2)*(t<.78)
    M=torno2(cop,104,np.array([0,.06,.14,.22,.32,.42,.52,.62,.70,.78,.82,.86,.92,.97,1.])); return cab(M,[2000,560,100],9,tapar=True,gira=0)
def pompon(): rng=np.random.default_rng(3); b_=bola(np.zeros(3),1.,'head',22,14); P=b_['P']; k,inv=np.unique(np.round(P*1e4).astype(int),axis=0,return_inverse=True); b_['P']=P*(.23*(1+.20*rng.uniform(-1,1,len(k))[inv.ravel()]))[:,None]+[0,9.10,.30]; return cab(b_,[420,160,40],9.1)
def velo():
    H=VPF[HD]; PT=np.concatenate([torso(),H+normales(VPF,b['f'])[HD]*.17]); ZC=lambda y:np.interp(y,[5.4,7.2,8.4],[.15,.35,.15])
    a0=lambda y:rad(np.interp(y,[-6,0,4.6,5.6,6.6,7.6,8.2,8.6],[78,82,92,98,96,88,72,40])); ye=lambda a:-4.6
    def pes(P): W=pesos(P,VPF,70,.45); y=P[...,1]; h=np.clip((y-5.6)/1.2,0,1)[...,None]; H_=np.zeros_like(W); H_[...,5]=1; k=suave01(2.4,.2,y)[...,None]; T=np.zeros_like(W); T[...,HU('pelvis')]=.6; T[...,HU('spine_01')]=.4; W=W*(1-k)+T*k; return W*(1-h)+H_*h
    top=(H+normales(VPF,b['f'])[HD]*.17)[:,1].max(); M,o,L,A=manto(PT,VPF,top+.02,ye,a0,ZC,.12,NA=72,NY=44,ond=9,amp=.20,espejo=True,cuelga=6.2,suav=(1.6,2.2),pes=pes,peg=lambda R,A,ys:R*(np.clip((top+.04-ys)/.30,0,1)**.5)[:,None]); M['uv'][:,1]=.375+.625*M['uv'][:,1]; r=np.linalg.norm(np.diff(o,axis=1),axis=2).sum(1); r=np.repeat(np.minimum(1,r/r.max())[:,None],o.shape[1],1).ravel(); M['uv'][:,0]=M['uv'][:,0]*r+M['uv'][:,0]**8*(1-r); return x(fin(M,VPF,[2400,800,180],attr=[.6,.6],tapar=False),tex='encaje',tipo=5,orden=9.5,sinCerrar=1)
# ---------------- gafas ----------------
def montura(ra,rb,k,gato=0.,cx=.30,cy=7.50,g=.018):
    L=[]; a=np.linspace(0,2*PI,29)[:-1]; sg=lambda v:np.sign(v)*abs(v)**(2/k); Zf=lambda X:1.54-.42*X**2
    for s in(1,-1):
        u,v=sg(np.cos(a)),sg(np.sin(a)); X=s*(cx+u*ra); Y=cy+v*rb+gato*np.clip(u,0,1)**1.5*np.clip(v+.35,0,1.35); L.append((np.stack([X,Y,Zf(X)],1),g,True)); xe=s*(cx+ra); ze=Zf(xe); y1=cy+.05+gato*.9; t=np.linspace(0,1,10); L.append((np.stack([np.interp(t,[0,.12,.7,1],[xe,s*max(.72,abs(xe)+.02),s*.850,s*.80]),np.interp(t,[0,.12,.75,1],[y1,y1+.01,7.56,7.38]),np.interp(t,[0,.12,.75,1],[ze,ze-.12,.50,.28])],1),.018,False))
    t=np.linspace(-1,1,7); xi=cx-ra; L.append((np.stack([t*xi,cy+.05+.03*(1-t**2),Zf(xi)+.05*(1-t**2)],1),.018,False)); return L
def lentes(ra,rb,k,gato=0.,cx=.30,cy=7.50):
    M=[]; R_,A=np.meshgrid(np.linspace(0,1,5),np.linspace(0,2*PI,29),indexing='ij'); sg=lambda v:np.sign(v)*abs(v)**(2/k)
    for s in(1,-1): u,v=sg(np.cos(A)),sg(np.sin(A)); X=s*(cx+u*ra*R_); Y=cy+R_*(v*rb+gato*np.clip(u,0,1)**1.5*np.clip(v+.35,0,1.35)); M.append(hoja(np.stack([X,Y,1.545-.42*X**2],2)))
    return junta_m(*M)
GA_=(.235,.150,2.3,.075); GR=(.285,.245,2.35,.02)
# ---------------- pendientes ----------------
PO=lambda s:np.array([s*.850,7.10,.44])
def aro_oreja(R,r): L=[]; a=np.linspace(0,2*PI,31)[:-1]; [L.append((PO(s)+np.stack([s*(.02+.05*(1-np.cos(a))/2),-R+np.cos(a)*R,np.sin(a)*R],1),r,True)) for s in(1,-1)]; return tubos(L,'head',6)
def pen_flamenca(): return junta_m(*[q for s in(1,-1) for q in(bola(PO(s),.075,'head',9,6),hoja(tubo(PO(s)+np.stack([s*.05+0*np.linspace(0,1,24),-.36+np.cos(np.linspace(0,2*PI,25)[:-1])*.28,np.sin(np.linspace(0,2*PI,25)[:-1])*.28],1),.052,7,True)[0]))])
def pen_largos():
    M=[]
    for s in(1,-1): p=PO(s); M+=[bola(p,.045,'head',7,5),hoja(tubo(p+np.linspace(0,1,4)[:,None]*np.array([s*.03,-.34,0]),.012,5)[0])]; q=bola(np.zeros(3),1.,'head',9,8); P=q['P']; q['P']=p+[s*.03,-.46,0]+P*np.array([.065,.15,.065])*(1-.35*np.clip(P[:,[1]],0,1)); M.append(q)
    return junta_m(*M)
# ---------------- cuello ----------------
_CU=VPF[:13380][W28[:13380][:,5]<.35]
def garganta(y,marg,sec=1.2,suav=1.,lat=.12,dy=.06): a=np.linspace(-PI,PI,49)[:-1]; cu=_CU; cu=cu[abs(cu[:,0])<sec]; r=np.array([cae(cu,np.array([[q]]),[y(q)],[.25],marg,False,lat=lat,dy=dy)[0,0] for q in a]); r=gf(np.where(np.isnan(r),np.nanmedian(r),r),suav,mode='wrap'); return np.stack([np.sin(a)*r,[y(q) for q in a],.25+np.cos(a)*r],1)
def reparte(C_,n): s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(np.r_[C_,C_[:1]],axis=0),axis=1))]; t=np.arange(n)/n*s[-1]; return np.stack([np.interp(t,s,np.r_[C_[:,i],C_[:1,i]]) for i in range(3)],1)
def cuentas(B,r,na=6,m=4): r=np.broadcast_to(r,len(B)); G=junta_m(*[bola(p,q,'spine_03',na,m) for p,q in zip(B,r)]); G['W']=pesos(np.repeat(B,(na+1)*(m+1),0),VPF,20,.2); return G
def cue(M,tris,orden=9.8,**k): return x(fin(M,VPF,tris,tapar=False,err=.5),tex='',orden=orden,**{'sobre':1,**k})
caida=lambda h,p=1.:(lambda q:5.95-h*((1+np.cos(q))/2)**p)
def collar_bolas(): C_=garganta(caida(.66),.075); B=reparte(C_,30); return cue(cuentas(B,.075+.035*np.clip(B[:,2],0,1),8,6),[1900,560,120])
def collar_largo(): C_=garganta(caida(2.35,1.5),.105,1.0,1.6,.2); return cue(cuentas(reparte(C_,84),.045,6,4),[2000,620,130])
def cadena(): C_=garganta(caida(.95,1.2),.022,1.,1.4); P,uv=tubo(reparte(C_,64),.016,5,True); M=rejilla(P,uv,pesos(P,VPF,20,.2)); p=C_[C_[:,1].argmin()]+[0,-.13,.05]; q=bola(np.zeros(3),1.,'spine_03',10,8); q['P']=q['P']*[.085,.115,.045]+p; q['W']=pesos(np.repeat(p[None],len(q['P']),0),VPF,20,.2); return cue(junta_m(M,q),[760,300,80])
def gola(y,w): C_=garganta(lambda q:y+.10*np.cos(q+PI),.022,.75,1.2); C_=np.r_[C_,C_[:1]]; v=np.linspace(-1,1,5)[None,:,None]; d=un((C_-[0,0,.25])*[1,0,1]); P=C_[:,None]+np.array([0,1.,0])*v*w+d[:,None]*(.012*(1-v**2)); return rejilla(P,UV(len(C_),5),pesos(P,VPF,40,.3))
def gargantilla(): return cue(gola(5.60,.085),[380,180,50])
def cuello_pan(rx=.10,ry=.20,holg=.07): # el rollo del pañuelo
    a=np.linspace(-PI,PI,57); cu=_CU[abs(_CU[:,0])<.8]; ys=5.62-.22*np.clip(np.cos(a),0,1)+.10*np.clip(-np.cos(a),0,1); r=np.array([cae(cu,np.array([[q]]),[y],[.25],0,False,lat=.12,dy=.06)[0,0] for q,y in zip(a,np.clip(ys,5.5,5.9))]); r=gf(np.where(np.isnan(r),np.nanmedian(r),r),3,mode='wrap')+holg; C_=np.stack([np.sin(a)*r,ys,.25+np.cos(a)*r],1); d=np.linspace(0,2*PI,13); ou=np.stack([np.sin(a),0*a,np.cos(a)],1); w=1+.10*np.cos(a[:,None]*9+d[None]*2); P=C_[:,None]+ou[:,None]*(np.cos(d)*rx*w)[...,None]+np.array([0,1.,0])*(np.sin(d)*ry*w)[...,None]; return P,C_
def panuelo_cuello():
    P,C_=cuello_pan(); M=[rejilla(P,np.stack(np.meshgrid(np.linspace(0,.25,13),np.linspace(0,1,57)),2),pesos(P,VPF,60,.4))]; an=.55; r=np.hypot(C_[:,0],C_[:,2]-.25)[abs(np.linspace(-PI,PI,57)-an).argmin()]; n=np.array([np.sin(an),-.1,np.cos(an)]); c_=np.array([np.sin(an)*(r+.10),5.44,.25+np.cos(an)*(r+.10)]); L=lazo(c_,n,.02,.20,1.0,'spine_03',caen=(.45,-1.)); L['W']=pesos(L['P'],VPF,40,.4); return cue(junta_m(*M,L),[1200,420,100],8.6)
def lazo_cuello(): z=VPF[:13380]; k=(abs(z[:,0])<.2)&(abs(z[:,1]-5.0)<.12); c_=np.array([0,5.02,z[k][:,2].max()+.12]); L=lazo(c_,(0,.25,1.),.44,.17,1.15,'spine_03',caen=(.28,-1.)); L['W']=pesos(L['P'],VPF,40,.4); return cue(L,[560,220,60],8.4)
def tapeta(): # con pajarita, la camisa va abrochada hasta arriba: lo que falta en el escote
    a=np.linspace(-.62,.62,13); ys=np.linspace(5.0,6.30,14); cu=VPM[:13380]; cu=cu[abs(cu[:,0])<1.2]; P=np.zeros((14,13,3))
    for j,y in enumerate(ys): r=np.array([cae(cu,np.array([[q]]),[y],[.25],0,False,lat=.12,dy=.08)[0,0] for q in a]); r=gf(r,1.5,mode='nearest')+.035; P[j]=np.stack([np.sin(a)*r,0*a+y,.25+np.cos(a)*r],1)
    P[1:-1]=P[1:-1]*.5+(P[:-2]+P[2:])*.25; return x(fin(rejilla(P,np.stack(np.meshgrid(a,ys),2)%1,pesos(P.reshape(-1,3),VPM,30,.3).reshape(14,13,28)),VPM,[260,90,20],tapar=False,err=.5),tex='',orden=2.6)
def pajarita(): # sobre el botón del cuello
    a=np.linspace(-PI,PI,41); cu=VPM[:13380]; cu=cu[abs(cu[:,0])<.85]; ys=6.16+.14*(1-np.cos(a))/2; r=np.array([cae(cu,np.array([[q]]),[y],[.25],0,False,lat=.12,dy=.07)[0,0] for q,y in zip(a,ys)]); r=gf(np.where(np.isnan(r),np.nanmedian(r),r),2,mode='wrap')+.05; C_=np.stack([np.sin(a)*r,ys,.25+np.cos(a)*r],1)
    c_=C_[20]+np.array([0,-.03,.09]); L=lazo(c_,(0,.32,1.),.42,.17,0,'neck_01',fondo=.20); L['W']=pesos(np.repeat(C_[20][None],len(L['P']),0),VPM,30,.3); return x(fin(L,VPM,[340,150,40],tapar=False,err=.5),tex='',orden=5.8,sinCerrar=1)
def mantoncillo_():
    PT=np.concatenate([VPF[:13380],P1['blusa_f']['pos'],(lambda q:q[abs(q[:,0])<2.0])(manga_larga()['pos'])]); a0=lambda y:rad(np.interp(y,[3.4,3.9,4.4,5.0,5.5,6.0],[2,1,9,22,40,64])); ye=lambda a:np.interp(np.degrees(PI-abs(a-PI)),[0,25,60,90,125,160,180],[3.55,3.7,4.05,4.05,3.55,2.55,2.15])
    return manto(PT,VPF,5.72,ye,a0,lambda y:np.interp(y,[5,6.2],[.18,.25]),.09,NA=84,NY=18,ond=8,amp=.05,cuelga=5.2,suav=(1.2,1.8))
def mantoncillo(): M,o,L,A=mantoncillo_(); return x(fin(M,VPF,[1300,460,110]),tex='',orden=7.5)
def mantoncillo_fleco(): M,o,L,A=mantoncillo_(); e=o[-1]; W=M['W'].reshape(o.shape[:2]+(28,))[-1]; d=np.stack([np.sin(A[-1])*.10,np.full(len(e),-.62),np.cos(A[-1])*.10],1); t=np.linspace(-.04,1,4)[:,None,None]; P=e[None]+d[None]*t; s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(e,axis=0),axis=1))]; uv=np.stack(np.meshgrid(.5+.5*abs((s/s[-1]*6)%2-1),np.linspace(.37,.12,4)),2); return x(fin(rejilla(P,uv,np.repeat(W[None],4,0)),VPF,[480,280,110],tapar=False),tex='encaje',tipo=5,orden=7.6)
def broche(): M,o,L,A=mantoncillo_(); p=(o[-3,0]+o[-3,-1])/2; R=rosa(p+[0,0,.07],(0,.1,1.),.24,'spine_03',capas=((1.,0),(.84,.12),(.62,.22),(.40,.30)),NA=30,NR=4,pet=7); R['W']=pesos(np.repeat(p[None],len(R['P']),0),VPF,30,.3); return x(fin(R,VPF,[560,220,60],tapar=False,err=.5),tex='',orden=7.8)
# ---------------- cintura ----------------
def talle(): T=sinbrazos(np.concatenate([VPF[:13380],P1['camiseta_f']['pos'],P2['falda_midi']['pos'][P2['falda_midi']['pos'][:,1]>1.3]]),VPF); return T[abs(T[:,0])<np.interp(T[:,1],[1.2,1.6,2.],[1.50,1.36,1.27])]
def cinto(y0,y1): return x(fin(cenido(y0,y1,.045,NA=72,NY=4),VPF,[340,160,50],tapar=False),tex='',orden=7.2,sobre=2)
def heb(y,a,b_,g): T=talle(); z=T[(abs(T[:,0])<.15)&(abs(T[:,1]-y)<.12)][:,2].max()+.12; return x(fin(hebilla((0,y,z),a,b_,g)[0],VPF,[120,60,30],tapar=False,err=.4),tex='',orden=7.3,sobre=2)
# ---------------- muñecas ----------------
AF=AR
def muneca(l,d,r,marg,h0='lowerarm_',NA=20): # aro alrededor de la muñeca, a una distancia de la mano
    p,c_=AF['hand_'+l][0],AF['lowerarm_'+l][0]; e=un(c_-p); o=p+e*d; Q=VPF[:13380]; k=(abs((Q-o)@e)<.10)&(np.linalg.norm(Q-o,axis=1)<.7); q=Q[k]-o; q=q-(q@e)[:,None]*e; o=o+(q.max(0)+q.min(0))/2; u1=un(np.cross(e,[0,0,1.])); u2=np.cross(e,u1); q=Q[k]-o; a=np.linspace(0,2*PI,NA,endpoint=False); dr=np.cos(a)[:,None]*u1+np.sin(a)[:,None]*u2; R=(q@dr.T).max(0); R=gf(R,1.5,mode='wrap')+marg; return o+dr*R[:,None],e,o,dr,R
def W_mun(M,l): W=np.zeros((len(M['P']),28)); W[:,HU('lowerarm_'+l)]=.35; W[:,HU('hand_'+l)]=.65; M['W']=W; return M
def pulseras(): return x(fin(junta_m(*[W_mun(hoja(tubo(muneca('r',d,0,m)[0],r,6,True)[0]),'r') for d,m,r in((.02,.05,.022),(.10,.035,.022),(.18,.055,.030),(.27,.04,.022))]),VPF,[900,340,80],tapar=False,err=.4),tex='',orden=9.8)
def correa(l,d,w,marg): C_,e,o,dr,R=muneca(l,d,0,marg,NA=24); P=np.stack([np.r_[C_,C_[:1]]+e*(k*w)+np.r_[dr,dr[:1]]*(.015*(1-k*k)) for k in np.linspace(-1,1,5)],1); return W_mun(hoja(P),l)
def reloj_correa(): return x(fin(correa('l',.12,.055,.02),VPF,[220,110,40],tapar=False,err=.4),tex='',orden=9.8)
def reloj(): # la caja, por fuera de la muñeca
    C_,e,o,dr,R=muneca('l',.12,0,.03,NA=24); i=(dr@np.array([1.,0,.15])).argmax(); n=dr[i]; c_=C_[i]; a,u=e,np.cross(n,e); A=np.linspace(0,2*PI,21); P=np.stack([c_+a*(np.cos(A)*r)[:,None]+u*(np.sin(A)*r)[:,None]+n*h for r,h in((.125,-.02),(.13,.035),(.115,.05),(.10,.045),(.0,.045))]); return x(fin(W_mun(hoja(P),'l'),VPF,[200,90,30],tapar=False,err=.4),tex='',orden=9.9)
# ---------------- bolsos ----------------
def caja(c_,ex,ey,ez,tam,k=4.,tap=0.,n=22,m=13): # caja de cantos redondos (ex ancho, ey alto, ez fondo)
    u,v=np.meshgrid(np.linspace(-PI,PI,2*n+1),np.linspace(-PI/2,PI/2,m)); sp=lambda t:np.sign(t)*abs(t)**(2/k); X=sp(np.cos(v))*sp(np.cos(u)); Z=sp(np.cos(v))*sp(np.sin(u)); Y=sp(np.sin(v)); f=1-tap*Y; P=np.array(c_)+ex*(X*tam[0]*f)[...,None]+ey*(Y*tam[1])[...,None]+ez*(Z*tam[2]*f)[...,None]; return P,np.stack([.5+X*.45*np.sign(Z+1e-9),.5+Y*.48],2)
def bol(M,V,tris,orden=8.8,**k): return x(fin(M,V,tris,tapar=False,err=.5),tex='',orden=orden,**k)
TR=sinbrazos(VPF[:13380],VPF); _TRk=np.concatenate([TR,sinbrazos(P1['blusa_f']['pos'],VPF)])
def rayo(o,D,marg,PT=None,per=.14): PT=_TRk if PT is None else PT; q=PT-o; al=q@D.T; pe=np.sqrt(np.maximum(0,(q**2).sum(1)[:,None]-al**2)); return np.where((pe<per)&(al>0),al,0).max(0)+marg
def correa_plana(C_,n,w,cerr=False,h='pelvis'): t=un(np.gradient(C_,axis=0)); la=un(np.cross(t,n)); v=np.linspace(-1,1,5); P=C_[:,None]+la[:,None]*(v*w)[None,:,None]+n[:,None]*(.02*(1-v**2))[None,:,None]; return rejilla(P,UV(len(C_),5),pesos(P,VPF,40,.3))
HB=np.array([1.12,.05,1.02]) # dónde cuelga la bandolera: cadera izquierda, algo delante
def bandolera_correa():
    A=np.array([-.62,5.06,.10]); B_=HB+[0,.42,-.75]; o=(A+B_)/2; e1=un(A-B_); e2=un(np.cross(e1,np.cross(np.array([0,0,1.]),e1))); a=np.linspace(-PI,PI,74); D=np.cos(a)[:,None]*e1+np.sin(a)[:,None]*e2; r=gf(rayo(o,D,.09),2.,mode='wrap'); C_=o+D*r[:,None]; return bol(correa_plana(C_,D,.055),VPF,[620,260,70],8.7,sobre=1)
def bandolera():
    n=un(np.array([.62,0,.80])); ey=np.array([0,1.,0]); ex=np.cross(ey,n); r=rayo(np.array([0,.05,.25]),un(np.array([[HB[0],0,HB[2]-.25]])),.0,per=.3)[0]; c_=np.array([0,-.12,.25])+un(np.array([HB[0],0,HB[2]-.25]))*(r+.24); P,uv=caja(c_,ex,ey,n,(.62,.46,.20),5.); M=[rejilla(P,uv,rigido(P.shape[0]*P.shape[1],'pelvis').reshape(P.shape[:2]+(28,)))]; t=np.linspace(0,1,9); v=np.linspace(-1,1,17); T_,V_=np.meshgrid(t,v,indexing='ij'); yy=np.interp(T_,[0,.2,.3,1],[.44,.50,.46,-.16-.0]); yy=np.where(T_>.3,yy+.16*(abs(V_)**3)*(T_-.3)/.7,yy); zz=np.interp(T_,[0,.2,.3,1],[-.18,-.02,.20,.225]); Q=c_+ex*(V_*.635)[...,None]+ey*yy[...,None]+n*zz[...,None]; M.append(hoja(Q,'pelvis')); return bol(junta_m(*M),VPF,[900,320,80],sobre=1)
def bandolera_cierre(): n=un(np.array([.62,0,.80])); r=rayo(np.array([0,.05,.25]),un(np.array([[HB[0],0,HB[2]-.25]])),.0,per=.3)[0]; c_=np.array([0,-.12,.25])+un(np.array([HB[0],0,HB[2]-.25]))*(r+.24); q=bola(np.zeros(3),1.,'pelvis',9,6); a,u,n=ejes(n); P=q['P']; q['P']=c_+n*.235+u*(-.10)+a*(P[:,[0]]*.075)+u*(P[:,[1]]*.055)+n*(P[:,[2]]*.03); return bol(q,VPF,[90,50,20],8.9,sobre=1)
MA=lambda l:AF['dedos1_'+l][0]*.55+AF['dedos2_'+l][0]*.45 # donde agarra
def asa(c_,a,u,w,h,r,n=22): t=np.linspace(0,PI,n)[:,None]; return hoja(tubo(c_+a*(-np.cos(t)*w)+u*(np.sin(t)**.8*h),r,6)[0],'hand_l')
def de_mano(): # bolso de asas cortas, en la mano izquierda
    g=MA('l'); a,u,n=np.array([0,0,1.]),np.array([0,1.,0]),np.array([1.,0,0]); c_=g+[.02,-1.02,0]; P,uv=caja(c_,a,u,n,(.62,.44,.22),5.,.10); M=[hoja(P,'hand_l',uv)]
    for s in(1,-1): M.append(asa(c_+u*.40+n*(s*.10),a,u,.30,.62,.030))
    return bol(junta_m(*M),VPF,[1100,360,90],mano='l')
def de_mano_cierre(): g=MA('l'); c_=g+[.02,-1.02,0]; q=bola(np.zeros(3),1.,'hand_l',9,6); P=q['P']; q['P']=c_+[0,.40,0]+P*[.05,.05,.07]; return bol(q,VPF,[90,50,20],8.9)
def cesta():
    g=MA('l'); c_=g+[.04,-1.30,0]; A,T_=np.meshgrid(np.linspace(0,2*PI,37),np.array([0,.02,.12,.35,.6,.85,1.,1.04,1.0,.6,.2])); k=np.array([0,.80,.86,.93,.98,1.02,1.05,1.0,.95,.88,.0])[:,None]*np.ones_like(A); y=np.array([-.36,-.36,-.33,-.18,0.,.16,.30,.32,.28,.0,-.20])[:,None]*np.ones_like(A); P=c_+np.stack([np.cos(A)*k*.42,y,np.sin(A)*k*.72],2); uv=np.stack([A/2/PI*.98+.01,(T_/1.04)*.9+.02],2); M=[hoja(P,'hand_l',uv),asa(c_+np.array([0,.26,0]),np.array([0,0,1.]),np.array([0,1.,0]),.70,1.05,.040)]; return bol(junta_m(*M),VPF,[1000,340,90],mano='l')
def mochila():
    q=TR[(abs(TR[:,0])<.5)&(abs(TR[:,1]-3.6)<.9)]; zb=q[:,2].min(); a,u,n=np.array([1.,0,0]),np.array([0,1.,0]),np.array([0,0,-1.]); c_=np.array([0,3.55,zb-.40]); P,uv=caja(c_,a,u,n,(.86,1.05,.40),4.5,.06); M=[hoja(P,'spine_03',uv)]; P2_,uv=caja(c_+n*.42+u*(-.38),a,u,n,(.62,.50,.16),4.5); M.append(hoja(P2_,'spine_03',uv)); M.append(hoja(tubo(c_+u*1.0+np.stack([-np.cos(np.linspace(0,PI,12))*.18,np.sin(np.linspace(0,PI,12))*.20,0*np.linspace(0,1,12)],1),.03,5)[0],'spine_03')); G=junta_m(*M); G['W'][:]=0; G['W'][:,HU('spine_03')]=.7; G['W'][:,HU('spine_02')]=.3; return bol(G,VPF,[1300,420,90],8.5,sobre=1)
def mochila_correas():
    M=[]; o=np.array([0,3.9,.05])
    for s in(1,-1):
        K_=np.array([[.50,4.55,-1.],[.62,5.2,-.45],[.74,5.45,.10],[.80,5.0,.75],[.92,4.3,1.0],[1.05,3.5,.85],[1.25,2.95,.25],[1.0,2.75,-.6],[.55,2.75,-1.]])*[s,1,1]; t=np.linspace(0,8,60); C_=gf(np.stack([np.interp(t,np.arange(9),K_[:,i]) for i in range(3)],1),2.5,axis=0,mode='nearest'); oo=np.stack([C_[:,0]*.55,np.clip(C_[:,1],2.6,4.3),0*C_[:,0]+.05],1); D=un(C_-oo); r=np.array([rayo(p,d[None],.05,per=.16)[0] for p,d in zip(oo,D)]); r=gf(r,2.5,mode='nearest'); C_=oo+D*r[:,None]; M.append(correa_plana(C_,D,.095))
    return bol(junta_m(*M),VPF,[900,340,90],8.2,sobre=1)
def abanico(k): # abierto, en la mano derecha; k: 0 país, 1 varillas
    g=MA('r'); h=AF['hand_r'][0]; e=un(g-h); lado=un(np.cross(e,[1.,0,0])); n=un(np.cross(lado,e)); N=26; a=np.linspace(-1.28,1.28,N*2+1); z=.022*(np.arange(N*2+1)%2*2-1); c_=g-e*.05; R=(.62,.80,1.0,1.18,1.30) if k==0 else (.0,.2,.45,.66); P=np.stack([c_+e*(np.cos(a)*r)[:,None]+lado*(np.sin(a)*r)[:,None]+n*(z*r)[:,None]*(1. if k==0 else .6) for r in R])
    if k: P=np.concatenate([P]);
    return bol(hoja(P,'hand_r',np.stack(np.meshgrid(np.linspace(0,1,N*2+1),np.linspace(.02,.98,len(R))),2)),VPF,[720 if k==0 else 420,240,70],8.8,mano='a')
FN6=dict(corona_flores=lambda:corona_flores(0),corona_flores2=lambda:corona_flores(1),corona_hojas=corona_hojas,flor_alta=flor_alta,ramillete=lambda:ramillete(0),ramillete2=lambda:ramillete(1),ramillete_hojas=ramillete_hojas,peinecillos=peinecillos,diadema=diadema,diadema_perlas=diadema_perlas,bandeau=bandeau,lazo_pelo=lazo_pelo,lazo_lado=lazo_lado,tocado=tocado,tocado_plumas=tocado_plumas,pamela=pamela,paja=paja,cinta_lazo=cinta_lazo,gorro=gorro,pompon=pompon,velo=velo,
 gafas_gato=lambda:cab(tubos(montura(*GA_),'head',5),[860,320,90],9.8,err=.3),cristales_gato=lambda:cab(lentes(*GA_),[180,90,40],9.7),gafas_grandes=lambda:cab(tubos(montura(*GR,cx=.315,cy=7.47,g=.022),'head',5),[860,320,90],9.8,err=.3),cristales_grandes=lambda:cab(lentes(*GR,cx=.315,cy=7.47),[180,90,40],9.7),
 aros_grandes=lambda:cab(aro_oreja(.34,.022),[420,180,60],9.8,err=.3),pen_flamenca=lambda:cab(pen_flamenca(),[620,220,60],9.8),pen_largos=lambda:cab(pen_largos(),[520,200,60],9.8),
 collar_bolas=collar_bolas,collar_largo=collar_largo,cadena=cadena,gargantilla=gargantilla,panuelo_cuello=panuelo_cuello,lazo_cuello=lazo_cuello,pajarita=pajarita,tapeta=tapeta,mantoncillo=mantoncillo,mantoncillo_fleco=mantoncillo_fleco,broche=broche,
 cinto_fino=lambda:cinto(1.48,1.72),cinto_ancho=lambda:cinto(1.18,1.98),hebilla_fina=lambda:heb(1.60,.15,.15,.028),hebilla_ancha=lambda:heb(1.58,.30,.34,.040),pulseras=pulseras,reloj_correa=reloj_correa,reloj=reloj,
 bandolera=bandolera,bandolera_correa=lambda:sin_brazo(bandolera_correa()),bandolera_cierre=bandolera_cierre,de_mano=de_mano,de_mano_cierre=de_mano_cierre,cesta=cesta,mochila=mochila,mochila_correas=lambda:sin_brazo(mochila_correas()),abanico=lambda:abanico(0),abanico_varillas=lambda:abanico(1))
def una6(n): return n,FN6[n]()
if __name__=='__main__': corre(FN6,una6,SAL+'adornos.pkl')
