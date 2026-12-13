> See V2.md for the current build, format and test instructions. The following V1 guide is retained for recovery.

# Meridian Circuit • Full 3D development branch

This unofficial browser card game uses a self-contained local format. Its rules and card IDs are specific to this build. It offers no Konami account, ranked format, official artwork or network PvP. Do not upload the owner package to a public host.

## Play the owner package

Extract the archive. From the directory containing package.json run the command below with Node 22 or newer. This version includes the browser dependencies and private rider assets.

```sh
npm run dev
```

Open [localhost on port 5173](http://localhost:5173). An alternative is `python -m http.server 8080 --directory dist --bind 127.0.0.1`, then [open port 8080](http://localhost:8080). Serve over HTTP because the ES modules and GLBs load through the browser. On mobile, use the private HTTPS development deployment and rotate to landscape.

## Run the public source

Use the full3d directory on the feature/full-3d-meridian branch. The surrounding repository preserves the earlier source. No files from the earlier runtime are needed.

```sh
cd full3d
npm install --omit=optional
npm run restore
npm test
npm run dev
```

Restore copies Three.js 0.180.0, GLTFLoader, BufferGeometryUtils, Rajdhani, Orbitron and the corresponding licenses. The public build uses procedural helmeted riders and skips the private portrait cut-ins. For visual parity, the project owner can copy the private dist/models directory and dist/art/{Yukira-front.png,Agoni-front.png,title.jpg} into the equivalent local paths. Keep these files out of public Git. Leave the original notices with their corresponding assets.

## First duel

1. Choose Play Duel and Training. Select Meridian • Synchro for the first seat. Choose Highway Synchro as the opponent for a basic match. Try Relay • Fusion or Lunar • Ritual to learn the other procedures.
2. Starting grid is optional. Use W and S to accelerate and brake, A and D to steer or use the touch pedals. In Race for initiative the winner chooses turn order. Skipping uses a coin toss. Free ride loops the bay course.
3. Tap a highlighted hand card or choose Actions to see the legal moves. Select materials, targets and a destination from the action list. Use Field to read occupied slots, linked slots, piles, the Extra Deck and attached materials.
4. Chain On presents optional responses. Auto skips your own links. Off passes optional windows. Pass Response allows the rest of a Chain to resolve. Use Battle Phase and Actions to choose an attack after turn one. End phase advances when all outstanding choices have resolved.
5. Toggle Cam A/B or let the view follow the turn. Adjust cinematic speed and audio under Settings. Skip only clears the local presentation queue. Press Escape to close a panel or skip an animation. In Training, Auto play lets the assistant choose moves until Take over.
6. Local 2P shares a device. Hand it over before revealing the next hand. The privacy screen protects against casual viewing only. Deck Builder saves validated decks to this browser. Export JSON for portability. Import a file and use Save & use. YDK and online play are unavailable.

## Engine and verification

- dist/core contains the seeded state machine, local data, action scoring and presentation adapter. A duel is reconstructed from its initial deck lists, seed and accepted choices. Normal play generates a fresh seed. Both seats use the same versioned submission checks.
- dist/world implements the spline road, Three.js scene, bike rigs, shader effects, monster formation and HUD. WebGL2 is preferred. The triangle rasterizer is a slow compatibility path. If the scene fails, the tactical view keeps card decisions available.
- dist/app.mjs manages input, privacy, mode selection and timing. dist/decks.mjs manages collection and deck editing. dist/sound.mjs synthesizes cues after user input.
- npm test runs the baseline, 300 seeded legal matches and additional checks. qa/regression.json records reproducible scenarios and event counts. Run node qa/card-report.mjs after testing to refresh the coverage table.
- For optional offline frame captures use the owner package, install the optional dependencies with npm install on a supported Linux host with ANGLE and OpenGL ES 3, run npm test and then npm run capture. The command node qa/capture.mjs --match 128 renders a complete autonomous match. The --film option captures different effects from multiple matches. Encode numbered JPEGs at 12 fps. These modes exercise the scene and canvas HUD without the browser DOM or audio. Temporary frames go under evidence. The phone layout fixture in qa/mobile-qa.html can be copied to dist temporarily for local testing.
- The local profile supports a limited set of timing windows, summons, card effects and win conditions. Review COMPATIBILITY.md and qa/card-report.csv before expanding it. Revisit link geometry, simultaneous effects and handling of new summon procedures as the pool grows.
