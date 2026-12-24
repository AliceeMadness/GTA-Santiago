"""Nubes de puntos (reconstrucción OpenSfM) de las fotos elegidas -> tools/raw/mapillary/sfm/<id>.npz
uso: fetch_mapillary_sfm.py [pano|todo]"""
import json, pathlib, sys, zlib, urllib.request, time, io
import numpy as np
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
T = pathlib.Path(__file__).resolve().parent; O = T / 'raw/mapillary/sfm'; O.mkdir(exist_ok=True)
m = json.load(open(T / 'raw/mapillary/meta.json')); C = {}
for i in m:
    if i.get('sfm_cluster', {}).get('url') and (i['is_pano'] or 'todo' in sys.argv): C[i['sfm_cluster']['id']] = i['sfm_cluster']['url']
def go(kv):
    k, u = kv; p = O / f'{k}.npz'
    if p.exists(): return 'ya'
    for n in range(3):
        try:
            b = urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'city-map-builder/1.0'}), timeout=60).read()
            if len(b) > 60_000_000: return 'grande'
            r = json.loads(zlib.decompressobj().decompress(b, 600_000_000)); R = r if isinstance(r, list) else [r]
            break
        except Exception as e: err = type(e).__name__; time.sleep(1)
    else: return err
    ref = R[0].get('reference_lla') or R[0].get('reference') or {}
    P = np.array([q['coordinates'] for x in R for q in x['points'].values()], np.float32).reshape(-1, 3)
    H = {s: dict(r=v['rotation'], t=v['translation'], c=v['camera']) for x in R for s, v in x['shots'].items()}
    J = dict(ref=ref, shots=H, cams={a: b for x in R for a, b in x['cameras'].items()})
    np.savez_compressed(p, P=P, J=np.array(json.dumps(J))); return 'ok'
with ThreadPoolExecutor(20) as ex: print(len(C), Counter(ex.map(go, C.items())))
