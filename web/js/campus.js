// Campus de la USC: residencia Monte da Condesa, pavillón y facultades. Plantas y alturas medidas (web/data/campus.json.gz)
// y fachadas construidas pieza a pieza: el hueco es un hueco, con su derrame, su carpintería y su cristal
import {L,Builder,rgb,hash} from './core.js';
import {hz,D,addWall} from './world.js';
import {rotulo} from './lugares.js';
const PAN=30,NERV=31,NERH=32,VID=33,SIL=34,VERT=35,PI=Math.PI;
const BL=rgb(226,228,226),GR=rgb(120,124,126),OSC=rgb(52,54,56),GRAN=rgb(178,166,144),GRAN2=rgb(196,184,160),TEJA=rgb(168,92,66),GRAVA=rgb(150,148,142),CRIS=rgb(104,122,132),INOX=rgb(176,180,182);
const mez=(a,k)=>a.map(v=>v*k);
// ---------- obras: cómo está hecho cada edificio ----------
// t: tira (ventana corrida), hueco, cristal o ciega · h alto, sill antepecho, mod separación, ww ancho, fh altura de planta, prof fondo
// pb planta baja, ult última planta, v: por volumen, w(pared,largo,rumbo): por pared · ban antepecho volado, imp imposta, zoc zócalo
const HC=rgb(150,139,124),HF=rgb(152,150,143),HP=rgb(186,187,184),HD=rgb(186,171,148),CREMA=rgb(222,210,182);
const C={
condesa:{col:HC,lay:VERT,t:'tira',h:1.45,sill:1.0,fh:3.2,prof:.75,marg:.35,paso:1.15,mc:rgb(204,206,204),ban:.4,top:.75,per:.3,cop:HC,tram:26,
  v:{13:{t:'tira',ban:0,col:rgb(196,194,186),lay:PAN},8:{h:1.1,sill:1.5,ban:.3,paso:1.4},12:{t:'ciega',ban:0},7:{t:'ciega',ban:0},11:{t:'ciega',ban:0},1:{h:.9,sill:1.4},2:{h:.9,sill:1.5,mod:4,t:'hueco',ww:2.4,ban:0},4:{t:'ciega',ban:0}}},
fisica:{col:HF,lay:PAN,t:'hueco',mod:4.6,ww:3.4,h:1.5,sill:1.0,fh:3.45,prof:.4,paso:.86,trav:[.62],mc:BL,imp:{y:1,h:.28,d:.1,c:rgb(188,186,178)},ale:.55,zoc:[.5,rgb(120,118,112)],v:{9:{t:'tira',h:1.1,sill:1.9,cop:HF},10:{t:'tira',h:1.1,sill:1.9,cop:HF},0:{t:'ciega'}},teja:rgb(172,102,78)},
farmacia:{col:rgb(196,188,170),lay:L.PLASTER,t:'hueco',mod:3.3,ww:2.3,h:1.6,sill:.95,fh:3.55,prof:.35,paso:1.15,trav:[.3],mc:BL,imp:{y:1,h:.3,d:.08,c:GRAN2},zoc:[1.1,GRAN],ale:.5,pil:{m:6.6,w:.45,d:.14,c:GRAN2},
  v:{3:{col:rgb(226,226,220),lay:PAN,t:'tira',h:1.7,sill:.9,pil:0,mc:rgb(90,96,100),imp:0,ban:.18,met:rgb(214,218,218),zoc:[.6,rgb(140,138,132)]},4:{pil:0}}},
quimica:{col:GRAN,lay:SIL,t:'hueco',mod:3.7,ww:1.35,h:2.3,sill:1.0,fh:4.55,prof:.38,paso:.68,trav:[.72],mc:rgb(232,230,222),rec:GRAN2,rep:1,pb:{h:2.1,rec:GRAN2},ult:{h:1.7,sill:1.1},imp:{y:1,h:.35,d:.16,c:GRAN2},cor:{h:.7,d:.55,c:GRAN2},zoc:[1.3,rgb(156,146,126)],pil:{m:14.8,w:.7,d:.18,c:GRAN2},ale:.7},
dereito:{col:HD,lay:VERT,t:'tira',h:1.5,sill:.95,fh:3.3,prof:.65,marg:.6,paso:1.25,trav:[.7],mc:BL,ban:.45,per:.35,cop:rgb(226,222,212),coph:.75,top:.5,v:{1:{fh:3.6,h:1.7,ban:.25,marg:.9},2:{t:'ciega',ban:0}},
  w:(w,l,r,v)=>v.k===1&&l<3?{t:'cristal',ban:0}:l<2.6?{t:'ciega'}:0},
politicas:{col:rgb(226,222,210),lay:L.PLASTER,t:'hueco',mod:3.6,ww:2.9,h:1.35,sill:1.35,fh:3.7,prof:.55,paso:.95,mc:rgb(104,40,40),rec:rgb(176,170,156),recw:.22,recd:.38,pb:{h:2.4,sill:.5,rec:0,ww:3.0},pil:{m:3.6,w:.32,d:.22,c:rgb(172,166,152)},ale:.45,coph:.5,cop:rgb(188,182,168),zoc:[.4,rgb(150,146,136)],
  v:{1:{col:HF,lay:PAN,t:'tira',pil:0,h:1.5,sill:1.0,mc:GR,rec:0,ban:.3},0:{t:'ciega',col:HF,lay:PAN,pil:0},6:{col:HF,lay:PAN,pil:0,t:'ciega'},3:{met:rgb(212,214,212)}}},
coie:{col:rgb(186,166,146),lay:VERT,t:'tira',h:1.3,sill:1.2,fh:3.6,prof:.5,ban:.35,paso:1.2,mc:OSC,cop:rgb(192,172,152),coph:1.0,ale:.9,pb:{t:'cristal'},teja:rgb(150,104,84)},
biblio:{col:rgb(178,170,154),lay:SIL,t:'cristal',h:3.1,sill:.3,fh:4.1,prof:.35,paso:.9,trav:[.5],mc:GR,cop:rgb(188,180,164),lam:1,w:(w,l,r)=>r>60&&r<200?{t:'hueco',mod:4.2,ww:1.1,h:2.4,sill:.8,lam:0}:0,v:{2:{t:'cristal',lam:0},3:{t:'ciega'}}},
edu:{col:CREMA,lay:L.PLASTER,t:'hueco',mod:2.5,ww:1.35,h:1.95,sill:.75,fh:3.45,prof:.4,paso:.68,trav:[.7],mc:rgb(236,234,226),pil:{m:2.5,w:.5,d:.24,c:rgb(212,199,170)},ale:1.05,zoc:[.6,rgb(168,158,138)],cop:rgb(230,222,200),teja:rgb(182,100,72),imp:{y:1,h:.22,d:.28,c:rgb(232,224,202)}},
psico:{col:HP,lay:PAN,t:'tira',h:1.05,sill:2.3,fh:4.2,prof:.4,paso:1.6,mc:rgb(90,96,100),cop:HP,coph:.6,top:.9,marg:2.4,pb:{h:1.6,sill:.5},w:(w,l,r)=>r>250||r<20&&l>8?{t:l>18?'tira':'ciega',tram:9}:0},
bioloxia:{col:rgb(196,190,176),lay:PAN,t:'tira',h:1.45,sill:.95,fh:3.55,prof:.4,paso:1.2,mc:BL,ban:.16,cop:rgb(214,210,200),met2:rgb(136,142,148),coph:.35,imp:0,zoc:[.6,rgb(140,136,126)]},
cibus:{col:rgb(92,98,104),lay:NERH,t:'hueco',mod:3.3,ww:1.7,h:1.7,sill:.95,fh:3.75,prof:.3,paso:.85,mc:rgb(206,210,212),pb:{t:'cristal'},ret:{d:2.6,h:4.1,m:6.4,c:rgb(48,82,132)},cop:rgb(120,126,132),coph:.5,
  w:(w,l,r)=>(r>250&&r<290)?{t:'hueco',ww:.5,h:.5,mod:1.5,sill:1.6,col:rgb(214,206,188),lay:SIL,ret:0}:0},
citius:{col:rgb(196,200,202),lay:NERH,t:'tira',h:1.6,sill:.9,fh:3.7,prof:.3,paso:1.3,mc:OSC,cop:rgb(180,184,186),pb:{t:'cristal'},zoc:[.4,HF]},
ciqus:{col:rgb(222,222,216),lay:PAN,t:'tira',h:1.7,sill:.9,fh:4.0,prof:.45,paso:1.35,mc:rgb(96,102,106),ban:.2,cop:BL,lam:1,zoc:[.5,HF]},
etse:{col:rgb(150,164,174),lay:NERV,t:'tira',h:2.1,sill:.7,fh:3.9,prof:.3,paso:1.5,trav:[.33],mc:rgb(206,212,216),cop:rgb(198,204,208),
  v:{0:{t:'cristal',h:3.3,sill:.25},3:{col:rgb(226,228,226),lay:NERH,t:'tira',h:1.4},15:{col:rgb(226,228,226),lay:PAN,t:'tira'},13:{t:'cristal'},11:{col:rgb(214,216,214),lay:PAN},14:{t:'cristal',h:2}}},
emprendia:{col:rgb(178,176,168),lay:PAN,t:'hueco',mod:1.9,ww:.8,h:.8,sill:1.5,fh:3.5,prof:.45,paso:.8,mc:OSC,cop:rgb(188,186,178),zoc:0,w:(w,l,r)=>r>140&&r<220&&l>9?{t:'tira',h:1.7,sill:.8,paso:1.2}:l>6&&l<9?{t:'hueco',ww:.35,h:2.4,sill:.6,mod:1.6}:0},
servizos:{col:rgb(214,204,184),lay:L.PLASTER,t:'tira',h:1.4,sill:1.0,fh:3.4,prof:.4,paso:1.2,mc:rgb(120,52,44),met:rgb(150,74,62),ale:.9,zoc:[.8,GRAN]},
economicas:{col:rgb(196,168,148),lay:PAN,t:'tira',h:1.6,sill:.95,fh:3.75,prof:.6,paso:1.3,trav:[.7],mc:rgb(74,54,44),ban:.3,cop:rgb(202,176,156),coph:.5,per:.3,
  v:{0:{},3:{t:'ciega',col:rgb(88,66,54),lay:NERV,ban:0},2:{col:rgb(224,216,198),lay:L.PLASTER,t:'hueco',mod:2.6,ww:1.25,h:1.25,sill:1.05,ban:0,mc:BL},8:{col:rgb(206,184,164)},10:{t:'cristal',ban:0}}},
edunorte:{col:rgb(196,160,140),lay:PAN,t:'hueco',mod:2.35,ww:1.5,h:1.75,sill:.85,fh:3.35,prof:.55,paso:.75,trav:[.7],mc:rgb(74,58,50),rec:rgb(212,180,160),recw:.28,recd:.3,cop:rgb(212,180,160),coph:.6,pb:{col:rgb(228,224,214),lay:L.PLASTER,rec:0,h:1.5,ww:1.8}},
filoloxia:{col:rgb(188,180,164),lay:SIL,t:'tira',h:1.75,sill:.9,fh:3.9,prof:.4,paso:1.25,trav:[.33],mc:rgb(180,186,190),cop:rgb(176,182,186),met2:rgb(178,184,188),coph:.3,lam:1,zoc:[.7,GRAN],
  v:{4:{t:'ciega',lam:0},5:{t:'hueco',mod:3,ww:2.2,h:1.1,sill:2,lam:0},2:{t:'cristal',h:3.2,sill:.4,lam:0},3:{t:'cristal',h:2.8,sill:.6}}},
comunicacion:{col:rgb(232,226,212),lay:PAN,t:'ciega',fh:4.2,h:1.6,sill:1.0,prof:.6,paso:1.6,mc:rgb(150,146,136),cop:rgb(236,231,218),coph:.5,zoc:[.9,rgb(196,186,164)],
  w:(w,l,r,v)=>l>40?{t:'tira',marg:3.5}:l>14&&r>130&&r<200?{t:'tira',marg:2.5}:l>17&&v.k!==3?{t:'hueco',mod:5,ww:3.2,h:1.7,sill:1.1}:l>10&&l<12?{t:'cristal',pb:{t:'cristal'}}:0},
burgo:{col:rgb(206,190,160),lay:SIL,t:'hueco',mod:3.1,ww:1.5,h:1.5,sill:.9,fh:3.05,prof:.35,paso:.75,trav:[.72],mc:rgb(232,230,222),rec:rgb(212,204,188),rep:1,met:rgb(140,72,66),ale:.45,imp:{y:1,h:.3,d:.08,c:GRAN2},zoc:[.8,GRAN]},
auditorio:{col:rgb(196,186,164),lay:SIL,t:'ciega',fh:3.8,h:1.7,sill:.9,prof:.5,paso:.95,mc:rgb(236,236,230),cop:rgb(204,194,172),coph:.6,v:{2:{t:'tira',h:2.0,sill:.75,trav:[.5]},1:{t:'ciega'},0:{t:'ciega'}},w:(w,l,r,v)=>v.k===2&&l<4?{t:'ciega'}:0},
medicina:{col:rgb(200,176,132),lay:SIL,t:'hueco',mod:4.1,ww:1.45,h:2.9,sill:1.0,fh:5.6,prof:.45,paso:.72,trav:[.7],mc:rgb(132,44,40),rec:rgb(212,190,148),rep:1,fr:1,ult:{h:1.35,sill:3.0,fr:0},top:.9,imp:{y:1,h:.45,d:.22,c:rgb(212,190,148)},cor:{h:.85,d:.7,c:rgb(212,190,148),den:1},ant:1,zoc:[1.6,rgb(176,154,118)],pil:{m:12.3,w:.85,d:.2,c:rgb(210,188,146)}},
odonto:{col:rgb(206,192,164),lay:SIL,t:'hueco',mod:2.9,ww:1.7,h:1.6,sill:.95,fh:3.5,prof:.4,paso:.85,trav:[.3],mc:rgb(96,64,48),rec:GRAN2,ale:.6,zoc:[.9,GRAN],imp:{y:1,h:.25,d:.08,c:GRAN2},w:(w,l,r)=>r>140&&r<215&&l>7&&l<16?{t:'cristal',h:3.1,sill:.2,fh:3.5,paso:.8,trav:[.33,.66],rec:0,imp:0}:0},
historia:{col:GRAN,lay:SIL,t:'hueco',mod:4.3,ww:1.6,h:3.0,sill:.9,fh:5.7,prof:.5,paso:.8,trav:[.7],mc:rgb(120,38,34),rec:GRAN2,rep:1,fr:1,pb:{h:2.4,fr:0},ult:{h:2.1,fr:0},top:1.0,imp:{y:1,h:.45,d:.22,c:GRAN2},cor:{h:.9,d:.7,c:GRAN2,den:1},ant:1,zoc:[1.7,rgb(158,146,126)],pil:{m:8.6,w:.8,d:.24,c:GRAN2}},
filosofia:{col:rgb(232,228,216),lay:L.PLASTER,t:'hueco',mod:3.3,ww:1.25,h:1.95,sill:.85,fh:4.1,prof:.35,paso:.62,trav:[.7],mc:rgb(236,234,226),rec:GRAN,rep:1,cor:{h:.4,d:.45,c:GRAN},zoc:[1.4,GRAN],pb:{col:GRAN,lay:SIL},imp:{y:1,h:.3,d:.1,c:GRAN}},
fonseca:{col:rgb(228,222,206),lay:L.PLASTER,t:'hueco',mod:3.2,ww:1.2,h:1.7,sill:.9,fh:3.45,prof:.35,paso:.6,trav:[.7],mc:rgb(92,60,42),rec:GRAN,rep:1,cor:{h:.35,d:.5,c:GRAN},zoc:[1.3,GRAN],pb:{col:GRAN,lay:SIL,arco:1},imp:{y:1,h:.3,d:.12,c:GRAN},ale:.7},
recreo:0,pavillon:0};
C.edu1=C.edu2=C.edu3=C.edu4=C.edu;C.edu5=C.edu6={...C.edu,t:'cristal',h:2.4,sill:.3,pil:0,imp:0,zoc:0};C.psico2=C.psico3=C.psico;C.escola=C.edunorte;C.clemente={...C.fonseca,pb:{col:GRAN,lay:SIL}};delete C.edu;delete C.recreo;delete C.pavillon;
// puertas principales: [edificio, nombre, ancho, alto, {m madera, mar marquesina, txt rótulo, at sitio x,z, ...}]
const P=[['condesa',/^Residencia/,4.4,2.6,{mar:2.4,txt:'RESIDENCIA MONTE DA CONDESA',at:[-1139,424]}],['condesa',/Óptica/,3.2,2.5,{mar:1.8,txt:'FACULTADE DE ÓPTICA E OPTOMETRÍA'}],['condesa',/Restaurante/,2.6,2.5,{}],
 ['fisica',/^Facultade/,4.2,2.6,{at:[-1315,524],ret:{d:3.4,h:3.4,m:4.8,c:rgb(170,166,156)},txt:'FACULTADE DE FÍSICA'}],['farmacia',/^Fac/,3.6,2.7,{mar:2,txt:'FACULTADE DE FARMACIA'}],['quimica',/^Fac/,2.6,3.6,{m:1,portico:1}],['dereito',/^Fac/,5,2.7,{at:[-746,701],aletas:1,txt:'FACULTADE DE DEREITO'}],
 ['politicas',/Políticas/,3.4,2.6,{mar:2,txt:'CIENCIAS POLÍTICAS E SOCIAIS'}],['politicas',/Relac/,3,2.6,{mar:2,txt:'RELACIÓNS LABORAIS'}],['coie',/Banco/,2.2,2.5,{banda:[204,24,30],txt:'Santander'}],['coie',/^Ofi.*Info/,3,2.6,{mar:1.8,txt:'OFICINA DE INFORMACIÓN UNIVERSITARIA'}],
 ['biblio',/^Bib/,3.4,2.7,{mar:2,txt:'BIBLIOTECA CONCEPCIÓN ARENAL'}],['edu1',/^Fac/,3.2,2.6,{mar:2.4,txt:'CIENCIAS DA EDUCACIÓN'}],['psico',/^Fac/,5,2.9,{mar:2.2,txt:'FACULTADE DE PSICOLOXÍA'}],['etse',/^Escola/,5,2.8,{mar:3,txt:'ESCOLA TÉCNICA SUPERIOR DE ENXEÑARÍA'}],
 ['bioloxia',/^Fac/,4,2.6,{mar:2.4,txt:'FACULTADE DE BIOLOXÍA'}],['emprendia',/^Fund/,3,2.6,{mar:1.6,txt:'EMPRENDIA'}],['cibus',/^Cen/,3,2.6,{txt:'CIBUS'}],['citius',/^Cen/,3.4,2.6,{mar:2,txt:'CiTIUS'}],['ciqus',/^Cen/,3.4,2.6,{mar:2,txt:'CiQUS'}],['servizos',/^Pav/,2.6,2.5,{txt:'PAVILLÓN DE SERVIZOS'}],
 ['economicas',/^Fac.*Emp/,4.4,2.7,{mar:2.6,txt:'CIENCIAS ECONÓMICAS E EMPRESARIAIS'}],['economicas',/Santander/,2.4,2.5,{banda:[204,24,30],txt:'Santander'}],['edunorte',/^Fac/,3.6,2.7,{mar:2,txt:'CIENCIAS DA EDUCACIÓN'}],['escola',/^Col/,2.8,2.6,{txt:'C.E.I.P. LÓPEZ FERREIRO'}],
 ['filoloxia',/^Fac/,4,2.8,{mar:2.6,txt:'FACULTADE DE FILOLOXÍA'}],['comunicacion',/^Fac/,5,3,{mar:4,txt:'CIENCIAS DA COMUNICACIÓN'}],['burgo',/^Caf/,2.6,2.5,{txt:'BURGO DAS NACIÓNS'}],['auditorio',/^Auditorio/,6,2.8,{mar:3}],
 ['medicina',/^Fac/,2.4,3.6,{m:1,portico:2,at:[-81,-213]}],['medicina',/^Caf/,2.2,2.5,{at:[-118,-204]}],['odonto',/^Fac/,3.2,2.7,{mar:1.8,txt:'FACULTADE DE ODONTOLOXÍA'}],['historia',/^Fac/,2.6,4,{m:1,portico:3}],['filosofia',/^Fac/,2.2,3.2,{m:1,rec:1}],['fonseca',/^Com/,2.2,2.6,{m:1}]];
