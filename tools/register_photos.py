"""Encaja las nubes de Mapillary con las fachadas del plano (2D: giro, traslación, escala), cámara a cámara.
-> tools/raw/mapillary/poses.pkl : {id_foto: dict(C=[x,y,z sobre el suelo], R=mundo->cámara, cam, q=calidad, ...)}"""
import json, gzip, pickle, glob, sys, math, pathlib, collections
import numpy as np
from concurrent.futures import ProcessPoolExecutor
T = pathlib.Path(__file__).resolve().parent; sys.path.insert(0, str(T)); RAW = T / 'raw/mapillary'
RES = .2; EXT = (-1500, -1450, 1300, 1200)
def rodr(r):
    r = np.asarray(r, float); a = np.linalg.norm(r)
    if a < 1e-9: return np.eye(3)
    k = r / a; K = np.array([[0, -k[2], k[1]], [k[2], 0, -k[0]], [-k[1], k[0], 0]]); return np.eye(3) + math.sin(a) * K + (1 - math.cos(a)) * K @ K
def edges():
    W = [];
    for b in json.loads(gzip.open(T.parent / 'web/data/buildings.json.gz').read()):
        for q in b['sh']:
            for w in q['w']:
                if w[6] in (1, 2, 3) and EXT[0] < w[0] < EXT[2] and EXT[1] < w[1] < EXT[3]: W.append(w[:6])
    return np.array(W, float)
_W = None
def field(x0, y0, x1, y1):
    from scipy.ndimage import distance_transform_edt as edt
    w = _W[(np.minimum(_W[:, 0], _W[:, 2]) < x1) & (np.maximum(_W[:, 0], _W[:, 2]) > x0) & (np.minimum(_W[:, 1], _W[:, 3]) < y1) & (np.maximum(_W[:, 1], _W[:, 3]) > y0)]
    nx, ny = int((x1 - x0) / RES) + 1, int((y1 - y0) / RES) + 1; m = np.ones((ny, nx), bool)
    for a in w:
        n = int(math.hypot(a[2] - a[0], a[3] - a[1]) / .1) + 2; t = np.linspace(0, 1, n)
        i = ((a[0] + (a[2] - a[0]) * t - x0) / RES).astype(int); j = ((a[1] + (a[3] - a[1]) * t - y0) / RES).astype(int); k = (i >= 0) & (j >= 0) & (i < nx) & (j < ny); m[j[k], i[k]] = False
    return (edt(m) * RES).astype(np.float32)
def sample(D, x0, y0, x, y):
    i = ((x - x0) / RES + .5).astype(int); j = ((y - y0) / RES + .5).astype(int); ok = (i >= 0) & (j >= 0) & (i < D.shape[1]) & (j < D.shape[0])
    r = np.full(x.shape, 9., np.float32); r[ok] = D[j[ok], i[ok]]; return r
def fit(P, c, D, o, rng, first):
    """P Nx2, c centro. Devuelve (dx,dy,giro,escala,nota)"""
    Q = P - c; best = (-1, 0, 0, 0, 1.)
    sc = lambda dx, dy, a, s, sg: float(np.exp(-(sample(D, *o, c[0] + dx + s * (Q[:, 0] * math.cos(a) - Q[:, 1] * math.sin(a)), c[1] + dy + s * (Q[:, 0] * math.sin(a) + Q[:, 1] * math.cos(a))) / sg) ** 2).mean())
    dx0, dy0, a0, s0 = first
    # de grueso a fino
    for R_, st, AR, AS, SR, SS, sg in rng:
        cand = []
        for a in np.arange(-AR, AR + 1e-9, AS):
            for s in np.arange(-SR, SR + 1e-9, SS):
                for dx in np.arange(-R_, R_ + 1e-9, st):
                    for dy in np.arange(-R_, R_ + 1e-9, st):
                        cand.append((sc(dx0 + dx, dy0 + dy, a0 + a, s0 + s, sg) - .002 * math.hypot(dx, dy), dx0 + dx, dy0 + dy, a0 + a, s0 + s))
        b = max(cand); dx0, dy0, a0, s0 = b[1:]
    return dx0, dy0, a0, s0, sc(dx0, dy0, a0, s0, .35)
