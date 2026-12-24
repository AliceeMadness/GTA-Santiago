import * as THREE from 'three';
import {G,loadTextures,loadPhotos,hash} from './core.js';
import {Renderer} from './render.js';
import * as W from './world.js';
import {buildTrees,buildProps,Signs,lampPts} from './nature.js';
import {buildLandmarks,SKIP} from './landmarks.js';
import {prepara} from './lugares.js';
import {interiorFor} from './interiors.js';
import {precargaFotos} from './salas.js';
import {UI} from './ui.js';
import {People,loadPeople} from './people.js';
const q=new URLSearchParams(location.search);
const PRE={ultra:{shadow:4096,msaa:4,scale:1,tree:130,gente:520,radio:150},alta:{shadow:2048,msaa:4,scale:1,tree:100,gente:380,radio:130},media:{shadow:2048,msaa:2,scale:.8,tree:70,gente:200,radio:100},baja:{shadow:1024,msaa:0,scale:.6,tree:45,gente:90,radio:70}};
const qn=q.get('q')||localStorage.getItem('calidad')||'alta';const Q=PRE[qn]||PRE.alta;G.uTreeR.value=Q.tree;
const R=new Renderer(document.getElementById('c'),Q),cam=R.cam;const ui=new UI();ui.quality=qn;R.fixed=q.has('fijo');R.r.debug.checkShaderErrors=q.has('dev');let crowd=null;
const st={x:-118,z:22,y:0,vy:0,yaw:-1.35,pitch:.12,fly:false,hour:+(q.get('h')||17.2),cl:+(q.get('cl')||.32),wet:+(q.get('w')||0),inside:null,ready:false};
let terrain,near=[],signs,solids=[],spatial=new Map();
function indexSolids(a){const m=new Map();a.forEach(s=>{const r=Math.hypot(s.hx,s.hz);for(let i=Math.floor((s.x-r)/8);i<=Math.floor((s.x+r)/8);i++)for(let j=Math.floor((s.z-r)/8);j<=Math.floor((s.z+r)/8);j++){const k=i*100000+j;let l=m.get(k);if(!l)m.set(k,l=[]);l.push(s);}});return m;}
const solAt=(m,x,z)=>m.get(Math.floor(x/8)*100000+Math.floor(z/8))||[];
async function boot(){
  const p={t:0,d:0,o:0};const pr=()=>ui.progress((p.t+p.d+p.o)/3*.8,'Descargando Compostela…');
  const ortho=new THREE.TextureLoader().loadAsync('data/ortho.jpg').then(t=>{t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;G.uOrtho.value=t;p.o=1;pr();});
  const [pd]=await Promise.all([loadPeople(),loadTextures(R,v=>{p.t=v;pr();}),W.loadData(v=>{p.d=v;pr();}),ortho,precargaFotos()]);
  if(W.D.fot&&!q.has('sinfotos'))await loadPhotos(R,W.D.fot.n,W.D.fot.s,v=>ui.progress(.8+v*.02,'Colgando las fachadas de verdad…'));
  const step=async(s,f,v)=>{ui.progress(v,s);await new Promise(r=>setTimeout(r,20));return f();};
  R.setSky(st.hour,st.cl,st.wet);prepara();
  terrain=await step('Modelando el relieve…',()=>new W.Terrain(R.sc),.82);
  const c=await step('Levantando 18.700 edificios…',()=>W.buildCity(R.sc,SKIP),.86);
  await step('Asfaltando calles y puentes…',()=>W.buildRoads(R.sc,c.um),.92);
  const lm=await step('Tallando la catedral…',()=>buildLandmarks(R.sc,c.um),.94);solids=lm.solids;spatial=indexSolids(solids);
  near=await step('Plantando 150.000 árboles…',()=>[...buildTrees(R.sc,R.r,c.um),...buildProps(R.sc,c.um)],.96);signs=new Signs(R.sc);
  if(lm.doors)doors.push(...lm.doors);
  for(const [i,p] of W.D.poi.entries())doors.push({x:p[0]+p[2]*.7,z:-p[1]-p[3]*.7,r:1.7,poi:i,k:p[4],n:p[5],nx:p[2],nz:-p[3]});
  crowd=await step('Despertando a los vecinos…',()=>new People(pd,R,{n:Q.gente,r:Q.radio,ground,solids:(x,z)=>solAt(spatial,x,z),st}),.98);GAME.people=crowd;
  ui.setup({D:W.D,go:teleport,hour:h=>{st.hour=h;sky();},weather:(cl,w)=>{st.cl=cl;st.wet=w;sky();},st});
  if(q.has('p')){const a=q.get('p').split(',').map(Number);teleport(a[0],a[1],a[2],a[3],a[4]);}else teleport(st.x,st.z);
  cam.position.set(st.x,st.y+1.7,st.z);terrain.update(cam.position,true);
  R.r.compile(R.sc,cam);st.ready=true;setTimeout(()=>R.warm(cam),1500);ui.done();{const g=R.r.getContext(),e=g.getExtension('WEBGL_debug_renderer_info'),n=e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):'';if(/Intel|SwiftShader|Basic Render/i.test(n)){ui.gpu=/Intel/i.test(n)?'gráfica integrada en uso':'sin aceleración gráfica';setTimeout(()=>ui.toast(ui.gpu==='gráfica integrada en uso'?'El navegador usa la gráfica integrada. En Windows: Pantalla > Gráficos > Chrome > Alto rendimiento':'El navegador no usa la tarjeta gráfica: activa la aceleración por hardware',9000),1200);}}document.body.dataset.tris=c.tris|0;
  if(q.has('in'))enter(doors.find(d=>d.n.includes(q.get('in'))),q.get('at'));
}
const sky=()=>R.setSky(((st.hour%24)+24)%24,st.cl,st.wet);
function ground(x,z,y){let g=W.hz(x,z);g=Math.max(g,W.deckAt(x,z,y));for(const s of solAt(spatial,x,z)){if(inS(s,x,z,.18)&&s.y1<=y+.5&&s.y1>g)g=s.y1;}return g;}
function inS(s,x,z,r){const dx=x-s.x,dz=z-s.z;return Math.abs(dx*s.c+dz*s.s)<s.hx+r&&Math.abs(-dx*s.s+dz*s.c)<s.hz+r;}
export function teleport(x,z,y,yaw,pitch){if(st.inside)leave(true);if(!(y>0))[x,z]=W.toStreet(x,z);st.x=x;st.z=z;if(yaw!==undefined&&!isNaN(yaw))st.yaw=yaw;if(pitch!==undefined&&!isNaN(pitch))st.pitch=pitch;st.vy=0;const g=W.hz(x,z);if(y>0){st.y=g+y-1.7;st.fly=true;}else{st.fly=false;st.y=ground(x,z,1e4>0?g+30:0);if(st.y-g>6)st.y=g;}ui.mode(st.fly);}
const doors=[];let act=null,saved=null;
function enter(d,at){if(!d)return;ui.fade(()=>{const I=interiorFor(d,R);saved={x:st.x,z:st.z,y:st.y,yaw:st.yaw,fly:st.fly};st.inside=I;I.sp=indexSolids(I.solids);I.at=(x,z)=>solAt(I.sp,x,z);crowd.enter(I);st.fly=false;[st.x,st.y,st.z,st.yaw]=I.spawn;st.pitch=.05;if(at){const a=at.split(',').map(Number);[st.x,st.y,st.z,st.yaw,st.pitch]=a;st.fly=true;}ui.place(I.name,I.sub);});}
function leave(now){const f=()=>{const I=st.inside;st.inside=null;if(I)crowd.leave();I?.dispose?.();Object.assign(st,saved);st.yaw+=Math.PI;st.vy=0;ui.mode(st.fly);};now?f():ui.fade(f);}
// ---- entrada ----
const K={};const cv=document.getElementById('c');
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;K[e.code]=1;if(!st.ready||e.repeat)return;
  if(e.code==='KeyF'&&!st.inside){st.fly=!st.fly;st.vy=0;ui.mode(st.fly);}if(e.code==='KeyM')ui.toggleMap(st);if(e.code==='KeyT'){st.hour=(st.hour+1.5)%24;sky();ui.toast(`${String(st.hour|0).padStart(2,'0')}:${String((st.hour%1*60)|0).padStart(2,'0')}`);}
  if(e.code==='KeyR'){const m=[[.32,0,'Sol y nubes'],[.75,.0,'Nublado'],[1,1,'Orballo'],[.05,0,'Despejado']];st.wi=((st.wi||0)+1)%4;[st.cl,st.wet]=m[st.wi];sky();ui.toast(m[st.wi][2]);}
  if(e.code==='KeyE'&&act){act.exit?leave():enter(act);}if(e.code==='KeyH')document.body.classList.toggle('nohud');if(['Space','ArrowUp','ArrowDown'].includes(e.code))e.preventDefault();});
