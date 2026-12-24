# Personajes: cuerpo de MakeHuman (CC0) + ropa ajustada -> 3 niveles de detalle, un atlas por personaje.
# Uso: build_people.py [n personaje...]   (sin argumentos: todos). Necesita tools/raw/mh (ver fetch_people.sh)
import sys,os,json,glob,time,struct,math
from collections import defaultdict
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image
from scipy.spatial import cKDTree
HERE=os.path.dirname(os.path.abspath(__file__));MH=HERE+'/raw/mh/';OUT=os.path.abspath(HERE+'/../web')
A=1024                                             # lado del atlas
SKIN,UP,LOW,HAIR,SHOE,PACK,HAT,STAFF,PHONE,CUP,UMB,HIDEH=range(12)     # parte de cada vértice
BONES=['root','spine','chest','neck','head','claL','armL','forL','hanL','claR','armR','forR','hanR','thiL','shiL','fooL','toeL','thiR','shiR','fooR','toeR']
BI={b:i for i,b in enumerate(BONES)}
def near_bone(n,par):                              # hueso de MakeHuman -> esqueleto reducido
    while n:
        s=n[-1] if n[-2:] in('.L','.R') else '';b=n[:-2] if s else n
        r={'spine05':'root','spine04':'spine','spine03':'spine','spine02':'chest','spine01':'chest','neck01':'neck','neck02':'neck','neck03':'neck','head':'head','root':'root','pelvis':'root'}.get(b)
        if r:return BI[r]
        for k,v in(('clavicle','cla'),('shoulder01','cla'),('upperarm','arm'),('lowerarm','for'),('wrist','han'),('upperleg','thi'),('lowerleg','shi'),('foot','foo'),('toe','toe')):
            if b.startswith(k):return BI[v+s]
        n=par[n]
    return 0
# ---------- lectura ----------
def read_obj(f,group=None):
    v,t,fv,ft=[],[],[],[];g=None
    for l in open(f,encoding='utf8',errors='replace'):
        if l.startswith('v '):v.append([float(x) for x in l.split()[1:4]])
        elif l.startswith('vt '):t.append([float(x) for x in l.split()[1:3]])
        elif l.startswith('g '):g=l.split()[1]
        elif l.startswith('f ') and(group is None or g==group):
            q=[p.split('/') for p in l.split()[1:]];a=[int(p[0])-1 for p in q];b=[int(p[1])-1 if len(p)>1 and p[1] else 0 for p in q]
            for i in range(1,len(a)-1):fv.append((a[0],a[i],a[i+1]));ft.append((b[0],b[i],b[i+1]))
    return np.array(v),np.array(t if t else[[0,0]]),np.array(fv),np.array(ft)
def read_target(n):
    d=np.zeros((NB,3))
    for l in open(MH+'core/'+n+'.target',encoding='utf8'):
        if l[0]!='#' and l.strip():
            p=l.split();d[int(p[0])]=[float(x) for x in p[1:4]]
    return d
def read_clo(f):
    idx,w,o,sc,dele,mode=[],[],[],{},[],None
    for l in open(f,encoding='utf8',errors='replace'):
        p=l.split()
        if not p or p[0][0]=='#':continue
        if p[0]=='verts':mode='v';continue
        if p[0]=='delete_verts':mode='d';continue
        if p[0] in('x_scale','y_scale','z_scale'):sc[p[0][0]]=(int(p[1]),int(p[2]),float(p[3]));continue
        if p[0]=='obj_file':obj=p[1];continue
        try:float(p[0])
        except ValueError:mode=None if p[0].startswith('weight') else mode;continue
        if mode=='v':
            if len(p)==1:idx.append([int(p[0])]*3);w.append([1,0,0]);o.append([0,0,0])
            else:idx.append([int(x) for x in p[:3]]);w.append([float(x) for x in p[3:6]]);o.append([float(x) for x in p[6:9]] if len(p)>8 else[0,0,0])
        elif mode=='d':
            i=0
            while i<len(p):
                if i+2<len(p) and p[i+1]=='-':dele+=range(int(p[i]),int(p[i+2])+1);i+=3
                else:dele.append(int(p[i]));i+=1
    return dict(idx=np.array(idx),w=np.array(w,float),o=np.array(o,float),sc=sc,dele=dele,obj=os.path.dirname(f)+'/'+obj)
BV,BT,BF,BFT=read_obj(MH+'core/base.obj','body');NB=len(BV)
RIG=json.load(open(MH+'core/default.mhskel'));PAR={k:v['parent'] for k,v in RIG['bones'].items()}
WJ=json.load(open(MH+'core/default_weights.mhw'))['weights']
W=np.zeros((NB,len(BONES)));WF=defaultdict(lambda:np.zeros(NB))   # WF: pesos completos de dedos
for b,l in WJ.items():
    a=np.array(l);i=a[:,0].astype(int);np.add.at(W[:,near_bone(b,PAR)],i,a[:,1])
    if b.startswith('finger'):WF[b][i]=a[:,1]
W/=np.maximum(W.sum(1,keepdims=True),1e-9)
_t={}
def target(n):
    if n not in _t:_t[n]=read_target(n)
    return _t[n]
def rot(ax,a):
    ax=ax/np.linalg.norm(ax);K=np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]]);return np.eye(3)+math.sin(a)*K+(1-math.cos(a))*K@K
