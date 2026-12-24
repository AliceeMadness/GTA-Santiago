// Gente: personajes con esqueleto instanciados en la GPU, clips procedurales y vida de calle
import * as THREE from 'three';
import {G,hash} from './core.js';
import * as W from './world.js';
import {tables} from './nature.js';
const {sin,cos,PI,max,min,abs,floor,hypot,atan2,random}=Math,TAU=PI*2,DG=PI/180;
const PARENT=[-1,0,1,2,3, 2,5,6,7, 2,9,10,11, 0,13,14,15, 0,17,18,19],NBN=21;
const B={root:0,spine:1,chest:2,neck:3,head:4,claL:5,armL:6,forL:7,hanL:8,claR:9,armR:10,forR:11,hanR:12,thiL:13,shiL:14,fooL:15,toeL:16,thiR:17,shiR:18,fooR:19,toeR:20},BN=Object.keys(B);
export const PACK=1,HAT=2,STAFF=4,PHONE=8,CUP=16,UMB=32;
// ================= CLIPS =================
const crv=k=>{ // curva periódica suave por puntos clave (en grados)
  const n=k.length-1;return t=>{t-=floor(t);let i=0;while(i<n-1&&k[i+1][0]<=t)i++;const at=j=>{const q=((j%n)+n)%n;return[k[q][0]+floor(j/n),k[q][1]];};const a=at(i-1),b=at(i),c=at(i+1),d=at(i+2),h=c[0]-b[0],u=(t-b[0])/h,m0=(c[1]-a[1])/(c[0]-a[0])*h,m1=(d[1]-b[1])/(d[0]-b[0])*h,u2=u*u,u3=u2*u;return((2*u3-3*u2+1)*b[1]+(u3-2*u2+u)*m0+(-2*u3+3*u2)*c[1]+(u3-u2)*m1)*DG;};};
const HIP=crv([[0,27],[.1,22],[.3,4],[.5,-13],[.6,-5],[.75,20],[.88,30],[1,27]]),KNEE=crv([[0,3],[.13,16],[.28,9],[.42,5],[.52,16],[.62,42],[.73,60],[.86,30],[.95,5],[1,3]]),ANK=crv([[0,1],[.07,-6],[.2,2],[.43,10],[.53,1],[.62,-17],[.73,-6],[.86,1],[1,1]]),TOE=crv([[0,0],[.35,0],[.47,14],[.57,28],[.66,8],[.75,0],[1,0]]);
const RHIP=crv([[0,34],[.15,24],[.33,-10],[.45,-6],[.65,36],[.8,48],[.92,40],[1,34]]),RKNEE=crv([[0,14],[.12,36],[.32,14],[.45,48],[.62,98],[.8,60],[.93,18],[1,14]]),RANK=crv([[0,6],[.14,20],[.33,-20],[.5,-8],[.75,0],[1,6]]);
const stand=(d,P,sw=0)=>{P.thiL=[-.02+sw*.3,.1,.03+sw*.45];P.thiR=[-.02-sw*.3,-.1,-.03+sw*.45];P.shiL=[.05+max(0,-sw)*2.2,0,0];P.shiR=[.05+max(0,sw)*2.2,0,0];P.fooL=[-.03-max(0,-sw)*1.6,0,-sw*.5];P.fooR=[-.03-max(0,sw)*1.6,0,-sw*.5];P.root=[0,0,-sw*.5];P.spine=[.01,0,sw*.6];P.dx=sw*.1;};
const arms=(P,s=0)=>{P.armL=[.03+s*.03,0,.1];P.armR=[.03-s*.03,0,-.1];P.forL=[-.24,-.2,-.05];P.forR=[-.24,.2,.05];P.hanL=[-.05,0,0];P.hanR=[-.05,0,0];};
const walkP=(t,P,amp=1,arm=1,lean=.03)=>{for(const [s,o,g] of[['L',0,1],['R',.5,-1]]){const u=t+o;P['thi'+s]=[-HIP(u)*amp,g*.07,g*.02];P['shi'+s]=[KNEE(u)*(.35+.65*amp),0,0];P['foo'+s]=[-ANK(u)*amp-((HIP(u)*amp-KNEE(u)*(.35+.65*amp))-(HIP(u)-KNEE(u))*amp)*.6,0,-g*.02];P['toe'+s]=[-TOE(u)*amp,0,0];const a=-cos(TAU*u);P['arm'+s]=[-(a*19*amp*arm-2)*DG,0,g*.12];P['for'+s]=[-(14+9*(a*.5+.5)*arm)*DG,-g*.18,-g*.05];P['han'+s]=[-.06,0,0];}
  const c=cos(TAU*t);P.root=[lean,-c*.085*amp,sin(TAU*t)*.035*amp];P.spine=[lean,c*.07*amp,-sin(TAU*t)*.03*amp];P.chest=[0,c*.075*amp,0];P.neck=[-lean,-c*.03,0];P.head=[-lean,-c*.03,0];P.dx=sin(TAU*t)*.016;};
