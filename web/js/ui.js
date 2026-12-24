const $=s=>document.querySelector(s);
const PL=[['Monumentos',[['Praza do Obradoiro',-122,12,0,-1.4],['Praza da Quintana',84,20,0,.75],['Praza das Praterías',14,72,0,-.1],['Acibechería',28,-72,0,.35],['San Martiño Pinario',84,-185,0,1.5],['Mercado de Abastos',232,62,0,-1.5],['Alameda, vista da catedral',-268,232,0,-.85],['Cidade da Cultura',1370,1160,0,-.6]]],
['Rúas',[['Rúa do Vilar'],['Rúa Nova'],['Praza de Cervantes',182,-58,0,1.4],['Rúa do Franco'],['Praza de Galicia',50,430,0,.6],['Porta do Camiño',425,-150,0,.8]]],
['Desde el aire',[['Casco histórico',-330,250,190,-.95,-.42],['Catedral',-190,60,55,-1.3,-.12],['Ensanche',-60,1000,170,0,-.45],['Campus Sur',-900,900,150,.3,-.4],['Toda la ciudad',-1500,2300,900,-.6,-.42]]]];
export class UI{
  constructor(){this.mini=$('#mini').getContext('2d');}
  progress(v,m){$('#bar i').style.width=v*100+'%';if(m)$('#msg').textContent=m;}
  done(){this.progress(1,'');$('#load').style.opacity=0;setTimeout(()=>$('#load').remove(),950);}
  error(e){$('#msg').textContent='No se pudo cargar: '+e.message+'. Abre el juego con jugar.bat, no con doble clic en index.html.';}
  fps(f,i){$('#fps').textContent=`${f} fps · ${(i.triangles/1e6).toFixed(1)} M triángulos · ${window.GAME.people?.count||0} personas${this.gpu?' · '+this.gpu:''}`;}
  toast(t,ms=1300){const e=$('#toast');e.textContent=t;e.style.opacity=1;clearTimeout(this.tt);this.tt=setTimeout(()=>e.style.opacity=0,ms);}
  place(a,b){this.pl=[a,b];}
  mode(f){this.toast(f?'Modo vuelo':'A pie');}
  fade(f){const e=$('#fade');e.style.opacity=1;setTimeout(()=>{try{f();}finally{e.style.opacity=0;}},300);}
  act(a){const e=$('#act');const k=a?(a.exit?'x':a.n):'';if(k===this.ak)return;this.ak=k;e.style.display=a?'block':'none';if(a){e.innerHTML='<kbd>E</kbd><span></span>';e.lastChild.textContent=a.exit?'Salir a la calle':'Entrar en '+a.n;}}
  setup({D,go,hour,weather,st}){this.D=D;this.go=go;this.st=st;
    const S=4096,X0=-3328,Y1=3072,k=S/7424;this.k=k;const c=document.createElement('canvas');c.width=S;c.height=Math.round(6144*k);const x=c.getContext('2d');x.fillStyle='#24343a';x.fillRect(0,0,c.width,c.height);const X=v=>(v-X0)*k,Y=v=>(Y1-v)*k;
    x.lineCap='round';x.lineJoin='round';const col={rail:'#6d5a4e',motorway:'#e7b84a',trunk:'#e7b84a',primary:'#e2c983',secondary:'#d8d3bd',tertiary:'#c7cbc4'};
    const line=(r,w,s)=>{x.strokeStyle=s;x.lineWidth=w;x.beginPath();const p=r[4];for(let i=0;i<p.length;i+=2)i?x.lineTo(X(p[i]),Y(p[i+1])):x.moveTo(X(p[i]),Y(p[i+1]));x.stroke();};
    for(const r of D.roads)if(/foot|path|steps|track|cycle/.test(r[0]))line(r,.8,'#3d5058');for(const r of D.roads)if(!/foot|path|steps|track|cycle/.test(r[0]))line(r,Math.max(1.4,r[1]*k*1.15),col[r[0]]||'#8b9a9c');
    for(const b of D.b){x.fillStyle=b.s===8?'#e7b84a':b.s===6||b.s===7?'#a88f73':b.s<2?'#7d6a5b':'#566a72';x.beginPath();for(let i=0;i<b.p.length;i+=2)i?x.lineTo(X(b.p[i]),Y(b.p[i+1])):x.moveTo(X(b.p[i]),Y(b.p[i+1]));x.fill();}
    this.base=c;this.X=X;this.Y=Y;
    window.GAME.ui=this;this.rg=new Map();for(const r of D.roads)if(r[3]){const p=r[4];for(let i=0;i<p.length-2;i+=2){const l=Math.hypot(p[i+2]-p[i],p[i+3]-p[i+1]),n=Math.ceil(l/20);for(let j=0;j<=n;j++){const a=p[i]+(p[i+2]-p[i])*j/n,b=p[i+1]+(p[i+3]-p[i+1])*j/n,q=Math.floor(a/40)*1e4+Math.floor(b/40);let g=this.rg.get(q);if(!g)this.rg.set(q,g=[]);g.push([a,b,r[3]]);}}}
    const L=$('#list');L.innerHTML='<h2>Compostela</h2><input placeholder="Buscar bar, facultad, tienda…" aria-label="Buscar sitio"><div id="res"></div>';const btn=(p,t,f)=>{const b=document.createElement('button');b.textContent=t;b.onclick=f;p.append(b);};const h3=t=>{const h=document.createElement('h3');h.textContent=t;L.append(h);};
    for(const [g,a] of PL){h3(g);for(const p of a)btn(L,p[0],()=>{p[1]===undefined?this.toRoad(p[0]):go(...p.slice(1));this.toggleMap();});}
    h3('Interiores: facultades');for(const p of D.poi.filter(p=>p[4]==='uni'&&/Facultade|Escola/.test(p[5])))btn(L,p[5],()=>this.toPoi(p));
    h3('Hora');for(const [t,h] of [['Amanecer',7.6],['Mediodía',14],['Tarde',18.5],['Atardecer',20.6],['Noche',23.5]])btn(L,t,()=>hour(h));h3('Tiempo');for(const [t,a,b] of [['Despejado',.05,0],['Sol y nubes',.32,0],['Nublado',.75,0],['Orballo',1,1]])btn(L,t,()=>weather(a,b));
    h3('Calidad (recarga)');const s=document.createElement('select');for(const o of['ultra','alta','media','baja']){const e=document.createElement('option');e.textContent=o;e.selected=o===this.quality;s.append(e);}s.onchange=()=>{localStorage.setItem('calidad',s.value);location.reload();};L.append(s);
    const nz=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();$('#list input').oninput=e=>{const v=nz(e.target.value),r=$('#res');r.innerHTML='';if(v.length<2)return;const seen=new Set();for(const p of D.poi)if(nz(p[5]).includes(v)&&seen.size<12&&!seen.has(p[5])){seen.add(p[5]);btn(r,p[5],()=>this.toPoi(p));}for(const p of D.roads)if(p[3]&&nz(p[3]).includes(v)&&seen.size<18&&!seen.has(p[3])){seen.add(p[3]);btn(r,p[3],()=>{this.toRoad(p[3]);this.toggleMap();});}};
    this.v={x:0,y:0,z:1.1};const m=$('#map canvas');let d=null;m.onmousedown=e=>d=[e.clientX,e.clientY,0];m.onmousemove=e=>{if(!d)return;const a=e.clientX-d[0],b=e.clientY-d[1];d=[e.clientX,e.clientY,d[2]+Math.abs(a)+Math.abs(b)];this.v.x-=a/this.v.z;this.v.y+=b/this.v.z;this.draw();};
    m.onmouseup=e=>{if(d&&d[2]<5){const x=this.v.x+(e.clientX-innerWidth/2)/this.v.z,y=this.v.y-(e.clientY-innerHeight/2)/this.v.z;go(x,-y);this.toggleMap();}d=null;};m.onwheel=e=>{this.v.z=Math.max(.15,Math.min(8,this.v.z*(e.deltaY<0?1.2:.83)));this.draw();};}
  // al tramo más largo de la calle, mirando a lo largo
  toRoad(n){let b=0,o;for(const r of this.D.roads)if(r[3]===n){const p=r[4];for(let i=0;i<p.length-2;i+=2){const l=Math.hypot(p[i+2]-p[i],p[i+3]-p[i+1]);if(l>b){b=l;o=[p[i]+(p[i+2]-p[i])*.2,-(p[i+1]+(p[i+3]-p[i+1])*.2),0,Math.atan2(-(p[i+2]-p[i]),p[i+3]-p[i+1]),0];}}}if(o)this.go(...o);}
  toPoi(p){this.go(p[0]+p[2]*1.2,-p[1]-p[3]*1.2,0,Math.atan2(p[2],-p[3]));this.toggleMap();}
  toggleMap(st){const m=$('#map');const o=m.style.display==='block';m.style.display=o?'none':'block';if(!o){document.exitPointerLock?.();this.v.x=this.st.x;this.v.y=-this.st.z;this.draw();}}
  draw(){const c=$('#map canvas');c.width=innerWidth;c.height=innerHeight;const x=c.getContext('2d'),z=this.v.z,s=z/this.k;x.imageSmoothingQuality='high';x.setTransform(s,0,0,s,innerWidth/2-this.X(this.v.x)*s,innerHeight/2-this.Y(this.v.y)*s);x.drawImage(this.base,0,0);x.setTransform(1,0,0,1,0,0);
    const P=(a,b)=>[innerWidth/2+(a-this.v.x)*z,innerHeight/2-(b-this.v.y)*z];x.font='600 13px Bahnschrift,sans-serif';x.textAlign='center';x.fillStyle='#fff';x.strokeStyle='#10151acc';x.lineWidth=4;if(z>.7)for(const q of this.D.sq){const[a,b]=P(q[1],q[2]);x.strokeText(q[0],a,b);x.fillText(q[0],a,b);}
    if(z>1.6)for(const p of this.D.poi){if(!['uni','church','museum','theatre','market','lib'].includes(p[4]))continue;const[a,b]=P(p[0],p[1]);x.fillStyle='#e7b84a';x.strokeText(p[5],a,b);x.fillText(p[5],a,b);}this.arrow(x,...P(this.st.x,-this.st.z),9,-this.st.yaw);}
  arrow(x,a,b,r,t){x.save();x.translate(a,b);x.rotate(t);x.fillStyle='#fff';x.strokeStyle='#10151a';x.lineWidth=2;x.beginPath();x.moveTo(0,-r*1.3);x.lineTo(r*.85,r);x.lineTo(0,r*.5);x.lineTo(-r*.85,r);x.closePath();x.fill();x.stroke();x.restore();}
  update(st,now){if(!this.base||now-(this.lt||0)<50)return;this.lt=now;const x=this.mini,s=(st.fly?1.2:2.6)/this.k;x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,440,440);x.save();x.beginPath();x.arc(220,220,217,0,7);x.clip();x.fillStyle='#24343a';x.fillRect(0,0,440,440);x.translate(220,220);x.rotate(st.yaw);x.scale(s,s);x.drawImage(this.base,-this.X(st.x),-this.Y(-st.z));x.restore();this.arrow(x,220,220,12,0);
    const b=$('#where b'),t=$('#where span');if(st.inside){b.textContent=this.pl[0];t.textContent=this.pl[1]||'';return;}
    let best=45,n='';for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const p of this.rg.get((Math.floor(st.x/40)+i)*1e4+Math.floor(-st.z/40)+j)||[]){const d=Math.hypot(p[0]-st.x,p[1]+st.z);if(d<best){best=d;n=p[2];}}
    for(const q of this.D.sq){const d=Math.hypot(q[1]-st.x,q[2]+st.z)*1.3;if(d<best+8){best=d;n=q[0];}}b.textContent=n;t.textContent=`Santiago de Compostela, ${String(st.hour|0).padStart(2,'0')}:${String(Math.floor(st.hour%1*60)).padStart(2,'0')}`;}
}
