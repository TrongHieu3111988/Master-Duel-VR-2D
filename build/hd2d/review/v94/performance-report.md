# V9.4 frame pacing

Chrome Headless Shell 159 ran Camera B at 01:45 for approximately 5.4 seconds per reading, after the benchmark recorder finished. V9.4 used ANGLE/Vulkan SwiftShader software WebGL2. The V9.3 comparison ran its Canvas 2D environment in the same browser at the same camera and timecode.

| Renderer | Output | Mean rAF FPS | Median interval | P95 interval | Max GL draw calls | Last sampled triangles |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| V9.4 WebGL2, High | 1920 × 1080 | 8.30 | 16.7 ms | 316.7 ms | 12 | 5,506 |
| V9.4 WebGL2, Low | 1280 × 720 | 13.85 | 66.7 ms | 166.6 ms | 11 | 5,110 |
| V9.3 Canvas 2D | 1920 × 1080 | 59.45 | 16.7 ms | 16.8 ms | — | — |

rAF intervals report main rendering cadence. They include compositor and software rendering stalls. Median measured JavaScript/WebGL submission time for highway rendering was 1.8 ms in High and 2.1 ms in Low. It excludes GPU execution. Frame capture samples advance in 1/24-second timeline increments and do not measure real-time playback performance.

Three WebGL textures were resident per run. The facade atlas and two sign maps occupy approximately 6.7 MiB in RGBA8 with full mip chains, excluding driver overhead. The four optional decoded upper-body atlas surfaces account for approximately 52.1 MiB of source RGBA pixels before compositor copies. This estimates asset dimensions, not measured browser residency.

The renderer uses instanced facades and a single WebGL highway pass. Quality scales the framebuffer and the visible building range. The wetness shader and facade sampling add per-fragment cost. The alpha composite retains shared-stage 2D artwork, with additional cost from transparency and UI. No GPU timing queries or physical GPU measurements were available.

The software runs do not reach 60 FPS at 1080p or 30 FPS at 720p. The Galaxy S22 Ultra and iPad Pro 2018 checks used desktop Chromium viewport simulations. Frame pacing and thermal behavior on physical Android, iPadOS and desktop GPUs remain open.

[Raw performance results](performance.json)
