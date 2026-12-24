# GTA Santiago

Santiago de Compostela en 3D, en el navegador. De momento es la ciudad con su gente: se pasea, se vuela y se entra en los edificios. Aún no hay misiones ni tráfico.

## Jugar

Doble clic en `jugar.bat` (necesita Python 3 y Chrome o Edge). En otros sistemas: `python servidor.py`.
No abras `web/index.html` directamente: el navegador bloquea la carga de datos.

| Tecla | Acción |
|---|---|
| WASD / flechas, Mayús | andar, correr |
| Ratón | mirar (clic para capturarlo) |
| Espacio | saltar (subir, si vuelas) |
| E | entrar o salir de un edificio |
| F | volar (la rueda cambia la velocidad, Ctrl baja) |
| M | mapa, buscador, viaje rápido, hora, tiempo y calidad |
| T / R / H | avanzar la hora / cambiar el tiempo / ocultar la interfaz |

## La gente

- 21 personajes (peregrinos, estudiantes, turistas, vecinos mayores, oficinistas, niños…) con ropa, pelo y complementos de colores variables.
- Pasean por aceras y rúas, solos o en grupo; se paran, charlan, miran el móvil, hacen fotos, corren. Hay terrazas, bancos, paradas de bus, corros en las plazas y gente sentada en el Obradoiro y la Quintana.
- Cambia con la hora (de madrugada casi nadie), con la zona y con la lluvia (paraguas, terrazas vacías).
- Dentro: camareros y clientes, alumnado en aulas y bibliotecas, fieles, vendedoras del mercado, visitantes en museos y en la catedral.
- Te esquivan, te miran al acercarte y no se pueden atravesar.

## Rendimiento

La calidad se elige en el mapa (M) y cambia también la cantidad de gente (ultra 520, alta 380, media 200, baja 90 como máximo). Si el equipo no llega, baja sola la resolución interna. Si arriba a la izquierda pone «gráfica integrada en uso», asigna la gráfica dedicada al navegador en Windows (Pantalla > Gráficos).

## Qué es real y qué está inventado

- **Real:** pasadizos bajo edificios (Arco de Palacio con sus dos tramos de escalones, Mazarelos…), nombres de los 106 puestos del Mercado de Abastos,
  relieve, planta de los edificios, alturas (número de plantas), calles, plazas, puentes, nombres de calles y negocios, y posición de árboles sueltos, bancos y fuentes.
- **Aproximado:** la posición exacta de parte de los negocios (los de Overture sin portal conocido), el reparto de los puestos del mercado por naves y los soportales de los que no hay foto (los demás se han comprobado a ojo: `tools/soportales.json`).
- **Real, con foto:** las fachadas del centro que Mapillary cubre bien (sobre todo Franco, Vilar, Xelmírez y Praterías). Cada foto se encaja con el plano del Catastro, se endereza y se combina con otras para quitar gente y coches. Donde se ve el cielo sobre la cornisa, también se mide la altura del edificio.
- **Aproximado:** el resto de fachadas se generan según año, material y uso; no copian cada portal. El arbolado de los montes sale de la ortofoto.
- **Modelado a mano:** catedral (fuera y dentro), Raxoi, Hostal, San Xerome, San Martiño Pinario, Abastos, Alameda, Cidade da Cultura.
- **Interiores recreados a partir de fotos libres:** Café Casino, Facultade de Xeografía e Historia (biblioteca y Paraninfo), San Martiño Pinario, San Domingos de Bonaval, Ánimas, San Bieito do Campo, As Orfas, Colexiata de Sar, Pazo de Fonseca, Biblioteca de Galicia, CGAC, Museo do Pobo Galego (con la triple escalera) y los andenes de la estación de tren (se entra por la puerta de Renfe). En las iglesias, los retablos y algunas pinturas son la propia foto. Las medidas son a ojo.
- **Interior aproximado, sin foto libre:** el patio del Hostal dos Reis Católicos.
- **Inventado:** el resto de interiores. Dependen del tipo de local (café, bar, pub, comida rápida, moda, joyería, óptica, lavandería, taller, albergue…) y tienen varios estilos; son verosímiles, pero no reproducen el local real. Cartas, precios y horarios de tren también son inventados, igual que los coches aparcados.

No se usa contenido de Google Maps ni Street View: sus términos prohíben extraerlo o modelar a partir de él. Tampoco las fotos de fachada del Catastro, cuyo servicio no admite procesos automáticos.

## Estructura

