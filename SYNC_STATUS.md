# Master Duel VR source synchronization

This repository imports the reviewed public source export: 31 transformed source-history commits and all six recovered branch names. The source checkpoint is 0098091420806b07f48236f58f82e01de5577010; published hashes differ because media, private configuration and internal session/source identifiers are filtered from the complete history. Exact source/public ref mapping and excluded filenames appear in SYNC_MANIFEST.json.

Main retains the V9.5 source baseline. The V9.6.1 pilot remains on feature/hd2d-v9-6-scenario-pilot. No Site deployment is performed.

The pilot branch contains 169 files, including code, episode data, registries, workflow definitions, QA reports and WORK_STATE.md. It excludes 416 media paths and two private paths; README.md is added. Ten text paths contain redactions. This is a source backup and cannot reproduce the complete visuals/audio without the omitted assets.

The full owner-only offline recovery contains the complete 586-file working snapshot, the original 31-commit/6-branch Git bundle and delivered QA evidence. Original project data and the recovery remote are preserved.

The attempted full-media push was rejected by automatic approval review because the registries mark some media for private review only. No media is included in the published history. LFS objects: 0. Source tags: 0. The largest original historical file was 14,087,299 bytes; no LFS migration is necessary for this source export.

Run python3 -m http.server 8000 --directory build for local source preview. Run node scripts/check-v94-route.mjs for the route continuity check. Missing media prevents full visual/runtime acceptance.
