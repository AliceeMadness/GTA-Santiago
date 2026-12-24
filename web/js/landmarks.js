// Monumentos modelados a mano sobre las medidas reales de planta
import * as THREE from 'three';
import {L,Builder,rgb,arcPts,uber,hash} from './core.js';
import {hz,D,covered} from './world.js';
import {OCULTOS,lugares} from './lugares.js';
export const SKIP=new Set(OCULTOS);
const GR=rgb(196,179,148),GR2=rgb(180,164,136),GRD=rgb(150,137,115),WHITE=rgb(228,226,218),IRON=rgb(28,30,31),DOOR=rgb(70,44,28),ROOF=rgb(158,104,80);
// ---- piezas clásicas ----
export const col=(b,x,y,z,r,h,seg=12)=>{b.box(x,y,z,r*2.7,r*.5,r*2.7);b.lathe(x,y+r*.5,z,[[r*1.25,0],[r*1.25,r*.25],[r,r*.5],[r*.97,h*.35],[r*.84,h-r*2.6],[r*1.0,h-r*2.5],[r*.85,h-r*2.3],[r*1.3,h-r*1.1],[r*1.35,h-r]],seg);b.box(x,y+h-r*.55,z,r*2.8,r*.55,r*2.8);};
export const pil=(b,x,y,z,w,h,d=.35)=>{b.box(x,y,z,w,h,d);b.box(x,y,z,w*1.25,w*.45,d*1.5);b.box(x,y+h-w*.6,z,w*1.3,w*.6,d*1.6);b.box(x,y+h-w*.95,z,w*1.12,w*.16,d*1.3);};
export const corn=(b,x,y,z,w,d,s=1)=>{b.box(x,y,z,w+.3*s,.22*s,d+.3*s);b.box(x,y+.22*s,z,w+.7*s,.2*s,d+.7*s);b.box(x,y+.42*s,z,w+1.15*s,.2*s,d+1.15*s);};
export const balus=(b,x,y,z,w,ry=0,h=1)=>{b.push(x,y,z,ry);b.box(0,0,0,w,.16*h,.34);b.box(0,h*.86,0,w,.14*h,.36);const n=Math.max(1,Math.round(w/.42));for(let i=0;i<n;i++)b.lathe((i+.5)*w/n-w/2,.16*h,0,[[.1,0],[.05,.12*h],[.12,.3*h],[.06,.52*h],[.1,.7*h]],6);b.pop();};
const balsq=(b,y,w,h=1)=>{for(let i=0;i<4;i++){b.push(0,y,0,i*Math.PI/2);balus(b,0,0,w/2,w,0,h);b.pop();}for(const i of[-1,1])for(const j of[-1,1])b.box(i*w/2,y,j*w/2,.5,h*1.12,.5);};
export const win=(b,x,y,z,w,h,arch=true,ped=0)=>{const c=b.col,l=b.lay;const r=w/2;b.mat(rgb(40,48,56),L.GLASS);const pts=arch?[[-r,0],[r,0],...arcPts(0,h-r,r)]:[[-r,0],[r,0],[r,h],[-r,h]];b.ext(x,y,z,pts,.1);b.mat(WHITE,L.PLAIN);b.box(x,y,z+.07,.07,h-(arch?.05:0),.05);const n=Math.max(2,Math.round(h/1));for(let i=1;i<n;i++)if(i*h/n<h-(arch?r*.5:0))b.box(x,y+i*h/n,z+.07,w,.05,.05);
  b.mat(c,l);b.box(x-r-.17,y,z+.12,.34,arch?h-r:h,.34);b.box(x+r+.17,y,z+.12,.34,arch?h-r:h,.34);arch?b.ring(x,y+h-r,z+.12,r,r+.36,.34):b.box(x,y+h,z+.12,w+1,.36,.4);b.box(x,y-.25,z+.18,w+1,.25,.5);
  if(ped===1)b.ext(x,y+h+.5,z+.2,[[-r-.8,0],[r+.8,0],[0,r*.9]],.5);if(ped===2)b.ring(x,y+h+.35-r*.2,z+.2,r+.4,r+.75,.5,0,.5,Math.PI-.5);};
