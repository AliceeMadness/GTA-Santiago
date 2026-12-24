// Huecos de las fachadas en geometría: jambas, carpinterías, alféizares, puertas, escaparates, galerías, zócalos y bajantes.
// De lejos los dibuja el shader de fachada; cerca de la cámara la pared se abre y aquí van las piezas de verdad.
import * as THREE from 'three';
import {G,GLSL,addU,hash} from './core.js';
// tipos de hueco: 1 ventana · 2 puerta de madera · 3 escaparate · 4 persiana metálica · 5 arco abierto · 6 galería · 7 arco acristalado · 8 terraza hundida · 9 portal acristalado
export const T_={VEN:1,PUE:2,ESC:3,PER:4,ARC:5,GAL:6,ARV:7,TER:8,POR:9};
// piezas opcionales de cada hueco
const F={PIEDRA:1,ALF:2,CUART:4,PERS:8,BAJO:16,FALDON:32,REJA:64,TOLDO:128,CERR:256,PTA:512,ANCHA:2048,ANTE:4096,LISO:8192};
export {F as PIEZAS};
// ---------- mismo reparto de huecos en JavaScript y en el shader ----------
export const REPARTO=/*glsl*/`
// devuelve tipo de hueco; c=centro x, r=(ancho,alto), y0=arranque; todo en metros sobre la pared
int hueco(vec2 uv,int st,int vr,float seed,float nb,float len,vec4 a2,vec4 a3,vec4 a4,float eave,out float cx,out vec2 r,out float y0,out float bi,out float fl,out float gb){
  float ww=a2.x,wh=a2.y,sill=a2.z,fh=a2.w,gf=a3.x,mg=a3.y,lo=a3.z;cx=0.;r=vec2(1.);y0=0.;bi=0.;fl=0.;gb=0.;
  if(a4.w<-.5)return 0;if(a4.w>.5){int k=int(nb+.5);bi=float(k%64);fl=float(k/64);cx=len*.5;r=a2.xy;y0=sill;gb=a4.x;return int(a4.w+.5);}
  float bw=(len-2.*mg)/nb;bi=floor((uv.x-mg)/bw);if(bi<0.||bi>=nb)return 0;cx=mg+(bi+.5)*bw;
  float t=cx/len;gb=a4.x*(1.-t)*(1.-2.*t)+a3.w*4.*t*(1.-t)+a4.y*t*(2.*t-1.);
  float gl=0.;if((vr&16)!=0)gl=-9.;else if(st!=5&&st!=8&&st!=9){if(gf-gb<2.35)gl=ceil((gb+2.35-gf)/fh);else if(gb<-2.35)gl=ceil((gb+2.35)/fh)-1.;}
  fl=uv.y>=gf?1.+floor((uv.y-gf)/fh):uv.y>=0.?0.:floor(uv.y/fh);if(fl<gl){if(uv.y<gb)return 0;fl=gl;}
  float base=fl>.5?gf+(fl-1.)*fh:fl*fh,top=fl>=0.?gf+fl*fh:(fl+1.)*fh,H=top-gb;bool low=fl==gl;int tp=1;
  if(low&&(vr&4)!=0){tp=5;r=vec2(bw-.84,H-.75);r.x=min(r.x,2.*r.y-.4);y0=gb;}
  else if(low&&(vr&2)!=0&&!(bi==a4.z&&nb>2.5)){tp=3;r=vec2(min(bw-.44,4.4),min(H-.55,3.3));y0=gb;}
  else if(low&&(vr&64)!=0){tp=4;r=vec2(min(bw-.6,3.2),min(2.4,H-.3));y0=gb;}
  else if(low&&bi==a4.z&&(vr&128)==0){bool md=st==2||st==3||st==7;tp=md?9:2;r=md?vec2(min(1.7,bw-.5),min(2.6,H-.35)):vec2(min(1.24,ww+.2),min(2.45,H-.35));y0=gb;}
  else if((vr&16)!=0){tp=6;r=vec2(bw,fh-.55);y0=base+.3;}
  else{r=vec2(ww,wh);y0=base+sill;if(low&&(vr&128)==0){y0=max(base+max(sill,.95),gb+.9);r.y=min(wh,top-.35-y0);}if(st==8||(st==6&&low&&seed>400.)){tp=7;}}
  if(r.y<.5||r.x<.3||y0<lo-.35||y0+r.y>eave-.1)return 0;return tp;}
`;
const LARG=30;                       // números por pared
export const reg=[],PUERTAS=new Map();               // paredes con huecos
// a2=[ww,wh,sill,fh] a3=[gf,mg,lo,gm] a4=[g0,g1,puerta,tipo]
export const BAJOS=new Map();          // paredes con ficha: tramos de la planta baja sin zócalo
export function pared(x0,y0,x1,y1,zb,nx,nz,col,a0,a1,a2,a3,a4,ex=0){const o=reg.length;reg.push(x0,-y0,(x1-x0)/a0[1],-(y1-y0)/a0[1],a0[1],a0[2],a0[3],zb,nx,nz,col,a1[0],a1[1],a1[2],a1[3],...a2,...a3,...a4,ex,0,0);return o;}
// recorre los huecos de una pared (o casilla): f(tipo,cx,ancho,alto,y0,bi,fl,gb,baja)
export function repartir(o,R,f){const len=R[o+4],bz=R[o+5],eave=R[o+6]-bz,st=R[o+11],seed=R[o+12],vr=R[o+13],nb=R[o+14],ww=R[o+15],wh=R[o+16],sill=R[o+17],fh=R[o+18],gf=R[o+19],mg=R[o+20],lo=R[o+21],gm=R[o+22],g0=R[o+23],g1=R[o+24],dr=R[o+25],kd=R[o+26];
  if(kd>.5){f(kd,len/2,ww,wh,sill,nb%64,Math.floor(nb/64),g0,nb<64);return;}if(!nb||vr&8)return;const bw=(len-2*mg)/nb;
  for(let b=0;b<nb;b++){const cx=mg+(b+.5)*bw,t=cx/len,gb=g0*(1-t)*(1-2*t)+gm*4*t*(1-t)+g1*t*(2*t-1);let gl=0;if(vr&16)gl=-9;else if(st!==5&&st!==8&&st!==9){if(gf-gb<2.35)gl=Math.ceil((gb+2.35-gf)/fh);else if(gb<-2.35)gl=Math.ceil((gb+2.35)/fh)-1;}
    for(let fl=Math.max(gl,vr&16?1:-4);fl<40;fl++){const base=fl>0?gf+(fl-1)*fh:fl*fh,top=fl>=0?gf+fl*fh:(fl+1)*fh,H=top-gb,low=fl===gl;if(base>eave)break;let tp=1,w,h,y;
      if(low&&vr&4){tp=5;h=H-.75;w=Math.min(bw-.84,2*h-.4);y=gb;}else if(low&&vr&2&&!(b===dr&&nb>2)){tp=3;w=Math.min(bw-.44,4.4);h=Math.min(H-.55,3.3);y=gb;}else if(low&&vr&64){tp=4;w=Math.min(bw-.6,3.2);h=Math.min(2.4,H-.3);y=gb;}
      else if(low&&b===dr&&!(vr&128)){const md=st===2||st===3||st===7;tp=md?9:2;w=md?Math.min(1.7,bw-.5):Math.min(1.24,ww+.2);h=Math.min(md?2.6:2.45,H-.35);y=gb;}
      else if(vr&16){tp=6;w=bw;h=fh-.55;y=base+.3;}else{w=ww;h=wh;y=base+sill;if(low&&!(vr&128)){y=Math.max(base+Math.max(sill,.95),gb+.9);h=Math.min(wh,top-.35-y);}if(st===8||(st===6&&low&&seed>400))tp=7;}
      if(h<.5||w<.3||y<lo-.35||y+h>eave-.1)continue;f(tp,cx,w,h,y,b,fl,gb,low);}}}
