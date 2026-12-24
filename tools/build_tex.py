# Texturas PBR CC0 de Poly Haven -> 1024px, normalizadas en color para poder teñirlas en el shader
import urllib.request,json,os,io,sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image
OUT=os.path.join(os.path.dirname(__file__),'..','web','tex');os.makedirs(OUT,exist_ok=True)
H={'User-Agent':'city-map-builder/1.0'}
# capa: (asset, saturacion conservada)
L=[('medieval_blocks_03',.35),('painted_plaster_wall',.5),('clay_roof_tiles_02',.8),('asphalt_04',.2),('asphalt_02',.3),
('rectangular_paving',.3),('cobblestone_square',.45),('floor_pavement',.3),('leafy_grass',.8),('forest_leaves_03',.8),('gravel_floor_02',.5),
('oak_wood_planks',.9),('dark_wooden_planks',.6),('marble_01',.6),('stone_wall_04',.4),('bark_brown_02',.7),('brick_wall_001',.9),('large_floor_tiles_02',.3),('grey_roof_tiles',.4),('concrete_pavement',.3)]
def get(u):return urllib.request.urlopen(urllib.request.Request(u,headers=H),timeout=40).read()
def one(a):
    i,(n,s)=a
    if os.path.exists(f'{OUT}/n{i}.jpg'):return n
    f=json.loads(get(f'https://api.polyhaven.com/files/{n}'))
    def im(keys):
        for k in keys:
            if k in f:return Image.open(io.BytesIO(get(f[k]['1k']['jpg']['url']))).convert('RGB').resize((1024,1024))
    c=np.asarray(im(['Diffuse','diffuse','Color']),dtype=np.float32)/255;c=c**2.2
    l=c.mean(2,keepdims=True);c=l+(c-l)*s
    c=c/c.mean((0,1))*.3;c=np.clip(c,0,1)**(1/2.2)
    Image.fromarray((c*255).astype('uint8')).save(f'{OUT}/c{i}.jpg',quality=88)
    nn=np.asarray(im(['nor_gl'])).copy();r=im(['Rough','rough'])
    nn[...,2]=np.asarray(r)[...,0] if r else 200
    Image.fromarray(nn).save(f'{OUT}/n{i}.jpg',quality=90,subsampling=0);return n
if __name__=='__main__':
    with ThreadPoolExecutor(6) as p:print(list(p.map(one,enumerate(L))))