export const scroll=(b,x,y,z,r,d,s=1)=>{b.ring(x,y,z,r*.55,r,d,0,s>0?-.6:-.2+Math.PI*0,s>0?3.6:Math.PI+.6,14);b.push(x,y,z,0,1,Math.PI/2).cyl(0,-d/2-.08,0,r*.42,r*.42,d+.16,10).pop();};
export const door=(b,x,y,z,w,h,arch=true)=>{const c=b.col,l=b.lay,r=w/2;b.mat(DOOR,L.DWOOD);b.ext(x,y,z,arch?[[-r,0],[r,0],...arcPts(0,h-r,r)]:[[-r,0],[r,0],[r,h],[-r,h]],.2);b.mat(rgb(150,120,60),L.METAL);for(let i=0;i<6;i++)for(const s of[-1,1])for(let k=0;k<2;k++)b.box(x+s*(r*.28+k*r*.4),y+.5+i*(h-r)*.15,z+.12,.1,.1,.06);b.mat(IRON,L.PLAIN).box(x,y,z+.11,.04,arch?h-.1:h,.03);b.mat(c,l);};
const shell=(b,x,y,z,r)=>{for(let i=0;i<7;i++){const a=.35+i*.41;b.push(x,y,z,0,1,0,a-Math.PI/2).box(0,0,0,r*.22,r,r*.2).pop();}b.sph(x,y,z,r*.25,8);};
export const shield=(b,x,y,z,s)=>{b.ext(x,y,z,[[-s*.45,s*.55],[-s*.45,-.1*s],[0,-s*.6],[s*.45,-.1*s],[s*.45,s*.55]],s*.22);b.sph(x,y+s*.75,z,s*.26,8,.8);scroll(b,x-s*.62,y,z,s*.3,s*.2);scroll(b,x+s*.62,y,z,s*.3,s*.2);};
export const niche=(b,x,y,z,w,h,sh=1)=>{const c=b.col,l=b.lay;b.mat(c.map(v=>v*.42),L.FINE);b.ext(x,y,z,[[-w/2,0],[w/2,0],...arcPts(0,h-w/2,w/2)],.12);b.mat(c,L.FINE);b.ring(x,y+h-w/2,z+.15,w/2,w/2+.2,.3);b.box(x-w/2-.1,y,z+.15,.2,h-w/2,.3).box(x+w/2+.1,y,z+.15,.2,h-w/2,.3);b.box(x,y-.25,z+.3,w+.5,.25,.7);if(sh)b.statue(x,y,z+.3,h*.8);b.mat(c,l);};
// ================= CATEDRAL =================
export const CATH={x:20.3,z:-.5,ry:.1134,y:257.6};
function tower(b,sx){ // torre barroca; origen en su centro, y=0 suelo del templo
  const w=8.8;b.mat(GR,L.STONE);b.box(0,-7,0,w,36,w,true);b.box(0,-7,0,w+1,2.4,w+1);corn(b,0,-4.4,0,w,w,.8);
  for(let i=0;i<4;i++){b.push(0,0,0,i*Math.PI/2);b.mat(GR,L.FINE);for(const s of[-1,1]){pil(b,s*(w/2-.55),-3.6,w/2+.12,1.0,14.6);pil(b,s*(w/2-.55),12.4,w/2+.12,.95,15.4);}
    win(b,0,1.2,w/2+.05,1.5,3.4,false,1);win(b,0,14.8,w/2+.05,1.6,3.8,true,2);b.mat(GR,L.FINE);win(b,0,21.4,w/2+.05,1.3,2.2,false);b.mat(GR,L.FINE);shield(b,0,8.4,w/2+.15,1.3);b.pop();}
  b.mat(GR,L.FINE);corn(b,0,11.1,0,w,w,1.1);corn(b,0,27.8,0,w,w,1.5);balsq(b,28.8,w+.5,1.2);for(const i of[-1,1])for(const j of[-1,1])b.pinnacle(i*(w/2+.2),30,j*(w/2+.2),4.4,.42);
  // cuerpo de campanas
  const w2=6.9;b.mat(rgb(30,28,25),L.PLAIN).box(0,29,0,w2-2,11.5,w2-2);b.mat(GR,L.STONE);b.box(0,28.7,0,w2,1.6,w2);for(const i of[-1,1])for(const j of[-1,1])b.box(i*(w2/2-.75),30,j*(w2/2-.75),1.5,11,1.5);
  for(let i=0;i<4;i++){b.push(0,30.2,0,i*Math.PI/2);b.mat(GR,L.STONE);b.archWall(0,0,w2/2-.4,w2-2.6,10.8,.8,2.1,7);b.mat(GR,L.FINE);b.ring(0,7,w2/2+.05,1.05,1.45,.5);for(const s of[-1,1]){col(b,s*(w2/2-.35),0,w2/2+.15,.3,9.8,10);col(b,s*(w2/2-1.45),0,w2/2+.2,.26,9.8,10);}balus(b,0,0,w2/2-.1,2.1,0,1);
    b.mat(rgb(96,82,50),L.METAL);b.lathe(0,3.3,w2/2-1.15,[[.78,0],[.7,.12],[.5,.75],[.4,1.15],[.12,1.35]],14);b.box(0,4.6,w2/2-1.15,2.2,.18,.18);b.mat(GR,L.FINE);b.pop();}
  corn(b,0,40.6,0,w2,w2,1.3);balsq(b,41.5,w2+.3,1.0);for(const i of[-1,1])for(const j of[-1,1])b.pinnacle(i*(w2/2+.1),42.4,j*(w2/2+.1),4.6,.4);
  // segundo cuerpo
  const w3=4.9;b.mat(rgb(30,28,25),L.PLAIN).box(0,41.5,0,w3-1.6,8,w3-1.6);b.mat(GR,L.STONE);for(const i of[-1,1])for(const j of[-1,1])b.box(i*(w3/2-.5),41.5,j*(w3/2-.5),1,8.4,1);
  for(let i=0;i<4;i++){b.push(0,41.6,0,i*Math.PI/2);b.mat(GR,L.STONE);b.archWall(0,0,w3/2-.3,w3-1.8,8.2,.6,1.5,5.2);b.mat(GR,L.FINE);b.ring(0,5.2,w3/2+.02,.75,1.05,.4);for(const s of[-1,1]){col(b,s*(w3/2-.3),0,w3/2+.1,.24,7.6,10);scroll(b,s*(w3/2+.75),1.1,w3/2-.4,1.0,.5,s);}b.pop();}
  corn(b,0,49.7,0,w3,w3,1.1);balsq(b,50.4,w3+.1,.8);for(const i of[-1,1])for(const j of[-1,1])b.pinnacle(i*(w3/2),51.1,j*(w3/2),3.6,.32);
  // cúpula y linterna
  b.mat(GR,L.FINE);b.cyl(0,50.4,0,2.0,1.95,2.4,8);corn(b,0,52.6,0,3.2,3.2,.7);b.lathe(0,53,0,[[2.0,0],[2.05,.5],[1.85,1.6],[1.35,2.7],[.95,3.2]],8);for(let i=0;i<8;i++){const a=i*Math.PI/4+Math.PI/8;b.push(0,56,0,a);b.box(0,0,.75,.24,3,.26);b.box(0,-2.7,1.75,.3,2,.3);b.pop();}
  b.mat(rgb(30,28,25),L.PLAIN).cyl(0,56,0,.5,.5,3,8);b.mat(GR,L.FINE);b.cyl(0,58.9,0,1.15,1.15,.35,8);b.lathe(0,59.2,0,[[1.0,0],[.95,.6],[.55,1.5],[.3,2],[.42,2.5],[.2,3.1],[.38,3.7],[.4,4.0],[.05,4.5]],10);b.mat(IRON,L.METAL).box(0,63.6,0,.1,3.4,.1).box(0,65.4,0,1.3,.1,.1);
}
function obradoiro(b){ // fachada mirando a +z; x a la derecha del espectador (sur)
  b.mat(GR,L.STONE);const W=17.8;b.box(0,-7,-2.6,W,41,3.4,true);
  b.mat(GR,L.FINE);
  // orden gigante
  for(const x of[-8.2,-5.1,5.1,8.2]){col(b,x,0,-.35,.62,12.6,14);col(b,x,14.9,-.35,.6,14.4,14);b.box(x,12.5,-.4,1.7,1.4,1.5);b.box(x,29.2,-.4,1.7,1.3,1.5);}
  corn(b,0,13.2,-.9,W,1.1,1.5);corn(b,0,30,-.9,W,1.1,1.6);
  // puertas gemelas
  for(const s of[-1,1]){door(b,s*2.35,0,-.8,3.0,6.6);b.mat(GR,L.FINE);b.ring(s*2.35,5.1,-.6,1.5,2.0,.6);b.box(s*2.35-1.75,0,-.6,.5,5.1,.6).box(s*2.35+1.75,0,-.6,.5,5.1,.6);}
  col(b,0,0,-.3,.36,6.4);shield(b,0,8.8,-.55,2.2);for(const s of[-1,1]){win(b,s*3.1,8.0,-.8,1.7,3.4,true,2);niche(b,s*6.65,1.2,-.8,1.4,4.2);niche(b,s*6.65,7.2,-.8,1.4,4.2);}
  // gran espejo: ventanal acristalado de dos alturas
  b.mat(rgb(52,64,74),L.GLASS);b.ext(0,15.4,-.72,[[-4.1,0],[4.1,0],...arcPts(0,9.2,4.1)],.2);b.mat(WHITE,L.PLAIN);for(let i=-5;i<=5;i++)b.box(i*.74,15.4,-.58,i%2?.06:.13,9.2+Math.sqrt(Math.max(0,16.8-(i*.74)**2))-.1,.08);for(let j=1;j<12;j++)b.box(0,15.4+j*1.02,-.58,Math.min(8.2,2*Math.sqrt(Math.max(.1,16.8-Math.max(0,j*1.02-9.2)**2))),j%3?.05:.12,.08);
  b.mat(GR,L.FINE);b.ring(0,24.6,-.5,4.1,4.85,.9,0,0,Math.PI,24);b.box(-4.5,15.2,-.5,.75,9.4,.9).box(4.5,15.2,-.5,.75,9.4,.9);b.box(0,20.2,-.45,8.2,.4,.6);for(const x of[-1.4,1.4])b.box(x,15.4,-.45,.36,9.6,.5);
  for(const s of[-1,1]){win(b,s*6.65,16.4,-.8,1.35,4.2,true,1);win(b,s*6.65,23.4,-.8,1.35,3.4,true,2);b.mat(GR,L.FINE);}
  shield(b,0,29.2,0,1.3);balus(b,-6.8,31.1,-.4,4,0,1.1);balus(b,6.8,31.1,-.4,4,0,1.1);
  // peineta central
  b.mat(GR,L.STONE);b.box(0,31,-1.9,9.4,8.4,2.2);b.box(0,39,-1.9,5.4,6,1.9);b.mat(GR,L.FINE);corn(b,0,38.8,-1.9,9.4,2.2,1.1);
  for(const x of[-4.3,-2.5,2.5,4.3])col(b,x,31.2,-.5,.38,7.6,12);for(const x of[-2.2,2.2])col(b,x,39.8,-.7,.32,5,12);niche(b,0,32,-.72,2.8,6.2,0);b.statue(0,32.4,-.2,3.8);niche(b,0,40.2,-.85,1.6,4.0);
  for(const s of[-1,1]){scroll(b,s*6.1,32.9,-1.8,1.9,1.4,s);b.ext(s*5.4,31.1,-1.8,[[-.8,0],[.8,0],[s>0?-.8:.8,5.6]],1.2);b.statue(s*3.4,39.6,-.6,2.3);b.pinnacle(s*7.9,31.1,-.9,5.6,.5);b.pinnacle(s*4.5,39.6,-1.9,4.6,.42);scroll(b,s*3.3,40.9,-1.9,1.2,1.1,s);b.statue(s*5.9,35,-1.3,2.1);}
  corn(b,0,44.9,-1.9,5.4,1.9,1);b.ext(0,45.6,-1.9,[[-3,0],[3,0],[1.8,1.3],[.8,2.6],[-.8,2.6],[-1.8,1.3]],1.6);for(const s of[-1,1]){b.pinnacle(s*2.5,45.6,-1.9,3.4,.34);scroll(b,s*1.5,46.8,-1.9,.8,1.2,s);}shell(b,0,46.3,-1.0,1.0);b.sph(0,48.9,-1.9,.62,12);b.mat(IRON,L.METAL).box(0,49.4,-1.9,.14,3,.14).box(0,51.2,-1.9,1.5,.14,.14);
  // escalinata en rombo (siglo XVII) y cripta
  const P=-5.45,st=.1817;b.mat(GR2,L.SLAB);b.box(0,P-1,2.3,18.4,1-P,6.6,true);
  for(const s of[-1,1]){
    b.box(s*0+s*1.6,P-1,7.1,3.2,1-P,3.0,true);                       // meseta alta
    for(let i=0;i<15;i++){b.box(s*(3.2+(i+.5)*.52),P-1,7.1,.52,1-P-st*(i+1),3.0,true);  // tramo alto
      b.box(s*(2.2+(i+.5)*.57),P-1,10.4,.57,1+st*(i+1),3.2,true);}               // tramo bajo
    b.box(s*12.4,P-1,8.7,3.2,1+15*st,6.6,true);
    b.mat(GR,L.FINE);b.push(s*6.6,-1.36,8.62,0,1,0,-s*.336);balus(b,0,0,0,8.4,0,1);b.pop();b.push(s*6.6,P+1.45,12.0,0,1,0,s*.309);balus(b,0,0,0,9,0,1);b.pop();b.solid(s*6.6,P,12.05,9,3.8,.2);balus(b,s*14,P+15*st,8.7,6.6,Math.PI/2);balus(b,s*12.4,P+15*st,12,3.2);b.solid(s*14,P,8.7,.3,3.9,6.8);b.solid(s*12.4,P,12,3.2,3.9,.3);balus(b,s*9.0,0,2.3,6.4,Math.PI/2);b.solid(s*9.1,-.5,2.3,.3,1.6,6.6);balus(b,s*6.1,0,5.5,5.6);b.solid(s*6.1,-.5,5.55,5.6,1.6,.2);b.pinnacle(s*14,-1.7,12,1.7,.3);b.mat(GR2,L.SLAB);}
  b.mat(GR,L.FINE);balus(b,0,0,8.6,6.4);b.solid(0,-.5,8.65,6.4,1.6,.2);b.mat(GR,L.STONE);b.archWall(0,P,8.75,6,5.2,.4,2.4,2.3);door(b,0,P,8.68,2.4,3.5);b.mat(GR,L.FINE);b.ring(0,P+2.3,9,1.2,1.7,.3);
}
function romanDoor(b,x,y,z,w,h){const r=w/2;door(b,x,y,z,w,h-r,false);b.mat(rgb(206,190,160),L.FINE);b.ext(x,y+h-r,z+.05,[[r,0],...arcPts(0,0,r).slice(1)],.35);for(let i=0;i<9;i++){const a=.25+i*.33;b.statue(x+Math.cos(a)*r*.62,y+h-r+Math.sin(a)*r*.36,z+.3,r*.5);}
  for(let k=0;k<4;k++){b.ring(x,y+h-r,z+.25+k*.28,r+k*.34,r+k*.34+.34,.3);for(const s of[-1,1])col(b,x+s*(r+.17+k*.34),y,z+.3+k*.3,.15,h-r,8);}}