// ---------- piezas ----------
// cada vértice: ancla (ax·ancho/2, ay·alto, -az·fondo, ar·ancho/2 en y) + desplazamiento en metros
class Pieza{constructor(){this.p=[];this.n=[];this.a=[];this.q=[];}
  v(a,o,n,m,c){this.p.push(...o);this.a.push(a[0],a[1],a[2],a[3]||0);this.n.push(...n);this.q.push(m,c);}
  cua(A,n,m,c=0){for(const k of[0,1,2,0,2,3])this.v(A[k][0],A[k][1],n,m,c);return this;}
  // x,y: [ancla0,desp0,ancla1,desp1]; z: [ancla atrás, desp atrás, ancla delante, desp delante]
  caja(x,y,z,m,c=0,f='ftblr'){const P=(i,j,k)=>[[x[i*2],y[j*2],z[k*2]],[x[i*2+1],y[j*2+1],z[k*2+1]]];
    if(f.includes('f'))this.cua([P(0,0,1),P(1,0,1),P(1,1,1),P(0,1,1)],[0,0,1],m,c);if(f.includes('t'))this.cua([P(0,1,1),P(1,1,1),P(1,1,0),P(0,1,0)],[0,1,0],m,c);if(f.includes('b'))this.cua([P(0,0,0),P(1,0,0),P(1,0,1),P(0,0,1)],[0,-1,0],m,c);
    if(f.includes('l'))this.cua([P(0,0,0),P(0,0,1),P(0,1,1),P(0,1,0)],[-1,0,0],m,c);if(f.includes('r'))this.cua([P(1,0,1),P(1,0,0),P(1,1,0),P(1,1,1)],[1,0,0],m,c);return this;}
  jambas(m=0,c=0,suelo=true){const D=[-1,0,1,0],H=[0,0,1,0];const P=(i,j,k)=>[[D[i*2],H[j*2],k],[0,0,0]];
    this.cua([P(0,0,1),P(0,0,0),P(0,1,0),P(0,1,1)].reverse(),[1,0,0],m,c);this.cua([P(1,0,0),P(1,0,1),P(1,1,1),P(1,1,0)].reverse(),[-1,0,0],m,c);this.cua([P(0,1,1),P(1,1,1),P(1,1,0),P(0,1,0)],[0,-1,0],m,c);if(suelo)this.cua([P(0,0,0),P(1,0,0),P(1,0,1),P(0,0,1)],[0,1,0],m,c);return this;}
  marco(x,y,w,z,m,c=0){const [a,b,d,e]=x,[p,q,r,s]=y;this.caja([a,b,a,b+w],y,z,m,c,'flr');this.caja([d,e-w,d,e],y,z,m,c,'flr');this.caja([a,b+w,d,e-w],[p,q,p,q+w],z,m,c,'ftb');return this.caja([a,b+w,d,e-w],[r,s-w,r,s],z,m,c,'ftb');}
  recerco(w,z,m,c,abajo=false){this.caja([-1,-w,-1,0],[0,0,1,0],[0,0,0,z],m,c,'flr');this.caja([1,0,1,w],[0,0,1,0],[0,0,0,z],m,c,'flr');this.caja([-1,-w-.05,1,w+.05],[1,0,1,w+.05],[0,0,0,z+.015],m,c);if(abajo)this.caja([-1,-w,1,w],[0,-w,0,0],[0,0,0,z],m,c);return this;}
  plano(x,y,z,m,c=0){const P=(i,j)=>[[x[i*2],y[j*2],z[0]],[x[i*2+1],y[j*2+1],z[1]]];return this.cua([P(0,0),P(1,0),P(1,1),P(0,1)],[0,0,1],m,c);}
  arco(N,f){for(let i=0;i<N;i++)f(Math.PI*i/N,Math.PI*(i+1)/N);return this;}
  geo(){const g=new THREE.InstancedBufferGeometry();const A=(k,v,n)=>g.setAttribute(k,new THREE.Float32BufferAttribute(v,n));A('position',this.p,3);A('normal',this.n,3);A('an',this.a,4);A('q',this.q,2);return g;}}
const M={JAMBA:0,PIEDRA:1,ALF:2,CARP:3,VID:4,PERS:5,MAD:6,HIERRO:7,MURO:8,PELD:9,TIENDA:10,LAMA:12,TOLDO:13,ZINC:14,BANDA:15,ANTEP:16};
const TOT=[-1,0,1,0],ALTO=[0,0,1,0];
const labio=p=>{const z=[0,0,0,.014],c=-F.PIEDRA;p.caja([-1,-.055,-1,0],[0,-.055,1,.055],z,M.MURO,c,'flr');p.caja([1,0,1,.055],[0,-.055,1,.055],z,M.MURO,c,'flr');p.caja(TOT,[1,0,1,.055],z,M.MURO,c,'ftb');p.caja(TOT,[0,-.055,0,0],z,M.MURO,c,'ftb');};
const antepecho=p=>{const c=F.ANTE;p.caja([-1,.01,1,-.01],[0,.93,0,.97],[0,.02,0,.06],M.HIERRO,c);p.caja([-1,.01,1,-.01],[0,.08,0,.1],[0,.03,0,.05],M.HIERRO,c);for(let i=0;i<=10;i++)p.caja([-.96+i*.192,-.007,-.96+i*.192,.007],[0,.08,0,.94],[0,.03,0,.045],M.HIERRO,c,'flr');};
const reja=p=>{const c=F.REJA;for(let i=0;i<6;i++)p.caja([-.86+i*.344,-.008,-.86+i*.344,.008],ALTO,[0,-.07,0,-.054],M.HIERRO,c,'flr');for(const y of[.15,.5,.85])p.caja(TOT,[y,-.014,y,.014],[0,-.075,0,-.05],M.HIERRO,c,'ftb');};
function ventanaVieja(){const p=new Pieza();p.jambas();labio(p);p.recerco(.17,.035,M.PIEDRA,F.PIEDRA);
  p.plano(TOT,ALTO,[1,.012],M.VID);const z=[1,0,1,.075],zh=[1,.02,1,.06],zb=[1,.015,1,.042];p.marco(TOT,ALTO,.055,z,M.CARP);p.caja([0,-.05,0,.05],[0,.05,1,-.05],[1,.02,1,.085],M.CARP,0,'flr');
  for(const s of[-1,1]){const x=s<0?[-1,.055,0,-.05]:[0,.05,1,-.055];p.marco(x,[0,.055,1,-.055],.042,zh,M.CARP);for(const y of[.36,.68])p.caja(x,[y,-.013,y,.013],zb,M.CARP,F.CUART,'ftb');p.caja([s*.5,-.011,s*.5,.011],[0,.06,1,-.06],zb,M.CARP,F.ANCHA,'flr');
    p.caja(x,[0,.055,0,.62],zh,M.CARP,F.BAJO,'ft');p.caja(s<0?[-1,.14,0,-.13]:[0,.13,1,-.14],[0,.15,0,.52],[1,.05,1,.075],M.CARP,F.BAJO);}
  p.caja([-1,-.15,1,.15],[0,-.11,0,0],[0,0,0,.1],M.ALF,F.ALF);p.caja([-1,-.17,1,.17],[0,-.95,0,-.11],[0,0,0,.03],M.PIEDRA,F.FALDON);antepecho(p);reja(p);return p.geo();}