def joint(v,n):return v[RIG['joints'][n]].mean(0)
def body(sex,age,weight,race='caucasian'):
    """age: dict de pesos young/old/child; weight: -1..1"""
    v=BV.copy()
    for a,k in age.items():
        v+=k*target(f'{race if a=="young" else "caucasian"}-{sex}-{a}')
        n='maxweight' if weight>0 else 'minweight';t=abs(weight)
        v+=k*(t*target(f'universal-{sex}-{a}-averagemuscle-{n}')+(1-t)*target(f'universal-{sex}-{a}-averagemuscle-averageweight'))
    # dedos relajados
    for s in 'LR':
        for f in range(2,6):
            hs=[joint(v,f'finger{f}-{j}.{s}____head') for j in(1,2,3)];d=hs[1]-hs[0]
            # junta el dedo al corazón
            T3=RIG['joints'][f'finger3-3.{s}____tail'];T_=RIG['joints'][f'finger{f}-3.{s}____tail'];h3=joint(v,f'finger3-1.{s}____head');a_=v[T_].mean(0)-hs[0];b_=v[T3].mean(0)-h3;a_/=np.linalg.norm(a_);b_/=np.linalg.norm(b_);x_=np.cross(a_,b_);l_=np.linalg.norm(x_)
            if l_>1e-3:
                R=rot(x_,math.asin(min(1,l_))*.8);wf=sum(WF[f'finger{f}-{q}.{s}'] for q in(1,2,3))[:,None];v=v+wf*((v-hs[0])@R.T+hs[0]-v)
            side=joint(v,f'finger2-1.{s}____head')-joint(v,f'finger5-1.{s}____head');sg=1 if s=='L' else -1
            for j,ang in zip((1,2,3),(.34,.5,.35)):
                h=joint(v,f'finger{f}-{j}.{s}____head');w=sum(WF[f'finger{f}-{q}.{s}'] for q in range(j,4))[:,None]
                R=rot(side,ang);p=(v-h)@R.T+h;q_=(v-h)@R+h
                # el signo bueno es el que acerca la punta a la palma (hacia abajo/adentro)
                tip=RIG['joints'][f'finger{f}-3.{s}____tail'];v=v+w*((p if p[tip,1].mean()<q_[tip,1].mean() else q_)-v)
    return v
def fit(c,v):
    s=np.ones(3)
    for k,(a,b,d) in c['sc'].items():s['xyz'.index(k)]=abs(v[a]['xyz'.index(k)]-v[b]['xyz'.index(k)])/d
    if len(c['sc'])==1:s[:]=list(s)[0]
    return(v[c['idx']]*c['w'][:,:,None]).sum(1)+c['o']*s
def normals(v,f):
    n=np.zeros_like(v);c=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]])
    for i in range(3):np.add.at(n,f[:,i],c)
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
def ray_hits(o,d,tv,tmax):
    """¿algún rayo o+t*d (t en 0..tmax) corta los triángulos tv (n,3,3)?"""
    cen=tv.mean(1);rad=np.linalg.norm(tv-cen[:,None],axis=2).max();tr=cKDTree(cen);hit=np.full(len(o),np.inf);near=tr.query_ball_point(o+d*tmax/2,tmax/2+rad)
    ii=np.concatenate([np.full(len(q),i) for i,q in enumerate(near)]).astype(int)
    if not len(ii):return hit
    assert len(ii)<3e7,'demasiados pares';jj=np.concatenate([np.array(q,int) for q in near if len(q)]);O,D_,T=o[ii],d[ii],tv[jj]
    e1,e2=T[:,1]-T[:,0],T[:,2]-T[:,0];p=np.cross(D_,e2);det=(e1*p).sum(1);det=np.where(np.abs(det)<1e-12,1e-12,det);s=O-T[:,0];u=(s*p).sum(1)/det;q=np.cross(s,e1);vv=(D_*q).sum(1)/det;t=(e2*q).sum(1)/det
    ok=(u>=-.02)&(vv>=-.02)&(u+vv<=1.02)&(t>=-1e-4)&(t<=tmax);np.minimum.at(hit,ii[ok],t[ok]);return hit
def comps(f,n):
    p=np.arange(n)
    def fd(a):
        while p[a]!=a:p[a]=p[p[a]];a=p[a]
        return a
    for a,b,c in f:
        x,y,z=fd(a),fd(b),fd(c);p[y]=x;p[z]=x if x!=z else p[z]
    return np.array([fd(i) for i in range(n)])
# ---------- texturas ----------
def img(f,size=None,mode='RGBA'):
    im=Image.open(f).convert(mode)
    return np.asarray(im.resize((size,size),Image.LANCZOS) if size and im.size[0]!=size else im,np.float32)/255
def find(d,pat):
    g=[x for x in glob.glob(d+'/*') if pat in os.path.basename(x).lower() and x.lower().endswith(('png','jpg'))];return g[0] if g else None
def shade(d,size):                                  # luz de pliegues sacada del mapa de normales y del AO
    k=np.ones((size,size),np.float32);n=find(d,'norm') or find(d,'normal');a=find(d,'_ao')
    if n:
        m=img(n,size,'RGB');ny=m[...,1]*2-1;nz=np.clip(m[...,2]*2-1,0,1);k*=np.clip(.55+.45*nz+.42*ny,.35,1.4)
    if a:k*=.25+.75*img(a,size,'L')
    return k
def cloth_tex(d,diff,flat):
    t=img(diff);s=t.shape[0]
    if s>2048:t=img(diff,2048);s=2048
    k=shade(d,s);o=t.copy();o[...,:3]*=k[...,None]
    if flat:g=np.clip(k*.62,0,1);o=np.dstack([g,g,g,np.ones_like(g)])
    return np.clip(o,0,1)
# ---------- armado de una pieza: vértices por esquina única (v,uv) ----------
class Piece:
    def __init__(s,v,vt,f,ft,w,tex,part,dens=1.,alpha=False,two=False):
        key=f.astype(np.int64)*(len(vt)+1)+ft;u,inv=np.unique(key.ravel(),return_inverse=True)
        vi=u//(len(vt)+1);ti=u%(len(vt)+1);n=normals(v,f);s.v=v[vi];s.n=n[vi];s.w=w[vi];s.uv=vt[ti].copy();s.uv[:,1]=1-s.uv[:,1];s.f=inv.reshape(-1,3)
        s.tex=tex;s.part=np.full(len(vi),part) if np.isscalar(part) else part[vi];s.dens=dens;s.alpha=alpha