function praterias(b){b.mat(rgb(188,170,136),L.STONE);b.box(0,-4,-1.5,18.6,21.5,2.2,true);b.mat(rgb(196,178,144),L.FINE);
  for(const s of[-1,1]){romanDoor(b,s*3.4,0,-.35,3.0,5.6);win(b,s*3.4,10.2,-.35,2.3,5,true);for(let k=0;k<2;k++)b.ring(s*3.4,13.9,-.1+k*.2,1.5+k*.35,1.85+k*.35,.35);for(const u of[-1,1])col(b,s*3.4+u*1.75,10.2,-.05,.16,3.6,8);}
  for(let i=0;i<17;i++)for(const y of[7.0,8.4])b.statue(-7.6+i*.95,y,-.15,1.0+hash(i,y)*.35);b.box(0,9.7,-.2,18.6,.35,.9);b.box(0,6.75,-.2,18.6,.25,.7);for(let i=0;i<22;i++)b.box(-9+i*.86,9.45,-.05,.3,.25,.8);
  corn(b,0,17.3,-1.4,18.6,2,.9);balus(b,0,18,-.8,18.6,0,1.1);for(const s of[-1,1]){b.pinnacle(s*9,18,-.8,3.4,.4);b.box(s*9,-4,-.6,1.4,21.5,1.4,true);}
  // escalinata de Praterías
  b.mat(GR2,L.SLAB);for(let i=0;i<13;i++)b.box(0,-4,-.3+2.6+i*.42-.8,19-i*0,4-i*.18,i?.42:3.6,true);}