- `web/js/`: `main` (bucle y controles), `render` (luz y postproceso), `world` (terreno, edificios, calles), `facade` (shader de fachadas), `landmarks` (monumentos), `lugares` (Santa Susana, Capela do Pilar, Matemáticas y Praza Roxa), `igrexas` (fachadas de las iglesias), `interiors` (interiores base), `salas` (los recreados con foto), `genericos` (los inventados, por tipo de local), `people` (gente: animación, rutas, comportamiento), `nature` (árboles y mobiliario), `ui`, `core` (materiales y constructor de geometría).
- `web/data/`, `web/tex/`: datos generados y texturas.
- `tools/`: generadores. Orden: `fetch_raw.sh`, `fetch_places.py` (negocios de Overture; el directorio del mercado se guarda a mano en `raw/abastos/`), `fetch_ortho.py`, `build_tex.py`, `warm.py`, `build_city.py`, `build_ground.py`, `build_props.py`; fachadas con foto: ver más abajo; para la gente, `fetch_people.sh` y `build_people.py`. Los datos en bruto (`tools/raw/`: OSM, Catastro, MDT) no se suben al repositorio.
- Después de `build_city.py` y de generar los negocios hay que pasar `unir_voladizos.py` (une a cada edificio las franjas de voladizo del Catastro). `build_ground.py` termina llamando a `pack_ground.py`, que junta el suelo en `web/data/ground.pack`; el juego lo carga entero al empezar.
- Hecho a mano mirando fotos: Santa Susana, Capela do Pilar, Matemáticas (oeste; el norte y el sur, aproximados), Praza Roxa, San Miguel dos Agros, San Bieito, San Francisco, San Fructuoso, Salomé, A Compañía, Santa María do Camiño, Ánimas, O Carme y Santa Clara. Sin foto de la fachada, aproximadas: San Fiz, Santo Agostiño, As Orfas y Bonaval. Las demás iglesias solo llevan una portada genérica. Esas fotos (Wikimedia Commons y Mapillary) son solo referencia: no se incluyen en el juego.
- Pruebas, con el servidor en marcha (`python servidor.py --no-abrir`): `tools/test_walk.py` (andar, chocar, entrar), `tools/test_people.py` (comportamiento de la gente), `tools/test_passages.py` (pasadizos y soportales), `tools/test_interiors.py` (entra en una muestra de cada tipo de local), `tools/bench.py` (rendimiento). Con la variable `PUERTO` se elige otro puerto.

### Fachadas con foto

Hace falta un token gratuito de Mapillary en `tools/mapillary_token.txt` (no se sube a git). En orden: `fetch_mapillary_meta.py`, `fetch_mapillary_sfm.py todo`, `register_photos.py` y `register_photos.py todo` (encaje de cámaras), `build_facades.py lista` (baja las fotos), `build_facades.py alturas` y `tubo.sh` (ciudad, negocios y texturas). `build_facades.py` usa 3 procesos a baja prioridad; se cambia con la variable `PROC`. `comparar.py` pone la foto real y el juego lado a lado. Las paredes descartadas a ojo están en `fachadas_no.json`; `build_facades.py --hojas` saca las láminas para revisarlas y `build_facades.py empaqueta` vuelve a empaquetar sin recalcular. Las fotos de interiores se bajan con `fetch_interiors.py` y se recortan con `build_interior_photos.py`. Con `?sinfotos` en la dirección se ven las fachadas generadas.

Coordenadas: metros, origen en la catedral, `x` = este, `z` = sur, `y` = altitud real.

## Créditos

© colaboradores de OpenStreetMap (ODbL) · Overture Maps Foundation (CDLA-Permissive 2.0, Apache 2.0) · Fotos de fachadas: colaboradores de Mapillary, CC-BY-SA 4.0, modificadas (autores en `web/data/fachadas.json.gz`) · Fotos de interiores: Wikimedia Commons, recortadas y corregidas: José Luis Filpo Cabana (CC BY-SA 4.0), Xosema (CC BY-SA 4.0), Enciclopedia1993 (CC BY 4.0), amaianos (CC BY 2.0), Simon Burchell (CC BY-SA 4.0), Jorjum (CC BY-SA 4.0); enlaces en `web/fotos/int/creditos.json` · Dirección General del Catastro · PNOA y MDT, CC-BY 4.0 ign.es · Texturas de Poly Haven (CC0) · Cuerpos y ropa de MakeHuman (CC0) · meshoptimizer (MIT) · Three.js (MIT)
