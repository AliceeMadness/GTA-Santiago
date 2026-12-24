import time;t=time.time()
from common import *
print(H.shape,H.min(),H.max(),time.time()-t);print('obradoiro',hz(-90,-10),'quintana',hz(65,-20),'praterias',hz(15,-65),'azab',hz(10,60))
from concurrent.futures import ProcessPoolExecutor
if __name__=='__main__':
    with ProcessPoolExecutor(3) as p:
        a=p.submit(areas);c=p.submit(cat);o=p.submit(ortho)
        print(len(a.result()),time.time()-t);print(len(c.result()[0]),len(c.result()[1]),time.time()-t);print(o.result().shape,time.time()-t)
