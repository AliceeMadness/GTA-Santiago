"""Recortes de retablos y pinturas (fotos libres de Wikimedia Commons) -> web/fotos/int/*.jpg y creditos.json"""
import json, re, pathlib
from PIL import Image
T = pathlib.Path(__file__).resolve().parent; R = T / 'raw/interiores'; O = T.parent / 'web/fotos/int'; O.mkdir(parents=True, exist_ok=True); L = json.loads((R / 'lista.json').read_text('utf8'))
C = {  # nombre: (foto, x0, y0, x1, y1 en tanto por uno, lado máximo)
    'pinario': ('Monasterio de San Martín Pinario. Iglesia.jpg', .325, .125, .705, .645, 1024),
    'bonaval': ('Convento de Santo Domingos de Bonaval - Retablo - 01.jpg', .165, .165, .79, .90, 1024),
    'rosario': ('Retablo del Rosario (Santo Domingo de Bonaval).png', .02, .03, .98, .99, 900),
    'orfas': ('Las Huérfanas (Compostela)-1.jpg', .03, .065, .97, .99, 1024),
    'pilar': ('Retablo de la Virgen del Pilar y Santiago.jpg', .0, .10, 1, 1, 800),
    'catalina': ('Retablo de Santa Catalina (San Martín Pinario).jpg', .03, .02, .97, 1, 800),
    'animas': ('Igrexa das Ánimas, Santiago de Compostela.jpg', .345, .36, .63, .755, 900),
    'animas_f': ('Igrexa das Ánimas, Santiago de Compostela.jpg', .125, .067, .825, .405, 1024),
    'animas_i': ('Igrexa das Ánimas, Santiago de Compostela.jpg', .118, .635, .222, .89, 512),
    'animas_d': ('Igrexa das Ánimas, Santiago de Compostela.jpg', .752, .64, .858, .885, 512),
    'bieito': ('Igrexa de San Bieito do Campo 02.jpg', .345, .0, .66, .35, 700),
    'bieito_c': ('Igrexa de San Bieito do Campo 02.jpg', .476, .447, .552, .588, 300),
    'paraninfo': ('Pinturas Facultad de Historia de Santiago 2.jpg', .02, .03, .98, .90, 1024)}
cr = []
for k, (t, x0, y0, x1, y1, m) in C.items():
    n = re.sub(r'[^\w.-]+', '_', t); f = R / ('G_' + n); f = f if f.exists() else R / n; i = Image.open(f).convert('RGB'); w, h = i.size; i = i.crop((int(x0 * w), int(y0 * h), int(x1 * w), int(y1 * h))); i.thumbnail((m, m), 1); i.save(O / f'{k}.jpg', quality=86); print(k, i.size)
    cr.append(dict(f=k, titulo=t, autor=L[t]['au'], lic=L[t]['lic'], url=L[t]['pag']))
(O / 'creditos.json').write_text(json.dumps(cr, ensure_ascii=False, indent=1), 'utf8')
