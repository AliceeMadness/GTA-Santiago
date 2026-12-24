// Sitios modelados a mano a partir de fotos: Santa Susana, Capela do Pilar, Facultade de Matemáticas y Praza Roxa
import * as THREE from 'three';
import {L,Builder,rgb,arcPts,hash} from './core.js';
import {hz,D} from './world.js';
import {igrexas,igrexasPoi} from './igrexas.js';
import {parque,preparaParque} from './alameda.js';
import {fontes,preparaFontes} from './fontes.js';
import {campus,preparaCampus,CAMPUS} from './campus.js';
const PI=Math.PI,WHITE=rgb(232,232,228),IRON=rgb(30,32,33),TEJA=rgb(170,98,72);
const CAPS={susana:'w48475377',pilar:'w186878863',mate:'w262672100'},TOLDOS=['w1326270698','w1326270699','w1326270700','w1186028780'];
export const OCULTOS=[...Object.values(CAPS),...TOLDOS];
const toldos=[];
// marcos locales: x hacia el este del edificio, z hacia el sur
const F={susana:{o:[-400.05,-350.2],ry:.073,g:268.3},pilar:{o:[-310.6,-480.1],ry:.456,g:251.6},mate:{o:[-1143.2,-687.5],ry:.1546,g:217}};
const mundo=(f,x,z)=>{const c=Math.cos(f.ry),s=Math.sin(f.ry);return[f.o[0]+x*c+z*s,f.o[1]+x*s-z*c];};
const dir=(f,x,z)=>{const c=Math.cos(f.ry),s=Math.sin(f.ry);return[x*c+z*s,x*s-z*c];};
// antes de levantar la ciudad: puertas en su sitio real, hueco del portalón del adro y palmeras
export function prepara(skip){igrexasPoi();preparaCampus();for(const id of CAMPUS)skip.add(id);preparaParque(skip);preparaFontes();
  const pta=(re,id,f,x,z,nx,nz)=>{const p=D.poi.find(p=>re.test(p[5])&&D.b[p[6]].id===id);if(!p)return;[p[0],p[1]]=mundo(f,x,z);[p[2],p[3]]=dir(f,nx,nz);p.mudo=1;};
  pta(/Santa Susana/,CAPS.susana,F.susana,-.4,.45,-1,0);pta(/do Pilar/,CAPS.pilar,F.pilar,26.4,-8.8,1,0);pta(/^Facultade de Matem/,CAPS.mate,F.mate,10,56.6,0,1);
  for(const id of TOLDOS){const b=D.b.find(b=>b.id===id);if(b)toldos.push(b);}
  const i=D.props.bar.findIndex(b=>Math.hypot(b[2][0]+369.86,b[2][1]+353.14)<.1);if(i>=0){const[k,h,p]=D.props.bar[i];D.props.bar.splice(i,1,[k,h,[p[0],p[1],-369.93,-358.35]],[k,h,[-369.95,-363.65,...p.slice(2)]]);}
  const pal=[[-424.5,-680.6],[-419.8,-679.6],[-415.3,-676.8],[-429.6,-681.2]],n=D.trees.length,t=new Float32Array(n+pal.length*5);t.set(D.trees);pal.forEach((p,k)=>t.set([p[0],p[1],hz(p[0],-p[1])-.05,5.2+hash(k,3)*1.6,6],n+k*5));D.trees=t;
}
// ---------- piezas ----------
// cubierta a cuatro aguas con alero; cumbrera en el lado largo
const hip=(b,x,y,z,w,h,d,o=.4)=>{const a=w/2+o,c=d/2+o,r=Math.abs(a-c);b.push(x,y,z);const A=[-a,0,c],B=[a,0,c],C=[a,0,-c],E=[-a,0,-c],p=a>c?[-r,h,0]:[0,h,r],q=a>c?[r,h,0]:[0,h,-r];
  if(a>c){b.quad(A,B,q,p).tri(B,C,q).quad(C,E,p,q).tri(E,A,p);}else{b.tri(A,B,p).quad(B,C,q,p).tri(C,E,q).quad(E,A,p,q);}b.pop();b.box(x,y-.16,z,w+2*o-.1,.16,d+2*o-.1);};
const corn=(b,x,y,z,w,d,s=1)=>{b.box(x,y,z,w+.25*s,.18*s,d+.25*s).box(x,y+.18*s,z,w+.6*s,.18*s,d+.6*s);};
const col=(b,x,y,z,r,h)=>b.lathe(x,y,z,[[r*1.5,0],[r*1.5,r*.6],[r*1.15,r],[r,r*1.5],[r*.92,h-r*2.6],[r*1.15,h-r*2.4],[r*1.05,h-r*2],[r*1.6,h-r*.6],[r*1.6,h]],10);
const cruz=(b,x,y,z,h,t=.1)=>b.box(x,y,z,t,h,t).box(x,y+h*.6,z,h*.55,t,t);
// ventana con celosía de carpintería pintada
const vent=(b,x,y,z,w,h,{arco=false,f=WHITE,nx=2,ny=4,marco=.2,piedra,prof=.12}={})=>{const r=w/2,pts=arco?[[-r,0],[r,0],...arcPts(0,h-r,r)]:[[-r,0],[r,0],[r,h],[-r,h]];b.mat(rgb(42,54,60),L.GLASS).ext(x,y,z,pts,prof);b.mat(f,L.PLAIN);const Z=z+prof/2+.02;
  for(let i=0;i<=nx;i++){const u=-r+w*i/nx,e=i===0||i===nx,H=arco?h-r+Math.sqrt(Math.max(0,r*r-u*u)):h;b.box(x+(e?u*(1-.035/r):u),y,Z,e||i*2===nx?.07:.035,H-.02,.05);}for(let j=0;j<=ny;j++){const v=h*j/ny,H=arco&&v>h-r?Math.sqrt(Math.max(0,r*r-(v-h+r)**2)):r;if(H>.05)b.box(x,y+Math.max(0,v-(j?.035:0)),Z,2*H,j%2&&ny>3?.03:.06,.05);}
  if(piedra){b.mat(piedra,L.FINE);const e=marco;for(const s of[-1,1])b.box(x+s*(r+e/2),y-.02,z+.06,e,(arco?h-r:h)+.02,prof+.1);arco?b.ring(x,y+h-r,z+.06,r,r+e,prof+.1,0,0,PI,14):b.box(x,y+h,z+.06,w+2*e,e*1.1,prof+.1);b.box(x,y-.2,z+.1,w+2*e+.15,.2,prof+.22);}};