addEventListener('keyup',e=>K[e.code]=0);addEventListener('blur',()=>{for(const k in K)K[k]=0;});
cv.addEventListener('click',()=>{if(st.ready)try{const p=cv.requestPointerLock();p&&p.catch&&p.catch(()=>{});}catch{}});let drag=0;cv.addEventListener('mousedown',()=>drag=1);addEventListener('mouseup',()=>drag=0);
addEventListener('mousemove',e=>{if(document.pointerLockElement!==cv&&!drag)return;st.yaw-=e.movementX*.0022;st.pitch=Math.max(-1.55,Math.min(1.55,st.pitch-e.movementY*.0022));});
addEventListener('wheel',e=>{if(st.fly)st.fs=Math.min(12,Math.max(.15,(st.fs||1)*(e.deltaY<0?1.2:.83)));},{passive:true});addEventListener('resize',()=>R.resize());
function pushOut(px,pz,feet){let x=px,z=pz;const r=.36;
  if(st.inside){for(const s of solAt(st.inside.sp,x,z))[x,z]=box(s,x,z,feet,r);return[x,z];}
  for(let k=0;k<2;k++)for(const w of W.wallsNear(x,z)){if(w.y0>feet+1.7||w.y1<feet+.5)continue;const dx=w.x1-w.x0,dz=w.z1-w.z0,l=dx*dx+dz*dz;let t=((x-w.x0)*dx+(z-w.z0)*dz)/l;t=Math.max(0,Math.min(1,t));const ex=x-w.x0-dx*t,ez=z-w.z0-dz*t,d=Math.hypot(ex,ez);if(d<r&&d>1e-5){x+=ex/d*(r-d);z+=ez/d*(r-d);}}
  for(const s of solAt(spatial,x,z))[x,z]=box(s,x,z,feet,r);return[x,z];}
