# V9.4 animation calibration

Each of the four directional bikes keeps its inherited rigid base sprite. Road position, projected width, height and wheel anchor geometry were checked across Ghost Ogre emergence in both locked cameras. No upper-body frame applies a transform to the D-Wheel.

The 32 registered transitions produce 128 intermediate cels. Each intermediate blends landmark positions and samples a single premultiplied RGBA source. Drawing one upper-body cel at a time avoids compositing duplicate hands and faces from different poses. The final cropped textures use the previous source registration frame. Wind and suspension add only a small upper-body drift.

| Check | Observation |
| --- | --- |
| Upper-body alpha bounds at alpha > 58 | Comparing all baked cel extents to the old key poses, maximum extra extent was 7.96 source pixels for Camera A Yukira, 3.96 for Camera B Yukira and 0 for the two Agoni atlases. These measurements are against key-pose outer bounds and do not measure local limb overlap. |
| Motion tracks | Accelerate, brake, left/right bank, prep, activation and recovery for both directions. Yukira adds chant and reaction. Agoni adds talking and reaction. |
| Timing | Upper body, Cut-In, card emergence, timecode and lane travel sample the same playback clock. Forward and backward seek repeat the same presentation state. |
| Visual evidence | D shows the rear-direction transition into the preceding activation, H shows formation spacing and I shows both views of Ghost Ogre. J shows chant, rings, stars, artwork entry, hero motion and field handoff. |

Head and secondary deformation stay artist-guided baked approximations. The prior face and voice cels remain in Cut-Ins. Wrist attachment, fabric, blinking and continuous eye acting need hand-authored final work before the same technique is extended to the full episode.
