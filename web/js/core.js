// Núcleo: texturas, materiales y constructor de geometría
import * as THREE from 'three';
export const G = {               // uniformes globales compartidos
  tC:{value:null}, tN:{value:null}, tF:{value:null}, uWet:{value:0}, uNight:{value:0}, uTime:{value:0}, uCam:{value:new THREE.Vector3()},
  uOrtho:{value:null}, uSunC:{value:new THREE.Color(1,1,1)}, uAmb:{value:1}, uTreeR:{value:120}
};
// índices de capa de textura
export const L = {STONE:0,PLASTER:1,TILE:2,FINE:3,ASPH:4,SLAB:5,SETT:6,WALK:7,GRASS:8,FOREST:9,GRAVEL:10,WOOD:11,DWOOD:12,MARBLE:13,RUBBLE:14,BARK:15,BRICK:16,FLAG:17,SLATE:18,CONC:19,PLAIN:20,METAL:21,GOLD:22,GLASS:23,EMIT:24};
const NL=20;
// Las imágenes van directas del decodificador a la GPU: sin copia en memoria de JavaScript
export async function loadTextures(R,onp){
  let k=0;const T={c:R.arrayTex(1024,NL,true),n:R.arrayTex(1024,NL,false)};
  await Promise.all([...Array(NL*2).keys()].map(async i=>{const t=i<NL?'c':'n',im=await createImageBitmap(await (await fetch(`tex/${t}${i%NL}.jpg`)).blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'});T[t].put(i%NL,im);im.close();onp&&onp(++k/(NL*2));}));
  T.c.done();T.n.done();G.tC.value=T.c.t;G.tN.value=T.n.t;
}
// fachadas fotografiadas: BC1 con mipmaps, ya comprimidas en disco
export async function loadPhotos(R,n,S,onp){const gl=R.r.getContext(),e=gl.getExtension('WEBGL_compressed_texture_s3tc_srgb'),an=gl.getExtension('EXT_texture_filter_anisotropic');if(!e||!n||n>gl.getParameter(gl.MAX_ARRAY_TEXTURE_LAYERS))return;
  const A=gl.TEXTURE_2D_ARRAY,F=e.COMPRESSED_SRGB_S3TC_DXT1_EXT,tx=gl.createTexture(),lv=Math.log2(S)+1,t=new THREE.DataArrayTexture(null,S,S,n),sz=[...Array(lv).keys()].map(l=>Math.max(1,(S>>l)+3>>2)**2*8);
  // cada nivel se junta entero y se sube de una vez: por capas sueltas, ANGLE dejaba alguna en negro
  const N=sz.map(z=>new Uint8Array(z*n));let q=0,k=0;const go=async()=>{while(q<n){const i=q++,b=new Uint8Array(await new Response((await fetch(`fotos/${i}.bin.gz`)).body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());let o=0;for(let l=0;l<lv;l++){N[l].set(b.subarray(o,o+sz[l]),i*sz[l]);o+=sz[l];}onp&&onp(++k/n);}};
  await Promise.all([1,2,3,4,5,6].map(go));
  R.r.state.bindTexture(A,tx);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);for(let l=0;l<lv;l++){gl.compressedTexImage3D(A,l,F,S>>l,S>>l,n,0,N[l]);N[l]=null;}
  for(const [a,b] of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MAX_LEVEL,lv-1]])gl.texParameteri(A,a,b);if(an)gl.texParameteri(A,an.TEXTURE_MAX_ANISOTROPY_EXT,8);const p=R.r.properties.get(t);p.__webglTexture=tx;p.__webglInit=true;p.__version=t.version;G.tF.value=t;}
// Lista que crece sobre un array tipado
export class Buf{constructor(T,n=1536){this.a=new T(n);this.length=0;}
  need(k){if(this.length+k>this.a.length){const b=new this.a.constructor(Math.ceil((this.length+k)*1.7));b.set(this.a.subarray(0,this.length));this.a=b;}return this;}
  push(...v){this.need(v.length);for(const x of v)this.a[this.length++]=x;}
  attr(n,norm=false){const t=new THREE.BufferAttribute(this.a.slice(0,this.length),n,norm);t.onUpload(free);this.a=null;return t;}}
function free(){this.array=null;}      // ya está en la GPU
export const GLSL=/*glsl*/`
precision highp sampler2DArray;
uniform sampler2DArray tC,tN;uniform float uWet,uNight,uTime,uAmb;uniform vec3 uCam,uSunC;
varying vec3 vW;
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.5+vn(p*2.1+7.)*.27+vn(p*4.3+3.)*.15+vn(p*9.1)*.08;}
const float SC[20]=float[20](.66,.3,.38,.7,.28,.36,.42,.33,.35,.3,.4,.4,.5,.3,.38,.8,.5,.3,.45,.4);
struct S3{vec3 c;vec3 n;float r;};
S3 lay(float l,vec2 uv){float s=SC[int(l)];vec4 c=texture(tC,vec3(uv*s,l));vec4 m=texture(tN,vec3(uv*s,l));vec2 n=m.xy*2.-1.;return S3(c.rgb/.3,vec3(n,sqrt(max(.05,1.-dot(n,n)))),m.z);}
`;
export function addU(sh){for(const k in G)sh.uniforms[k]=G[k];}
// Material general teñible: cada vértice lleva color + capa
export function uber(opt={}){
  const m=new THREE.MeshStandardMaterial({roughness:1,metalness:0,side:opt.side??THREE.FrontSide});
  m.envMapIntensity=opt.env??1;
  m.onBeforeCompile=sh=>{addU(sh);
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 cl;varying float vL;varying vec3 vW,vC;flat varying vec3 vN0;')
     .replace('#include <begin_vertex>',`#include <begin_vertex>
      vL=cl.w;vC=cl.xyz/255.;vC*=vC*2.;vec4 wp0=vec4(position,1.);vec3 wn0=normal;
      #ifdef USE_INSTANCING
       wp0=instanceMatrix*wp0;wn0=mat3(instanceMatrix)*wn0;
      #endif
      vW=(modelMatrix*wp0).xyz;vN0=normalize(mat3(modelMatrix)*wn0);`);
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\n'+GLSL+'varying float vL;varying vec3 vC;flat varying vec3 vN0;\nvec3 gT,gB,gn;float gR,gM;vec3 gE;')
     .replace('#include <color_fragment>',`#include <color_fragment>
      diffuseColor.rgb*=vC;{float l=floor(vL+.5);vec3 N=vN0;
      if(abs(N.y)>.97){gT=vec3(1,0,0);gB=vec3(0,0,-sign(N.y));}else{gT=normalize(vec3(N.z,0.,-N.x));gB=cross(N,gT);}
      vec2 uv=vec2(dot(vW,gT),dot(vW,gB));gn=vec3(0,0,1);gR=.6;gM=0.;gE=vec3(0);
      if(l<19.5){S3 s=lay(l,uv);diffuseColor.rgb*=s.c;gn=s.n;gR=s.r;
        if(l<.5)gn.xy*=.55;if(l<.5||l==3.||l==14.){float g=fbm(uv*.35+vW.y*.05),st=vn(vec2(uv.x*2.3,uv.y*.12));
          diffuseColor.rgb*=mix(.62,1.12,smoothstep(.2,.75,g*.65+st*.4));
          diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.05,.98,.72),smoothstep(.55,.8,vn(uv*.9+20.))*.5);}
        else if(l==1.){diffuseColor.rgb*=mix(.84,1.03,smoothstep(.15,.7,fbm(vec2(uv.x*.9,uv.y*.16))));}
        else if(l==2.){float g=fbm(vW.xz*.35);diffuseColor.rgb*=mix(.6,1.15,g);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.16,.09),smoothstep(.55,.85,vn(vW.xz*1.3))*.4);}
      }else if(l==21.){gM=.75;gR=.38;}else if(l==22.){gM=1.;gR=.27;gn=normalize(vec3(vn(uv*9.)-.5,vn(uv*9.+9.)-.5,2.2));}
      else if(l==23.){gM=.55;gR=.06;}else if(l==24.){gE=diffuseColor.rgb*2.6;}else if(l>=25.){gE=diffuseColor.rgb*uNight*3.;gR=.3;}
      float w=uWet*smoothstep(.3,.9,N.y);diffuseColor.rgb*=1.-.4*uWet*step(l,19.5);gR=mix(gR,.12,w*.8);gn=normalize(mix(gn,vec3(0,0,1),w*.6));}`)
     .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(gR,.04,1.);')
     .replace('#include <metalnessmap_fragment>','float metalnessFactor=gM;')
     .replace('#include <normal_fragment_maps>',`{vec3 Vn=normalize((viewMatrix*vec4(gT*gn.x+gB*gn.y,0.)).xyz+1e-5);float am=length(gn.xy);float fd=1.-smoothstep(30.,160.,length(vViewPosition));normal=normalize(normal*max(gn.z,.3)+Vn*am*fd);}`)
     .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=gE;');
  };
  m.customProgramCacheKey=()=>'uber';
  return m;
}
// ---- constructor ----
const _v=new THREE.Vector3(),_n=new THREE.Vector3(),_m3=new THREE.Matrix3();
const geoCache={};const gc=(k,f)=>geoCache[k]||(geoCache[k]=f().toNonIndexed());
export const rgb=(r,g,b)=>g===undefined?[(r>>16)&255,(r>>8)&255,r&255].map(v=>(v/255)**2.2):[r/255,g/255,b/255].map(v=>v**2.2);
export class Builder{
  constructor(){this.p=new Buf(Float32Array);this.n=new Buf(Int8Array,2048);this.c=new Buf(Uint8Array,2048);this.solids=[];this.seats=[];this.st=[new THREE.Matrix4()];this.col=[1,1,1];this.lay=L.PLAIN;}
  get M(){return this.st[this.st.length-1];}
  push(x=0,y=0,z=0,ry=0,s=1,rx=0,rz=0){const m=new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')),typeof s==='number'?new THREE.Vector3(s,s,s):new THREE.Vector3(...s));this.st.push(this.M.clone().multiply(m));return this;}
  pop(){this.st.pop();return this;}
  seat(clips,kind,p,ry=0,x=0,y=0,z=0){const e=this.M.elements;_v.set(x,y,z).applyMatrix4(this.M);this.seats.push({x:_v.x,y:_v.y,z:_v.z,yaw:Math.atan2(e[8],e[10])+ry,clips,kind,p});return this;}
  mat(c,l){this.col=Array.isArray(c)?c:rgb(c);if(l!==undefined)this.lay=l;return this;}
  tri(a,b,c,na,nb,nc){const M=this.M;_m3.getNormalMatrix(M);const flip=M.determinant()<0;
    let P=[a,b,c],N=[na,nb,nc];
    if(!na){const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];N=[n,n,n];}
    if(flip){P=[a,c,b];N=[N[0],N[2],N[1]];}
    const p=this.p.need(9),q=this.n.need(12),k=this.c.need(12),K=this.col,e=v=>Math.min(255,Math.sqrt(Math.max(0,v)*.5)*255+.5);let i0=p.length,j=q.length;const cr=e(K[0]),cg=e(K[1]),cb=e(K[2]);
    for(let i=0;i<3;i++,i0+=3,j+=4){const a=P[i],b=N[i];_v.set(a[0],a[1],a[2]).applyMatrix4(M);_n.set(b[0],b[1],b[2]).applyMatrix3(_m3).normalize();p.a[i0]=_v.x;p.a[i0+1]=_v.y;p.a[i0+2]=_v.z;q.a[j]=_n.x*127;q.a[j+1]=_n.y*127;q.a[j+2]=_n.z*127;k.a[j]=cr;k.a[j+1]=cg;k.a[j+2]=cb;k.a[j+3]=this.lay;}p.length+=9;q.length=k.length=j;
    return this;}
  quad(a,b,c,d){this.tri(a,b,c);this.tri(a,c,d);return this;}
  geo(g){const p=g.attributes.position.array,n=g.attributes.normal.array;for(let i=0;i<p.length;i+=9)this.tri([p[i],p[i+1],p[i+2]],[p[i+3],p[i+4],p[i+5]],[p[i+6],p[i+7],p[i+8]],[n[i],n[i+1],n[i+2]],[n[i+3],n[i+4],n[i+5]],[n[i+6],n[i+7],n[i+8]]);return this;}
  // caja con centro en x,z y base en y
  box(x,y,z,w,h,d,solid=false,ry=0){this.push(x,y+h/2,z,ry,[w,h,d]);this.geo(gc('b',()=>new THREE.BoxGeometry(1,1,1)));if(solid)this._solid();this.pop();return this;}
  _solid(){const M=this.M,e=M.elements;const sx=Math.hypot(e[0],e[2]),sz=Math.hypot(e[8],e[10]);const y0=e[13]-Math.abs(e[5])/2,y1=e[13]+Math.abs(e[5])/2;this.solids.push({x:e[12],z:e[14],hx:sx/2,hz:sz/2,c:e[0]/sx,s:e[2]/sx,y0,y1});}
  solid(x,y,z,w,h,d,ry=0){this.push(x,y+h/2,z,ry,[w,h,d]);this._solid();this.pop();return this;}
  cyl(x,y,z,r0,r1,h,seg=12,solid=false){this.push(x,y+h/2,z,0,[1,h,1]);const k=`c${r0.toFixed(3)}_${r1.toFixed(3)}_${seg}`;this.geo(gc(k,()=>new THREE.CylinderGeometry(r1,r0,1,seg)));this.pop();if(solid)this.solid(x,y,z,r0*1.8,h,r0*1.8);return this;}
  sph(x,y,z,r,seg=12,sy=1){this.push(x,y,z,0,[r,r*sy,r]);this.geo(gc('s'+seg,()=>new THREE.SphereGeometry(1,seg,Math.ceil(seg*.7))));this.pop();return this;}
  dome(x,y,z,r,h,seg=16){this.push(x,y,z,0,[r,h,r]);this.geo(gc('d'+seg,()=>new THREE.SphereGeometry(1,seg,Math.ceil(seg/2),0,Math.PI*2,0,Math.PI/2)));this.pop();return this;}
  lathe(x,y,z,pts,seg=16){this.push(x,y,z);const g=new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(p[0],p[1])),seg).toNonIndexed();this.geo(g);this.pop();return this;}
  pyr(x,y,z,w,h,d=w){const a=w/2,b=d/2;this.push(x,y,z);this.tri([-a,0,b],[a,0,b],[0,h,0]).tri([a,0,b],[a,0,-b],[0,h,0]).tri([a,0,-b],[-a,0,-b],[0,h,0]).tri([-a,0,-b],[-a,0,b],[0,h,0]);this.pop();return this;}
  gable(x,y,z,w,h,d){const a=w/2,b=d/2;this.push(x,y,z);this.quad([-a,0,b],[0,h,b],[0,h,-b],[-a,0,-b]);this.quad([a,0,-b],[0,h,-b],[0,h,b],[a,0,b]);this.tri([-a,0,b],[a,0,b],[0,h,b]);this.tri([a,0,-b],[-a,0,-b],[0,h,-b]);this.pop();return this;}
  // perfil 2D (x,y) extruido en z; holes = lista de perfiles
  ext(x,y,z,pts,depth,holes=[],seg=10){const s=pts instanceof THREE.Shape?pts:new THREE.Shape(pts.map(p=>new THREE.Vector2(p[0],p[1])));for(const h of holes)s.holes.push(h instanceof THREE.Path?h:new THREE.Path(h.map(p=>new THREE.Vector2(p[0],p[1]))));
    const g0=new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:false,curveSegments:seg});const g=g0.index?g0.toNonIndexed():g0;this.push(x,y,z-depth/2);this.geo(g);this.pop();return this;}
  // muro con hueco en arco: ancho w, alto h, hueco ow × oh (oh = arranque)
  archWall(x,y,z,w,h,d,ow,oh,ry=0,pointed=0){this.push(x,y,z,ry);this.ext(0,0,0,[[-w/2,0],[-ow/2,0],...arcPts(0,oh,ow/2,pointed).reverse(),[ow/2,0],[w/2,0],[w/2,h],[-w/2,h]],d);this.pop();return this;}
  // arquivolta (anillo semicircular)
  ring(x,y,z,r0,r1,d,ry=0,a0=0,a1=Math.PI,seg=14){this.push(x,y,z,ry);const o=[],i=[];for(let k=0;k<=seg;k++){const a=a0+(a1-a0)*k/seg;o.push([Math.cos(a)*r1,Math.sin(a)*r1]);i.push([Math.cos(a)*r0,Math.sin(a)*r0]);}
    for(let k=0;k<seg;k++){const A=o[k],B=o[k+1],C=i[k+1],D=i[k],f=d/2;this.quad([...A,f],[...B,f],[...C,f],[...D,f]);this.quad([...B,-f],[...A,-f],[...D,-f],[...C,-f]);this.quad([...A,-f],[...B,-f],[...B,f],[...A,f]);this.quad([...D,f],[...C,f],[...C,-f],[...D,-f]);}this.pop();return this;}
  // bóveda de cañón vista desde dentro: eje z
  vault(x,y,z,r,len,seg=14,ry=0,sy=1){this.push(x,y,z,ry);for(let k=0;k<seg;k++){const a=Math.PI*k/seg,b=Math.PI*(k+1)/seg,A=[Math.cos(a)*r,Math.sin(a)*r*sy],B=[Math.cos(b)*r,Math.sin(b)*r*sy],f=len/2;
      const na=[-Math.cos(a),-Math.sin(a),0],nb=[-Math.cos(b),-Math.sin(b),0];
      this.tri([...A,-f],[...A,f],[...B,f],na,na,nb).tri([...A,-f],[...B,f],[...B,-f],na,nb,nb);}this.pop();return this;}
  // figura humana esquemática para estatuas
  statue(x,y,z,h=1.8,ry=0){this.push(x,y,z,ry,h/1.8);
    // túnica con pliegues
    const seg=16,R=[[0,.27],[.25,.255],[.6,.215],[.92,.185],[1.12,.2],[1.32,.215],[1.42,.17],[1.48,.075],[1.54,.062]];const pt=(i,k)=>{const a=k/seg*Math.PI*2,[yy,r]=R[i],f=1+(k%2?.1:-.08)*Math.max(0,1-yy/1.1);return[Math.sin(a)*r*f*1.08,yy,Math.cos(a)*r*f*(yy>1.1?.68:.86)];};
    for(let i=0;i<R.length-1;i++)for(let k=0;k<seg;k++)this.quad(pt(i,k),pt(i,k+1),pt(i+1,k+1),pt(i+1,k));
    this.push(0,1.66,.015,0,[.098,.128,.112]).sph(0,0,0,1,10).pop();this.push(0,1.56,.075,0,[.06,.09,.05]).sph(0,0,0,1,7).pop();
    for(const q of[-1,1]){this.push(q*.2,1.36,0,0,1,Math.PI-.12,q*.1).cyl(0,0,0,.075,.06,.36,7).pop();this.push(q*.225,1.02,.03,-q*.75,1,1.15).cyl(0,0,0,.062,.045,.27,7).pop();}
    this.box(.07,1.05,.2,.13,.18,.05);this.pop();return this;}
  pinnacle(x,y,z,h,r=.35){this.lathe(x,y,z,[[r*1.2,0],[r*1.2,h*.12],[r*.7,h*.18],[r*.95,h*.35],[r*.55,h*.5],[r*.2,h*.6],[r*.34,h*.7],[r*.3,h*.8],[.02,h]],8);return this;}
  stairs(x,y,z,w,n,rise,run,ry=0,solid=true){this.push(x,y,z,ry);for(let i=0;i<n;i++)this.box(0,0,-(i+.5)*run,w,rise*(i+1),run,solid);this.pop();return this;}
  build(mat){const g=new THREE.BufferGeometry();g.setAttribute('position',this.p.attr(3));g.setAttribute('normal',this.n.attr(4,true));g.setAttribute('cl',this.c.attr(4));g.computeBoundingSphere();
    if(!mat)return g;const m=new THREE.Mesh(g,mat);m.castShadow=m.receiveShadow=true;return m;}
}
// Junta muchas geometrías en una sola orden de dibujo (multi-draw); cada trozo se sigue descartando si no se ve
export function batch(scene,L,mat,cast=true){L=L.filter(g=>g.attributes.position.count);let v=0,x=0;for(const g of L){v+=g.attributes.position.count;x+=g.index?g.index.count:0;}
  const b=new THREE.BatchedMesh(L.length,v,x,mat),s=new THREE.Sphere();L.forEach((g,i)=>{const id=b.addGeometry(g);b.addInstance(id);b.getBoundingSphereAt(id,s);L[i]=null;});
  for(const a of[...Object.values(b.geometry.attributes),b.geometry.index])a?.onUpload(function(){this.array=new this.array.constructor(0);});
  b.castShadow=cast;b.receiveShadow=true;b.frustumCulled=false;b.matrixAutoUpdate=false;scene.add(b);return b;}
export function arcPts(cx,cy,r,pointed=0,seg=14){const o=[];if(!pointed)for(let i=0;i<=seg;i++){const a=Math.PI*i/seg;o.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r]);}
  else{const R=r*(1+pointed),c=R-r,am=Math.acos(c/R);for(let i=0;i<=seg/2;i++){const a=am*i/(seg/2);o.push([cx-c+Math.cos(a)*R,cy+Math.sin(a)*R]);}for(let i=seg/2-1;i>=0;i--){const a=am*i/(seg/2);o.push([cx+c-Math.cos(a)*R,cy+Math.sin(a)*R]);}}return o;}
export async function gzjson(u){const r=await fetch(u);return JSON.parse(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).text());}
export const hash=(a,b=0)=>{let x=Math.sin(a*127.1+b*311.7)*43758.5453;return x-Math.floor(x);};
