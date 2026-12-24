"""Índice de fotos de Mapillary en Santiago (solo metadatos, sin descargar fotos).
Token en tools/mapillary_token.txt -> tools/raw/mapillary/index.json"""
import json, math, pathlib, datetime, urllib.request, urllib.error, urllib.parse
from concurrent.futures import ThreadPoolExecutor
from collections import Counter
import mapbox_vector_tile as mvt
T = pathlib.Path(__file__).resolve().parent
TOK = (T / 'mapillary_token.txt').read_text().strip()
W, S, E, N = -8.60, 42.845, -8.49, 42.915
Z = 14
def tx(lon): return (lon + 180) / 360 * 2**Z
def ty(lat): return (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * 2**Z
def get(t):
    x, y = t
    r = urllib.request.Request(f'https://tiles.mapillary.com/maps/vtp/mly1_public/2/{Z}/{x}/{y}?access_token=' + urllib.parse.quote(TOK),
        headers={'User-Agent': 'city-map-builder/1.0'})
    try: b = urllib.request.urlopen(r, timeout=40).read()
    except urllib.error.HTTPError as e: return t, e.code, []
    if not b: return t, 200, []
    d = mvt.decode(b, default_options={'y_coord_down': True}).get('image')
    o = []
    for f in (d or {}).get('features', []):
        px, py = f['geometry']['coordinates']; e = d['extent']
        lon = (x + px / e) / 2**Z * 360 - 180
        lat = math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * (y + py / e) / 2**Z))))
        o.append({**f['properties'], 'lon': lon, 'lat': lat})
    return t, 200, o
ts = [(x, y) for x in range(int(tx(W)), int(tx(E)) + 1) for y in range(int(ty(N)), int(ty(S)) + 1)]
im = {}
with ThreadPoolExecutor(4) as ex:
    for t, c, o in ex.map(get, ts):
        if c != 200: print('error', t, c)
        for i in o: im[i['id']] = i
im = list(im.values())
(T / 'raw/mapillary/index.json').write_text(json.dumps(im))
def rep(n, l):
    print(n, len(l), 'fotos | 360:', sum(bool(i.get('is_pano')) for i in l), '| secuencias', len({i.get('sequence_id') for i in l}))
    print('  por año', sorted(Counter(datetime.datetime.fromtimestamp(i['captured_at'] / 1000).year for i in l).items()))
    print('  celdas de 20 m con foto', len({(int(i['lon'] * 81600 / 20), int(i['lat'] * 111200 / 20)) for i in l}))
rep('Ciudad', im)
rep('Casco histórico', [i for i in im if -8.5490 < i['lon'] < -8.5385 and 42.8765 < i['lat'] < 42.8845])
rep('Ensanche', [i for i in im if -8.5520 < i['lon'] < -8.5400 and 42.8700 < i['lat'] < 42.8765])
if im: print(im[0].keys())
