// Shader de fachadas: ventanas con profundidad, persianas, galerías, bajos comerciales, soportales
import * as THREE from 'three';
import {GLSL,addU} from './core.js';
import {COMUN,REPARTO} from './ocos.js';
// variantes (bits): 1 balcón · 2 bajo comercial · 4 soportal · 8 ciego · 16 galería · 32 persiana · 64 persiana/puerta de garaje · 128 iglesia
export function facadeMaterial(){
  const m=new THREE.MeshStandardMaterial({roughness:1});
  m.onBeforeCompile=sh=>{addU(sh);
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 a0,a1,a2,cl;attribute vec4 a3,a4;flat varying vec4 v3,v4;varying vec3 vW;flat varying vec3 vC;varying vec2 vUV;flat varying vec4 v0,v1,v2;flat varying vec3 vN0;')
     .replace('#include <begin_vertex>','#include <begin_vertex>\nvC=cl.xyz/255.;vC*=vC*2.;vW=position;vN0=normal;vUV=vec2(a0.x,position.y-a0.z);v0=a0;v1=a1;v2=a2;v3=a3;v4=a4;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\n'+GLSL+`
flat varying vec3 vC;flat varying vec4 v0,v1,v2;flat varying vec4 v3,v4;flat varying vec3 vN0;varying vec2 vUV;uniform vec4 uOc;
${COMUN}${REPARTO}
vec3 gT,gB,gn;float gR,gM;vec3 gE;
bool bit(int v,int b){return (v&b)!=0;}
float bx(vec2 p,vec2 h,float a){vec2 d=abs(p)-h;return 1.-smoothstep(-a,a,max(d.x,d.y));}
float ln(float x,float w,float a){return 1.-smoothstep(w-a,w+a,abs(x));}
`).replace('#include <color_fragment>',`#include <color_fragment>
diffuseColor.rgb*=vC;
{
 int st=int(v1.x+.5),vr=int(v1.z+.5);float seed=v1.y,nb=v1.w,len=v0.y,ww=v2.x,wh=v2.y,sill=v2.z,fh=v2.w,gf=v3.x,eave=v0.w-v0.z,mg=v3.y;
 vec3 N=vN0;gT=normalize(vec3(N.z,0.,-N.x));gB=vec3(0,1,0);vec2 uv=vUV;vec2 tuv=vec2(dot(vW,gT),vW.y);
 float aa=clamp(length(fwidth(uv))*.6,.001,.35);float far=smoothstep(.06,.28,aa);
 vec3 V=normalize(cameraPosition-vW);vec3 d=vec3(-dot(V,gT),-V.y,max(.08,dot(V,N)));   // hacia dentro
 bool cas=abs(v4.w)>.5;   // casilla de una fachada con ficha: un hueco por paño
 float bl=capaMuro(st,seed);
 S3 s=lay(bl==21.?1.:bl,tuv);vec3 base=diffuseColor.rgb;vec3 col=(bl==16.?vec3(.30,.155,.105)*mix(vec3(dot(s.c,vec3(.33))),s.c,.35):base*s.c);gn=s.n;if(bl==0.)gn.xy*=.55;gR=s.r;gM=0.;gE=vec3(0);
 float gr=fbm(vec2(tuv.x*.5,tuv.y*.14)+seed);
 if(bl==0.||bl==14.){col*=mix(.6,1.12,smoothstep(.2,.7,gr));col=mix(col,col*vec3(1.05,.98,.74),smoothstep(.55,.8,vn(tuv*.9+20.))*.5);}
 else col*=mix(.78,1.04,smoothstep(.15,.62,gr));
 if(!cas)col*=mix(.72,1.,smoothstep(0.,1.1,uv.y+.25))*mix(.8,1.,smoothstep(0.,.8,eave-uv.y));
 vec3 stone=vec3(.45,.39,.295);if(st==0||st==6||st==8){base*=vec3(1.12,.985,.86);col*=vec3(1.12,.985,.86);}
 if(st==5){float c=sin(tuv.x*20.);gn=normalize(vec3(c*.5*(1.-far),0,1));gR=.45;gM=.3;col=base*(.85+.15*c*(1.-far));}
 bool blind=bit(vr,8)||(nb<.5&&!cas);
 if(!blind){
  float cx,y0,bi,fl,gb;vec2 h;int tp=hueco(uv,st,vr,seed,nb,len,v2,v3,v4,eave,cx,h,y0,bi,fl,gb);float x=uv.x-cx,id=seed+bi*7.+fl*31.,bw=cas?len:(len-2.*mg)/nb,fb=fl<.5?0.:gf+(fl-1.)*fh,fhh=cas?h.y+.8:fl<.5?gf:fh;
  // zócalo e impostas de piedra
  if(!cas&&(st==1||st==2||st==3||st==4)){float zy=mix(v4.x,v4.y,uv.x/len)+.62,z=1.-smoothstep(zy-aa,zy+aa,uv.y);S3 g=lay(0.,tuv);if(st!=4)col=mix(col,stone*g.c,z);
    if(st==1){float im=ln(uv.y-gf,.11,aa)+ (1.-smoothstep(.28,.28+aa,uv.x))+smoothstep(len-.28-aa,len-.28,uv.x);col=mix(col,stone*g.c*1.05,clamp(im,0.,1.));}}
  if(!cas&&(st==0||st==6)){float im=ln(uv.y-gf,.12,aa);col*=1.+.22*im;}
  if(!cas&&(st==2||st==3))col*=1.-.18*ln(uv.y-fb,.05,aa)*step(.5,fl);
  if(tp>0){
   bool shop=tp==3,arc=tp==5,gal=tp==6,gar=tp==4,door=tp==2||tp==9,ter=tp==8;
   vec2 p=vec2(x,uv.y-y0);            // origen: centro inferior del hueco
   float dep=arc?1.1:shop?.36:gar?.2:door?.3:gal?.03:ter?1.3:st==6||st==8?.4:.25;h.x*=.5;
   vec2 q=p-vec2(0.,h.y*.5);
   float hh=h.x;float dv;          // distancia con arco opcional
   bool rnd=arc||tp==7;
   {vec2 e=abs(q)-vec2(h.x,h.y*.5);dv=max(e.x,e.y);if(rnd){float cy=h.y-h.x;if(p.y>cy)dv=length(vec2(p.x,p.y-cy))-h.x;}}
   if(dv<0.&&!gal&&distance(vW-gT*x-vec3(0.,p.y,0.),uOc.xyz)<uOc.w)discard;   // cerca: hueco de verdad (ocos.js)
   // jambas de granito
   if((st==0||st==1||st==6||st==8)&&!shop){float fr=smoothstep(.2+aa,.2-aa,dv)*smoothstep(-aa,aa,dv);S3 g=lay(3.,tuv);col=mix(col,stone*1.18*g.c,fr);gn=mix(gn,vec3(0,0,1),fr*.7);col*=1.-.35*smoothstep(.24+aa,.2,dv)*smoothstep(.2-aa,.21,dv)*(1.-far);}
   float in_=1.-smoothstep(-aa,aa,dv);
   if(in_>.001){
     vec2 p2=p+d.xy/d.z*dep;       // paralaje del retranqueo
     vec2 q2=p2-vec2(0.,h.y*.5);vec2 e=abs(q2)-vec2(h.x,h.y*.5);float d2=max(e.x,e.y);if(rnd){float cy=h.y-h.x;if(p2.y>cy)d2=length(vec2(p2.x,p2.y-cy))-h.x;}
     float rev=smoothstep(-aa,aa,d2)*(1.-far);
     vec3 wc;vec3 wn=vec3(0,0,1);float wr=.5,wm=0.;vec3 we=vec3(0);float lt;
     float hsh=h11(id);float on=step(1.-.38*uNight,h11(id+9.))*uNight;
     vec3 frc=carpin(st,seed);
     vec3 warm=mix(vec3(1.,.62,.28),vec3(1.,.86,.62),h11(id+4.));
     if(arc){vec3 r=room(p2,d,vec2(bw,gf),3.4,seed,lt);S3 g=lay(0.,vec2(p2.x+d.x/d.z*3.,p2.y+d.y/d.z*3.));wc=stone*g.c*lt*.55;wr=.9;we=warm*uNight*.28*lt;
        vec2 b=p2+d.xy/d.z*3.4;if(d.z>.15&&b.y>0.&&b.y<2.7&&abs(b.x)<bw*.32){wc=mix(vec3(.05,.06,.07),vec3(.25,.12,.05),step(.6,hsh));we+=warm*(.10+uNight*.5)*step(hsh,.6);}}
     else if(gar){float g=fract(p.y*9.);wc=mix(vec3(.55,.56,.56),vec3(.32,.2,.12),step(500.,seed))*(.8+.2*mix(g,.5,far));wr=.5;wn=normalize(vec3(0,(g-.5)*.8*(1.-far),1));}
     else if(door){float pn=bx(vec2(abs(p2.x)-h.x*.5,fract(p2.y*1.1)-.5),vec2(h.x*.34,.36),aa+.01);S3 g=lay(12.,p2);wc=madera(seed)*g.c*(1.-.3*pn);
        if(tp==9){float gl=bx(vec2(p2.x,p2.y-h.y*.5),vec2(h.x-.09,h.y*.5-.09),aa);wc=mix(frc,vec3(.1),gl);wm=.5*gl;wr=mix(.4,.07,gl);we=warm*gl*(.04+uNight*.4);}
        wc*=1.-.7*ln(p2.x,.012,aa)*(1.-far);}
     else if(ter){float pr=smoothstep(.98,.92,p.y);wc=mix(base*.32*smoothstep(-.1,1.,p2.y/h.y+.2),base*1.05,pr);wr=.8;float gl=bx(vec2(p2.x,p2.y-1.1),vec2(h.x*.7,1.05),aa)*(1.-pr);wc=mix(wc,vec3(.12,.14,.16),gl);wm=.5*gl;wr=mix(.8,.08,gl);we=warm*gl*on*.6;rev=0.;}
     else if(shop&&h11(seed+bi*3.)>.8&&!cas){float g=fract(p.y*10.);wc=mix(vec3(.5),base*.5,.4)*(.75+.25*mix(g,.5,far));wm=.3;wr=.5;wn=normalize(vec3(0,(g-.5)*(1.-far),1));}
     else{
       vec3 r=room(p2+vec2(0,shop?0.:.7),d,vec2(bw,fhh),shop?5.:3.2,id,lt);
       float night=shop?uNight*step(.25,h11(id+2.)):on;
       wc=vec3(.2,.23,.25);wm=.62;wr=.05;we=r*mix(.085*uAmb,.0,far*.4)+r*warm*night*1.5;
       if(far>.01)we=mix(we,vec3(.045,.05,.055)*uAmb+warm*night*.55,far);
       // visillos
       if(!shop&&st!=5&&st!=7&&hsh>.45){float cu=smoothstep(.0,.1,abs(p2.x)-h.x*(.35+.5*h11(id+6.)));vec3 cc=vec3(.75,.73,.68)*(.75+.25*sin(p2.x*40.)*(1.-far));wc=mix(wc,cc,cu*.55);wm*=1.-cu*.5;we*=1.-cu*.5;}
       // carpintería
       float f=0.;
       if(gal){float nx=max(2.,floor(bw/.62+.5));float px=(fract((p2.x/bw+.5)*nx)-.5)*bw/nx;f=ln(abs(px)-bw/nx*.5,.045,aa);float ry=p2.y/h.y;f=max(f,ln(p2.y-h.y*.36,.05,aa));f=max(f,ln(p2.y-h.y*.68,.022,aa));f=max(f,max(ln(p2.y,.07,aa),ln(p2.y-h.y,.07,aa)));float pan=1.-smoothstep(h.y*.36-aa,h.y*.36+aa,p2.y);frc=vec3(.82,.82,.79);wc=mix(wc,frc*.93,pan);wm*=1.-pan;we*=1.-pan;wr=mix(wr,.5,pan);}
       else{f=max(f,smoothstep(-.075-aa,-.075+aa,d2));
         if(shop){f=max(f,ln(p2.y-(h.y-.65),.04,aa));f=max(f,ln(p2.x,.03,aa));}
         else if(bit(vr,256)){frc=vec3(.8,.8,.77);f=max(f,ln(abs(p2.x)-h.x*.333,.04,aa));f=max(f,ln(p2.y-h.y*.3,.03,aa)*step(abs(p2.x),h.x*.333));}
         else if(st==5||st==7){f=max(f,ln(p2.x,.03,aa));}
         else{f=max(f,ln(p2.x,.045,aa));if(st<=1||st==6){f=max(f,ln(p2.y-h.y*.36,.022,aa));f=max(f,ln(p2.y-h.y*.68,.022,aa));f=max(f,ln(abs(p2.x)-h.x*.5,.015,aa)*step(1.3,ww));}
           if(st==8){f=max(f,ln(fract(p2.x*2.4)-.5,.03,aa*2.4));f=max(f,ln(fract(p2.y*2.)-.5,.03,aa*2.));}}}
       wc=mix(wc,frc,f);wm*=1.-f;wr=mix(wr,.45,f);we*=1.-f;
       // persianas
       if(bit(vr,32)&&(fl>.5||st==4)&&!shop&&!gal){float k=h11(id+12.);float dn=k<.3?.12:k<.62?.4:k<.8?.72:1.;float on2=smoothstep(-aa,aa,p2.y-h.y*(1.-dn));vec3 pc=(seed>640.&&seed<880.?vec3(.28,.17,.1):vec3(.74,.73,.69))*(.8+.2*mix(step(.18,fract(p2.y*18.)),.8,far));wc=mix(wc,pc,on2);wm*=1.-on2;we*=1.-on2;wr=mix(wr,.6,on2);}
     }
     wc*=mix(1.,.55,smoothstep(.35,0.,h.y-p2.y)*step(.1,dep)*(1.-far));
     if(rev>0.){S3 g=lay(3.,tuv);vec3 rc=(st==0||st==1||st==6||st==8||arc?stone*g.c:base)*.62;wc=mix(wc,rc,rev);wm*=1.-rev;we*=1.-rev;wr=mix(wr,.9,rev);}
     col=mix(col,wc,in_);gn=normalize(mix(gn,wn,in_));gR=mix(gR,wr,in_);gM=mix(gM,wm,in_);gE=we*in_;
   }
   // alféizar
   if(!arc&&!shop&&!door&&!gal&&!gar&&!ter&&st!=5&&tp!=7){float a=bx(vec2(x,p.y+.06),vec2(h.x+.14,.06),aa);col=mix(col,stone*1.25,a*.9);col*=1.-.4*bx(vec2(x,p.y+.17),vec2(h.x+.14,.05),aa+.02)*(1.-far);}
  }
 }
 col*=1.-.32*uWet;gR=mix(gR,gR*.6,uWet);
 gE+=col*uAmb*.2*(1.-gM);   // luz rebotada en la calle
 diffuseColor.rgb=col;
}`)
     .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(gR,.04,1.);')
     .replace('#include <metalnessmap_fragment>','float metalnessFactor=gM;')
     .replace('#include <normal_fragment_maps>','{float fd=1.-smoothstep(25.,130.,length(vViewPosition));normal=normalize((viewMatrix*vec4(vN0*gn.z+(gT*gn.x+gB*gn.y)*fd,0.)).xyz);}')
     .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=gE;');
  };
  m.customProgramCacheKey=()=>'facade';return m;
}
