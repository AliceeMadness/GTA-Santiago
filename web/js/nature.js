import * as THREE from 'three';
import {G,L,uber,Builder,addU,hash,rgb} from './core.js';
import {hz,D,inst,X0,Y0,TS} from './world.js';
// Instancias que solo existen alrededor de la cámara
export class NearInst{
  constructor(scene,parts,data,{R=150,rmin=0,max=4000,shadow=true,st=6,cell=64}={}){Object.assign(this,{R,rmin,max,st,cell,data});this.grid=new Map();this.last=new THREE.Vector3(1e9,0,0);
    const n=data.length/st;for(let i=0;i<n;i++){const k=Math.floor(data[i*st]/cell)*10000+Math.floor(data[i*st+2]/cell);let a=this.grid.get(k);if(!a)this.grid.set(k,a=[]);a.push(i);}
    this.max=max=Math.min(max,n||1);this.ms=parts.map(([g,m])=>{const q=new THREE.InstancedMesh(g,m,max);q.count=0;q.frustumCulled=false;q.castShadow=shadow;q.receiveShadow=true;q.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(q);return q;});}
  setColors(f){this.cf=f;for(const m of this.ms)m.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(this.max*3).fill(1),3);return this;}
  update(c){if(this.last.distanceTo(c)<Math.min(12,this.R*.12))return;this.last.copy(c);const {R,rmin,cell,st,data:d}=this;let n=0;const r=Math.ceil(R/cell),ci=Math.floor(c.x/cell),cj=Math.floor(c.z/cell);
    const A=this.ms[0].instanceMatrix.array;
    // de dentro afuera: si se llena el cupo, se pierde lo lejano
    for(let q=0;q<=r&&n<this.max;q++)for(let i=-q;i<=q;i++)for(let j=-q;j<=q;j+=(Math.abs(i)===q?1:2*q)||1){const l=this.grid.get((ci+i)*10000+cj+j);if(!l)continue;for(const k of l){if(n>=this.max)break;const o=k*st,x=d[o],y=d[o+1],z=d[o+2],dd=Math.hypot(x-c.x,z-c.z,(y-c.y));if(dd>R||dd<rmin)continue;
      const cs=Math.cos(d[o+3]),sn=Math.sin(d[o+3]),sx=d[o+4],sy=d[o+5],m=n*16;A[m]=cs*sx;A[m+1]=0;A[m+2]=-sn*sx;A[m+3]=0;A[m+4]=0;A[m+5]=sy;A[m+6]=0;A[m+7]=0;const sz=this.szx?sx:1;A[m+8]=sn*sz;A[m+9]=0;A[m+10]=cs*sz;A[m+11]=0;A[m+12]=x;A[m+13]=y;A[m+14]=z;A[m+15]=1;
      if(this.cf){const q=this.cf(k);for(const M of this.ms)M.instanceColor.array.set(q,n*3);}n++;}}
    this.ms.forEach((M,i)=>{if(i)M.instanceMatrix.array.set(A.subarray(0,n*16));M.count=n;M.instanceMatrix.needsUpdate=true;if(M.instanceColor)M.instanceColor.needsUpdate=true;});}
}
// ---------- hojas ----------
function leafTex(kind){const S=512,c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d');let s=kind*99+1;const r=()=>hash(s++,kind);
  const pal=[['#5d7a34','#6d8b3e','#4c682b','#7d9a4a'],['#6f8660','#7f9670','#5c7450','#8b9c76'],['#3f5c34','#4b6a3a','#35502c','#557544'],['#33502f','#3d5c36','#2a4527','#466839'],['#6b8a3a','#7b9a45','#5a7730','#8dab55'],['#2f5227','#3a6130','#26451f','#4a7a3c'],['#5a7a38','#6b8c42','#4b692e','#7c9b50']][kind];
  for(let i=0;i<(kind===2||kind===3?1250:820);i++){const a=r()*6.283,d=Math.sqrt(r())*S*.44,px=S/2+Math.cos(a)*d,py=S/2+Math.sin(a)*d;x.save();x.translate(px,py);x.rotate(r()*6.283);x.fillStyle=pal[Math.floor(r()*4)];x.globalAlpha=1;x.beginPath();const l=kind===1?15:kind===2||kind===3?13:10+r()*5,w=kind===1?3:kind===2||kind===3?1.6:kind===4?7:5;x.ellipse(0,0,l,w,0,0,7);x.fill();x.restore();}
  if(kind===5)for(let i=0;i<9;i++){x.fillStyle=r()<.6?'#c23048':'#e8dede';x.beginPath();x.arc(S*(.2+r()*.6),S*(.2+r()*.6),8,0,7);x.fill();}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;}