def swatch_piece(v,f,w,part,gray,col=None):
    """accesorio de color liso: la UV apunta a una escala de grises o a un color propio"""
    q=Piece(v,np.zeros((1,2)),f,np.zeros_like(f),w,None,part);q.sw=gray if np.isscalar(gray) else gray
    return q
# ---------- accesorios modelados ----------
def loft(rings,cap=True):
    m=len(rings[0]);v=np.concatenate(rings);f=[]
    for i in range(len(rings)-1):
        for k in range(m):a,b,c,d=i*m+k,i*m+(k+1)%m,(i+1)*m+(k+1)%m,(i+1)*m+k;f+=[(a,b,c),(a,c,d)]
    if cap:
        n=len(v);v=np.vstack([v,rings[0].mean(0),rings[-1].mean(0)]);L=(len(rings)-1)*m
        for k in range(m):f+=[(n,(k+1)%m,k),(n+1,L+k,L+(k+1)%m)]
    return v,np.array(f)
def rbox(c,h,e=.35,n=18,m=9):                         # superelipsoide (mochila, bolsillos)
    R=[];P=lambda x:np.sign(x)*np.abs(x)**e
    for i in range(m+1):
        p=-math.pi/2+math.pi*i/m;p=max(-1.555,min(1.555,p));a=np.linspace(0,2*math.pi,n,endpoint=False);R.append(np.stack([h[0]*P(np.cos(p))*P(np.sin(a)),np.full(n,h[1]*P(np.sin(p))),h[2]*P(np.cos(p))*P(np.cos(a))],1)+c)
    return loft(R)
def tube(p,r,n=8):
    p=np.array(p,float);R=[]
    for i in range(len(p)):
        t=p[min(i+1,len(p)-1)]-p[max(i-1,0)];t/=np.linalg.norm(t);x=np.cross(t,[0,0,1] if abs(t[2])<.9 else[1,0,0]);x/=np.linalg.norm(x);y=np.cross(t,x);a=np.linspace(0,2*math.pi,n,endpoint=False)[:,None];q=r[i] if hasattr(r,'__len__') else r;R.append(p[i]+q*(np.cos(a)*x+np.sin(a)*y))
    return loft(R)
def orient(v,f):                                      # normales hacia fuera del centro de la pieza
    c=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]);return f if (c*(v[f].mean(1)-v.mean(0))).sum()>0 else f[:,::-1]
def rest_align(d,to=np.array([0,-1.,0])):             # giro mínimo que lleva d a "to"
    d=d/np.linalg.norm(d);x=np.cross(d,to);s=np.linalg.norm(x);return np.eye(3) if s<1e-8 else rot(x,math.atan2(s,d@to))
def hand_align(J,b):                                  # como en people.js: muñeca girada para que la palma mire al cuerpo
    a=1.25 if b=='L' else -1.25;return rot(np.array([0,1.,0]),a)@rest_align(J['tip'+b]-J['han'+b])
def accessories(J,surf):
    out=[];one=lambda b,n:np.eye(len(BONES))[np.full(n,BI[b])]
    def add(v,f,b,part,g,w=None):out.append(swatch_piece(v,orient(v,f),one(b,len(v)) if w is None else w,part,g))
    H=J['head'][1]-J['root'][1];k=.88*H/.62;ch=J['chest'];hy=(J['armL'][1]+J['root'][1])/2
    # espalda: profundidad de la ropa
    o=np.array([[x,y,-.6] for x in(-.05,0,.05) for y in(hy-.05,hy+.08,hy+.16)]);t=ray_hits(o,np.tile([0,0,1.],(len(o),1)),surf,.7);bz=-.6+np.median(t[np.isfinite(t)])+.01
    c=np.array([0,hy+.05*k,bz-.085*k]);add(*rbox(c,[.145*k,.235*k,.09*k]),'chest',PACK,4);add(*rbox(c+[0,-.07*k,-.085*k],[.105*k,.11*k,.04*k],.45),'chest',PACK,3);add(*rbox(c+[0,.205*k,-.012*k],[.15*k,.055*k,.10*k],.5),'chest',PACK,2)
    for s in(-1,1):add(*rbox(c+[s*.15*k,-.1*k,0],[.03*k,.09*k,.05*k],.6,12,7),'chest',PACK,2)
    add(*tube([c+[-.17*k,-.27*k,0],c+[-.165*k,-.27*k,0],c+[.165*k,-.27*k,0],c+[.17*k,-.27*k,0]],[.03*k,.055*k,.055*k,.03*k],12),'chest',PACK,6)     # esterilla
    for s in(-1,1):                                    # tirantes ceñidos a la ropa
        P=[];x=s*.085*k;sh=J['armL'][1]+.04*k;pts=[]
        for a in np.linspace(-.35*math.pi,1.22*math.pi,15):  # ángulo alrededor del hombro (0 = arriba-atrás)
            cx=x+s*.035*k*max(0,math.sin(a))*0+ s*.05*k*max(0,(a-1.6)/2.2);cen=np.array([cx,sh-.13*k,(bz+.04)]);cen[2]=J['chest'][2]
            d=np.array([0,math.cos(a),0])+np.array([0,0,1])*math.sin(a);pts.append((cen,d/np.linalg.norm(d)))
        O=np.array([p[0]+p[1]*.55 for p in pts]);D_=-np.array([p[1] for p in pts]);t=ray_hits(O,D_,surf,.6);t=np.where(np.isfinite(t),t,.4);q=O+D_*(t-.012)[:,None];q[1:-1]=(q[:-2]+2*q[1:-1]+q[2:])/4+(-D_[1:-1])*.004
        R=[];hw=.019*k
        for i in range(len(q)):n=-D_[i];R.append(np.array([q[i]+[-hw,0,0]-n*.004,q[i]+[hw,0,0]-n*.004,q[i]+[hw,0,0]+n*.006,q[i]+[-hw,0,0]+n*.006]))
        v,f=loft(R);add(v,f,'chest',PACK,2)
    # objetos de mano: se modelan con la mano colgando (dedos -y, palma hacia dentro) y se llevan a la postura de reposo
    def hand(b,part,geo,g):
        fo,ha=J['for'+b],J['han'+b];Ra=hand_align(J,b);ti=J['tip'+b];v,f=geo;s=1 if b=='L' else -1;palm=Ra@(J['pal'+b]-ha);v=v+palm+[-s*.022,0,0];add(v@Ra+ha,f,'han'+b,part,g)
    # con el brazo doblado al frente, +z local pasa a ser "arriba"
    hand('R',STAFF,tube([[0,0,-1.02],[0,0,.2],[0,0,.48]],.013,7),'wood');hand('R',STAFF,rbox(np.array([0,0,.5]),[.02,.02,.03],1,8,5),'wood')
    hand('R',PHONE,rbox(np.array([0,-.035,.03]),[.036,.074,.005],.2,8,3),0)
    v,f=tube([[0,0,-.02],[0,0,.0],[0,0,.075]],[.028,.030,.040],12);hand('R',CUP,(v,f),7)
    hand('R',UMB,tube([[0,0,-.09],[0,0,.78]],.007,6),0)
    R=[];n=16
    for r_,z in((.52,.50),(.47,.575),(.36,.655),(.2,.71),(.03,.735)):
        a=np.linspace(0,2*math.pi,n,endpoint=False);rr=r_*np.where(np.arange(n)%2==0,1,.965);R.append(np.stack([np.cos(a)*rr,np.sin(a)*rr,np.full(n,z)],1))
    v,f=loft(R,False);v2=v-[0,0,.004];hand('R',UMB,(np.vstack([v,v2]),f),4);out[-1].f=np.vstack([f if (np.cross(out[-1].v[f[:,1]]-out[-1].v[f[:,0]],out[-1].v[f[:,2]]-out[-1].v[f[:,0]])*(hand_align(J,'R').T@np.array([0,0,1.]))).sum()>0 else f[:,::-1]]);g=out[-1].f;out[-1].f=np.vstack([g,g[:,::-1]+len(v)]) if len(out[-1].v)==2*len(v) else g
    return out
