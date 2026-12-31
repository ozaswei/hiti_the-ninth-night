#!/usr/bin/env bash
# Run from this directory with Bash, g++ and FFmpeg on Linux.
set -euo pipefail
out=${1:-out}
mkdir -p "$out/film"
g++ -O1 -std=c++17 audit.cpp -o "$out/audit"
"$out/audit"
g++ -O2 -std=c++17 -march=native -ffast-math -fopenmp nayan.cpp -o "$out/nayan"
OMP_NUM_THREADS=${OMP_NUM_THREADS:-8} "$out/nayan" 0 1500 0 1200 50 "$out/film"
ffmpeg -loglevel error -framerate 50 -i "$out/film/%04d.ppm" -frames:v 1200 \
  -vf "scale=1296:1080:flags=lanczos,format=yuv420p" -c:v libx264 -threads 7 -preset fast -crf 15 \
  -movflags +faststart -an "$out/Nayan-Motion.mp4"
bash gif.sh "$out"