function acibecheria(b){b.mat(GR,L.STONE);b.box(0,-3,-1.6,19,22,2.6,true);b.mat(GR,L.FINE);for(const x of[-9,-5.6,-1,1,5.6,9]){col(b,x,0,.1,.5,8.6,12);col(b,x,10,.05,.44,7.4,12);}corn(b,0,8.7,-.5,19,1.4,1.1);corn(b,0,17.5,-.5,19,1.4,1.2);
  for(const s of[-1,1]){door(b,s*3.3,0,-.25,2.8,5.4,false);b.mat(GR,L.FINE);b.ext(s*3.3,5.8,0,[[-2.1,0],[2.1,0],[0,1.2]],.5);win(b,s*3.3,11,-.25,2,4.4,false,1);b.mat(GR,L.FINE);win(b,s*7.3,11,-.25,1.3,3.6,false,2);b.mat(GR,L.FINE);niche(b,s*7.3,2,-.25,1.4,4);}
  b.ext(0,18.6,-.8,[[-5,0],[5,0],[0,2.8]],1.4);b.statue(0,21.3,-.8,3);for(const s of[-1,1]){b.statue(s*4.6,19,-.6,2.4);b.pinnacle(s*9,18.6,-.6,3.4,.4);balus(b,s*7.2,18.6,-.3,3.4);}b.mat(GR2,L.SLAB);for(let i=0;i<4;i++)b.box(0,-4,1.2+i*.4,18-i*.2,4-i*.17,i?.4:1.4,true);}
function berenguela(b){const g=rgb(186,169,138),w=11.4;b.mat(g,L.STONE);b.box(0,-6,0,w,37,w,true);b.mat(g,L.FINE);for(let i=0;i<4;i++){b.push(0,0,0,i*Math.PI/2);for(const x of[-w/2+.7,-1.9,1.9,w/2-.7])b.box(x,-6,w/2+.1,1.2,35.6,.5);win(b,0,20,w/2+.05,1.2,3,true);b.mat(g,L.FINE);b.pop();}
  corn(b,0,30,0,w,w,1.5);balsq(b,31,w+.4,1.2);for(const i of[-1,1])for(const j of[-1,1])b.pinnacle(i*w/2,32,j*w/2,4.6,.5);
  // cuerpo de campanas y reloj
  const w2=8;b.mat(rgb(28,26,24),L.PLAIN).box(0,31,0,w2-1.8,13,w2-1.8);b.mat(g,L.STONE);b.box(0,31,0,w2,1.2,w2);for(let i=0;i<4;i++){b.push(0,32,0,i*Math.PI/2);b.mat(g,L.STONE);for(const s of[-1,1])b.archWall(s*1.75,0,w2/2-.45,3.0,8.4,.9,1.5,5.6);b.box(-w2/2+.35,0,w2/2-.35,.9,8.4,.9).box(0,0,w2/2-.45,.7,8.4,.9);b.box(0,8.3,w2/2-.6,w2,4.2,1.2);b.mat(g,L.FINE);for(const x of[-w2/2+.35,0,w2/2-.35])pil(b,x,0,w2/2+.05,.6,8.4,.3);corn(b,0,8.2,w2/2-.5,w2-.4,1,.5);
    // esfera del reloj (una sola aguja, como el original)
    b.ring(0,10.55,w2/2+.1,1.45,1.8,.35,0,0,Math.PI*2,28);b.mat(rgb(236,232,218),L.PLAIN);b.push(0,10.55,w2/2+.08,0,1,Math.PI/2).cyl(0,0,0,1.45,1.45,.12,28).pop();b.mat(IRON,L.PLAIN);for(let k=0;k<12;k++){const a=k*Math.PI/6;b.push(Math.sin(a)*1.2,10.55+Math.cos(a)*1.2,w2/2+.22,0,1,0,-a).box(0,-.12,0,.07,.25,.03).pop();}b.push(0,10.55,w2/2+.24,0,1,0,-2.2).box(0,-.2,0,.1,1.2,.03).pop();b.pop();}
  b.mat(g,L.FINE);corn(b,0,44.3,0,w2,w2,1.2);balsq(b,45.2,w2+.2,1);for(const i of[-1,1])for(const j of[-1,1]){b.pinnacle(i*w2/2,46.2,j*w2/2,4.6,.42);}
  b.mat(rgb(28,26,24),L.PLAIN).cyl(0,45,0,2,2,8,8);b.mat(g,L.FINE);for(let i=0;i<8;i++){const a=i*Math.PI/4+Math.PI/8;b.push(0,45,0,a);b.box(0,0,2.7,.75,7.6,.75);col(b,0,.4,3.15,.24,7,8);b.pop();b.push(0,45,0,a+Math.PI/8);b.archWall(0,0,2.55,1.6,7.6,.4,1.1,5.2);b.pop();}
  corn(b,0,52.6,0,5.2,5.2,.9);for(let i=0;i<8;i++){const a=i*Math.PI/4+Math.PI/8;b.pinnacle(Math.sin(a)*3,53.4,Math.cos(a)*3,2.8,.26);}b.lathe(0,53.2,0,[[2.75,0],[2.8,.8],[2.5,2.2],[1.8,3.6],[1.1,4.3],[.95,4.5]],8);b.mat(rgb(28,26,24),L.PLAIN).cyl(0,57.5,0,.55,.55,2.6,8);b.mat(g,L.FINE);for(let i=0;i<8;i++){const a=i*Math.PI/4;b.box(Math.sin(a)*.85,57.5,Math.cos(a)*.85,.22,2.6,.22);}b.lathe(0,60,0,[[1.2,0],[1.2,.25],[.9,.9],[.4,1.6],[.25,2],[.4,2.5],[.38,3],[.05,3.4]],10);b.mat(IRON,L.METAL).box(0,63.3,0,.12,3.4,.12).box(0,65.2,0,1.3,.12,.12);}
