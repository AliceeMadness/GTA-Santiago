#!/usr/bin/env bash
# Descarga cuerpos, pieles, pelo y ropa de MakeHuman (CC0) en tools/raw/mh (unos 490 MB)
set -e; cd "$(dirname "$0")"; mkdir -p raw/mh/core raw/mh/packs; cd raw/mh
B=https://raw.githubusercontent.com/makehumancommunity/makehuman/master; P=https://files.makehumancommunity.org/asset_packs
g(){ [ -s "$2" ] || curl -sfL -o "$2" "$1"; }
g $B/LICENSE.ASSETS.md LICENSE.ASSETS.md; D=$B/makehuman/data; M=targets/macrodetails
for f in 3dobjs/base.obj rigs/default.mhskel rigs/default_weights.mhw eyes/low-poly/low-poly.mhclo eyes/low-poly/low-poly.obj eyes/materials/brown_eye.png $M/asian-female-young.target $M/african-male-young.target; do g $D/$f core/$(basename $f); done
for s in female male; do for a in young old child; do g $D/$M/caucasian-$s-$a.target core/caucasian-$s-$a.target
 for w in average max min; do n=universal-$s-$a-averagemuscle-${w}weight.target; g $D/$M/$n core/$n; done; done; done
g $P/makehuman_system_assets/makehuman_system_assets_cc0.zip packs/sys.zip
for p in pants01 shirts01 skirts01 dress01 shoes01 hats01; do g $P/$p/${p}_cc0.zip packs/$p.zip; done
for z in packs/*.zip; do n=$(basename $z .zip); [ -d $n ] || unzip -q $z -d $n; done
