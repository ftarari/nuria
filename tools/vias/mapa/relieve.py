import numpy as np, json, math, subprocess, os, io, concurrent.futures as cf
from PIL import Image, ImageFilter, ImageDraw
from scipy.interpolate import RBFInterpolator
from scipy.ndimage import map_coordinates, gaussian_filter
from shapely.geometry import shape, box, Polygon, MultiPolygon, LineString, MultiLineString
from shapely.ops import unary_union, transform
from nodos import *
C=json.load(open('coloca.json')); P=np.array(C['P']); P0=np.array([xy(N[k][1],N[k][2]) for k in C['ids']])
bord=np.array([(x,y) for x in np.linspace(-150,W+150,8) for y in np.linspace(-150,H+150,8) if x in(-150,W+150) or y in(-150,H+150)])
src=np.vstack([P0,bord]); dst=np.vstack([P,bord])
ida=RBFInterpolator(src,dst-src,kernel='thin_plate_spline',smoothing=400); vuelta=RBFInterpolator(dst,src-dst,kernel='thin_plate_spline',smoothing=400)
def pasa(x,y,z=None):
    q=np.array([xy(a,b) for a,b in zip(np.atleast_1d(x),np.atleast_1d(y))]); r=q+ida(q); return r[:,0],r[:,1]