function ventanaNueva(){const p=new Pieza();p.jambas();labio(p);p.recerco(.1,.03,M.PIEDRA,F.PIEDRA);p.plano(TOT,ALTO,[1,.012],M.VID);p.marco(TOT,ALTO,.045,[1,0,1,.075],M.CARP);
  const c=-F.ANCHA;p.marco([-1,.045,0,.03],[0,.045,1,-.045],.045,[1,.02,1,.045],M.CARP,c);p.marco([0,-.03,1,-.045],[0,.045,1,-.045],.045,[1,.045,1,.07],M.CARP,c);
  for(const [a,b,k] of[[-1,-.333,.05],[-.333,.333,.075],[.333,1,.05]])p.marco([a,.02,b,-.02],[0,.045,1,-.045],.045,[1,.02,1,k],M.CARP,F.ANCHA);
  p.plano([-1,.03,1,-.03],ALTO,[1,.1],M.PERS,F.PERS);p.caja([-1,.02,1,-.02],[1,-.17,1,0],[1,.02,1,.13],M.CARP,F.PERS,'fb');
  p.caja([-1,-.07,1,.07],[0,-.05,0,0],[.9,0,0,.07],M.ALF,F.ALF);antepecho(p);reja(p);return p.geo();}
function puerta(){const p=new Pieza();p.jambas();labio(p);p.recerco(.2,.04,M.PIEDRA,F.PIEDRA);const t=-.42;    // montante de vidrio arriba
  p.plano(TOT,[1,t,1,0],[1,.012],M.VID);p.marco(TOT,ALTO,.06,[1,0,1,.09],M.MAD);p.caja([-1,.06,1,-.06],[1,t-.04,1,t+.04],[1,0,1,.1],M.MAD);for(const x of[-.5,0,.5])p.caja([x,-.012,x,.012],[1,t,1,-.05],[1,0,1,.045],M.MAD,0,'flr');
  p.plano([-1,.05,1,-.05],[0,0,1,t],[1,.03],M.MAD);p.caja([0,-.035,0,.035],[0,0,1,t],[1,.03,1,.07],M.MAD,0,'flr');
  for(const s of[-1,1]){const x=s<0?[-1,.12,0,-.09]:[0,.09,1,-.12];for(const [a,b] of[[0,.3],[.33,.62],[.65,1]]){const y=[a,a*t+(a?.02:.1),b,b*t-(b===1?.07:.02)];p.caja(x,y,[1,.03,1,.055],M.MAD);p.caja([x[0],x[1]+.06,x[2],x[3]-.06],[y[0],y[1]+.06,y[2],y[3]-.06],[1,.055,1,.075],M.MAD);}}
  p.caja([0,.05,0,.08],[0,.95,0,1.15],[1,.06,1,.12],M.HIERRO);p.caja([0,-.14,0,-.05],[0,1.02,0,1.1],[1,.06,1,.11],M.HIERRO);
  p.caja([-1,-.24,1,.24],[0,-1.2,0,.03],[1,0,0,.26],M.PELD);return p.geo();}
function portal(){const p=new Pieza();p.jambas();labio(p);p.recerco(.24,.05,M.PIEDRA,F.PIEDRA);p.plano(TOT,ALTO,[1,.012],M.VID);const z=[1,0,1,.07];p.marco(TOT,ALTO,.06,z,M.CARP);p.caja([-1,.06,1,-.06],[1,-.5,1,-.44],z,M.CARP);p.caja([.24,-.03,.24,.03],[0,.05,1,-.46],z,M.CARP,0,'flr');
  p.marco([-1,.06,.24,-.03],[0,.03,1,-.5],.07,[1,.03,1,.085],M.CARP);p.caja([-1,.13,.24,-.1],[0,.1,0,.3],[1,.02,1,.07],M.CARP);p.caja([.24,-.16,.24,-.125],[0,.7,0,1.5],[1,.12,1,.15],M.ZINC);for(const y of[.75,1.42])p.caja([.24,-.155,.24,-.13],[0,y,0,y+.03],[1,.08,1,.12],M.ZINC);
  p.caja([.24,.1,1,-.12],[0,1.1,0,1.5],[1,.012,1,.09],M.ZINC,0);p.caja([-1,-.1,1,.1],[0,-1.2,0,.03],[1,0,0,.16],M.PELD);return p.geo();}