const sit=(d,P,seat,feet=0,tilt=.1)=>{P.hy=seat+.085*d.k;const L=d.thigh,S=d.shin+d.ank;let c=max(-.45,min(.6,(P.hy-S*cos(tilt))/L));const f=Math.acos(c);for(const [s,g] of[['L',1],['R',-1]]){const kx=feet*(s==='L'?1:-.6);P['thi'+s]=[-f,g*.09,0];P['shi'+s]=[f+tilt-kx*.35,0,0];P['foo'+s]=[-tilt+kx*.35,0,0];}P.root=[-.06,0,0];P.spine=[.05,0,0];P.chest=[.04,0,0];P.neck=[-.02,0,0];P.head=[-.03,0,0];};
const s1=(t,k=1,p=0)=>sin(TAU*(k*t+p)),bump=(t,a,b)=>{const u=(t-a)/(b-a);return u<=0||u>=1?0:sin(u*PI)**.6;};
const hold=(P,flex,el,wr=0)=>{P.armR=[-flex,0,-.14];P.forR=[-el,.28,0];P.hanR=[0,0,0];P.hw=[-PI/2+wr,0,0];};      // mano al frente: el objeto queda vertical
export const CL={ // nombre: [fotogramas, segundos, pose(t,P,dims), tipo]
  walk:[32,0,(t,P)=>walkP(t,P)],walkOld:[32,0,(t,P)=>{walkP(t,P,.72,.6,.09);P.neck=[-.02,0,0];}],walkStaff:[32,0,(t,P)=>{walkP(t,P,.95,.9,.07);const a=cos(TAU*t);hold(P,.22-a*.28,1.2-a*.1,-a*.1);}],
  walkUmb:[32,0,(t,P)=>{walkP(t,P,.95,.8);hold(P,.42,1.4);P.armR[2]=-.05;P.forR[1]=.55;P.hw=[-PI/2,0,-.24];}],walkPhone:[32,0,(t,P)=>{walkP(t,P,.85,.5);hold(P,.45,1.25,.35);P.neck=[.2,0,0];P.head=[.28,0,0];}],
  jog:[32,0,(t,P)=>{for(const [s,o,g] of[['L',0,1],['R',.5,-1]]){const u=t+o;P['thi'+s]=[-RHIP(u),0,g*.02];P['shi'+s]=[RKNEE(u),0,0];P['foo'+s]=[-RANK(u),0,0];const a=-cos(TAU*u);P['arm'+s]=[-(a*38-10)*DG,0,g*.16];P['for'+s]=[-92*DG,-g*.35,0];}const c=cos(TAU*t);P.root=[.1,-c*.12,0];P.spine=[.04,c*.12,0];P.chest=[0,c*.12,0];P.neck=[-.08,-c*.06,0];P.fly=.045*max(0,sin(TAU*2*t+.6));}],
  idle:[48,7,(t,P,d)=>{stand(d,P,.05*s1(t));arms(P,s1(t));P.chest=[.02+.012*s1(t,2),0,0];P.neck=[.02,.1*s1(t,1,.2),0];P.head=[.02,.28*s1(t,1,.25),.03*s1(t,2)];}],
  hips:[48,8,(t,P,d)=>{stand(d,P,.07*s1(t,1,.1));arms(P);P.armL=[.35,0,.75];P.forL=[-1.35,.0,-1.15];P.hanL=[.2,0,.5];P.chest=[-.02+.012*s1(t,2),.06*s1(t),0];P.head=[-.05,.35*s1(t,1,.3),0];}],
  look:[48,9,(t,P,d)=>{stand(d,P,.04*s1(t));arms(P);P.chest=[-.08,.05*s1(t),0];P.neck=[-.18,.1*s1(t),0];P.head=[-.28+.08*s1(t,2),.22*s1(t),0];}],
  talk:[64,6,(t,P,d)=>{stand(d,P,.05*s1(t,1,.3));arms(P);const a=bump(t,.05,.45),b=bump(t,.4,.95);P.armR=[-.25*a-.1*b,0,-.2-.12*a];P.forR=[-.35-1.1*a-.25*s1(t,4)*a,.5+.3*s1(t,3)*a,0];P.hanR=[-.2*a,.0,.3*s1(t,4)*a];P.armL=[-.2*b,0,.2+.1*b];P.forL=[-.3-1.0*b-.2*s1(t,5)*b,-.5,0];P.chest=[.03,.06*s1(t),0];P.neck=[.03,0,0];P.head=[.05*s1(t,3),.12*s1(t,2),.05*s1(t)];}],
  listen:[64,7,(t,P,d)=>{stand(d,P,-.06*s1(t));arms(P);P.armL=[-.42,0,.05];P.armR=[-.34,0,-.05];P.forL=[-1.5,-1.0,-.35];P.forR=[-1.42,1.05,.35];P.chest=[.03+.01*s1(t,2),.03*s1(t),0];const n=bump(t,.2,.4)+bump(t,.7,.85);P.head=[.05+.09*n*s1(t,9),.08*s1(t),.04];}],
  photo:[48,6,(t,P,d)=>{stand(d,P,.02*s1(t));arms(P);P.armR=[-1.05,0,.12];P.forR=[-.95,.5,0];P.hanR=[.45,0,0];P.armL=[-1.05,0,-.12];P.forL=[-.95,-.62,0];P.hanL=[.35,0,0];P.chest=[-.05,.02*s1(t),0];P.neck=[-.04,0,0];P.head=[-.02,0,.02];}],
  phone:[48,7,(t,P,d)=>{stand(d,P,.05*s1(t));arms(P);hold(P,.42+.01*s1(t,3),1.3,.35);P.neck=[.22,0,0];P.head=[.32+.03*s1(t,2),.04*s1(t),0];}],
  umb:[48,7,(t,P,d)=>{stand(d,P,.04*s1(t));arms(P);hold(P,.42,1.4);P.forR[1]=.55;P.hw=[-PI/2,0,-.24];P.head=[.02,.25*s1(t,1,.2),0];}],
  staff:[48,8,(t,P,d)=>{stand(d,P,.05*s1(t));arms(P);hold(P,.3,1.15);P.head=[-.05,.3*s1(t),0];}],
  sit:[48,8,(t,P,d)=>{sit(d,P,d.seat,.6);P.armL=[-.42,0,.1];P.armR=[-.42,0,-.1];P.forL=[-.75,-.35,0];P.forR=[-.75,.35,0];P.chest=[.05+.012*s1(t,2),0,0];P.head=[-.02,.35*s1(t,1,.1),0];}],
  sitTalk:[64,6,(t,P,d)=>{sit(d,P,d.seat,-.4);const a=bump(t,.1,.55),b=bump(t,.5,.95);P.armL=[-.45,0,.12+.08*b];P.forL=[-.8-.55*b-.15*s1(t,4)*b,-.4,0];P.armR=[-.45-.1*a,0,-.12-.1*a];P.forR=[-.85-.6*a-.2*s1(t,5)*a,.4,0];P.chest=[.07,.08*s1(t),0];P.head=[.05*s1(t,3),.2*s1(t,1,.2),.04*s1(t,2)];}],
  sitDrink:[96,11,(t,P,d)=>{sit(d,P,d.seat,0);const a=bump(t,.35,.62);P.armL=[-.45,0,.1];P.forL=[-.85,-.35,0];P.armR=[-.5-.32*a,0,-.12-.1*a];P.forR=[-1.05-1.05*a,.38+.25*a,0];P.hanR=[-(PI/2-1.55)+.55*a,0,0];P.chest=[.08-.06*a,0,0];P.head=[.03-.14*a,.25*s1(t,1,.6)*(1-a),0];}],
  sitPhone:[48,8,(t,P,d)=>{sit(d,P,d.seat,.3);P.armL=[-.4,0,.1];P.forL=[-.9,-.4,0];hold(P,.42,1.25,.35);P.chest=[.1,0,0];P.neck=[.2,0,0];P.head=[.3+.02*s1(t,2),0,0];}],
  sitWrite:[64,5,(t,P,d)=>{sit(d,P,d.seat,.2);P.root=[.08,0,0];P.spine=[.12,0,0];P.chest=[.14,0,0];P.armL=[-.62,0,.2];P.forL=[-.95,-.7,0];P.armR=[-.62,0,-.2];P.forR=[-.95+.03*s1(t,6),.55+.06*s1(t,5),0];P.neck=[.12,0,0];const u=bump(t,.6,.95);P.head=[.28-.4*u,.05*s1(t),0];}],
  pray:[48,9,(t,P,d)=>{sit(d,P,d.seat,0);P.armL=[-.55,0,-.02];P.armR=[-.55,0,.02];P.forL=[-1.0,-.62,0];P.forR=[-1.0,.62,0];P.chest=[.12+.012*s1(t,2),0,0];P.neck=[.14,0,0];P.head=[.2+.04*s1(t),0,0];}],
  stool:[64,9,(t,P,d)=>{sit(d,P,.8,0,.35);P.shiL[0]-=.1;P.spine=[.1,0,0];P.chest=[.08,.08*s1(t),0];const a=bump(t,.55,.8);P.armL=[-.75,0,.2];P.forL=[-.75,-.7,0];P.armR=[-.72-.1*a,0,-.2];P.forR=[-.85-1.05*a,.6,0];P.hanR=[-.05+.5*a,0,0];P.head=[.02,.4*s1(t,1,.3)*(1-a),0];}],
  ground:[48,10,(t,P,d)=>{P.hy=.1*d.k;for(const [s,g] of[['L',1],['R',-1]]){const w=s==='L'?1.0:.62;P['thi'+s]=[-(PI/2+w*.62),g*.16,0];P['shi'+s]=[w*1.45,0,0];P['foo'+s]=[-.1-(w>.8?0:.25),0,0];}P.root=[-.3,0,0];P.spine=[.02,0,0];P.chest=[.04+.012*s1(t,2),0,0];P.neck=[.02,0,0];P.armL=[.62,0,.35];P.forL=[-.12,0,0];P.hanL=[1.0,0,0];P.armR=[-.55,0,-.1];P.forR=[-.55,.2,0];P.head=[-.12,.4*s1(t,1,.1),0];}],
  serve:[64,5,(t,P,d)=>{stand(d,P,.05*s1(t));arms(P);P.root=[.03,0,0];P.chest=[.1,.12*s1(t),0];P.armL=[-.5-.12*s1(t),0,.12];P.forL=[-.9+.2*s1(t,2),-.4,0];P.armR=[-.5+.12*s1(t),0,-.12];P.forR=[-.9-.2*s1(t,2,.2),.4,0];P.neck=[.1,0,0];P.head=[.18-.3*bump(t,.6,.95),.15*s1(t),0];}],
};
const LOCO=new Set(['walk','walkOld','walkStaff','walkUmb','walkPhone','jog']);
// álgebra mínima con matrices 3x3 en arrays (fila mayor)
const mm=(a,b)=>{const o=new Array(9);for(let i=0;i<3;i++)for(let j=0;j<3;j++)o[i*3+j]=a[i*3]*b[j]+a[i*3+1]*b[3+j]+a[i*3+2]*b[6+j];return o;},mv=(a,x,y,z)=>[a[0]*x+a[1]*y+a[2]*z,a[3]*x+a[4]*y+a[5]*z,a[6]*x+a[7]*y+a[8]*z];
const zxy=e=>{const [x,y,z]=e,a=cos(z),b=sin(z),c=cos(x),d=sin(x),f=cos(y),g=sin(y);return mm(mm([a,-b,0,b,a,0,0,0,1],[1,0,0,0,c,-d,0,d,c]),[f,0,g,0,1,0,-g,0,f]);};
const align=(dx,dy,dz)=>{const l=hypot(dx,dy,dz);dx/=l;dy/=l;dz/=l;const v=[dz,0,-dx],c=-dy,k=1/(1+c);/* v = d × (0,-1,0) */return[v[0]*v[0]*k+c,-v[2],v[0]*v[2]*k,v[2],c,-v[0],v[0]*v[2]*k,v[0],v[2]*v[2]*k+c];};
const I3=[1,0,0,0,1,0,0,0,1];
class Char{
  constructor(h,buf,off,layer){Object.assign(this,{name:h.name,sex:h.sex,flat:new Set(h.flat),layer,top:h.top});const J=h.J;this.J=BN.map(n=>J[n]);const q=(a,b)=>align(J[b][0]-J[a][0],J[b][1]-J[a][1],J[b][2]-J[a][2]);
    this.RA=BN.map(()=>I3);for(const s of'LR'){this.RA[B['arm'+s]]=q('arm'+s,'for'+s);const g=s==='L'?1:-1;this.RA[B['for'+s]]=mm(zxy([0,.6*g,0]),q('for'+s,'han'+s));this.RA[B['han'+s]]=mm(zxy([0,1.25*g,0]),q('han'+s,'tip'+s));this.RA[B['thi'+s]]=q('thi'+s,'shi'+s);this.RA[B['shi'+s]]=q('shi'+s,'foo'+s);}
    const D=(a,b)=>hypot(J[a][0]-J[b][0],J[a][1]-J[b][1],J[a][2]-J[b][2]);this.d={k:h.top/1.75,thigh:D('thiL','shiL'),shin:D('shiL','fooL'),ank:J.fooL[1],seat:.46};
    this.lod=h.lod.map(l=>{const at=(T,o,n)=>new T(buf.slice(off+o,off+o+n*T.BYTES_PER_ELEMENT));return{p:at(Int16Array,l.v,l.nv*4),n:at(Int8Array,l.n,l.nv*4),uv:at(Uint16Array,l.uv,l.nv*2),b:at(Uint8Array,l.b,l.nv*4),w:at(Uint8Array,l.w,l.nv*4),i:at(Uint16Array,l.i,l.ni)};});this.clips={};}
  // cinemática directa de un fotograma -> 21 matrices 3x4 respecto a la malla en reposo
  frame(name,t,o,at){const P={dx:0};CL[name][2](t,P,this.d);for(const s of'LR'){const a=P['arm'+s],f=P['for'+s];if(a&&f&&f[1]){P['arm'+s]=[a[0],a[1]+f[1],a[2]];P['for'+s]=[f[0],0,f[2]];}}const J=this.J,A=[],Gm=[],X=[];
    for(let b=0;b<NBN;b++){const pa=PARENT[b],q=P[BN[b]]?zxy(P[BN[b]]):I3;A[b]=pa<0?q:b===B.hanR&&P.hw?zxy(P.hw):mm(A[pa],q);Gm[b]=mm(A[b],this.RA[b]);if(pa<0)X[b]=[P.dx||0,J[0][1],0];else{const r=mv(Gm[pa],J[b][0]-J[pa][0],J[b][1]-J[pa][1],J[b][2]-J[pa][2]),x=X[pa];X[b]=[x[0]+r[0],x[1]+r[1],x[2]+r[2]];}}
    let dy;if(P.hy!==undefined)dy=P.hy-(X[B.thiL][1]+X[B.thiR][1])/2;else{let m=1e9;for(const s of'LR'){const f=B['foo'+s],g=B['toe'+s];const pt=(b,x,y,z)=>{const r=mv(Gm[b],x-J[b][0],y-J[b][1],z-J[b][2]);m=min(m,X[b][1]+r[1]);};pt(f,J[f][0],0,J[f][2]-.055);pt(f,J[g][0],0,J[g][2]);pt(g,J[g][0],0,J[g][2]+.06);}dy=-m+(P.fly||0);}
    const cz=P.hy!==undefined?-(X[B.thiL][2]+X[B.thiR][2])/2:-J[0][2];
    for(let b=0;b<NBN;b++){const g=Gm[b],r=mv(g,...J[b]),q=at+b*12;for(let i=0;i<3;i++){o[q+i*4]=g[i*3];o[q+i*4+1]=g[i*3+1];o[q+i*4+2]=g[i*3+2];}o[q+3]=X[b][0]-r[0];o[q+7]=X[b][1]+dy-r[1];o[q+11]=X[b][2]+cz-r[2];}
    return X.map(x=>[x[0],x[1]+dy,x[2]+cz]);}
  clip(name){let c=this.clips[name];if(c)return c;const n=CL[name][0],m=new Float32Array((n+1)*NBN*12),X=[];for(let i=0;i<=n;i++)X.push(this.frame(name,(i%n)/n,m,i*NBN*12));c=this.clips[name]={n,m,dur:CL[name][1]};
    if(LOCO.has(name)){let s=0,k=0;for(let i=0;i<n;i++)for(const [f,o] of[[B.fooL,0],[B.fooR,.5]]){const u=((i/n+o)%1+1)%1;if(u>.12&&u<(name==='jog'?.3:.45)){s+=X[i][f][2]-X[i+1][f][2];k++;}}c.stride=s/k*n;}return c;}
}
// ================= MATERIAL =================
const VH=`attribute vec4 bi,bw,iA,iB,iC;uniform highp sampler2D tPal;varying vec3 vP;flat varying vec4 vQ;varying vec3 vTint;
vec3 upk(float f){vec3 c=vec3(floor(f/65536.),floor(mod(f,65536.)/256.),mod(f,256.))/255.;return c*c*3.;}
void bone(float b,float w,inout vec4 a,inout vec4 c,inout vec4 d){int x=int(b)*3,y=int(iB.x);a+=w*texelFetch(tPal,ivec2(x,y),0);c+=w*texelFetch(tPal,ivec2(x+1,y),0);d+=w*texelFetch(tPal,ivec2(x+2,y),0);}
`,VB=`vec4 m0=vec4(0),m1=vec4(0),m2=vec4(0);vec3 kw=bw.xyz/255.;bone(bi.x,kw.x,m0,m1,m2);if(kw.y>0.)bone(bi.y,kw.y,m0,m1,m2);if(kw.z>0.)bone(bi.z,kw.z,m0,m1,m2);vec2 yw=vec2(cos(iA.w),sin(iA.w));`,
VP=`vec4 q0=vec4(position/8192.,1.);vec3 transformed=vec3(dot(m0,q0),dot(m1,q0),dot(m2,q0));float pt_=bi.w;if(pt_>10.5?mod(floor(iB.z/2.),2.)>.5:pt_>4.5&&mod(floor(iB.z/exp2(pt_-5.)),2.)<.5)transformed=vec3(0.);transformed*=iB.y;transformed=vec3(transformed.x*yw.x+transformed.z*yw.y,transformed.y,transformed.z*yw.x-transformed.x*yw.y)+iA.xyz;`;
function material(U){
  const m=new THREE.MeshStandardMaterial({side:THREE.DoubleSide,roughness:.8});m.alphaToCoverage=true;
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,U,{uWet:G.uWet});s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+VH).replace('#include <beginnormal_vertex>',VB+'vec3 n0=normal;vec3 objectNormal=vec3(dot(m0.xyz,n0),dot(m1.xyz,n0),dot(m2.xyz,n0));objectNormal=vec3(objectNormal.x*yw.x+objectNormal.z*yw.y,objectNormal.y,objectNormal.z*yw.x-objectNormal.x*yw.y);')
    .replace('#include <begin_vertex>',VP+`vP=vec3(uv,iB.w);vQ=vec4(pt_,0.,0.,0.);vTint=pt_<.5?vec3(1.):pt_<1.5?upk(iC.x):pt_<2.5?upk(iC.y):pt_<3.5?upk(iC.z):pt_<4.5?vec3(1.):pt_>10.5?upk(iC.z):pt_>5.5&&pt_<6.5&&mod(iB.z,2.)>.5?vec3(1.05,.8,.48):pt_<6.5||pt_>9.5?upk(iC.w):vec3(1.);`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nprecision highp sampler2DArray;uniform sampler2DArray tP;uniform float uWet;varying vec3 vP;flat varying vec4 vQ;varying vec3 vTint;')
    .replace('#include <color_fragment>',`vec4 tx=texture(tP,vP);diffuseColor.rgb=tx.rgb*vTint;bool hr=vQ.x>2.5&&vQ.x<3.5||vQ.x>10.5;if(hr){if(tx.a<.28)discard;diffuseColor.a=smoothstep(.28,.6,tx.a);}else diffuseColor.a=1.;if(vQ.x<.5)diffuseColor.rgb*=vec3(1.02,.95,.92);`)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=vQ.x<.5?.52:hr?.46:vQ.x>3.5&&vQ.x<4.5?.5:.86;')
    .replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);if(!gl_FrontFacing&&!hr)normal=-normal;vec3 nonPerturbedNormal=normal;');};
  m.customProgramCacheKey=()=>'gente';
  const d=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide});d.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+VH).replace('#include <begin_vertex>',VB+VP);};d.customProgramCacheKey=()=>'genteS';
  return[m,d];
}
const pk=(r,g,b)=>{const f=v=>Math.round(Math.sqrt(min(1,max(0,v)/3))*255);return f(r)*65536+f(g)*256+f(b);};
const L_=h=>{const c=[(h>>16)&255,(h>>8)&255,h&255],m=(c[0]+c[1]+c[2])/3;return c.map(v=>((m+(v-m)*.78)/255)**2.2);};
const tint=(h,k=1)=>pk(...L_(h).map(v=>v*k)),FL=2.75,WHITE=pk(1,1,1);
const TOPS=[0xf1efe9,0x23262d,0x2f4a6d,0x8c2f2f,0x4f6b4a,0xd9c9a3,0x6d7f94,0xb5603a,0x3b3f58,0xe3b9b0,0x8a8d90,0x20564f,0xd8a13a,0x5a2f45,0xa9c0d6],PANT=[0x23252b,0x2c3650,0x8c7b5f,0x55565a,0x3a3f35,0x6b5a45,0x1c1d20],DENIM=[1,.75,.5,.35,1.15],HAIRC=[0x1d1612,0x33231a,0x4d3524,0x6b4a2c,0x9b7443,0x141212,0x5a2f1b],GREY=[0xc9c6c0,0xa3a09b,0xdedbd5,0x7d7a76],SKIRT=[0x2d2f3a,0x5b3c46,0x3d4a3c,0x4b4652,0x6a5a4a],PACKC=[0xb0442a,0x2d5a88,0x3f6b42,0x2a2c31,0xc58a2a,0x5f3a6b],UMBC=[0x1a1b1f,0x1a1b1f,0x22324f,0x7a1f28,0x35543f,0x5b5d63],HATC=[0xb9a582,0x8c7a5b,0x4a4d52,0x6d6a4c],DRESS=[0x2b2f45,0x8f2f3c,0x2f5b52,0xd9d2c4,0x3b2b2b,0x7a8fb0];
const pick=(a,r)=>a[floor(r*a.length)%a.length];
const HOURS=[[0,.32],[2,.12],[5,.04],[7,.25],[9,.8],[12,1],[14.5,.72],[18,1],[21,.95],[23,.5],[24,.32]],day=(h,k=HOURS)=>{let i=0;while(i<k.length-2&&k[i+1][0]<=h)i++;const a=k[i],b=k[i+1];return a[1]+(b[1]-a[1])*min(1,max(0,(h-a[0])/(b[0]-a[0])));};
const TERR=[[0,.25],[2,0],[9,.1],[11,.4],[13.5,.75],[16,.4],[19,.7],[21.5,.85],[24,.25]],PARK=[[0,.03],[8,.05],[11,.4],[17,.55],[20,.35],[24,.03]];
// ================= CIUDADANÍA =================
export async function loadPeople(){const [bin,...im]=await Promise.all([fetch('people/people.bin.gz').then(async r=>new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()),...[...Array(21).keys()].map(i=>fetch(`people/${i}.webp`).then(r=>r.ok?r.blob():null).then(b=>b&&createImageBitmap(b,{premultiplyAlpha:'none',colorSpaceConversion:'none'})))]);const n=new Uint32Array(bin,0,1)[0];return{h:JSON.parse(new TextDecoder().decode(new Uint8Array(bin,4,n))),bin,off:4+n,im};}
export class People{
  constructor(data,R,o){Object.assign(this,{R,N:o.n,rad:o.r,ground:o.ground,solids:o.solids,st:o.st});this.on=true;this.a=[];this.spotsOn=new Map();this.t=0;this.tm=new THREE.Vector3(1e9,0,0);
    this.ch=data.h.chars.map(h=>new Char(h,data.bin,data.off,h.id));this.by={};this.ch.forEach((c,i)=>this.by[c.name]=i);
    const tex=R.arrayTex(1024,data.im.length,true);data.im.forEach((b,i)=>b&&tex.put(i,b));tex.done();
    this.pal=new Float32Array(64*4*this.N);this.pt=new THREE.DataTexture(this.pal,64,this.N,THREE.RGBAFormat,THREE.FloatType);this.pt.needsUpdate=true;
    const U={tP:{value:tex.t},tPal:{value:this.pt}},[m,dm]=material(U);this.g=new THREE.Group();this.M=[];
    this.ch.forEach((c,ci)=>c.lod.forEach((l,li)=>{const g=new THREE.InstancedBufferGeometry(),B_=THREE.BufferAttribute;g.setAttribute('position',new B_(l.p,4));g.setAttribute('normal',new B_(l.n,4,true));g.setAttribute('uv',new B_(l.uv,2,true));g.setAttribute('bi',new B_(l.b,4));g.setAttribute('bw',new B_(l.w,4));g.setIndex(new B_(l.i,1));
      const cap=[24,60,this.N][li],A=['iA','iB','iC'].map(n=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(cap*4),4);a.setUsage(THREE.DynamicDrawUsage);g.setAttribute(n,a);return a;});g.instanceCount=0;const q=new THREE.Mesh(g,m);q.customDepthMaterial=dm;q.frustumCulled=false;q.castShadow=li<2;q.receiveShadow=true;q.matrixAutoUpdate=false;q.visible=false;this.g.add(q);this.M.push({q,A,cap,n:0});}));
    R.sc.add(this.g);this.fr=new THREE.Frustum();this.mx=new THREE.Matrix4();this.graph();this.places();}
  // ----- aspecto -----
  look(ci,r,o={}){const c=this.ch[ci],f=n=>{const x=sin(r*1e4+n*57.31)*43758.5453;return x-floor(x);},old=/^avo/.test(c.name),wool=/xersei|avoa2|avo$|peregrin/.test(c.name);
    const up=c.flat.has(1)?tint(pick(c.name==='turista'?DRESS:TOPS,f(1)),FL):/raias|oficina/.test(c.name)?pick([WHITE,pk(.35,.75,1.7),pk(.45,1.5,1.0),pk(1.7,1.65,1.5),pk(.7,.8,1.2)],f(1)):WHITE,lo=c.flat.has(2)?tint(pick(c.name==='avoa'?SKIRT:PANT,f(2)),FL):/traxe|oficina|obreiro/.test(c.name)?WHITE:(k=>pk(k,k,k*1.02))(pick(DENIM,f(2)));
    const hc=old?pick(GREY,f(3)):c.name==='erasmus'||c.name==='turista'?0x141212:pick(HAIRC,f(3));let fl=0;if(/peregrin/.test(c.name))fl|=PACK|(f(4)<.55?HAT:0);else if(/estudante|xersei|camiseta|erasmus|raias|turista/.test(c.name)&&f(5)<.4)fl|=PACK;if(/^avo(raias)?$/.test(c.name)&&f(6)<.6)fl|=HAT;
    return{ci,fl:fl|(o.fl||0),sc:.955+f(7)*.09,up,lo,ha:tint(hc,2.6),acc:c.flat.has(6)&&fl&HAT&&!(fl&PACK)?tint(pick(HATC,f(8)),FL):tint(pick(PACKC,f(8)),1.6),ump:tint(pick(UMBC,f(9)),2.2),seed:r};}
  cast(kind){const r=random(),d=hypot(this.cx,this.cz),n=this.by;let l;if(kind==='tour')l=['peregrino','peregrina','peregrino','peregrina','turista','vestido','camisa','raias','veciña','erasmus','avoraias'];else if(kind==='uni')l=['raias','camiseta','erasmus','estudante','xersei','estudante','xersei','turista'];else if(kind==='work')l=['chaqueta','traxe','oficina','camisa'];
    else l=d<420?['raias','camiseta','erasmus','chaqueta','traxe','camisa','avo','avoraias','peregrino','peregrina','peregrino','estudante','xersei','turista','turista','oficina','veciña','avoa','avoa2','vestido','neno','nena']:['raias','camiseta','erasmus','chaqueta','traxe','camisa','avo','avoraias','obreiro','estudante','estudante','xersei','xersei','turista','oficina','veciña','veciña','avoa','avoa2','vestido','camiseta','neno','nena'];const k=pick(l,r);return n[k]??0;}
  // ----- red de calles para caminar -----
  graph(){const D=W.D,pg=new Map();for(const p of D.poi){const k=floor(p[0]/40)*1e4+floor(p[1]/40);pg.set(k,(pg.get(k)||0)+(/bar|rest|shop|book|super/.test(p[4])?1:.6));}const poi=(x,y)=>{let s=0;for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)s+=pg.get((floor(x/40)+i)*1e4+floor(y/40)+j)||0;return s;};
    this.w=[];this.nd=new Map();this.sm=new Map();
    // soportales: se unen los tramos contiguos y se enlazan con la calle por los extremos
    const AL=W.arcLines,EP=AL.flat(),used=new Set();EP.forEach((p,i)=>{if(used.has(i))return;let b=1.7,k=-1;EP.forEach((q,j)=>{const d=hypot(p[0]-q[0],p[1]-q[1]);if(j>i&&j>>1!==i>>1&&!used.has(j)&&d<b){b=d;k=j;}});if(k>=0){used.add(i).add(k);p[0]=EP[k][0]=(p[0]+EP[k][0])/2;p[1]=EP[k][1]=(p[1]+EP[k][1])/2;}});
    const arc=AL.map(([a,b])=>['footway',1.6,0,'',[...a,...b],3]);
    EP.forEach((p,i)=>{if(used.has(i))return;let b=14,n=null;for(const r of D.roads)if(r[5]&1)for(let j=0;j<r[4].length;j+=2){const d=hypot(p[0]-r[4][j],p[1]-r[4][j+1]);if(d<b){b=d;n=[r[4][j],r[4][j+1]];}}if(n)arc.push(['footway',1.6,0,'',[...p,...n],3]);});
    for(const r of [...D.roads,...arc]){const [k,w,,,p,f]=r;if(/rail|motorway|trunk|cycleway/.test(k))continue;const car=(f&8)&&!(f&1)&&!/foot|path|ped|steps/.test(k),lanes=car?(f&2||w>5?w/2+1.05:w/2+.2):0,hw=car?.45:max(.15,w/2-.55);const n=p.length/2,s=[0];for(let i=1;i<n;i++)s.push(s[i-1]+hypot(p[i*2]-p[i*2-2],p[i*2+1]-p[i*2-1]));if(s[n-1]<3)continue;
      const W_={p,n,s,len:s[n-1],lanes,hw,br:f&4,wt:(f&1?1:car?(f&2?.42:.05):f&2?.55:.1)*(k==='steps'?.4:k==='service'?.3:1)};const id=this.w.push(W_)-1;
      for(let i=0;i<n;i++){const q=Math.round(p[i*2]*5)*1e6+Math.round(p[i*2+1]*5);let a=this.nd.get(q);if(!a)this.nd.set(q,a=[]);a.push([id,i]);}
      for(let u=4;u<W_.len;u+=8){const [x,z]=this.at(W_,u),wt=W_.wt*min(1.6,.22+.13*poi(x,-z));const q=floor(x/64)*1e4+floor(z/64);let a=this.sm.get(q);if(!a)this.sm.set(q,a=[]);a.push([x,z,wt,id,u]);}}}
  at(w,u){const {p,s,n}=w;u=max(0,min(w.len,u));let i=1;while(i<n-1&&s[i]<u)i++;const l=s[i]-s[i-1]||1e-6,t=(u-s[i-1])/l,ax=p[i*2-2],ay=p[i*2-1],bx=p[i*2],by=p[i*2+1];return[ax+(bx-ax)*t,-(ay+(by-ay)*t),(bx-ax)/l,-(by-ay)/l,i];}
  lane(w,prefer){return w.lanes?(prefer<0?-1:1)*w.lanes+(random()-.5)*w.hw*2:max(-w.hw,min(w.hw,prefer!==undefined&&abs(prefer)>.1?prefer:(random()*2-1)*w.hw));}
  // ----- sitios fijos: terrazas, bancos, paradas, corros, fotos -----
  places(){const D=W.D,S=this.sp=[];const add=(x,z,yaw,clips,k,kind,fl=0,dy=0,who)=>S.push({x,z,yaw,clips,k,kind,fl,dy,who,id:S.length});
    tables.forEach(([x,y,rot],i)=>{for(let j=0;j<3;j++){const a=rot+j*2.09;add(x+sin(a)*.66,-y+cos(a)*.66,a+PI,['sitTalk','sitDrink','sit','sitDrink','sitTalk'],TERR,'terr',0);S[S.length-1].g=i;}});
    D.props.bench.forEach(([x,y,a])=>{for(const u of[-.45,.4]){const yw=a;add(x+cos(a)*u,-y-sin(a)*u,yw,['sit','sitTalk','sitPhone','sit'],PARK,'bench',0,-.01);}});
    D.props.bus.forEach(([x,y,a])=>{for(let i=0;i<3;i++){const u=-1.2+i*1.15+hash(x,i)*.4,v=.35+hash(y,i)*.8;add(x+cos(a)*u+sin(a)*v,-y-sin(a)*u+cos(a)*v,a+(hash(x+i,y)-.5)*.9,['idle','phone','hips','listen'],[[0,.02],[7,.6],[9,.5],[14,.5],[19,.5],[23,.1],[24,.02]],'bus');}});
    const near=(x,z,r)=>W.wallsNear(x,z).some(w=>{const dx=w.x1-w.x0,dz=w.z1-w.z0;let t=((x-w.x0)*dx+(z-w.z0)*dz)/(dx*dx+dz*dz);t=max(0,min(1,t));return hypot(x-w.x0-dx*t,z-w.z0-dz*t)<r;});
    const ok=(x,z)=>!W.insideB(x,z)&&!near(x,z,1.3)&&!this.solids(x,z).some(s=>hypot(x-s.x,z-s.z)<max(s.hx,s.hz)+1);
    const ring=(cx,cz,n,seed,k,sitg,who)=>{const r=sitg?.95:.42+n*.1;const pts=[];for(let i=0;i<n;i++){const a=seed*7+i*TAU/n+(hash(seed,i)-.5)*.5;pts.push([cx+sin(a)*r,cz+cos(a)*r,a+PI]);}if(!pts.every(p=>ok(p[0],p[1])))return false;pts.forEach((p,i)=>add(p[0],p[1],p[2],sitg?['ground']:i%3===0?['talk']:['listen','idle','hips','talk'],k,sitg?'ground':'ring',0,0,who));return true;};
    // plazas: corros de gente charlando
    for(const q of D.sq){const x=q[1],z=-q[2],d=hypot(x,z);if(d>1300)continue;let c=d<450?5:3;for(let i=0;i<26&&c>0;i++){const a=hash(x,i)*TAU,r=3+hash(z,i)*17;if(ring(x+sin(a)*r,z+cos(a)*r,2+floor(hash(i,x+z)*3),hash(i,x),HOURS))c--;}}
    // Obradoiro: corros sentados mirando la fachada, fotos y grupos con guía
    const cath=[18,0],T=[[0,.05],[7,.2],[10,.8],[13,1],[19,.9],[22,.35],[24,.05]];for(let i=0;i<60;i++){const x=-122+hash(i,41)*52,z=-52+hash(i,42)*82;if(!ok(x,z))continue;const y=atan2(cath[0]-x,cath[1]-z),h=hash(i,43);if(h<.34){const n=1+floor(hash(i,44)*3);for(let j=0;j<n;j++){const u=(j-(n-1)/2)*.95,px=x+cos(y)*u,pz=z-sin(y)*u;if(ok(px,pz))add(px,pz,y+(hash(i,j)-.5)*.5,['ground'],T,'ground',0,0,'tour');}}else if(h<.62)add(x,z,y+(hash(i,45)-.5)*.3,['photo','look','photo','staff'],T,'photo',0,0,'tour');else ring(x,z,2+floor(hash(i,46)*3),hash(i,47),T,h>.9,'tour');}
    for(let i=0;i<26;i++){const x=60+hash(i,51)*34,z=2+hash(i,52)*46;if(ok(x,z))hash(i,53)<.5?ring(x,z,2+floor(hash(i,54)*2),hash(i,55),T,hash(i,56)<.35,'tour'):add(x,z,hash(i,57)*TAU,['photo','look','phone','hips'],T,'photo',0,0,'tour');}
    for(let i=0;i<16;i++){const x=2+hash(i,61)*26,z=60+hash(i,62)*20;if(ok(x,z))add(x,z,atan2(20-x,35-z),['photo','look','talk','hips'],T,'photo',0,0,'tour');}
    // camareros y vecinos en la puerta
    for(const p of D.poi){const h=hash(p[0]*3,p[1]);if((p[4]==='bar'||p[4]==='rest')&&h<.3)add(p[0]+p[2]*.9-p[3]*1.1,-(p[1]+p[3]*.9+p[2]*1.1),atan2(p[2],-p[3])+(h-.15),['idle','phone','hips','listen'],TERR,'door',0,0,'work');}
    this.sg=new Map();for(const s of S){const k=floor(s.x/32)*1e4+floor(s.z/32);let a=this.sg.get(k);if(!a)this.sg.set(k,a=[]);a.push(s);}}
  // ----- alta de gente -----
  person(o){const a={x:0,y:0,z:0,yaw:0,v:0,ph:random(),clip:'idle',cb:null,bl:0,lk:0,age:0,...o};a.L=this.look(a.ci??this.cast(a.who),random());return a;}
  flags(a){const c=a.clip,L=a.L;let f=L.fl;if(a.spot&&/terr|chair|pew|bench|stool|ground/.test(a.kind))f&=~PACK;if(/Phone|phone|photo/.test(c))f|=PHONE;if(/Drink|stool/.test(c))f|=CUP;if(/mb$/.test(c))f=(f|UMB)&~HAT;if(/taff/.test(c))f|=STAFF;return f;}
  speed(a){const n=this.ch[a.L.ci].name;return/^avo/.test(n)?.82+random()*.2:/^nen/.test(n)?1.1:1.15+random()*.4;}
  gait(a){const n=this.ch[a.L.ci].name;if(a.jog)return'jog';if(this.st.wet>.5&&!/^nen/.test(n)&&a.L.seed<.82)return'walkUmb';if(/^avo/.test(n))return'walkOld';if(/peregrin/.test(n)&&a.L.seed<.6)return'walkStaff';return a.ph0>.9?'walkPhone':'walk';}
  spawnWalker(s,visible){const w=this.w[s[3]];const side=random()<.5?-1:1,lat=this.lane(w,w.lanes?side:undefined),[x0,z0,dx,dz]=this.at(w,s[4]);const x=x0+dz*lat,z=z0-dx*lat;if(W.insideB(x,z)||this.blocked(x,z))return;
    const a=this.person({x,z,mode:'walk',wi:s[3],u:s[4],dir:random()<.5?-1:1,lat,ph0:random()});if(random()<.02&&!/peregr|avo|nen/.test(this.ch[a.L.ci].name)&&this.st.hour>7&&this.st.hour<22){a.jog=1;a.v0=2.7+random()*.5;}else a.v0=this.speed(a);a.v=a.v0;a.y=this.ground(x,z,W.hz(x,z)+(w.br?8:.6));a.yaw=atan2(dx*a.dir,dz*a.dir);a.clip=this.gait(a);a.next=4+random()*40;this.a.push(a);
    const r=random(),nm=this.ch[a.L.ci].name;const n=a.jog?0:/^nen/.test(nm)?1:r<.3?1:r<.4?2:0;for(let i=0;i<n;i++){const sd=i?-1:1,b=this.person({x:x+dz*.7*sd*a.dir,z:z-dx*.7*sd*a.dir,y:a.y,yaw:a.yaw,mode:'follow',lead:a,sd:sd*(.62+random()*.12),ph0:0,ci:/^nen/.test(nm)?this.by[pick(['veciña','xersei','chaqueta','camisa'],random())]:/peregrin/.test(nm)?this.by[random()<.5?'peregrina':'peregrino']:undefined});if(W.insideB(b.x,b.z))continue;b.clip=this.gait(b);b.v=a.v0;this.a.push(b);if(/^avo/.test(this.ch[b.L.ci].name)||/^nen/.test(nm))a.v0=min(a.v0,.95);}}
  blocked(x,z){for(const s of this.solids(x,z)){const dx=x-s.x,dz=z-s.z;if(abs(dx*s.c+dz*s.s)<s.hx+.3&&abs(-dx*s.s+dz*s.c)<s.hz+.3&&s.y1>W.hz(x,z)+.5)return true;}return false;}
  target(){const h=((this.st.hour%24)+24)%24;let s=0;for(const q of this.near)s+=q[2];return min(this.N*.66,s*.8*day(h)*(this.st.wet>.5?.5:1));}
  refresh(c,jump){this.tm.copy(c);const R=this.rad,n=Math.ceil(R/64);this.near=[];for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++)for(const s of this.sm.get((floor(c.x/64)+i)*1e4+floor(c.z/64)+j)||[])if(hypot(s[0]-c.x,s[1]-c.z)<R)this.near.push(s);let k=0;this.cum=this.near.map(s=>k+=s[2]*(hypot(s[0]-c.x,s[1]-c.z)<R*.5?2.2:.8));
    // puestos fijos alrededor
    const want=new Map(),r=Math.ceil(R/32),h=((this.st.hour%24)+24)%24;const L=[];for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++)for(const s of this.sg.get((floor(c.x/32)+i)*1e4+floor(c.z/32)+j)||[]){const d=hypot(s.x-c.x,s.z-c.z);if(d<R*.92&&!(this.st.wet>.5&&!/bus|door/.test(s.kind))){const g=s.g!==undefined?hash(s.g,floor(h/2)+3)*.55+hash(s.id,floor(h/2))*.45:hash(s.id*1.7,floor(h/2));if(g<day(h,s.k)*(s.kind==='terr'?.8:.9))L.push([d,s]);}}
    L.sort((a,b)=>a[0]-b[0]);for(const [,s] of L.slice(0,floor(this.N*.45)))want.set(s.id,s);
    this.a=this.a.filter(a=>{if(a.spot&&!want.has(a.spot.id)){this.spotsOn.delete(a.spot.id);return false;}return true;});
    for(const [id,s] of want)if(!this.spotsOn.has(id)){const a=this.person({x:s.x,z:s.z,yaw:s.yaw,mode:'spot',spot:s,kind:s.kind,who:s.who});if(/^nen/.test(this.ch[a.L.ci].name)&&/terr|bench/.test(s.kind))a.L=this.look(this.by.raias,random());a.y=this.ground(s.x,s.z,W.hz(s.x,s.z)+.6)+s.dy;a.clip=pick(s.clips,hash(id,5));if(this.st.wet>.5&&s.kind!=='door'&&a.L.seed<.6)a.clip='umb';this.spotsOn.set(id,a);this.a.push(a);}}
  seen(x,z,y=0){const v=this._v||(this._v=new THREE.Sphere(new THREE.Vector3(),1.4));v.center.set(x,(y||W.hz(x,z))+1,z);return this.fr.intersectsSphere(v);}
  // ----- pasos -----
  walk(a,dt,c){const w=this.w[a.wi];
    if(a.pause>0){a.pause-=dt;a.v=max(0,a.v-dt*3);if(a.pause<=0){a.clip=this.gait(a);a.next=10+random()*50;}else if(a.v<.15)this.set(a,a.pz);return;}
    a.next-=dt;if(a.next<0&&!a.jog&&!a.door){a.next=12+random()*50;const r=random(),nm=this.ch[a.L.ci].name;if(this.st.wet<.5){a.pause=4+random()*9;a.pz=/peregrin|turista/.test(nm)&&hypot(a.x+40,a.z)<150?(r<.6?'photo':'look'):r<.5?'phone':r<.8?'idle':'hips';}}
    const T=a.door;let tx,tz;
    if(T){tx=T.x;tz=T.z;if(hypot(tx-a.x,tz-a.z)<.35){a.dead=1;return;}}
    else{const [px,pz,dx,dz]=this.at(w,a.u+a.dir*1.3);tx=px+dz*a.lat;tz=pz-dx*a.lat;const e=hypot(tx-a.x,tz-a.z);if(e<2.4)a.u+=a.dir*a.v*dt;a.ck=(a.ck||0)-dt;if(a.ck<0){a.ck=.4;if(W.insideB(px,pz)){a.dir*=-1;a.u+=a.dir*1.5;a.ck=1.5;return;}}
      if(a.u<.3&&a.dir<0||a.u>w.len-.3&&a.dir>0)this.turn(a,a.dir>0?w.n-1:0,true);else{const i=this.at(w,a.u)[4],k=a.dir>0?i-1:i;if(k!==a.ls){if(a.ls!==undefined&&k>0&&k<w.n-1&&random()<.4)this.turn(a,k,false);a.ls=k;}}}
    // no atropellar a nadie: ceder a la derecha
    let vx=tx-a.x,vz=tz-a.z;const l=hypot(vx,vz)||1;vx/=l;vz/=l;let v=a.v0,sx=0;const o=this.ahead(a,vx,vz);if(o){sx=o.s;v*=o.k;}const pd=hypot(c.x-a.x,c.z-a.z);if(pd<1.7&&abs(c.y-a.y-1.7)<1.5){const fx=(c.x-a.x)/pd,fz=(c.z-a.z)/pd,f=fx*vx+fz*vz;if(f>.3){sx+=(fx*vz-fz*vx>0?-1:1)*.9;if(pd<.9)v*=.15;}}
    vx+=vz*sx;const vx0=vx-vz*sx;vz-=vx0*sx;const m=hypot(vx,vz)||1;a.v+=max(-3*dt,min(2*dt,v-a.v));this.step(a,vx/m*a.v*dt,vz/m*a.v*dt,dt);
    if(a.v>.25&&a.mv<a.v*.35)a.stk=(a.stk||0)+dt;else a.stk=max(0,(a.stk||0)-dt*.5);if(a.stk>1.6){a.stk=0;if(a.tr=(a.tr||0)+1,a.tr>2&&!this.seen(a.x,a.z,a.y))a.dead=1;else if(a.tr%2)a.lat*=.35;else{a.dir*=-1;a.door=null;}}}
  turn(a,i,end){const w=this.w[a.wi],l=(this.nd.get(Math.round(w.p[i*2]*5)*1e6+Math.round(w.p[i*2+1]*5))||[]).filter(q=>q[0]!==a.wi&&this.w[q[0]].wt>.02);if(!l.length){if(end){a.dir*=-1;a.lat=w.lanes?-a.lat:a.lat;}return;}
    let s=0;for(const q of l)s+=this.w[q[0]].wt;let r=random()*s,q=l[0];for(const e of l){r-=this.w[e[0]].wt;if(r<=0){q=e;break;}}const n=this.w[q[0]];a.wi=q[0];a.u=n.s[q[1]];a.dir=q[1]===0?1:q[1]===n.n-1?-1:random()<.5?1:-1;a.ls=undefined;const [x,z,dx,dz]=this.at(n,a.u+a.dir*2);a.lat=this.lane(n,(a.x-x)*dz-(a.z-z)*dx);}
  ahead(a,vx,vz){const g=this.hg.get(floor(a.x/3)*1e5+floor(a.z/3));let r=null;for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const l=(i||j)?this.hg.get((floor(a.x/3)+i)*1e5+floor(a.z/3)+j):g;if(l)for(const b of l){if(b===a||b.lead===a||a.lead===b)continue;const dx=b.x-a.x,dz=b.z-a.z,f=dx*vx+dz*vz,s=dx*vz-dz*vx;if(f>0&&f<1.9&&abs(s)<.62){const k=1-f/1.9;r=r||{s:0,k:1};r.s+=(s>0?-1:s<0?1:-1)*k*.9;if(f<.7)r.k=min(r.k,.4);}}}return r;}
  follow(a,dt){const l=a.lead;if(l.dead||!l.mode){a.dead=l.dead&&l.door?1:0;if(!a.dead){a.mode='walk';a.wi=l.wi;a.u=l.u;a.dir=l.dir;a.lat=l.lat;a.v0=l.v0;a.next=20;}return;}
    const c=cos(l.yaw),s=sin(l.yaw),w=this.w[l.wi],nar=!w.lanes&&w.hw<.8||(a.sq=(a.sq||0)-dt)>0,sd=nar?0:a.sd,bk=nar?-1:-.12,tx=l.x+c*sd+s*bk,tz=l.z-s*sd+c*bk,dx=tx-a.x,dz=tz-a.z,e=hypot(dx,dz);let v=e<.12&&l.v<.2?0:min(l.v0*1.5,l.v*.9+max(0,e-.05)*1.4);a.v+=max(-3*dt,min(3*dt,v-a.v));
    if(a.v>.05&&e>.02){const k=min(1,e/.5),mx=(dx/e*k+s*(1-k)),mz=(dz/e*k+c*(1-k)),m=hypot(mx,mz)||1;this.step(a,mx/m*a.v*dt,mz/m*a.v*dt,dt);}if(l.pause>0&&a.v<.2)this.set(a,l.pz==='photo'?'look':a.sd>0?'listen':'talk');else if(a.v>.3)this.set(a,this.gait(a));const no=a.v>.25&&a.mv<a.v*.35;a.stk=e>9||no?(a.stk||0)+dt:max(0,(a.stk||0)-dt);if(no&&a.stk>1.2)Object.assign(a,{mode:'walk',lead:null,wi:l.wi,u:l.u,dir:l.dir,lat:0,v0:l.v0,next:20,stk:0,ls:undefined});else if(a.stk>4&&!this.seen(a.x,a.z,a.y))a.dead=1;}
  step(a,dx,dz,dt){const x0=a.x,z0=a.z;let x=x0+dx,z=z0+dz;if(a.n%(a.dd>50?4:1)===0)[x,z]=this.out(x,z,a.y);if(W.insideB(x,z)&&!W.insideB(x0,z0)){x=x0;z=z0;a.sq=2;if(a.lat)a.lat*=.6;}a.x=x;a.z=z;a.mv=hypot(x-x0,z-z0)/max(dt,1e-3);if(a.v>.12){const t=atan2(dx,dz);let e=t-a.yaw;e-=Math.round(e/TAU)*TAU;a.yaw+=e*min(1,dt*6);}
    const w=this.w[a.wi??a.lead?.wi];const g=a.dd<70||w?.br?this.ground(x,z,a.y+(w?.br?.6:0)):W.hz(x,z);a.y+=(g-a.y)*min(1,dt*10);}
  out(x,z,y){const l=W.walls.get(W.wkey(x,z)),r=.32;if(l)for(const w of l){if(w.y0>y+1.7||w.y1<y+.5)continue;const dx=w.x1-w.x0,dz=w.z1-w.z0;let t=((x-w.x0)*dx+(z-w.z0)*dz)/(dx*dx+dz*dz);t=t<0?0:t>1?1:t;const ex=x-w.x0-dx*t,ez=z-w.z0-dz*t,d=ex*ex+ez*ez;if(d<r*r&&d>1e-8){const q=Math.sqrt(d);x+=ex/q*(r-q);z+=ez/q*(r-q);}}
    for(const s of this.solids(x,z)){if(s.y1<=y+.5||s.y0>y+1.7)continue;const dx=x-s.x,dz=z-s.z;let u=dx*s.c+dz*s.s,v=-dx*s.s+dz*s.c;const p=s.hx+r-abs(u),q=s.hz+r-abs(v);if(p<=0||q<=0)continue;if(p<q)u+=Math.sign(u||1)*p;else v+=Math.sign(v||1)*q;x=s.x+u*s.c-v*s.s;z=s.z+u*s.s+v*s.c;}return[x,z];}
  set(a,c){if(a.clip===c||a.bl>0)return;a.cb=a.clip;a.pb=a.ph;a.clip=c;a.bl=1;if(!(LOCO.has(c)&&LOCO.has(a.cb)))a.ph=LOCO.has(c)?0:random();}
  // choque con el jugador: devuelve la posición corregida
  push(x,z,y){for(const a of this.vis||[]){const dx=x-a.x,dz=z-a.z,d=hypot(dx,dz);if(d<.52&&d>1e-4&&abs(a.y-y)<1.2){x+=dx/d*(.52-d)*.8;z+=dz/d*(.52-d)*.8;a.lk=2.5;if(a.mode==='walk'&&!a.pause&&!a.jog){a.pause=1.6;a.pz='talk';}}}return[x,z];}
  // ----- interiores -----
  enter(I){this.g.removeFromParent();I.scene.add(this.g);this.old=this.a;this.a=[];const h=this.st.hour,S=I.seats||[];let n=0;S.forEach((s,i)=>{if(n>=this.N*.7||hash(i*1.3+S.length,floor(h))>(s.p??.4))return;n++;const a=this.person({x:s.x,y:s.y,z:s.z,yaw:s.yaw,mode:'spot',kind:s.kind,spot:{id:-1},who:s.who});if(/^nen/.test(this.ch[a.L.ci].name))a.L=this.look(this.by[pick(['raias','xersei','camisa'],random())],random());a.L.fl&=~(PACK|HAT);a.clip=pick(s.clips,hash(i,7));this.a.push(a);});
    if(I.way)for(let i=0;i<(I.nw||4);i++){const p=pick(I.way,random()),a=this.person({x:p[0],z:p[1],y:0,mode:'stroll',who:I.who});a.v0=.6+random()*.35;a.L.fl&=~HAT;this.a.push(a);}this.I=I;}
  leave(){this.g.removeFromParent();this.R.sc.add(this.g);this.a=this.old||[];this.I=null;}
  stroll(a,dt){if(a.pause>0){a.pause-=dt;a.v=max(0,a.v-3*dt);if(a.v<.12)this.set(a,a.pz);return;}if(!a.tg){a.tg=pick(this.I.way,random());}const dx=a.tg[0]-a.x,dz=a.tg[1]-a.z,d=hypot(dx,dz);if(d<.5||a.stk>2){a.tg=null;a.stk=0;a.pause=3+random()*9;a.pz=pick(['look','idle','hips','photo'],random());return;}this.set(a,'walk');a.v+=min(2*dt,a.v0-a.v);const x0=a.x,z0=a.z;let x=a.x+dx/d*a.v*dt,z=a.z+dz/d*a.v*dt;for(const s of this.I.sp?this.I.at(x,z):[]){if(s.y1<=.5||s.y0>1.7)continue;const ex=x-s.x,ez=z-s.z;let u=ex*s.c+ez*s.s,v=-ex*s.s+ez*s.c;const p=s.hx+.3-abs(u),q=s.hz+.3-abs(v);if(p>0&&q>0){if(p<q)u+=Math.sign(u||1)*p;else v+=Math.sign(v||1)*q;x=s.x+u*s.c-v*s.s;z=s.z+u*s.s+v*s.c;}}a.x=x;a.z=z;if(hypot(x-x0,z-z0)<a.v*dt*.4)a.stk=(a.stk||0)+dt;let e=atan2(dx,dz)-a.yaw;e-=Math.round(e/TAU)*TAU;a.yaw+=e*min(1,dt*4);}
  // ----- bucle -----
  update(cam,dt,alt){const c=cam.position;this.cx=c.x;this.cz=c.z;this.t+=dt;this.g.visible=this.on;if(!this.on)return;this.mx.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);this.fr.setFromProjectionMatrix(this.mx);const inside=!!this.I;
    if(!inside){if(alt>150){this.g.visible=false;if(this.a.length){this.a=[];this.spotsOn.clear();this.tm.set(1e9,0,0);}return;}
      const mvd=hypot(c.x-this.tm.x,c.z-this.tm.z),key=floor(this.st.hour/2)*2+(this.st.wet>.5?1:0);const jump=mvd>90||key!==this.key;if(jump){this.a=[];this.spotsOn.clear();this.key=key;}
      if(mvd>14||jump)this.refresh(c);
      const T=this.target();let n=0;for(const a of this.a)if(!a.spot)n++;let tries=jump?T*3:n<T?6:0;const tot=this.cum[this.cum.length-1]||0;while(tries-->0&&n<T&&tot){let r=random()*tot,lo=0,hi=this.cum.length-1;while(lo<hi){const m=(lo+hi)>>1;if(this.cum[m]<r)lo=m+1;else hi=m;}const s=this.near[lo],d=hypot(s[0]-c.x,s[1]-c.z);if(jump?d<4:(d<this.rad*.62&&this.seen(s[0],s[1])||d<18))continue;const b=this.a.length;this.spawnWalker(s);n+=this.a.length-b;}
      this.hg=new Map();for(const a of this.a){const k=floor(a.x/3)*1e5+floor(a.z/3);const l=this.hg.get(k);l?l.push(a):this.hg.set(k,[a]);}}
    for(const m of this.M)m.n=0;const vis=this.vis=[];let row=0,dead=0;const far=this.rad*1.12;
    for(const a of this.a){a.n=(a.n||floor(random()*4))+1;a.age+=dt;const dx=a.x-c.x,dz=a.z-c.z,d=a.dd=hypot(dx,dz);if(!inside){if(a.mode==='walk')this.walk(a,dt,c);else if(a.mode==='follow')this.follow(a,dt);if(a.mode!=='spot'&&(d>far||a.dead)){a.dead=1;dead=1;continue;}}else if(a.mode==='stroll')this.stroll(a,dt);
      if(a.mode==='walk'&&!a.pause&&a.v>.2)this.set(a,this.gait(a));
      // fase del ciclo: ligada a la distancia recorrida para que no patinen los pies
      const ch=this.ch[a.L.ci],k=ch.clip(a.clip);if(k.stride)a.ph+=a.v*dt/(k.stride*a.L.sc);else a.ph+=dt/k.dur;a.ph-=floor(a.ph);if(a.bl>0)a.bl=max(0,a.bl-dt*3.2);
      if(a.lk>0)a.lk-=dt;const vs=this._s||(this._s=new THREE.Sphere(new THREE.Vector3(),1.25));vs.center.set(a.x,a.y+.9,a.z);if(d>5&&!this.fr.intersectsSphere(vs))continue;if(row>=this.N)continue;vis.push(a);
      const o=row*256,P=this.pal,n=k.n,f=a.ph*n,i0=floor(f)%n,fr=f-floor(f),m=k.m,q0=i0*252,q1=q0+252;
      if(d>45&&!a.bl){for(let i=0;i<252;i++)P[o+i]=m[(fr<.5?q0:q1)+i];}else for(let i=0;i<252;i++)P[o+i]=m[q0+i]+(m[q1+i]-m[q0+i])*fr;
      if(a.bl>0&&a.cb){const kb=ch.clip(a.cb),mb=kb.m,qb=(floor(a.pb*kb.n)%kb.n)*252,e=a.bl*a.bl*(3-2*a.bl);for(let i=0;i<252;i++)P[o+i]+=(mb[qb+i]-P[o+i])*e;}
      // gira la cabeza hacia el jugador si está cerca
      let ty=0;if(d<4.5&&!/hone|photo|pray|Write/.test(a.clip)&&(a.lk>0||a.L.seed>.35)||a.lk>0){let e=atan2(-dx,-dz)-a.yaw;e-=Math.round(e/TAU)*TAU;if(abs(e)<1.7)ty=max(-1.05,min(1.05,e));}a.hy=(a.hy||0)+(ty-(a.hy||0))*min(1,dt*4);
      if(abs(a.hy)>.01)for(const [b,s] of[[3,.4],[4,1]]){const J=ch.J[4-1],h=o+b*12,C=cos(a.hy*s),S=sin(a.hy*s),px=P[o+36]*J[0]+P[o+37]*J[1]+P[o+38]*J[2]+P[o+39],pz=P[o+44]*J[0]+P[o+45]*J[1]+P[o+46]*J[2]+P[o+47];if(b===3){a._px=px;a._pz=pz;}for(let i=0;i<4;i++){const u=P[h+i]-(i===3?a._px:0),v=P[h+8+i]-(i===3?a._pz:0);P[h+i]=u*C+v*S+(i===3?a._px:0);P[h+8+i]=v*C-u*S+(i===3?a._pz:0);}}
      let l=d<(this.d0||9)?0:d<32?1:2,M=this.M[a.L.ci*3+l];while(M.n>=M.cap&&l<2)M=this.M[a.L.ci*3+ ++l];if(M.n>=M.cap)continue;const j=M.n++*4,[A,B_,C_]=M.A,fl=this.flags(a),L=a.L,fade=a.spot||a.age>.4||this.key===undefined?1:1;
      A.array[j]=a.x;A.array[j+1]=a.y;A.array[j+2]=a.z;A.array[j+3]=a.yaw;B_.array[j]=row;B_.array[j+1]=L.sc*fade;B_.array[j+2]=fl;B_.array[j+3]=ch.layer;C_.array[j]=L.up;C_.array[j+1]=L.lo;C_.array[j+2]=L.ha;C_.array[j+3]=fl&UMB?L.ump:L.acc;row++;}
    if(dead)this.a=this.a.filter(a=>!a.dead);
    for(const m of this.M){m.q.geometry.instanceCount=m.n;m.q.visible=m.n>0;if(m.n)for(const a of m.A){a.clearUpdateRanges();a.addUpdateRange(0,m.n*4);a.needsUpdate=true;}}
    this.count=this.a.length;this.pt.needsUpdate=true;}
  // fila de revisión: todos los personajes con un clip
  lineup(x,z,clip='idle',fl){this.on=true;this.a=[];this.near=[];this.cum=[];this.target=()=>0;this.refresh=()=>{};this.ch.forEach((c,i)=>{const a=this.person({x:x+(i-(this.ch.length-1)/2)*.95,z,mode:'spot',spot:{id:-1},kind:'x',ci:i});a.y=W.hz(a.x,z);a.clip=Array.isArray(clip)?clip[i%clip.length]:clip;if(fl!==undefined)a.L.fl=fl;this.a.push(a);});}
}
