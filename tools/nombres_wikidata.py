# Nombres propios de cada tema sacados de Wikidata (pintores, cineastas y actores, futbolistas del Betis, óperas, pueblos, calles de Sevilla…).
# Solo sirven para dar por buena la palabra si Nuria la escribe: el juego no los propone.
# Uso: python3 tools/nombres_wikidata.py   (necesita conexión; escribe tools/data/nombres_temas.txt)
import json, os, re, time, unicodedata, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor

URL = 'https://query.wikidata.org/sparql'
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'data', 'nombres_temas.txt')
Q = {
'pintores':'SELECT ?l ?n WHERE { VALUES ?c {wd:Q29 wd:Q38 wd:Q4948 wd:Q172579 wd:Q148540 wd:Q80702 wd:Q153529} ?x wdt:P106 wd:Q1028181; wdt:P27 ?c; wikibase:sitelinks ?n; rdfs:label ?l. FILTER(?n>=18 && LANG(?l)="es") }',
'pintores2':'SELECT ?l ?n WHERE { VALUES ?m {wd:Q160112 wd:Q51252 wd:Q176251 wd:Q1376} ?w wdt:P195 ?m; wdt:P31 wd:Q3305213; wdt:P170 ?x; wikibase:sitelinks ?k. FILTER(?k>=4) ?x wikibase:sitelinks ?n; rdfs:label ?l. FILTER(?n>=15 && LANG(?l)="es") } GROUP BY ?l ?n',
'pelis':'SELECT ?x ?l ?n WHERE { ?x wdt:P31 wd:Q11424; wdt:P577 ?d; wikibase:sitelinks ?n. FILTER(?n>=32) FILTER(YEAR(?d)<=1975) ?x rdfs:label ?l. FILTER(LANG(?l)="es") } GROUP BY ?x ?l ?n',
'reparto':'SELECT ?l ?n (COUNT(DISTINCT ?x) AS ?k) WHERE { ?x wdt:P31 wd:Q11424; wdt:P577 ?d; wikibase:sitelinks ?s. FILTER(?s>=38) FILTER(YEAR(?d)<=1975) ?x wdt:P161|wdt:P57 ?a. ?a wikibase:sitelinks ?n; rdfs:label ?l. FILTER(?n>=30 && LANG(?l)="es") } GROUP BY ?l ?n',
'cine_es':'SELECT ?l ?n WHERE { ?x wdt:P31 wd:Q11424; wdt:P495 wd:Q29; wdt:P577 ?d; wikibase:sitelinks ?s. FILTER(?s>=6) FILTER(YEAR(?d)<=1980) ?x wdt:P161|wdt:P57 ?a. ?a wikibase:sitelinks ?n; rdfs:label ?l. FILTER(?n>=7 && LANG(?l)="es") } GROUP BY ?l ?n',
'betis':'SELECT ?l ?n ?s WHERE { ?x p:P54 ?st. ?st ps:P54 wd:Q8723. ?x wikibase:sitelinks ?n; rdfs:label ?l. FILTER(LANG(?l)="es") OPTIONAL{?st pq:P580 ?s} }',
'operas':'SELECT ?x ?l ?n ?cl WHERE { ?x wdt:P31/wdt:P279* wd:Q1344; wikibase:sitelinks ?n. FILTER(?n>=12) ?x rdfs:label ?l. FILTER(LANG(?l)="es") OPTIONAL{ ?x wdt:P86 ?c. ?c rdfs:label ?cl. FILTER(LANG(?cl)="es")} }',
'opera_dram':'SELECT ?x ?l ?n ?cl WHERE { ?x wdt:P31 wd:Q58483083; wdt:P7937 ?f; wikibase:sitelinks ?n. ?f wdt:P279* wd:Q1344. FILTER(?n>=12) ?x rdfs:label ?l. FILTER(LANG(?l)="es") OPTIONAL{ ?x wdt:P86 ?c. ?c rdfs:label ?cl. FILTER(LANG(?cl)="es")} }',
'cantantes':'SELECT ?l ?n WHERE { ?x wdt:P106 wd:Q2865819; wikibase:sitelinks ?n; rdfs:label ?l. FILTER(?n>=22 && LANG(?l)="es") }',
'compositores':'SELECT ?l ?n WHERE { ?x wdt:P106 wd:Q36834; wikibase:sitelinks ?n; wdt:P570 ?d; rdfs:label ?l. FILTER(?n>=55 && LANG(?l)="es") FILTER(YEAR(?d)<1980) }',
'compositores_es':'SELECT ?l ?n WHERE { ?x wdt:P106 wd:Q36834; wdt:P27 wd:Q29; wikibase:sitelinks ?n; wdt:P570 ?d; rdfs:label ?l. FILTER(?n>=9 && LANG(?l)="es") }',
'municipios':'SELECT ?l ?pl WHERE { VALUES ?p {wd:Q95088 wd:Q81978 wd:Q95015 wd:Q81803 wd:Q5798} ?x wdt:P31 wd:Q2074737; wdt:P131 ?p; rdfs:label ?l. ?p rdfs:label ?pl. FILTER(LANG(?l)="es" && LANG(?pl)="es") }',
'instrumentos':'SELECT ?l ?n WHERE { ?x wdt:P279 ?s. ?s wdt:P279* wd:Q34379. ?x wikibase:sitelinks ?n; rdfs:label ?l. FILTER(?n>=20 && LANG(?l)="es") } GROUP BY ?l ?n',
'clubes':'SELECT ?l ?n WHERE { VALUES ?lg {wd:Q324867 wd:Q35615} ?x wdt:P118 ?lg; wdt:P31 wd:Q476028; wikibase:sitelinks ?n; rdfs:label ?l. FILTER(LANG(?l)="es") }',
'imagineros':'SELECT ?l ?n WHERE { ?x wdt:P106 ?o; wikibase:sitelinks ?n; rdfs:label ?l. VALUES ?o {wd:Q18074503 wd:Q1281618} ?x wdt:P27 wd:Q29. ?x wdt:P19 ?b. ?b wdt:P131* wd:Q5783. FILTER(LANG(?l)="es") } LIMIT 800',
'barrios':'SELECT ?l WHERE { ?x wdt:P131* wd:Q8717; wdt:P31 ?t; rdfs:label ?l. VALUES ?t {wd:Q123705 wd:Q79007 wd:Q174782 wd:Q12280 wd:Q16970 wd:Q108325} FILTER(LANG(?l)="es") } LIMIT 900',
}
TEMAS = {
    'guadalcanal': ['municipios'], 'semanasanta': ['imagineros', 'barrios'], 'betis': ['betis', 'clubes'],
    'pintura': ['pintores', 'pintores2'], 'cine': ['pelis', 'reparto', 'cine_es'],
    'musica': ['operas', 'opera_dram', 'cantantes', 'compositores', 'compositores_es', 'instrumentos'],
}
FUERA = set('''the and von van der den des del las los les ein eine une für aus with for from mit con por para que its you his her all who was
not are has had sir mrs lord lady'''.split())