function escaparate(){const p=new Pieza();p.jambas();labio(p);p.recerco(.17,.035,M.PIEDRA,F.PIEDRA);const T=-.52,z=[1,0,1,.075];
  p.caja(TOT,[1,T,1,0],[1,0,.25,0],M.TIENDA,0,'fb');p.caja([-1,.06,1,-.06],[1,T+.07,1,-.07],[.25,0,.25,.02],M.TIENDA);
  p.plano(TOT,[0,0,1,T],[1,.012],M.VID,-F.CERR);p.marco(TOT,[0,0,1,T],.055,z,M.TIENDA,-F.CERR);p.caja([-.3,-.025,-.3,.025],[0,.05,1,T],z,M.TIENDA,-F.CERR,'flr');
  p.caja([-1,0,1,0],[0,-1.2,0,.36],[1,0,.15,0],M.ALF,-F.PTA,'ft');p.caja([-1,0,.32,0],[0,-1.2,0,.36],[1,0,.15,0],M.ALF,F.PTA,'ftr');p.caja([.32,-.03,.32,.03],[0,0,1,T],[1,0,1,.09],M.TIENDA,F.PTA,'flr');
  p.marco([.32,.04,1,-.06],[0,.02,1,T-.04],.075,[1,.02,1,.085],M.TIENDA,F.PTA);p.caja([.32,.15,.32,.18],[0,.8,0,1.45],[1,.12,1,.15],M.ZINC,F.PTA);p.caja([.32,-.05,1,.05],[0,-1.2,0,.025],[1,0,0,.05],M.PELD,F.PTA,'ft');
  p.plano([-1,.04,1,-.04],[0,0,1,T],[.45,0],M.LAMA,F.CERR);p.caja([-1,.04,1,-.04],[0,0,0,.09],[.45,0,.45,.03],M.TIENDA,F.CERR);for(const s of[-1,1])p.caja(s<0?[-1,0,-1,.06]:[1,-.06,1,0],[0,0,1,T],[.6,0,.3,0],M.TIENDA,F.CERR,'flr');
  // toldo con faldón y brazos
  {const c=F.TOLDO,a=[-1,-.08],b=[1,.08],P=(e,y,oy,oz)=>[[e[0],y,0],[e[1],oy,oz]],q=[P(a,1,-.86,1.05),P(b,1,-.86,1.05),P(b,1,-.5,.05),P(a,1,-.5,.05)],n=[0,.94,.34];p.cua(q,n,M.TOLDO,c);p.cua([...q].reverse(),[0,-.94,-.34],M.TOLDO,c);const f=[P(a,1,-1.04,1.05),P(b,1,-1.04,1.05),P(b,1,-.86,1.05),P(a,1,-.86,1.05)];p.cua(f,[0,0,1],M.TOLDO,c);p.cua([...f].reverse(),[0,0,-1],M.TOLDO,c);p.caja([-1,-.08,1,.08],[1,-.55,1,-.46],[0,0,0,.12],M.ZINC,c);
    for(const s of[-1,1]){const x=s<0?[-1,-.08]:[1,.08];p.cua(s<0?[P(x,1,-.86,1.05),P(x,1,-.5,.05),P(x,1,-.86,.05),P(x,1,-.86,.05)]:[P(x,1,-.86,1.05),P(x,1,-.86,.05),P(x,1,-.5,.05),P(x,1,-.5,.05)],[s,0,0],M.TOLDO,c);}}
  return p.geo();}
function persiana(){const p=new Pieza();p.jambas();labio(p);p.recerco(.17,.035,M.PIEDRA,F.PIEDRA);p.plano([-1,.05,1,-.05],[0,0,1,-.3],[1,.03],M.LAMA);p.caja(TOT,[1,-.32,1,0],[1,0,.2,0],M.CARP,0,'fb');for(const s of[-1,1])p.caja(s<0?[-1,0,-1,.07]:[1,-.07,1,0],[0,0,1,-.3],[1,0,.55,0],M.CARP,0,'flr');
  for(const y of[.25,.5,.75])p.caja([-1,.07,1,-.07],[y,-.3*y-.02,y,-.3*y+.02],[1,.03,1,.055],M.LAMA);p.caja([-1,.06,1,-.06],[0,0,0,.1],[1,.03,1,.07],M.CARP);p.caja([0,-.09,0,.09],[0,.55,0,.59],[1,.06,1,.1],M.HIERRO);p.caja([-1,0,1,0],[0,-1.2,0,.02],[1,0,0,.03],M.PELD,0,'ft');return p.geo();}
function arcoGeo(vid){const p=new Pieza(),N=14,S=[0,0,1,0];const I=(t,z,o=0,oz=0)=>[[Math.cos(t),1,z,Math.sin(t)-1],[Math.cos(t)*o,Math.sin(t)*o,oz]];const C=(z,oz=0)=>[[0,1,z,-1],[0,0,oz]],B=(x,z,oz=0,ox=0,y=0,oy=0)=>[[x,y,z,y?-1:0],[ox,oy,oz]];
  // jambas y bóveda del hueco
  p.cua([B(-1,0),B(-1,1),B(-1,1,0,0,1),B(-1,0,0,0,1)],[1,0,0],0);p.cua([B(1,1),B(1,0),B(1,0,0,0,1),B(1,1,0,0,1)],[-1,0,0],0);p.cua([B(-1,0),B(1,0),B(1,1),B(-1,1)],[0,1,0],vid?M.ALF:M.PELD);
  p.arco(N,(a,b)=>{const m=(a+b)/2;p.cua([I(b,0),I(a,0),I(a,1),I(b,1)].reverse(),[-Math.cos(m),-Math.sin(m),0],0);
    // rosca de dovelas
    p.cua([I(a,0,.0,.04),I(a,0,.3,.04),I(b,0,.3,.04),I(b,0,0,.04)],[0,0,1],M.PIEDRA);p.cua([I(a,0,.3,.04),I(a,0,.3,0),I(b,0,.3,0),I(b,0,.3,.04)],[Math.cos(m),Math.sin(m),0],M.PIEDRA);p.cua([I(b,0,0,.04),I(b,0,0,0),I(a,0,0,0),I(a,0,0,.04)],[-Math.cos(m),-Math.sin(m),0],M.PIEDRA);
    const k=[I(a,1,0,.012),I(b,1,0,.012),C(1,.012)];for(const [x,o] of k)p.v(x,o,[0,0,1],M.VID,0);
    if(vid){const z=.07;p.cua([I(a,1,-.07,z),I(a,1,0,z),I(b,1,0,z),I(b,1,-.07,z)],[0,0,1],M.CARP);}});
  p.cua([B(-1,1,.012),B(1,1,.012),B(1,1,.012,0,1),B(-1,1,.012,0,1)],[0,0,1],M.VID);
  // jambas de sillería e impostas
  const J=(x0,o0,x1,o1,y0,oy0,y1,oy1,z,m)=>{const V=(x,o,y,oy,k)=>[[x,y,0,y?-1:0],[o,oy,k]];p.cua([V(x0,o0,y0,oy0,z),V(x1,o1,y0,oy0,z),V(x1,o1,y1,oy1,z),V(x0,o0,y1,oy1,z)],[0,0,1],m);p.cua([V(x0,o0,y0,oy0,0),V(x0,o0,y0,oy0,z),V(x0,o0,y1,oy1,z),V(x0,o0,y1,oy1,0)],[-1,0,0],m);p.cua([V(x1,o1,y0,oy0,z),V(x1,o1,y0,oy0,0),V(x1,o1,y1,oy1,0),V(x1,o1,y1,oy1,z)],[1,0,0],m);p.cua([V(x0,o0,y1,oy1,z),V(x1,o1,y1,oy1,z),V(x1,o1,y1,oy1,0),V(x0,o0,y1,oy1,0)],[0,1,0],m);p.cua([V(x0,o0,y0,oy0,0),V(x1,o1,y0,oy0,0),V(x1,o1,y0,oy0,z),V(x0,o0,y0,oy0,z)],[0,-1,0],m);};
  J(-1,-.28,-1,0,0,vid?0:-.8,1,0,.04,M.PIEDRA);J(1,0,1,.28,0,vid?0:-.8,1,0,.04,M.PIEDRA);J(-1,-.33,-1,.02,1,-.18,1,0,.09,M.PIEDRA);J(1,-.02,1,.33,1,-.18,1,0,.09,M.PIEDRA);
  // clave
  p.caja([0,-.13,0,.13],[1,-.02,1,.36],[0,0,0,.09],M.PIEDRA);
  if(vid){const z=.07;const K=(x,o0,o1,y0,oy0,y1,oy1)=>{const V=(o,y,oy,k)=>[[x,y,1,y?-1:0],[o,oy,k]];p.cua([V(o0,y0,oy0,z),V(o1,y0,oy0,z),V(o1,y1,oy1,z),V(o0,y1,oy1,z)],[0,0,1],M.CARP);p.cua([V(o1,y0,oy0,z),V(o1,y0,oy0,0),V(o1,y1,oy1,0),V(o1,y1,oy1,z)],[1,0,0],M.CARP);p.cua([V(o0,y0,oy0,0),V(o0,y0,oy0,z),V(o0,y1,oy1,z),V(o0,y1,oy1,0)],[-1,0,0],M.CARP);};
    K(-1,0,.07,0,0,1,0);K(1,-.07,0,0,0,1,0);K(-.34,-.03,.03,0,0,1,0);K(.34,-.03,.03,0,0,1,0);
    const H=(y,o0,o1)=>{const V=(x,o,k)=>[[x,y,1,y?-1:0],[0,o,k]];p.cua([V(-1,o0,z),V(1,o0,z),V(1,o1,z),V(-1,o1,z)],[0,0,1],M.CARP);p.cua([V(-1,o1,z),V(1,o1,z),V(1,o1,0),V(-1,o1,0)],[0,1,0],M.CARP);};H(1,-.05,.05);H(0,0,.12);
    for(const t of[Math.PI*.25,Math.PI*.5,Math.PI*.75]){const c=Math.cos(t),s=Math.sin(t),V=(e,o)=>[[c*e,1,1,s*e-1],[-s*o,c*o,z]];p.cua([V(.02,.018),V(.02,-.018),V(.97,-.018),V(.97,.018)],[0,0,1],M.CARP);}}
  return p.geo();}
