#!/bin/sh
# Compresses gun pictures for the graphics card. tools/guns.sh BASISU GUN_DIR PUBLIC_DIR name...
B=$1; W=$2; O=$3/tex; shift 3
for k in "$@"; do for e in col nor; do
  [ $e = col ] && X="-mip_srgb -q 170" || X="-linear -mip_linear -q 140"
  $B -file $W/$k.$e.png -etc1s -ktx2 -mipmap $X -mip_fast -comp_level 1 -output_file $O/$k.$e.ktx2 > /dev/null 2>&1 & done; wait; ls -l $O/$k.col.ktx2 $O/$k.nor.ktx2 | awk '{print $5, $9}'
done
