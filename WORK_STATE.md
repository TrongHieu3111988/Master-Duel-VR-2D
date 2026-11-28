# Master Duel VR V9.5 work state

The active milestone is the two-camera V9.5 QA build. The full Episode 01 is served by its preserved archive entry pending owner review of these benchmarks.

- Site 10 / pre-V9.5: `9419a6f5deaecb88bcd6aac0d4313bc8856ea318`, retained at `checkpoint/mdvr-v94-site10`.
- `f43ad58` introduced the registered anatomical-left presentation rigs and frameless Cut-In.
- `2c725f0` recovers the Battlefield Workshop and verified Camera B combo cues from the interrupted session.
- `19638f0` saves the refined shared formation and publishes reproducible runtime measurement and capture scripts in source.
- The source for this submission is on `feature/hd2d-v9-5-cinematic`. The package for Sites is built from the exact release commit.
- The Golden Reference concept files are `build/hd2d/assets/v91/reference-{first,second}.webp`.
- The review index, 12 clips, annotations, numerical visibility, and performance measurements are in `build/hd2d/review/v95/`.
- V9.4 clips use smaller review encodes in V9.5. Original encodes remain recoverable from Site 10 and its Git checkpoint.

Run `node scripts/qa-v95.cjs` with `MDVR_CHROMIUM_BIN` set to the restored Chromium. Use `--performance` for the independent SwiftShader profile. Run `node scripts/capture-v95.cjs F,G` for matching Battlefield Workshop exports. The workshop is a separate fixture. The scenario never inserts six simultaneous monsters into the canonical timeline.