const nombre=id=>{for(const n in D.cam)if(D.cam[n].id===id)return n;};
export const CAMPUS=[];                                  // ids que deja de pintar el generador de calle
const largo=w=>Math.hypot(w[2]-w[0],w[3]-w[1]);
const nor=w=>{const l=largo(w);return[(w[3]-w[1])/l,-(w[2]-w[0])/l];};
const rumbo=w=>{const[a,b]=nor(w);return(Math.atan2(a,b)*180/PI+360)%360;};      // hacia dónde mira: 0 norte, 90 este
// antes de levantar la ciudad: cada puerta, a su pared de verdad
export function preparaCampus(){for(const n in D.cam)CAMPUS.push(D.cam[n].id);
  for(const p of D.poi){const n=nombre(D.b[p[6]].id);if(!n||!C[n]||/^(Aparc|Xard)/.test(p[5]))continue;const d=P.find(q=>q[0]===n&&q[1].test(p[5])),o=d?d[4]:{},x0=o.at?o.at[0]:p[0],y0=o.at?-o.at[1]:p[1],W=d?d[2]:p[4]==='bar'||p[4]==='rest'?2.2:1.8;let m=1e9,B,U;
    for(const v of D.cam[n].v)for(const w of v.w){const l=largo(w);if(w[5]||l<W+1.1||v.z-Math.max(hz(w[0],-w[1]),hz(w[2],-w[3]))<3)continue;let u=((x0-w[0])*(w[2]-w[0])+(y0-w[1])*(w[3]-w[1]))/l;u=Math.max(W/2+.5,Math.min(l-W/2-.5,u));const e=Math.hypot(w[0]+(w[2]-w[0])*u/l-x0,w[1]+(w[3]-w[1])*u/l-y0);if(e<m){m=e;B=w;U=u;}}
    if(!B)continue;const l=largo(B),[nx,ny]=nor(B);B.d??=[];let q=B.d.find(q=>Math.abs(q.u-U)<(q.w+W)/2+.4);
    if(!q)B.d.push(q={u:U,w:W,h:d?d[3]:2.4,o,txt:o.txt});else if(d&&!q.o.txt&&(o.txt||o.portico)){Object.assign(q,{w:W,h:d[3],o,txt:o.txt});q.u=Math.max(W/2+.4,Math.min(l-W/2-.4,q.u));}
    p[0]=B[0]+(B[2]-B[0])*q.u/l;p[1]=B[1]+(B[3]-B[1])*q.u/l;p[2]=nx;p[3]=ny;p.mudo=1;}
}
// ---------- piezas ----------
const caja=(b,x0,x1,y0,y1,z0,z1)=>b.box((x0+x1)/2,y0,(z0+z1)/2,x1-x0,y1-y0,z1-z0);
// paño con huecos de verdad: H=[[x0,x1,y0,y1,fondo]]; pinta(x,y) cambia el material por franjas
function pano(b,A,B,y0,y1,H,tin,z=0){H=H.filter(h=>h[1]-h[0]>.1&&h[3]-h[2]>.1);
  const ys=[...new Set([y0,y1,...tin.map(t=>t[0]),...H.flatMap(h=>[h[2],h[3]])].map(v=>+v.toFixed(3)))].filter(v=>v>=y0-.001&&v<=y1+.001).sort((a,b)=>a-b),mat=y=>{let m=tin[0];for(const t of tin)if(y>=t[0])m=t;b.mat(m[1],m[2]);};
  for(let i=0;i<ys.length-1;i++){const a=ys[i],c=ys[i+1],m=(a+c)/2;if(c-a<.004)continue;mat(m);let x=A;for(const h of H.filter(h=>h[2]<m&&h[3]>m).sort((p,q)=>p[0]-q[0])){if(h[0]>x+.004)b.quad([x,a,z],[h[0],a,z],[h[0],c,z],[x,c,z]);x=Math.max(x,h[1]);}if(B>x+.004)b.quad([x,a,z],[B,a,z],[B,c,z],[x,c,z]);}
  for(const[a,c,d,e,f]of H){mat(e);b.col=mez(b.col,.93);const q=z-f;b.quad([a,d,z],[a,d,q],[a,e,q],[a,e,z]).quad([c,d,q],[c,d,z],[c,e,z],[c,e,q]).quad([a,e,q],[c,e,q],[c,e,z],[a,e,z]).quad([a,d,z],[c,d,z],[c,d,q],[a,d,q]);}}
