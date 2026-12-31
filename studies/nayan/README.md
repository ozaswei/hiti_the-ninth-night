# Nayan Tamrakar · Character motion study

This is the source of the isolated 24-second character review for HITI. Maru still uses its existing Canvas renderer. No part of the study is loaded by the game.

The mesh is generated in three dimensions for each pose. A two-link limb solver places elbows and knees between the moving shoulder and hip frames and the hand and foot targets. Continuous rings of vertices follow the limbs, including the knee bend, cuffs and palms. The waist wrap, tunic hem and sash respond to the animation. Cloth motion is procedural and has no general collision solver. The hands share one line during the loaded part of the swing.

## Review timeline

| Time in seconds | Action |
| --- | --- |
| 0–2.7 | Lift the copper lamp, inspect it and lower it |
| 2.7–6.7 | Walk, accelerate, jump, land and dash |
| 6.7–10.2 | Draw, guard, cut, reverse and spin |
| 10.2–12.2 | Downward strike, rebound, tumble and recover |
| 12.2–17.4 | Approach, jump, cast, swing, release and land |
| 17.4–24 | Toss the sword, catch, put it away, fold arms and look around |

The spin and rebound here demonstrate movement only. The scene contains no enemies, gameplay unlocks, platform collisions or input controls.

## Reproduce the review

Use a Linux build of GCC with C++17 and OpenMP plus FFmpeg with libx264 and FFV1. Run from this directory. Choose a new output folder for each full run. Allow about 11 GB of temporary space for the image sequence. Lower the worker count with the OMP_NUM_THREADS environment variable if needed.

```sh
bash showreel.sh out
```

For a quick review of a single frame, the first argument is time in seconds and the second is image height in pixels.

```sh
g++ -O2 -std=c++17 -fopenmp nayan.cpp -o nayan
./nayan 1.56 1000 > lamp.ppm
```

To inspect a pose in Blender or a glTF viewer, install NumPy for Python 3 and run the following commands. The GLB contains a static, vertex-colored mesh in metres. Lighting, animation and the stage remain in the renderer. The optional last argument selects the time.

```sh
g++ -O1 -std=c++17 export.cpp -o export
python3 glb.py Nayan-Tamrakar.glb 1.56
```

## Files

- `model.h` defines coordinates, parametric surfaces and materials.
- `motion.h` sets motion curves, joint targets, hand grips and camera travel.
- `cloth.h`, `head.h` and `gear.h` generate Nayan, his garments and equipment.
- `render.h` and `nayan.cpp` rasterize the 3D scene, shadows, lamp light and highlights.
- `audit.cpp` checks limb lengths, loaded rope alignment and key framing margins at 50 Hz.
