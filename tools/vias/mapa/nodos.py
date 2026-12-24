import math
N={ # id: (nombre, lon, lat)
'pla':('Plasencia',-6.09,40.03),'tru':('Trujillo',-5.88,39.46),'val':('Valencia de Alcántara',-7.24,39.41),'cac':('Cáceres',-6.37,39.47),
'bad':('Badajoz',-6.97,38.88),'mer':('Mérida',-6.34,38.92),'ser':('Villanueva de la Serena',-5.80,38.98),'cab':('Cabeza del Buey',-5.22,38.72),
'zaf':('Zafra',-6.42,38.42),'lle':('Llerena',-6.01,38.24),'gua':('Guadalcanal',-5.82,38.09),'pen':('Peñarroya',-5.27,38.30),'poz':('Pozoblanco',-4.85,38.38),
'jab':('Jabugo',-6.73,37.92),'rio':('Riotinto',-6.59,37.69),'hue':('Huelva',-6.95,37.26),'sev':('Sevilla',-5.99,37.39),'lor':('Lora',-5.53,37.66),
'cor':('Córdoba',-4.78,37.88),'eci':('Écija',-5.08,37.54),'and':('Andújar',-4.05,38.04),'lin':('Linares',-3.64,38.10),'jae':('Jaén',-3.79,37.77),
'utr':('Utrera',-5.78,37.18),'osu':('Osuna',-5.10,37.24),'pue':('Puente Genil',-4.77,37.39),'ant':('Antequera',-4.56,37.02),'mal':('Málaga',-4.42,36.72),
'gra':('Granada',-3.60,37.18),'mot':('Motril',-3.52,36.75),'gdx':('Guadix',-3.14,37.30),'baz':('Baza',-2.77,37.49),'hov':('Huércal-Overa',-1.94,37.39),
'alm':('Almería',-2.46,36.84),'jer':('Jerez',-6.14,36.69),'cad':('Cádiz',-6.29,36.53),'ron':('Ronda',-5.17,36.74),'alg':('Algeciras',-5.45,36.13)}
# a, b, año de apertura (0: imaginada)
V=[('pla','cac',1893),('pla','tru',0),('cac','tru',0),('cac','val',1880),('cac','mer',1884),('val','bad',0),('bad','mer',1864),('mer','ser',1865),('tru','ser',0),
('ser','cab',1866),('mer','zaf',1879),('bad','zaf',0),('zaf','lle',1880),('zaf','jab',1889),('lle','gua',1885),('lle','cab',0),('gua','pen',1895),('gua','sev',1885),
('gua','lor',0),('cab','pen',1868),('pen','cor',1873),('pen','poz',-1),('poz','cor',0),('poz','and',0),('jab','hue',1889),('jab','rio',0),('jab','gua',0),('rio','hue',1875),('rio','sev',0),
('hue','sev',1880),('sev','lor',1859),('lor','cor',1859),('sev','utr',1860),('utr','jer',1860),('jer','cad',1861),('jer','ron',0),('cad','alg',0),('alg','ron',1892),
('ron','ant',1891),('utr','osu',1875),('osu','ant',1878),('osu','eci',1879),('eci','cor',1885),('cor','pue',1865),('pue','ant',1865),('eci','pue',0),('pue','jae',1893),
('ant','mal',1865),('ant','gra',1874),('ron','mal',0),('alg','mal',0),('mal','mot',0),('mot','gra',0),('mot','alm',0),('jae','gdx',0),('gra','gdx',1904),('gdx','alm',1895),
('gdx','baz',1907),('baz','hov',1894),('hov','alm',0),('gdx','lin',1899),('baz','lin',0),('jae','lin',1893),('jae','and',1881),('and','cor',1866),('and','lin',1866)]
LON0,LON1,LAT0,LAT1=-7.62,-1.62,35.93,40.27
K=1000/((LON1-LON0)*math.cos(math.radians(38.1))); EST=1.17
def xy(lon,lat): return ((lon-LON0)*math.cos(math.radians(38.1))*K,(LAT1-lat)*K*EST)
def ll(x,y): return (x/K/math.cos(math.radians(38.1))+LON0, LAT1-y/K/EST)
W,H=1000,round((LAT1-LAT0)*K*EST)
