#!/bin/sh
# Regenera la ciudad y las fachadas con fotos, en orden y a baja prioridad
cd "$(dirname "$0")" && P=.venv/Scripts/python.exe
$P -X utf8 build_city.py | tail -6 && $P -X utf8 build_props.py | tail -3 && $P -X utf8 build_facades.py --vista