// ================= CAPELA DE SANTA SUSANA =================
function susana(b){const G=rgb(166,152,128),G2=rgb(182,168,143),V=rgb(44,86,66),f=F.susana;b.push(f.o[0],f.g,-f.o[1],f.ry);const M=()=>b.mat(G,L.STONE),N=()=>b.mat(G2,L.FINE);
  // nave
  M();b.box(8,-2,0,15.6,8.2,6.9,true);b.mat(TEJA,L.TILE).push(8.3,6.15,0,PI/2).gable(0,0,0,7.9,2.05,15.7).pop();
  // fachada al oeste
  b.push(0,0,0,-PI/2);M();b.ext(0,0,-.05,[[-3.6,-2],[3.6,-2],[3.6,6.25],[0,8.15],[-3.6,6.25]],.7);N();const an=Math.atan2(1.9,3.6);for(const s of[-1,1]){b.push(s*1.92,7.18,.18,0,1,0,-s*an).box(0,0,0,4.45,.16,1.0).box(0,.16,-.05,4.45,.16,1.2).pop();for(let i=0;i<4;i++){const x=s*(.75+i*.92),y=8.0-Math.abs(x)*.528;b.box(x,y-.42,.42,.22,.5,.34).push(x,y-.42,.42,0,1,.5).box(0,-.12,.02,.2,.3,.2).pop();}}
  b.box(0,7.55,.42,.24,.5,.36);b.box(0,8.35,.1,.5,.25,.6);b.ring(0,8.95,.1,.2,.33,.16,0,0,2*PI,16);b.box(0,8.55,.1,.13,.9,.14).box(0,8.89,.1,.8,.13,.14);
  vent(b,.45,3.75,.32,1.0,1.75,{arco:true,f:V,nx:4,ny:6,piedra:G2,marco:.2});N();b.ring(.45,4.95,.36,.78,.95,.2);
  // portada románica: tres arquivoltas y columnillas
  const P=.45;b.mat(rgb(58,50,42),L.PLAIN).ext(P,-.3,.3,[[-1.25,0],[1.25,0],...arcPts(0,2.35,1.25)],.06);b.mat(V,L.DWOOD).box(P,-.3,.34,1.7,2.4,.1);b.mat(IRON,L.PLAIN).box(P,-.3,.4,.03,2.35,.02);for(const s of[-1,1])for(let i=0;i<3;i++)b.mat(rgb(36,72,56),L.WOOD).box(P+s*.43,-.1+i*.78,.41,.6,.62,.03);
  b.mat(rgb(42,54,60),L.GLASS).ext(P,2.12,.36,arcPts(0,0,.85),.06);b.mat(V,L.PLAIN);for(let i=1;i<6;i++)b.push(P,2.12,.41,0,1,0,i*PI/6-PI/2).box(0,0,0,.035,.85,.03).pop();N();b.box(P,2.05,.42,2.0,.09,.16);
  for(let k=0;k<3;k++)b.ring(P,2.05,.36+k*.13,.86+k*.24,1.12+k*.24,.26,0,0,PI,20);for(const s of[-1,1]){for(let k=0;k<2;k++)col(b,P+s*(1.02+k*.26),-.3,.5+k*.13,.085,2.3);b.box(P+s*1.52,-.3,.42,.3,2.35,.4);b.box(P+s*1.3,1.98,.5,.85,.14,.5);}
  b.box(P,-.55,.9,3.6,.25,1.2,true);b.pop();
  // lado sur: puerta y ventana pequeñas
  N();b.box(5.2,-.3,3.52,1.35,2.45,.16);b.mat(V,L.DWOOD).box(5.2,-.3,3.6,.95,2.15,.08);vent(b,8.6,2.9,3.46,.75,1.1,{f:V,ny:3,piedra:G2,marco:.18});
  // torre campanario
  const tx=2.35,tz=-5.2;M();b.box(tx,-2,tz,4.0,7.6,3.9,true);N();corn(b,tx,5.6,tz,4.0,3.9,.5);M();b.box(tx,5.75,tz,3.8,2.75,3.7);N();corn(b,tx,8.45,tz,3.8,3.7,.6);
  for(let i=0;i<4;i++){b.push(tx,8.65,tz,i*PI/2);M();b.archWall(0,0,1.55,3.6,3.7,.5,1.3,2.0);N();b.ring(0,2.0,1.82,.65,.95,.14,0,0,PI,16);for(const s of[-1,1]){col(b,s*.86,.55,1.86,.11,1.4);b.box(s*.86,0,1.86,.32,.55,.26).box(s*.88,1.95,1.84,.5,.13,.28);}
    b.box(0,0,1.7,1.3,.12,.3).box(0,.78,1.7,1.3,.12,.3);for(let k=0;k<4;k++)b.lathe(-.45+k*.3,.12,1.7,[[.08,0],[.05,.1],[.1,.25],[.05,.45],[.08,.66]],6);b.box(0,3.15,1.83,3.5,.09,.1);b.pop();}
  b.mat(rgb(20,19,18),L.PLAIN).box(tx,8.7,tz,2.5,.05,2.5).box(tx,12.1,tz,2.6,.1,2.6);b.mat(rgb(84,92,74),L.METAL).lathe(tx,9.75,tz,[[.48,0],[.44,.12],[.32,.4],[.26,.72],[.08,.86]],14);b.mat(rgb(70,52,38),L.WOOD).box(tx,10.6,tz,2.9,.18,.18);
  N();corn(b,tx,12.3,tz,3.6,3.6,.8);b.box(tx,12.6,tz,3.75,.55,3.75);for(const i of[-1,1])for(const j of[-1,1])b.pinnacle(tx+i*1.75,13.1,tz+j*1.75,1.15,.2);
  M();b.lathe(tx,13.05,tz,[[1.65,0],[1.62,.25],[1.52,.75],[1.28,1.3],[.9,1.8],[.4,2.12],[.12,2.2]],18);N();b.lathe(tx,15.2,tz,[[.3,0],[.22,.12],[.32,.28],[.12,.42],[.24,.6],[.08,.85],[.14,1],[.03,1.2]],10);b.mat(IRON,L.METAL);cruz(b,tx,16.3,tz,1.5,.045);b.box(tx+.25,16.75,tz,.5,.18,.02);
  // cuerpo bajo tras la torre
  M();b.box(6.2,-2,-5.3,3.8,4.7,3.7,true);b.mat(TEJA,L.TILE).push(6.2,2.65,-5.35).quad([-2.1,0,-2.1],[-2.1,1.15,1.9],[2.1,1.15,1.9],[2.1,0,-2.1]).tri([-2.1,0,-2.1],[-2.1,0,1.9],[-2.1,1.15,1.9]).tri([2.1,0,1.9],[2.1,0,-2.1],[2.1,1.15,1.9]).pop();b.push(0,0,0,PI);vent(b,-10,1.6,3.47,.8,.95,{f:V,ny:3,piedra:G2,marco:.16});b.pop();
  // cabecera, más ancha y más alta
  M();b.box(23.2,-2,-.25,13.6,11.1,10.7,true);N();corn(b,23.2,8.95,-.25,13.6,10.7,.6);b.mat(TEJA,L.TILE);hip(b,23.2,9.3,-.25,13.6,2.3,10.7,.45);
  for(const [x,z] of[[16.6,5.2],[29.8,5.2],[16.6,-5.7],[29.9,5.0]]){M();b.box(x,-2,z,1.2,10,1.1,true);N();b.box(x,7.95,z,1.4,.2,1.3);}
  b.push(0,0,0,PI);vent(b,-19.2,5.6,5.66,.75,1.35,{f:V,ny:3,piedra:G2});b.pop();vent(b,20.4,5.4,5.16,.9,1.5,{f:V,ny:3,piedra:G2});vent(b,26.2,5.4,5.16,.9,1.5,{f:V,ny:3,piedra:G2});
  // sacristía
  M();b.box(25.9,-2.5,-8.7,6.9,9.4,6.6,true);N();corn(b,25.9,6.85,-8.7,6.9,6.6,.5);b.mat(TEJA,L.TILE);hip(b,25.9,7.15,-8.7,6.9,1.65,6.6,.4);b.push(0,0,0,PI);for(const y of[1.3,4.3])vent(b,-25.6,y,12.02,1.0,1.25,{f:V,ny:3,piedra:G2});b.pop();b.push(0,0,0,PI/2);vent(b,8.6,1.3,29.36,1,1.25,{f:V,ny:3,piedra:G2});b.pop();b.pop();
  // portalón del adro (muro este) con cruz y pináculo
  const g=hz(-369.95,361);b.push(-369.95,g,361,PI/2);M();for(const s of[-1,1]){b.box(s*2.02,-.6,0,1.2,4.75,.85,true);N();b.box(s*1.42,-.3,.02,.3,3.4,.95);M();}N();b.box(0,3.1,.02,3.15,.5,.95);M();b.box(0,3.55,0,2.9,.6,.8);N();b.box(0,4.12,0,5.3,.2,1.1).box(0,3.98,0,5.1,.16,.96);b.box(-.1,4.3,0,.7,.55,.6).box(-.1,4.85,0,.42,.2,.4);b.box(-.1,5,0,.22,1.7,.2).box(-.1,5.95,0,1.35,.22,.2);b.box(2.1,4.3,0,.65,.5,.6);b.pyr(2.1,4.8,0,.42,1.35);b.box(0,-.12,0,2.8,.14,1);b.pop();
  for(const [x,y] of[[-415.4,-350.1],[-415.1,-344.1]]){const q=hz(x,-y);M();b.box(x,q-.6,-y,.8,2.9,.8,true);N();b.box(x,q+2.3,-y,1.05,.18,1.05);b.pyr(x,q+2.48,-y,.95,.3);}
}
// ================= CAPELA DO PILAR =================
function pilar(b){const f=F.pilar,G=rgb(186,170,140),G2=rgb(200,184,154),GO=rgb(128,122,112),B=rgb(238,236,228);b.push(f.o[0],f.g,-f.o[1],f.ry);const M=()=>b.mat(G,L.STONE),N=()=>b.mat(G2,L.FINE),W=()=>b.mat(B,L.PLASTER);
  // cuerpo ancho y nave
  W();b.box(8.7,-1.5,-8.5,17.4,12.3,17,true);b.box(20.6,-1.5,-8.8,6.6,14,11,true);b.mat(TEJA,L.TILE);hip(b,8.7,11.15,-8.5,17.4,2.9,17,.55);b.push(20.9,12.85,-8.8,PI/2).gable(0,0,0,12,2.5,7.4).pop();
  // un paño: zócalo de granito, pilastras, cornisa y ventana termal arriba
  const pano=(x0,x1,z,H,n,ry,zoc,abajo)=>{b.push(0,0,0,ry);const w=(x1-x0)/n,m=(x0+x1)/2,l=x1-x0;M();b.box(m,-1.5,z+.08,l,zoc+1.5,.3);N();b.box(m,zoc,z+.12,l+.1,.22,.42);corn(b,m,H,z-.15,l,.7,.8);for(let i=0;i<=n;i++){M();b.box(Math.min(x1-.55,Math.max(x0+.55,x0+i*w)),zoc,z+.08,1.1,H-zoc,.26);}
    for(let i=0;i<n;i++){const x=x0+(i+.5)*w,r=Math.min(1.35,w/2-1.05);if(r<.45)continue;vent(b,x,H-2.4-r*1.1,z+.06,2*r,r*1.75,{arco:true,nx:4,ny:4,piedra:G2,marco:.26,f:rgb(92,70,52)});if(abajo)vent(b,x,2.3,z+.26,1.0,1.5,{ny:3,piedra:G2,f:rgb(92,70,52)});}b.pop();};
  pano(0,17.4,0,10.7,3,0,4.7,1);pano(-17.4,0,17,10.7,3,PI,3.4,0);pano(-17,0,0,10.7,3,-PI/2,3.4,0);   // sureste, noroeste y testero
  pano(17.6,24,-3.3,12.4,1,0,4.7,0);
  // fachada a la Alameda: dos torres y paño central rehundido
  b.push(0,0,0,PI/2);const X=8.8;                     // en este marco x = -z del edificio, z = x del edificio
  M();b.box(X,-1.5,24.6,4.6,14.6,3.4,true);const g0=hz(...(p=>[p[0],-p[1]])(mundo(f,27.4,-8.8)))-f.g;N();b.ext(X,13,25.9,[[-2.7,0],[2.7,0],[0,1.9]],.8);cruz(b,X,14.8,25.9,1.1,.14);corn(b,X,12.7,24.9,4.7,3.0,.7);
  b.mat(rgb(74,48,32),L.DWOOD).box(X,g0,26.32,1.9,3.3,.12);b.mat(IRON,L.PLAIN).box(X,g0,26.39,.03,3.3,.02);b.mat(rgb(60,38,25),L.WOOD);for(const s of[-1,1])for(let i=0;i<3;i++)b.box(X+s*.48,g0+.25+i*1.02,26.4,.68,.8,.04);N();for(const s of[-1,1]){b.box(X+s*1.15,g0-.3,26.4,.4,3.7,.35);b.box(X+s*1.7,g0-.3,26.4,.5,4.3,.42);}b.box(X,g0+3.35,26.4,2.7,.4,.4);corn(b,X,g0+4,26.4,3.9,.4,.6);b.ring(X,g0+4.35,26.45,1.35,1.75,.35,0,0,PI,16);b.box(X,g0-.35,27.0,4,.35,1.6,true);
  vent(b,X,7.6,26.32,1.9,3.4,{arco:true,nx:4,ny:6,piedra:G2,marco:.3,f:rgb(92,70,52)});
  for(const s of[-1,1]){const x=X+s*3.85;M();b.box(x,-1.5,25.3,3.3,14.2,3.3,true);W();b.box(x,5.2,26.93,1.7,6.2,.1);N();b.box(x,4.75,25.3,3.5,.3,3.5);corn(b,x,12.5,25.3,3.3,3.3,.9);vent(b,x,7.2,26.95,.8,1.7,{ny:3,piedra:G2,marco:.18,f:rgb(92,70,52)});
    for(let i=0;i<4;i++){b.push(x,12.9,25.3,i*PI/2);b.mat(GO,L.STONE).archWall(0,0,1.15,2.8,3.4,.45,1.15,1.75);N();b.ring(0,1.75,1.4,.58,.8,.12);for(const q of[-1,1])b.box(q*1.2,0,1.34,.36,3.2,.2);b.pop();}
    b.mat(rgb(96,84,52),L.METAL).lathe(x,14,25.3,[[.4,0],[.36,.12],[.26,.4],[.2,.62],[.06,.72]],12);b.mat(GO,L.FINE);corn(b,x,16.25,25.3,2.8,2.8,.8);for(const i of[-1,1])for(const j of[-1,1])b.pinnacle(x+i*1.35,16.6,25.3+j*1.35,1.1,.18);
    b.mat(GO,L.STONE).lathe(x,16.55,25.3,[[1.3,0],[1.3,.25],[1.22,.7],[.95,1.25],[.55,1.62],[.42,1.7]],8);b.mat(GO,L.FINE).lathe(x,18.2,25.3,[[.42,0],[.36,.1],[.34,.7],[.5,.78],[.3,1.05],[.06,1.35]],8);b.mat(IRON,L.METAL);cruz(b,x,19.5,25.3,.95,.05);}
  b.pop();
  // muro bajo de contención hacia la avenida
  b.mat(G,L.STONE).box(12,-1.2,1.3,23,2.0,.4,true);N();b.box(12,.8,1.3,23.1,.16,.55);b.pop();}