function cimborrio(b){b.mat(GR,L.STONE);b.cyl(0,22,0,7.3,7.3,11.5,8);b.mat(GR,L.FINE);for(let i=0;i<8;i++){const a=i*Math.PI/4;b.push(0,24,0,a+Math.PI/8);b.box(0,0,7.1,.95,9.6,.95);b.pinnacle(0,10.2,7.1,3.6,.4);b.pop();b.push(0,0,0,a);win(b,0,26.4,6.78,1.7,4.4,true,0);b.mat(GR,L.FINE);balus(b,0,34.1,6.9,5.2,0,.9);b.pop();}b.cyl(0,33.2,0,7.7,7.9,.8,8);
  b.mat(rgb(176,160,132),L.FINE);b.lathe(0,33.9,0,[[6.7,0],[6.6,1.6],[5.7,3.9],[4.0,5.8],[2.2,6.9],[1.8,7]],8);for(let i=0;i<8;i++){const a=i*Math.PI/4+Math.PI/8;for(let k=0;k<5;k++){const p=[[6.75,0],[6.65,1.6],[5.75,3.9],[4.05,5.8],[2.25,6.9]],q=[p[k],(p[k+1]||[1.8,7])];b.push(0,33.9,0,a);const dz=q[1][0]-q[0][0],dy=q[1][1]-q[0][1];b.push(0,q[0][1],q[0][0],0,1,Math.atan2(dz,dy)).box(0,0,0,.34,Math.hypot(dz,dy),.3).pop();b.pop();}}
  b.mat(GR,L.FINE);b.cyl(0,40.7,0,2,2,.6,8);b.mat(rgb(28,26,24),L.PLAIN).cyl(0,41,0,1,1,4,8);b.mat(GR,L.FINE);for(let i=0;i<8;i++){const a=i*Math.PI/4;b.box(Math.sin(a)*1.45,41,Math.cos(a)*1.45,.34,4,.34);}b.cyl(0,45,0,1.9,1.9,.4,8);b.lathe(0,45.3,0,[[1.7,0],[1.4,1],[.7,1.9],[.35,2.3],[.45,2.8],[.05,3.4]],10);b.mat(IRON,L.METAL).box(0,48.6,0,.12,2.6,.12).box(0,50,0,1.1,.12,.12);}
function portaSanta(b){b.mat(GR,L.STONE);b.box(0,-3,-1.4,12,8.6,2.6,true);b.mat(GR,L.FINE);corn(b,0,5.4,-1.4,12,2.6,.9);b.mat(IRON,L.METAL);b.box(0,0,.02,2.3,3.7,.1);b.mat(GR,L.FINE);b.box(-1.4,0,.1,.5,3.9,.5).box(1.4,0,.1,.5,3.9,.5).box(0,3.8,.1,3.6,.5,.6);for(const s of[-1,1])for(let i=0;i<3;i++)for(let j=0;j<4;j++){const x=s*(2.35+i*1.15),y=.2+j*1.25;b.mat(GR.map(v=>v*.5),L.FINE).box(x,y,-.06,.85,1.1,.1).mat(GR,L.FINE);b.statue(x,y,.12,1.02);}for(let i=-1;i<=1;i++){b.box(i*2,6.2,-.8,.9,.4,.9);b.statue(i*2,6.6,-.8,i?1.7:2.2);}for(const s of[-1,1]){b.pinnacle(s*5.6,6.2,-1,2.6,.32);balus(b,s*4,6.2,-.6,2.6,0,.9);}}
function cathedral(b){const C=CATH;b.push(C.x,C.y,C.z,C.ry);
  const u0=-66.2;b.push(u0,0,0,-Math.PI/2);obradoiro(b);for(const s of[-1,1]){b.push(s*13.5,0,-4.2);tower(b,s);b.pop();
     // cuerpos bajos bajo las torres y contrafuertes
     b.mat(GR,L.STONE);b.box(s*13.6,-7,1.9,8.2,16.6,3.6,true);b.mat(GR,L.FINE);corn(b,s*13.6,9.5,1.9,8.2,3.6,1);balus(b,s*13.6,10.2,3.4,8,0,1);for(const u of[-1,1]){b.pinnacle(s*13.6+u*3.8,10.2,3.2,3.4,.36);pil(b,s*13.6+u*3.5,-4.4,3.75,.8,13.6,.3);}win(b,s*13.6,1,3.75,1.5,3.6,false,1);b.mat(GR,L.FINE);}
  b.pop();
  b.mat(GR,L.STONE);b.box(-59,-4,0,8,34,17.6,true);b.mat(ROOF,L.TILE);b.push(-55,30,0,Math.PI/2);b.gable(0,0,0,18.4,4.2,17);b.pop();
  cimborrio(b);
  b.push(-.6,0,39.2,0);praterias(b);b.pop();b.push(-.4,0,-33.6,Math.PI);acibecheria(b);b.pop();b.push(8.5,0,37.6);berenguela(b);b.pop();
  // Torre do Tesouro (pirámide escalonada) y Torre da Vela en el claustro
  b.push(-14.3,0,66.6);b.mat(GR,L.STONE);b.box(0,-7,0,7.6,25.4,7.6,true);b.mat(GR,L.FINE);corn(b,0,18.3,0,7.6,7.6,1);balsq(b,19,7.6,1);b.mat(GR,L.STONE);for(let i=0;i<9;i++)b.box(0,19+i*.74,0,6-i*.62,.75,6-i*.62);b.pinnacle(0,25.6,0,2,.3);b.pop();
  // crestería de cubiertas
  b.mat(GR,L.FINE);for(let i=0;i<17;i++)for(const s of[-1,1]){const u=-52+i*2.65;if(u<-9)b.pinnacle(u,24,s*9.4,2.2,.26);}for(const s of[-1,1])balus(b,-31,24,s*9.4,43,0,.9);
  b.push(35.4,.9,8.4,Math.PI/2);portaSanta(b);b.pop();
  b.pop();}