function galeria(){const p=new Pieza(),z=[0,.005,0,.06],zf=[0,.005,0,.038];p.plano([-1,0,1,0],ALTO,[0,.012],M.VID);for(const s of[-1,1])p.caja(s<0?[-1,0,-1,.045]:[1,-.045,1,0],ALTO,z,M.CARP,0,'flr');
  for(const [y,w] of[[0,.07],[.36,.045],[1,.07]])p.caja(TOT,y===1?[1,-w,1,0]:[y,y?-w:0,y,w],z,M.CARP,0,'ftb');for(const y of[.57,.79])p.caja([-1,.04,1,-.04],[y,-.012,y,.012],zf,M.CARP,0,'ftb');p.caja([0,-.012,0,.012],[.36,.04,1,-.06],zf,M.CARP,0,'flr');
  p.plano([-1,.04,1,-.04],[0,.06,.36,-.04],[0,.016],M.CARP);p.caja([-1,.12,1,-.12],[0,.14,.36,-.12],[0,.016,0,.045],M.CARP);
  p.caja(TOT,[0,-.3,0,-.02],[0,.004,0,.05],M.CARP);p.caja(TOT,[1,.03,1,.25],[0,.004,0,.05],M.CARP);return p.geo();}
function terraza(){const p=new Pieza();p.jambas(M.MURO);labio(p);p.plano(TOT,ALTO,[1,0],M.MURO);p.plano([-.72,0,.72,0],[0,.04,0,2.15],[1,.012],M.VID);p.marco([-.72,0,.72,0],[0,.02,0,2.2],.06,[1,0,1,.07],M.CARP);p.caja([0,-.035,0,.035],[0,.06,0,2.15],[1,.02,1,.075],M.CARP,0,'flr');
  p.caja(TOT,[0,-.08,0,.9],[0,-.12,0,.03],M.ANTEP);p.caja([-1,0,1,0],[0,.9,0,.94],[0,-.15,0,.05],M.ALF);p.caja([-1,.02,1,-.02],[0,1.04,0,1.08],[0,-.06,0,-.02],M.ZINC);for(const x of[-.95,-.32,.32,.95])p.caja([x,-.012,x,.012],[0,.94,0,1.05],[0,-.05,0,-.03],M.ZINC,0,'flr');return p.geo();}
function banda(){const p=new Pieza();p.caja(TOT,ALTO,[0,0,-1,0],M.BANDA);return p.geo();}
function bajante(){const p=new Pieza(),N=8,r=.05,P=(a,y)=>[[0,y,0],[Math.cos(a)*r,0,.08+Math.sin(a)*r]];for(let i=0;i<N;i++){const a=-i*2*Math.PI/N,b=-(i+1)*2*Math.PI/N,m=(a+b)/2;p.cua([P(b,0),P(a,0),P(a,1),P(b,1)].reverse(),[Math.cos(m),0,Math.sin(m)],M.ZINC);}
  for(const y of[.12,.37,.62,.87])p.caja([0,-.07,0,.07],[y,-.02,y,.02],[0,0,0,.14],M.ZINC);return p.geo();}
// ---------- material ----------
const VERT=/*glsl*/`
attribute vec4 an,i0,i1,i2;attribute vec2 q;
float hq(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
vec3 oco(out vec3 lp){int fg=int(i2.z+.5),c=int(abs(q.y)+.5);bool on=c==0||(q.y>0.?(fg&c)!=0:(fg&c)==0);float w=i1.x*.5;vec3 p=position+vec3(an.x*w,an.y*i1.y+an.w*w,-an.z*i1.z);
 if(q.x==5.&&an.y<.5){float k=hq(i1.w+12.);p.y=i1.y*(1.-(k<.3?.12:k<.62?.4:k<.8?.72:1.));}if((fg&65536)!=0)p.y+=i1.w*p.x;if(!on)p=vec3(0.,0.,-i1.z);lp=p;float s=sin(i0.w),k=cos(i0.w);return vec3(k*p.x+s*p.z,p.y,-s*p.x+k*p.z)+i0.xyz;}`;
