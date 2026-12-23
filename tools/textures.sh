#!/bin/sh
# Compresses the texture layers for the graphics card. tools/textures.sh BASISU WORK_DIR PUBLIC_DIR
set -e; B=$1; W=$2; O=$3/tex; mkdir -p $O
for n in small big; do
  for e in col nor; do
    [ $e = col ] && X="-mip_srgb" || X="-linear -mip_linear"; [ $e = col ] && Q=170 || Q=140
    F=$(sed 's/^/-file /' $W/$n.$e.txt | tr '\n' ' ')
    $B $F -etc1s -ktx2 -tex_type 2darray -mipmap $X -mip_fast -q $Q -comp_level 1 -max_endpoints 16128 -max_selectors 16128 -output_file $O/$n.$e.ktx2 > $W/$n.$e.log 2>&1; ls -l $O/$n.$e.ktx2 | awk '{print $5, $9}'
  done
done
