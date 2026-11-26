# Master Duel VR — Public source

This repository contains the public source export of the Episode 01 web previs. The V9.5 baseline is on `main`. The optional V9.6.1 layered animation pilot is on `feature/hd2d-v9-6-scenario-pilot`.

Serve the checked-out `build` directory with a local static HTTP server:

```bash
python3 -m http.server 8000 --directory build
```

Open `http://localhost:8000/hd2d/` for Episode 01 and `http://localhost:8000/hd2d/golden.html` for camera calibration. Add `?pilot=layered` on the pilot branch. The public export omits media without verified public redistribution clearance, so matching the original visuals, audio and benchmarks requires an authorized copy of the omitted assets at their original paths. The full media and original Git checkpoints are retained in the project's restricted recovery storage.

Run `node scripts/check-v94-route.mjs` for the route continuity check. See `WORK_STATE.md` and `docs/` for runtime QA and workflow status. Historical commit IDs differ from the restricted recovery repository because the public history omits non-public data.