// ================= OTROS =================
export const face=(b,x0,y0,x1,y1,y,f)=>{const l=Math.hypot(x1-x0,y1-y0),nx=(y1-y0)/l,ny=-(x1-x0)/l;b.push((x0+x1)/2,y,-(y0+y1)/2,Math.atan2(nx,-ny));f(l);b.pop();};  // a→b con el exterior a la derecha
// Pazo de Bendaña (Praza do Toural): portal, escudo y Atlas con la bola del mundo sobre la cornisa
function bendana(b){face(b,-38.17,-324,-9.24,-331.5,0,()=>{b.push(.3,254.55,0);const A=rgb(166,156,132),P=rgb(84,98,128);b.mat(A,L.FINE);for(const s of[-1,1]){b.box(s*1.3,-.6,.14,.42,3.7,.3).box(s*1.72,-.6,.08,.3,2.2,.2);scroll(b,s*1.85,.35,.2,.34,.3);b.push(s*1.05,3.25,.2,0,1,0,s*.5).box(0,0,0,.9,.22,.34).pop();scroll(b,s*.78,4.35,.24,.3,.3);}b.box(0,2.95,.16,2.9,.24,.36);
  b.mat(rgb(58,56,52),L.PLAIN).box(0,-.6,.04,2.2,3.6,.06);b.mat(P,L.DWOOD);for(const s of[-1,1]){b.box(s*.53,-.1,.1,1.02,3.05,.08);b.mat(rgb(70,82,110),L.DWOOD);for(const[y,h]of[[.1,.75],[1.05,.95],[2.2,.6]])b.box(s*.53,y,.15,.74,h,.05);b.mat(P,L.DWOOD);}
  b.mat(A,L.FINE).ring(0,3.35,.2,.72,1.02,.36,0,.15,Math.PI-.15,16);b.push(0,4.55,.26).sph(0,0,0,.34,10,1.15).pop();b.box(0,4.95,.24,1.3,.16,.4);
  // escudo entre los balcones centrales, rompiendo la cornisa
  b.push(0,9.6,.2);for(const s of[-1,1]){scroll(b,s*1.05,.5,0,.42,.35);scroll(b,s*1.15,1.9,0,.46,.35);b.box(s*.95,.4,-.05,.3,1.9,.3);}b.mat(rgb(150,140,116),L.FINE);shield(b,0,1.3,.1,1.5);b.mat(A,L.FINE).ring(0,2.35,0,1.0,1.32,.5,0,0,Math.PI,18);b.box(0,3.3,-.15,1.7,.5,.9).box(0,3.8,-.15,1.2,.35,.8);b.pop();
  // Atlas
  b.push(0,13.75,.05);b.mat(rgb(140,132,112),L.FINE);const e=(x,y,z,a,c,d)=>b.push(x,y,z,0,[a,c,d]).sph(0,0,0,1,9).pop();e(0,.75,0,.26,.36,.2);e(0,.42,0,.22,.2,.2);for(const s of[-1,1]){b.push(s*.13,.34,.1,0,1,1.1,s*.2).cyl(0,-.36,0,.09,.11,.42,7).pop();b.push(s*.2,0,.26,0,1,-.35).cyl(0,0,0,.07,.09,.42,7).pop();b.push(s*.27,.98,0,0,1,0,-s*.5).cyl(0,0,0,.065,.07,.4,7).pop();b.push(s*.42,1.3,0,0,1,0,s*.65).cyl(0,0,0,.055,.06,.36,7).pop();}e(0,1.22,.06,.13,.16,.14);b.sph(0,1.78,0,.42,14);b.pop();b.pop();});}
function raxoi(b){face(b,-117.47,-66.04,-128.86,17.48,0,l=>{const y=252.3;b.push(0,y,0);
   // soportal de arcos en planta baja
   const n=17,w=l/n;b.mat(rgb(34,31,28),L.PLAIN).box(0,-.5,.75,l,6.2,.1);b.mat(GR,L.STONE);for(let i=0;i<n;i++)b.archWall(-l/2+(i+.5)*w,-.5,1.35,w,6.6,1.1,w-1.5,4.1);b.solid(0,-.5,1.2,l,6.6,1.4);b.mat(GR,L.FINE);for(let i=0;i<n;i++)b.ring(-l/2+(i+.5)*w,3.6,1.92,(w-1.5)/2,(w-1.5)/2+.3,.14);for(let i=0;i<=n;i++)pil(b,-l/2+i*w,-.3,1.95,.75,6.2,.22);corn(b,0,6,.8,l,2.1,.9);
   // cuerpo principal: balcones en la planta noble y ventanas arriba
   b.mat(GR,L.STONE);b.box(0,6.6,.2,l,10,1.2);for(let i=0;i<n;i++){const x=-l/2+(i+.5)*w;if(Math.abs(x)<9)continue;win(b,x,7.5,.82,1.5,3.5,true,i%2?1:2);win(b,x,13.2,.82,1.4,2.1,false);b.mat(GR,L.FINE);}b.mat(GR,L.FINE);b.box(0,12.3,.86,l,.22,.16);
   for(let i=0;i<=n;i++)pil(b,-l/2+i*w,7,.95,.6,9.4,.3);corn(b,0,16.6,.1,l,1.6,1.2);balus(b,0,17.5,.5,l,0,1.2);for(let i=0;i<=n;i+=2)b.pinnacle(-l/2+i*w,18.6,.5,1.5,.28);
   b.mat(GR,L.STONE);b.box(0,7,.6,17,10,1.4);b.mat(GR,L.FINE);for(const x of[-5.9,-3,0,3,5.9]){win(b,x,8,1.32,1.4,3,false,1);b.mat(GR,L.FINE);win(b,x,12.8,1.32,1.3,2,false);b.mat(GR,L.FINE);}for(const x of[-7.6,-4.5,-1.5,1.5,4.5,7.6])col(b,x,7,1.95,.46,9.6,14);corn(b,0,16.6,1,17.6,2.6,1.4);b.mat(GR,L.STONE);b.ext(0,17.5,1.2,[[-9,0],[9,0],[0,4.4]],2.2);b.mat(rgb(208,192,162),L.FINE);b.ext(0,17.8,2.3,[[-7.2,0],[7.2,0],[0,3.5]],.2);for(let i=0;i<13;i++)b.statue(-5.4+i*.9,17.9,2.5,2.5-Math.abs(i-6)*.3);
   // Santiago Matamoros
   b.mat(GR,L.FINE);b.box(0,21.4,1,3,1.2,1.4);b.push(0,22.6,1);b.push(0,1.35,0,0,[2.1,1,.8]).sph(0,0,0,.62,10).pop();for(const x of[-.9,.8])for(const s of[-.25,.25])b.cyl(x,0,s,.09,.14,1.1,6);b.push(1.2,1.6,0,0,1,0,-.7).cyl(0,0,0,.3,.2,1.1,8).pop();b.push(1.9,2.4,0,0,[1.5,.8,.7]).sph(0,0,0,.27,8).pop();b.statue(0,1.5,0,1.9);b.push(.4,2.9,.2,0,1,0,-.9).box(0,0,0,.06,1.2,.03).pop();b.pop();
   for(const s of[-1,1]){b.mat(GR,L.STONE);b.ext(s*l*.4,17.5,.6,[[-3.6,0],[3.6,0],...arcPts(0,.4,3.4)],1);b.mat(GR,L.FINE);b.ring(s*l*.4,17.9,.8,3.4,3.9,1.4);shield(b,s*l*.4,19.2,1.3,1.8);}b.pop();});}
