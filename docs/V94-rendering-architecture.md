# V9.4 rendering decision

The two Golden Reference cameras retain their calibrated eye, basis, principal point, roll and focal length. The road shader, detailed environment geometry, rider wheel anchors and hologram formation consume the same road-relative coordinates and the same timeline-integrated travel distance.

| Layer | Implementation |
| --- | --- |
| Distant skyline | Cropped illustrated plates recovered from V9.2, independently composited behind WebGL |
| Intermediate and near environment | Three.js WebGL2. Continuous sampled ribbons, three marked lanes, guardrails, instanced facade and infrastructure modules, checkpoint gantries and elevated bridges |
| Road shading | World-distance UVs, screen derivatives for markings, colored wet streaks and distance haze |
| Character, D-Wheel, hologram | Transparent Canvas 2D composite using the same projection parameters and road points as WebGL. Mutual world-actor depth sorting |
| Cards and HUD | Existing safe-zone and DOM layouts within the same 16:9 stage |

The near 17 m remain calibrated to the existing rider formation. Beyond the composition volume, the roadway blends into a sampled route with repeated straight, left and right sections, rolling grade and modest banking. The shaders sample meters in the scripted route coordinate system, independent of the placement of tessellation samples. Signs and buildings are placed on route indices. Animated asphalt and roadside geometry derive their opposing screen flow from camera direction.

## Alternatives evaluated

A Canvas-only road retains the V9.3 fallback experience. Its textured strips cannot reproduce the parallax, pass-by and geometric grading of the WebGL renderer. Individual transparent planes inside WebGL could support scenery occlusion, but would complicate sorting the inherited rider work, Cut-Ins, hologram alpha and authored transitions. The hybrid composite retains the existing artwork and safe-zone controls. Environment-to-rider occlusion still relies on the road layout and staging. The sprite layers have no shareable WebGL depth buffer in this milestone.

The 1080p and 720p settings scale the highway framebuffer. The facade atlas uses 1536 × 768 WebP and mipmapping. Projected road reflections are shader approximations from the same route periods as nearby emissives. Effects use authored emissive gradients and material lighting. The prototype has no reflection probes, ray tracing or full-screen bloom pass. Individual light pools are approximate. The skyline plate stays fixed within each locked view. No new camera enters the episode timeline.

## Animation and assets

The four directional atlases bake four in-betweens per transition from landmark registration of eye, shoulders, action wrist and elbow, fixed grip, pelvis and hair or cloth. Each output frame samples one source cel. The rigid 2D motorcycle and ground anchors remain independent. Acceleration, braking and cornering select weighted authored poses. Dialogue and gesture timing retain their ledger-based source. Cut-Ins use the prior voice and acting cels. Certain arm silhouettes, rear-view transitions, face and secondary motion still need animator review.

The runtime scale registry reports measured PNG/WebP alpha bounds at alpha 16, excluded padding, individual provisional dimensions, anchors and SHA-256. Owner and approved art remains unchanged. The named Drive inventory was reviewed in the current visible folder and cross-checked against the existing inventory. JPG illustrations named Junk Meister and Maxx “C” do not supply verified transparent cutouts. Several generic filenames cannot be associated reliably with a CID from the listing. Missing/runtime provisional entries are named in the asset registry.
