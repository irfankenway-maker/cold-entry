#!/bin/sh
# Compresses the pictures of people and guns, one file each. tools/people_textures.sh BASISU WORK_DIR PUBLIC_DIR [JOBS]
B=$1; W=$2; O=$3/tex; J=${4:-4}; mkdir -p $O
for f in $W/people/*.col.png $W/people/*.nor.png $W/gun/*.col.png $W/gun/*.nor.png; do
  n=$(basename $f .png); case $n in *.col) X="-mip_srgb"; Q=190;; *) X="-linear -mip_linear"; Q=170;; esac; case $n in carbine.col|smg.col|shotgun.col|pistol.col) Q=230;; carbine*|smg*|shotgun*|pistol*) Q=215;; esac
  echo "$B -file $f -etc1s -ktx2 -mipmap $X -mip_fast -q $Q -comp_level 1 -no_multithreading -output_file $O/$n.ktx2 > $W/$n.log 2>&1"
done | xargs -P $J -I{} sh -c "{}"
ls -l $O | awk '{s+=$5; print $5, $9} END {print s/1e6, "MB"}'
