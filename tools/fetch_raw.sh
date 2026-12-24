#!/usr/bin/env bash
# Descarga los datos abiertos en bruto (OSM, Catastro, MDT) a tools/raw
set -e; cd "$(dirname "$0")"; mkdir -p raw; cd raw; UA="city-map-builder/1.0"
cat > q.txt <<'Q'
[out:json][timeout:170][bbox:42.852,-8.585,42.908,-8.485];
(way[building];relation[building];way["building:part"];relation["building:part"];way[highway];way[railway];way[waterway];way[natural];relation[natural];way[landuse];relation[landuse];way[leisure];relation[leisure];way[amenity];relation[amenity];way[barrier];way[man_made];way[place=square];way[historic];node[natural=tree];node[amenity];node[shop];node[tourism];node[historic];node[highway~"crossing|traffic_signals|bus_stop|street_lamp"];node[place];node[entrance];node[artwork_type];);
out body;>;out skel qt;
Q
curl -s -A "$UA" --data-urlencode "data@q.txt" https://overpass-api.de/api/interpreter -o osm.json
curl -s -A "$UA" "https://www.catastro.hacienda.gob.es/INSPIRE/Buildings/15/15079-SANTIAGO%20DE%20COMPOSTELA/A.ES.SDGC.BU.15079.zip" -o bu.zip
curl -s -A "$UA" "https://servicios.idee.es/wcs-inspire/mdt?SERVICE=WCS&VERSION=2.0.1&REQUEST=GetCoverage&COVERAGEID=Elevacion4258_5&SUBSET=Lat(42.850,42.910)&SUBSET=Long(-8.588,-8.482)&FORMAT=image/tiff" -o mdt.tif
