# Descarga los negocios de Overture Maps (datos abiertos: Meta, Microsoft, Foursquare…; CDLA-Permissive 2.0 / Apache 2.0 / CC0) en el recuadro de la ciudad
import duckdb,os,sys,urllib.request,re
os.chdir(os.path.dirname(os.path.abspath(__file__)));os.makedirs('raw/overture',exist_ok=True)
x=urllib.request.urlopen('https://overturemaps-us-west-2.s3.amazonaws.com/?list-type=2&prefix=release/&delimiter=/',timeout=30).read().decode()
v=sorted(re.findall(r'<Prefix>release/([\d.-]+)/',x))[-1]
c=duckdb.connect();c.execute("install httpfs;load httpfs;set s3_region='us-west-2';set threads=16;set memory_limit='3GB'")
s=f"read_parquet('s3://overturemaps-us-west-2/release/{v}/theme=places/type=place/*',hive_partitioning=1)"
if '--esquema' in sys.argv:print(c.execute('describe select * from '+s).fetchall())
c.execute(f"copy (select * from {s} where bbox.xmin between -8.585 and -8.485 and bbox.ymin between 42.852 and 42.908) to 'raw/overture/places.parquet'")
print(v,c.execute("select count(*) from 'raw/overture/places.parquet'").fetchone()[0],'negocios')
