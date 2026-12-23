#!/bin/sh
# six stills as one sheet: sheet.sh view spp scale out t1 t2 t3 t4 t5 t6
V=$1; N=$2; K=$3; O=$4; shift 4; T=$(echo "$@" | tr ' ' ','); node "$(dirname "$0")/render.mjs" still $V $T $N "$O-" $K || exit 1
A=""; for t in "$@"; do A="$A -i $O-$t.png"; done
ffmpeg -v error -y $A -filter_complex "[0][1][2][3][4][5]xstack=inputs=6:layout=0_0|w0_0|0_h0|w0_h0|0_h0+h0|w0_h0+h0" $O.png