# ---------- catálogo ----------
S='sys/clothes/';HR='sys/hair/'
def M(*a,**k):return dict(m=a,**k)
YG,MID,OLD,KID=dict(young=1.),dict(young=.72,old=.28),dict(young=.25,old=.75),dict(child=1.)
sk=lambda a,s,r='caucasian',n='':f'{a}_{r}_{s}{n}'
C=[ # nombre, sexo, edad, peso, piel, pelo, [(prenda, parte, lisa)], extra
 ('raias','male',YG,-.1,sk('young','male'),'short02',[(S+'male_casualsuit03','suit',0),(S+'shoes05',SHOE,0)]),
 ('camiseta','male',YG,.1,sk('young','male',n='2'),'short04',[(S+'male_casualsuit04','suit',1),(S+'shoes06',SHOE,0)]),
 ('erasmus','male',YG,-.1,sk('young','male','african'),'afro01',[(S+'male_casualsuit02','suit',1),(S+'shoes05',SHOE,0)],'african'),
 ('chaqueta','male',MID,.35,sk('middleage','male'),'short01',[(S+'male_casualsuit05','suit',0),(S+'shoes01',SHOE,0)]),
 ('traxe','male',MID,.2,sk('middleage','male'),'short04',[(S+'male_elegantsuit01','suit',0),(S+'shoes03',SHOE,0)]),
 ('camisa','male',MID,.5,sk('middleage','male'),'short02',[(S+'male_casualsuit01','suit',1),(S+'shoes04',SHOE,0)]),
 ('avo','male',OLD,.35,sk('old','male'),'short01',[('pants01/clothes/toigo_wool_pants',LOW,1),('shirts01/clothes/toigo_fisherman_sweater',UP,1),(S+'shoes01',SHOE,0),('hats01/clothes/jujube_newsboy_cap',HAT,1)]),
 ('avoraias','male',OLD,.0,sk('old','male'),'short02',[(S+'male_casualsuit03','suit',0),(S+'shoes04',SHOE,0),(S+'fedora01',HAT,0)]),
 ('peregrino','male',MID,-.1,sk('middleage','male'),'short02',[('pants01/clothes/cortu_cargo_pants',LOW,1),('shirts01/clothes/toigo_basic_tucked_t-shirt',UP,1),(S+'shoes02',SHOE,0),(S+'fedora01',HAT,1)]),
 ('obreiro','male',MID,.4,sk('middleage','male'),'short01',[(S+'male_worksuit01','suit',0),(S+'shoes04',SHOE,0)]),
 ('estudante','female',YG,-.1,sk('young','female'),'long01',[(S+'female_casualsuit01','suit',1),(S+'shoes06',SHOE,0)]),
 ('xersei','female',YG,.0,sk('young','female',n='2'),'ponytail01',[('pants01/clothes/toigo_wool_pants',LOW,1),('shirts01/clothes/toigo_fisherman_sweater',UP,1),(S+'shoes05',SHOE,0)]),
 ('turista','female',YG,-.1,sk('young','female','asian'),'bob01',[('dress01/clothes/toigo_shift_dress',UP,1),('shoes01/clothes/toigo_ballet_flats',SHOE,0)],'asian'),
 ('oficina','female',MID,.1,sk('middleage','female'),'bob02',[(S+'female_elegantsuit01','suit',0),(S+'shoes03',SHOE,0)]),
 ('veciña','female',MID,.45,sk('middleage','female'),'short03',[(S+'female_casualsuit01','suit',1),(S+'shoes04',SHOE,0)]),
 ('avoa','female',OLD,.4,sk('old','female'),'bob02',[('skirts01/clothes/toigo_long_full_skirt',LOW,1),('shirts01/clothes/toigo_fisherman_sweater',UP,1),(S+'shoes03',SHOE,0)]),
 ('avoa2','female',OLD,.2,sk('old','female'),'short03',[('pants01/clothes/toigo_wool_pants',LOW,1),('shirts01/clothes/toigo_fisherman_sweater',UP,1),(S+'shoes01',SHOE,0)]),
 ('peregrina','female',MID,-.1,sk('middleage','female'),'ponytail01',[('pants01/clothes/cortu_cargo_pants',LOW,1),('shirts01/clothes/toigo_basic_tucked_t-shirt',UP,1),(S+'shoes02',SHOE,0),(S+'fedora01',HAT,1)]),
 ('vestido','female',YG,.15,sk('young','female'),'braid01',[('dress01/clothes/toigo_camisole_dress_with_full_skirt',UP,0),('shoes01/clothes/toigo_ballet_flats',SHOE,0)]),
 ('neno','male',KID,.0,sk('young','male'),'short02',[(S+'male_casualsuit04','suit',1),(S+'shoes06',SHOE,0)]),
 ('nena','female',KID,.0,sk('young','female'),'long01',[(S+'female_casualsuit01','suit',1),(S+'shoes05',SHOE,0)]),
]
JN=dict(root='root____head',spine='spine04____head',chest='spine02____head',neck='neck01____head',head='head____head')
for s in 'LR':JN.update({'cla'+s:f'clavicle.{s}____head','arm'+s:f'upperarm01.{s}____head','for'+s:f'lowerarm01.{s}____head','han'+s:f'wrist.{s}____head','thi'+s:f'upperleg01.{s}____head','shi'+s:f'lowerleg01.{s}____head','foo'+s:f'foot.{s}____head','toe'+s:f'toe2-1.{s}____head'})
_sk={}
def make(ci):
    c=C[ci];name,sex,age,wt,skin,hair,cl=c[:7];race=c[7] if len(c)>7 else 'caucasian';v=body(sex,age,wt,race);P=[];hide=np.zeros(NB,bool);warn=[]
    J={k:joint(v,n) for k,n in JN.items()}
    for s in 'LR':J['tip'+s]=joint(v,f'finger3-3.{s}____tail');J['pal'+s]=(joint(v,f'finger3-1.{s}____head')+joint(v,f'finger3-2.{s}____head'))/2
    waist=J['root'][1]+.02;gar=[];lay=[];nb=normals(v,np.vstack([BF]))
    for (d,part,flat) in cl:
        d=MH+d;g=read_clo([x for x in glob.glob(d+'/*.mhclo')][0]);gv=fit(g,v);_,vt,f,ft=read_obj(g['obj']);gw=np.einsum('ij,ijk->ik',g['w'].clip(0),W[g['idx']]);gw/=np.maximum(gw.sum(1,keepdims=True),1e-9)
        if 't-shirt' in d or 'sweater' in d:           # alarga el bajo y lo separa del pantalón
            y0=gv[:,1].min();k=np.clip(1-(gv[:,1]-y0)/1.6,0,1)*(np.abs(gv[:,0])<2.4);gv[:,1]-=k*(.75 if 't-shirt' in d else .25);c_=np.array([0,0,gv[k>0][:,2].mean()]);q=(gv-c_)*[1,0,1];gv+=q*(k*.05)[:,None];lo=[a[f_] for a,f_ in gar]
            if lo:                                       # que el bajo quede siempre por fuera del pantalón
                q=(gv-c_)*[1,0,1];r0=np.linalg.norm(q,axis=1);u=q/np.maximum(r0,1e-6)[:,None];m=np.where(k>0)[0];t=ray_hits(gv[m]+u[m]*.9,-u[m],lo[0],1.);h=np.isfinite(t);m=m[h];gv[m]+=u[m]*np.maximum(0,.9-t[h]+.13)[:,None]
        if 'long_full' in d:gv[:,[0,2]]*=(1-.34*np.clip((waist-.5-gv[:,1])/7,0,1))[:,None]
        diff=find(d,'diff') or find(d,'base_color') or [x for x in glob.glob(d+'/*.png') if not any(k in x.lower() for k in('norm','spec','bump','_ao','rough','height'))][0]
        if part=='suit':
            cp=comps(f,len(gv));lab=np.zeros(len(gv),int)
            for r in np.unique(cp):
                m=cp==r;y=gv[m,1];lab[m]=LOW if (y.min()+y.max())/2<waist-.6 else UP
            if (lab==LOW).sum()==0 or (lab==UP).sum()==0:warn.append('mono sin separar');fy=gv[:,1]<waist+.3;lab=np.where(fy,LOW,UP)
            tx=cloth_tex(d,diff,0)
            if flat:tu=cloth_tex(d,diff,1);
            for pt in(UP,LOW):
                m=(lab[f]==pt).all(1)
                if m.any():gar.append((gv,f[m]));P.append(Piece(gv,vt,f[m],ft[m],gw,tu if flat and pt==UP else tx,pt))
        else:
            if part==HAT:gw=np.tile(np.eye(len(BONES))[BI['head']],(len(gv),1))
            gar.append((gv,f)) if part!=HAT else None;P.append(Piece(gv,vt,f,ft,gw,cloth_tex(d,diff,flat),part,1. if part!=SHOE else .9))
        lay.append((part,len(P),gv,f))
        if part!=HAT:hide[[i for i in g['dele'] if i<NB]]=True
    # el pelo que quedaría fuera del sombrero se marca aparte: se oculta cuando lo lleva puesto
    ht=[p for p in P if p.part[0]==HAT]
    for p in ht:
        c_=p.v.mean(0);p.v=(p.v-c_)*[1.07,1.05,1.07]+c_
    # capas: calcetines bajo pantalón, pantalón bajo jersey
    for pt,under in((SHOE,LOW),(LOW,UP)):
        o=np.concatenate([a[f] for (a,f),p in zip(gar,[p for p in P if p.part[0]!=HAT]) if p.part[0]==under] or [np.zeros((0,3,3))])
        if len(o):
            for p in P:
                if p.part[0]!=pt or(pt==LOW and len(cl)<3):continue
                h=np.isfinite(ray_hits(p.v-p.n*.05,p.n,o,.9));hz=np.stack([p.n[:,0],0*p.n[:,1],p.n[:,2]],1);hz/=np.maximum(np.linalg.norm(hz,axis=1,keepdims=True),1e-6);h|=np.isfinite(ray_hits(p.v-hz*.05,hz,o,.9))
                k=~h[p.f].all(1);p.f=p.f[k] if k.any() else p.f
    # tapa lo que quede bajo la ropa: rayo desde la piel hacia fuera
    tv=np.concatenate([a[f] for a,f in gar]);bi=np.unique(BF);h=ray_hits(v[bi]-nb[bi]*.12,nb[bi],tv,.75);in_=np.zeros(NB,bool);in_[bi]=np.isfinite(h)
    for _ in range(1):                                 # deja un anillo visible en puños, cuello y tobillos
        e=np.zeros(NB,bool);b=~in_
        for i in range(3):e[BF[:,i]]|=b[BF].any(1)
        in_&=~e
    hide|=in_;keep=~hide[BF].all(1)
    # fuera del cuerpo: cabeza, brazos y piernas visibles
    st=img(MH+f'sys/skins/{skin}/'+[os.path.basename(x) for x in glob.glob(MH+f'sys/skins/{skin}/*.png')][0]);st[...,3]=1
    y=v[:,1][BF].mean(1);isH=y>J['neck'][1]+.25
    for m,dn in((isH,2.6),(~isH,1.)):
        m=m&keep
        if m.any():P.append(Piece(v,BT,BF[m],BFT[m],W,st,SKIN,dn))
    eg=read_clo(MH+'core/low-poly.mhclo');_,vt,f,ft=read_obj(MH+'core/low-poly.obj');P.append(Piece(fit(eg,v),vt,f,ft,np.tile(np.eye(len(BONES))[BI['head']],(len(eg['idx']),1)),img(MH+'core/brown_eye.png'),SKIN,1.6))
    for d,dn in((HR+hair,1.1),('sys/eyebrows/eyebrow00'+('1' if sex=='male' else '2'),1.6),('sys/eyelashes/eyelashes01',1.2)):
        d=MH+d;g=read_clo(glob.glob(d+'/*.mhclo')[0]);gv=fit(g,v);_,vt,f,ft=read_obj(g['obj']);tx=img(sorted(glob.glob(d+'/*.png'),key=lambda x:'diff' not in x)[0]).copy();a=tx[...,3]>.5
        gw=np.einsum('ij,ijk->ik',g['w'].clip(0),W[g['idx']]);gw/=np.maximum(gw.sum(1,keepdims=True),1e-9)
        if a.any():                                     # pelo a gris normalizado; el color lo pone cada peatón
            l=tx[...,:3]@[.3,.59,.11];md=np.percentile(l[a],60);tx[...,:3]=np.clip((l/max(md,.02))**.62*.6,0,1)[...,None]
        if 'lashes' in d:tx[...,:3]=.05
        q=Piece(gv,vt,f,ft,gw,tx,HAIR,dn,True)
        if ht and 'hair' in d and 'brow' not in d:
            o=np.concatenate([p.v[p.f] for p in ht]);c_=J['head']+[0,.6,.3];r_=q.v-c_;r_/=np.linalg.norm(r_,axis=1,keepdims=True);dw=np.tile([0,-1.,0],(len(q.v),1));u_=np.isfinite(ray_hits(q.v-r_*.3,r_,o,1.6))|np.isfinite(ray_hits(q.v,dw,o,2.5))|np.isfinite(ray_hits(q.v,-dw,o,1.5))&(q.v[:,1]>J['head'][1]+1.0);t_=u_[q.f].any(1);q2=Piece(gv,vt,f[t_],ft[t_],gw,tx,HIDEH,dn,True) if t_.any() else None;q.f=q.f[~t_]
            if q2:P.append(q2)
        if len(q.f):P.append(q)
    floor=min(a[:,1].min() for a,_ in gar)
    for p in P:p.v=(p.v-[0,floor,0])*.1
    J={k:(q-[0,floor,0])*.1 for k,q in J.items()}
    tv=(tv-[0,floor,0])*.1;P+=accessories(J,tv[tv[:,:,1].mean(1)>J['root'][1]-.1])
    if ci==0 or 1:J['mount']=np.array([0,0,0.])
    return name,P,J,warn,max(p.v[:,1].max() for p in P if p.part[0]in(SKIN,HAIR,HIDEH))