def cluster(a):
    global _W
    f, cams, wf = a
    if _W is None: _W = np.load(wf)
    from common import ll2xy, hz
    z = np.load(f); J = json.loads(str(z['J'])); P = z['P'].astype(float); ref = J['ref']
    if len(P) < 300 or 'latitude' not in ref: return {}
    la, lo = ref['latitude'], ref['longitude']; e = 1e-4
    o = np.array(ll2xy(lo, la)); ex = (np.array(ll2xy(lo + e, la)) - o) / (e * 111320 * math.cos(math.radians(la)) * 1.0012); ny = (np.array(ll2xy(lo, la + e)) - o) / (e * 111083)
    A = np.column_stack([ex, ny]); P2 = P[:, :2] @ A.T + o
    S = []
    for k, s in J['shots'].items():
        R = rodr(s['r']); C = -R.T @ np.array(s['t']); S.append((k, R, C, C[:2] @ A.T + o, s['c']))
    C2 = np.array([s[3] for s in S]); lonlat = np.array([[c['ll'][0], c['ll'][1]] for c in cams]); cx = np.column_stack(ll2xy(lonlat[:, 0], lonlat[:, 1])) if len(cams) else np.zeros((0, 2))
    # a cada foto, su disparo: la cámara más próxima con el mismo giro
    d = np.linalg.norm(C2[:, None] - cx[None], axis=2); rot = np.array([[np.linalg.norm(s[1] - rodr(c['r'])) for c in cams] for s in S]); cost = d + 3 * rot; out = {}
    pairs = []; used = set()
    for i, j in sorted(np.ndindex(cost.shape), key=lambda q: cost[q]):
        if cost[i, j] > 4: break
        if i in used or ('c', j) in used: continue
        used |= {i, ('c', j)}; pairs.append((i, j))
    if not pairs: return {}
    m = 45; x0, y0 = C2.min(0) - m - 12; x1, y1 = C2.max(0) + m + 12
    if x1 - x0 > 1500 or y1 - y0 > 1500: return {}
    D = field(x0, y0, x1, y1); org = (x0, y0); rs = np.random.RandomState(1)
    from scipy.spatial import cKDTree
    tr = cKDTree(P2); G = {}
    def wallpts(c, zc, rad, n):
        i = np.array(tr.query_ball_point(c, rad)); 
        if len(i) < 60: return None
        i = i[(P[i, 2] > zc + .3) & (P[i, 2] < zc + 11)]
        if len(i) < 60: return None
        # igualar densidad: un punto por celda de 25 cm en planta
        _, u = np.unique((P2[i] / .25).astype(int), axis=0, return_index=True); cnt = i[u]; return P2[cnt[rs.permutation(len(cnt))[:n]]]
    # ajuste común del grupo
    al = [w for i, _ in pairs if (w := wallpts(S[i][3], S[i][2][2], 35, 400)) is not None]
    if not al: return {}
    al = np.unique(np.concatenate(al), axis=0); al = al[rs.permutation(len(al))[:2500]]; c0 = C2.mean(0)
    g = fit(al, c0, D, org, [(9, 1.5, .06, .02, 0, 1, 1.6), (1.5, .5, .02, .01, .02, .02, .8), (.4, .2, .01, .005, .01, .01, .45)], (0, 0, 0, 1.))
    for i, j in pairs:
        k, R, C, c, cam = S[i]; w = wallpts(c, C[2], 28, 1200)
        if w is None: continue
        a, s = g[2], g[3]; q = c - c0; init = (c0[0] + g[0] + s * (q[0] * math.cos(a) - q[1] * math.sin(a)) - c[0], c0[1] + g[1] + s * (q[0] * math.sin(a) + q[1] * math.cos(a)) - c[1], a, s)
        r = fit(w, c, D, org, [(2.4, .8, .02, .02, 0, 1, 1.), (.6, .3, .02, .01, .01, .01, .6), (.2, .1, .006, .003, .006, .006, .35)], init)
        # suelo bajo la cámara
        n = np.array(tr.query_ball_point(c, 9)); zz = P[n, 2] - C[2] if len(n) else np.zeros(0); zz = zz[(zz < -.9) & (zz > -4)]
        hc = float(-np.median(zz[zz < np.percentile(zz, 60)])) if len(zz) > 25 else None
        ca = r[2]; Rz = np.array([[math.cos(ca), -math.sin(ca), 0], [math.sin(ca), math.cos(ca), 0], [0, 0, 1]]); M = np.eye(3); M[:2, :2] = A / np.sqrt(abs(np.linalg.det(A)))
        out[cams[j]['id']] = dict(C=np.array([c[0] + r[0], c[1] + r[1]]), R=R @ M.T @ Rz.T, h=hc, s=r[3], q=r[4], q0=float(np.exp(-(sample(D, x0, y0, w[:, 0], w[:, 1]) / .35) ** 2).mean()), cam=J['cams'][cam], d=(r[0], r[1], r[2]), sq=cams[j]['sq'], t=cams[j]['t'], pano=cams[j]['pano'])
    return out
if __name__ == '__main__':
    import time; t0 = time.time(); _W = edges(); wf = str(RAW / 'walls.npy'); np.save(wf, _W); M = json.load(open(RAW / 'meta.json')); G = collections.defaultdict(list)
    for i in M:
        if 'sfm_cluster' in i and 'computed_rotation' in i and (i['is_pano'] or 'todo' in sys.argv): G[i['sfm_cluster']['id']].append(dict(id=i['id'], ll=i['computed_geometry']['coordinates'], r=i['computed_rotation'], sq=i['sequence'], t=i['captured_at'], pano=i['is_pano']))
    jobs = [(str(RAW / 'sfm' / f'{k}.npz'), v, wf) for k, v in G.items() if (RAW / 'sfm' / f'{k}.npz').exists()]; jobs.sort(key=lambda j: -len(j[1])); P = {}
    with ProcessPoolExecutor(10) as ex:
        for r in ex.map(cluster, jobs): P.update(r)
    pickle.dump(P, open(RAW / ('poses_todo.pkl' if 'todo' in sys.argv else 'poses.pkl'), 'wb'))
    q = np.array([p['q'] for p in P.values()]); q0 = np.array([p['q0'] for p in P.values()])
    print(f'{time.time()-t0:.0f}s fotos', len(P), 'de', sum(len(j[1]) for j in jobs), '| encaje antes', np.percentile(q0, [10, 50, 90]).round(2), 'después', np.percentile(q, [10, 50, 90]).round(2), '| altura cámara', np.nanpercentile([p['h'] or np.nan for p in P.values()], [10, 50, 90]).round(2), '| desplaz.', np.percentile([math.hypot(*p['d'][:2]) for p in P.values()], [10, 50, 90]).round(2))
