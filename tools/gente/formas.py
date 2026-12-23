# Formas que se pueden mezclar: complexión, edad, altura y rasgos de la cara. Referencia: mujer joven media
from arma import *
C=pickle.load(open(SAL+'cuerpo.pkl','rb')); JB=C['base']
ex='expression/units/caucasian/'
def M(**k): return macro(**k)-(macro(gen=k.get('gen',0)))
F0=FA; MM=MA-F0
CU={'hombre':MM,'nina':macro(0,.1875)-F0,'nino':macro(1,.1875)-MA,'vieja':macro(0,1)+AF*.7-F0,'viejo':macro(1,1)+AM-MA,
 'f_flaca':M(gen=0,peso=0),'f_gorda':M(gen=0,peso=1),'m_flaco':M(gen=1,peso=0),'m_gordo':M(gen=1,peso=1),
 'f_floja':M(gen=0,mus=0),'f_fuerte':M(gen=0,mus=1),'m_flojo':M(gen=1,mus=0),'m_fuerte':M(gen=1,mus=1),
 'f_baja':M(gen=0,alto=0),'f_alta':M(gen=0,alto=1),'m_bajo':M(gen=1,alto=0),'m_alto':M(gen=1,alto=1),'pecho_menos':M(gen=0,pecho=0),'pecho_mas':M(gen=0,pecho=1)}
def S(*p):
    d=np.zeros((19158,3))
    for x in p:
        k=1.
        if isinstance(x,tuple): x,k=x
        for y in ([x.replace('*','l'),x.replace('*','r')] if '*' in x else [x]): d+=k*target(y)
    return d
CARA={'cara_redonda':S('head/head-round'),'cara_ovalada':S('head/head-oval'),'cara_cuadrada':S('head/head-square'),'cara_triangular':S('head/head-invertedtriangular'),'cara_larga':S('head/head-rectangular'),
 'cara_llena':S('head/head-fat-incr'),'cara_delgada':S('head/head-fat-decr'),'cabeza_menos':S('head/head-scale-horiz-decr'),'cabeza_mas':S('head/head-scale-horiz-incr'),
 'nariz_menos':S(('nose/nose-scale-horiz-decr',.7),('nose/nose-scale-depth-decr',.8),('nose/nose-scale-vert-decr',.6)),'nariz_mas':S(('nose/nose-scale-horiz-incr',.6),('nose/nose-scale-depth-incr',.8),('nose/nose-scale-vert-incr',.6)),
 'nariz_ancha':S('nose/nose-width3-incr',('nose/nose-nostrils-width-incr',.7),('nose/nose-point-width-incr',.7)),'nariz_fina':S('nose/nose-width3-decr',('nose/nose-nostrils-width-decr',.7),('nose/nose-point-width-decr',.7)),
 'nariz_aguilena':S('nose/nose-hump-incr',('nose/nose-curve-convex',.6)),'nariz_respingona':S('nose/nose-point-up',('nose/nose-curve-concave',.7)),'nariz_caida':S('nose/nose-point-down'),
 'menton_menos':S('chin/chin-prominent-decr',('chin/chin-height-decr',.7)),'menton_mas':S('chin/chin-prominent-incr',('chin/chin-height-incr',.7)),'menton_ancho':S('chin/chin-width-incr','chin/chin-bones-incr'),'menton_fino':S('chin/chin-width-decr','chin/chin-bones-decr'),
 'pomulos_mas':S('cheek/*-cheek-bones-incr'),'mejillas_menos':S('cheek/*-cheek-volume-decr'),'mejillas_mas':S('cheek/*-cheek-volume-incr'),
 'ojos_menos':S('eyes/*-eye-scale-decr'),'ojos_mas':S('eyes/*-eye-scale-incr',('eyes/*-eye-height2-incr',.5)),'ojos_juntos':S('eyes/*-eye-trans-in'),'ojos_separados':S('eyes/*-eye-trans-out'),
 'ojos_caidos':S('eyes/*-eye-corner2-down'),'ojos_rasgados':S('eyes/*-eye-corner2-up'),'parpado':S('eyes/*-eye-eyefold-down','eyes/*-eye-eyefold-convex'),'ojeras':S('eyes/*-eye-bag-incr','eyes/*-eye-bag-out'),
 'cejas_bajas':S('eyebrows/eyebrows-trans-down'),'cejas_altas':S('eyebrows/eyebrows-trans-up'),'cejas_arco':S('eyebrows/eyebrows-angle-up'),'cejas_tristes':S('eyebrows/eyebrows-angle-down'),
 'boca_menos':S('mouth/mouth-scale-horiz-decr'),'boca_mas':S('mouth/mouth-scale-horiz-incr'),'labios_finos':S('mouth/mouth-upperlip-volume-decr','mouth/mouth-lowerlip-volume-decr',('mouth/mouth-upperlip-height-decr',.6),('mouth/mouth-lowerlip-height-decr',.6)),'labios_gruesos':S('mouth/mouth-upperlip-volume-incr','mouth/mouth-lowerlip-volume-incr',('mouth/mouth-upperlip-height-incr',.6),('mouth/mouth-lowerlip-height-incr',.6)),
 'orejas_mas':S('ears/*-ear-scale-incr'),'orejas_soplillo':S('ears/*-ear-wing-incr'),'frente_mas':S('forehead/forehead-scale-vert-incr'),'frente_menos':S('forehead/forehead-scale-vert-decr'),'papada':S('neck/neck-double-incr'),'arrugas':S('head/head-age-incr'),'cuello_mas':S('neck/neck-scale-horiz-incr'),'cuello_menos':S('neck/neck-scale-horiz-decr'),
 'sonrisa':S(ex+'mouth-corner-puller'),'parpadeo':S(ex+'eye-left-closure',ex+'eye-right-closure'),'boca_abierta':S(ex+'mouth-open'),'cejas_arriba':S(ex+'eyebrows-left-up',ex+'eyebrows-right-up'),'mejilla_sonrisa':S(ex+'eye-left-slit',ex+'eye-right-slit')}
def juntas(V): a=articula(V); return np.array([a[h][0] for h in HUESOS]+[a['dedos2_l'][1],a['dedos2_r'][1],a['head'][1]])
B0=b['v']+F0
import reposo
PB=reposo.posa(B0)[0]; PM=reposo.posa(B0+MM)[0]
def difer(k,d): return (reposo.posa(B0+MM+d)[0]-PM if k.startswith('m_') or k in('nino','viejo') else reposo.posa(B0+d)[0]-PB)
if __name__=='__main__':
    R=dict(base=PB[JB],jun=juntas(B0),cu={k:(difer(k,d)[JB],juntas(B0+d)-juntas(B0)) for k,d in CU.items()},ca={k:d[JB] for k,d in CARA.items()})
    for k,(d,j) in R['cu'].items(): print(k,abs(d).max().round(2),end=' · ')
    print(); 
    for k,d in R['ca'].items(): n=(abs(d).max(1)>.003).sum(); print(k,n,abs(d).max().round(2),end=' · ')
    pickle.dump(R,open(SAL+'formas.pkl','wb'))