print('ajuste estaciones', np.abs(P0+ida(P0)-P).max())
# relieve
Z=9; n=2**Z; tx=lambda lon:(lon+180)/360*n; ty=lambda lat:(1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*n
x0,x1,y0,y1=int(tx(LON0-.4)),int(tx(LON1+.4)),int(ty(LAT1+.4)),int(ty(LAT0-.4)); os.makedirs('teselas',exist_ok=True)
def baja(t):
    f=f'teselas/{t[0]}_{t[1]}.png'
    for _ in range(5):
        if os.path.exists(f) and os.path.getsize(f)>500: break
        subprocess.run(['curl','-sf','-o',f,f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{t[0]}/{t[1]}.png'])
    return t,np.asarray(Image.open(f).convert('RGB')).astype(np.float32)
big=np.zeros(((y1-y0+1)*256,(x1-x0+1)*256),np.float32)
with cf.ThreadPoolExecutor(8) as ex:
    for (a,b),im in ex.map(baja,[(a,b) for a in range(x0,x1+1) for b in range(y0,y1+1)]): big[(b-y0)*256:(b-y0+1)*256,(a-x0)*256:(a-x0+1)*256]=im[...,0]*256+im[...,1]+im[...,2]/256-32768
S=1.3; w,h=int(W*S),int(H*S)
gx,gy=np.meshgrid(np.linspace(0,W,60),np.linspace(0,H,64)); q=np.c_[gx.ravel(),gy.ravel()]; r=q+vuelta(q)
lon,lat=np.array([ll(a,b) for a,b in r]).T; px=(np.array([tx(v) for v in lon])-x0)*256; py=(np.array([ty(v) for v in lat])-y0)*256
yy,xx=np.meshgrid(np.linspace(0,63,h),np.linspace(0,59,w),indexing='ij')
PX=map_coordinates(px.reshape(64,60),[yy,xx],order=1); PY=map_coordinates(py.reshape(64,60),[yy,xx],order=1)
E=map_coordinates(gaussian_filter(big,1.2),[PY,PX],order=1); np.save('alt.npy',E)
print('altura',E.min(),E.max())
g=lambda f:transform(pasa,f)
def orden(s): return s
marco=box(LON0-.9,LAT0-.9,LON1+.9,LAT1+.9); vis=box(-30,-30,W+30,H+30)
d=json.load(open('../geo/ne_10m_admin_1_states_provinces.json')); reg={}
for f in d['features']:
    p=f['properties']
    if p['iso_a2']=='ES' and p.get('region') in('Andalucía','Extremadura'): reg.setdefault(p['region'],[]).append(shape(f['geometry']).buffer(0))
R={k:g(unary_union(v).segmentize(.05)) for k,v in reg.items()}
land=unary_union([shape(f['geometry']).buffer(0).intersection(marco) for f in json.load(open('../geo/ne_10m_land.json'))['features'] if shape(f['geometry']).intersects(marco)])
tierra=g(land.segmentize(.05)).buffer(0)
mar=vis.difference(tierra)
def path(geom,tol=.7,cerr=True):
    out=[]; gs=getattr(geom,'geoms',[geom])
    for p in gs:
        if p.is_empty or (cerr and p.geom_type!='Polygon'): continue
        for c in ([p.exterior,*p.interiors] if p.geom_type=='Polygon' else [p]):
            if cerr and Polygon(c).area<12: continue
            c=c.simplify(tol); o=list(c.coords); s=''; ax=ay=None
            for i,(x,y) in enumerate(o[:-1] if cerr else o):
                x,y=round(x),round(y)
                if i==0: s+=f'M{x} {y}'
                elif (x,y)!=(ax,ay): s+=f'l{x-ax} {y-ay}'.replace(' -','-')
                ax,ay=x,y
            out.append(s+('z' if cerr else ''))
    return ''.join(out)
rios={}
for n_ in('ne_10m_rivers_lake_centerlines','ne_10m_rivers_europe'):
    for f in json.load(open(f'../geo/{n_}.json'))['features']:
        if not f['geometry']: continue
        nm=f['properties'].get('name'); s=shape(f['geometry'])
        if nm in('Guadalquivir','Guadiana','Tajo','Tejo','Genil','Zújar','Tiétar','Alagón','Guadiana Menor','Guadalimar') and s.intersects(marco): rios.setdefault({'Tejo':'Tajo'}.get(nm,nm),[]).append(s.intersection(marco))
RV={}
for k,v in rios.items():
    u=unary_union([g(s.segmentize(.05)) for s in v]).intersection(vis).intersection(tierra.buffer(2)); u=unary_union(u)
    from shapely.ops import linemerge
    u=linemerge(u) if u.geom_type=='MultiLineString' else u
    RV[k]=path(u,.7,False)
A,X=R['Andalucía'],R['Extremadura']; juego=unary_union([A.buffer(1.5),X.buffer(1.5)]).buffer(-1.5)
fuera=vis.difference(juego).intersection(tierra)
raya=A.buffer(2).intersection(X.boundary)
out={'W':W,'H':H,'mar':path(mar,.6),'fuera':path(fuera,.9),'costa':path(tierra.boundary.intersection(vis.buffer(-1)),.6,False),'borde':path(juego.boundary.difference(tierra.boundary.buffer(4)).intersection(vis),.9,False),'raya':path(raya,.9,False),'rios':RV}
json.dump(out,open('trazos.json','w'),ensure_ascii=False); print({k:len(v) if isinstance(v,str) else v if not isinstance(v,dict) else {a:len(b) for a,b in v.items()} for k,v in out.items()})
# pintura
e=np.clip(E,0,3000); stops=[(0,(233,232,205)),(120,(231,231,199)),(300,(236,228,192)),(600,(233,214,170)),(1000,(221,193,146)),(1500,(203,170,127)),(2200,(196,172,146)),(2900,(247,243,238))]
xs=[s[0] for s in stops]; col=np.stack([np.interp(e,xs,[s[1][i] for s in stops]) for i in range(3)],-1)
z=gaussian_filter(e,1.1)*.045; dy,dx=np.gradient(z); nx,ny,nz=-dx,-dy,np.ones_like(z); m=np.sqrt(nx**2+ny**2+1); lx,ly,lz=-.55,-.6,.58
s=(nx*lx+ny*ly+nz*lz)/m/lz; s=np.clip(s,.35,1.5); k=1+(s-1)*.42
col=col*k[...,None]; col=np.where(k[...,None]<1,col*np.array([.985,.98,1.0]),col)
im=Image.fromarray(np.clip(col,0,255).astype(np.uint8)); im.save('relieve.png')
for q_ in(60,72): im.save(f'relieve{q_}.webp',quality=q_,method=6); print(q_,os.path.getsize(f'relieve{q_}.webp'))