# ---------- atlas ----------
def pack(rects,W_,H_):                                  # baldas (first-fit por altura)
    o=sorted(range(len(rects)),key=lambda i:-rects[i][1]);x=y=h=0;pos=[None]*len(rects);sh=[]
    for i in o:
        w,hh=rects[i]
        for s in sh:
            if s[0]+w<=W_ and hh<=s[2]:pos[i]=(s[0],s[1]);s[0]+=w;break
        else:
            if w>W_ or y+hh>H_:return None
            pos[i]=(0,y);sh.append([w,y,hh]);y+=hh
    return pos
def atlas(P):
    for p in P:                                        # fuera vértices sueltos
        u,i=np.unique(p.f.ravel(),return_inverse=True);p.f=i.reshape(-1,3);p.v,p.n,p.uv,p.w,p.part=p.v[u],p.n[u],p.uv[u],p.w[u],p.part[u]
    I=[]                                               # islas: (pieza, máscara de vértices, bbox en px de origen, escala)
    for pi,p in enumerate(P):
        if p.tex is None:continue
        cp=comps(p.f,len(p.v));Hh,Ww=p.tex.shape[:2];p.uv=p.uv-np.floor(p.uv.min(0)+1e-4)if p.uv.min()<-.01 else p.uv;bx=[]
        uv=np.clip(p.uv,0,1)*[Ww,Hh]
        for r in np.unique(cp):m=cp==r;bx.append([m,*uv[m].min(0),*uv[m].max(0)])
        ch=True
        while ch:
            ch=False;bx.sort(key=lambda b:-(b[3]-b[1])*(b[4]-b[2]));o=[]
            for b in bx:
                for a in o:
                    ix=min(a[3],b[3])-max(a[1],b[1]);iy=min(a[4],b[4])-max(a[2],b[2])
                    if ix>0 and iy>0 and ix*iy>.25*max(1,(b[3]-b[1])*(b[4]-b[2])):a[0]=a[0]|b[0];a[1]=min(a[1],b[1]);a[2]=min(a[2],b[2]);a[3]=max(a[3],b[3]);a[4]=max(a[4],b[4]);ch=True;break
                else:o.append(b)
            bx=o
        T=p.v[p.f];ar=np.linalg.norm(np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]),axis=1);U=uv[p.f];e1,e2=U[:,1]-U[:,0],U[:,2]-U[:,0];ua=np.abs(e1[:,0]*e2[:,1]-e1[:,1]*e2[:,0])
        for m,x0,y0,x1,y1 in bx:
            q=m[p.f[:,0]];k=math.sqrt(ar[q].sum()/max(ua[q].sum(),1e-6));I.append([pi,m,x0,y0,x1,y1,k*p.dens])
    lo,hi=10,4000
    for _ in range(22):
        s=(lo+hi)/2;R=[(min(int((b[4]-b[2])*min(b[6]*s,1))+5,A),min(int((b[5]-b[3])*min(b[6]*s,1))+5,A)) for b in I];q=pack(R,A,A-20)
        if q:lo=s;best=(s,R,q)
        else:hi=s
    s,R,Q=best;at=np.zeros((A,A,4),np.float32);at[...,:3]=.35
    cache={}
    for b,(w,h),(x,y) in zip(I,R,Q):
        pi,m,x0,y0,x1,y1,k=b;p=P[pi];sx=(w-5)/max(x1-x0,1e-3);sy=(h-5)/max(y1-y0,1e-3);key=id(p.tex)
        if key not in cache:cache[key]=Image.fromarray((p.tex*255).astype(np.uint8),'RGBA')
        cw,chh=w,h;bx=(x0-2.5/max(sx,1e-6),y0-2.5/max(sy,1e-6),x1+2.5/max(sx,1e-6),y1+2.5/max(sy,1e-6));im=cache[key];ow,oh=im.size
        # recorte con reducción de calidad: primero recorta, luego LANCZOS
        ib=(max(0,int(bx[0])-2),max(0,int(bx[1])-2),min(ow,int(bx[2])+3),min(oh,int(bx[3])+3));cr=im.crop(ib);px=np.asarray(cr).copy()
        if p.alpha:                                     # color bajo lo transparente, para que no salgan halos
            a=px[...,3]>110
            if a.any():px[~a,:3]=px[a,:3].mean(0)
        cr=Image.fromarray(px,'RGBA').resize((cw,chh),Image.LANCZOS if sx<1 else Image.BICUBIC,box=tuple(np.clip([bx[0]-ib[0],bx[1]-ib[1],bx[2]-ib[0],bx[3]-ib[1]],0,[ib[2]-ib[0],ib[3]-ib[1]]*2)))
        t=np.asarray(cr,np.float32)/255;
        if not p.alpha:t=t.copy();t[...,3]=1
        at[y:y+h,x:x+w]=t
        uv=np.clip(p.uv[m],0,1)*[p.tex.shape[1],p.tex.shape[0]];p.uv[m]=(np.stack([(uv[:,0]-x0)*sx+2.5+x,(uv[:,1]-y0)*sy+2.5+y],1))/A
    # escala de grises y madera para accesorios: última franja
    cols=[(g,)*3 for g in(.06,.16,.3,.42,.55,.7,.82,.95)]+[(.42,.27,.14)]
    for i,cc in enumerate(cols):at[A-16:,i*16:(i+1)*16]=(*cc,1)
    for p in P:
        if p.tex is None:i=8 if p.sw=='wood' else p.sw;p.uv[:]=[(i*16+8)/A,(A-8)/A]
    return at,s
