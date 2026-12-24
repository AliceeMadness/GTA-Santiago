import * as THREE from 'three';
import {G,L,GLSL,addU,uber,Builder,Buf,batch,gzjson,hash,rgb,arcPts} from './core.js';
import {facadeMaterial} from './facade.js';
import {pared,repartir,reg,BAJOS,PUERTAS,PIEZAS} from './ocos.js';
export const X0=-3328,Y0=-3072,X1=4096,Y1=3072,TS=256,NX=29,NY=24;
const W=(X1-X0)/4+1,HH=(Y1-Y0)/4+1;let H;
// altura del terreno en coordenadas de mundo (x, z=-norte); idéntica a la malla
export function hz(x,z){const fx=Math.min(Math.max((x-X0)/4,0),W-1.001),fy=Math.min(Math.max((-z-Y0)/4,0),HH-1.001),i=fx|0,j=fy|0,u=fx-i,v=fy-j,k=j*W+i,a=H[k]/100,b=H[k+1]/100,c=H[k+W]/100,d=H[k+W+1]/100;return u+v<=1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v);}
// deja a nivel un rectángulo del relieve (x,z del mapa)
export function allana(x0,x1,z0,z1,h){for(let j=Math.ceil((-z1-Y0)/4);j<=(-z0-Y0)/4;j++)for(let i=Math.ceil((x0-X0)/4);i<=(x1-X0)/4;i++)H[j*W+i]=h*100;}
export const D={};let GP;
export async function loadData(onp){
  let k=0;const t=p=>p.then(r=>{onp&&onp(++k/10);return r;});
  const [h,b,r,p,q,tr,pas,fot,cam,gp]=await Promise.all([t(fetch('data/height.bin').then(r=>r.arrayBuffer())),t(gzjson('data/buildings.json.gz')),t(gzjson('data/roads.json.gz')),t(gzjson('data/props.json.gz')),t(gzjson('data/poi.json.gz')),t(fetch('data/trees.bin').then(r=>r.arrayBuffer())),t(gzjson('data/passages.json.gz')),t(gzjson('data/modelos.json.gz')),t(gzjson('data/campus.json.gz')),t(fetch('data/ground.pack').then(r=>{if(!r.ok)throw Error('falta data/ground.pack');return r.arrayBuffer();}))]);
  // todo el suelo en memoria (comprimido): no depende de que el servidor siga abierto
  {const n=new Uint32Array(gp,0,NX*NY);let o=n.byteLength;GP=Array.from(n,l=>new Uint8Array(gp,(o+=l)-l,l));}
  H=new Uint16Array(h);for(const e of q)if(e[4]==='uni'&&/^Biblioteca/.test(e[5]))e[4]='lib';
  Object.assign(D,{b,roads:r.r,bridges:r.b,sq:r.sq,props:p,poi:q.filter(e=>!/^(Magnolio|Xard|Aparc|Fonte)/.test(e[5])),trees:new Float32Array(tr),pas,fot,cam});
}
// ================= TERRENO =================
const gmBase={};
function groundMat(ids){
  const m=new THREE.MeshStandardMaterial({roughness:1});const u={uId:{value:ids},uHas:{value:ids?1:0}};m.userData.u=u;
  m.onBeforeCompile=sh=>{addU(sh);sh.uniforms.uId=u.uId;sh.uniforms.uHas=u.uHas;
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;varying vec3 vNW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=position;vNW=normal;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\n'+GLSL+`
uniform sampler2D uId,uOrtho;uniform float uHas;varying vec3 vNW;vec3 gn;float gR,gM;
//                         hierba bosque asfalto losa sett acera grava hormigon cesped tartan agua tierra bordillo balasto parking
const float LY[15]=float[15](8.,9.,4.,5.,6.,7.,10.,19.,8.,3.,3.,9.,3.,10.,4.);
const vec3 TN[15]=vec3[15](vec3(.125,.158,.058),vec3(.12,.10,.05),vec3(.105,.105,.11),vec3(.36,.325,.27),vec3(.27,.245,.205),vec3(.36,.345,.32),vec3(.38,.31,.22),vec3(.36,.35,.33),vec3(.07,.23,.05),vec3(.33,.10,.07),vec3(.03,.05,.045),vec3(.2,.14,.08),vec3(.5,.48,.43),vec3(.2,.175,.155),vec3(.15,.15,.155));
// enlosado de granito compostelano: hiladas desiguales de losas largas, junta oscura, cada losa con su tono
vec3 losa(vec2 uv,inout vec3 n,inout float r){vec2 q=mat2(.985,.174,-.174,.985)*uv;q+=(vec2(vn(uv*.35),vn(uv*.35+9.))-.5)*.16;
  float R=.56,y=q.x/R,k=floor(y),fy=y-k,j=(h11(k*3.1+7.)-.5)*.34,j2=(h11((k+1.)*3.1+7.)-.5)*.34;if(fy<j){k-=1.;fy+=1.;j2=j;j=(h11(k*3.1+7.)-.5)*.34;}else if(fy>1.+j2){k+=1.;fy-=1.;j=j2;j2=(h11((k+1.)*3.1+7.)-.5)*.34;}
  float dy=min(fy-j,1.+j2-fy)*R,Lg=.95+.95*h11(k*1.7+3.),x=q.y/Lg+h11(k*5.3)*7.,m=floor(x),fx=x-m,dx=min(fx,1.-fx)*Lg,d=min(dx,dy),id=h21(vec2(k,m)+.5),aa=max(length(fwidth(uv)),.002);
  float jn=1.-smoothstep(.004,.008+aa,d);jn*=1.-smoothstep(.03,.3,aa)*.8;S3 g=lay(3.,uv*.8);n=normalize(vec3(g.n.xy*.35+vec2(h11(id*91.)-.5,h11(id*57.)-.5)*.05,1.));r=mix(g.r,.72,.5);
  vec3 c=vec3(.36,.32,.262)*mix(.90,1.08,id)*mix(vec3(1.),vec3(1.06,1.,.90),h11(id*33.))*mix(vec3(1.),g.c,.55);c*=1.-.18*(1.-smoothstep(.0,.07,d));return mix(c,vec3(.075,.07,.058),jn*.55);}
int idAt(ivec2 p){return int(texelFetch(uId,clamp(p,ivec2(0),ivec2(1023)),0).r*255.+.5);}
`).replace('#include <color_fragment>',`
{ vec2 ou=vec2((vW.x-(${X0}.))/7424.,(-vW.z-(${Y0}.))/6144.);vec3 or_=texture2D(uOrtho,ou).rgb;float dist=length(vViewPosition);
  vec3 col=or_*.92;gn=vec3(0,0,1);gR=.95;gM=0.;
  if(uHas>.5){
    vec2 f=fract(vW.xz/256.);vec2 tp=vec2(f.x,f.y)*1024.-.5;ivec2 ip=ivec2(floor(tp));vec2 fr=tp-floor(tp);
    int i0=idAt(ip),i1=idAt(ip+ivec2(1,0)),i2=idAt(ip+ivec2(0,1)),i3=idAt(ip+ivec2(1,1));
    vec4 w=vec4((1.-fr.x)*(1.-fr.y),fr.x*(1.-fr.y),(1.-fr.x)*fr.y,fr.x*fr.y);
    int a=i0;float wa=0.;
    float s0=w.x+(i1==i0?w.y:0.)+(i2==i0?w.z:0.)+(i3==i0?w.w:0.),s1=w.y+(i0==i1?w.x:0.)+(i2==i1?w.z:0.)+(i3==i1?w.w:0.),s2=w.z+(i0==i2?w.x:0.)+(i1==i2?w.y:0.)+(i3==i2?w.w:0.),s3=w.w+(i0==i3?w.x:0.)+(i1==i3?w.y:0.)+(i2==i3?w.z:0.);
    a=i0;wa=s0;if(s1>wa){a=i1;wa=s1;}if(s2>wa){a=i2;wa=s2;}if(s3>wa){a=i3;wa=s3;}
    // de cerca, contorno suave entre materiales (B-spline cúbica sobre 4x4 celdas) para que bordillos y calzadas no salgan dentados
    if(dist<70.&&!(i0==i1&&i1==i2&&i2==i3)){vec2 g=1.-fr;vec4 wx=vec4(g.x*g.x*g.x,3.*fr.x*fr.x*fr.x-6.*fr.x*fr.x+4.,3.*g.x*g.x*g.x-6.*g.x*g.x+4.,fr.x*fr.x*fr.x)/6.,wy=vec4(g.y*g.y*g.y,3.*fr.y*fr.y*fr.y-6.*fr.y*fr.y+4.,3.*g.y*g.y*g.y-6.*g.y*g.y+4.,fr.y*fr.y*fr.y)/6.;
      vec4 sm=vec4(0.);ivec4 cd=ivec4(i0,i1,i2,i3);for(int j=0;j<4;j++)for(int i=0;i<4;i++)sm+=vec4(equal(ivec4(idAt(ip+ivec2(i-1,j-1))),cd))*wx[i]*wy[j];
      a=i0;wa=sm.x;if(sm.y>wa){a=i1;wa=sm.y;}if(sm.z>wa){a=i2;wa=sm.z;}if(sm.w>wa){a=i3;wa=sm.w;}}
    vec2 uv=vW.xz;float l=LY[a];S3 s=lay(l,uv);vec3 c=TN[a]*s.c;gn=s.n;gR=s.r;if(a==3)c=losa(uv,gn,gR);
    float n1=fbm(uv*.09),n2=vn(uv*1.7);
    if(a==0||a==1||a==11||a==6){vec3 on=or_/max(.03,dot(or_,vec3(.33)))*.2;c=mix(c,c*on*5.2,.55)*mix(.7,1.3,n1);
      if(a==6)c=mix(c,vec3(.15,.2,.07)*s.c,smoothstep(.5,.7,fbm(uv*.6))*.5);}
    else if(a==2||a==14){c*=mix(.78,1.2,n1)*mix(.94,1.04,n2);c*=1.-.35*smoothstep(.62,.66,fbm(uv*.22+40.));gn.xy*=.7;}
    else if(a==3||a==4){c*=mix(.72,1.14,n1)*mix(.9,1.06,n2);c=mix(c,c*vec3(.75,.85,.55),smoothstep(.6,.85,fbm(uv*.5+9.))*.35);}
    else if(a==10){gR=.06;gn=normalize(vec3(sin(uv.x*3.+uTime*1.6+sin(uv.y*2.))*.05+(vn(uv*3.+uTime*.7)-.5)*.16,(vn(uv*3.3-uTime*.6)-.5)*.16,1.));c=vec3(.03,.055,.045);gM=.2;}
    else c*=mix(.82,1.12,n1);
    if(a==8)c*=1.+.09*sign(sin(uv.x*.9));
    float edge=wa;c*=mix(.72,1.,smoothstep(.5,.72,edge));
    float wet=uWet*(a==0||a==1?0.25:1.);float pud=smoothstep(.56,.68,fbm(uv*.31+3.))*wet;
    c*=1.-.42*wet;gR=mix(gR,mix(.32,.03,pud),wet*(a==0||a==1?.2:1.));gn=normalize(mix(gn,vec3(0,0,1),clamp(wet*.45+pud,0.,1.)));
    float k=smoothstep(330.,640.,dist);col=mix(c,col,k);gn=mix(gn,vec3(0,0,1),k);gR=mix(gR,.95,k);gM*=1.-k;
  }
  diffuseColor.rgb=col;}`)
     .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(gR,.03,1.);').replace('#include <metalnessmap_fragment>','float metalnessFactor=gM;')
     .replace('#include <normal_fragment_maps>','{vec3 Nn=normalize(vNW);float fd=1.-smoothstep(20.,110.,length(vViewPosition));vec3 T=normalize(vec3(Nn.y,-Nn.x,0.)),Bt=normalize(vec3(0.,Nn.z,-Nn.y));normal=normalize((viewMatrix*vec4(Nn*gn.z+(T*gn.x+Bt*gn.y)*fd,0.)).xyz);}');
  };m.customProgramCacheKey=()=>'ground';return m;
}
function tileGeo(i,j,st){const n=TS/4/st+1,P=[],N=[],I=[];const ox=X0+i*TS,oy=Y0+j*TS;
  const ha=(a,b)=>{a=Math.min(Math.max(a,0),W-1);b=Math.min(Math.max(b,0),HH-1);return H[b*W+a]/100;};
  const v=(a,b,dy)=>{const A=i*64+a*st,B=j*64+b*st;P.push(ox+a*st*4,ha(A,B)-dy,-(oy+b*st*4));const dx=(ha(A+1,B)-ha(A-1,B))/8,dz=(ha(A,B+1)-ha(A,B-1))/8,l=Math.hypot(dx,1,dz);N.push(-dx/l,1/l,dz/l);};
  for(let b=0;b<n;b++)for(let a=0;a<n;a++)v(a,b,0);
  for(let b=0;b<n-1;b++)for(let a=0;a<n-1;a++){const k=b*n+a;I.push(k,k+1,k+n,k+1,k+n+1,k+n);}
  const e=[];for(let a=0;a<n;a++)e.push([a,0]);for(let b=1;b<n;b++)e.push([n-1,b]);for(let a=n-2;a>=0;a--)e.push([a,n-1]);for(let b=n-2;b>=0;b--)e.push([0,b]);
  const s=P.length/3;e.forEach(q=>v(q[0],q[1],6));for(let k=0;k<e.length-1;k++){const A=e[k][1]*n+e[k][0],B=e[k+1][1]*n+e[k+1][0];I.push(A,s+k,B,B,s+k,s+k+1);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setIndex(I);return g;}
const Lg=[];
export class Terrain{
  constructor(scene){this.g=new THREE.Group();scene.add(this.g);this.t=[];this.far=groundMat(null);
    for(let i=0;i<NX;i++)for(let j=0;j<NY;j++){Lg.push(tileGeo(i,j,4));this.t.push({i,j,cx:X0+(i+.5)*TS,cz:-(Y0+(j+.5)*TS),near:null,lod:0});}
    this.b=batch(scene,Lg,this.far,false);}
  turn(){return new Promise(r=>(this.qq||(this.qq=[])).push(r));}
  update(c,force){let n=0;this.fast=force;this.qq?.shift()?.();
    for(const t of this.t){const d=Math.hypot(Math.max(0,Math.abs(c.x-t.cx)-128),Math.max(0,Math.abs(c.z-t.cz)-128));
      if(d<620&&c.y-hz(t.cx,t.cz)<900){if(!t.near&&!t.busy&&(n<3||force)){n++;this.load(t);}}
      else if(d>760&&t.near){this.g.remove(t.near);this.b.setVisibleAt(this.t.indexOf(t),true);t.near.geometry.dispose();t.near.material.userData.u.uId.value.dispose();t.near.material.dispose();t.near=null;}}}
  async load(t){t.busy=true;try{const im=new Uint8Array(await new Response(new Blob([GP[t.i*NY+t.j]]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());if(!this.fast)await this.turn();   // un trozo por fotograma
      const x=new THREE.DataTexture(im,1024,1024,THREE.RedFormat);x.minFilter=x.magFilter=THREE.NearestFilter;x.generateMipmaps=false;x.unpackAlignment=1;x.needsUpdate=true;
      const m=new THREE.Mesh(tileGeo(t.i,t.j,1),groundMat(x));m.receiveShadow=true;t.near=m;this.b.setVisibleAt(this.t.indexOf(t),false);this.g.add(m);}finally{t.busy=false;}}
  get pending(){return this.t.filter(t=>t.busy).length;}
}
// ================= EDIFICIOS =================
export const SHOPK=new Set(['shop','bar','rest','pharm','bank','super','book']);
//  estilo: ancho de vano, ventana ancho, alto, alféizar
const SP=[[2.9,1.12,1.85,.75],[2.75,1.12,1.9,.7],[3.1,1.5,1.35,.95],[3.3,1.9,1.4,.9],[3.7,1.3,1.2,1.0],[6.5,3.2,1.2,3.4],[4.1,1.35,2.45,.95],[2.7,2.3,1.95,.7],[7.5,1.5,4,3],[4,1.2,1,1]];
export const walls=new Map();          // rejilla para colisiones
export const wkey=(x,z)=>key(x,z);const key=(x,z)=>(Math.floor(x/16)+4096)*8192+Math.floor(z/16)+4096;
export function addWall(w){const n=Math.ceil(Math.hypot(w.x1-w.x0,w.z1-w.z0)/8)+1,s=new Set();for(let i=0;i<=n;i++)s.add(key(w.x0+(w.x1-w.x0)*i/n,w.z0+(w.z1-w.z0)*i/n));for(const k of s){let a=walls.get(k);if(!a)walls.set(k,a=[]);a.push(w);}}
export function wallsNear(x,z){const o=[];for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const l=walls.get(key(x+a*16,z+b*16));if(l)o.push(...l);}return o;}
export const inst={balc:[],balcS:[],eav:[],lan:[],ac:[]};   // detalle cercano: [x,y,z,rot,ancho]
// bloques de la Praza Roxa y alrededores: ventanas corridas entre pilastras; [color del paño, color de las pilastras]
const C5=(a,b)=>[a&&rgb(...a),b&&rgb(...b)],RT={w429536450:C5([238,228,198],[192,172,150]),w429537003:C5([236,226,200],[192,172,150]),r14489020:C5([186,174,160],[172,154,138]),w961330415:C5([226,216,194],[196,180,160]),w80624598:C5([222,212,192],[190,176,156])};
function reticula(b){if(RT[b.id])return RT[b.id];if(b.y<1960||b.y>1980||b.seed%10>3||Math.hypot(b.p[0]+392,b.p[1]+705)>450)return null;return[null,rgb(b.c[0]*.84,b.c[1]*.81,b.c[2]*.78)];}
export function buildCity(scene,skip){
  const fm=facadeMaterial(),um=uber();const T=new Map();
  const tile=(x,y)=>{const k=Math.floor((x-X0)/TS)*100+Math.floor((y-Y0)/TS);let t=T.get(k);if(!t)T.set(k,t={nv:0,p:new Buf(Float32Array),n:new Buf(Int8Array),c:new Buf(Uint8Array),a0:new Buf(Float32Array),a1:new Buf(Uint16Array),a2:new Buf(Float32Array),a3:new Buf(Float32Array),a4:new Buf(Float32Array),i:new Buf(Uint32Array),b:new Builder()});return t;};
  // color real del edificio, medido en fotos de la calle
  const FT=D.fot;for(const b of D.b){const c=FT.c[b.id];if(c&&b.s<2){const l=c[0]*.3+c[1]*.59+c[2]*.11,w=[l*1.05,l,l*.9];b.c=c.map((v,i)=>w[i]+(v-w[i])*(c[0]>=c[1]&&c[1]>=c[2]*.97?.7:.15));b.s=l>168?1:0;if(!b.s)b.c=b.c.map(v=>Math.min(235,v*1.12));}}
  const shopB=new Set(D.poi.filter(p=>SHOPK.has(p[4])).map(p=>p[6]));
  // ex: piezas extra de una casilla con ficha; a4: [suelo0, suelo1, vano de la puerta, tipo de hueco]
  const quad=(t,x0,y0,x1,y1,zb,zt,nx,nz,col,a0,a1,a2,a3,a4,ex)=>{const len=a0[1],e=v=>Math.round(Math.min(255,Math.sqrt(v*.5)*255)),r=e(col[0]),g=e(col[1]),b=e(col[2]);
    if(!a4||a4.length===1){const G_=k=>hz(x0+(x1-x0)*k+nx*.4,-(y0+(y1-y0)*k)+nz*.4)-a0[2];a3=[a3[0],a3[1],zb-a0[2],G_(.5)];a4=[G_(0),G_(1),a4?a4[0]:Math.floor(hash(a1[1],1)*a1[3]),0];}
    t.p.push(x0,zb,-y0,x1,zb,-y1,x1,zt,-y1,x0,zt,-y0);for(let k=0;k<4;k++){t.n.push(nx*127,0,nz*127,0);t.c.push(r,g,b,0);t.a0.push(k===1||k===2?len:0,len,a0[2],a0[3]);t.a1.push(a1[0],a1[1],a1[2],a1[3]);t.a2.push(a2[0],a2[1],a2[2],a2[3]);t.a3.push(a3[0],a3[1],a3[2],a3[3]);t.a4.push(a4[0],a4[1],a4[2],a4[3]);}const v=t.nv;t.i.push(v,v+1,v+2,v,v+2,v+3);t.nv+=4;
    return a1[3]&&!(a1[2]&8)||a4[3]>0?pared(x0,y0,x1,y1,zb,nx,nz,r+g*256+b*65536,a0,a1,a2,a3,a4,ex):-1;};
  // cada negocio, en su escaparate: el rótulo encima y la puerta debajo
  for(const p of D.poi)if(SHOPK.has(p[4])){let l=PB_.get(p[6]);if(!l)PB_.set(p[6],l=[]);l.push(p);}
  const PO=new Map();for(const p of D.poi)if(!SHOPK.has(p[4])&&p[4]!=='church'){let l=PO.get(p[6]);if(!l)PO.set(p[6],l=[]);l.push(p);}
  const enPared=(p,w,len,nx,ny)=>{const u=((p[0]-w[0])*(w[2]-w[0])+(p[1]-w[1])*(w[3]-w[1]))/len,d=Math.abs((p[0]-w[0])*nx+(p[1]-w[1])*ny);return d<.7&&u>-.5&&u<len+.5?u:null;};
  // facultades, museos, centros...: la puerta del edificio, donde está su entrada
  const entrada=(l,o,w,len)=>repartir(o,reg,(tp,cx,a,h,y,i,fl,g,low)=>{if(low&&(tp===2||tp===9)&&i===reg[o+25])l.forEach((p,k)=>{p[0]=w[0]+(w[2]-w[0])*cx/len;p[1]=w[1]+(w[3]-w[1])*cx/len;p.sy=reg[o+5]+y+h+.5+k*.62;});});
  const casa=(bi,O,w,len,nx,ny)=>{const l=PB_.get(bi);if(!l)return;const E=[],ux=(w[2]-w[0])/len,uy=(w[3]-w[1])/len;for(const o of O)if(o>=0)repartir(o,reg,(tp,cx,a,h,y,i,fl,g,low)=>{if(tp===3||tp===7&&low&&reg[o+26])E.push({u:(reg[o]-w[0])*ux+(-reg[o+1]-w[1])*uy+cx,a:tp===7?a+.1:a,y:reg[o+5]+y+h-(tp===7?a/2-.1:0),o,i});});if(!E.length)return;
    for(const p of l){if(p.sy)continue;const u=(p[0]-w[0])*ux+(p[1]-w[1])*uy,d=Math.abs((p[0]-w[0])*nx+(p[1]-w[1])*ny);if(d>.7||u<-.5||u>len+.5)continue;let m=null,q=1e9;for(const e of E){const k=Math.abs(e.u-u)+(e.p?6:0);if(k<q){q=k;m=e;}}
      p[0]+=ux*(m.u-u);p[1]+=uy*(m.u-u);p.sy=m.y-.27;p.sw=m.a;if(!m.p){m.p=1;let s=PUERTAS.get(m.o);if(!s)PUERTAS.set(m.o,s=new Set());s.add(m.i);}else p.sy+=.62;}};
  // un soportal sigue abierto si el de la casa de al lado empieza donde este acaba
  {const A=[];for(const b of D.b)for(const q of b.sh)for(const w of q.w)if(w[7])A.push(w);const n=w=>{const l=Math.hypot(w[2]-w[0],w[3]-w[1]);return[(w[3]-w[1])/l,-(w[2]-w[0])/l];};
    for(const w of A)for(const v of A)if(v!==w){const a=n(w),c=n(v);if(a[0]*c[0]+a[1]*c[1]<.5)continue;if(Math.hypot(w[2]-v[0],w[3]-v[1])<2.2)w[7][1]=v[7][0]=1;}}
  D.b.forEach((b,bi)=>{
    const s=b.s,t=tile(b.p[0],b.p[1]),sp=SP[s],col=rgb(b.c[0],b.c[1],b.c[2]);const hid=skip&&skip.has(b.id),ret=s===2&&reticula(b);if(ret&&ret[0])col.splice(0,3,...ret[0]);
    const mx=Math.max(...b.sh.map(q=>q.l));let ridge=0;
    const bal=ret?false:(s===0||s===1)?b.seed<560:(s===2)?b.seed%100<55:s===3?b.seed%100<45:s===4?b.seed%100<20:s===6?b.seed%100<30:false;
    for(const q of b.sh){
      if(hid)continue;
      for(const w of q.w){const len=Math.hypot(w[2]-w[0],w[3]-w[1]);if(len<.05)continue;const nx=(w[3]-w[1])/len,ny=-(w[2]-w[0])/len,f=w[6];
        const h=w[5]-b.z;let vr=0,[bw,ww,wh,sill]=sp,gf=b.gf,fh=b.fh||3,mg=.35;
        if(f===0||s===9&&b.u!=='garage'&&b.u!=='garages'&&b.u!=='service'||h<2)vr|=8;
        if(s===9&&!(vr&8))vr|=f===1?64:8;
        if(s===8){gf=Math.max(h,5);wh=Math.min(3.8,gf*.38);sill=gf*.42;vr|=128;ww=Math.min(1.5,wh*.42);if(q.l>4)vr|=0;}
        if(s===5){vr|=f===1&&/retail|super/.test(b.u)?2:0;gf=Math.max(5.2,Math.min(h,6));}
        if(f===3)vr|=4;else if((f===1)&&(((s===2||s===3)&&mx>=3)||((s===0||s===1)&&shopB.has(bi))))vr|=2;
        if(s===2||s===3||s===4)vr|=32;
        const balw=bal&&(f===1||f===3)&&q.l>1;if(balw&&s!==4||balw){vr|=1;if(s<2||s===6){sill=.05;wh=Math.min(2.4,fh-.55);}else{sill=.06;wh=2.15;}}
        if(ret&&f){vr|=256;bw=3.05;ww=2.45;wh=1.45;sill=.95;}
        if(vr&4){bw=3.5;mg=.2;}if(b.id==='r5386197'&&w[5]<279)vr|=8;
        let nb=vr&8?0:Math.max(len>1.5?1:0,Math.floor((len-2*mg)/bw+.35));if(nb&&(len-2*mg)/nb<ww+.35)ww=Math.max(.6,(len-2*mg)/nb-.4);if(vr&256&&nb)ww=Math.max(.6,Math.min(2.9,(len-2*mg)/nb-.5));
        const fic=f&&!RT[b.id]&&FT.m[w.slice(0,4).map(v=>v.toFixed(2)).join()];
        const rot=Math.atan2(nx,-ny);let zb=w[4];const ar=w[7]&&arcade(t,quad,b,bi,w,len,nx,ny,rot,col);if(ar){zb=ar;vr&=~4;const g=(len-2*mg)/2.9;nb=Math.max(1,Math.floor(g+.3));bw=2.9;ww=sp[1];}
        const a1=[s,b.seed,vr,nb],a2=[ww,wh,sill,fh],a3=[gf,mg];let O;
        if(fic)O=ficha(t,quad,w,len,nx,ny,rot,fic,zb);else{const en=f&&nb&&s<8?(PO.get(bi)||[]).filter(p=>!p.sy&&enPared(p,w,len,nx,ny)!==null):[],u0=en.length?enPared(en[0],w,len,nx,ny):0;O=[quad(t,w[0],w[1],w[2],w[3],zb,w[5],nx,-ny,col,[0,len,b.z,w[5]],a1,a2,a3,en.length?[Math.min(nb-1,Math.max(0,Math.floor((u0-mg)/((len-2*mg)/nb))))]:f===2&&b.seed%4?[-1]:undefined)];if(en.length&&O[0]>=0)entrada(en,O[0],w,len);}if(f)casa(bi,O,w,len,nx,ny);
        addWall({x0:w[0],z0:-w[1],x1:w[2],z1:-w[3],nx,nz:-ny,y0:zb,y1:w[5],b:bi,f});
        // retícula de pilastras del Ensanche (años 60 y 70)
        if(vr&256&&!fic&&nb&&len>2.5){t.b.mat(ret[1],L.PLASTER);for(let k=0;k<=nb;k++){const u=(mg+(len-2*mg)*k/nb)/len;t.b.push(w[0]+(w[2]-w[0])*u+nx*.08,0,-(w[1]+(w[3]-w[1])*u+ny*.08),rot).box(0,b.z+gf-.1,0,.38,w[5]-b.z-gf,.24).pop();}t.b.push((w[0]+w[2])/2+nx*.08,0,-((w[1]+w[3])/2+ny*.08),rot).box(0,b.z+gf-.25,0,len,.3,.3).box(0,w[5]-.35,0,len,.4,.4).pop();}
        // galería acristalada
        const gal=!fic&&!ret&&(f===1||f===3)&&q.l>=3&&len>3&&len<16&&((s===1&&b.seed>690)||(s===0&&b.seed>885)||(s===2&&b.seed>300&&b.seed<390));
        if(gal){const o=.62,zb=b.z+gf-.12,zt=w[5]-.3,g=(k,m)=>[w[0]+(w[2]-w[0])*k+nx*m,w[1]+(w[3]-w[1])*k+ny*m];const e=.35/len;const p0=g(e,0),p1=g(e,o),p2=g(1-e,o),p3=g(1-e,0),L2=len-.7;const wc=rgb(232,231,224);
          quad(t,...p1,...p2,zb,zt,nx,-ny,wc,[0,L2,b.z,w[5]],[1,b.seed,16,Math.max(1,Math.round(L2/2.5))],a2,[gf,0]);
          const tx=(w[2]-w[0])/len,ty=(w[3]-w[1])/len;quad(t,...p0,...p1,zb,zt,-tx,ty,wc,[0,o,b.z,w[5]],[1,b.seed,16,1],a2,[gf,0]);quad(t,...p2,...p3,zb,zt,tx,-ty,wc,[0,o,b.z,w[5]],[1,b.seed,16,1],a2,[gf,0]);
          t.b.mat(wc,L.PLAIN);const Q=(z,up)=>{const v=[p0,p1,p2,p3].map(p=>[p[0],z,-p[1]]);up?t.b.quad(...v):t.b.quad(v[3],v[2],v[1],v[0]);};Q(zt,true);Q(zb,false);}
        else if(balw&&!fic&&O[0]>=0)repartir(O[0],reg,(tp,cx,a,h,y,k,l,g,low)=>{if(tp!==1||low||l<1||s>=2&&s<5&&(k+b.seed)%2&&nb>1)return;const u=cx/len;(s>=2&&s<5?inst.balcS:inst.balc).push([w[0]+(w[2]-w[0])*u,b.z+y-sill,-(w[1]+(w[3]-w[1])*u),rot,Math.min((len-2*mg)/nb-.25,ww+(s>=2&&s<5?1.6:.6))]);});
        if((f===1||f===3)&&(s<2||s===6)&&len>5&&b.seed%3===0)inst.lan.push([w[0]+(w[2]-w[0])*.5+nx*.1,ar?ar+.2:b.z+3.3,-(w[1]+(w[3]-w[1])*.5+ny*.1),rot,1]);
        // alero / cornisa
        if(f>0||q.r===1&&w[5]-w[4]>2){const o=s===5||s===9?.18:q.r?.42:.14,th=.14,c0=w[5],ex=[w[0]+nx*o,w[1]+ny*o,w[2]+nx*o,w[3]+ny*o];
          const a=[w[0],c0+.03,-w[1]],bb=[w[2],c0+.03,-w[3]],c=[ex[2],c0-(q.r?.16:-.03),-ex[3]],d=[ex[0],c0-(q.r?.16:-.03),-ex[1]],c2=[c[0],c[1]-th,c[2]],d2=[d[0],d[1]-th,d[2]],a4=[a[0],a[1]-.22,a[2]],b4=[bb[0],bb[1]-.22,bb[2]];
          if(q.r)t.b.mat(roofCol(b),L.TILE);else t.b.mat(col.map(v=>v*.9),L.PLASTER);t.b.quad(a,d,c,bb);t.b.mat(s<2||s===6||s===8?rgb(150,140,122):col.map(v=>v*.85),s<2||s===6||s===8?L.FINE:L.PLASTER);t.b.quad(d,d2,c2,c);t.b.quad(d2,a4,b4,c2);}
        }
      const v=q.v,F=q.f;if(q.r)t.b.mat(roofCol(b),L.TILE);else{const k=b.rc;t.b.mat(s===5?rgb(k[0],k[1],k[2]):b.tile?roofCol(b):rgb((k[0]+130)/2,(k[1]+128)/2,(k[2]+124)/2),s===5?L.METAL:b.tile?L.TILE:L.GRAVEL);if(s===5)t.b.lay=L.PLASTER;}
      for(let i=0;i<F.length;i+=3){let A=F[i]*3,B=F[i+1]*3,C=F[i+2]*3;const a=[v[A],v[A+2],-v[A+1]],bb=[v[B],v[B+2],-v[B+1]],c=[v[C],v[C+2],-v[C+1]];const ny=(bb[2]-a[2])*(c[0]-a[0])-(bb[0]-a[0])*(c[2]-a[2]);ny>0?t.b.tri(a,bb,c):t.b.tri(a,c,bb);ridge=Math.max(ridge,a[1],bb[1],c[1]);}
      // chimeneas, casetones y antenas
      if(q.l===mx&&v.length>8&&s<5){const n=s===4?1:2;for(let k=0;k<n;k++){const i=Math.floor(hash(b.seed+k*7,bi)*F.length/3)*3;const m=[0,1,2].reduce((o,e)=>{const p=F[i+e]*3;return[o[0]+v[p]/3,o[1]+v[p+1]/3,o[2]+v[p+2]/3];},[0,0,0]);
        t.b.mat(s<2?rgb(150,140,125):col,s<2?L.STONE:L.PLASTER);t.b.push(m[0],m[2]-.4,-m[1],b.seed);t.b.box(0,0,0,.55,1.7,.75);t.b.mat(0x6b4334,L.PLAIN).box(0,1.7,0,.7,.1,.9);t.b.pop();}
        if(!q.r&&(s===2||s===3)&&b.p.length>7){const c=q.v;t.b.mat(col,L.PLASTER);}}
    }
  });
  // negocios y rótulos de los soportales: van en la pared del fondo
  for(const p of D.poi){const l=arcs.get(p[6]);if(!l)continue;for(const a of l){const dx=a[2]-a[0],dy=a[3]-a[1],q=dx*dx+dy*dy,k=((p[0]-a[0])*dx+(p[1]-a[1])*dy)/q;if(k>-.01&&k<1.01&&Math.hypot(p[0]-a[0]-dx*k,p[1]-a[1]-dy*k)<.4){p[0]-=p[2]*AD;p[1]-=p[3]*AD;break;}}}
  buildPassages(T,tile);
  for(const b of D.b)b.sh=null;             // la forma ya está en la GPU
  const GF=[],GU=[];let tris=0;for(const t of T.values()){const g=new THREE.BufferGeometry();tris+=t.i.length/3+t.b.p.length/9;g.setAttribute('position',t.p.attr(3));g.setAttribute('normal',t.n.attr(4,true));g.setAttribute('cl',t.c.attr(4));for(const [n,k] of[['a0',4],['a1',4],['a2',4],['a3',4],['a4',4]])g.setAttribute(n,t[n].attr(k));g.setIndex(t.i.attr(1));g.computeBoundingSphere();
    if(t.nv)GF.push(g);GU.push(t.b.build());t.b=null;}
  T.clear();batch(scene,GF,fm);batch(scene,GU,um);
  return {tris,um,fm};
}
const PB_=new Map();
// ---------- fachadas con ficha: plantas y huecos leídos de fotos (tools/fachadas_modelo.txt) ----------
const FR=[{'':[10,870],w:[10,870],g:[881,919],k:[921,949],b:[951,979],u:[981,999]},{'':[310,630],w:[310,630],k:[650,850],b:[10,290],g:[881,919],u:[981,999]}];   // tramo de semilla -> color de la carpintería
function ficha(t,quad,w,len,nx,ny,rot,[mat,c1,c2,fr,R],zb){
  const st=mat==='S'?0:mat==='E'?1:fr==='g'||fr==='u'?4:2,[s0,s1]=FR[st<2?0:1][fr];let sd=Math.floor(s0+hash(w[0],w[1])*(s1-s0));if(st===4&&sd%3===0)sd++;
  const cc=c=>{const l=c[0]*.3+c[1]*.59+c[2]*.11,v=rgb(...c.map(x=>l+(x-l)*(mat==='S'?.52:.68)));return mat==='S'?[v[0]/1.12,v[1]/.985,v[2]/.86]:v;},C=[cc(c1),cc(c2)],P=(u,o=0)=>[w[0]+(w[2]-w[0])*u/len+nx*o,w[1]+(w[3]-w[1])*u/len+ny*o],gr=u=>{const p=P(u,.4);return hz(p[0],-p[1]);};
  const g0=gr(0),g1=gr(len),z=(g0+g1)/2,n=R.length,H=w[5]-z,gf=n>1?Math.min(4.8,Math.max(2.9,H/n*1.12)):H,fh=n>1?(H-gf)/(n-1):H,O=[],G=[],B=t.b;
  R.forEach((F,r)=>{const y0=r?z+gf+(r-1)*fh:-1e9,y1=r===n-1?w[5]:z+gf+r*fh,yb=Math.max(zb,y0),Wt=F.reduce((a,c)=>a+c[1],0);if(y1<yb+.05)return;let u=0;const run=[];
    F.forEach(([k,q,alt],i)=>{const cw=len*q/Wt,cx=u+cw/2,g=gr(cx),bajo=r===0,rh=y1-(r?y0:g);let tp=1,ow=1.15,oh=Math.min(1.6,rh-1.25),oy=(r?y0:g)+.95,ex=0;const L_='bl'.includes(k)||k==='p'||k==='c';
      if(k==='.')tp=-1;else if(k==='W'){ow=1.95;oh=Math.min(1.4,rh-1.25);}else if(k==='r'){ow=cw-.1;oh=Math.min(1.45,rh-1.25);oy+=.05;}else if(k==='t'){ow=.75;oh=.62;oy+=.45;}else if(k==='n')ex=PIEZAS.FALDON;
      else if(L_){ow=k==='c'?1.7:1.18;oh=Math.min(2.3,rh-.62);oy-=.88;if(k==='p')ex=PIEZAS.ANTE;}
      else if(k==='g'){if(r){tp=-1;}else{tp=6;ow=cw;oh=rh-.6;oy-=.55;}}else if(k==='o'){tp=8;ow=cw-.3;oh=rh-.32;oy-=.8;}
      else if('sSxdDaA'.includes(k)&&bajo){oy=g;const T=y1-g;[tp,ow,oh]=k==='s'||k==='S'?[3,Math.min(cw-.4,4.2),Math.min(T-.5,3.3)]:k==='x'?[4,Math.min(cw-.4,3),Math.min(T-.4,2.7)]:k==='d'?[2,1.28,Math.min(T-.4,2.5)]:k==='D'?[9,1.7,Math.min(T-.4,2.7)]:k==='a'?[5,Math.min(cw-.65,3.1),Math.min(T-.5,4.2)]:[7,Math.min(cw-.7,2.5),Math.min(T-.5,3.7)];if(k==='S')ex=PIEZAS.PTA;}
      else if(k==='a'||k==='A')tp=7;
      if(k==='n'&&!bajo)oy=Math.max(oy,y0+1);if(ow>cw-.3&&k!=='r'&&k!=='g')ow=cw-.3;if(tp===5||tp===7)ow=Math.min(ow,2*oh-.5);if(tp>0&&(oh<.45||ow<.35||oy<yb-.35||oy+oh>y1+.02))tp=-1;
      const a=P(u),b=P(u+cw);O.push(quad(t,...a,...b,yb,y1,nx,-ny,C[alt],[0,cw,yb,y1+9],[st,sd,(st===2?32:0)|(tp<0?8:0),i+64*r],[ow,oh,oy-yb,fh],[9,0,-99,0],[g-yb,g-yb,-1,tp],ex));
      if(bajo&&tp>1&&tp!==6&&tp!==8)G.push([cx-ow/2,cx+ow/2]);if(tp===1&&k==='b'){const p=P(cx);inst.balc.push([p[0],oy-.05,-p[1],rot,Math.min(cw-.1,ow+.62)]);}
      if((tp===1&&(k==='l'||k==='c'))||k==='g'&&r){const e=run[run.length-1];if(e&&e.k===k&&Math.abs(e.b-u)<.01){e.b=u+cw;}else run.push({k,a:u,b:u+cw,y:oy-.05});}u+=cw;});
    for(const e of run){if(e.k==='g'){const o=.5,A=e.a+.12,Z=e.b-.12,q0=y0-.1,q1=Math.min(y1-.1,w[5]-.25),L2=Z-A,wc=rgb(232,231,224),h=q1-q0-.5,cel=(p,q,l,ax,ay)=>O.push(quad(t,...p,...q,q0,q1,ax,ay,wc,[0,l,q0,q1+9],[1,200,0,64*r],[l,h,.27,fh],[9,0,-99,0],[0,0,-1,6],0)),tx=(w[2]-w[0])/len,ty=(w[3]-w[1])/len;if(h<.8)continue;
        cel(P(A,o),P(Z,o),L2,nx,-ny);cel(P(A),P(A,o),o,-tx,ty);cel(P(Z,o),P(Z),o,tx,-ty);B.mat(wc,L.PLAIN);const V=(y,s)=>{const v=[P(A),P(A,o+.05),P(Z,o+.05),P(Z)].map(p=>[p[0],y,-p[1]]);s?B.quad(...v):B.quad(v[3],v[2],v[1],v[0]);};V(q1,1);V(q0,0);}
      else{const m=e.k==='l'?.18:.1,L2=e.b-e.a-2*m,k=Math.max(1,Math.round(L2/2.3));for(let i=0;i<k;i++){const p=P(e.a+m+L2*(i+.5)/k);(e.k==='l'?inst.balc:inst.balcS).push([p[0],e.y,-p[1],rot,L2/k]);}}}});
  const e=v=>Math.round(Math.min(255,Math.sqrt(v*.5)*255));if(zb<z+2&&len>1.2){const o=pared(w[0],w[1],w[2],w[3],zb,nx,-ny,e(C[0][0])+e(C[0][1])*256+e(C[0][2])*65536,[0,len,z,w[5]],[st,sd,0,0],[1,1,1,fh],[gf,0,zb-z,0],[g0-z,g1-z,-1,0]);BAJOS.set(o,G);}
  return O;}
// ---------- soportales transitables ----------
const AD=3.1,arcs=new Map(),AST=rgb(196,176,142),AFI=rgb(190,171,138);export const arcLines=[];
function arcade(t,quad,b,bi,w,len,nx,ny,rot,col){
  const [ax,ay,bx,by]=w,mx=(ax+bx)/2,my=(ay+by)/2,ga=hz(ax,-ay),gb=hz(bx,-by),g0=Math.min(ga,gb,hz(mx,-my)),g1=Math.max(ga,gb,hz(mx-nx*AD,-(my-ny*AD))),top=Math.max(b.z+b.gf-.1,g1+3);if(w[5]-top<.5||top-g0>6)return 0;
  const n=Math.max(1,Math.round(len/3.3)),cw=len/n,B=t.b,ow=Math.min(cw-.72,2.75),y0=g0-.5,D_=.62;
  B.push(mx,0,-my,rot);
  for(let i=0;i<n;i++){const x=-len/2+(i+.5)*cw,oh=top-.36-ow/2-y0;B.mat(AST,L.STONE).archWall(x,y0,-D_/2,cw,top-y0,D_,ow,Math.max(1,oh));B.mat(AFI,L.FINE);const sp=y0+Math.max(1,oh);for(const s of[-1,1])B.box(x+s*(ow/2+.17),sp-.16,-D_/2,.42,.18,D_+.12);}
  B.mat(rgb(226,220,205),L.PLASTER).quad([-len/2,top-.03,-AD],[len/2,top-.03,-AD],[len/2,top-.03,-.3],[-len/2,top-.03,-.3]);
  B.mat(rgb(92,62,40),L.DWOOD);for(let x=-len/2+.3;x<len/2;x+=.75)B.box(x,top-.22,-AD/2-.15,.14,.2,AD-.5);
  // extremos: 0 cerrado, 1 sigue el soportal, 2 arco a la calle
  [[-len/2,w[7][0]],[len/2,w[7][1]]].forEach(([x,e],k)=>{if(e===1)return;const s=k?-1:1;if(e===2){B.mat(AST,L.STONE).archWall(x+s*.25,y0,-(AD+.3)/2,AD-.3,top-y0,.5,1.9,Math.max(1,top-.4-.95-y0),Math.PI/2);}else{const q=[[x+s*.02,y0,-AD],[x+s*.02,y0,-.3],[x+s*.02,top,-.3],[x+s*.02,top,-AD]];B.mat(AST,L.STONE);k?B.quad(q[1],q[0],q[3],q[2]):B.quad(...q);}});
  B.pop();
  const P=(u,d)=>[ax+(bx-ax)*u/len-nx*d,ay+(by-ay)*u/len-ny*d],W_=(p,q,y1=top)=>addWall({x0:p[0],z0:-p[1],x1:q[0],z1:-q[1],nx:0,nz:0,y0,y1,b:bi,f:0});
  for(let i=0;i<=n;i++){const h=(cw-ow)/2,u0=Math.max(0,i*cw-h),u1=Math.min(len,i*cw+h),a=P(u0,0),c=P(u1,0),d=P(u1,D_),e=P(u0,D_);W_(a,c);W_(c,d);W_(d,e);W_(e,a);}
  const p0=P(0,AD),p1=P(len,AD);W_(p0,p1);
  [[0,w[7][0]],[len,w[7][1]]].forEach(([u,e])=>{if(e===0)W_(P(u,0),P(u,AD));else if(e===2){W_(P(u,0),P(u,AD/2-.75));W_(P(u,AD/2+1.05),P(u,AD));}});
  // fondo con escaparates
  const nb=Math.max(1,Math.floor((len-.4)/2.9+.35));const oa=quad(t,p0[0],p0[1],p1[0],p1[1],y0,top,nx,-ny,col,[0,len,b.z,Math.max(w[5],top+1)],[1,b.seed,2,nb],[1.12,1.9,.7,b.fh||3],[top-b.z,.2]);
  const pw=PB_.get(bi);if(pw&&oa>=0){const E=[],ux=(bx-ax)/len,uy=(by-ay)/len;repartir(oa,reg,(tp,cx,a,h,y,i)=>{if(tp===3)E.push([cx,a,b.z+y+h,i]);});for(const p of pw){const u=(p[0]-ax)*ux+(p[1]-ay)*uy,d=Math.abs((p[0]-ax)*nx+(p[1]-ay)*ny);if(p.sy||d>.7||u<-.4||u>len+.4||!E.length)continue;E.sort((q,r)=>Math.abs(q[0]-u)+(q[4]?6:0)-Math.abs(r[0]-u)-(r[4]?6:0));const e=E[0];p[0]+=ux*(e[0]-u);p[1]+=uy*(e[0]-u);p.sy=e[2]-.27+(e[4]?.6:0);p.sw=e[1];e[4]=1;let s=PUERTAS.get(oa);if(!s)PUERTAS.set(oa,s=new Set());s.add(e[3]);}}
  const o=[...P(0,-.1),...P(len,-.1),...P(len,AD-.05),...P(0,AD-.05)];addOpen(o);let l=arcs.get(bi);if(!l)arcs.set(bi,l=[]);l.push([ax,ay,bx,by]);arcLines.push([P(.3,1.75),P(len-.3,1.75)]);return top;}
// ---------- pasadizos bajo los edificios ----------
function buildPassages(T,tile){for(const p of D.pas){
  const B=tile(p.q[0][0],p.q[0][1]).b,w=p.w/2,old=p.old,ST=old?AST:rgb(206,200,188),r=old?w:0,sp=p.h-(old?w:0),K=10;addOpen(p.r);
  const pt=(q,u,h)=>[q[0]-q[3]*u,q[4]+h,-(q[1]+q[2]*u)];
  for(let i=0;i<p.q.length-1;i++){const a=p.q[i],b=p.q[i+1];if(!a[7]&&!b[7])continue;
    [[1,5],[-1,6]].forEach(([s,k])=>{if(!a[k]||!b[k])return;B.mat(ST,old?L.STONE:L.PLASTER);const q=[pt(a,s*w,-.6),pt(b,s*w,-.6),pt(b,s*w,sp),pt(a,s*w,sp)];s>0?B.quad(...q):B.quad(q[1],q[0],q[3],q[2]);
      addWall({x0:q[0][0],z0:q[0][2],x1:q[1][0],z1:q[1][2],nx:0,nz:0,y0:Math.min(a[4],b[4])-1,y1:Math.max(a[4],b[4])+p.h,b:-1,f:0});});
    B.mat(ST,old?L.STONE:L.PLASTER);
    if(old)for(let k=0;k<K;k++){const f=Math.PI*k/K,g=Math.PI*(k+1)/K,c=(q,t)=>pt(q,Math.cos(t)*w,sp+Math.sin(t)*w);B.quad(c(a,f),c(b,f),c(b,g),c(a,g));}
    else B.quad(pt(a,w,sp),pt(b,w,sp),pt(b,-w,sp),pt(a,-w,sp));}
  // arcos fajones y faroles
  if(old){const L_=p.q.length,e=p.n==='Arco do Pazo'?3:4;for(let i=1;i<L_-1;i+=e){const q=p.q[i];if(!q[7])continue;B.mat(AFI,L.FINE).push(q[0],q[4],-q[1],Math.atan2(q[2],-q[3]));B.ring(0,sp,0,w-.24,w+.05,.5);for(const s of[-1,1]){B.box(s*(w-.1),-.5,0,.28,sp+.5,.5);B.box(s*(w-.13),sp-.25,0,.4,.25,.66);}B.pop();}}
  const m=p.q[p.q.length>>1];if(m[7]){B.mat(rgb(28,30,31),L.METAL).cyl(m[0],m[4]+p.h-.7,-m[1],.02,.02,.7,5);B.mat(rgb(255,214,150),L.EMIT).box(m[0],m[4]+p.h-1.05,-m[1],.2,.34,.2);D.pasLamps=(D.pasLamps||[]);D.pasLamps.push(m[0],m[4]+p.h-1.3,-m[1]);}
  // embocaduras
  for(const o of p.o){const [ax,ay,bx,by,z]=o,len=Math.hypot(bx-ax,by-ay);if(len<.8)continue;const nx=(by-ay)/len,ny=-(bx-ax)/len,c=rgb(o[5],o[6],o[7]),ow=Math.min(len-.06,p.w-.1);B.push((ax+bx)/2,0,-(ay+by)/2,Math.atan2(nx,-ny));
    if(old){B.mat(AST,L.STONE).archWall(0,z-.5,-.24,len,p.h+.56,.5,ow,sp+.5-.02);B.mat(AFI,L.FINE).ring(0,z+sp,.05,ow/2,ow/2+.42,.16);for(const s of[-1,1])B.box(s*(ow/2+.21),z-.5,.05,.42,sp+.5,.16);}
    else{B.mat(c,L.PLASTER).box(0,z+p.h-.12,-.15,len,.2,.36);for(const s of[-1,1])if(len-ow>.2)B.box(s*(len+ow)/4,z-.5,-.15,(len-ow)/2,p.h+.5,.36);}
    B.pop();}
}}
const roofCol=b=>{const k=b.rc,j=.9+(b.seed%100)/500;return b.tile?rgb(Math.min(255,(k[0]*.6+158*.4)*j),(k[1]*.6+108*.4)*j,(k[2]*.6+86*.4)*j):rgb(150*j,104*j,84*j);};
// ================= VIARIO: marcas, puentes, vías, muros =================
export function buildRoads(scene,um){
  const T=new Map();const B=(x,z)=>{const k=Math.floor(x/512)*1000+Math.floor(z/512);let b=T.get(k);if(!b)T.set(k,b=new Builder());return b;};
  const dec=(b,x,z,a,l,w,dy=.035)=>{const c=Math.cos(a),s=Math.sin(a);const P=(u,v)=>{const X=x+c*u-s*v,Z=z-(s*u+c*v);return[X,hz(X,Z)+dy,Z];};b.quad(P(-l/2,-w/2),P(l/2,-w/2),P(l/2,w/2),P(-l/2,w/2));};
  const walk=(p,st,f)=>{let d=st/2;for(let i=0;i<p.length-2;i+=2){const dx=p[i+2]-p[i],dy=p[i+3]-p[i+1],l=Math.hypot(dx,dy);while(d<l){f(p[i]+dx*d/l,p[i+1]+dy*d/l,Math.atan2(dy,dx));d+=st;}d-=l;}};
  for(const r of D.roads){const [k,w,o,,p,fl]=r;
    if(k==='rail'){for(const s of[-.72,.72])walk(p,4,(x,y,a)=>{const X=x-Math.sin(a)*s,Y=y+Math.cos(a)*s,b=B(X,-Y);b.mat(0x6f6a66,L.METAL);b.push(X,hz(X,-Y),-Y,a);b.box(0,0,0,4.1,.2,.08);b.pop();});walk(p,.9,(x,y,a)=>{const b=B(x,-y);b.mat(0x857f76,L.CONC);b.push(x,hz(x,-y),-y,a);b.box(0,0,0,.25,.07,2.4);b.pop();});continue;}
    if(!(fl&8)||fl&4||fl&1&&k!=='primary'&&k!=='secondary'&&k!=='tertiary')continue;
    const big=/motorway|trunk|primary|secondary|tertiary/.test(k);if(!big&&!(k==='residential'||k==='unclassified')||w<5.4)continue;
    if(!o)walk(p,big?6:7,(x,y,a)=>{const b=B(x,-y);b.mat(0xe4e4de,L.FINE);dec(b,x,-y,a,big?3:2,.12);});
    else if(w>6)walk(p,8,(x,y,a)=>{const b=B(x,-y);b.mat(0xe4e4de,L.FINE);dec(b,x,-y,a,3,.12);});
    if(/motorway|trunk/.test(k)||k==='primary'&&!(fl&2))walk(p,4,(x,y,a)=>{for(const s of[-1,1]){const q=(w/2-.35)*s,b=B(x,-y);b.mat(0xe4e4de,L.FINE);dec(b,x-Math.sin(a)*q,-(y+Math.cos(a)*q),a,4.05,.13);}});}
  for(const [x,y,a,w] of D.props.zebra){const b=B(x,-y);b.mat(0xe9e9e4,L.FINE);const n=Math.floor(w/.95);for(let i=0;i<n;i++){const q=(i-(n-1)/2)*.95;dec(b,x-Math.sin(a)*q,-(y+Math.cos(a)*q),a,3.4,.48,.04);}}
  // puentes
  for(const [k,w,p,z0,z1] of D.bridges){let L_=0;const S=[0];for(let i=1;i<p.length;i++)S.push(L_+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));
    const b=B(p[0][0],-p[0][1]),foot=/foot|path|steps|cycle/.test(k);
    const Z=S.map((s,i)=>Math.max(z0+(z1-z0)*s/L_,hz(p[i][0],-p[i][1])+.02)+.05);
    for(let i=0;i<p.length-1;i++){const [ax,ay]=p[i],[bx,by]=p[i+1],l=Math.hypot(bx-ax,by-ay);if(l<.01)continue;const n=[-(by-ay)/l*w/2,(bx-ax)/l*w/2],th=foot?.4:1.1;
      const q=(x,y,z,s,dy=0,e=1)=>[x+n[0]*s*e,z+dy,-(y+n[1]*s*e)];const A=q(ax,ay,Z[i],1),Bb=q(ax,ay,Z[i],-1),C=q(bx,by,Z[i+1],-1),Dd=q(bx,by,Z[i+1],1);const dn=v=>[v[0],v[1]-th,v[2]],up=(v,h)=>[v[0],v[1]+h,v[2]];
      b.mat(foot?0xaaa59b:0x4c4c50,foot?L.CONC:L.ASPH).quad(Bb,C,Dd,A);b.mat(0xb5b0a6,L.CONC).quad(dn(A),dn(Dd),dn(C),dn(Bb)).quad(dn(Bb),dn(C),C,Bb).quad(dn(Dd),dn(A),A,Dd);
      const ph=1.05;b.mat(0xa8a49b,L.CONC);for(const [u,v] of [[Bb,C],[Dd,A]]){b.quad(u,v,up(v,ph),up(u,ph));b.quad(v,u,up(u,ph),up(v,ph));}
      addWall({x0:Bb[0],z0:Bb[2],x1:C[0],z1:C[2],nx:0,nz:0,y0:Math.min(Bb[1],C[1])-th,y1:Math.max(Bb[1],C[1])+ph,b:-1,f:0});addWall({x0:A[0],z0:A[2],x1:Dd[0],z1:Dd[2],nx:0,nz:0,y0:Math.min(A[1],Dd[1])-th,y1:Math.max(A[1],Dd[1])+ph,b:-1,f:0});
      decks.push({ax,az:-ay,bx,bz:-by,w:w/2,z0:Z[i],z1:Z[i+1]});
      const np=Math.floor(l/18);for(let j=0;j<=np;j++){const t=(j+.5)/(np+1),x=ax+(bx-ax)*t,y=ay+(by-ay)*t,z=Z[i]+(Z[i+1]-Z[i])*t-th,g=hz(x,-y)-.5;if(z-g>3)b.cyl(x,g,-y,foot?.25:.7,foot?.25:.7,z-g,10);}}}
  // muros, setos, vallas
  for(const [k,h,p] of D.props.bar)for(let i=0;i<p.length-2;i+=2){const dx=p[i+2]-p[i],dy=p[i+3]-p[i+1],l=Math.hypot(dx,dy);if(l<.1)continue;const n=Math.ceil(l/4),a=Math.atan2(dy,dx);
    for(let j=0;j<n;j++){const x=p[i]+dx*(j+.5)/n,y=p[i+1]+dy*(j+.5)/n,b=B(x,-y),g=hz(x,-y);b.push(x,g-.5,-y,a);
      if(k===0)b.mat(0x9a917f,L.RUBBLE).box(0,0,0,l/n+.02,h+.5,.42).mat(0x8f8675,L.FINE).box(0,h+.5,0,l/n+.02,.12,.54);
      else if(k===1)b.mat(0x3f5a26,L.GRASS).box(0,0,0,l/n+.05,h+.5,.8);
      else{b.mat(0x4d5a50,L.METAL);b.box(-l/n/2,0,0,.06,h+.5,.06);b.box(0,h+.42,0,l/n,.05,.04);b.box(0,.75,0,l/n,.05,.04);for(let q=0;q<l/n;q+=.16)b.box(q-l/n/2,.6,0,.02,h-.1,.02);}
      b.pop();}
    addWall({x0:p[i],z0:-p[i+1],x1:p[i+2],z1:-p[i+3],nx:0,nz:0,y0:hz(p[i],-p[i+1])-2,y1:hz(p[i],-p[i+1])+h,b:-1,f:0});}
  return batch(scene,[...T.values()].map(b=>b.build()),um);
}
export const decks=[];
let dg=null;const dk=(x,z)=>Math.floor(x/32)*1e4+Math.floor(z/32);
export function deckAt(x,z,y){if(!dg){dg=new Map();for(const d of decks){const n=Math.ceil(Math.hypot(d.bx-d.ax,d.bz-d.az)/12)+1,s=new Set();for(let i=0;i<=n;i++)for(const u of[-d.w,0,d.w])for(const v of[-d.w,0,d.w])s.add(dk(d.ax+(d.bx-d.ax)*i/n+u,d.az+(d.bz-d.az)*i/n+v));for(const k of s){let a=dg.get(k);if(!a)dg.set(k,a=[]);a.push(d);}}}
  let r=-1e9;const near=dg.get(dk(x,z));if(!near)return r;for(const d of near){const dx=d.bx-d.ax,dz=d.bz-d.az,l2=dx*dx+dz*dz;let t=((x-d.ax)*dx+(z-d.az)*dz)/l2;if(t<-.02||t>1.02)continue;t=Math.min(1,Math.max(0,t));if(Math.hypot(x-d.ax-dx*t,z-d.az-dz*t)<d.w){const h=d.z0+(d.z1-d.z0)*t;if(h<y+.8)r=Math.max(r,h);}}return r;}

// ¿está el punto dentro de un edificio? si es así, devuelve el punto de calle más cercano
let fg=null;
function fgrid(){if(!fg){fg=new Map();for(const b of D.b){let a=1e9,c=1e9,e=-1e9,f=-1e9;for(let i=0;i<b.p.length;i+=2){a=Math.min(a,b.p[i]);e=Math.max(e,b.p[i]);c=Math.min(c,b.p[i+1]);f=Math.max(f,b.p[i+1]);}for(let i=Math.floor(a/64);i<=Math.floor(e/64);i++)for(let j=Math.floor(c/64);j<=Math.floor(f/64);j++){const k=i*1e4+j;let l=fg.get(k);if(!l)fg.set(k,l=[]);l.push(b.p);}}}}
const inside=(x,y)=>{fgrid();return(fg.get(Math.floor(x/64)*1e4+Math.floor(y/64))||[]).some(p=>{let c=false;for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)if((p[i+1]>y)!==(p[j+1]>y)&&x<(p[j]-p[i])*(y-p[i+1])/(p[j+1]-p[i+1])+p[i])c=!c;return c;});};
// zonas transitables dentro de la planta de un edificio: pasadizos y soportales
const open_=new Map();
function addOpen(p){let a=1e9,c=1e9,e=-1e9,f=-1e9;for(let i=0;i<p.length;i+=2){a=Math.min(a,p[i]);e=Math.max(e,p[i]);c=Math.min(c,p[i+1]);f=Math.max(f,p[i+1]);}for(let i=Math.floor(a/16);i<=Math.floor(e/16);i++)for(let j=Math.floor(c/16);j<=Math.floor(f/16);j++){const k=i*1e5+j;let l=open_.get(k);if(!l)open_.set(k,l=[]);l.push(p);}}
const pip=(p,x,y)=>{let c=false;for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)if((p[i+1]>y)!==(p[j+1]>y)&&x<(p[j]-p[i])*(y-p[i+1])/(p[j+1]-p[i+1])+p[i])c=!c;return c;};
export const covered=(x,z)=>(open_.get(Math.floor(x/16)*1e5+Math.floor(-z/16))||[]).some(p=>pip(p,x,-z));
export const insideB=(x,z)=>inside(x,-z)&&!covered(x,z);
export function toStreet(x,z){const y=-z;
  if(!insideB(x,z))return[x,z];let best=1e9,o=[x,z];for(const r of D.roads){if(r[0]==='rail'||/motorway|trunk/.test(r[0]))continue;const p=r[4];for(let i=0;i<p.length-2;i+=2){const l=Math.hypot(p[i+2]-p[i],p[i+3]-p[i+1]),n=Math.ceil(l/4)||1;for(let k=0;k<=n;k++){const a=p[i]+(p[i+2]-p[i])*k/n,b=p[i+1]+(p[i+3]-p[i+1])*k/n,d=Math.hypot(a-x,b-y);if(d<best&&!insideB(a,-b)){best=d;o=[a,-b];}}}}return o;}
