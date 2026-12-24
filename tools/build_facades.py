"""Fachadas reales a partir de fotos abiertas de Mapillary (CC-BY-SA 4.0) ya encajadas por register_photos.py.
  build_facades.py lista    elige cámaras por fachada y baja las fotos que hacen falta
  build_facades.py alturas  mide la cornisa (dónde empieza el cielo) -> raw/mapillary/alturas.json (la lee build_city.py)
  build_facades.py          texturas -> web/fotos/*.bin (BC1 con mipmaps) y web/data/fachadas.json.gz
Una fachada = un muro que da a la calle. Se combinan hasta 7 vistas para quitar gente, coches y ramas."""
import sys, os, json, gzip, pickle, math, pathlib, io, time, collections, urllib.request
os.environ.setdefault('OPENBLAS_NUM_THREADS', '1')      # un hilo por proceso
import numpy as np
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor
T = pathlib.Path(__file__).resolve().parent; sys.path.insert(0, str(T)); RAW = T / 'raw/mapillary'; IMG = RAW / 'img'; IMG.mkdir(exist_ok=True)
from common import hz
S = 32; PAGE = 2048; KM = 6; CMIN = .42
key = lambda w: ','.join('%.2f' % v for v in w[:4])

def load_walls():
    out = []
    for bi, b in enumerate(json.loads(gzip.open(T.parent / 'web/data/buildings.json.gz').read())):
        for q in b['sh']:
            for w in q['w']:
                L = math.hypot(w[2] - w[0], w[3] - w[1])
                if w[6] in (1, 2, 3) and L > .9 and w[5] - max(w[4], b['z']) > 2.2: out.append(dict(b=b['id'], l=q['l'], w=w[:7], L=L, z=b['z'], e0=q['e'], bz=b['z']))
    return out
def load_poses():
    P = {}
    for f in ('poses_todo.pkl', 'poses.pkl'):
        if (RAW / f).exists(): P.update(pickle.load(open(RAW / f, 'rb')))
    O = {i['id']: i.get('exif_orientation') for i in json.load(open(RAW / 'meta.json'))}
    for k, p in P.items(): p['giro'] = O.get(k) == 3
    hs = collections.defaultdict(list)
    for p in P.values():
        if p['h']: hs[p['sq']].append(p['h'])
    hs = {k: float(np.median(v)) for k, v in hs.items()}
    for p in P.values():
        p['h2'] = hs.get(p['sq'], 2.05 if p['pano'] else 1.6); p['zc'] = float(hz(*p['C'])) + p['h2']
    return P