// colores compartidos con el shader de fachada
export const COMUN=/*glsl*/`
vec3 room(vec2 p,vec3 d,vec2 sz,float D,float sd,out float lit){ // interior mapping
  vec3 o=vec3(p,0.);vec3 t=vec3((sign(d.x)*sz.x*.5-o.x)/(abs(d.x)<1e-4?1e-4:d.x),((d.y>0.?sz.y:0.)-o.y)/(abs(d.y)<1e-4?1e-4:d.y),D/max(d.z,1e-4));
  float k=min(t.x,min(t.y,t.z));vec3 q=o+d*k;vec3 wall=mix(vec3(.62,.56,.46),mix(vec3(.5,.55,.58),vec3(.7,.62,.52),h11(sd+3.)),h11(sd+1.));
  vec3 c=k==t.y?(d.y>0.?vec3(.8):vec3(.32,.2,.12)):wall;
  if(k==t.z){float fx=h11(sd+floor(q.x*1.2));if(q.y<1.2*fx+.3)c*=vec3(.45,.35,.3);if(abs(q.x-sz.x*(h11(sd+5.)-.5)*.5)<.4&&abs(q.y-1.7)<.3)c=vec3(.3+.3*fx,.35,.4);}
  lit=1.-.75*clamp(q.z/D,0.,1.);return c*lit;}
float capaMuro(int st,float seed){return st==0||st==6||st==8?0.:st==5?21.:st==9?(seed>500.?14.:1.):(st==2&&seed>860.)?16.:(st==3||st==7)&&seed>560.?13.:1.;}
vec3 carpin(int st,float seed){return st==5||st==7?vec3(.12,.13,.14):seed>980.?vec3(.06,.13,.3):seed>950.?vec3(.2,.1,.05):seed>920.?vec3(.05,.05,.055):seed>880.?vec3(.05,.13,.09):(st==2||st==3)?(seed>640.?vec3(.09,.09,.1):seed>300.?vec3(.78):vec3(.2,.1,.05)):vec3(.8,.8,.77);}
vec3 madera(float seed){return seed>950.&&seed<=980.?vec3(.20,.09,.04):seed>700.?vec3(.03,.10,.07):seed>350.?vec3(.20,.09,.04):vec3(.11,.055,.03);}
const vec3 GRA=vec3(.45,.39,.295);
`;
function material(){const m=new THREE.MeshStandardMaterial({roughness:1});
  m.onBeforeCompile=sh=>{addU(sh);
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nflat varying vec3 vN0,vNw;varying vec3 vW,vP;flat varying vec4 v1,v2;flat varying float vM;'+VERT)
     .replace('#include <beginnormal_vertex>','float sR=sin(i0.w),cR=cos(i0.w);vec3 objectNormal=vec3(cR*normal.x+sR*normal.z,normal.y,-sR*normal.x+cR*normal.z);')
     .replace('#include <begin_vertex>','vec3 lp;vec3 transformed=oco(lp);vP=lp;vW=transformed;vN0=objectNormal;vNw=vec3(sR,0.,cR);v1=i1;v2=i2;vM=q.x;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\n'+GLSL+COMUN+'flat varying vec3 vN0,vNw;varying vec3 vP;flat varying vec4 v1,v2;flat varying float vM;vec3 gT,gB,gn;float gR,gM;vec3 gE;')
     .replace('#include <color_fragment>',/*glsl*/`#include <color_fragment>
{int mt=int(vM+.5),st=int(v2.y+.5),fg=int(v2.z+.5);float seed=v2.w,id=v1.w;vec3 N=vN0;float cp=v2.x;vec3 base=vec3(mod(cp,256.),mod(floor(cp/256.),256.),floor(cp/65536.))/255.;base*=base*2.;if(st==0||st==6||st==8)base*=vec3(1.12,.985,.86);
 if(abs(N.y)>.97){gT=vec3(1,0,0);gB=vec3(0,0,-sign(N.y));}else{gT=normalize(vec3(N.z,0.,-N.x));gB=cross(N,gT);}
 vec2 uv=vec2(dot(vW,gT),dot(vW,gB));gn=vec3(0,0,1);gR=.6;gM=0.;gE=vec3(0);vec3 col=vec3(.5);
 float w=v1.x,h=v1.y,dep=max(v1.z,.01),hond=clamp(-vP.z/dep,0.,1.);bool ped=(fg&1)!=0;float gr=fbm(uv*.6+seed);
 float bl=capaMuro(st,seed);
 if(mt==8||mt==16||(mt==0&&!ped)||(mt==15&&(fg&131072)==0)){S3 s=lay(bl==21.?1.:bl,uv);col=(bl==16.?vec3(.30,.155,.105)*mix(vec3(dot(s.c,vec3(.33))),s.c,.35):base*s.c)*mix(.8,1.04,smoothstep(.15,.62,gr));gn=s.n;if(bl==0.)gn.xy*=.55;gR=s.r;if(mt==15)col*=.93;}
 else if(mt<=2||mt==9||mt==15){S3 g=lay(3.,uv);bool nu=st==2||st==3||st==7;vec3 c=nu&&mt!=0?vec3(.42,.41,.385):GRA;col=c*g.c*(mt==2?1.25:mt==9?.85:1.14)*mix(.72,1.08,smoothstep(.2,.7,gr));gn=vec3(g.n.xy*.6,g.n.z);gR=g.r;}
 else if(mt==3){col=carpin(st,seed)*(.93+.1*vn(uv*7.));gR=.42;}
 else if(mt==6){S3 g=lay(12.,uv.yx);col=madera(seed)*g.c;gn=g.n;gR=.5;}
 else if(mt==7){col=vec3(.022,.023,.025);gR=.5;gM=.3;}
 else if(mt==14){col=vec3(.36,.37,.38);gR=.42;gM=.55;}
 else if(mt==10){float k=h11(seed+floor(id)*.37+2.);vec3 c=k<.22?vec3(.05,.05,.055):k<.4?vec3(.16,.075,.035):k<.52?vec3(.03,.09,.06):k<.62?vec3(.25,.03,.03):k<.74?vec3(.04,.07,.16):vec3(.42,.42,.41);col=c;gR=.4;}
 else if(mt==5){float s=fract(vP.y*18.);vec3 pc=seed>640.&&seed<880.?vec3(.28,.17,.1):vec3(.74,.73,.69);col=pc*(.78+.22*smoothstep(0.,.3,s));gn=normalize(vec3(0.,(s-.5)*.7,1.));gR=.6;}
 else if(mt==12){float s=fract(vP.y*9.);vec3 c=h11(seed+9.)>.6?mix(vec3(.5),base*.5,.4):vec3(.46,.47,.47);if(st<2||st==4)c=h11(id)>.5?madera(seed)*1.6:c;col=c*(.7+.3*smoothstep(0.,.25,s))*mix(.75,1.05,gr);gn=normalize(vec3(0.,(s-.5)*.45,1.));gR=.55;gM=.1;}
 else if(mt==13){float k=h11(id+3.);vec3 a=k<.25?vec3(.36,.035,.03):k<.5?vec3(.03,.13,.07):k<.7?vec3(.05,.08,.2):vec3(.55,.5,.4);float s=step(.5,fract(vP.x*2.6));col=k>.5?mix(a,vec3(.75,.72,.66),s*.8):a;gR=.9;gE+=col*uAmb*.12;}
 else if((fg&524288)!=0){S3 g=lay(0.,uv);vec2 e=vec2(abs(vP.x),vP.y);float pu=step(e.x,.62)*step(e.y,2.25);col=mix(GRA*g.c*.5,madera(seed)*.8,pu)*mix(1.,.6,smoothstep(1.2,h,vP.y));gn=g.n;gR=.9;gE=vec3(1.,.7,.4)*uNight*.05;}
 else{ // vidrio con el interior detrás
  vec3 V=normalize(cameraPosition-vW),t=vec3(vNw.z,0.,-vNw.x);vec3 d=vec3(-dot(V,t),-V.y,max(.08,dot(V,vNw)));vec2 p=vP.xy;float lt,hs=h11(id);bool tie=(fg&(512|256|128|32768))!=0;
  float on=tie?uNight*step(.25,h11(id+2.)):step(1.-.38*uNight,h11(id+9.))*uNight;vec3 warm=mix(vec3(1.,.62,.28),vec3(1.,.86,.62),h11(id+4.));
  vec3 r=room(p+vec2(0.,tie?0.:.7),d,vec2(max(w*1.7,tie?w:2.6),max(h+1.1,2.7)),tie?5.:3.2,id,lt);
  if(tie){ // género en el escaparate
   vec2 e=p+d.xy/d.z*.6;float av=1.-smoothstep(.02,.09,length(fwidth(e)));   // estantes con género menudo
   if(e.y<h-.8&&e.y>.3){float by=e.y*2.1,sh=floor(by),fy=by-sh,an=4.+5.*h21(vec2(sh,id)),cx=floor(e.x*an),o=h21(vec2(cx,sh)+id),fx=abs(e.x*an-cx-.5);float al=.3+.5*fract(o*7.);
     vec3 pr=vec3(fract(o*13.),fract(o*29.),fract(o*41.));pr=mix(vec3(dot(pr,vec3(.33))),pr,.42)*vec3(.55,.47,.38)+.03;float b=step(fx,.3+.16*fract(o*17.))*step(fy,al)*step(.18,o)*(.75+.25*smoothstep(.5,.1,fx));
     r=mix(r,mix(r*.62,pr*lt*1.1,b),av);if(fy>.93)r=vec3(.36,.29,.21)*lt;}}
  col=vec3(.2,.23,.25);gM=.62;gR=.05;gE=r*(tie?.2:.095)*uAmb+r*warm*on*(tie?.95:1.4);
  if(!tie&&st!=5&&st!=7&&hs>.35){vec2 e=p+d.xy/d.z*.12;float cu=smoothstep(.0,.05,abs(e.x)-w*.5*(.25+.6*h11(id+6.)));vec3 cc=vec3(.78,.75,.69)*(.7+.3*sin(e.x*46.+2.*sin(e.x*9.)));col=mix(col,cc,cu*.7);gM*=1.-cu*.65;gE*=1.-cu*.6;gE+=cc*cu*uAmb*.05;}
 }
 // sombra propia del retranqueo
 if(vP.z<-.005&&mt!=13){float a=mt==0||mt==8?mix(1.,.62,hond):mix(1.,.6,smoothstep(.4,0.,h-vP.y))*mix(1.,.8,smoothstep(.12,0.,w*.5-abs(vP.x)));col*=a;gE*=a;}
 col*=1.-.3*uWet*step(gM,.2);gE+=col*uAmb*.2*(1.-gM);diffuseColor.rgb=col;}`)
     .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(gR,.04,1.);').replace('#include <metalnessmap_fragment>','float metalnessFactor=gM;')
     // dentro del hueco de una pared en sombra no puede dar el sol: cuenta la orientación de la fachada
     .replace('#include <normal_fragment_maps>',`{vec3 wn=vN0*gn.z+gT*gn.x+gB*gn.y;
     #if NUM_DIR_LIGHTS>0
     if(vP.z<.0&&dot((viewMatrix*vec4(vNw,0.)).xyz,directionalLights[0].direction)<=.0)wn=vNw;
     #endif
     normal=normalize((viewMatrix*vec4(wn,0.)).xyz);}`).replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=gE;');};
  m.customProgramCacheKey=()=>'ocos';return m;}
// ---------- colocación cerca de la cámara ----------
const CEL=32;
export class Ocos{
  constructor(scene,R){this.R=R;this.last=new THREE.Vector3(1e9,0,0);this.d=new Float64Array(reg);reg.length=0;const d=this.d;this.g=new Map();
    for(let o=0;o<d.length;o+=LARG){const L=d[o+4],n=Math.max(1,Math.ceil(L/CEL)),S=new Set();for(let i=0;i<=n;i++)S.add(this.k(d[o]+d[o+2]*L*i/n,d[o+1]+d[o+3]*L*i/n));for(const k of S){let a=this.g.get(k);if(!a)this.g.set(k,a=[]);a.push(o);}}
    const mt=material(),dm=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});dm.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\n'+VERT).replace('#include <begin_vertex>','vec3 lp;vec3 transformed=oco(lp);');};dm.customProgramCacheKey=()=>'ocosD';
    const mk=(g,max,sombra=true)=>{const A=['i0','i1','i2'].map(k=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(max*4),4);a.setUsage(THREE.DynamicDrawUsage);g.setAttribute(k,a);return a;});g.instanceCount=0;const m=new THREE.Mesh(g,mt);m.frustumCulled=false;m.castShadow=sombra;m.receiveShadow=true;m.customDepthMaterial=dm;scene.add(m);return{m,A,max,n:0};};
    const q=R>90?1.35:R>60?1:.6,c=n=>Math.ceil(n*q);this.K={vv:mk(ventanaVieja(),c(2200)),vn:mk(ventanaNueva(),c(2600)),pu:mk(puerta(),c(400)),po:mk(portal(),c(300)),es:mk(escaparate(),c(500)),pe:mk(persiana(),c(300)),ar:mk(arcoGeo(false),c(200)),av:mk(arcoGeo(true),c(250)),ga:mk(galeria(),c(2200),false),te:mk(terraza(),c(500)),ba:mk(banda(),c(3500),false),bj:mk(bajante(),c(500),false)};
    this.tmp=[];}
  k(x,z){return(Math.floor(x/CEL)+4096)*8192+Math.floor(z/CEL)+4096;}
  put(k,x,y,z,r,w,h,dp,id,col,st,fg,seed){const K=this.K[k];if(K.n>=K.max){this.lleno=1;return;}const o=K.n++*4,[a,b,c]=K.A;a.array[o]=x;a.array[o+1]=y;a.array[o+2]=z;a.array[o+3]=r;b.array[o]=w;b.array[o+1]=h;b.array[o+2]=dp;b.array[o+3]=id;c.array[o]=col;c.array[o+1]=st;c.array[o+2]=fg;c.array[o+3]=seed;}
  update(c){if(this.last.distanceTo(c)<(this.R>60?5:3.5))return;this.last.copy(c);let R=this.Re=Math.min(this.R,(this.Re||this.R)*1.12);
    for(let v=0;v<6;v++){this.lleno=0;for(const k in this.K)this.K[k].n=0;this.llena(c,R);if(!this.lleno)break;R*=.86;this.Re=R;}
    for(const k in this.K){const K=this.K[k];K.m.geometry.instanceCount=K.n;K.m.visible=K.n>0;if(K.n)for(const a of K.A){a.clearUpdateRanges();a.addUpdateRange(0,K.n*4);a.needsUpdate=true;}}G.uOc.value.set(c.x,c.y,c.z,R-.05);}
  llena(c,R){const d=this.d,vis=this.vis||(this.vis=new Set());vis.clear();const r=Math.ceil(R/CEL),ci=Math.floor(c.x/CEL)+4096,cj=Math.floor(c.z/CEL)+4096;
    for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){const l=this.g.get((ci+i)*8192+cj+j);if(l)for(const o of l)if(!vis.has(o)){vis.add(o);const nx=d[o+8],nz=d[o+9];if((c.x-d[o])*nx+(c.z-d[o+1])*nz>-7)this.una(o,c,R);if(this.lleno)return;}}}
  una(o,c,R){const d=this.d,x0=d[o],z0=d[o+1],ux=d[o+2],uz=d[o+3],L=d[o+4],bz=d[o+5],nx=d[o+8],nz=d[o+9],col=d[o+10],st=d[o+11],sd=d[o+12],vr=d[o+13],kd=d[o+26],ex=d[o+27],rot=Math.atan2(nx,nz),R2=R*R,pi=st<2||st===6||st===8,mod=st===2||st===3||st===7||st===5;
    // distancia mínima a la pared
    const t=Math.max(0,Math.min(L,(c.x-x0)*ux+(c.z-z0)*uz));if((x0+ux*t-c.x)**2+(z0+uz*t-c.z)**2>R2)return;
    const ocos=[];
    repartir(o,d,(tp,cx,w,h,y,b,fl,gb,low)=>{const x=x0+ux*cx,z=z0+uz*cx,Y=bz+y;if(low&&(tp===2||tp===3||tp===4||tp===5||tp===9||tp===7&&kd))ocos.push([cx-w/2,cx+w/2]);
      if((x-c.x)**2+(z-c.z)**2+(Y-c.y)**2>R2)return;const id=sd+b*7+fl*31;let f=(pi&&!(vr&16)?F.PIEDRA:0)|ex;
      if(tp===1){const alto=h>1.95&&!low;if(alto)f|=F.BAJO;else if(st!==5)f|=F.ALF;if(low&&st!==5&&hash(sd,b)<(pi?.45:.25))f|=F.REJA;
        if(pi||st===4&&sd%3===0){f|=F.CUART;if(!kd&&!low&&!alto&&st===1&&sd%5<2)f|=F.FALDON;if(!kd&&alto&&!(vr&1))f|=F.ANTE;if(w>1.9)f|=F.ANCHA;this.put('vv',x,Y,z,rot,w,h,st===6||st===8?.4:.27,id,col,st,f,sd);}
        else{if(vr&32&&(!low||st===4))f|=F.PERS;if(w>2.1)f|=F.ANCHA;if(!kd&&alto&&(!(vr&1)||(b+sd)%2&&d[o+14]>1))f|=F.ANTE;this.put('vn',x,Y,z,rot,w,h,st===4?.2:.24,id,col,st,f,sd);}}
      else if(tp===2)this.put('pu',x,Y,z,rot,w,h,.3,id,col,st,f,sd);else if(tp===9)this.put('po',x,Y,z,rot,w,h,.45,id,col,st,f|F.PIEDRA,sd);
      else if(tp===3){if(kd){if(!(ex&F.PTA)&&hash(id,3)<.12)f|=F.CERR;}else{const k=hash(sd+b*3,5);if(k>.8)f|=F.CERR;else if(k<.5||L<5)f|=F.PTA;}if(PUERTAS.get(o)?.has(b))f=f&~F.CERR|F.PTA;if(!(f&F.CERR)&&hash(id,7)<.16&&!(ex&F.LISO))f|=F.TOLDO;this.put('es',x,Y,z,rot,w,h,.36,id,col,st,f|32768,sd);}
      else if(tp===4)this.put('pe',x,Y,z,rot,w,h,.2,id,col,st,f,sd);else if(tp===5)this.put('ar',x,Y,z,rot,w,h,1.1,id,col,st,F.PIEDRA|524288,sd);else if(tp===7)this.put('av',x,Y,z,rot,w,h,.38,id,col,st,F.PIEDRA|(low&&st!==8?32768:0),sd);
      else if(tp===6){const n=Math.max(2,Math.floor(w/.62+.5));for(let i=0;i<n;i++){const q=((i+.5)/n-.5)*w;this.put('ga',x+ux*q,Y,z+uz*q,rot,w/n,h,.1,id+i,col,1,0,200);}}
      else if(tp===8)this.put('te',x,Y,z,rot,w,h,1.3,id,col,st,0,sd);});
    // zócalo, impostas, cornisa, esquinas y bajante
    if(kd&&!(ex&262144)||st===5||st===9||vr&16||L<1.2||d[o+7]>bz+2)return;const g0=d[o+23],g1=d[o+24],gf=d[o+19],eave=d[o+6]-bz,P=131072,Q=(u,y,w,h,dp,pend,fg)=>this.put('ba',x0+ux*u,bz+y,z0+uz*u,rot,w,h,dp,pend,col,st,fg,sd);
    if(st!==8){const pe=(g1-g0)/L;if(Math.abs(pe)<.35){const G_=BAJOS.get(o)||ocos;G_.sort((a,b)=>a[0]-b[0]);let u=0;for(const [a,b] of[...G_,[L,L]]){const m=pi?.24:.12,A=u,B=Math.min(L,a-(a<L?m:0));if(B-A>.15)Q((A+B)/2,g0+pe*(A+B)/2-1.2,B-A,1.2+(st===4?.45:.62),st===0||st===6?.05:.035,pe,65536|P);u=Math.max(u,b+m);}}}
    if(st<2||st===6){Q(L/2,gf-.11,L,.2,.075,0,P);if(eave>gf+1.5)Q(L/2,eave-.34,L,.2,.11,0,P);if(st<2&&L>3.4)for(const u of[.21,L-.21])Q(u,Math.min(g0,g1)-.8,.42,eave-Math.min(g0,g1)+.45,.03,0,P);}
    else if((st===2||st===3)&&sd%2&&eave>gf+2)Q(L/2,gf-.24,L,.26,.14,0,0);
    if(st<5&&L>4&&(sd>>1)%3)this.put('bj',x0+ux*(L-.24),bz+Math.min(g1,g0),z0+uz*(L-.24),rot,1,eave-Math.min(g1,g0)-.1,.1,0,col,st,0,sd);}
}
