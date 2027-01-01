#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
work=$(mktemp -d)
echo "$work"
dest=../../docs/research/infinite-evolution/star-thief
node feature.cjs
for ln in EN FR; do
 node cut.cjs "$ln" "$work" | ffmpeg -v error -y -f rawvideo -pix_fmt rgba -s 1080x1920 -framerate 30 -i pipe: -vf "scale=1080:1920:flags=lanczos:out_color_matrix=bt709,format=yuv420p" -c:v libx264 -threads 4 -profile:v high -level:v 4.1 -crf 18 -preset veryfast -maxrate 3050k -bufsize 4600k -g 60 -color_primaries bt709 -color_trc bt709 -colorspace bt709 -an "$work/$ln.mp4"
 if [ "$ln" = EN ];then python3 mix.py "$work";else cmp "$work/timing-EN.json" "$work/timing-FR.json";fi
 title='GAME Ω VIII · Star Thief'
 if [ "$ln" = FR ];then title='GAME Ω VIII · Voleur d’étoiles';fi
 ffmpeg -v error -y -i "$work/$ln.mp4" -f f32le -ar 48000 -ac 2 -i "$work/mix.raw" -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 160k -metadata title="$title" -metadata artist="GAME Ω Arcade" -metadata comment='3571251 · 5–9 → 8–7' -movflags +faststart "$dest/$ln.mp4"
 ffmpeg -xerror -v error -i "$dest/$ln.mp4" -f null -
 ls -lh "$dest/$ln.mp4"
done
