// Cielo, sol, sombras y postproceso
import * as THREE from 'three';
import {G} from './core.js';
const FS=`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
export class Renderer{
  constructor(canvas,q){
    this.q=q;const r=this.r=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',logarithmicDepthBuffer:false});r.outputColorSpace=THREE.LinearSRGBColorSpace;r.toneMapping=THREE.NoToneMapping;r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;r.shadowMap.autoUpdate=false;this.ds=1;this.fn=0;r.info.autoReset=false;
    this.cam=new THREE.PerspectiveCamera(68,1,.12,9000);this.sc=new THREE.Scene();
    this.sun=new THREE.DirectionalLight(0xffffff,3);this.sun.castShadow=true;const s=this.sun.shadow;s.mapSize.set(q.shadow,q.shadow);s.bias=-.00025;s.normalBias=.05;s.camera.near=1;s.camera.far=2600;this.sc.add(this.sun,this.sun.target);
    this.lights=[...Array(8)].map(()=>{const l=new THREE.PointLight(0xffb56b,0,22,1.6);this.sc.add(l);return l;});
    this.fl=[[-104,-26],[-104,16]].map(([x,z])=>{const l=new THREE.SpotLight(0xffc684,0,170,.62,.7,1.1);l.position.set(x,254,z);l.target.position.set(-48,284,-6);this.sc.add(l,l.target);return l;});   // focos nocturnos del Obradoiro
    this.skyU={uSun:{value:new THREE.Vector3(0,1,0)},uCl:{value:.35},uTime:G.uTime,uN:{value:0},uEnv:{value:0}};
    const sm=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,depthTest:false,uniforms:this.skyU,vertexShader:`varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`,fragmentShader:`varying vec3 d;uniform vec3 uSun;uniform float uCl,uTime,uN,uEnv;
      float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float f5(vec2 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*n(p);p=p*2.03+17.1;a*=.5;}return s;}
      void main(){vec3 v=normalize(d);float e=uSun.y,mu=dot(v,uSun),y=max(v.y,0.);float day=smoothstep(-.12,.18,e),dusk=smoothstep(-.18,.02,e)*(1.-smoothstep(.05,.38,e));
       vec3 zen=mix(vec3(.004,.007,.018),vec3(.085,.21,.52),day),hor=mix(vec3(.012,.016,.03),vec3(.52,.66,.82),day);hor=mix(hor,vec3(.95,.46,.2),dusk*(.35+.65*smoothstep(-.4,1.,mu)));
       vec3 c=mix(hor,zen,pow(smoothstep(0.,.75,y),.55));c+=vec3(1.,.72,.42)*pow(max(mu,0.),6.)*.16*(day+dusk);c+=vec3(1.,.85,.65)*pow(max(mu,0.),180.)*1.2*day;
       if(uEnv<.5)c+=vec3(1.,.93,.8)*smoothstep(.99985,.99993,mu)*60.*smoothstep(-.03,.02,e);
       if(y>.0){float st=step(.9993,h(floor(v.xz/(.3+y)*620.)))*(1.-day);c+=st*.7*(1.-uCl)*smoothstep(.05,.3,y);
        vec2 p=v.xz/(y+.09)*.85+uTime*.0022;float k=f5(p*1.15),k2=f5(p*1.15+uSun.xz*.09);float cv=mix(smoothstep(.62-uCl*.52,.86-uCl*.4,k),1.,smoothstep(.72,.97,uCl));float lt=clamp(.62+(k-k2)*3.2,0.,1.);
        vec3 cc=mix(vec3(.40,.44,.5),vec3(1.05,1.02,.98),lt*(1.-.55*uCl))*mix(.022,1.,day);cc=mix(cc,cc*vec3(1.4,.75,.5),dusk);cc*=mix(1.,.62,smoothstep(.6,1.,uCl));c=mix(c,cc,cv*smoothstep(0.,.13,y)*.95);}
       vec3 gc=mix(vec3(.006),vec3(.17,.175,.14),day);if(v.y<0.)c=mix(hor,gc,smoothstep(0.,-.09,v.y));gl_FragColor=vec4(c,1.);}`});
    this.sky=new THREE.Mesh(new THREE.SphereGeometry(1,48,32),sm);this.sky.frustumCulled=false;this.sky.renderOrder=-100;this.sc.add(this.sky);
    this.skS=new THREE.Scene();const sk2=new THREE.Mesh(this.sky.geometry,sm);sk2.frustumCulled=false;this.skS.add(sk2);this.pm=new THREE.PMREMGenerator(r);
    this.qs=new THREE.Scene();this.qm=new THREE.Mesh(new THREE.PlaneGeometry(2,2));this.qm.frustumCulled=false;this.qs.add(this.qm);this.oc=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
    const U=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,{value:v}]));const M=(u,f)=>new THREE.ShaderMaterial({uniforms:U(u),vertexShader:FS,fragmentShader:'varying vec2 vUv;\n'+f,depthTest:false,depthWrite:false});
    const POS=`uniform sampler2D tD;uniform mat4 iP;vec3 vp(vec2 u){vec4 p=iP*vec4(vec3(u,texture2D(tD,u).r)*2.-1.,1.);return p.xyz/p.w;}`;
    this.mAO=M({tD:null,iP:new THREE.Matrix4(),px:new THREE.Vector2(),pr:1,uR:1.4},POS+`uniform vec2 px;uniform float pr,uR;
      void main(){vec3 p=vp(vUv);if(-p.z>420.){gl_FragColor=vec4(1.);return;}vec3 l=p-vp(vUv-vec2(px.x,0)),r=vp(vUv+vec2(px.x,0))-p,b=p-vp(vUv-vec2(0,px.y)),t=vp(vUv+vec2(0,px.y))-p;vec3 dx=abs(l.z)<abs(r.z)?l:r,dy=abs(b.z)<abs(t.z)?b:t;vec3 n=normalize(cross(dx,dy));
       float rn=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));float o=0.;float R=mix(uR,uR*3.5,smoothstep(12.,120.,-p.z));for(int i=0;i<16;i++){float a=(float(i)+rn)*2.39996,q=sqrt((float(i)+.5)/16.);vec2 u=vUv+vec2(cos(a),sin(a))*q*min(R*pr/-p.z,.16)*vec2(px.x/px.y,1.);vec3 v=vp(u)-p;float d=length(v);o+=max(0.,dot(v,n)/max(d,1e-4)-.06)*smoothstep(R*1.6,R*.25,d);}
       float ao=clamp(1.-o*2.1/16.,0.,1.);gl_FragColor=vec4(mix(ao*ao,1.,smoothstep(200.,420.,-p.z)),-p.z,0.,1.);}`);
    this.mBl=M({t:null,px:new THREE.Vector2()},`uniform sampler2D t;uniform vec2 px;void main(){vec2 c=texture2D(t,vUv).rg;float s=0.,w=0.;for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){vec2 q=texture2D(t,vUv+vec2(i,j)*px).rg;float k=exp(-abs(q.g-c.g)/(.03*c.g+.05));s+=q.r*k;w+=k;}gl_FragColor=vec4(s/w,c.g,0.,1.);}`);
    this.mDn=M({t:null,px:new THREE.Vector2(),th:0},`uniform sampler2D t;uniform vec2 px;uniform float th;void main(){vec3 c=vec3(0);for(int i=0;i<4;i++)c+=min(texture2D(t,vUv+(vec2(i%2,i/2)-.5)*px*2.).rgb,vec3(30.))*.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*(th>0.?max(0.,l-th)/max(l,1e-3):1.),1.);}`);
    this.mGa=M({t:null,d:new THREE.Vector2()},`uniform sampler2D t;uniform vec2 d;void main(){vec3 c=vec3(0);float w=0.;for(int i=-6;i<=6;i++){float k=exp(-float(i*i)/14.);c+=texture2D(t,vUv+d*float(i)).rgb*k;w+=k;}gl_FragColor=vec4(c/w,1.);}`);
    this.mF=M({t:null,tA:null,tB:null,tB2:null,tD:null,iP:new THREE.Matrix4(),iV:new THREE.Matrix4(),uSun:this.skyU.uSun.value,fC:new THREE.Color(),sC:new THREE.Color(),fD:.00016,ex:1,uIn:0,uRain:0,tm:0,asp:1},POS+`uniform sampler2D t,tA,tB,tB2;uniform mat4 iV;uniform vec3 uSun,fC,sC;uniform float fD,ex,uIn,uRain,tm,asp;
      float h(float n){return fract(sin(n)*43758.5453);}
      vec3 aces(vec3 x){const mat3 a=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);x=a*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.432951)+.238081);return clamp(b*x,0.,1.);}
      void main(){vec3 c=texture2D(t,vUv).rgb;float dp=texture2D(tD,vUv).r;float ao=texture2D(tA,vUv).r;c*=mix(1.,ao,.88);
       if(uIn<.5&&dp<1.){vec3 p=vp(vUv);vec3 w=(iV*vec4(p,1.)).xyz;vec3 e=iV[3].xyz;float d=length(w-e);vec3 v=(w-e)/d;float hh=exp(-max(0.,(w.y+e.y)*.5-240.)*.0035);float f=1.-exp(-d*fD*(.35+.65*hh));vec3 fc=fC+sC*pow(max(dot(v,uSun),0.),5.)*.5;c=mix(c,fc,f);}
       c+=texture2D(tB,vUv).rgb*.10+texture2D(tB2,vUv).rgb*.10;
       if(uRain>.01&&uIn<.5){float a=0.;for(int i=0;i<3;i++){float k=float(i)+1.;vec2 u=vec2(vUv.x*asp+vUv.y*.06,vUv.y)*vec2(46.*k,2.6*k);u.y+=tm*(5.+k);float id=h(floor(u.x)*7.1+k*31.);u.y+=id*20.;float q=step(.62,h(floor(u.y)*3.7+id*91.));a+=q*smoothstep(.10,.0,abs(fract(u.x)-.5))*smoothstep(0.,.5,fract(u.y))*smoothstep(1.,.5,fract(u.y))/k;}c+=a*uRain*(.05*fC+.015);}
       c*=vec3(1.035,1.,.94);c=aces(c*ex);c=pow(c,vec3(1./2.2));float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.12);vec2 q=vUv-.5;c*=1.-dot(q,q)*.34;c+=(h(dot(gl_FragCoord.xy,vec2(12.98,78.2)))-.5)/255.;gl_FragColor=vec4(c,1.);}`);
    this.resize();
  }
  // textura en capas que se rellena imagen a imagen, directamente en la GPU
  arrayTex(S,n,srgb){const r=this.r,gl=r.getContext(),t=new THREE.DataArrayTexture(null,S,S,n);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=8;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.source.dataReady=false;t.needsUpdate=true;r.initTexture(t);
    const T=gl.TEXTURE_2D_ARRAY,bind=()=>r.state.bindTexture(T,r.properties.get(t).__webglTexture);
    return{t,put(i,im){bind();gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);gl.texSubImage3D(T,0,0,0,i,S,S,1,gl.RGBA,gl.UNSIGNED_BYTE,im);},done(){bind();gl.generateMipmap(T);}};}
  // baja la resolución interna si el equipo no llega, y la recupera cuando sobra
  adapt(dt){if(this.fixed||dt>.2)return;this.ft=(this.ft??.016)*.96+dt*.04;this.fw=(this.fw||0)+dt;if(this.fw<2.5)return;if(this.ft>.0235&&this.ds>.55){this.ds=Math.max(.55,this.ds*.85);this.dn=(this.dn||0)+1;this.fw=0;this.resize();}else if(this.ft<.0175&&this.ds<1&&this.fw>8*(this.dn||1)){this.ds=Math.min(1,this.ds/.85);this.fw=0;this.resize();}}
  resize(){const w=innerWidth,h=innerHeight,p=Math.min(devicePixelRatio,2)*this.q.scale*this.ds,W=Math.max(2,Math.round(w*p)),H=Math.max(2,Math.round(h*p));this.r.setPixelRatio(1);this.r.setSize(W,H,false);this.r.domElement.style.cssText='width:100%;height:100%;display:block';this.cam.aspect=w/h;this.cam.updateProjectionMatrix();
    for(const k of['m','a','a2','b0','b1','b2','b3','b4'])this[k]?.dispose();const T=(w,h,o={})=>new THREE.WebGLRenderTarget(Math.max(1,w|0),Math.max(1,h|0),{type:THREE.HalfFloatType,depthBuffer:false,...o});
    this.m=T(W,H,{samples:this.q.msaa,depthBuffer:true,depthTexture:new THREE.DepthTexture(W,H,THREE.UnsignedIntType)});this.a=T(W/2,H/2);this.a2=T(W/2,H/2);this.b0=T(W/2,H/2);this.b1=T(W/4,H/4);this.b2=T(W/4,H/4);this.b3=T(W/16,H/16);this.b4=T(W/16,H/16);this.W=W;this.H=H;}
  // hora 0-24, nubes 0-1
  setSky(h,cl,wet){const a=(h-14)/24*Math.PI*2,lat=42.88*Math.PI/180,dec=.18;const sy=Math.sin(lat)*Math.sin(dec)+Math.cos(lat)*Math.cos(dec)*Math.cos(a),sx=-Math.cos(dec)*Math.sin(a),sn=Math.sin(dec)*Math.cos(lat)-Math.cos(dec)*Math.sin(lat)*Math.cos(a);
    const S=this.skyU.uSun.value.set(sx,sy,-sn).normalize();this.skyU.uCl.value=cl;const day=THREE.MathUtils.smoothstep(sy,-.1,.16),low=1-THREE.MathUtils.smoothstep(sy,.02,.42);this.day=day;G.uNight.value=1-THREE.MathUtils.smoothstep(sy,-.07,.09);G.uAmb.value=.12+.88*day;G.uWet.value=wet;
    const over=THREE.MathUtils.smoothstep(cl,.55,.95);this.sun.color.setRGB(1,1-.36*low,.93-.62*low);this.sun.intensity=4.6*THREE.MathUtils.smoothstep(sy,-.02,.14)*(1-.93*over);if(sy<-.02){this.sun.color.setRGB(.5,.65,1);this.sun.intensity=.16*(1-over);}this.sd=sy<-.02?new THREE.Vector3(.4,.75,.35).normalize():S.clone();if(this.sd.y<.09)this.sd.y=.09,this.sd.normalize();
    this.skyU.uEnv.value=1;const e=this.pm.fromScene(this.skS,0,.1,10);this.skyU.uEnv.value=0;this.env?.dispose();this.env=e;this.sc.environment=e.texture;this.sc.environmentIntensity=1.32+.1*over+(1-day)*1.1;
    this.stale=true;for(const l of this.fl){l.intensity=420*G.uNight.value;l.visible=G.uNight.value>.05;}for(const l of this.lights)l.visible=G.uNight.value>.05;const f=this.mF.uniforms;f.fC.value.setRGB(.5,.6,.72).multiplyScalar(.02+.8*day).lerp(new THREE.Color(.62*day+.015,.64*day+.017,.66*day+.022),over*.8);const dusk=THREE.MathUtils.smoothstep(sy,-.15,.03)*(1-THREE.MathUtils.smoothstep(sy,.05,.35));f.fC.value.lerp(new THREE.Color(.72,.45,.3),dusk*.5*(1-over));f.sC.value.setRGB(1,.72,.45).multiplyScalar(day*(1-over)*.6);f.fD.value=.00013+.00055*over+.0007*wet;f.uRain.value=wet>.6?1:0;this.exO=1.0+(1-day)*1.5+over*.22;}
  // compila los materiales con las luces de la noche encendidas (o apagadas) para que el primer anochecer no congele el juego
  warm(c){const L=[...this.lights,...this.fl],v=L.map(l=>l.visible),rt=this.r.getRenderTarget();this.r.setRenderTarget(this.m);for(const on of[!v[0],v[0]]){for(const l of L)l.visible=on;this.r.compile(this.sc,c);}L.forEach((l,i)=>l.visible=v[i]);this.r.setRenderTarget(rt);}
  full(m,rt){this.qm.material=m;this.r.setRenderTarget(rt);this.r.render(this.qs,this.oc);}
  render(inside,t){const r=this.r,c=this.cam;r.info.reset();G.uCam.value.copy(c.position);
    this.fn++;const mv=this.lp?this.lp.distanceTo(c.position):9;const su=this.fn%2===0||this.stale||mv>4;(this.lp||(this.lp=new THREE.Vector3())).copy(c.position);r.shadowMap.needsUpdate=su;if(su)this.stale=false;
    if(!inside&&su){const g=this.gy??c.position.y,hh=Math.max(0,c.position.y-g),S=Math.min(620,95+hh*1.6);const cs=this.sun.shadow.camera;if(Math.abs(cs.right-S)>S*.12){cs.left=cs.bottom=-S;cs.right=cs.top=S;cs.updateProjectionMatrix();this.sun.shadow.normalBias=.03+S*.0005;}
      const f=new THREE.Vector3();c.getWorldDirection(f);f.y=0;if(f.lengthSq()>0)f.normalize();const p=c.position.clone().addScaledVector(f,cs.right*.62);p.y=g;const tx=2*cs.right/this.q.shadow,z=this.sd,x=new THREE.Vector3(0,1,0).cross(z).normalize(),y=z.clone().cross(x);const sn=v=>Math.round(p.dot(v)/tx)*tx;p.copy(x.clone().multiplyScalar(sn(x))).addScaledVector(y,sn(y)).addScaledVector(z,p.dot(z)*0+Math.round((c.position.x*z.x+g*z.y+c.position.z*z.z)/8)*8);
      this.sun.target.position.copy(p);this.sun.position.copy(p).addScaledVector(z,1300);this.sun.target.updateMatrixWorld();}
    r.setRenderTarget(this.m);r.clear();r.render(inside?inside.scene:this.sc,c);
    const dt=this.m.depthTexture,A=this.mAO.uniforms;A.tD.value=dt;A.iP.value.copy(c.projectionMatrixInverse);A.px.value.set(1/this.W,1/this.H);A.pr.value=.5*c.projectionMatrix.elements[5];A.uR.value=1.3;this.full(this.mAO,this.a);
    this.mBl.uniforms.t.value=this.a.texture;this.mBl.uniforms.px.value.set(2/this.W,2/this.H);this.full(this.mBl,this.a2);
    const dn=(a,b,th)=>{const u=this.mDn.uniforms;u.t.value=a.texture;u.px.value.set(1/a.width,1/a.height);u.th.value=th;this.full(this.mDn,b);},ga=(a,b)=>{const u=this.mGa.uniforms;u.t.value=a.texture;u.d.value.set(1/a.width,0);this.full(this.mGa,b);u.t.value=b.texture;u.d.value.set(0,1/a.height);this.full(this.mGa,a);};
    dn(this.m,this.b0,1.3);dn(this.b0,this.b1,0);ga(this.b1,this.b2);dn(this.b1,this.b3,0);ga(this.b3,this.b4);
    const F=this.mF.uniforms;F.t.value=this.m.texture;F.tA.value=this.a2.texture;F.tB.value=this.b1.texture;F.tB2.value=this.b3.texture;F.tD.value=dt;F.iP.value.copy(c.projectionMatrixInverse);F.iV.value.copy(c.matrixWorld);F.uIn.value=inside?1:0;F.ex.value=inside?(inside.ex??1):this.exO;F.tm.value=t%100;F.asp.value=this.W/this.H;this.full(this.mF,null);}
}
