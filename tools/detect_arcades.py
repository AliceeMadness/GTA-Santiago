"""¿Qué fachadas tienen soportal? Las nubes de puntos ven suelo (o pared) por detrás de la línea de fachada.
-> tools/raw/mapillary/soportales.json : [[x0,y0,x1,y1,índice 0..1,n], ...] (la lee build_city.py)"""
import json, pickle, math, sys, pathlib, collections
import numpy as np
T = pathlib.Path(__file__).resolve().parent; sys.path.insert(0, str(T)); RAW = T / 'raw/mapillary'
from concurrent.futures import ProcessPoolExecutor
def one(a):
    f, ph, W = a
    from register_photos import rodr
    from common import ll2xy, hz
    from scipy.spatial import cKDTree
    z = np.load(f); P = z['P'].astype(float); J = json.loads(str(z['J'])); ref = J['ref']; la, lo = ref['latitude'], ref['longitude']; e = 1e-4; o = np.array(ll2xy(lo, la))
    A = np.column_stack([(np.array(ll2xy(lo + e, la)) - o) / (e * 111320 * math.cos(math.radians(la)) * 1.0012), (np.array(ll2xy(lo, la + e)) - o) / (e * 111083)]); P2 = P[:, :2] @ A.T + o; S = {}
    for s in J['shots'].values(): R = rodr(s['r']); C = -R.T @ np.array(s['t']); S[tuple((C[:2] @ A.T + o).round(2))] = C
    K = np.array(list(S)); V = list(S.values()); tr = cKDTree(P2); R_ = collections.defaultdict(lambda: np.zeros(3))
    for p in ph:
        dx, dy, an = p['d']; c0 = p['C'] - (dx, dy); i = np.hypot(*(K - c0).T).argmin()
        if np.hypot(*(K[i] - c0)) > .3: continue
        zc = V[i][2]; n = tr.query_ball_point(c0, 16)
        if len(n) < 50: continue
        q = (P2[n] - c0) * p['s']; q = np.column_stack([q[:, 0] * math.cos(an) - q[:, 1] * math.sin(an), q[:, 0] * math.sin(an) + q[:, 1] * math.cos(an)]) + p['C']; zg = float(hz(*p['C'])); h = (P[n, 2] - zc) * p['s'] + p['h2'] + zg - hz(q[:, 0], q[:, 1])
        for k in np.nonzero(np.hypot((W[:, 0] + W[:, 2]) / 2 - p['C'][0], (W[:, 1] + W[:, 3]) / 2 - p['C'][1]) < 13)[0]:
            w = W[k]; d = w[2:4] - w[:2]; L = np.hypot(*d); t = d / L; nn = np.array([t[1], -t[0]]); r = q - w[:2]; u = r @ t; v = r @ nn; m = (u > .3) & (u < L - .3)
            R_[k] += ((m & (h > -.45) & (h < .35) & (v < -.7) & (v > -3.6)).sum(), (m & (h > .5) & (h < 2.8) & (abs(v) < .45)).sum(), (m & (h > .5) & (h < 2.8) & (v < -1) & (v > -5)).sum())
    return dict(R_)
if __name__ == '__main__':
    import build_facades as B
    P = B.load_poses(); M = {i['id']: i for i in json.load(open(RAW / 'meta.json'))}; W = [w for w in B.load_walls() if w['w'][6] in (1, 3) and w['L'] > 2.5 and w['l'] >= 2 and -420 < w['w'][0] < 620 and -480 < w['w'][1] < 420]; A = np.array([w['w'][:4] for w in W], float)
    G = collections.defaultdict(list)
    for k, p in P.items():
        if p['q'] > .3 and p['t'] > 1.5e12 and -440 < p['C'][0] < 640 and -500 < p['C'][1] < 440: G[M[k]['sfm_cluster']['id']].append(p)
    N = np.zeros((len(W), 3))
    with ProcessPoolExecutor(8) as ex:
        for r in ex.map(one, [(str(RAW / 'sfm' / f'{k}.npz'), v, A) for k, v in G.items()], chunksize=8):
            for k, v in r.items(): N[k] += v
    out = []
    for w, n in zip(W, N):
        if n.sum() > 25: out.append([*w['w'][:4], round(float(n[0] / (n[0] + n[1] + 5)), 3), round(float(n[2] / (n[1] + n[2] + 5)), 3), int(n.sum()), w['w'][6], w['b']])
    json.dump(out, open(RAW / 'soportales.json', 'w')); a = np.array([o[4] for o in out]); b = np.array([o[5] for o in out]); print(len(out), 'medidas; suelo', np.percentile(a, [25, 50, 75, 90, 95]).round(2), 'pared', np.percentile(b, [25, 50, 75, 90, 95]).round(2)); f = np.array([o[7] == 3 for o in out]); print('los que hoy llevan soportal:', f.sum(), np.percentile(a[f], [10, 50, 90]).round(2), np.percentile(b[f], [10, 50, 90]).round(2))
