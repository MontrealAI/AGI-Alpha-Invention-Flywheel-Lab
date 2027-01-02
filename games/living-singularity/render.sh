#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
work=$(mktemp -d)
echo "$work"
dest=../../docs/research/infinite-evolution/living-singularity
node feature.cjs
python3 codes.py "$work"
for ln in EN FR; do
 node --expose-gc film.cjs "$ln" "$work" | ffmpeg -v error -y -f rawvideo -pix_fmt rgba -s 1080x1920 -framerate 30 -i pipe: -vf "scale=1080:1920:flags=lanczos:out_color_matrix=bt709,format=yuv420p" -c:v libx264 -threads 4 -profile:v high -level:v 4.1 -crf 16 -preset veryfast -maxrate 5800k -bufsize 7600k -g 60 -color_primaries bt709 -color_trc bt709 -colorspace bt709 -an "$work/$ln.mp4"
 if [ "$ln" = EN ];then python3 mix.py "$work";else cmp "$work/EN.json" "$work/FR.json";fi
 title='GAME Ω X · The Living Singularity'
 if [ "$ln" = FR ];then title='GAME Ω X · La singularité vivante';fi
 url="https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/infinite-evolution/living-singularity/index.html?lang=${ln,,}&film=1"
 ffmpeg -v error -y -i "$work/$ln.mp4" -f f32le -ar 48000 -ac 2 -i "$work/mix.raw" -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 192k -metadata title="$title" -metadata artist="GAME Ω Arcade" -metadata comment="$url" -metadata description="$url" -movflags +faststart "$work/Living-Singularity-$ln.mp4"
 ffmpeg -v error -y -i "$work/Living-Singularity-$ln.mp4" -c:v libx264 -threads 5 -crf 19 -preset fast -maxrate 2600k -bufsize 3550k -profile:v high -level:v 4.1 -g 60 -c:a copy -movflags +faststart "$dest/$ln.mp4"
 for dst in "$work/Living-Singularity-$ln.mp4" "$dest/$ln.mp4";do
  ffmpeg -xerror -v error -i "$dst" -f null -
  ls -lh "$dst"
 done
done
