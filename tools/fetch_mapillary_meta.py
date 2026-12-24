"""Metadatos completos (posición y giro calculados, nube de puntos) de las fotos del centro.
-> tools/raw/mapillary/meta.json"""
import json, pathlib, urllib.request, urllib.error, time
from concurrent.futures import ThreadPoolExecutor
T = pathlib.Path(__file__).resolve().parent
TOK = (T / 'mapillary_token.txt').read_text().strip()
F = 'id,captured_at,is_pano,width,height,camera_type,camera_parameters,exif_orientation,altitude,computed_altitude,computed_geometry,computed_rotation,geometry,merge_cc,sfm_cluster,sequence,quality_score,atomic_scale,creator'
W, S, E, N = -8.562, 42.868, -8.530, 42.889
D = .002
def get(b, d=0):
    u = f'https://graph.mapillary.com/images?fields={F}&bbox={b[0]:.6f},{b[1]:.6f},{b[2]:.6f},{b[3]:.6f}&limit=2000'
    for k in range(4):
        try:
            r = json.load(urllib.request.urlopen(urllib.request.Request(u, headers={'Authorization': 'OAuth ' + TOK, 'User-Agent': 'city-map-builder/1.0'}), timeout=60))['data']; break
        except Exception as e: err = e; time.sleep(1 + k)
    else: r = None
    if (r is None or len(r) >= 1900) and d < 3:
        x, y = (b[0] + b[2]) / 2, (b[1] + b[3]) / 2
        return [i for q in ((b[0], b[1], x, y), (x, b[1], b[2], y), (b[0], y, x, b[3]), (x, y, b[2], b[3])) for i in get(q, d + 1)]
    if r is None: print('fallo', b, err)
    return r or []
bs = [(W + i * D, S + j * D, W + (i + 1) * D, S + (j + 1) * D) for i in range(round((E - W) / D)) for j in range(round((N - S) / D + .4))]
im = {}
with ThreadPoolExecutor(8) as ex:
    for l in ex.map(get, bs):
        for i in l: im[i['id']] = i
im = list(im.values()); (T / 'raw/mapillary/meta.json').write_text(json.dumps(im))
print(len(im), 'con pose', sum('computed_rotation' in i for i in im), 'con nube', sum('sfm_cluster' in i for i in im), 'nubes', len({i['sfm_cluster']['id'] for i in im if 'sfm_cluster' in i}))