def candidates(W, P):
    from scipy.spatial import cKDTree
    ids = [k for k, p in P.items() if p['q'] >= (.24 if p['pano'] else .27) and p['t'] > 1.43e12]; C = np.array([P[k]['C'] for k in ids]); tr = cKDTree(C)
    E = np.load(RAW / 'walls.npy'); mid = (E[:, :2] + E[:, 2:4]) / 2; hl = np.hypot(E[:, 2] - E[:, 0], E[:, 3] - E[:, 1]) / 2; et = cKDTree(mid)
    fwd = {k: P[k]['R'].T @ np.array([0, 0, 1.]) for k in ids}
    for w in W:
        a = np.array(w['w'][:2]); b = np.array(w['w'][2:4]); L = w['L']; t = (b - a) / L; n = np.array([t[1], -t[0]]); m = (a + b) / 2; w['c'] = []
        near = et.query_ball_point(m, 40); near = [i for i in near]; Q = E[near] if near else np.zeros((0, 6)); hc = w['w'][5] - w['z']
        for i in tr.query_ball_point(m, 24 + L / 2):
            c = C[i]; p = P[ids[i]]; dn = float((c - a) @ n); dt = float((c - a) @ t)
            if dn < 1.6 or dn > (26 if p['pano'] else 22): continue
            us = np.arange(.25, L, max(.5, L / 24)) if L > 1 else np.array([L / 2]); pts = a + t * us[:, None] + n * .25
            # visibilidad: el segmento cámara-punto no cruza ningún otro muro
            d = pts - c; ok = np.ones(len(us), bool)
            if len(Q):
                p0 = Q[:, :2]; e = Q[:, 2:4] - p0; den = d[:, None, 0] * e[None, :, 1] - d[:, None, 1] * e[None, :, 0]; den = np.where(abs(den) < 1e-9, 1e-9, den); f = p0 - c
                s_ = (f[None, :, 0] * e[None, :, 1] - f[None, :, 1] * e[None, :, 0]) / den; r_ = (f[None, :, 0] * d[:, None, 1] - f[None, :, 1] * d[:, None, 0]) / den
                ok = ~((s_ > .02) & (s_ < .995) & (r_ > 0) & (r_ < 1)).any(1)
            dist = np.hypot(us - dt, dn); cos = dn / dist; ok &= cos > .34
            if not p['pano']:      # ¿entra en el encuadre?
                X = np.column_stack([pts - c, np.full(len(us), w['z'] + hc * .5 - p['zc'])]) @ p['R'].T; cam = p['cam']; fo = cam.get('focal') or cam.get('focal_x') or .85; ww, hh = cam['width'], cam['height']; g = max(ww, hh)
                ok &= (X[:, 2] > .3) & (abs(X[:, 0] / np.maximum(X[:, 2], .1) * fo) < ww / g * .5)
            if ok.sum() == 0: continue
            tilt = max(0, (hc - 2) / max(dn, 1) - 1.3)            # muy pegada: la parte alta sale rasante
            qual = float((cos * ok).mean()) - .12 * tilt - .012 * abs(dn - 7) + .5 * (p['q'] - .35) + (.18 if p['pano'] else 0) + (.12 if p['t'] > 1.7e12 else 0)
            w['c'].append((qual, ids[i], [int(v) for v in ok], us.tolist()))
        # variedad: no dos cámaras a menos de 1,2 m
        w['c'].sort(key=lambda q: -q[0]); sel = []; cov = None
        for q in w['c']:
            c = P[q[1]]['C']
            if any(np.hypot(*(c - P[s[1]]['C'])) < 1.2 for s in sel): continue
            o = np.array(q[2]); 
            if len(sel) >= KM and (cov | o.astype(bool)).sum() == cov.sum(): continue
            sel.append(q); cov = o.astype(bool) if cov is None else cov | o.astype(bool)
            if len(sel) >= KM + 1: break
        w['c'] = sel; w['cov'] = float(cov.mean()) if sel else 0

def fetch(P, ids):
    TOK = (T / 'mapillary_token.txt').read_text().strip()
    def go(i):
        f = IMG / f'{i}.jpg'
        if f.exists(): return 0
        fld = 'thumb_original_url' if P[i]['pano'] else 'thumb_2048_url'
        for k in range(3):
            try:
                u = json.load(urllib.request.urlopen(urllib.request.Request(f'https://graph.mapillary.com/{i}?fields={fld}', headers={'Authorization': 'OAuth ' + TOK, 'User-Agent': 'city-map-builder/1.0'}), timeout=40))[fld]
                b = urllib.request.urlopen(u, timeout=90).read(); 
                if P[i]['pano']:
                    from PIL import Image
                    im = Image.open(io.BytesIO(b)).convert('RGB'); im = im.resize((4608, 2304), 1) if im.width > 4608 else im; o = io.BytesIO(); im.save(o, 'JPEG', quality=90); b = o.getvalue()
                f.write_bytes(b); return len(b)
            except Exception as e: err = e; time.sleep(1 + k)
        print('sin foto', i, type(err).__name__); return 0
    with ThreadPoolExecutor(14) as ex: return sum(ex.map(go, ids))

# ---------- proyección ----------
_P = None; _C = collections.OrderedDict()
def pyr(i):
    if i in _C: _C.move_to_end(i); return _C[i]
    from PIL import Image
    f = IMG / f'{i}.jpg'
    try: im = Image.open(f).convert('RGB')
    except Exception: return None
    L = [np.asarray(im)]
    while min(im.size) > 300: im = im.reduce(2); L.append(np.asarray(im))
    _C[i] = L
    while len(_C) > 8: _C.popitem(False)
    return L
def bil(I, x, y, wrap):
    H, W = I.shape[:2]; x0 = np.floor(x).astype(int); y0 = np.floor(y).astype(int); fx = (x - x0)[..., None].astype(np.float32); fy = (y - y0)[..., None].astype(np.float32)
    xa, xb = ((x0 % W), ((x0 + 1) % W)) if wrap else (x0.clip(0, W - 1), (x0 + 1).clip(0, W - 1)); ya, yb = y0.clip(0, H - 1), (y0 + 1).clip(0, H - 1); g = I.reshape(-1, 3)
    return (g[ya * W + xa] * (1 - fx) + g[ya * W + xb] * fx) * (1 - fy) + (g[yb * W + xa] * (1 - fx) + g[yb * W + xb] * fx) * fy
