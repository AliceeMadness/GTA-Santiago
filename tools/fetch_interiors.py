"""Fotos de referencia de interiores (Wikimedia Commons, licencias libres) -> raw/interiores/lista.json
uso: fetch_interiors.py lista "Categoría" ...   |   fetch_interiors.py baja "Archivo.jpg" ..."""
import urllib.request, urllib.parse, urllib.error, json, time, sys, re, pathlib
R = pathlib.Path(__file__).resolve().parent / 'raw/interiores'; J = R / 'lista.json'; L = json.loads(J.read_text('utf8')) if J.exists() else {}; UA = {'User-Agent': 'city-map-builder/1.0'}
def get(u):
    for t in range(3):
        try: return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=25).read()
        except urllib.error.HTTPError as e:
            if e.code != 429 or t == 2: raise
            time.sleep(min(40, int(e.headers.get('Retry-After') or 15) + 1))
def lista(c):
    d = json.loads(get('https://commons.wikimedia.org/w/api.php?' + urllib.parse.urlencode(dict(action='query', format='json', generator='categorymembers', gcmtitle='Category:' + c, gcmtype='file|subcat', gcmlimit=150, prop='imageinfo', iiprop='url|size|extmetadata', iiurlwidth=960, iiextmetadatafilter='LicenseShortName|Artist'))))
    print('##', c)
    for p in d.get('query', {}).get('pages', {}).values():
        if p['ns'] == 14: print('  SUB', p['title'][9:]); continue
        i = p['imageinfo'][0]; m = i.get('extmetadata', {}); t = p['title'][5:]
        if not re.search(r'\.(jpe?g|png)$', t, re.I): continue
        L[t] = dict(u=i.get('thumburl', i['url']), w=i['width'], h=i['height'], lic=m.get('LicenseShortName', {}).get('value'), au=re.sub('<[^>]+>', '', m.get('Artist', {}).get('value', '')).strip()[:80], pag=i['descriptionurl'], cat=c); print('  ', t[:95], i['width'], 'x', i['height'], L[t]['lic'])
def baja(t):
    f = R / re.sub(r'[^\w.-]+', '_', t); 
    if not f.exists(): f.write_bytes(get(L[t]['u'])); time.sleep(.8)
    print(f.name)
def grande(t):
    f = R / ('G_' + re.sub(r'[^\w.-]+', '_', t))
    if not f.exists(): f.write_bytes(get(L[t]['u'].replace('/960px-', '/1920px-'))); time.sleep(1)
    print(f.name, f.stat().st_size >> 10, 'KB')
if __name__ == '__main__':
    R.mkdir(parents=True, exist_ok=True)
    for a in sys.argv[2:]:
        try: globals()[sys.argv[1]](a)
        except Exception as e: print('fallo', a, repr(e)[:150])
        if sys.argv[1] == 'lista': J.write_text(json.dumps(L, ensure_ascii=False, indent=0), 'utf8'); time.sleep(1.5)
