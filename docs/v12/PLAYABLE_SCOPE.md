# V12 local duel

Standard Duel opens from the private development landing page. Select decks, start a duel, then acknowledge the requested seat. The active camera does not select the seat. For a reproducible practice deal, add `&test-seed=112` to the Standard Duel route and use the default decks. Yukira can summon Tune Warrior and set Compulsory Evacuation Device on turn 1. On turn 2, Agoni can summon Alexandrite Dragon and target the set card with Mystical Space Typhoon. Yukira can chain the trap. On turn 3, Yukira can use Tune Warrior and Luster Dragon to summon Scrap Archfiend.

## Rules coverage

| Status | Coverage |
| --- | --- |
| Verified | Two seats, two 40-card decks, seeded shuffle, five-card opening hands, 8000 LP, first-turn restrictions, phase progression, one normal summon per turn, face-down visibility, multi-link reverse resolution, Synchro material choices, shared Extra Monster Zone occupancy model, direct attacks, LP-zero outcome, hand-size processing, required-draw failure and deterministic replay. |
| Partial | Curated effects, Set/Flip/Tribute, battle with Defense Position, replayed attack target selection, manual response windows, Baronne on own Standby Phase, Graveyard and battle reason handling. Full timing precedence and edge-case rulings require wider verification. |
| Unsupported | Current Master Duel format and official Forbidden & Limited List, full card catalog, simultaneous triggers, summon negation, full Damage Step response timing, AUTO/ON/OFF, Ritual/Fusion/Xyz/Pendulum/Link, control changes and network play. |

The versioned policy is `mdvr-standard-local-1`, with `local-card-scripts-1` and `local-curated-1`. It applies a local cap of one Baronne per deck. No live Master Duel list is claimed. The original ledger remains separate. Local replay files record seed, profiles, choices and surrender decisions, and the client can step through validated decisions. Imported files can expose both hands to a person who opens the JSON.

## Visual coverage

| Asset | Coverage |
| --- | --- |
| Yukira and Agoni | Existing rider sprites and animation in both gameplay cameras. The near rider is 50% scale in Standard Duel. Existing eight-angle Riding Idle studio coverage. |
| Baronne and Ghost Ogre | Use the recovered characters' hologram and card artwork. Baronne uses the existing pilot motion. |
| Other local cards | Text-only face and original signal proxy when a monster is face-up. Face-down entries expose no hologram or name to the other seat. |
| Turn change | Overlay, existing camera cut, abbreviated and skip options. Existing Cut-In art and context-dependent subtitles. Voice recording and orbit animation remain open. |

## Reusable engine decision

The official Rulebook, Fast Effect Timing diagram and Damage Step notes define the common rules baseline. Master Duel has its own in-app regulation. EDOPro is a desktop client and OCGCore is a standalone C++17/Lua engine. OCGCore, EDOPro and Project Ignis CardScripts are AGPLv3-or-later. Emscripten builds are technically plausible. No native or WASM benchmark or Master Duel parity result was obtained, and no GPL-family engine or scripts are included in this candidate. Evaluate distribution obligations and pin a compatible engine, database, script and Master Duel regulation set before a follow-on adoption.

- [Official Rulebook](https://www.yugioh-card.com/en/rulebook/)
- [Fast Effect Timing](https://www.yugioh-card.com/en/play/fast-effect-timing/)
- [Damage Step](https://www.yugioh-card.com/eu/play/damage-step-rules/)
- [Master Duel](https://www.konami.com/yugioh/masterduel/)
- [OCGCore](https://github.com/edo9300/ygopro-core)
- [EDOPro](https://github.com/edo9300/edopro)
- [CardScripts](https://github.com/ProjectIgnis/CardScripts)

Run `node scripts/test-v12-local-duel.mjs` for the local-duel scenarios. Browser validation used the actual private build's managed local preview and seed 112 for summons, Chain, phase changes, turn handoff, attack, fullscreen and retained LP. Physical mobile QA and an owner-authorized live session are separate gates.