def build(ci):
    t=time.time();n,P,J,warn,top=make(ci);at,dens=atlas(P);os.makedirs(OUT+'/people',exist_ok=True)
    im=Image.fromarray((np.clip(at,0,1)*255).astype(np.uint8),'RGBA');im.save(f'{OUT}/people/{ci}.webp',quality=86,method=4,exact=False)
    off=0;V,N_,U,B,WW,PT,F,AL=[],[],[],[],[],[],[],[]
    for p in P:
        o=np.argsort(-p.w,axis=1)[:,:3];w=np.take_along_axis(p.w,o,1);w/=w.sum(1,keepdims=True);V.append(p.v);N_.append(p.n);U.append(p.uv);B.append(o);WW.append(w);PT.append(p.part);F.append(p.f+off);AL.append(np.full(len(p.f),p.alpha));off+=len(p.v)
    r=dict(name=n,v=np.vstack(V).astype('f4'),n=np.vstack(N_).astype('f4'),uv=np.vstack(U).astype('f4'),b=np.vstack(B).astype('u1'),w=np.vstack(WW),pt=np.concatenate(PT).astype('u1'),f=np.vstack(F).astype('u4'),al=np.concatenate(AL),J=J,top=top)
    sys.stdout.write(f'{ci:2d} {n:10s} alto {top:.2f} m  {len(r["f"])} tri  {len(r["v"])} vert  densidad {dens:.0f} px/m  {warn or ""} {time.time()-t:.1f}s\n');return r
