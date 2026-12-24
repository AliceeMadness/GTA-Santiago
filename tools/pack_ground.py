"""Junta los 696 trozos de suelo en un solo archivo (web/data/ground.pack) que el juego carga entero al empezar.
Formato: 696 enteros de 32 bits con el tamaño de cada trozo (i*24+j) y, detrás, los trozos comprimidos uno tras otro."""
import os,struct
WEB=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','web','data')
def pack():
    L=[open(f'{WEB}/ground/{i}_{j}.bin.gz','rb').read() for i in range(29) for j in range(24)]
    open(f'{WEB}/ground.pack','wb').write(struct.pack(f'<{len(L)}I',*map(len,L))+b''.join(L));return sum(map(len,L))
if __name__=='__main__':print(pack(),'bytes')