const lam=(b,x0,x1,y0,y1,z)=>b.quad([x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]);
// ventana: cristal, marco, montantes, travesaños y estores a medio bajar
function ventana(b,x0,x1,y0,y1,z,s,sd){b.mat(CRIS,VID);lam(b,x0,x1,y0,y1,z);const w=x1-x0,n=Math.max(1,Math.round(w/(s.paso||1.2))),p=w/n;
  for(let i=0;i<n;i++)if(hash(sd+i*3.7,y0)<(s.per??.16)){const k=.25+.6*hash(sd+i,y0+9);b.mat(mez(rgb(218,212,196),.55+.3*hash(i,sd)),L.PLAIN);lam(b,x0+i*p,x0+(i+1)*p,y1-(y1-y0)*k,y1,z+.012);}
  const m=.055,q=z+.05;b.mat(s.mc||BL,L.PLAIN);caja(b,x0,x1,y1-m,y1,z,q);caja(b,x0,x1,y0,y0+m,z,q);for(let i=0;i<=n;i++){const x=x0+i*p,e=i?i===n?-m:-m/2:0;caja(b,x+e,x+e+m,y0,y1,z,q);}
  for(const t of s.trav||[])lam(b,x0,x1,y0+(y1-y0)*t-.025,y0+(y1-y0)*t+.025,q-.005);}