def simplify(R):
    """reduce cada personaje en Chrome con meshoptimizer (wasm); devuelve índices por nivel"""
    import base64
    from playwright.sync_api import sync_playwright
    b64=lambda a:base64.b64encode(np.ascontiguousarray(a).tobytes()).decode();out=[]
    js=open(HERE+'/lib/meshopt_simplifier.module.js',encoding='utf8').read().replace('export { MeshoptSimplifier };','window.MS=MeshoptSimplifier;')
    with sync_playwright() as p:
        b=p.chromium.launch(channel='chrome',headless=True);g=b.new_page();g.add_script_tag(content=js,type='module');g.wait_for_function('window.MS');g.evaluate('()=>MS.ready.then(()=>{MS.useExperimentalFeatures=true})')
        g.evaluate('''()=>{const d=(s,T)=>new T(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer);window.go=(v,a,na,wt,groups,targets)=>{v=d(v,Float32Array);a=d(a,Float32Array);const o=[];for(const [ix,share] of groups){const I=d(ix,Uint32Array);o.push(targets.map(t=>{const n=Math.min(I.length,Math.max(3,Math.round(t*share)*3));let r=MS.simplifyWithAttributes(I,v,3,a,na,wt,null,n,1,[])[0];if(r.length>n*1.25)r=MS.simplifySloppy(I,v,3,null,n,1)[0];let s='';const u=new Uint8Array(r.slice().buffer);for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(s);}));}return o;}}''')
        for r in R:
            part=r['pt'][r['f'][:,0]];hd=(part==SKIN)&(r['v'][r['f']].mean(1)[:,1]>r['J']['neck'][1]);G=[]
            # reparto de triángulos: cara y manos valen más que su área
            for m,sh in((hd,.2),((part==SKIN)&~hd,.16),(part==UP,.2),(part==LOW,.13),((part==HAIR)|(part==HIDEH),.17),(part==SHOE,.1),(part==HAT,.05)):
                if m.any():G.append((r['f'][m],sh))
            s=sum(x[1] for x in G);at=np.hstack([r['n'],r['uv']]).astype('f4');T=[6200,1700,420];q=g.evaluate('([v,a,G])=>go(v,a,5,[.35,.35,.35,2.5,2.5],G,[6200,1700,420])',[b64(r['v']),b64(at),[[b64(f),sh/s] for f,sh in G]])
            L=[np.concatenate([np.frombuffer(base64.b64decode(x[l]),'u4') for x in q]).reshape(-1,3) for l in range(3)]
            acc=[r['f'][part==k] for k in(PACK,STAFF,PHONE,CUP,UMB)];ac=np.vstack(acc);big=np.vstack([acc[0],acc[1],acc[4]])
            L[0]=np.vstack([L[0],ac]);tq=g.evaluate('([v,a,G])=>go(v,a,5,[.1,.1,.1,0,0],G,[150])',[b64(r['v']),b64(at),[[b64(big),1.]]]);tz=g.evaluate('([v,a,G])=>go(v,a,5,[.1,.1,.1,0,0],G,[700])',[b64(r['v']),b64(at),[[b64(ac),1.]]]);L[1]=np.vstack([L[1],np.frombuffer(base64.b64decode(tz[0][0]),'u4').reshape(-1,3)]);L[2]=np.vstack([L[2],np.frombuffer(base64.b64decode(tq[0][0]),'u4').reshape(-1,3)]);out.append(L)
        b.close()
    return out
