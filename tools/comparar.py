"""Foto real (Mapillary) y juego desde el mismo punto y mirando a lo mismo.
uso: comparar.py salida.jpg x,y[,giro] ...   (x este, y norte, metros; giro en grados desde el norte hacia el oeste; sin giro: 2 vistas)
Necesita el servidor en marcha (PUERTO, por defecto 8123)."""
import sys, os, io, math, pathlib
T = pathlib.Path(__file__).resolve().parent; sys.path.insert(0, str(T))
import numpy as np, build_facades as B
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright
B._P = P = B.load_poses(); ids = [k for k, p in P.items() if p['pano'] and p['q'] > .2 and (B.IMG / f'{k}.jpg').exists()]; C = np.array([P[k]['C'] for k in ids]); w, h = 900, 560
def foto(k, yaw, pitch, fov):
    f = h / 2 / math.tan(math.radians(fov / 2)); x, y = np.meshgrid(np.arange(w) - w / 2 + .5, h / 2 - .5 - np.arange(h)); cp, sp = math.cos(pitch), math.sin(pitch); F = f * cp - y * sp; U = f * sp + y * cp
    X = np.stack([x * math.cos(yaw) - F * math.sin(yaw), x * math.sin(yaw) + F * math.cos(yaw), U], -1) @ P[k]['R'].T; I = B.pyr(k)[0]; H, W = I.shape[:2]
    return Image.fromarray(B.bil(I, (np.arctan2(X[..., 0], X[..., 2]) / (2 * math.pi) + .5) * W - .5, (.5 + np.arctan2(X[..., 1], np.hypot(X[..., 0], X[..., 2])) / math.pi) * H - .5, True).astype(np.uint8))
V = []
for a in sys.argv[2:]:
    v = list(map(float, a.split(','))); k = ids[int(np.hypot(C[:, 0] - v[0], C[:, 1] - v[1]).argmin())]; d = np.hypot(*(P[k]['C'] - v[:2]))
    if d > 25: print('lejos', a, round(float(d))); continue
    V += [(k, math.radians(g)) for g in (v[2:] or [0, 180])]
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True, args=['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist']); g = b.new_page(viewport={'width': w, 'height': h}); E = []
    g.on('pageerror', lambda e: E.append(str(e)[:300])); g.on('console', lambda m: E.append(m.text[:300]) if m.type == 'error' else None)
    g.goto(f"http://127.0.0.1:{os.environ.get('PUERTO', 8123)}/?q=alta&dev&fijo=1&h=13&cl=.2")
    try: g.wait_for_function('window.GAME&&GAME.settled()', timeout=30000)
    except Exception: print('no carga', E); sys.exit(1)
    fov = g.evaluate('GAME.cam?GAME.cam.fov:65'); S = Image.new('RGB', (w * 2 * 2, h * ((len(V) + 1) // 2)))
    for n, (k, yaw) in enumerate(V):
        q = P[k]; g.evaluate('([x,z,h,a])=>{const s=GAME.st;GAME.teleport(x,z);s.fly=true;s.x=x;s.z=z;s.y=GAME.W.hz(x,z)+h-1.7;s.yaw=a;s.pitch=.16;document.body.classList.add("nohud")}', [float(q['C'][0]), -float(q['C'][1]), q['h2'], yaw]); g.wait_for_timeout(700); g.wait_for_function('GAME.settled()', timeout=15000); g.wait_for_timeout(300)
        x, y = n % 2 * w * 2, n // 2 * h; S.paste(foto(k, yaw, .16, fov), (x, y)); S.paste(Image.open(io.BytesIO(g.screenshot())).convert('RGB'), (x + w, y)); print(n, k, q['C'].round(0), round(math.degrees(yaw)), 'q', round(q['q'], 2))
    S.thumbnail((2000, 2000)); S.save(sys.argv[1], quality=88); print('ok', E[:3]); b.close()
