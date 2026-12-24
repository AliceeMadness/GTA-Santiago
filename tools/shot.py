# Capturas de prueba: shot.py salida "x,z,altura,yaw,pitch" ["params extra"] ...  (una sola carga de página)
import sys,time,json,os
from playwright.sync_api import sync_playwright
specs=json.loads(sys.argv[1]);out=os.environ['TEMP'].replace('\\','/')
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=True,args=['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist','--force_high_performance_gpu','--disable-frame-rate-limit'])
    pg=b.new_page(viewport={'width':1280,'height':720});errs=[]
    pg.on('console',lambda m:errs.append(m.text[:1500]) if m.type in('error','warning') else None);pg.on('pageerror',lambda e:errs.append('PAGEERR '+str(e)[:800]))
    t=time.time();pg.goto('http://127.0.0.1:8123/?dev&q='+(os.environ.get('Q') or 'alta'))
    try:pg.wait_for_function('window.GAME&&GAME.settled()',timeout=50000)
    except Exception as e:print('NO CARGA',str(e)[:200],pg.inner_text('#msg') if pg.query_selector('#msg') else '')
    print('carga',round(time.time()-t,1));pg.add_style_tag(content='#help,#load{display:none!important}')
    for s in specs:
        if s.get('js'):pg.evaluate('()=>{'+s['js']+'}')
        if 'h' in s or 'w' in s or 'cl' in s:pg.evaluate(f"GAME.st.hour={s.get('h',17.2)};GAME.st.cl={s.get('cl',.32)};GAME.st.wet={s.get('w',0)};GAME.sky()")
        if 'p' in s:pg.evaluate(f"GAME.teleport({s['p']})")
        time.sleep(.5)
        try:pg.wait_for_function('GAME.settled()',timeout=8000)
        except Exception:pass
        time.sleep(s.get('t',1.3));pg.screenshot(path=f"{out}/{s['n']}.png");print(s['n'],pg.inner_text('#fps'),pg.inner_text('#act') if pg.is_visible('#act') else '')
    print('\n'.join(dict.fromkeys(errs)) [:5000]);b.close()
