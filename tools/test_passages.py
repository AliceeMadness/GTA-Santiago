# Prueba de pasadizos y soportales: el jugador los cruza andando de punta a punta con las teclas, y ningún muro los corta
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=True,args=['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']);g=b.new_page(viewport={'width':800,'height':500});er=[];g.on('pageerror',lambda e:er.append(str(e)[:300]))
    g.goto(f"http://127.0.0.1:{os.environ.get('PUERTO','8123')}/?q=baja&fijo=1");g.wait_for_function('window.GAME&&GAME.settled()',timeout=50000)
    # recorrido simulado con la misma colisión de los peatones por la línea central de cada pasadizo
    print(g.evaluate('''()=>{const W=GAME.W,P=GAME.people,o=[];let ok=0;for(const p of W.D.pas){const q=p.q;let x=q[0][0],z=-q[0][1],m=0;for(const k of q){for(let i=0;i<60;i++){const dx=k[0]-x,dz=-k[1]-z,d=Math.hypot(dx,dz);if(d<.35)break;[x,z]=P.out(x+dx/d*.1,z+dz/d*.1,W.hz(x,z));}m=Math.max(m,Math.hypot(k[0]-x,-k[1]-z));}m<.8?ok++:o.push([p.n,Math.round(q[0][0]),Math.round(q[0][1]),m.toFixed(1)]);}return{pasadizos:W.D.pas.length,transitables:ok,cortados:o}}'''))
    print(g.evaluate('''()=>{const W=GAME.W,P=GAME.people,o=[];let ok=0;for(const [a,b] of W.arcLines){let x=a[0],z=-a[1];for(let i=0;i<900;i++){const dx=b[0]-x,dz=-b[1]-z,d=Math.hypot(dx,dz);if(d<.3)break;[x,z]=P.out(x+dx/d*.1,z+dz/d*.1,W.hz(x,z));}const m=Math.hypot(b[0]-x,-b[1]-z);m<.9?ok++:o.push([Math.round(a[0]),Math.round(a[1]),m.toFixed(1)]);}return{soportales:W.arcLines.length,transitables:ok,cortados:o.slice(0,12)}}'''))
    g.evaluate('()=>{GAME.teleport(-68,-37.5);const s=GAME.st;s.x=-68;s.z=-37.5;s.yaw=-Math.PI/2-.1;s.pitch=0;GAME.people.on=false}');a=g.evaluate('()=>[GAME.st.x,GAME.st.y,GAME.st.z]');g.keyboard.down('KeyW');T=[]
    for i in range(24):
        g.wait_for_timeout(500);T.append(g.evaluate('''()=>{const s=GAME.st,q=GAME.W.D.pas.find(p=>p.n==='Arco do Pazo').q;const l=q[q.length-1][0]>q[0][0]?q:[...q].reverse(),t=l.find(k=>k[0]>s.x+1.2)||[s.x+3,l[l.length-1][1]+.4];s.yaw=Math.atan2(-(t[0]-s.x),-(-t[1]-s.z));return[+s.x.toFixed(1),+s.y.toFixed(1),+(-s.z).toFixed(1)]}'''))
        if T[-1][0]>-29:break
    g.keyboard.up('KeyW');print('Arco de Palacio:',a,'->',T[-1],'CRUZADO' if T[-1][0]>-32 else 'BLOQUEADO',T[::4]);print('errores',er);b.close()
