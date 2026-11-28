# V9.5 frame pacing

Chromium Headless with ANGLE Vulkan and SwiftShader ran Camera B around 01:48 after the capture jobs completed. Each sample has 42 live animation-frame intervals. The encoded benchmark videos use a fixed 18 fps regardless of live throughput.

| Viewport | Scene | Mean FPS | Mean frame interval | P95 |
| --- | --- | ---: | ---: | ---: |
| 1920 × 1080 | Race | 7.50 | 133.33 ms | 516.6 ms |
| 1920 × 1080 | Six-monster Battlefield | 7.30 | 136.90 ms | 400.0 ms |
| 1280 × 720 | Race | 18.39 | 54.36 ms | 183.3 ms |
| 1280 × 720 | Six-monster Battlefield | 12.79 | 78.17 ms | 266.7 ms |

The highway submitted 11–12 draw calls, roughly 5,100–5,650 triangles and three textures. The measured submission time excludes Canvas, software rasterization and presentation. It does not account for the transparent sprite working set. All six sprites and their ownership auras are active. The low tier draws fewer aura segments and uses five wing strips versus nine. The high tier no longer reruns a separate offscreen saturation pass for every strip.

The first measurement overlapped recording jobs and reported 1.22 FPS for the 1080p battlefield. The table shows the later isolated process after the compositing change. Those run conditions prevent attributing the full difference to the filter removal. Physical GPU and mobile frame pacing remain unmeasured.

[Raw results](performance.json)