// ================= FACULTADE DE MATEMÁTICAS =================
function mate(b){const f=F.mate,O=rgb(142,146,150),AL=rgb(158,163,168),HO=rgb(150,146,138),RO=rgb(176,30,38),X1=46.6;b.push(f.o[0],0,-f.o[1],f.ry);
  const top=z=>z<14?242.6:z<14.01?241:z<27?241-(z-14)*.4:z<27.01?234.2:z<50?234.2-(z-27)*.44:224,suelo=z=>225.2-Math.max(0,z)*.157;
  const perf=(z0,z1,lo,hi)=>{const p=[];for(const z of[z0,13.99,14.02,26.99,27.02,49.99,50.02,z1].filter((z,i,a)=>z>=z0&&z<=z1&&a.indexOf(z)===i))p.push([z,hi(z)]);return[...p,...p.map(q=>[q[0],lo(q[0])]).reverse()];};
  // en estos marcos la coordenada horizontal es z (sur) y se mira desde el oeste
  const oeste=(x,fn)=>{b.push(x,0,0,-PI/2);fn();b.pop();};
  const med=z=>Math.min(top(z)-.6,suelo(z)+6.4);
  oeste(X1/2,()=>{b.mat(O,L.METAL).ext(0,0,0,perf(0,53.4,z=>210,top),X1);});b.solid(X1/2,205,13.5,X1,36,27);b.solid(X1/2,205,38,X1,24,22.8);b.solid(X1/2,205,51.4,X1,18.8,4);
  // chapa ondulada: nervios horizontales
  const nerv=(x0,x1,y0,y1,z)=>{b.mat(rgb(118,122,126),L.METAL);for(let y=y0;y<y1;y+=.42)b.box((x0+x1)/2,y,z,x1-x0,.1,.07);};
  // banda de ventanas con carpintería blanca, algo rehundida
  const banda=(x0,x1,y,h,z,n=Math.max(1,Math.round((x1-x0)/1.25)))=>{const w=x1-x0,m=(x0+x1)/2;b.mat(rgb(34,46,58),L.GLASS).box(m,y,z+.05,w,h,.12);b.mat(rgb(224,226,226),L.PLAIN);for(let i=0;i<=n;i++)b.box(x0+w*i/n,y,z+.12,.08,h,.08);for(const v of[0,h*.34,h-.07])b.box(m,y+v,z+.12,w,.07,.08);b.mat(rgb(60,64,68),L.METAL).box(m,y+h,z+.12,w+.2,.1,.3);};
  oeste(0,()=>{ // fachada oeste: arriba chapa oscura, abajo paneles lisos de aluminio que siguen la cuesta
    for(let y=226;y<242.5;y+=.42){let a=null,e=null;for(let z=0;z<=53;z+=.5)if(y>med(z)&&y<top(z)-.1){if(a===null)a=z;e=z;}if(a!==null&&e>a)b.mat(rgb(118,122,126),L.METAL).box((a+e)/2,y,.04,e-a,.1,.07);}
    b.mat(AL,L.METAL).ext(0,0,.1,[[0,med(0)],[53.4,Math.min(med(53.4),223)],[53.4,210],[0,210]],.2);b.mat(rgb(84,88,92),L.PLAIN);for(let z=1.4;z<53;z+=1.4)b.box(z,suelo(z)-1,.21,.025,med(z)-suelo(z)+1,.012);b.mat(rgb(188,192,196),L.METAL);for(const[z0,z1]of[[0,14],[14,27],[27,50]]){const A=[z0,top(z0+.02)],C=[z1,top(z1-.02)],l=Math.hypot(C[0]-A[0],C[1]-A[1]);b.push((A[0]+C[0])/2,(A[1]+C[1])/2,0,0,1,0,Math.atan2(C[1]-A[1],C[0]-A[0])).box(0,-.1,.02,l,.22,.22).pop();}
    banda(1,8.5,238.4,1.7,0);banda(9.6,13.4,238.4,1.7,0);banda(1,5.6,234.6,1.7,0);banda(7.6,13,234.6,1.7,0);banda(15.4,17.2,235.4,1.5,0);banda(20,21.4,236.4,1.1,0);
    banda(2,6.5,228.6,1.6,.2);banda(8.4,10,228.5,1.6,.2);banda(11.8,13.4,228.4,1.6,.2);banda(33,39.6,222.6,2.2,.2);banda(18,20,227,1.5,.2);
    // terrazas de hormigón excavadas en la chapa
    for(const[z0,z1,y,h]of[[23,30.5,227.8,2.7],[41,44.4,224.6,1.9]]){b.mat(rgb(30,32,35),L.PLAIN).box((z0+z1)/2,y,.13,z1-z0,h,.2);banda(z0+.3,z1-.3,y+.6,h-.9,.18);b.mat(HO,L.CONC).box((z0+z1)/2,y-.75,.55,z1-z0+.7,1.0,1.1);b.mat(rgb(190,194,198),L.METAL).box((z0+z1)/2,y+.95,1.02,z1-z0+.5,.05,.05).box((z0+z1)/2,y+.6,1.02,z1-z0+.5,.03,.03);for(let i=0;i<=4;i++)b.box(z0-.2+(z1-z0+.4)*i/4,y+.25,1.02,.05,.72,.05);}});
  // tres alas al norte
  for(const[a,c]of[[2.5,14.4],[18.7,30.3],[34.5,46.6]]){const m=(a+c)/2,w=c-a;b.mat(O,L.METAL).box(m,212,-6.5,w,30.6,13.2,true);b.mat(rgb(188,192,196),L.METAL).box(m,242.6,-6.4,w+.2,.2,13.4);b.mat(rgb(120,122,122),L.GRAVEL).box(m,242.7,-6.4,w-.6,.12,12.8);
    b.push(0,0,0,PI);nerv(-c,-a,226.5,242.4,13.12);for(const y of[228.2,231.8,235.4,239])banda(-c+1,-a-1,y,1.7,13.1);b.pop();b.push(a,0,0,-PI/2);nerv(-13,0,226,242.4,.02);for(const y of[228.2,231.8,235.4,239])banda(-11.8,-1.4,y,1.7,.02);b.pop();b.push(c,0,0,PI/2);nerv(0,13,226,242.4,.02);for(const y of[228.2,231.8,235.4,239])banda(1.4,11.8,y,1.7,.02);b.pop();
    b.mat(AL,L.METAL).box(m,242.8,-3,3.4,1.7,2.6).box(m+3,242.8,-8,1.6,1.1,1.6);}
  b.push(0,0,0,PI);for(const[a,c]of[[14.4,18.7],[30.3,34.5]])for(const y of[227.4,231,234.6,238.2])banda(-c+.2,-a-.2,y,2.3,.02);b.pop();
  // faldón sur de chapa blanca nervada con lucernarios
  b.mat(rgb(214,216,214),L.METAL);{const a=Math.atan2(.44,1);for(let x=.5;x<X1;x+=.9){b.push(x,234.2-11.4*.44+.06,38.5,0,1,a).box(0,0,0,.12,.1,25).pop();}for(const x of[9,20,31,41]){b.mat(rgb(80,104,116),L.GLASS).push(x,234.2-9*.44+.1,36,0,1,a).box(0,0,0,4.2,.16,9).pop();b.mat(rgb(224,226,226),L.PLAIN).push(x,234.2-9*.44+.1,36,0,1,a);for(let i=-2;i<=2;i++)b.box(i*1.02,.1,0,.08,.14,9.1);for(let i=-3;i<=3;i++)b.box(0,.1,i*1.5,4.2,.1,.07);b.pop();}}
  // frente sur y pabellón rojo de la entrada
  for(let x=17;x<45;x+=5.6)banda(x,x+4.4,218.9,2.2,53.4);const gs=hz(...(p=>[p[0],-p[1]])(mundo(f,10,58))),y0=Math.max(gs+.45,216.9);
  b.mat(RO,L.PLASTER).box(9.9,212,53.6,11.4,y0-212+4.4,5.2,true);b.mat(rgb(120,20,27),L.PLAIN).box(9.9,y0+4.4,53.6,11.7,.18,5.5);b.mat(rgb(30,40,46),L.GLASS).box(10.6,y0,56.2,6.2,3.1,.1);b.mat(rgb(224,226,226),L.PLAIN);for(const x of[7.5,9.1,10,10.9,12.4,13.7])b.box(x,y0,56.26,.09,3.1,.08);for(const y of[0,2.35,3.05])b.box(10.6,y0+y,56.26,6.3,.08,.08);b.mat(rgb(190,194,198),L.METAL).box(9.85,y0+.95,56.34,.05,.5,.05).box(10.15,y0+.95,56.34,.05,.5,.05);
  b.mat(HO,L.CONC).box(10,212,57.3,9,y0-212,2.4,true);const nn=Math.max(1,Math.round((y0-gs+.6)/.17));for(let i=1;i<=nn;i++)b.box(10,212,58.5+(i-.5)*.34,9,y0-212-i*.17,.34,true);b.mat(rgb(190,194,198),L.METAL);for(const s of[-4.4,4.4]){b.box(10+s,y0+.95,57.4,.05,.05,2.2);for(const z of[56.5,57.5,58.4])b.box(10+s,y0,z,.05,.95,.05);}
  b.pop();}
