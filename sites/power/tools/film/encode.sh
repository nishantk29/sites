#!/bin/sh
# encode.sh <render folder>: joins the one second chunks and writes the shipped films and stills.
set -e
IN=$1; OUT="$(cd "$(dirname "$0")" && pwd)/../../public/how/gas-simple-cycle/film"; mkdir -p "$OUT"
for v in wide tall; do
  ls "$IN"/$v-*.mkv >/dev/null 2>&1 || continue
  ls "$IN"/$v-*.mkv | sed "s/^/file '/;s/$/'/" > "$IN/$v.txt"
  [ $v = wide ] && KB=${WIDE_KB:-1850} || KB=${TALL_KB:-900}
  X="-f concat -safe 0 -i $IN/$v.txt -an -c:v libx264 -preset veryslow -tune film -profile:v high -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -vf scale=out_color_matrix=bt709:out_range=tv,format=yuv420p -g 30 -keyint_min 30 -sc_threshold 0 -b:v ${KB}k -maxrate $((KB * 2))k -bufsize $((KB * 3))k"
  ffmpeg -v error -y $X -pass 1 -passlogfile "$IN/$v" -f null /dev/null
  ffmpeg -v error -y $X -pass 2 -passlogfile "$IN/$v" -movflags +faststart "$OUT/$v.mp4"
  i=1; for t in 2.6 7.4 11.2 14.6 19.4 23.9; do ffmpeg -v error -y -f concat -safe 0 -i "$IN/$v.txt" -vf "select=gte(t\,$t)" -frames:v 1 -q:v 4 "$OUT/$v-$i.jpg"; i=$((i + 1)); done
done
ls -la "$OUT"
