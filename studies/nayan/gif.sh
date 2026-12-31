#!/usr/bin/env bash
set -euo pipefail
out=${1:-out}
# Read alternate frames from the 50 Hz render. Generate a global palette to avoid hue flicker.
ffmpeg -loglevel error -framerate 50 -i "$out/film/%04d.ppm" \
  -vf "select='not(mod(n,2))',setpts=N/(25*TB),scale=720:600:flags=lanczos" \
  -r 25 -frames:v 600 -c:v ffv1 -level 3 -pix_fmt bgr0 "$out/sample.mkv"
ffmpeg -loglevel error -i "$out/sample.mkv" -vf 'palettegen=stats_mode=diff:reserve_transparent=1' -frames:v 1 -threads 1 "$out/palette.png"
ffmpeg -loglevel error -i "$out/sample.mkv" -i "$out/palette.png" \
  -filter_complex 'paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle' \
  -loop 0 "$out/Nayan-Motion.gif"