function puerta(b,q,y,z,s){const{u,w,h,o}=q,a=u-w/2,c=u+w/2;if(o.m){b.mat(rgb(112,38,30),L.DWOOD);lam(b,a,c,y,y+h,z);const n=w>2?3:2;for(let i=0;i<n;i++)for(const[k0,k1]of[[.06,.3],[.34,.66],[.7,.95]]){const x=a+w*(i+.5)/n;caja(b,x-w/n*.38,x+w/n*.38,y+h*k0,y+h*k1,z,z+.05);}b.mat(rgb(70,24,20),L.PLAIN);for(let i=1;i<n;i++)caja(b,a+w*i/n-.015,a+w*i/n+.015,y,y+h,z,z+.06);return;}
  b.mat(rgb(58,70,76),VID);lam(b,a,c,y,y+h,z);const n=Math.max(2,2*Math.round(w/2.1)),e=s.mc===BL?GR:s.mc||GR;b.mat(e,L.METAL);for(let i=0;i<=n;i++){const x=a+w*i/n;caja(b,x-.035,x+.035,y,y+h,z,z+.07);}caja(b,a,c,y+2.15,y+2.22,z,z+.07);caja(b,a,c,y+h-.07,y+h,z,z+.07);caja(b,a,c,y,y+.12,z,z+.06);b.mat(INOX,L.METAL);for(let i=1;i<n;i+=2)for(const k of[-.12,.12])caja(b,a+w*i/n+k-.015,a+w*i/n+k+.015,y+.8,y+1.4,z+.07,z+.11);}
