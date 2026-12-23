# Láminas de los trajes: encaje (mantilla, peineta y fleco) y volantes
from texturas import *
from PIL import ImageDraw
import piezas2 as p2, piezas3 as p3
rng=np.random.default_rng(11)
def flor_(d,x,y,r,g=255,n=6,h=0): # rosa de encaje
    for k in range(n): a=h+k*2*np.pi/n; px,py=x+np.cos(a)*r*.58,y+np.sin(a)*r*.58; d.ellipse([px-r*.40,py-r*.40,px+r*.40,py+r*.40],fill=g)
    for k in range(n): a=h+k*2*np.pi/n; px,py=x+np.cos(a)*r*.62,y+np.sin(a)*r*.62; d.ellipse([px-r*.15,py-r*.15,px+r*.15,py+r*.15],fill=120)
    d.ellipse([x-r*.26,y-r*.26,x+r*.26,y+r*.26],fill=g); d.ellipse([x-r*.12,y-r*.12,x+r*.12,y+r*.12],fill=90)
def hoja(d,x,y,a,l,g=255): t=np.linspace(0,1,12); w=np.sin(t*np.pi)*l*.22; c,s=np.cos(a),np.sin(a); d.polygon([(x+c*l*q-s*k,y+s*l*q+c*k) for q,k in zip(t,w)]+[(x+c*l*q+s*k,y+s*l*q-c*k) for q,k in zip(t[::-1],w[::-1])],fill=g); d.line([(x,y),(x+c*l,y+s*l)],fill=110,width=3)
def rama(d,P,g=255,ancho=7,cada=70,l=52):
    d.line([tuple(p) for p in P],fill=g,width=ancho,joint='curve'); s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]
    for i,q in enumerate(np.arange(cada*.6,s[-1],cada)): k=min(len(P)-2,np.searchsorted(s,q)); a=np.arctan2(*(P[k+1]-P[k])[::-1]); hoja(d,*P[k],a+(.9 if i%2 else -.9),l,g)
