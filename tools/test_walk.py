# Prueba con teclado real: colisión con fachada, subida de la escalinata, entrar y salir de la catedral, y entrar en todos los tipos de interior
import time
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=True,args=['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist'])
    g=b.new_page(viewport={'width':960,'height':540});er=[];g.on('pageerror',lambda e:er.append(str(e)[:400]));g.goto('http://127.0.0.1:'+__import__('os').environ.get('PUERTO','8123')+'/?q=media');g.wait_for_function('window.GAME&&GAME.settled()',timeout=45000)
    pos=lambda:[round(v,2) for v in g.evaluate('()=>[GAME.st.x,GAME.st.y,GAME.st.z]')]
    def walk(t,run=False):
        if run:g.keyboard.down('ShiftLeft')
        g.keyboard.down('KeyW');time.sleep(t);g.keyboard.up('KeyW')
        if run:g.keyboard.up('ShiftLeft')
    loc=lambda u,v:g.evaluate(f'()=>{{const c=Math.cos(.1134),s=Math.sin(.1134);return [20.3+({u})*c+({v})*s,-.5-({u})*s+({v})*c]}}')
    def go(u,v,yaw):x,z=loc(u,v);g.evaluate(f'()=>GAME.teleport({x},{z},0,{yaw})')
    go(-95,40,-1.457);walk(2.5,True);print('Contra el muro',pos())
    # tramo bajo: arranca en u=-76.6, v=2 y sube hacia v=+11; giro; tramo alto hacia el centro
    go(-76.6,1.2,3.1416+.1134);print('Pie escalinata',pos());walk(2.9);print('Rellano',pos())
    g.evaluate('()=>{GAME.st.yaw=-1.457}');walk(.8);g.evaluate('()=>{GAME.st.yaw=.1134}');walk(2.7);print('Meseta (esperado y~257.6)',pos())
    g.evaluate('()=>{GAME.st.yaw=-1.457}');walk(1.3);print('Puerta',pos(),g.inner_text('#act'));g.keyboard.press('KeyE');time.sleep(1);print('Dentro',g.inner_text('#where b'));g.evaluate('()=>{GAME.st.yaw=-.3}');walk(1.5);print(pos())
    g.evaluate('()=>{GAME.st.z=-2.5;GAME.st.x=0}');time.sleep(.2);g.keyboard.press('KeyE');time.sleep(.8);print('Fuera',pos(),g.evaluate('()=>!GAME.st.inside'))
    print(g.evaluate('''async()=>{const o={};for(const k of [...new Set(GAME.doors.map(d=>d.k))]){try{GAME.enter(GAME.doors.find(d=>d.k===k));await new Promise(r=>setTimeout(r,650));o[k]=!!GAME.st.inside;GAME.leave(true);}catch(e){o[k]=String(e)}}return o}'''))
    g.keyboard.press('KeyM');time.sleep(.4);g.fill('#list input','farmacia');print('Busca:',g.inner_text('#res').replace('\n',' | ')[:200]);g.screenshot(path=__import__('os').environ['TEMP']+'/map.png');print('errores',er);b.close()