if __name__=='__main__':
    ids=[int(x) for x in sys.argv[1:]] or list(range(len(C)))
    with ProcessPoolExecutor(5) as ex:R=list(ex.map(build,ids))
    LV=simplify(R);H=dict(bones=BONES,chars=[]);blob=bytearray()
    def put(a):
        while len(blob)%4:blob.append(0)
        o=len(blob);blob.extend(np.ascontiguousarray(a).tobytes());return o
    for ci,r,L in zip(ids,R,LV):
        e=dict(id=ci,name=r['name'],sex=C[ci][1],flat=sorted({UP if q[1]=='suit' else q[1] for q in C[ci][6] if q[2]}),top=round(float(r['top']),3),J={k:[round(float(x),4) for x in v] for k,v in r['J'].items() if k!='mount'},lod=[])
        for f in L:
            u,inv=np.unique(f.ravel(),return_inverse=True);v=np.zeros((len(u),4),'i2');v[:,:3]=np.round(r['v'][u]*8192).clip(-32767,32767);v[:,3]=r['pt'][u]
            n=np.zeros((len(u),4),'i1');n[:,:3]=np.round(r['n'][u]*127);w=np.zeros((len(u),4),int);w[:,:3]=np.round(r['w'][u]*255);w[:,0]+=255-w.sum(1);bb=np.zeros((len(u),4),'u1');bb[:,:3]=r['b'][u];bb[:,3]=r['pt'][u]
            e['lod'].append(dict(nv=len(u),ni=len(f)*3,v=put(v),n=put(n),uv=put(np.round(r['uv'][u].clip(0,1)*65535).astype('u2')),b=put(bb),w=put(w.clip(0,255).astype('u1')),i=put(inv.reshape(-1).astype('u2'))))
        H['chars'].append(e);print(r['name'],[l['ni']//3 for l in e['lod']],[l['nv'] for l in e['lod']])
    import gzip
    h=json.dumps(H,separators=(',',':')).encode();h+=b' '*(-len(h)%4);open(OUT+'/people/people.bin.gz','wb').write(gzip.compress(struct.pack('<I',len(h))+h+bytes(blob),9));print('MB',round(os.path.getsize(OUT+'/people/people.bin.gz')/1e6,2),'texturas',round(sum(os.path.getsize(x) for x in glob.glob(OUT+'/people/*.webp'))/1e6,2))