def norm(w):
    w = w.lower().replace('ñ', '\0')
    return ''.join(c for c in unicodedata.normalize('NFD', w) if unicodedata.category(c) != 'Mn').replace('\0', 'ñ')


def ask(sparql):
    for k in range(4):
        try:
            data = urllib.parse.urlencode({'query': sparql, 'format': 'json'}).encode()
            req = urllib.request.Request(URL, data=data, headers={'User-Agent': 'wordgame-build/1.0', 'Accept': 'application/sparql-results+json'})
            return json.load(urllib.request.urlopen(req, timeout=60))['results']['bindings']
        except Exception as e:
            err = e
            time.sleep(5 * (k + 1))
    raise err


def main():
    with ThreadPoolExecutor(3) as ex:
        rows = dict(zip(Q, ex.map(lambda k: ask(Q[k]), Q)))
    with open(OUT, 'w', encoding='utf-8') as fh:
        fh.write('# Palabras de los nombres propios de cada tema en Wikidata (CC0). Ver tools/nombres_wikidata.py\n')
        for t, qs in TEMAS.items():
            words = {norm(w) for q in qs for r in rows[q] for k in ('l', 'cl') if k in r for w in re.findall(r"[^\W\d_]+", r[k]['value'])}
            words = sorted(w for w in words if re.fullmatch('[a-zñ]{3,10}', w) and w not in FUERA)
            fh.write(t + '\t' + ' '.join(words) + '\n')
            print(t, len(words))


if __name__ == '__main__':
    main()
