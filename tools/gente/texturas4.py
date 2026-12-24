# Lámina de pelo largo: mechones de la raíz (arriba) a la punta (abajo). A la izquierda lo claro y lo oscuro; a la derecha, dónde hay pelo
from texturas import *
def franja(rng,n,hilos,largo,onda=0.): # ruido muy estirado a lo largo del pelo
    a=rng.normal(size=(n,n)); a=nd.gaussian_filter(a,(largo,hilos),mode=['reflect','wrap']); return a/a.std()
def peinado():
    n=1024; rng=np.random.default_rng(7); y,x=np.mgrid[0:n,0:n]/n
    f=.34*franja(rng,n,1.1,150)+.42*franja(rng,n,3.2,230)+.45*franja(rng,n,11,320); f/=f.std(); tono=np.clip(.50+.155*f,0,1)
    tono*=1-.42*np.exp(-y*16)-.18*np.clip((y-.72)/.28,0,1) # más oscuro en la raíz y un poco en las puntas
    # hasta dónde llega cada pelo: por mechones, y dentro de cada mechón, pelo a pelo
    def nivel(s,sem): a=nd.gaussian_filter1d(np.random.default_rng(sem).normal(size=n),s,mode='wrap'); o=np.argsort(np.argsort(a)); return o/n
    m=.55*nivel(26,1)+.28*nivel(8,2)+.17*nivel(1.6,3); m=(m-m.min())/(m.max()-m.min()); fin=.735+.265*m; ini=.026*nivel(1.1,4)*(.45+.55*nivel(14,5))
    ta=np.clip((fin[None]-y)*22,-1,1)*.5+.5; ra=np.clip((y-ini[None])*110,-1,1)*.5+.5; hueco=np.clip((y-.62)/.3,0,1)*np.clip(franja(rng,n,2.2,120)-1.15,0,1)*.8; A=np.minimum(ta,ra)*(1-hueco); A[y>.996]=0; A[y<.0015]=0
    im=np.block([[tono*225,A*255]]); Image.fromarray(np.clip(im,0,255).astype('u1')).resize((1024,512),Image.LANCZOS).save(OUT+'pelo_mechas.webp',quality=74,method=6); print('mechas',os.path.getsize(OUT+'pelo_mechas.webp'))
def plisado(): # tablas de la falda plisada: 36 a la vuelta, planchadas arriba y más sueltas abajo
    v,u=np.mgrid[0:512,0:512]/511.; q=(u*36+.5)%1.; b=np.clip(q/.10,0,1); som=.78+.27*b-.10*q; can=np.exp(-((q-.02)/.035)**2)+np.exp(-((q-1.)/.02)**2); nx=127.5-(q-.5)*58+can*30; sh=152*som*(1-.22*can)*(1-.25*np.exp(-v*22)); ma=np.full_like(sh,255.); im=np.block([[nx,np.full_like(nx,127.5)],[sh,ma]]); Image.fromarray(np.clip(im,0,255).astype('u1')).save(OUT+'plisado.webp',quality=80,method=6); print('plisado',os.path.getsize(OUT+'plisado.webp'))
if __name__=='__main__': peinado(); plisado()