function hostal(b){face(b,-137.82,40.16,-67.84,47.94,0,l=>{const y=252.3;b.push(0,y,0);b.mat(GR,L.STONE);b.box(0,-.6,.5,10.4,17,1.2,true);const g=rgb(206,189,158);b.mat(g,L.FINE);
   door(b,0,0,1.15,3.4,5);b.mat(g,L.FINE);for(let k=0;k<3;k++)b.ring(0,3.3,1.2+k*.1,1.7+k*.35,2.05+k*.35,.3);for(const s of[-1,1]){for(let i=0;i<2;i++)for(let j=0;j<3;j++)niche(b,s*(3.05+i*1.35),.6+j*3.3,1.15,.8,2.3);pil(b,s*4.9,0,1.2,.6,15.4,.4);pil(b,s*2.35,0,1.2,.45,11,.4);}
   for(let i=0;i<11;i++)niche(b,-4.1+i*.82,6.6,1.25,.55,1.6);corn(b,0,8.7,.8,10.4,.9,.7);win(b,0,9.8,1.15,1.8,3,true,2);b.mat(g,L.FINE);shield(b,-3.2,12.2,1.3,1.7);shield(b,3.2,12.2,1.3,1.7);corn(b,0,16.2,.6,10.4,1.4,.9);for(let i=-4;i<=4;i++)b.pinnacle(i*1.2,16.9,.8,2.2,.2);
   b.mat(GR,L.FINE);for(const s of[-1,1]){const w=l/2-6;b.box(s*(5.4+w/2),4.6,.75,w,.35,1.5);for(let i=0;i<w/1.5;i++)b.box(s*(5.9+i*1.5),4,.55,.3,.6,1.0);b.mat(IRON,L.PLAIN);b.box(s*(5.4+w/2),5.95,1.42,w,.06,.06);for(let i=0;i<w/.2;i++)b.box(s*(5.4+i*.2),4.95,1.42,.022,1,.022);b.mat(GR,L.FINE);}
   for(let i=0;i<9;i++)b.cyl(-l/2+4+i*(l-8)/8,-.6,7.5,.22,.2,1.5,8);b.mat(IRON,L.METAL);for(let i=0;i<8;i++)b.box(-l/2+4+(i+.5)*(l-8)/8,.62,7.5,(l-8)/8,.05,.05);corn(b.mat(GR,L.FINE),0,13,0,l,.6,.8);b.pop();});}
function sanXerome(b){b.push(-75.2,252.3,61.2,Math.atan2(-.23,-.97));b.mat(rgb(200,183,150),L.STONE);b.box(0,-.6,.3,6.4,8.6,.8,true);romanDoor(b,0,0,.75,2.4,4.6);b.mat(GR,L.FINE);corn(b,0,7.9,.3,6.4,.8,.8);b.pop();}
// lienzos del claustro (galería alta plateresca) y de la Quintana
function wallDress(b,x0,y0,x1,y1,g,top,mode){face(b,x0,y0,x1,y1,0,l=>{b.push(0,g,0);const h=top-g;b.mat(GR,L.FINE);
   if(mode==='cl'){const n=Math.round(l/2.7),w=l/n;b.mat(rgb(40,36,32),L.PLAIN).box(0,h-4.6,.06,l,4.2,.1);b.mat(GR,L.STONE);for(let i=0;i<n;i++)b.archWall(-l/2+(i+.5)*w,h-4.7,.45,w,4.4,.7,w-.8,2.6);b.mat(GR,L.FINE);corn(b,0,h-5.5,.3,l,.9,.9);corn(b,0,h-.3,.3,l,.9,.9);for(let i=0;i<=n;i++){col(b,-l/2+i*w,h-4.6,.9,.16,4,8);if(i%2===0)b.pinnacle(-l/2+i*w,h+.3,.5,2.4,.26);}balus(b,0,h+.3,.5,l,0,.9);
     const m=Math.round(l/6);for(let i=0;i<m;i++){const x=-l/2+(i+.5)*l/m;win(b,x,h-10.5,.08,1.5,2.8,false,1);b.mat(GR,L.FINE);b.ring(x,h-12.6,.12,.5,.72,.2,0,0,6.283,16);pil(b,x-l/m/2,0,.12,.8,h-5.6,.35);}corn(b,0,5.2,.1,l,.4,.7);}
   else{const m=Math.round(l/5.5);for(let i=0;i<=m;i++){pil(b,-l/2+i*l/m,-.4,.15,.9,h,.4);b.pinnacle(-l/2+i*l/m,h+.6,0,3,.4);}corn(b,0,h-.4,0,l,.8,1);balus(b,0,h+.4,.1,l,0,1.1);for(let i=0;i<m;i++){win(b,-l/2+(i+.5)*l/m,h-7,.08,1.3,2.8,false,2);b.mat(GR,L.FINE);}}b.pop();});}
function pinario(b){ // iglesia y fachada monacal
  const f=D.b.filter(q=>q.n&&/Pinario/.test(q.n));
  b.push(26,hz(26,-79)+.1,-79.5,-.10);b.mat(GR,L.STONE);b.box(0,-.6,.2,15,20,1.2,true);b.mat(GR,L.FINE);for(const s of[-1,1]){col(b,s*2.9,0,1.3,.55,8.4);col(b,s*4.6,0,1.3,.55,8.4);col(b,s*2.9,9.8,1.2,.45,6.6);pil(b,s*6.6,0,.9,.9,18,.4);win(b,s*5.2,11,.85,1.4,3,false,1);b.mat(GR,L.FINE);}corn(b,0,8.6,.8,11,1.6,1);door(b,0,0,.85,3,5.6);b.mat(GR,L.FINE);niche(b,0,10.2,.9,2,5);corn(b,0,16.6,.6,15,1.4,1.1);shield(b,0,18.7,1,2.4);b.mat(GR,L.STONE);b.ext(0,17.6,.4,[[-6,0],[6,0],[4,2.6],[1.6,5],[-1.6,5],[-4,2.6]],1);b.mat(GR,L.FINE);b.statue(0,22.6,.4,2.8);for(const s of[-1,1])b.pinnacle(s*6.6,17.6,.5,3.8,.45);b.pop();}