def mantilla_():
    W,H=1600,2080; y,x=np.mgrid[0:H,0:W]; tul=95+26*(np.cos(x*2*np.pi/26)+np.cos((x*.5+y*.866)*2*np.pi/26)+np.cos((x*.5-y*.866)*2*np.pi/26))/3; I=Image.fromarray(np.clip(tul,0,255).astype('u1')); d=ImageDraw.Draw(I)
    for cx,cy,r in((330,420,95),(880,300,75),(1180,700,90),(560,860,85),(200,1180,80),(900,1180,95),(1250,1330,70)): # ramos sueltos
        r*=.9; flor_(d,cx,cy,r,h=cx); 
        for k in range(3): a=k*2.09+cx; t=np.linspace(0,1,14)[:,None]; P=np.array([cx,cy])+np.array([np.cos(a),np.sin(a)])*r*t*1.0+np.array([np.cos(a+.9*1),np.sin(a+.9)])*r*1.6*t**2; rama(d,P,ancho=6,cada=46,l=44); flor_(d,*P[-1],r*.32,n=5)
    # cenefa ancha abajo y en el borde de delante
    b=W-250; yy=H-420
    for q in range(0,b+80,150): flor_(d,q,H-235,88,h=q*.01)
    for q in range(H-420,0,-150): flor_(d,W-150,q,66,h=q*.01)
    t=np.linspace(0,1,400); P=np.stack([t*(b+60),yy+26*np.sin(t*(b)/150*np.pi)],1); rama(d,P,ancho=9,cada=52,l=60); P=np.stack([W-285+20*np.sin(t*yy/150*np.pi),t*yy],1); rama(d,P,ancho=8,cada=52,l=46)
    d.line([(0,yy-70),(b,yy-70)],fill=235,width=8); d.line([(b-70,0),(b-70,yy-70)],fill=235,width=8)
    A=np.array(I).astype(float); n1,n2=75,75; ho=H-70-46*abs(np.sin(x*np.pi/n1)); ve=W-46-34*abs(np.sin(y*np.pi/n2)); fuera=(y>ho+46*0)|(x>ve); di=np.minimum(ho-y,ve-x); A=np.where((di>0)&(di<20),255,A); A=np.where((di>=20)&(di<44),np.where(((x//18+y//18)%2)==0,255,130),A); A[fuera]=0; return np.array(Image.fromarray(A.astype('u1')).resize((512,320),Image.LANCZOS)).astype(float)
def peineta_():
    W,H=1024,768; I=Image.new('L',(W,H),255); d=ImageDraw.Draw(I); y,x=np.mgrid[0:H,0:W]
    for k in range(9): cx=(k+.5)*W/9; d.polygon([(cx-30,H-150),(cx,H-205),(cx+30,H-150),(cx+18,H-60),(cx-18,H-60)],fill=0)
    for k in range(7): # calado de volutas
        cx=(k+.5)*W/7; cy=H*.52+20*np.cos((cx/W-.5)*3); d.ellipse([cx-54,cy-54,cx+54,cy+54],fill=0); flor_(d,cx,cy,50); d.ellipse([cx+W/14-17,cy-88,cx+W/14+17,cy-54],fill=0); d.ellipse([cx+W/14-17,cy+44,cx+W/14+17,cy+78],fill=0)
    for k in range(8): cx=(k+.5)*W/8; cy=H*.25; d.pieslice([cx-48,cy-64,cx+48,cy+64],180,360,fill=0); d.ellipse([cx-15,cy-34,cx+15,cy-4],fill=255); d.rectangle([cx-6,cy-64,cx+6,cy],fill=255)
    A=np.array(I).astype(float); A[y<34-30*abs(np.sin(x*np.pi/(W/12)))]=0; return np.array(Image.fromarray(A.astype('u1')).resize((256,192),Image.LANCZOS)).astype(float)
def fleco_():
    W,H=1024,768; y,x=np.mgrid[0:H,0:W].astype(float); per=16; f=y/H; am=np.clip((f-.3)/.7,0,1); des=np.repeat(nd.gaussian_filter1d(rng.normal(size=(1,W//per+3)),1.2,axis=1),per,1)[:, :W]*18*am; X=x+des; A=np.where(abs((X%per)-per/2)<per*.24,255.,0.)*(rng.random(W//per+4)[np.clip((X//per).astype(int),0,W//per+3)]*.10+.93>f); 
    m=f<.30; re=(abs(((x+y*.62)%64)-32)>25)|(abs(((x-y*.62)%64)-32)>25); A=np.where(m,np.where(re,255.,0.),A); A[y<14]=255; return np.array(Image.fromarray(A.astype('u1')).resize((256,192),Image.LANCZOS)).astype(float)
def encaje():
    A=np.zeros((512,512)); A[:320]=mantilla_(); A[320:,:256]=peineta_(); A[320:,256:]=fleco_(); L=np.full((512,512),104.); L[:320]=70+A[:320]*.18; L[320:,:256]=88+18*np.clip((A[320:,:256]-nd.gaussian_filter(A[320:,:256],2))/90,-1,1); L[320:,256:]=85+25*np.sin(np.arange(256)*1.57)[None]
    Image.fromarray(np.clip(np.block([[L,A]]),0,255).astype('u1')).save(OUT+'encaje.webp',quality=84,method=6); print('encaje',os.path.getsize(OUT+'encaje.webp'))
def volantes():
    v,u=np.mgrid[0:512,0:512]/511.; t=np.clip((v-.02)/.96,0,1); f=p3.onda((u*2-1)*np.pi,np.ones_like(t)); z=nd.gaussian_filter(rng.normal(size=(512,512)),(60,5),mode=['reflect','wrap']); z/=z.std(); fr=np.cos(u*2*np.pi*74+2.5*z)*np.exp(-t*5); h=z*.35*(t>0)+fr*1.3; nx=127.5-np.gradient(h,axis=1)*170; ny=127.5+np.gradient(h,axis=0)*170
    sh=150*(1+.20*f*t**.6+.06*fr-.38*np.exp(-t*9)*(v>.0)); pu=(t>.925); sh=np.where(abs(t-.925)<.006,sh*.72,sh); sh=np.where(pu,sh*1.04,sh); ma=np.where(pu,128.,255.); im=np.block([[nx,ny],[sh,ma]]); Image.fromarray(np.clip(im,0,255).astype('u1')).save(OUT+'volantes.webp',quality=76,method=6); print('volantes',os.path.getsize(OUT+'volantes.webp'))
if __name__=='__main__': encaje(); volantes()