function palmTex(){const c=document.createElement('canvas');c.width=128;c.height=512;const x=c.getContext('2d');x.strokeStyle='#5f7d35';x.lineWidth=5;x.beginPath();x.moveTo(64,512);x.lineTo(64,10);x.stroke();for(let i=0;i<70;i++){const y=490-i*6.9,l=58*Math.sin(Math.PI*(.12+.85*i/70));for(const s of[-1,1]){x.strokeStyle=i%3?'#6b8a3c':'#557030';x.lineWidth=3.4;x.beginPath();x.moveTo(64,y);x.lineTo(64+s*l,y-22);x.stroke();}}const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;}
function leafMat(t){const m=new THREE.MeshStandardMaterial({map:t,alphaTest:.42,side:THREE.DoubleSide,roughness:.75});m.onBeforeCompile=sh=>{sh.uniforms.uTime=G.uTime;
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float uTime;varying float vAo;').replace('#include <begin_vertex>','#include <begin_vertex>\nvAo=clamp(length(vec3(position.x,(position.y-.62)*.8,position.z))*2.6,.35,1.);{vec3 ip=instanceMatrix[3].xyz;float s=sin(uTime*1.7+ip.x+position.y*6.+position.x*9.);transformed.x+=s*.006*position.y;transformed.z+=cos(uTime*1.3+ip.z+position.z*9.)*.006*position.y;}');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying float vAo;').replace('#include <color_fragment>','#include <color_fragment>\nif(length(vViewPosition)<1.3)discard;diffuseColor.rgb*=vAo*.74;').replace('#include <normal_fragment_begin>','float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;');};return m;}
// árbol normalizado a altura 1
function treeGeo(k){const b=new Builder(),P=[],N=[],U=[];let s=k*50+3;const r=()=>hash(s++,k+2);b.mat([0x6b5a45,0xb0a48c,0x6d4c36,0x5e4a38,0x9d9076,0x5a4a3a,0x6f6250][k],L.BARK);
  const card=(x,y,z,w,h,n)=>{const a=r()*6.28,t=(r()-.5)*1.5,c=Math.cos(a),q=Math.sin(a);const X=[c*w/2,0,q*w/2],Y=[-q*Math.sin(t)*h/2,Math.cos(t)*h/2,c*Math.sin(t)*h/2];const v=(i,j)=>{P.push(x+X[0]*i+Y[0]*j,y+X[1]*i+Y[1]*j,z+X[2]*i+Y[2]*j);N.push(...n);U.push((i+1)/2,(j+1)/2);};v(-1,-1);v(1,-1);v(1,1);v(-1,-1);v(1,1);v(-1,1);};
  const limb=(a,b_,r0,r1)=>{const d=new THREE.Vector3(...b_).sub(new THREE.Vector3(...a)),l=d.length();const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());b.st.push(new THREE.Matrix4().compose(new THREE.Vector3(...a),q,new THREE.Vector3(1,1,1)));b.cyl(0,0,0,r0,r1,l,6);b.pop();};
  if(k===6){limb([0,0,0],[.01,.78,0],.035,.028);for(let i=0;i<22;i++){const a=i*2.4,e=.55-i*.05,l=.34;for(let j=0;j<4;j++){const p=(q)=>{const rr=l*q,y=.8+Math.sin(e)*rr-q*q*.17;return[Math.cos(a)*rr*Math.cos(e*.6),y,Math.sin(a)*rr*Math.cos(e*.6)];};const A=p(j/4),B=p((j+1)/4),w=.05,sx=-Math.sin(a)*w,sz=Math.cos(a)*w;const v=(q,s_,u,vv)=>{P.push(q[0]+sx*s_,q[1],q[2]+sz*s_);N.push(0,1,0);U.push(u,vv);};v(A,-1,0,j/4);v(A,1,1,j/4);v(B,1,1,(j+1)/4);v(A,-1,0,j/4);v(B,1,1,(j+1)/4);v(B,-1,0,(j+1)/4);}}}
  else{const T=[[.4,.7,.35,.28],[.5,.76,.17,.24],[.5,.8,.24,.18],[.05,.5,.17,.5],[.35,.67,.38,.31],[.12,.55,.4,.44]][k];const [th,cy,rx,ry]=T;limb([0,0,0],[.01,th,.01],k===1?.018:.032,k===1?.014:.022);limb([.01,th,.01],[0,cy+ry*.5,0],.02,.006);
    for(let i=0;i<(k===3?0:6);i++){const a=i*1.05+r(),h=th*(.85+r()*.3);limb([0,h,0],[Math.cos(a)*rx*.65,cy+(r()-.5)*ry*.8,Math.sin(a)*rx*.65],.013,.004);}
    const n=[125,64,70,90,120,80][k];const cs=[.21,.2,.22,.17,.22,.24][k];
    for(let i=0;i<n;i++){const y=1-2*(i+.5)/n,a=i*2.39996,q=Math.sqrt(1-y*y),rr=.62+.38*r();let R=1;if(k===3)R=(1-(y+1)/2)*1.05+.06;const lump=1+.16*Math.sin(a*2+k)+.1*Math.sin(y*7);const nx=Math.cos(a)*q,nz=Math.sin(a)*q;const px=k===3?Math.cos(a)*rx*R*rr:nx*rx*rr*lump,pz=k===3?Math.sin(a)*rx*R*rr:nz*rx*rr*lump;const l=Math.hypot(nx,y+.35,nz);card(px,cy+y*ry*(k===3?.94:rr),pz,cs*(.8+r()*.5)*(k===3?.7+R*.5:1),cs*(.8+r()*.5)*(k===3?1.1:1),[nx/l,(y+.35)/l,nz/l]);}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));return [b.build(),g];}