function abastos(b){ // naves del mercado con torre
  b.push(276,hz(276,70),70,-.243);b.mat(GR,L.STONE);b.box(0,-1,0,5,15,5,true);b.mat(GR,L.FINE);for(let i=0;i<4;i++){b.push(0,0,0,i*Math.PI/2);for(const x of[-1.1,0,1.1])win(b,x,9.4,2.45,.7,2.6);b.mat(GR,L.FINE);b.pop();}corn(b,0,13.8,0,5,5,.7);b.mat(ROOF,L.TILE).pyr(0,14.6,0,6.2,2.4);b.pop();}
function gaias(b){ // cubiertas onduladas de cuarcita de la Cidade da Cultura
  const sh=(x0,y0,x1,y1,w,h0,h1)=>{const l=Math.hypot(x1-x0,y1-y0),n=30,m=14,ux=(x1-x0)/l,uy=(y1-y0)/l;const gb=Math.min(hz(x0,-y0),hz(x1,-y1),hz((x0+x1)/2,-(y0+y1)/2));const P=(i,j)=>{const t=i/n,s=j/m*2-1;const x=x0+(x1-x0)*t-uy*s*w/2,y=y0+(y1-y0)*t+ux*s*w/2;const e=Math.sin(Math.PI*Math.min(1,Math.max(0,t)))**.55;return[x,gb+2+(h0+(h1-h0)*t)*(.35+.65*e)*(1-.35*s*s)+Math.sin(t*9+s*2)*1.0,-y];};
    b.mat(rgb(176,158,138),L.FLAG);for(let i=0;i<n;i++)for(let j=0;j<m;j++)b.quad(P(i,j),P(i+1,j),P(i+1,j+1),P(i,j+1));
    for(const j of[0,m])for(let i=0;i<n;i++){const A=P(i,j),B=P(i+1,j),a=[A[0],gb-3,A[2]],c=[B[0],gb-3,B[2]];b.mat(i%5===4?rgb(186,170,150):rgb(48,60,70),i%5===4?L.FLAG:L.GLASS);j?b.quad(B,A,a,c):b.quad(A,B,c,a);if(i%2===0){b.mat(rgb(190,190,186),L.METAL);b.box(A[0],gb-3,A[2],.25,A[1]-gb+3,.25);}}
    for(const i of[0,n])for(let j=0;j<m;j++){const A=P(i,j),B=P(i,j+1),a=[A[0],gb-3,A[2]],c=[B[0],gb-3,B[2]];b.mat(rgb(180,164,144),L.FLAG);i?b.quad(A,B,c,a):b.quad(B,A,a,c);}};
  sh(1238,-1108,1408,-1018,46,20,34);sh(1440,-1030,1562,-1064,34,14,20);sh(1412,-1196,1572,-1193,62,16,24);sh(1360,-1268,1608,-1229,50,20,10);
  b.mat(rgb(120,140,136),L.GLASS);for(const [x,y,h] of[[1392,-1122,25],[1412,-1108,25]]){const g=hz(x,-y);b.box(x,g-1,-y,9,h,9,true);b.mat(rgb(150,142,128),L.FLAG);}}
function steps(b){for(const r of D.roads){if(!(r[5]&16)||r[5]&4)continue;const p=r[4],w0=Math.max(1.4,r[1]);for(let i=0;i<p.length-2;i+=2){let ax=p[i],ay=p[i+1],bx=p[i+2],by=p[i+3];const l=Math.hypot(bx-ax,by-ay);if(l<.5)continue;let w=w0;if(covered((ax+bx)/2,-(ay+by)/2))for(const q of D.pas)if(q.q.some(k=>Math.hypot(k[0]-(ax+bx)/2,k[1]-(ay+by)/2)<1.8))w=q.w;let za=hz(ax,-ay),zb=hz(bx,-by);if(zb<za){[ax,ay,bx,by,za,zb]=[bx,by,ax,ay,zb,za];}const n=Math.max(1,Math.round(l/.36)),dx=(bx-ax)/l,dy=(by-ay)/l,px=-dy*w/2,py=dx*w/2;b.mat(r[5]&1?rgb(176,164,142):rgb(170,166,156),L.FINE);
    for(let k=0;k<n;k++){const t0=k/n*l,t1=(k+1)/n*l,x0=ax+dx*t0,y0=ay+dy*t0,x1=ax+dx*t1,y1=ay+dy*t1;const h=Math.max(hz(x1,-y1),za+(zb-za)*(k+1)/n)+.03,g=Math.min(hz(x0,-y0),za+(zb-za)*k/n)-.1;const q=(x,y,s,z)=>[x+px*s,z,-(y+py*s)];b.quad(q(x0,y0,-1,h),q(x1,y1,-1,h),q(x1,y1,1,h),q(x0,y0,1,h));b.quad(q(x0,y0,1,g),q(x0,y0,-1,g),q(x0,y0,-1,h),q(x0,y0,1,h));b.quad(q(x0,y0,-1,g),q(x1,y1,-1,g),q(x1,y1,-1,h),q(x0,y0,-1,h));b.quad(q(x1,y1,1,g),q(x0,y0,1,g),q(x0,y0,1,h),q(x1,y1,1,h));}}}}
export function buildLandmarks(scene,um){
  const solids=[];const go=f=>{const b=new Builder();f(b);const m=b.build(um);m.matrixAutoUpdate=false;scene.add(m);solids.push(...b.solids);};
  go(cathedral);go(b=>{raxoi(b);hostal(b);sanXerome(b);pinario(b);wallDress(b,-49.31,-40.26,-45.54,-71,252.3,273.4,'cl');wallDress(b,-32.69,-82.51,10.63,-77.39,253.6,273.4,'cl');wallDress(b,16.53,-70.61,12.18,-38.98,255.3,273.4,'cl');wallDress(b,55.17,-14.8,48.88,32.72,258.6,274.4,'q');});go(b=>{abastos(b);bendana(b);});go(gaias);go(steps);lugares(scene,go);
  const C=CATH,c=Math.cos(C.ry),s=Math.sin(C.ry),w=(u,z)=>[C.x+u*c+z*s,C.z-u*s+z*c];const doors=[];const dd=(u,z,y,r,n,at)=>{const p=w(u,z);doors.push({x:p[0],z:p[1],y,r,k:'cathedral',n:'la Catedral',at,nx:0,nz:1});};
  dd(-68,0,C.y,3.6,'',0);dd(-.6,41,C.y,4.5,'',1);dd(-.4,-36,C.y,5,'',2);dd(38,8.4,C.y+.9,3,'',3);
  return{solids,doors};
}