const signos=[];
// una pared entera
function fachada(b,w,v,S,n,iv,iw){const l=largo(w);if(l<.08)return;const[nx,ny]=nor(w),ry=Math.atan2(nx,-ny);let s={...S,...S.v?.[v.k]};const e=S.w?.(w,l,rumbo(w),v);if(e)s={...s,...e};
  const ux=(w[2]-w[0])/l,uy=(w[3]-w[1])/l,G=(u,d=0)=>hz(w[0]+ux*u+nx*d,-(w[1]+uy*u+ny*d)),zt=v.z,sd=iv*37+iw,H=[],V=[],plano=!v.r;
  const suelo=(a,c)=>w[5]?w[4]+.35:Math.max(G(a,.2),G((a+c)/2,.2),G(c,.2))+.3;
  b.push(w[0],0,-w[1],ry);
  let D0=(w.d||[]).map(q=>{let y=Math.max(G(q.u,.35),G(q.u-q.w/2,1),G(q.u+q.w/2,1),G(q.u,1.6))+.14;q.y=y;return q;});
  const g0=w[5]?w[4]:Math.min(G(0),G(l/2),G(l)),g1=w[5]?w[4]:Math.max(G(0),G(l/2),G(l));
  // planta baja retranqueada: cristal al fondo y pilares delante
  let base=w[4],zcol=0;const ret=!w[5]&&l>6&&(s.ret||w.d?.[0]?.o.ret)&&zt-g1>(s.ret||w.d[0].o.ret).h+2?s.ret||w.d[0].o.ret:0;if(ret){base=g1+ret.h;zcol=-ret.d;b.mat(rgb(206,204,196),L.PLASTER).quad([0,base,-ret.d],[l,base,-ret.d],[l,base,0],[0,base,0]);
    const hs=[];for(let x=.3;x<l-1.2;x+=4.2){const c=Math.min(l-.3,x+4);let ok=true;for(const q of D0)if(q.u+q.w/2>x-.1&&q.u-q.w/2<c+.1)ok=false;if(ok)hs.push([x,c,Math.max(suelo(x,c)+.1,g1+.4),base-.35,.15]);}
    const dh=D0.map(q=>[q.u-q.w/2,q.u+q.w/2,q.y,Math.min(base-.2,q.y+q.h),.25]);pano(b,0,l,w[4],base,[...hs,...dh],[[-1e9,rgb(196,194,188),PAN]],-ret.d);hs.forEach((h,i)=>ventana(b,h[0],h[1],h[2],h[3],-ret.d-.15,s,sd+i));D0.forEach(q=>puerta(b,q,q.y,-ret.d-.25,s));
    b.mat(rgb(150,148,142),L.FLAG);b.quad([0,g1+.06,0],[l,g1+.06,0],[l,g1+.06,-ret.d],[0,g1+.06,-ret.d]).quad([0,w[4],0],[l,w[4],0],[l,g1+.06,0],[0,g1+.06,0]);for(const x of[0,l])for(const k of[0,1]){b.mat(rgb(196,194,188),PAN);k?b.quad([x,w[4],0],[x,w[4],-ret.d],[x,base,-ret.d],[x,base,0]):b.quad([x,w[4],-ret.d],[x,w[4],0],[x,base,0],[x,base,-ret.d]);}
    b.mat(ret.c,L.METAL);const k=Math.max(1,Math.round(l/ret.m));for(let i=0;i<=k;i++){const x=.45+(l-.9)*i/k;b.cyl(x,g1,-.45,.17,.17,base-g1,12);b.solid(x,g1,-.45,.35,3,.35);}for(const q of D0){q.zz=-ret.d;}D0=[];
  }
  // plantas, contadas desde la cornisa
  const top=s.top??(s.cor?s.cor.h+.15:.35),fh=s.fh,tin=[[-1e9,s.col,s.lay]],N=Math.floor((zt-top-base+fh*.45)/fh),filas=[];
  for(let k=0;k<N;k++){const y=zt-top-(k+1)*fh,baja=!w[5]&&!ret&&(k===N-1||y<g0+1.6),t={...s,...(baja&&s.pb),...(k===0&&N>1&&s.ult)};filas.push({y,t,baja});if(baja&&s.pb?.col)tin.unshift([-1e9,s.pb.col,s.pb.lay??s.lay]),tin[1]=[y+fh,s.col,s.lay];if(t.t==='ciega')continue;
    let hh=t.h,si=t.sill;if(t.t==='cristal'&&s.t!=='cristal'){hh=fh-.75;si=.25;}const yb=y+si,yt=Math.min(y+si+hh,zt-top+.02),mg=Math.min(t.marg??.45,l*.2);const pon=(x0,x1)=>{const g=suelo(x0,x1),a=Math.max(yb,g);if(yt-a<Math.min(.6,hh*.6))return;for(const q of D0){if(x1>q.u-q.w/2-.25&&x0<q.u+q.w/2+.25&&a<q.y+q.h+.5){if(t.t==='hueco'||x1-x0<q.w+1.4)return;const A=q.u-q.w/2-.3,B=q.u+q.w/2+.3;if(A-x0>.7)pon(x0,A);if(x1-B>.7)pon(B,x1);return;}}H.push([x0,x1,a,yt,t.prof]);V.push([x0,x1,a,yt,t]);};
    if(t.t==='hueco'){const c=Math.floor((l-.5+(t.mod-t.ww)*.6)/t.mod);const o=(l-c*t.mod)/2;for(let i=0;i<c;i++)pon(o+i*t.mod+(t.mod-t.ww)/2,o+i*t.mod+(t.mod+t.ww)/2);if(!c&&l>t.ww*.6+.8)pon(l/2-t.ww*.3,l/2+t.ww*.3);}
    else if(l>1.5){const c=Math.max(1,Math.round(l/(t.tram||18))),p=(l-2*mg+.5)/c;for(let i=0;i<c;i++)pon(mg+i*p,mg+(i+1)*p-.5);}}
  const dh=D0.map(q=>[q.u-q.w/2,q.u+q.w/2,q.y,q.y+q.h,.45]);
  const zoc=!w[5]&&!ret&&s.zoc?g1+s.zoc[0]:0;if(zoc&&zoc<zt-1){pano(b,0,l,w[4],zoc,dh.concat(H.filter(h=>h[2]<zoc).map(h=>[h[0]-.02,h[1]+.02,h[2],h[3]+1,.1])),[[-1e9,s.zoc[1],SIL]],.09);b.mat(mez(s.zoc[1],1.1),L.FINE);let x=0;for(const h of[...dh,...H].filter(h=>h[2]<zoc+.1).sort((a,b)=>a[0]-b[0])){if(h[0]-x>.05)caja(b,x,h[0],zoc,zoc+.1,-.02,.12);x=Math.max(x,h[1]);}if(l-x>.05)caja(b,x,l,zoc,zoc+.1,-.02,.12);}
  pano(b,0,l,base,zt,[...H,...dh],tin);
  V.forEach(([x0,x1,a,c,t],i)=>{ventana(b,x0,x1,a,c,-t.prof,t,sd*5+i*1.31);
    if(t.lam){b.mat(INOX,L.METAL);for(let y=a+.25;y<c;y+=.34)b.quad([x0,y,-.06],[x1,y,-.06],[x1,y+.07,.02],[x0,y+.07,.02]).quad([x1,y,-.06],[x0,y,-.06],[x0,y+.07,.02],[x1,y+.07,.02]);}
    if(t.rec){const r=t.recw||.2,d=t.recd||.07;b.mat(t.rec,L.FINE);caja(b,x0-r,x0,a-.02,c,-.05,d);caja(b,x1,x1+r,a-.02,c,-.05,d);caja(b,x0-r,x1+r,c,c+r*1.1,-.05,d+.02);if(t.recd)caja(b,x0-r,x1+r,a-r,a,-.05,d);
      if(t.fr){const m=(x0+x1)/2,q=(x1-x0)/2+r+.18,y=c+r*1.1;caja(b,m-q,m+q,y,y+.14,-.05,.3);b.push(m,y+.14,.1,0);b.gable(0,0,0,2*q,.5,.36);b.pop();}}
    if(t.rep){b.mat(t.rec||GRAN2,L.FINE);caja(b,x0-.25,x1+.25,a-.14,a,-.02,.16);}});
  const ex=(d,c0=1,c1=1)=>[-d*c0,l+d*c1];
  // antepechos volados entre ventanas corridas
  if(s.ban)for(let k=0;k<filas.length;k++){const f=filas[k];if(f.t.t!=='tira'||l<1.5)continue;const y0=Math.max(base,(filas[k+1]&&filas[k+1].t.t==='tira'?filas[k+1].y+filas[k+1].t.sill+filas[k+1].t.h+.12:f.y+.1)),y1=f.y+f.t.sill-.06;if(y1-y0>.2&&y0>g1+.8||w[5]&&y1-y0>.2&&y0>w[4]+.1){b.mat(f.t.col,s.lay);caja(b,...ex(s.ban),y0,y1,-.03,s.ban);}}
  if(s.imp)for(const f of filas)if(f.y>Math.max(g1+1.2,base+.4)){b.mat(s.imp.c,L.FINE);caja(b,...ex(s.imp.d),f.y,f.y+s.imp.h,-.02,s.imp.d);}
  if(s.pil&&l>3){b.mat(s.pil.c,L.FINE);const p=s.pil,c=Math.max(1,Math.round(l/(s.t==='hueco'&&p.m%s.mod<.01?p.m:p.m))),cnt=s.t==='hueco'?Math.floor((l-.5+(s.mod-s.ww)*.6)/s.mod):0,o=(l-cnt*s.mod)/2,q=Math.round(p.m/s.mod);const pone=x=>{x=Math.max(p.w/2,Math.min(l-p.w/2,x));for(const h of dh)if(x+p.w/2>h[0]&&x-p.w/2<h[1])return;caja(b,x-p.w/2,x+p.w/2,base,zt-(s.cor?s.cor.h:.02),-.02,p.d);};
    if(cnt){for(let i=0;i<=cnt;i+=q)pone(o+i*s.mod);if(cnt%q)pone(l-p.w/2);if(o>1)pone(p.w/2);}else for(let i=0;i<=c;i++)pone(l*i/c);}
  if(s.cor){const c=s.cor;b.mat(c.c,L.FINE);const y=zt-c.h;caja(b,...ex(c.d*.3),y,y+c.h*.4,-.02,c.d*.3);if(c.den)for(let x=.2;x<l;x+=.55)caja(b,x,x+.27,y+c.h*.4,y+c.h*.58,-.02,c.d*.55);caja(b,...ex(c.d),y+c.h*.58,zt,-.02,c.d);
    if(s.ant&&!w[5]){caja(b,-.1,l+.1,zt,zt+.85,-.35,-.02);caja(b,-.2,l+.2,zt+.85,zt+1.0,-.45,.08);const k=Math.max(1,Math.round(l/8.4));if(l>5)for(let i=0;i<=k;i++)b.pinnacle(.3+(l-.6)*i/k,zt+1,-.18,1.1,.2);}}
  if(s.cop&&(plano||s.coph>.6)){const c=s.coph??.55;b.mat(s.cop,plano&&s.lay>=30?s.lay===SIL?SIL:L.CONC:L.CONC);caja(b,-.06,l+.06,zt-.02,zt+c-.08,-.26,s.ban||.04);b.mat(mez(s.cop,1.12),L.PLAIN);caja(b,-.1,l+.1,zt+c-.08,zt+c,-.32,(s.ban||.04)+.05);}
  if(!plano&&!s.cor&&!(s.cop&&s.coph>.6)){const o=s.ale??.5,c=v.r===2?s.met||GR:s.teja||TEJA;b.mat(c,v.r===2?NERV:L.TILE);b.quad([-o*.6,zt-.12,o],[l+o*.6,zt-.12,o],[l,zt+.05,0],[0,zt+.05,0]);b.mat(rgb(224,220,208),L.PLASTER);b.quad([0,zt-.3,0],[l,zt-.3,0],[l+o*.6,zt-.26,o],[-o*.6,zt-.26,o]);b.mat(rgb(120,112,100),L.METAL);caja(b,-o*.6,l+o*.6,zt-.27,zt-.1,o-.02,o+.09);}
  // puertas, escalones y marquesinas
  for(const q of w.d||[]){const z=q.zz??0;if(!ret)puerta(b,q,q.y,-.45,s);const g=G(q.u,z+1.9),c=q.w+1.2,o=q.o;b.mat(rgb(170,164,152),L.FINE);const nn=Math.max(1,Math.min(14,Math.round((q.y-g)/.17)));const des=1.25;b.box(q.u,Math.min(g,q.y-.3)-.8,z+des/2-.2,c,q.y-Math.min(g,q.y-.3)+.8,des+.4,true);for(let i=1;i<nn;i++)b.box(q.u,g-.8,z+des+(i-.5)*.33,c,q.y-i*.17-g+.8,.33,true);
    if(o.mar){const y=q.y+q.h+.25;b.mat(s.lay===NERH||s.lay===NERV?GR:mez(s.col,1.02),s.lay===SIL?SIL:L.CONC);b.box(q.u,y,z+o.mar/2,q.w+2,.28,o.mar);b.mat(OSC,L.METAL);for(const k of[-1,1]){b.cyl(q.u+k*(q.w/2+.7),g-.4,z+o.mar-.25,.07,.07,y-g+.4,8);b.solid(q.u+k*(q.w/2+.7),g,z+o.mar-.25,.16,2.5,.16);}b.mat(rgb(255,240,214),L.GLASS+2).box(q.u,y-.03,z+o.mar*.55,q.w*.6,.03,.25);}
    if(o.aletas){const y=q.y+q.h+.3;b.mat(s.col,L.CONC);b.box(q.u,y,z+1.3,Math.min(l-1,17),.35,2.6);b.mat(mez(s.col,1.05),VERT);const W=Math.min(l-1,17),k=Math.round(W/1.25);for(let i=0;i<=k;i++){b.push(q.u-W/2+W*i/k,y+.2,z+1.9,.6);b.box(0,0,0,.18,1.7,1.5);b.pop();}for(const e of[-1,1]){b.mat(s.col,L.CONC);b.box(q.u+e*(W/2-.4),g-.5,z+2.2,.45,y-g+.5,.45,true);}}
    if(o.banda){b.mat(rgb(...o.banda),L.PLAIN);b.box(q.u,q.y+q.h+.15,z+.14,q.w+3,.75,.22);}
    if(q.txt){const y=q.y+q.h+(o.mar?.39:.52),d=z+(o.mar?o.mar+.03:o.banda?.27:(s.ban||0)+.14),W=Math.min(q.w+(o.mar?1.7:2.6),q.txt.length*.36+.4),x=w[0]+ux*q.u+nx*d,yy=w[1]+uy*q.u+ny*d;
      if(o.mar){b.mat(rgb(236,236,232),L.PLAIN);b.box(q.u,y-.17,z+o.mar-.02,W+.2,.62,.07);signos.push([q.txt,x,y+.14,-yy,ry,W,.5,'#1d3b78',null,'bold 62px Arial']);}else signos.push([q.txt,x,y,-yy,ry,W,.5,o.banda?'#ffffff':s.lay===NERH?'#f0f0ee':'#1d3b78',null,'bold 64px Arial']);}
    if(o.portico)portico(b,q,o.portico,s,zt,G);}
  b.pop();
  // choques
  const dx=nx*zcol,dy=ny*zcol;addWall({x0:w[0]+dx,z0:-w[1]-dy,x1:w[2]+dx,z1:-w[3]-dy,nx,nz:-ny,y0:w[4],y1:zt+.4,b:-1,f:1});
}
const colj=(b,x,y,z,r,h)=>{b.lathe(x,y,z,[[r*1.5,0],[r*1.5,r*.4],[r*1.25,r*.55],[r*1.3,r*.8],[r*1.02,r],[r*1.02,h*.35],[r*.86,h-r*1.3],[r*1.05,h-r*1.2],[r*.95,h-r]],18);for(const s of[-1,1]){b.push(x+s*r*1.05,y+h-r*.75,z,0,1,PI/2);b.cyl(0,-r*1.0,0,r*.42,r*.42,r*2,12);b.pop();}b.box(x,y+h-r*.4,z,r*3.1,r*.4,r*2.5);b.solid(x,y,z,r*2,h,r*2);};
// portadas de piedra: 1 Química, 2 Medicina, 3 Xeografía e Historia
function portico(b,q,k,s,zt,G){const x=q.u,y=q.y,c=s.rec||GRAN2,F=()=>b.mat(c,L.FINE),W=q.w/2;
  if(k===1){F();for(const e of[-1,1]){b.box(x+e*(W+.45),y-.4,.3,.6,q.h+1,.65,true);}b.box(x,y+q.h+.05,.3,q.w+2.2,.55,.75).box(x,y+q.h+.6,.4,q.w+2.8,.22,1.1);b.push(x,y+q.h+.82,.35).gable(0,0,0,q.w+2.8,1.0,.9).pop();return;}
  const H=k===3?Math.min(10.5,zt-y-3.6):5.6,D=k===3?2.4:2.2,xs=k===3?[-7.2,-3.4,3.4,7.2]:[-2.7,2.7],r=k===3?.55:.36,A=(k===3?8.2:3.5);
  const g=Math.min(G(x-A,D+2),G(x+A,D+2),G(x,D+3)),nn=Math.max(3,Math.round((y-g)/.17));b.mat(GRAN,L.FINE);b.box(x,g-1,D/2,2*A,y-g+1,D+1.2,true);for(let i=1;i<nn;i++)b.box(x,g-1,D+.6+(i-.5)*.36,2*A-1.6,y-i*.17-g+1,.36,true);for(const e of[-1,1])b.box(x+e*(A-.4),g-3,D+.6+nn*.18,.9,y-g+3.35,nn*.36,true);
  F();for(const u of xs){b.box(x+u,y,D-.1,r*3.2,.9,r*3.2,true);colj(b,x+u,y+.9,D-.1,r,H-.9);b.box(x+u,y,.12,r*2,H,.3);}
  b.box(x,y+H,D/2,2*A,.55,D+.5).box(x,y+H+.55,D/2,2*A+.1,.5,D+.4);b.mat(mez(c,.96),L.FINE);b.box(x,y+H+1.05,D/2,2*A+.7,.22,D+1.1).box(x,y+H+1.27,D/2,2*A+1.1,.18,D+1.5);
  if(k===2){b.push(x,y+H+1.45,D/2);F();b.gable(0,0,0,2*A+1.1,1.7,D+1.4);b.pop();b.mat(rgb(188,166,124),L.STONE);b.push(x,y+H+1.55,D+.8);b.ext(0,0,0,[[-2.9,0],[2.9,0],[0,1.25]],.08);F();b.ring(0,.5,.06,.26,.4,.12,0,0,2*PI,18);for(const e of[-1,1])b.box(e*1.1,.05,.05,.9,.28,.12);b.pop();
    // remate alto con escudo
    F();b.box(x,zt,-.1,2*A+1,1.3,.5);b.push(x,zt+1.3,-.1);b.gable(0,0,0,2*A+1.6,2.1,.7);b.pop();b.mat(rgb(188,166,124),L.STONE);b.ext(x,zt+1.1,.22,[[-.7,0],[-.85,1.5],[.85,1.5],[.7,0],[0,-.55]],.2);F();b.sph(x,zt+2.85,.2,.34,10);b.pinnacle(x,zt+3.3,-.1,1.3,.24);}
  else{// balcón, balaustrada y grupo escultórico en lo alto
    F();const y1=y+H+1.45;for(const e of xs)b.box(x+e,y1,D-.2,1.2,1.3,1.2);b.box(x,y1,D-.1,2*A,.18,.5).box(x,y1+1.05,D-.1,2*A,.16,.5);for(let i=0;i<Math.round(2*A/.36);i++)b.lathe(x-A+.18+i*.36,y1+.18,D-.1,[[.09,0],[.05,.12],[.1,.32],[.05,.6],[.09,.87]],6);
    b.mat(rgb(198,188,166),L.FINE);for(const e of xs)b.statue(x+e,y1+1.3,D-.2,2.5);F();b.box(x,y1,-.1,5.2,2.2,1.6).box(x,y1+2.2,-.1,5.8,.25,2);b.mat(rgb(198,188,166),L.FINE);b.statue(x,y1+2.45,0,3.3);b.push(x-1.5,y1+2.45,.1,.5).statue(0,0,0,2.3).pop();b.push(x+1.5,y1+2.45,.1,-.5).statue(0,0,0,2.3).pop();b.sph(x-2.3,y1+2.6,.1,.45,9,.7).sph(x+2.3,y1+2.6,.1,.45,9,.7);
    b.mat(GRAN2,L.FINE);b.ring(x,y+q.h+.02,.1,W,W+.4,.5,0,0,PI,18);b.mat(CRIS,VID).ext(x,y+q.h,.02,Array.from({length:15},(_,i)=>[Math.cos(PI*i/14)*W,Math.sin(PI*i/14)*W]),.06);}
}
function tejado(b,v,s,n){const V=v.v,F=v.f;if(v.r===1)b.mat(s.teja||TEJA,L.TILE);else if(v.r===2)b.mat(s.met||GR,NERV);else if(s.met2)b.mat(s.met2,NERV);else b.mat(GRAVA,L.GRAVEL);
  if(n==='burgo'&&v.r===2){}for(let i=0;i<F.length;i+=3){const P=[0,1,2].map(k=>{const o=F[i+k]*3;return[V[o],V[o+2],-V[o+1]];}),[a,p,c]=P,up=(p[2]-a[2])*(c[0]-a[0])-(p[0]-a[0])*(c[2]-a[2]);up>0?b.tri(a,p,c):b.tri(a,c,p);}
  // casetones, extractores y claraboyas sobre las cubiertas planas
  if(!v.r&&v.a>350&&n!=='condesa'){const t=F.length/3;for(let k=0;k<Math.min(5,v.a/350);k++){let i=0,m=0;for(let q=0;q<6;q++){const j=Math.floor(hash(k*7.3+q,v.a)*t)*3,A=F[j]*3,B=F[j+1]*3,E=F[j+2]*3,ar=Math.abs((V[B]-V[A])*(V[E+1]-V[A+1])-(V[E]-V[A])*(V[B+1]-V[A+1]));if(ar>m){m=ar;i=j;}}if(m<30)continue;const x=(V[F[i]*3]+V[F[i+1]*3]+V[F[i+2]*3])/3,y=(V[F[i]*3+1]+V[F[i+1]*3+1]+V[F[i+2]*3+1])/3;
    const w=v.w[0],ry=Math.atan2(w[3]-w[1],w[2]-w[0]);b.push(x,v.z,-y,ry);if(hash(k,v.a)<.5){b.mat(rgb(188,192,194),L.METAL);b.box(0,.15,0,2.4,1.3,1.5);b.mat(OSC,L.PLAIN);b.box(0,.35,.77,2.0,.9,.03);b.cyl(-.6,1.45,0,.4,.4,.12,14).cyl(.6,1.45,0,.4,.4,.12,14);}else{b.mat(mez(s.col,.95),L.CONC);b.box(0,0,0,2.6,.45,2.6);b.mat(rgb(120,142,150),VID);b.pyr(0,.45,0,2.3,.9);}b.pop();}}}