export function buildTrees(scene,ren,um){
  const T=D.trees,n=T.length/5,near=[],by=[[],[],[],[],[],[],[]];
  for(let i=0;i<n;i++){const o=i*5;by[T[o+4]].push(T[o],T[o+2],-T[o+1],hash(i)*6.28,T[o+3],T[o+3]);}
  const S=256,rt=new THREE.WebGLRenderTarget(S*7,S*2,{samples:4,colorSpace:THREE.SRGBColorSpace,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,anisotropy:4});
  const sc=new THREE.Scene(),cam=new THREE.OrthographicCamera(-.5,.5,1.04,0,-3,3);ren.setRenderTarget(rt);ren.setClearColor(0x4c6630,0);ren.clear();ren.autoClear=false;const tm=ren.toneMapping;ren.toneMapping=THREE.NoToneMapping;
  by.forEach((d,k)=>{const [tg,lg]=treeGeo(k),lt=k===6?palmTex():leafTex(k),lm=leafMat(lt);
    const N=new NearInst(scene,[[tg,um],[lg,lm]],new Float32Array(d),{R:G.uTreeR.value,max:2600,cell:48});N.szx=true;near.push(N);
    sc.clear();sc.add(new THREE.Mesh(lg,new THREE.MeshBasicMaterial({map:lt,alphaTest:.4,side:2})));const bm=new THREE.MeshBasicMaterial({color:[0x6b5a45,0xb0a48c,0x6d4c36,0x5e4a38,0x9d9076,0x5a4a3a,0x6f6250][k]});sc.add(new THREE.Mesh(tg,bm));rt.viewport.set(S*k,0,S,S*2);rt.scissor.set(S*k,0,S,S*2);rt.scissorTest=true;ren.setRenderTarget(rt);ren.render(sc,cam);});
  rt.scissorTest=false;rt.viewport.set(0,0,S*7,S*2);ren.setRenderTarget(null);ren.autoClear=true;ren.toneMapping=tm;ren.setClearColor(0,1);
  // carteles lejanos
  const bm=new THREE.MeshStandardMaterial({map:rt.texture,alphaTest:.35,roughness:.9,side:THREE.DoubleSide});bm.onBeforeCompile=sh=>{addU(sh);
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 ip;attribute float ik;uniform vec3 uCam;uniform float uTreeR;varying vec2 vQ;varying float vS;')
     .replace('#include <uv_vertex>','vMapUv=vec2((ik+(position.x+.5)*.98+.01)/7.,position.y);vQ=position.xy;')
     .replace('#include <beginnormal_vertex>','vec3 tc=uCam-ip.xyz;vec3 rt=normalize(vec3(tc.z,0.,-tc.x)+1e-5);vec3 fw=normalize(vec3(tc.x,0.,tc.z)+1e-5);vec3 objectNormal=normalize(rt*position.x*1.6+vec3(0,1,0)*(position.y-.25)*1.1+fw*.55);')
     .replace('#include <begin_vertex>','float dd=length(tc);float hh=dd<uTreeR*.97?0.:ip.w*1.04;vec3 transformed=ip.xyz+rt*position.x*hh/1.04+vec3(0,position.y*hh,0);vS=.82+.3*fract(ip.x*7.13+ip.z*3.7);');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vQ;varying float vS;').replace('#include <color_fragment>','diffuseColor.rgb*=vS*mix(.34,.72,smoothstep(.1,.9,vQ.y));').replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;');};
  const tiles=new Map();for(let i=0;i<n;i++){const o=i*5,k=Math.floor((T[o]-X0)/1024)*100+Math.floor((T[o+1]-Y0)/1024);let t=tiles.get(k);if(!t)tiles.set(k,t=[[],[]]);t[0].push(T[o],T[o+2],-T[o+1],T[o+3]);t[1].push(T[o+4]);}
  const q=new THREE.PlaneGeometry(1,1).translate(0,.5,0);
  for(const [k,[a,b]] of tiles){const g=new THREE.InstancedBufferGeometry();g.index=q.index;for(const e of['position','normal','uv'])g.setAttribute(e,q.attributes[e]);g.setAttribute('ip',new THREE.InstancedBufferAttribute(new Float32Array(a),4));g.setAttribute('ik',new THREE.InstancedBufferAttribute(new Float32Array(b),1));g.instanceCount=b.length;
    const cx=X0+(Math.floor(k/100)+.5)*1024,cy=Y0+(k%100+.5)*1024;g.boundingSphere=new THREE.Sphere(new THREE.Vector3(cx,hz(cx,-cy)+10,-cy),800);const m=new THREE.Mesh(g,bm);m.receiveShadow=false;scene.add(m);}
  return near;
}
// ---------- mobiliario ----------
const mk=f=>{const b=new Builder();f(b);return b.build();};
function carGeo(lo){return mk(b=>{const w=1.78;
    const body=[[-2.1,.34],[-2.14,.62],[-2.08,.9],[-1.95,.98],[-1.1,1.0],[1.0,.95],[1.75,.84],[2.08,.68],[2.12,.36]],cab=[[-2.0,.95],[-1.62,1.42],[-1.2,1.5],[-.1,1.5],[.35,1.42],[1.12,.93]];
    b.mat([1,1,1],L.GLASS);b.lay=L.PLAIN;b.ext(0,0,0,body,w);b.ext(0,0,0,cab,w-.26);
    b.mat(0x0b0d10,L.GLASS);b.ext(0,0,0,[[-1.72,1.0],[-1.45,1.38],[-1.2,1.43],[-.1,1.43],[.28,1.36],[.86,.98]],w-.22);
    b.quad([1.1,.98,.7],[1.1,.98,-.7],[.44,1.41,-.62],[.44,1.41,.62]);b.quad([-1.99,.99,-.68],[-1.99,.99,.68],[-1.66,1.4,.6],[-1.66,1.4,-.6]);
    if(!lo){b.mat([1,1,1],L.PLAIN);for(const s of[-1,1]){b.box(-.42,.98,s*.79,.07,.44,.03);b.box(-1.3,.98,s*.78,.09,.42,.03);b.box(.7,.98,s*.98,.2,.13,.16);}
      b.mat(0x111214,L.PLAIN);for(const x of[-1.32,1.32])for(const s of[-1,1]){b.push(x,.32,s*.8,0,1,Math.PI/2);b.cyl(0,-.11,0,.33,.33,.22,16);b.mat(0x9a9da1,L.METAL).cyl(0,s>0?.1:-.115,0,.2,.2,.02,10).mat(0x111214,L.PLAIN);b.pop();}
      b.box(0,.2,0,3.9,.2,1.6);b.mat(0xf2f4f0,L.GLASS+2);for(const s of[-.62,.62])b.box(2.02,.62,s,.1,.15,.38);b.mat(0xd01616,L.PLAIN);for(const s of[-.68,.68])b.box(-2.1,.68,s,.05,.2,.32);b.mat(0xe8e8e8,L.PLAIN).box(-2.14,.48,0,.02,.12,.52).box(2.12,.42,0,.02,.11,.52);}
    else{b.mat(0x111214,L.PLAIN);for(const x of[-1.32,1.32])b.box(x,0,0,.6,.6,1.74);}});}
export const lampPts=[],tables=[];
export function buildProps(scene,um){
  const P=D.props,A=[];const f=(a,dy=0,s=1)=>{const o=[];for(const p of a)o.push(p[0],hz(p[0],-p[1])+dy,-p[1],p[2]||0,s,s);return new Float32Array(o);};
  const add=(g,d,o)=>{const n=new NearInst(scene,[[g,um]],d,o);A.push(n);return n;};
  const cc=[[.82,.82,.82],[.8,.8,.8],[.35,.36,.38],[.02,.02,.025],[.12,.13,.15],[.35,.02,.02],[.02,.06,.2],[.45,.46,.48],[.05,.12,.09],[.5,.42,.3]],cf=k=>cc[Math.floor(hash(k,3)*10)],cd=f(P.car);
  add(carGeo(false),cd,{R:110,max:900}).setColors(cf);add(carGeo(true),cd,{R:650,rmin:110,max:6500,shadow:false,cell:96}).setColors(cf);
  // farola de brazo
  add(mk(b=>{b.mat(0x4a5054,L.METAL);b.cyl(0,0,0,.13,.1,.9,8).cyl(0,.9,0,.07,.045,6.6,8);b.push(0,7.45,0,0,1,0,-.06).box(.75,0,0,1.6,.07,.07).pop();b.box(1.55,7.36,0,.7,.12,.26);b.mat(0xffd9a0,L.GLASS+2).box(1.55,7.33,0,.56,.03,.2);}),f(P.lamp),{R:420,max:1500,shadow:false});
  for(const p of P.lamp)lampPts.push(p[0]+Math.cos(p[2])*1.5,hz(p[0],-p[1])+7.1,-p[1]-Math.sin(p[2])*1.5);
  // farol compostelano en fachada
  for(const v of D.pasLamps||[])lampPts.push(v);
  const ld=[];for(const i of inst.lan){ld.push(i[0],i[1],i[2],i[3],1,1);lampPts.push(i[0]+Math.sin(i[3])*.9,i[1]+.3,i[2]+Math.cos(i[3])*.9);}
  add(mk(b=>{b.mat(0x17191a,L.PLAIN);b.box(0,.5,.3,.05,.05,.7);b.box(0,.1,0,.08,.55,.04);b.push(0,.3,.3,0,1,-.7).box(0,0,0,.03,.45,.03).pop();b.cyl(0,.02,.65,.09,.17,.05,6).cyl(0,.4,.65,.2,.04,.14,6);for(let i=0;i<6;i++){const a=i*1.047;b.box(Math.sin(a)*.14,.05,.65+Math.cos(a)*.14,.02,.36,.02);}b.mat(0xffc880,L.GLASS+2).cyl(0,.07,.65,.09,.13,.32,6);}),new Float32Array(ld),{R:150,max:500,shadow:false});
  // balcones
  const bd=a=>{const o=[];for(const i of a)o.push(i[0],i[1],i[2],i[3],i[4],1);return new Float32Array(o);};
  add(mk(b=>{b.mat(rgb(158,148,128),L.FINE);b.box(0,-.16,.36,1,.16,.74);b.box(-.36,-.42,.2,.08,.28,.36).box(.36,-.42,.2,.08,.28,.36);b.mat(0x101213,L.PLAIN);b.box(0,.98,.7,1,.05,.045);b.box(0,.08,.7,1,.025,.03);for(let i=0;i<=15;i++)b.box(-.49+i*.0653,.02,.7,.011,.97,.02);for(const s of[-.49,.49]){b.box(s,.98,.36,.02,.05,.7);for(let i=0;i<6;i++)b.box(s,.02,.06+i*.115,.011,.97,.018);}}),bd(inst.balc),{R:170,max:3500});
  add(mk(b=>{b.mat(rgb(205,198,184),L.PLASTER);b.box(0,-.2,.55,1,.2,1.1);b.mat(rgb(196,188,172),L.PLASTER).box(0,0,1.06,1,.42,.07);b.mat(0x6b7074,L.METAL);b.box(0,1.0,1.06,1,.05,.05).box(0,.75,1.06,1,.025,.025).box(0,.58,1.06,1,.025,.025);for(const s of[-.49,-.16,.16,.49])b.box(s,.42,1.06,.015,.6,.04);for(const s of[-.49,.49]){b.box(s,1,.55,.02,.05,1.05);b.mat(rgb(196,188,172),L.PLASTER).box(s,0,.55,.02,.9,1.05).mat(0x6b7074,L.METAL);}}),bd(inst.balcS),{R:220,max:4200});
  // banco, papelera, contenedores...
  add(mk(b=>{b.mat(0x7a5a3a,L.WOOD);for(let i=0;i<4;i++)b.box(0,.43,-.18+i*.13,1.8,.04,.1);for(let i=0;i<3;i++)b.push(0,.56+i*.14,-.27-i*.03,0,1,-.2).box(0,0,0,1.8,.1,.035).pop();b.mat(0x1c1f20,L.METAL);for(const s of[-.75,.75]){b.box(s,0,-.05,.06,.43,.45).box(s,.43,-.28,.05,.5,.05);}}),f(P.bench),{R:130,max:400});
  add(mk(b=>{b.mat(0x2d4a3a,L.METAL).cyl(0,.15,0,.2,.24,.75,12);b.mat(0x202425,L.METAL).cyl(0,0,0,.05,.05,.2,6).cyl(0,.9,0,.26,.26,.05,12);}),f(P.bin||[]),{R:110,max:200});
  const cl=[[.05,.16,.07],[.05,.12,.35],[.6,.42,.03],[.1,.1,.1],[.25,.13,.05]];
  add(mk(b=>{b.mat([1,1,1],L.PLAIN).box(0,.15,0,1.7,1.15,1.05).push(0,1.3,0,Math.PI/2).gable(0,0,0,1.1,.28,1.75).pop();b.mat(0x0a0a0a,L.PLAIN);for(const s of[-.7,.7])b.box(s,0,0,.14,.16,.8);}),f(P.cont),{R:200,max:300}).setColors(k=>cl[Math.floor(hash(k,9)*5)]);
  add(mk(b=>{b.mat(0x50575b,L.METAL);for(const s of[-1.9,1.9]){b.box(s,0,-.5,.08,2.4,.08);b.box(s,0,.5,.06,2.4,.06);}b.box(0,2.4,.05,4.2,.1,1.5);b.mat(0x9fc0c6,L.GLASS).box(0,.3,-.5,3.7,1.9,.03).box(-1.9,.3,0,.03,1.9,.9);b.mat(0x8a6a44,L.WOOD).box(0,.45,-.25,2.6,.05,.35);b.mat(0xf4f6f8,L.EMIT).lay=L.GLASS+2;b.box(1.9,.4,0,.06,1.75,1.0);b.mat(0x1f6fb0,L.PLAIN).box(-2.3,0,.4,.07,2.9,.07).box(-2.3,2.5,.4,.5,.5,.06);}),f(P.bus),{R:260,max:120});
  add(mk(b=>{b.mat(0x25282a,L.METAL).cyl(0,0,0,.09,.06,3.2,8).box(0,2.5,.12,.3,.9,.2);[[.9,.05,.04],[.35,.2,.02],[.03,.35,.12]].forEach((c,i)=>{b.mat(c,L.EMIT).lay=i===2?L.EMIT:L.PLAIN;b.push(0,3.2-i*.27-.02,.23,0,1,Math.PI/2).cyl(0,0,0,.09,.09,.02,10).pop();});}),f(P.sig),{R:200,max:80});
  add(mk(b=>{b.mat(0x55534e,L.FINE).cyl(0,0,0,.13,.11,.8,10).sph(0,.82,0,.125,10);}),f(P.bol||[]),{R:120,max:200});
  add(mk(b=>{b.mat(0xe0a800,L.PLAIN).cyl(0,0,0,.28,.28,1.15,14).dome(0,1.15,0,.3,.2,14).mat(0x222222,L.PLAIN).box(0,1.0,.27,.3,.04,.03);}),f(P.post||[]),{R:120,max:60});
  add(mk(b=>{b.mat(rgb(150,142,125),L.STONE).box(0,0,0,.5,1.1,.4).box(0,1.1,0,.6,.12,.5).box(0,0,.45,.6,.4,.5).mat(0x77705a,L.METAL).box(0,.8,.25,.05,.05,.15);}),f(P.tap||[]),{R:120,max:200});
  add(mk(b=>{b.mat(rgb(150,142,125),L.STONE);b.lathe(0,0,0,[[1.9,0],[1.9,.65],[1.65,.68],[1.6,.45],[0,.45]],20);b.lathe(0,.45,0,[[.35,0],[.22,.3],[.18,1.1],[.85,1.35],[.9,1.45],[.2,1.4],[.14,2],[.4,2.15],[.05,2.2]],14);b.mat(0x35504e,L.GLASS).cyl(0,.5,0,1.62,1.62,.04,20);}),f(P.font),{R:200,max:60});
  add(mk(b=>{b.mat(rgb(150,142,125),L.STONE);for(let i=0;i<3;i++)b.cyl(0,i*.25,0,1.3-i*.35,1.3-i*.35,.25,8);b.cyl(0,.75,0,.14,.11,2.6,8).box(0,3.35,0,.36,.25,.36).box(0,3.6,0,.13,.95,.13).box(0,4.05,0,.68,.13,.13);}),f(P.cruc||[]),{R:220,max:60});
  add(mk(b=>{b.mat(rgb(160,152,135),L.FINE).box(0,0,0,1.3,.3,1.3).box(0,.3,0,.95,1.3,.95).box(0,1.6,0,1.15,.12,1.15);b.mat(0x3d4a40,L.METAL).statue(0,1.72,0,2);}),f(P.stat),{R:220,max:60});
  // terrazas de bares en zona peatonal
  const tt=tables,par=[];for(const p of D.poi)if((p[4]==='bar'||p[4]==='rest')&&Math.hypot(p[0],p[1])<900&&hash(p[0],p[1])<.55)for(let i=-1;i<=1;i++){const x=p[0]+p[2]*2.3-p[3]*i*2.1,y=p[1]+p[3]*2.3+p[2]*i*2.1;tt.push([x,y,hash(x,y)*3]);if(i)par.push([x,y,0]);}
  add(mk(b=>{b.mat(0xb8bcc0,L.METAL).cyl(0,0,0,.22,.2,.03,12).cyl(0,0,0,.03,.03,.72,6).cyl(0,.72,0,.35,.35,.03,16);for(let i=0;i<3;i++){b.push(0,0,0,i*2.09).push(0,0,.68);b.mat(0x7a4a2c,L.WOOD).box(0,.44,0,.42,.04,.42).push(0,.5,.2,0,1,.15).box(0,0,0,.42,.42,.03).pop();b.mat(0x9a9ea2,L.METAL);for(const u of[-.18,.18])for(const v of[-.18,.18])b.box(u,0,v,.025,.44,.025);b.pop().pop();}}),f(tt),{R:110,max:300});
  const pc=[[.75,.7,.6],[.45,.04,.04],[.05,.17,.1],[.8,.78,.72]];add(mk(b=>{b.mat(0x8f8f8f,L.METAL).cyl(0,0,0,.03,.03,2.6,6);b.mat([1,1,1],L.PLAIN).pyr(0,2.15,0,2.7,.55);b.mat([.55,.55,.55],L.PLAIN).push(0,2.15,0,0,[1,-1,1]).pyr(0,-.02,0,2.7,-.5).pop();}),f(par),{R:170,max:200}).setColors(k=>pc[Math.floor(hash(k,1)*4)]);
  return A;
}
// ---------- rótulos ----------
const SS={butcher:['#7a1512','#fff4e6'],bakery:['#5b3717','#f8e6c4'],confectionery:['#5b3717','#f8e6c4'],pastry:['#5b3717','#f8e6c4'],greengrocer:['#2f5c22','#ffffff'],seafood:['#12456b','#ffffff'],florist:['#3c5a3a','#fbe9ee'],hairdresser:['#1e1e22','#f0e6d2'],beauty:['#6b3a52','#fdeff4'],jewelry:['#1c1c1c','#e4c878'],clothes:['#26262a','#ffffff'],shoes:['#3a2a20','#f4ecd8'],optician:['#0f4f66','#ffffff'],gift:['#8a4a12','#fff2d8'],tobacco:['#6b1f12','#f7d64a'],deli:['#4a3216','#f4e2b8'],wine:['#4a1024','#f4e2d0'],hardware:['#a34310','#ffffff'],electronics:['#143c78','#ffffff'],furniture:['#4a4034','#f6efe2'],laundry:['#1c6f8c','#ffffff'],pet:['#3f6b2a','#ffffff']};
const SC={bar:['#2c1a10','#f2dfb8'],rest:['#5a1412','#f7ead2'],shop:['#15324a','#ffffff'],pharm:['#0c6b35','#ffffff'],bank:['#12386b','#ffffff'],super:['#b3202a','#ffffff'],book:['#3c2a4d','#f4ecd8'],hotel:['#22303a','#e9d8a6'],uni:['#7a1f2b','#ffffff'],church:['#5a5140','#f4ecd8'],museum:['#222222','#ffffff'],lib:['#7a1f2b','#ffffff'],school:['#27506b','#ffffff'],hosp:['#0e5c86','#ffffff'],civic:['#1f4e79','#ffffff'],theatre:['#4a1230','#f7e3b0'],market:['#4b4a35','#f4ecd8']};
export class Signs{constructor(scene){this.s=scene;this.m=new Map();this.g=new THREE.PlaneGeometry(1,1);this.last=new THREE.Vector3(1e9,0,0);}
  update(c){if(this.last.distanceTo(c)<8&&!this.more)return;this.more=false;let q=3;this.last.copy(c);const N=[];D.poi.forEach((p,i)=>{const d=Math.hypot(p[0]-c.x,-p[1]-c.z);if(d<95&&!p.mudo)N.push([d,i]);});N.sort((a,b)=>a[0]-b[0]);const want=new Set(N.slice(0,90).map(q=>q[1]));
    for(const [i,m] of this.m)if(!want.has(i)){this.s.remove(m);m.material.map.dispose();m.material.dispose();this.m.delete(i);}
    for(const i of want)if(!this.m.has(i)){if(q--<=0){this.more=true;break;}const p=D.poi[i],[bg,fg]=p[4]==='shop'&&SS[p[8]]||SC[p[4]]||SC.shop,cv=document.createElement('canvas');cv.width=512;cv.height=80;const x=cv.getContext('2d');x.fillStyle=bg;x.fillRect(0,0,512,80);x.strokeStyle=fg;x.globalAlpha=.5;x.lineWidth=3;x.strokeRect(6,6,500,68);x.globalAlpha=1;x.fillStyle=fg;x.textAlign='center';x.textBaseline='middle';let f=46;const ff=['Georgia','Trebuchet MS','Palatino Linotype','Verdana'][Math.floor(hash(i)*4)];do{x.font=`bold ${f}px ${ff}`;f-=2;}while(x.measureText(p[5]).width>470&&f>14);x.fillText(p[5],256,42);
      const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;const m=new THREE.Mesh(this.g,new THREE.MeshStandardMaterial({map:t,roughness:.5,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.05+G.uNight.value*.7}));const b=D.b[p[6]],w=p.foto?1.5:Math.min(p[7]-.3,3.4);m.scale.set(w,w*80/512,1);const o=p.foto?.95:.09;m.position.set(p[0]+p[2]*o,b.z+Math.min(b.gf-.42,3.35),-p[1]-p[3]*o);m.rotation.y=Math.atan2(p[2],-p[3]);if(p.foto){m.rotation.y+=Math.PI/2;const k=m.clone();k.rotation.y=Math.PI;k.position.set(0,0,-.01);k.scale.set(1,1,1);m.add(k);}this.s.add(m);this.m.set(i,m);}}
}