def rect(p, i, a, b, z0, z1, s, du=0, dv=0):
    """vista frontal del muro a..b entre z0 y z1, a s px/m. fila 0 = arriba. Devuelve rgb float y máscara"""
    L = math.hypot(*(b - a)); nx, ny = max(2, round(L * s)), max(2, round((z1 - z0) * s)); I = pyr(i)
    if I is None: return None
    u = (np.arange(nx) + .5) / nx * L + du; v = z1 - (np.arange(ny) + .5) / ny * (z1 - z0) + dv; t = (b - a) / L; n = np.array([t[1], -t[0]]); U, V = np.meshgrid(u, v)
    X = np.stack([a[0] + t[0] * U - p['C'][0], a[1] + t[1] * U - p['C'][1], V - p['zc']], -1) @ p['R'].T; dn = (p['C'] - a) @ n; W0 = I[0].shape[1]
    ppr = W0 / (2 * math.pi) if p['pano'] else W0 * .8; lv = min(len(I) - 1, max(0, int(math.log2(max(1, ppr / max(dn, 1) / s / 1.1)))))
    J = I[lv]; h, w = J.shape[:2]
    if p['pano']:
        x = (np.arctan2(X[..., 0], X[..., 2]) / (2 * math.pi) + .5) * w - .5; y = (.5 + np.arctan2(X[..., 1], np.hypot(X[..., 0], X[..., 2])) / math.pi) * h - .5; ok = np.arctan2(X[..., 1], np.hypot(X[..., 0], X[..., 2])) < .62
        return bil(J, x, y, True), ok
    c = p['cam']; Z = X[..., 2]; zz = np.where(Z > .2, Z, 1); x, y = X[..., 0] / zz, X[..., 1] / zz; k1, k2 = c.get('k1', 0), c.get('k2', 0); fx = c.get('focal', c.get('focal_x', .85)); r2 = x * x + y * y
    if c.get('projection_type') in ('fisheye', 'fisheye_opencv'): r = np.sqrt(r2) + 1e-9; th = np.arctan(r); d = th / r * (1 + th * th * (k1 + th * th * k2))
    else: d = 1 + r2 * (k1 + r2 * k2)
    fy = c.get('focal_y', fx); g = max(w, h); px = x * d * fx * g + w / 2 - .5 + c.get('c_x', 0) * g; py = y * d * fy * g + h / 2 - .5 + c.get('c_y', 0) * g
    if p.get('giro'): px, py = w - 1 - px, h - 1 - py            # guardada boca abajo
    ok = (Z > .2) & (1 + r2 * (3 * k1 + 5 * k2 * r2) > .15) & (px > 2) & (py > 2) & (px < w - 3) & (py < h - 3) & (r2 < 3); return bil(J, px, py, False), ok
lum = lambda a: a @ np.array([.3, .59, .11], np.float32)
def sky(a):
    r, g, b = a[..., 0], a[..., 1], a[..., 2]; l = lum(a); return ((b > r + 10) & (b >= g - 2) & (l > 95)) | ((l > 205) & (abs(r - b) < 26) & (b >= r - 6))
# ---------- altura de la cornisa ----------
def eave(w):
    P = _P; a = np.array(w['w'][:2]); b = np.array(w['w'][2:4]); L = w['L']; t = (b - a) / L; n = np.array([t[1], -t[0]]); R = []; pn = 0
    if L < 2.2: return None
    for q, i, ok, us in w['c'][:7]:
        p = P[i]; dn = float((p['C'] - a) @ n)
        if np.mean(ok) < .6 or dn < 2.2: continue
        zt = min(w['w'][5] + 7, p['zc'] + dn * 5); o = rect(p, i, a + t * .3, b - t * .3, w['z'], zt, 12)
        if o is None: continue
        I, m = o; s = sky(I) & m; top = s[:4].mean()
        if top < .6 or m[:4].mean() < .9: continue
        l = lum(I); ns = ~s; run = (ns[:-5] & ns[1:-4] & ns[2:-3] & ns[3:-2] & ns[4:-1]); f = np.where(run.any(0), run.argmax(0), -1); f = f[f >= 0]
        if len(f) < I.shape[1] * .6: continue
        z = zt - f / 12; iq = np.percentile(z, 75) - np.percentile(z, 25); za = float(np.median(z))
        if iq > .75: continue
        za = p['zc'] + (za - p['zc']) * max(.5, (dn - .4) / dn); R.append(za); pn += p['pano']
    if not R or (not pn and len(R) < 2): return None
    R = np.array(R); m = float(np.median(R)); 
    if len(R) > 1 and np.median(abs(R - m)) > .55: return None
    return (w['b'], w['l'], m, len(R), L, w['w'][5], w['z'])
