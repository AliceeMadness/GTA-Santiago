# Fichas de fachadas (fachadas_modelo.txt) + claves de pared (datos/fachadas.json.gz) -> web/data/modelos.json.gz
import gzip,json,re
from pathlib import Path
T=Path(__file__).resolve().parent
F=json.loads(gzip.open(T/'datos/fachadas.json.gz').read());K=list(F['f']);M={}
hx=lambda s:[int(s[i:i+2],16) for i in(0,2,4)] if len(s)==6 else [int(c*2,16) for c in s]
for l in (T/'fachadas_modelo.txt').read_text(encoding='utf8').splitlines():
    if not l or l[0]=='#':continue
    n,m,f=l.split('|');p=m.split();c=p[1].split('+');R=[]
    for r in f.split('/'):
        r,_,k=r.partition('*');cs=[[a,int(d) if d else 1,1 if q else 0] for a,q,d in re.findall(r"([a-zA-Z.])('?)(\d?)",r)]
        assert sum(1+(d>1)+q for a,d,q in cs)==len(r),(n,r)
        R+=[cs]*int(k or 1)
    M[','.join(f'{float(v):.2f}' for v in n.split(',')) if ',' in n else K[int(n)]]=[p[0],hx(c[0]),hx(c[-1]),p[2] if len(p)>2 else '',R]
print(len(M),'fachadas de',len(K))
with gzip.GzipFile(T.parent/'web/data/modelos.json.gz','wb',9,mtime=0) as g:g.write(json.dumps({'m':M,'c':F['c']},separators=(',',':')).encode())