// ================= PRAZA ROXA =================
function marquesina(b,B,i){const p=B.p,n=p.length/2;let cx=0,cy=0;for(let k=0;k<n;k++){cx+=p[2*k]/n;cy+=p[2*k+1]/n;}let d=0,A,C;for(let k=0;k<n;k++)for(let j=0;j<k;j++){const q=Math.hypot(p[2*k]-p[2*j],p[2*k+1]-p[2*j+1]);if(q>d){d=q;A=k;C=j;}}
  let g=-1e9;for(let k=0;k<n;k++)g=Math.max(g,hz(p[2*k],-p[2*k+1]));const H=g+3.45,hoja=(y,e,h)=>{const q=[];for(let k=0;k<n;k++)q.push([cx+(p[2*k]-cx)*e,cy+(p[2*k+1]-cy)*e]);let a=0;for(let k=0;k<n;k++){const u=q[k],v=q[(k+1)%n];a+=u[0]*v[1]-v[0]*u[1];}if(a<0)q.reverse();b.push(0,y,0,0,1,-PI/2);b.ext(0,0,h/2,q,h);b.pop();};
  b.mat(rgb(122,38,48),L.METAL);hoja(H,1,.14);b.mat(rgb(96,28,37),L.METAL);hoja(H-.14,.9,.14);const ux=(p[2*A]-p[2*C])/d,uy=(p[2*A+1]-p[2*C+1])/d,a=Math.atan2(uy,ux);
  // eje de la hoja: el centro se aparta de la cuerda por la curvatura
  const kiosco=i===1||i===3;b.mat(rgb(70,74,78),L.METAL);for(const t of[-.34,-.12,.12,.34]){const x=cx+ux*d*t*.95,y=cy+uy*d*t*.95;b.cyl(x,hz(x,-y)-.2,-y,.07,.07,H-hz(x,-y)+.1,8);if(!kiosco)b.solid(x,g,-y,.2,3,.2);}
  if(kiosco){b.mat(rgb(38,50,56),L.GLASS);hoja(g-.4,.78,3.15);b.mat(rgb(122,38,48),L.METAL);hoja(g+2.72,.8,.42);b.mat(rgb(60,64,68),L.METAL);hoja(g-.4,.8,.62);for(let k=0;k<n;k++){const x=cx+(p[2*k]-cx)*.785,y=cy+(p[2*k+1]-cy)*.785;b.box(x,g,-y,.09,2.75,.09);}b.solid(cx,g-.5,-cy,d*.62,3.4,1.9,a);
    // carteles, mostrador e interior iluminado del quiosco
    const CT=[[206,62,40],[238,232,214],[34,104,86],[236,176,44],[52,78,130]];for(let k=0;k<n;k++){const x0=cx+(p[2*k]-cx)*.79,y0=cy+(p[2*k+1]-cy)*.79,k1=(k+1)%n,x1=cx+(p[2*k1]-cx)*.79,y1=cy+(p[2*k1+1]-cy)*.79,l=Math.hypot(x1-x0,y1-y0);if(l<1.1)continue;b.push((x0+x1)/2,g,-(y0+y1)/2,Math.atan2(y1-y0,x1-x0));if(k%2)b.mat(rgb(...CT[(k+i)%5]),L.PLAIN).box(0,.75,0,Math.min(l-.4,1.25),1.7,.1).mat(rgb(244,242,236),L.PLAIN).box(0,1.0,0,Math.min(l-.7,.9),.5,.13);else b.mat(rgb(255,232,190),L.EMIT).box(0,2.45,0,l-.3,.12,.06).mat(rgb(206,204,198),L.METAL).box(0,1.0,0,l-.2,.07,.34);b.pop();}}
  else for(const t of[-.22,.06]){const x=cx+ux*d*t,y=cy+uy*d*t;b.push(x,hz(x,-y),-y,a);b.mat(rgb(168,162,150),L.FINE).box(0,0,0,2.6,.45,.55,true).mat(rgb(122,84,54),L.WOOD).box(0,.45,0,2.6,.06,.6).pop();}}
