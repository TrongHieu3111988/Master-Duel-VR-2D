# Master Duel VR V9.4 work state

The active milestone is the two-camera hybrid QA build and owner visual review. The previous durable deployment and recoverable known-good source are Site version 9 and `6c57ea9952b73d52c3f2f263975d68df3e522db0`. The source implementation for V9.3 was originally `7ffda37`.

The interrupted workspace had local commits `636f0d9`, `0770358`, `857ef85` and `97e2ae1` and early recorder output. Its scratch checkout was reclaimed. Source was reapplied from the recorded implementation, the Neo-Tokyo texture atlas was recovered, and the recorder was restarted. Restored subsystems are recoverable on `feature/hd2d-v9-4-hybrid` beginning at `6d9fa4a`, `9bde5a4` and `a16dcff`. The production source main branch receives the exact QA bundle commit. The original V9.3 representation remains accessible through prior deployment and Git history.

## Verification

- Original two Golden Reference images are in `build/hd2d/assets/v91/reference-{first,second}.webp`.
- V9.3 reference captures are in `build/hd2d/review/v93/`. Matching-frame browser output was recaptured at the same scripted times for the comparisons.
- V9.4 runtime entry is `build/hd2d/golden.html`. The operator chooses two angles and benchmark windows without changing duel events.
- `scripts/calibrate-v94-holograms.py` records geometry and asset provenance. `scripts/build-v94-acting.py` regenerates the four directional atlases.
- `scripts/qa-v94.cjs` checks UI, projection, formation and continuity. Use `--performance` for an isolated frame pacing run.
- `scripts/capture-v94.cjs` records the visual benchmarks. The baseline capture takes `MDVR_CAPTURE_BASELINE=1` and the Site v9 tree in `MDVR_V93_BUILD`.
- Deployment evidence and status are in `build/hd2d/review/v94/`. The full episode is available through its preserved V9.1 entry. Wait for owner visual approval before applying the hybrid architecture to all 126 shots.

The pre-V9.4 checkpoint is persisted on `checkpoint/mdvr-v93-site9`. The V9.4 implementation, protected-zone screenshots and initial comparison record were pushed through `2080715` before formal packaging. The release package includes hosted-size copies of some V9.2/V9.3 review clips. Original encodes are recoverable at `6c57ea9`.
