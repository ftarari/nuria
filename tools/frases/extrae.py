# 1. Parte los corales del corpus de music21 en frases, de calderón a calderón, y las deja en frases.json. Ver LEEME.md
import sys,glob,os,json,zipfile,re
from concurrent.futures import ProcessPoolExecutor
from music21 import common,converter,note,chord,stream,meter,key,expressions,bar
D=os.path.join(str(common.getCorpusFilePath()),'bach')
FIG={4:'w',3:'h.',2:'h',1.5:'q.',1:'q',0.75:'e.',0.5:'e',0.25:'s'}
def nom(p): return p.step+{0:'',1:'#',-1:'b',2:'##',-2:'bb'}[int(p.alter)]+str(p.octave)
def uno(f):
    o=os.path.basename(f)[:-4]
    try:
        r=re.findall(r'<rights[^>]*>([^<]*)',''.join(zipfile.ZipFile(f).read(n).decode('utf8','ignore') for n in zipfile.ZipFile(f).namelist() if n.endswith('.xml') and 'META' not in n))
        s=converter.parse(f)
        ps=[p for p in s.parts]
        if len(ps)!=4: return (o,'partes %d'%len(ps),r,[])
        res=[]
        ks=[k for k in ps[1].recurse().getElementsByClass(key.KeySignature)]; ts=[t for t in ps[1].recurse().getElementsByClass(meter.TimeSignature)]
        if len({(t.numerator,t.denominator) for t in ts})!=1 or len({k.sharps for k in ks})!=1: return (o,'cambia',r,[])
        T=ts[0]; arm=ks[0].sharps
        ms=[list(p.getElementsByClass(stream.Measure)) for p in ps]
        if len({len(m) for m in ms})!=1: return (o,'compases',r,[])
        # notas por voz: (inicio absoluto, compas, pos, dur, nombre, ligada, fermata)
        V=[]
        for p in ps:
            l=[]
            for m in p.getElementsByClass(stream.Measure):
                for n in m.recurse().notesAndRests:
                    if n.duration.isGrace: return (o,'gracia',r,[])
                    if isinstance(n,chord.Chord): n0=n.sortAscending()[-1]; pit=n0.pitch
                    elif n.isRest: pit=None
                    else: pit=n.pitch
                    a=float(m.offset+n.getOffsetInHierarchy(m)); q=float(n.quarterLength)
                    lig=n.tie.type if (not n.isRest and n.tie) else ''
                    l.append([a,m.number,q,nom(pit) if pit else 'r',lig,any(isinstance(e,expressions.Fermata) for e in n.expressions)])
            V.append(l)
        ini=[float(m.offset) for m in ms[0]]
        ferm=sorted({x[0]+x[2] for x in V[0] if x[5]})
        fin=max(x[0]+x[2] for x in V[0])
        cort=[0.0]+[f for f in ferm if f<fin-0.01]+[fin]
        k=s.analyze('key')
        tit=(s.metadata.title or '') if s.metadata else ''
        for i in range(len(cort)-1):
            a,z=cort[i],cort[i+1]; 
            if z-a<3 or z-a>18: continue
            vs=[]; ok=True
            for l in V:
                w=[]; t=a
                for x in l:
                    if x[0]<a-1e-6 and x[0]+x[2]>a+1e-6: ok=False
                    if x[0]<a-1e-6 or x[0]>=z-1e-6: continue
                    if x[0]+x[2]>z+1e-6: ok=False
                    if abs(x[0]-t)>1e-6: ok=False
                    # barra
                    if any(abs(x[0]-b)<1e-6 for b in ini) and x[0]>a+1e-6: w.append('|')
                    if x[2] not in FIG: ok=False; break
                    w.append(x[3]+':'+FIG[x[2]]+('~' if x[4] in('start','continue') else '')); t=x[0]+x[2]
                vs.append(' '.join(w))
            if not ok: continue
            # posicion en el compas
            b=max([y for y in ini if y<=a+1e-6]); pos=a-b
            j=ini.index(b); largo=T.barDuration.quarterLength; prim=ini[j+1]-b if j+1<len(ini) else largo
            falta=(largo-prim) if j==0 else 0
            res.append(dict(o=o,i=i,t=tit,arm=arm,ton=k.tonic.name,modo=k.mode,c=[T.numerator,T.denominator],pos=pos+falta,v=vs,ult=i==len(cort)-2))
        return (o,'ok',r,res)
    except Exception as e: return (o,'ERR '+repr(e)[:80],[],[])
if __name__=='__main__':
    fs=sorted(glob.glob(D+'/*.mxl'))
    with ProcessPoolExecutor() as ex: R=list(ex.map(uno,fs,chunksize=6))
    from collections import Counter
    print(Counter(x[1] for x in R)); print(Counter(tuple(x[2]) for x in R).most_common(5))
    A=[y for x in R for y in x[3]]; print(len(A)); json.dump(A,open('frases.json','w'))
    for y in A[:4]: print(y)