// ---------- pavillón polideportivo ----------
function pavillon(b,scene){const c={p:[4,.5]},VE=rgb(120,122,98),OC=rgb(142,118,84),RB=rgb(104,52,44),MA=rgb(104,82,62),Q=[[-1104.4,-548.2],[-1094.4,-554.8],[-1073.2,-553.1],[-1064.6,-542.5],[-1067,-511.8],[-1068.5,-496.1],[-1078.6,-487.9],[-1099.8,-489.7],[-1108.2,-499.8]],n=Q.length,cx=-1086.5,cy=-521.5;
  // eje del edificio, girado 5°: v sur-norte; la cubierta sube hacia el centro
  const ax=(x,y)=>(x-cx)*-.087+(y-cy)*.996,top=(x,y)=>256.1-Math.abs(ax(x,y))*.085,SO=246.3,BA=248.5,dentro=(p,d)=>{const l=Math.hypot(p[0]-cx,p[1]-cy);return[p[0]-(p[0]-cx)/l*d,p[1]-(p[1]-cy)/l*d];};
  const quad=(a,c,y0,y1,t0=y1,t1=y1)=>b.quad([a[0],y0,-a[1]],[c[0],y0,-c[1]],[c[0],t1,-c[1]],[a[0],t0,-a[1]]);
  for(let i=0;i<n;i++){const a=Q[i],e=Q[(i+1)%n],l=Math.hypot(e[0]-a[0],e[1]-a[1]),ux=(e[0]-a[0])/l,uy=(e[1]-a[1])/l,nx=uy,ny=-ux,ry=Math.atan2(nx,-ny),cor=ax(...a)*ax(...e)<0?ax(...a)/(ax(...a)-ax(...e)):0,ps=cor?[a,[a[0]+(e[0]-a[0])*cor,a[1]+(e[1]-a[1])*cor],e]:[a,e];
    for(let k=0;k<ps.length-1;k++){const p=ps[k],q=ps[k+1],t0=top(...p),t1=top(...q);b.mat(VE,NERV);quad(p,q,BA,0,t0-.35,t1-.35);b.mat(RB,L.METAL);const o=.16,P=[p[0]+nx*o,p[1]+ny*o],K=[q[0]+nx*o,q[1]+ny*o];b.quad([P[0],t0-.4,-P[1]],[K[0],t1-.4,-K[1]],[K[0],t1+.08,-K[1]],[P[0],t0+.08,-P[1]]);b.quad([p[0],t0-.4,-p[1]],[q[0],t1-.4,-q[1]],[K[0],t1-.4,-K[1]],[P[0],t0-.4,-P[1]]);b.quad([P[0],t0+.08,-P[1]],[K[0],t1+.08,-K[1]],[q[0],t1+.08,-q[1]],[p[0],t0+.08,-p[1]]);}
    b.push(a[0],0,-a[1],ry);b.mat(RB,L.METAL);caja(b,-.05,l+.05,BA-.12,BA+.1,-.1,.14);b.mat(OC,L.PLASTER);lam(b,0,l,SO,BA-.1,-.12);b.mat(rgb(138,128,112),L.CONC);caja(b,-.05,l+.05,SO-.25,SO+.05,-.3,.05);
    const m=Math.max(1,Math.round(l/6.2));for(let k=0;k<=m;k++){if(k===m)continue;const x=.35+(l-.35)*k/m,g=hz(a[0]+ux*x,-(a[1]+uy*x));b.mat(rgb(154,148,136),L.CONC);b.box(x,g-1,-.4,.42,SO-g+1,.42,true);b.mat(OC,L.PLASTER);caja(b,x-.06,x+.06,SO,BA-.1,-.13,-.06);}
    b.pop();
    // sofito, muro retranqueado con paneles ocres y ventanas altas
    const A=dentro(a,3.8),E=dentro(e,3.8);b.mat(rgb(112,98,82),L.CONC);b.quad([A[0],SO-.2,-A[1]],[E[0],SO-.2,-E[1]],[e[0],SO-.2,-e[1]],[a[0],SO-.2,-a[1]]);
    const L2=Math.hypot(E[0]-A[0],E[1]-A[1]),g=Math.min(hz(A[0],-A[1]),hz(E[0],-E[1]))-.8,gm=Math.max(hz(A[0],-A[1]),hz(E[0],-E[1]));const nr=Math.atan2((E[1]-A[1])/L2,(E[0]-A[0])/L2);b.push(A[0],0,-A[1],nr);
    const hs=[];const nv=Math.floor(L2/4.4);for(let k=0;k<nv;k++){const x=(L2-nv*4.4)/2+k*4.4;hs.push([x+1,x+3.4,SO-1.75,SO-1.1,.2]);}const dr=c.p&&c.p[0]===i?c.p[1]*L2:null;const dh=dr!==null?[[dr-1.9,dr+1.9,gm+.12,gm+2.75,.3]]:[];
    pano(b,0,L2,g,SO-.2,[...hs.filter(h=>!dh.length||h[1]<dr-2||h[0]>dr+2||h[2]>gm+3),...dh],[[-1e9,MA,L.PLASTER]]);for(const h of hs)ventana(b,h[0],h[1],h[2],h[3],-.2,{paso:1.2,mc:BL,per:0},i);
    b.mat(rgb(206,170,84),L.PLASTER);if(!dh.length)for(let k=0;k<nv;k+=2){const x=(L2-nv*4.4)/2+k*4.4;if(gm+2.3<SO-1.7)caja(b,x+.3,x+4.1,gm+.35,Math.min(gm+2.1,SO-1.9),0,.04);}
    if(dh.length)puerta(b,{u:dr,w:3.8,h:2.63,o:{}},gm+.12,-.3,{mc:BL});b.pop();addWall({x0:A[0],z0:-A[1],x1:E[0],z1:-E[1],nx,nz:-ny,y0:g,y1:SO,b:-1,f:1});addWall({x0:a[0],z0:-a[1],x1:e[0],z1:-e[1],nx,nz:-ny,y0:SO-.2,y1:256,b:-1,f:1});}
  // cubierta de chapa: dos faldones con cumbrera y cuatro lucernarios de lado a lado
  {const pts=[];for(let i=0;i<n;i++){const a=Q[i],e=Q[(i+1)%n],va=ax(...a),ve=ax(...e);pts.push(a);if(va*ve<0){const k=va/(va-ve);pts.push([a[0]+(e[0]-a[0])*k,a[1]+(e[1]-a[1])*k]);}}for(const s of[-1,1]){const p=pts.filter(q=>ax(...q)*s>=-1e-6);b.mat(rgb(150,88,78),NERV);const ord=p.map(q=>[Math.atan2(q[1]-cy-s*9,q[0]-cx),q]).sort((a,b)=>a[0]-b[0]).map(q=>q[1]);for(let i=1;i<ord.length-1;i++){const T=q=>[q[0],top(...q)+.06,-q[1]];b.tri(T(ord[0]),T(ord[i]),T(ord[i+1]));}}
    b.push(cx,0,-cy,.087);b.mat(rgb(122,66,58),L.METAL);b.box(0,256.05,0,41,.18,.9);for(const[z,w]of[[-24,18],[-14,14],[11,13],[20,15]]){const y=256.1-Math.abs(z)*.085;b.mat(rgb(122,66,58),L.METAL).box(0,y,z,w+.6,.3,1.0);b.mat(rgb(206,216,216),VID).box(0,y+.28,z,w,.12,.7);}for(const x of[-9,0,9]){b.mat(rgb(110,44,38),L.METAL).box(x,256.1,.9,2.6,.6,.9);}b.pop();}
  // miradores acristalados en los chaflanes y escaleras blancas de hierro
  const mir=(i,esc)=>{const a=Q[i],e=Q[(i+1)%n],l=Math.hypot(e[0]-a[0],e[1]-a[1]),ux=(e[0]-a[0])/l,uy=(e[1]-a[1])/l,ry=Math.atan2(uy,ux),x0=l*.12,x1=l*.88,d=2.1;b.push(a[0],0,-a[1],ry);b.mat(RB,L.METAL);caja(b,x0,x1,SO+.15,SO+.45,0,d);caja(b,x0,x1,SO+4.55,SO+4.75,0,d+.15);
    b.mat(CRIS,VID);lam(b,x0+.05,x1-.05,SO+.45,SO+4.55,d-.1);b.quad([x0+.05,SO+.45,0],[x0+.05,SO+.45,d-.1],[x0+.05,SO+4.55,d-.1],[x0+.05,SO+4.55,0]).quad([x1-.05,SO+.45,d-.1],[x1-.05,SO+.45,0],[x1-.05,SO+4.55,0],[x1-.05,SO+4.55,d-.1]);b.mat(BL,L.PLAIN);const k=Math.round((x1-x0)/1.15);for(let j=0;j<=k;j++){const x=x0+(x1-x0)*j/k;caja(b,x-.04,x+.04,SO+.45,SO+4.55,d-.1,d);}for(const x of[x0,x1-.08])for(const z of[.1,1.05])caja(b,x,x+.08,SO+.45,SO+4.55,z,z+.07);for(const y of[.45,1.45,3.4,4.45])for(const q of[0])caja(b,x0,x1,SO+y,SO+y+.08,d-.1,d+.01);
    if(esc){// dos tramos en zigzag con barandilla blanca
      const g=hz(a[0]+ux*l/2+uy*3.4,-(a[1]+uy*l/2-ux*3.4)),H=SO+.4-g,m=H/2,run=m*1.55,z0=d+.1,cx=(x0+x1)/2;const tr=(xa,ya,xb,yb,z)=>{const L_=Math.hypot(xb-xa,yb-ya),an=Math.atan2(yb-ya,xb-xa);for(const q of[0,1.3]){b.mat(BL,L.PLAIN);b.push((xa+xb)/2,(ya+yb)/2,z+q,0,1,0,an);b.box(0,-.28,0,L_,.24,.06).box(0,.95,0,L_,.06,.05).box(0,.5,0,L_,.03,.03);b.pop();}const nn=Math.round(Math.abs(yb-ya)/.18);for(let i=0;i<nn;i++){const x=xa+(xb-xa)*(i+.5)/nn,y=ya+(yb-ya)*(i+1)/nn;b.mat(rgb(150,152,152),L.METAL).box(x,y-.05,z+.65,Math.abs(xb-xa)/nn+.03,.05,1.3,false);b.solid(x,y-.6,z+.65,Math.abs(xb-xa)/nn+.03,.6,1.3);if(i%4===0){b.mat(BL,L.PLAIN);for(const q of[0,1.3])b.box(x,y,z+q,.04,.95,.04);}}};
      tr(cx-run/2,g,cx+run/2,g+m,z0+1.45);tr(cx+run/2,g+m,cx-run/2,g+2*m,z0);b.mat(rgb(150,152,152),L.METAL).box(cx+run/2+.65,g+m-.06,z0+1.35,1.3,.06,2.8);b.solid(cx+run/2+.65,g+m-.6,z0+1.35,1.3,.6,2.8);b.box(cx-run/2-.65,g+2*m-.06,z0+.6,1.3,.06,1.4);b.mat(BL,L.PLAIN);for(const[x,z]of[[cx+run/2+1.25,z0],[cx+run/2+1.25,z0+2.7],[cx-run/2-1.25,z0+1.3]])b.box(x,g-.4,z,.09,(x>cx?m:2*m)+1.35,.09);b.box(cx+run/2+1.25,g+m+.92,z0+1.35,.05,.06,2.7);}
    b.pop();};mir(5,1);mir(2,0);mir(7,0);mir(0,1);
  // cuerpos bajos del oeste
  for(const[x,y,w,d]of[[-1109.6,-502.8,4,3.6],[-1106.9,-539.9,3.8,4]]){const g=hz(x,-y);b.push(x,0,-y,.087);b.mat(OC,L.PLASTER).box(0,g-1,0,w,4.1,d,true);b.mat(rgb(150,88,78),L.TILE).box(0,g+3.1,0,w+.5,.2,d+.5);b.mat(rgb(80,50,40),L.DWOOD).box(-w/2-.02,g,0,.08,2.1,1.1);b.pop();}
  // letras ocres sobre la chapa, mirando al este y al norte
  const let_=(i,t0,t,W)=>{const a=Q[i],e=Q[(i+1)%n],l=Math.hypot(e[0]-a[0],e[1]-a[1]),ux=(e[0]-a[0])/l,uy=(e[1]-a[1])/l,u=l*t0,x=a[0]+ux*u+uy*.14,y=a[1]+uy*u-ux*.14;signos.push([t,x,BA+2.2,-y,Math.atan2(uy,ux),W,2.2,'#caa860',null,'bold 84px Trebuchet MS']);};let_(3,.55,'pavillón da universidade de Santiago',27);
}
// ---------- Monte da Condesa: remates ----------
function condesaX(b){const K=(x,z,f)=>{b.push(x,0,z,-.0855);f();b.pop();};
  // lucernarios de cristal en pirámide del Centro de Transfusión
  for(const[x,z]of[[-1102.4,425],[-1100.4,446.5]])K(x,z,()=>{b.mat(HC,L.CONC).box(0,246.1,0,7.2,.9,7.2);b.mat(rgb(104,130,140),VID).pyr(0,247,0,6.6,2.4);b.mat(BL,L.PLAIN);for(let i=0;i<4;i++){b.push(0,247,0,i*PI/2+PI/4);const l=Math.hypot(3.3*1.414,2.4);b.push(0,1.2,2.33,0,1,Math.atan2(2.4,4.667)).box(0,-.04,0,.09,.09,l).pop();b.pop();}b.box(0,246.95,0,6.9,.1,6.9);});
  // rejilla de lucernarios corridos del ala oeste
  K(-1175.5,407,()=>{b.mat(HC,L.CONC);for(const s of[-1,1])b.box(s*3.6,246.1,0,.3,1.1,27);for(let i=0;i<=13;i++)b.box(0,246.1,-13.3+i*2.05,7.2,1.1,.35);b.mat(rgb(60,74,82),VID);b.box(0,246.3,0,6.9,.15,26.5);});
  // chimeneas, casetones y máquinas
  for(const[x,z,w,h,d]of[[-1138,406,3.2,2.2,3.2],[-1149,392,2.2,1.4,4],[-1126,404,2.2,1.6,1.6],[-1122,393,1.4,2.6,1.4]])K(x,z,()=>{b.mat(HC,VERT).box(0,259.2,0,w,h,d);b.mat(mez(HC,1.1),L.CONC).box(0,259.2+h,0,w+.4,.2,d+.4);});K(-1110.5,398,()=>{b.mat(rgb(192,196,198),L.METAL);for(const x of[-3,0,3])b.box(x,264.2,1,2.2,1.6,3.4);for(const x of[-3,0,3])b.cyl(x,265.8,1,.7,.7,.2,14);});
  // cubierta de la entrada: losa de hormigón sobre pilares
  K(-1108.5,461.8,()=>{const g=hz(-1108.5,461.8);b.mat(rgb(240,240,236),L.PLAIN).box(4.5,g+3.5,-.7,11.5,1.1,.18);signos.push(['Centro de Transfusión de Galicia',-1104+.1,g+4.05,461.9,-.0855,10.5,.8,'#c4161c',null,'bold 60px Arial']);});
  // tótem azul de la USC en la esquina de San Lourenzo y contenedores
  {const x=-1078,z=336,g=hz(x,z);b.push(x,g,z,.9);b.mat(rgb(28,58,140),L.PLAIN).box(0,0,0,1.15,3.9,.35,true);b.mat(rgb(236,236,232),L.PLAIN).box(0,3.9,0,1.15,.75,.35);b.mat(rgb(40,40,42),L.PLAIN).box(0,4.05,.0,.5,.45,.37);b.pop();signos.push(['CAMPUS VIDA',x+Math.sin(.9)*.2,g+2.2,z+Math.cos(.9)*.2,.9,1.05,.4,'#ffffff',null,'bold 120px Arial'],['USC',x+Math.sin(.9)*.2,g+3.2,z+Math.cos(.9)*.2,.9,1,.6,'#ffffff',null,'bold 300px Arial']);}
}
// ---------- Auditorio: letras de la caja de granito ----------
function auditorioX(){const v=D.cam.auditorio.v.find(v=>v.k===0);const pq=D.poi.find(p=>/^Auditorio de G/.test(p[5]));let W,m=0;for(const w of v.w){const[a,c]=nor(w),l=largo(w)*(a*pq[2]+c*pq[3]);if(l>m){m=l;W=w;}}if(!W)return;const[nx,ny]=nor(W),l=largo(W);signos.push(['AUDITORIO DE GALICIA',(W[0]+W[2])/2+nx*.1,v.z-1.6,-((W[1]+W[3])/2+ny*.1),Math.atan2(nx,-ny),Math.min(15,l*.8),1.0,'#4a4438',null,'bold 74px Arial']);}
// altura del tejado en un punto
const cubierta=(x,y)=>{let r=0;for(const n in D.cam)for(const v of D.cam[n].v){const V=v.v,F=v.f;for(let i=0;i<F.length;i+=3){const[a,c,d]=[0,1,2].map(k=>F[i+k]*3),q=(V[c+1]-V[d+1])*(V[a]-V[d])+(V[d]-V[c])*(V[a+1]-V[d+1]);if(!q)continue;const s=((V[c+1]-V[d+1])*(x-V[d])+(V[d]-V[c])*(y-V[d+1]))/q,t=((V[d+1]-V[a+1])*(x-V[d])+(V[a]-V[d])*(y-V[d+1]))/q;if(s>=0&&t>=0&&s+t<=1)r=Math.max(r,s*V[a+2]+t*V[c+2]+(1-s-t)*V[d+2]);}}return r;};
export function campus(scene,go){
  go(b=>pavillon(b,scene));go(condesaX);auditorioX();
  for(const n in C){const S=C[n];go(b=>{D.cam[n].v.forEach((v,iv)=>{v.w.forEach((w,iw)=>fachada(b,w,v,S,n,iv,iw));tejado(b,v,{...S,...S.v?.[v.k]},n);});});}
  // linternas de cristal en las cubiertas de Educación
  go(b=>{for(const[x,y,m]of[[-1407.6,-599.4],[-1383.5,-595.1],[-1436.6,-635.3],[-1432.4,-659.4],[-1372.5,-634.6],[-1402.4,-682.8],[-1378.4,-678.2]]){const y0=cubierta(x,y);if(!y0)continue;b.push(x,y0-232.6,-y,-.17);b.mat(rgb(96,98,98),L.METAL).box(0,232.2,0,3.4,.9,3.4);b.mat(rgb(110,132,140),VID).pyr(0,233.1,0,3.3,1.5);b.pop();}});
  for(const s of signos)rotulo(scene,...s);D.cam=null;
}