function roxa(b){toldos.forEach((t,i)=>marquesina(b,t,i));
  // barandillas a lo largo de los bordillos, con hueco en cruces y pasos
  const S=(x,y,a,b_,c,d)=>{const u=c-a,v=d-b_,l=u*u+v*v;let t=l?((x-a)*u+(y-b_)*v)/l:0;t=Math.max(0,Math.min(1,t));return Math.hypot(x-a-u*t,y-b_-v*t);},cerca=D.roads.filter(r=>r[4].some((v,i)=>i%2===0&&Math.hypot(v+392,r[4][i+1]+700)<70)),Z=D.props.zebra.filter(z=>Math.hypot(z[0]+392,z[1]+700)<70);
  const libre=(x,y,yo)=>{for(const z of Z)if(Math.hypot(z[0]-x,z[1]-y)<4.6)return false;for(const r of cerca){if(r===yo)continue;const m=r[5]&8?r[1]/2+.35:r[1]/2+.2,p=r[4];for(let i=0;i<p.length-2;i+=2)if(S(x,y,p[i],p[i+1],p[i+2],p[i+3])<m)return false;}for(const t of toldos)for(let i=0;i<t.p.length;i+=2)if(Math.hypot(t.p[i]-x,t.p[i+1]-y)<1)return false;return Math.hypot(x+392,y+700)<46;};
  b.mat(rgb(150,148,140),L.METAL);for(const r of cerca){if(r[3]!=='Praza Roxa')continue;const p=r[4];for(const s of[-1,1])for(let i=0;i<p.length-2;i+=2){const dx=p[i+2]-p[i],dy=p[i+3]-p[i+1],l=Math.hypot(dx,dy),n=Math.floor(l/1.9);if(!n)continue;const o=r[1]/2+.55,ox=-dy/l*o*s,oy=dx/l*o*s,P=k=>[p[i]+dx*k/n+ox,p[i+1]+dy*k/n+oy];for(let k=0;k<n;k++){const A=P(k),C=P(k+1);if(!libre(...A,r)||!libre(...C,r))continue;const m=[(A[0]+C[0])/2,(A[1]+C[1])/2],h0=hz(A[0],-A[1]),h1=hz(C[0],-C[1]),w=Math.hypot(C[0]-A[0],C[1]-A[1]),sl=Math.atan2(h1-h0,w);for(const q of[A,C])b.box(q[0],hz(q[0],-q[1])-.1,-q[1],.07,1.02,.07);b.push(m[0],(h0+h1)/2,-m[1],Math.atan2(dy,dx),1,0,sl).box(0,.88,0,w,.07,.09).box(0,.45,0,w,.05,.04).pop();b.solid(m[0],Math.min(h0,h1),-m[1],w,.95,.1,Math.atan2(dy,dx));}}}
  // mástil de focos
  {const x=-399.6,y=-700.6,g=hz(x,-y);b.mat(rgb(120,124,126),L.METAL).cyl(x,g,-y,.16,.09,12.5,10,true);for(let i=0;i<5;i++){const a=i*1.26,h=g+12.2-(i%3)*.8;b.push(x,h,-y,a).box(0,0,.35,.07,.07,.7).mat(rgb(50,53,56),L.METAL).push(0,0,.8,0,1,.5).box(0,-.12,0,.5,.32,.2).mat(rgb(255,240,210),L.GLASS+2).box(0,-.09,.11,.42,.25,.02).pop().mat(rgb(120,124,126),L.METAL).pop();}}
  // terraza de la Krystal: jardineras con seto, sombrillas plegadas y rótulo negro en la esquina
  const P0=[-420.35,-703.3],P1=[-424.75,-694.4],l=Math.hypot(P1[0]-P0[0],P1[1]-P0[1]),ry=Math.atan2(P1[1]-P0[1],P1[0]-P0[0]),mx=(P0[0]+P1[0])/2,my=(P0[1]+P1[1])/2,g=hz(mx,-my),bk=D.b.find(q=>q.id==='w429536450');b.push(mx,bk.z,-my,ry);b.mat(rgb(24,23,22),L.PLAIN).box(0,2.75,.15,l+.5,1.0,.5).box(0,3.72,.3,l+.7,.1,.8);b.pop();
  b.push(mx,g,-my,ry);for(let i=0;i<5;i++){const x=-4+i*2,z=5.2,gg=()=>{const c=Math.cos(ry),s=Math.sin(ry);return hz(mx+x*c+z*s,-my-x*s+z*c)-g;},y=gg();b.mat(rgb(196,190,178),L.CONC).box(x,y-.1,z,1.9,.55,.6,true);b.mat(rgb(58,84,36),L.GRASS).box(x,y+.42,z,1.8,.75,.62);b.mat(rgb(78,104,46),L.GRASS).box(x+.2,y+1.1,z,1.2,.16,.5);}
  for(const x of[-3.4,-.6,2.4]){b.mat(rgb(150,150,148),L.METAL).cyl(x,0,2.6,.025,.025,2.9,6).cyl(x,0,2.6,.26,.24,.08,12);b.mat(rgb(236,228,208),L.PLAIN).lathe(x,1.15,2.6,[[.1,0],[.17,.2],[.13,1],[.05,1.7],[.01,1.78]],8);}b.pop();
  // poste de TAXI
  {const x=-372.4,y=-687.0,q=hz(x,-y);b.mat(rgb(120,124,126),L.METAL).cyl(x,q,-y,.05,.05,2.9,8);b.mat(rgb(24,74,150),L.PLAIN).box(x,q+2.1,-y,.6,.8,.06);}
}
// rótulos con letra: [texto, x, y, z, giro, ancho, alto, color]
export function rotulo(scene,t,x,y,z,ry,w,h,fg,bg,font='italic bold 74px Georgia'){const c=document.createElement('canvas');c.width=1024;c.height=Math.round(1024*h/w);const g=c.getContext('2d');if(bg){g.fillStyle=bg;g.fillRect(0,0,c.width,c.height);}g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';g.font=font;const k=Math.min(1,960/g.measureText(t).width);g.setTransform(k,0,0,k,512,c.height/2);g.fillText(t,0,4);
  const T=new THREE.CanvasTexture(c);T.colorSpace=THREE.SRGBColorSpace;T.anisotropy=8;const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map:T,transparent:!bg,roughness:.5,emissive:0xffffff,emissiveMap:T,emissiveIntensity:.12}));m.position.set(x,y,z);m.rotation.y=ry;m.matrixAutoUpdate=false;m.updateMatrix();scene.add(m);}
export function lugares(scene,go){go(susana);go(pilar);go(mate);go(roxa);igrexas(go);campus(scene,go);parque(scene,go);fontes(scene,go);
  {const ry=Math.atan2(8.9,-4.4),bk=D.b.find(q=>q.id==='w429536450'),nx=Math.sin(ry),nz=Math.cos(ry);rotulo(scene,'CAFETERÍA KRYSTAL',-422.55+nx*.42,bk.z+3.22,698.85+nz*.42,ry,8.2,.7,'#d9b23c');}
  {const f=F.mate,p=mundo(f,9.9,56.36),g=hz(...(q=>[q[0],-q[1]])(mundo(f,10,58)));rotulo(scene,'FACULTADE DE MATEMÁTICAS',p[0],Math.max(g+.45,216.9)+3.75,-p[1],f.ry,7.6,.62,'#ffffff',null,'bold 66px Arial');}
  {const q=hz(-372.4,687);rotulo(scene,'TAXI',-372.4+.0,q+2.5,687+.04,0,.55,.4,'#ffffff',null,'bold 300px Arial');}
}