function box(s,x,z,feet,r){if(s.y1<=feet+.5||s.y0>feet+1.7)return[x,z];const dx=x-s.x,dz=z-s.z;let u=dx*s.c+dz*s.s,v=-dx*s.s+dz*s.c;const a=s.hx+r-Math.abs(u),b=s.hz+r-Math.abs(v);if(a<=0||b<=0)return[x,z];if(a<b)u+=Math.sign(u||1)*a;else v+=Math.sign(v||1)*b;return[s.x+u*s.c-v*s.s,s.z+u*s.s+v*s.c];}
let last=performance.now(),bob=0,fr=0,ft=0;
function tick(now){requestAnimationFrame(tick);const dt=Math.min(.05,(now-last)/1000);last=now;if(!st.ready)return;G.uTime.value+=dt;fr++;ft+=dt;if(ft>1){ui.fps(Math.round(fr/ft),R.r.info.render);fr=ft=0;}
  let f=(K.KeyW||K.ArrowUp?1:0)-(K.KeyS||K.ArrowDown?1:0),s=(K.KeyD||K.ArrowRight?1:0)-(K.KeyA||K.ArrowLeft?1:0);const l=Math.hypot(f,s)||1;f/=l;s/=l;const run=K.ShiftLeft||K.ShiftRight,sy=Math.sin(st.yaw),cy=Math.cos(st.yaw);
  if(st.fly){const v=(run?130:32)*(st.fs||1)*(st.inside?.1:1)*dt,cp=Math.cos(st.pitch);st.x+=(-sy*f*cp+cy*s)*v;st.z+=(-cy*f*cp-sy*s)*v;st.y+=(Math.sin(st.pitch)*f+(K.Space?1:0)-(K.ControlLeft||K.KeyQ?1:0))*v;if(!st.inside){st.y=Math.max(st.y,W.hz(st.x,st.z)-1.2);st.x=Math.max(-3300,Math.min(4060,st.x));st.z=Math.max(-3050,Math.min(3050,st.z));}}
  else{const v=run?(st.inside?6:9.5):st.inside?3:4.2;const n=Math.max(1,Math.ceil(v*dt/.25));for(let i=0;i<n;i++)[st.x,st.z]=pushOut(st.x+(-sy*f+cy*s)*v*dt/n,st.z+(-cy*f-sy*s)*v*dt/n,st.y);
    [st.x,st.z]=crowd.push(st.x,st.z,st.y);
    let g;if(st.inside){g=0;for(const o of solAt(st.inside.sp,st.x,st.z))if(inS(o,st.x,st.z,.15)&&o.y1<=st.y+.5&&o.y1>g)g=o.y1;}else g=ground(st.x,st.z,st.y);
    if(K.Space&&st.y<=g+.05)st.vy=5;st.vy-=14*dt;st.y+=st.vy*dt;if(st.y<g||st.y<g+.35&&st.vy<=0){st.y=st.y<g?Math.min(g,st.y+Math.max(.12,(g-st.y)*.4)):Math.max(g,st.y-6*dt);st.vy=0;}if(f||s)bob+=dt*(run?13:9);}
  cam.position.set(st.x,st.y+1.7+(st.fly?0:Math.sin(bob)*.035),st.z);cam.rotation.set(st.pitch,st.yaw,0,'YXZ');cam.updateMatrixWorld();
  act=null;if(st.inside){for(const e of st.inside.exits)if(Math.hypot(e[0]-st.x,e[1]-st.z)<(e[2]||2))act={exit:1};st.inside.update?.(G.uTime.value,dt);}
  else{let b=3;for(const d of doors){const e=Math.hypot(d.x-st.x,d.z-st.z)/(d.r||1.7);if(e<1&&e<b&&(d.y===undefined||Math.abs(d.y-st.y)<3)){b=e;act=d;}}
    R.gy=W.hz(st.x,st.z);terrain.update(cam.position);for(const n of near)n.update(cam.position);if(cam.position.y-R.gy<130)signs.update(cam.position);
    if(G.uNight.value>.05&&(fr%15===0||!R._l)){R._l=1;const N=[];for(let i=0;i<lampPts.length;i+=3){const d=(lampPts[i]-st.x+sy*8)**2+(lampPts[i+2]-st.z+cy*8)**2;if(d<3600)N.push([d,i]);}N.sort((a,b)=>a[0]-b[0]);R.lights.forEach((l,i)=>{const n=N[i];if(n)l.position.set(lampPts[n[1]],lampPts[n[1]+1],lampPts[n[1]+2]);l.intensity=n?32*G.uNight.value:0;});}else if(G.uNight.value<=.05)for(const l of R.lights)l.intensity=0;}
  crowd.update(cam,dt,cam.position.y-W.hz(st.x,st.z));R.adapt(dt);
  ui.act(act);ui.update(st,now);R.render(st.inside,G.uTime.value);
}
requestAnimationFrame(tick);boot().catch(e=>{console.error(e);ui.error(e);});
window.GAME={st,R,teleport,enter,doors,leave,W,settled:()=>st.ready&&terrain.pending===0,sky};