# ---------- textura ----------
def blur(a, s):
    from scipy.ndimage import gaussian_filter
    return gaussian_filter(a, (s, s, 0) if a.ndim == 3 else s, mode='nearest')
def shift(A, B, mA, mB, mx):
    """desplazamiento (px) que lleva B sobre A por correlación de bordes"""
    ga = lum(A); gb = lum(B); m = mA & mB
    if m.sum() < 200: return 0, 0, 0
    def e(g):
        g = np.where(m, g, g[m].mean()); gy, gx = np.gradient(blur(g, 1.)); q = np.stack([gx, gy]); q[:, ~m] = 0; return q / (np.sqrt((q ** 2).sum(0)) + 8)
    a, b = e(ga), e(gb); sh = [2 * v for v in ga.shape]; c = sum(np.fft.irfft2(np.fft.rfft2(a[k], sh) * np.conj(np.fft.rfft2(b[k], sh)), sh) for k in (0, 1))
    r = np.arange(-mx, mx + 1); w = c[np.ix_(r % sh[0], r % sh[1])]; j, i = np.unravel_index(w.argmax(), w.shape); return r[i], r[j], float(w.max() / (np.sqrt((a ** 2).sum() * (b ** 2).sum()) + 1e-6))
def rectas(A, ok):
    """inclinación de las líneas de la fachada: horizontales = a+b*y, verticales = c+d*x (x,y en -1..1). Devuelve los 4 y la fuerza de cada par"""
    from scipy.ndimage import gaussian_filter as gf, binary_erosion as er
    l = lum(A); gx, gy = gf(l, 1.5, order=(0, 1)), gf(l, 1.5, order=(1, 0)); g = np.hypot(gx, gy); m = er(ok, iterations=5) & (g > max(2.5, np.percentile(g, 75))); out = []
    ny, nx = l.shape; yy, xx = np.mgrid[-1:1:ny * 1j, -1:1:nx * 1j]; A_ = np.linspace(-.24, .24, 49); B_ = np.linspace(-.16, .16, 17)
    for p, q, c in ((gx, gy, yy), (gy, gx, xx)):
        k = np.flatnonzero(m & (abs(p) < .3 * abs(q)))
        if len(k) < 150: out += [0, 0, 0]; continue
        k = k[:: max(1, len(k) // 5000)]; t = -(p.flat[k] / q.flat[k]); u = c.flat[k]; best = lambda As, Bs, sg: max((float(np.exp(-((t - a - b * u) / sg) ** 2).mean()) - .15 * abs(b) - .1 * abs(a), a, b) for a in As for b in Bs)
        _, a, b = best(A_, B_, .02); z, a, b = best(a + np.linspace(-.01, .01, 9), b + np.linspace(-.02, .02, 9), .01); out += [a, b, z]
    return out
def endereza(A, ok):
    a, b, f1, c, d, f2 = rectas(A, ok); ny, nx = ok.shape
    giro = abs(a + c) < .02                                    # las dos familias giran lo mismo: cámara torcida, fiable
    if f1 < (.04 if giro else .05): a = b = 0
    if f2 < (.04 if giro else .05) or abs(c) > .16: c = d = 0
    gr = max(abs(a) + abs(b), abs(c) + abs(d))
    if gr < .006: return A, ok, gr
    Y, X = np.mgrid[0:ny, 0:nx].astype(np.float32); Yc, Xc = Y - ny / 2, X - nx / 2; x = X + (c + d * Xc * 2 / nx) * Yc; y = Y + (a + b * Yc * 2 / ny) * Xc
    o = (x >= 0) & (y >= 0) & (x <= nx - 1) & (y <= ny - 1); o &= ok[y.round().astype(int).clip(0, ny - 1), x.round().astype(int).clip(0, nx - 1)]; return bil(A, x, y, False), o, gr
def texture(w):
    P = _P; a = np.array(w['w'][:2]); b = np.array(w['w'][2:4]); L = w['L']; z0 = float(min(hz(*a), hz(*b))) - .1; z1 = w['w'][5]
    if w['w'][4] > z0 + 1: z0 = w['w'][4]
    s = min(S, (PAGE - 8) / L, (PAGE - 8) / (z1 - z0)); V = []
    for q, i, ok, us in w['c']:
        o = rect(P[i], i, a, b, z0, z1, s / 2)
        if o is None: continue
        I, m = o; col = np.interp((np.arange(I.shape[1]) + .5) / I.shape[1] * L, us, ok) > .5 if len(us) > 1 else np.full(I.shape[1], ok[0] > 0); m = m & col[None]
        if m.mean() > .08: V.append([q, i, I, m, col])
    if not V: return None
    cov = np.any([v[3] for v in V], 0)
    if cov.mean() < .8: return None
    # referencia: la que más cubre y mejor mira
    V.sort(key=lambda v: -(v[0] + v[3].mean())); ref = V[0]; H = [(0, 0)]; keep = [ref]; cs = []
    for v in V[1:]:
        dx, dy, c = shift(ref[2], v[2], ref[3], v[3], int(s / 2 * .9)); ov = (ref[3] & v[3]).mean()
        if ov > .3: cs.append(c)
        if ov > .15 and c < .10: continue                      # no se reconoce la misma fachada
        if ov <= .15: dx = dy = 0
        keep.append(v); H.append((dx, dy))
    con = max(cs) if cs else 0                                 # acuerdo con otra foto hecha desde otro punto
    if not P[ref[1]]['pano'] and con < CMIN: return None
    N = []; M = []; O = []
    for v, (dx, dy) in zip(keep, H):
        p = P[v[1]]; I, m = rect(p, v[1], a, b, z0, z1, s, -dx / (s / 2), dy / (s / 2)); u = (np.arange(I.shape[1]) + .5) / I.shape[1] * L; c = np.interp(u, np.linspace(0, L, len(v[4])), v[4]) > .5; m = m & c[None]
        N.append(I.astype(np.float32)); M.append(m); t = (b - a) / L; dt = (p['C'] - a) @ t; dn = (p['C'] - a) @ np.array([t[1], -t[0]]); zz = z1 - (np.arange(I.shape[0]) + .5) / I.shape[0] * (z1 - z0) - p['zc']
        res = dn / np.sqrt(dn * dn + (u[None] - dt) ** 2 + zz[:, None] ** 2); O.append((1 - res) * 1.1 + max(0, dn - 9) * .03 + (0 if p['pano'] else .15))
    N = np.array(N); M = np.array(M); O = np.array(O, np.float32); K = len(N)
    # misma exposición que la referencia
    for k in range(1, K):
        m = M[0] & M[k]
        if m.mean() > .05: g = np.median(N[0][m], 0) / np.maximum(np.median(N[k][m], 0), 4); N[k] *= np.clip(g, .4, 2.4)
    if K > 1:
        f = 8; ny, nx = M.shape[1:]; Y = np.arange(0, ny, f); X_ = np.arange(0, nx, f); sm = np.array([blur(q, f / 2)[::f, ::f] for q in N]); mm = M[:, ::f, ::f]; X3 = np.where(mm[..., None], sm, np.nan); C = np.zeros(mm.shape, np.float32)
        if K >= 3:
            with np.errstate(all='ignore'):
                import warnings; warnings.simplefilter('ignore'); med = np.nanmedian(X3, 0)
            C = np.nan_to_num(np.abs(sm - med).mean(-1)) / 26
        C = C + O[:, ::f, ::f] + (~mm) * 50; C = np.array([blur(c, 1.6) for c in C]); lab = C.argmin(0); We = np.array([blur((lab == k).astype(np.float32), 1.) for k in range(K)])
        from scipy.ndimage import zoom
        We = np.array([np.clip(zoom(q, (ny / q.shape[0], nx / q.shape[1]), order=1)[:ny, :nx], 0, 1) for q in We]) * M + 1e-6 * M; sW = We.sum(0); A = (N * We[..., None]).sum(0) / np.maximum(sW, 1e-9)[..., None]; ok = sW > 0
    else: A = N[0]; ok = M[0]
    if ok.mean() < .8: return None
    A, ok, gr = endereza(A, ok)
    # cielo que asoma por arriba: fuera
    from scipy.ndimage import label
    q = sky(A) & ok; q &= A[..., 2] > A[..., 0] + 16; n_, _ = label(q); t_ = np.unique(n_[:3]); q = np.isin(n_, t_[t_ > 0]); hue = float((~ok).mean())
    if q.mean() < .15: ok = ok & ~blur(q.astype(np.float32), 2).__gt__(.1)
    if ok.mean() < .74: return None
    if not ok.all():
        from scipy.ndimage import distance_transform_edt as edt
        # lo que ninguna foto ve se rellena con el reflejo de lo de al lado
        ny, nx = ok.shape; Y, X = np.mgrid[0:ny, 0:nx]
        for _ in range(3):
            j = edt(~ok, return_distances=False, return_indices=True); y, x = (2 * j[0] - Y).clip(0, ny - 1), (2 * j[1] - X).clip(0, nx - 1); A = A[y, x]; ok = ok[y, x]
            if ok.all(): break
        else: j = edt(~ok, return_distances=False, return_indices=True); A = A[j[0], j[1]]
    r, g, bl = A[..., 0], A[..., 1], A[..., 2]; up = slice(0, max(1, int(A.shape[0] * .65))); green = ((g > r * 1.06) & (g > bl * 1.12) & (lum(A) < 170)); gf = float(green.mean()); sk = float(sky(A)[:max(2, int(s))].mean()); 
    skyall = float((sky(A) & (bl > r + 25)).mean())
    amar = float(((r > 120) & (r - bl > .45 * r) & (g - bl > .3 * r)).mean()); det = float(np.abs(np.diff(blur(lum(A), 1.5), axis=1)).mean() + np.abs(np.diff(blur(lum(A), 1.5), axis=0)).mean()); el = (z1 - np.median([P[v[1]]['zc'] for v in keep])) / max(1, np.median([(P[v[1]]['C'] - a) @ np.array([(b - a)[1], -(b - a)[0]]) / L for v in keep]))
    if gf > .16 or skyall > .10 or sk > .5 or amar > .35 or det < 1.2 or el > 3.4: return None
    if np.median(bl) > 1.12 * np.median(r): return None           # foto azulada (anochecer)
    # luz: se quita la parte de baja frecuencia (sol y sombra grandes) y se centra la exposición
    l = lum(A) + 1; lo = blur(l, s * 1.8); md = float(np.median(l)); A = A * np.clip((md / lo) ** .45, .6, 1.7)[..., None]; tg = .5 * md + .5 * 150; A = np.clip(A * np.clip(tg / md, .7, 1.75), 0, 255)
    hi = np.median(A.reshape(-1, 3), 0)
    return A.astype(np.uint8), z0, z1, [int(v) for v in hi], sk, gf, K, [v[1] for v in keep], con, gr, hue
def bc1(a):
    """RGB uint8 (múltiplo de 4) -> bloques BC1"""
    h, w = a.shape[:2]; b = a.reshape(h // 4, 4, w // 4, 4, 3).transpose(0, 2, 1, 3, 4).reshape(-1, 16, 3).astype(np.float32); mu = b.mean(1, keepdims=True); d = b - mu; cv = np.einsum('nki,nkj->nij', d, d); v = np.ones((len(b), 3), np.float32)
    for _ in range(5): v = np.einsum('nij,nj->ni', cv, v); v /= np.linalg.norm(v, axis=1, keepdims=True) + 1e-6
    t = np.einsum('nki,ni->nk', d, v); lo, hi = t.min(1), t.max(1); e = (hi - lo) / 32; c0 = mu[:, 0] + v * (hi - e)[:, None]; c1 = mu[:, 0] + v * (lo + e)[:, None]
    q = lambda c: ((c[:, 0].clip(0, 255) * 31 / 255 + .5).astype(np.uint32) << 11) | ((c[:, 1].clip(0, 255) * 63 / 255 + .5).astype(np.uint32) << 5) | (c[:, 2].clip(0, 255) * 31 / 255 + .5).astype(np.uint32)
    p, r = q(c0), q(c1); s = p < r; p, r = np.where(s, r, p), np.where(s, p, r)
    x = lambda c: np.stack([(c >> 11) * 255 / 31, ((c >> 5) & 63) * 255 / 63, (c & 31) * 255 / 31], -1).astype(np.float32)
    A, B = x(p), x(r); pal = np.stack([A, B, (2 * A + B) / 3, (A + 2 * B) / 3], 1); ix = ((b[:, :, None] - pal[:, None]) ** 2).sum(-1).argmin(-1).astype(np.uint32); ix[p == r] = 0
    o = np.zeros((len(b), 2), '<u4'); o[:, 0] = p | (r << 16); o[:, 1] = (ix << (2 * np.arange(16, dtype=np.uint32))).sum(1); return o.tobytes()
def page(a):
    from PIL import Image
    n, arr = a; im = Image.fromarray(arr); d = b''; s = PAGE
    while s >= 4: d += bc1(np.asarray(im)); s //= 2; im = im.resize((max(s, 1),) * 2, 4) if s >= 4 else im
    # niveles 2 y 1
    q = bc1(np.asarray(im.resize((4, 4)))); d += q + q; (T.parent / 'web/fotos' / f'{n}.bin.gz').write_bytes(gzip.compress(d, 5, mtime=0)); return len(d)
def suave():
    # prioridad baja: que se pueda usar el ordenador mientras tanto
    if os.name == 'nt':
        import ctypes; k = ctypes.windll.kernel32; k.GetCurrentProcess.restype = ctypes.c_void_p; k.SetPriorityClass(ctypes.c_void_p(k.GetCurrentProcess()), 0x4000)
def init():
    suave()
    global _P; _P = pickle.load(open(RAW / 'sel_poses.pkl', 'rb'))
def pool(fn, W, n=9):
    # por zonas, para que cada proceso reutilice las fotos ya abiertas
    W = sorted(W, key=lambda w: (int(w['w'][0] // 60), int(w['w'][1] // 60), w['w'][0]))
    with ProcessPoolExecutor(min(n, int(os.environ.get("PROC", 3))), initializer=init) as ex: return W, list(ex.map(fn, W, chunksize=6))
if __name__ == '__main__':
    suave(); t0 = time.time(); mode = sys.argv[1] if len(sys.argv) > 1 and sys.argv[1][0] != '-' else 'texturas'; W = load_walls(); P = load_poses(); candidates(W, P); W = [w for w in W if w['cov'] > .75]; ids = {q[1] for w in W for q in w['c']}
    pickle.dump({i: P[i] for i in ids}, open(RAW / 'sel_poses.pkl', 'wb')); print(f'{time.time()-t0:.0f}s fachadas con vista', len(W), 'fotos', len(ids), 'por bajar', sum(not (IMG / f'{i}.jpg').exists() for i in ids), 'm2', int(sum(w['L'] * (w['w'][5] - w['z']) for w in W)), flush=True)
    if mode == 'cuenta': sys.exit()
    n = fetch(P, ids); print(f'{time.time()-t0:.0f}s bajado', n >> 20, 'MB', flush=True)
    if mode == 'lista': sys.exit()
    if mode == 'alturas':
        W, R = pool(eave, W); G = collections.defaultdict(list)
        for r in R:
            if r: G[(r[0], r[1])].append(r)
        out = {}; D = []
        for (b, l), v in G.items():
            z = np.array([r[2] for r in v]); wt = np.array([r[4] * min(r[3], 3) for r in v]); o = z.argsort(); m = float(z[o][np.searchsorted(np.cumsum(wt[o]), wt.sum() / 2)]); e, zb = v[0][5], v[0][6]
            if m - zb < 2.5 or (m - zb) / (e - zb) > 2.2 or (m - zb) / (e - zb) < .4: continue
            out.setdefault(b, {})[str(l)] = round(m, 2); D.append(m - e)
        json.dump(out, open(RAW / 'alturas.json', 'w')); D = np.array(D); print(f'{time.time()-t0:.0f}s medidas', len(D), 'edificios', len(out), 'error del modelo (m)', np.percentile(D, [5, 25, 50, 75, 95]).round(1), '>1 m:', (abs(D) > 1).mean().round(2)); sys.exit()
    if '--prueba' in sys.argv: W = [w for w in W if not P[w['c'][0][1]]['pano']][::12]
    if mode == 'empaqueta': X = pickle.load(open(RAW / 'tex.pkl', 'rb'))
    else: W, R = pool(texture, W); X = [(w, r) for w, r in zip(W, R) if r]; print(f'{time.time()-t0:.0f}s texturas', len(X), 'de', len(W), flush=True)
    print('acuerdo', np.percentile([r[8] for w, r in X], [5, 25, 50, 75, 95]).round(2), 'solo con fotos planas', sum(not P[r[7][0]]['pano'] for w, r in X))
    if '--prueba' in sys.argv:
        from PIL import Image, ImageDraw
        sh = Image.new('RGB', (1900, 1900)); x = y = 0; X.sort(key=lambda q: q[1][8])
        for w, r in X:
            im = Image.fromarray(r[0]); im.thumbnail((300, 186)); ImageDraw.Draw(im).text((2, 2), '%.2f k%d' % (r[8], r[6]), fill=(255, 255, 0), stroke_width=2, stroke_fill=(0, 0, 0))
            if x + im.width > 1900: x = 0; y += 188
            sh.paste(im, (x, y)); x += im.width + 3
        sh.save(RAW / 'muestra/_prueba.jpg'); sys.exit()
    if mode != 'empaqueta': pickle.dump(X, open(RAW / 'tex.pkl', 'wb'))
    if '--hojas' in sys.argv:                                  # hojas numeradas para revisarlas a ojo
        from PIL import Image, ImageDraw
        X.sort(key=lambda q: (-P[q[1][7][0]]['pano'], q[1][8])); n = 0; NX, NY, CW, CH = 9, 8, 220, 220
        for h in range(0, len(X), NX * NY):
            sh = Image.new('RGB', (NX * CW, NY * CH))
            for k, (w, r) in enumerate(X[h:h + NX * NY]):
                im = Image.fromarray(r[0]); im.thumbnail((CW - 4, CH - 4), 1); x, y = k % NX * CW, k // NX * CH; sh.paste(im, (x, y)); ImageDraw.Draw(sh).text((x + 2, y + 2), str(h + k), fill=(255, 255, 0), stroke_width=2, stroke_fill=(0, 0, 0), font_size=22)
            sh.save(RAW / f'muestra/_rev{n}.jpg', quality=88); n += 1
        json.dump([key(w['w']) for w, r in X], open(RAW / 'muestra/_rev.json', 'w')); print('hojas', n); sys.exit()
    col = collections.defaultdict(list)                        # color real de cada casa, aunque su foto no sirva de textura
    for w, r in X: col[w['b']].append((w['L'], r[3]))
    if (T / 'fachadas_no.json').exists():                      # descartadas a ojo
        NO = set(json.load(open(T / 'fachadas_no.json'))); m = len(X); X = [q for q in X if key(q[0]['w']) not in NO]; print('descartadas a ojo', m - len(X))
    # empaquetado por estantes
    o = sorted(range(len(X)), key=lambda k: -X[k][1][0].shape[0]); shelves = []; pages = []; pos = {}
    for k in o:
        h, w = X[k][1][0].shape[:2]; h, w = (h + 11) // 4 * 4, (w + 11) // 4 * 4; h, w = min(h, PAGE), min(w, PAGE); best = None
        for s_ in shelves:
            if s_[3] + w <= PAGE and h <= s_[2] and h > s_[2] * .72 and (best is None or s_[2] < best[2]): best = s_
        if not best:
            for p_ in range(len(pages)):
                if pages[p_] + h <= PAGE: break
            else: p_ = len(pages); pages.append(0)
            best = [p_, pages[p_], h, 0]; pages[p_] += h; shelves.append(best)
        pos[k] = (best[0], best[3], best[1]); best[3] += w
    A = [np.zeros((PAGE, PAGE, 3), np.uint8) for _ in pages]; F = {}; used = collections.Counter()
    for k, (p_, x, y) in pos.items():
        w, (im, z0, z1, hi, sk, gf, K, ii, con, gr, hue) = X[k]; q = np.pad(im, ((4, 4), (4, 4), (0, 0)), 'edge')[:PAGE - y, :PAGE - x]; A[p_][y:y + q.shape[0], x:x + q.shape[1]] = q; h_, w_ = im.shape[:2]
        F[key(w['w'])] = [p_, x + 4, y + 4, w_, h_, round(z0, 2), round(z1, 2)]; used.update(ii[:1])
    (T.parent / 'web/fotos').mkdir(exist_ok=True)
    for f in (T.parent / 'web/fotos').glob('*.bin.gz'): f.unlink()
    with ProcessPoolExecutor(int(os.environ.get('PROC', 3))) as ex: n = sum(ex.map(page, enumerate(A)))
    M = {i['id']: i for i in json.load(open(RAW / 'meta.json'))}; au = sorted({M[i]['creator']['username'] for i in used if i in M and 'creator' in M[i]})
    out = dict(n=len(A), s=PAGE, f=F, c={b: [int(np.average([q[1][k] for q in v], weights=[q[0] for q in v])) for k in range(3)] for b, v in col.items()}, au=au)
    (T.parent / 'web/data/fachadas.json.gz').write_bytes(gzip.compress(json.dumps(out, separators=(',', ':')).encode(), 7, mtime=0)); print(f'{time.time()-t0:.0f}s páginas', len(A), 'GPU MB', n >> 20, 'edificios', len(col), 'autores', len(au))
    if '--vista' in sys.argv:
        from PIL import Image
        for i in range(min(4, len(A))): Image.fromarray(A[i]).save(RAW / f'muestra/_pag{i}.jpg')
