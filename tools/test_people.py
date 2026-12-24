# Prueba de la gente: simula 60 s en varias zonas (nadie dentro de edificios, sin atascos, pies sin patinar), choque con el jugador y tirones al correr o cambiar la hora
import time,sys
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=True,args=['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist','--disable-frame-rate-limit','--disable-gpu-vsync'])
    g=b.new_page(viewport={'width':1280,'height':720});er=[];g.on('pageerror',lambda e:er.append(str(e)[:400]));g.goto('http://127.0.0.1:'+__import__('os').environ.get('PUERTO','8123')+'/?q=alta&fijo=1');g.wait_for_function('window.GAME&&GAME.settled()',timeout=50000)
    for n,x,z in(('Obradoiro',-104,-4),('Vilar',10,150),('Ensanche',-60,700),('Alameda',-250,300),('Campus',-900,700)):
        g.evaluate(f'()=>GAME.teleport({x},{z})');time.sleep(.5)
        r=g.evaluate('''()=>{const P=GAME.people,W=GAME.W,c=GAME.R.cam;let ins=0,tot=0,slow=0,flo=0,turn=0;const bad={};for(let k=0;k<1800;k++){P.update(c,1/30,2);if(k%60===0&&k>300)for(const a of P.a){if(a.spot)continue;tot++;if(W.insideB(a.x,a.z)){ins++;bad[a.x.toFixed(0)+','+a.z.toFixed(0)]=1;}if(!a.pause&&a.v>.2&&a.mv<a.v*.35)slow++;if(Math.abs(a.y-GAME.W.hz(a.x,a.z))>1.2)flo++;}}
          const m={};for(const a of P.a)m[a.mode+':'+a.clip]=(m[a.mode+':'+a.clip]||0)+1;return{muestras:tot,dentro:ins,atascados:slow,altura:flo,modos:m,donde:Object.keys(bad).slice(0,6)}}''');print(n,r)
    print('patinazo (m/s de pie apoyado, ideal 0):',g.evaluate('''()=>{const P=GAME.people,o={};for(const n of['walk','walkOld','walkStaff','walkUmb','jog']){const c=P.ch[0],k=c.clip(n);o[n]='zancada '+k.stride.toFixed(2)+' m';}return o}'''))
    r=g.evaluate('''async()=>{GAME.teleport(10,150);await new Promise(r=>setTimeout(r,400));const P=GAME.people;const a=P.vis[0];let y=[a.x+.2,a.z];for(let i=0;i<5;i++)y=P.push(y[0],y[1],a.y);return[Math.hypot(y[0]-a.x,y[1]-a.z).toFixed(2)+' m (mínimo .5)']}''');print('choque: separación',r)
    J='''(f)=>new Promise(k=>{const a=[];let l=performance.now(),n=0;const go=()=>{const w=performance.now();a.push(w-l);l=w;if(++n<260)requestAnimationFrame(go);else{a.sort((x,y)=>y-x);k('peores ms: '+a.slice(0,6).map(v=>v.toFixed(0))+' · mediana '+a[130].toFixed(1))}};go()})'''
    g.keyboard.down('KeyW');g.keyboard.down('ShiftLeft');print('corriendo',g.evaluate(J));g.keyboard.up('KeyW');g.keyboard.up('ShiftLeft')
    g.evaluate('()=>{GAME.teleport(-600,300,60,-1.2,-.2)}');g.keyboard.down('KeyW');g.keyboard.down('ShiftLeft');print('volando rápido',g.evaluate(J));g.keyboard.up('KeyW');g.keyboard.up('ShiftLeft')
    g.evaluate('()=>{GAME.teleport(-104,-4);GAME.st.hour=23;GAME.sky()}');print('a noche',g.evaluate(J));g.evaluate('()=>{GAME.st.hour=17;GAME.sky()}');print('a día',g.evaluate(J));print('errores',er);b.close()
