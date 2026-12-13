> V2.1 historical notes. See MR5-22.md for the current default Play Duel, data import and verification.

# MR5 Lab • optional rules profile

The lobby keeps Local 04. The MR5 Lab button starts an isolated module Worker on demand. New games use crypto entropy, a seeded Fisher–Yates shuffle and MR5 flags. The main thread receives only seat 0 views, event snapshots and legal decision handles. A handle expires on the next submitted response. Empty response windows auto-pass. A human selection or a policy in choices.mjs answers the same engine prompts. The session can be hosted by a server later. There is no network PvP. Script loading requires network access unless staged locally. There is no fallback to invented effects.

## Reproduce

Use Node 24 in the game directory. In a source-only public checkout, first run `node qa/import-registry.mjs` to reconstruct the metadata layers. The private version includes this snapshot. Set YAML_ROOT to a directory with yaml-yugi/cards and yaml-yugi-limit-regulation/master-duel under it for an offline metadata rebuild. Use only the pinned revisions. Restricted rider, portrait and texture files must come from the private checkout.

- Run `npm ci` and `npm install --no-save ocgcore-wasm@0.1.7`. Set LUA_ROOT to a ProjectIgnis/CardScripts checkout at the revision in dist/core/data/scripts.mjs to avoid remote requests.
- Run `node qa/verify-core.mjs 100 > core.json`, `node qa/interactions.mjs`, `node qa/session.mjs` and `node qa/compatibility-mr5.mjs core.json > mr5.csv`.
- Run `node qa/capture.mjs --mr5` with the private assets and native graphics dependencies. The policy selects only engine-supplied options. SEED defaults to 1. No timeline or result is injected.
- For local offline QA only, run `node qa/stage-mr5.mjs` and open /lab.html?offline via npm run dev. Exclude the staged directory from hosting, backups and public Git. Remove staging before packaging. The ordinary Lab loads external dependencies on opt-in via jsDelivr.

## Decision

WebAssembly on the rendering thread risks frame stalls during Lua chains. A dedicated Worker avoids those stalls, supports static hosting and preserves the renderer. Server authority would improve trust and reconnect support but requires session infrastructure. The adapter supports one-duel submit, current, actions, view, publicField, diagnostics, result and close. Card selection, materials, chain responses, position and target requests all use versioned options. The adapter fails closed for unsupported choices. It does not implement networking or trusted online authority.

[EDOPro core](https://github.com/edo9300/ygopro-core) and [Project Ignis scripts](https://github.com/ProjectIgnis/CardScripts) use AGPL-3.0-or-later. [The wrapper](https://github.com/n1xx1/ocgcore-wasm) lists MIT. That does not relicense the compiled core. [Alternative core](https://github.com/Fluorohydride/ygopro-core) has a different interface and was not validated against this script revision. No Lua or compiled core is in the distribution. Review combined-work obligations, corresponding source for the binary and assets before any public release.

[YAML Yugi](https://github.com/DawnbrandBots/yaml-yugi) and the separate [limit vector](https://github.com/DawnbrandBots/yaml-yugi-limit-regulation) provide versioned community metadata. Only factual fields are imported. No card rules text or illustrations are imported. CID keys index restrictions. Passcodes index scripts. Missing restrictions display as unlisted. MD rarity is not proof of availability. The validator uses an explicit MR5 allowlist, main/extra placement, combined copy counts, list caps and deck sizes. Adding a record never enables it automatically.

## Limits

This adapter covers the Synchron test profile. Handle additional multi-place, sum, sort, announce, counters, multi-tribute, linked zones, exact timing and card revision comparisons before enabling other decks. Numeric option labels and complex multi-selection summaries need localization. Dynamic tuner substitution, slot changes during control swaps and material provenance in unusual simultaneous procedures need further tests. Unavailable CDN, failed Lua verification or unsupported prompts stop the Lab. The original local game remains available. Neither MR5 nor the dated list establishes commercial service equivalence. No access to proprietary game services.

The optional first argument of qa/import-registry.mjs is a JSON array of extra numeric passcodes. This only adds metadata. Script SHA pinning, race and archetype mapping, proof scenarios and the enabled list are independent of the import.

### Summon and activation response regression

Run `node qa/negation.mjs` alongside the interaction suite before release. This exercises two distinct Solemn Warning windows against Junk Meister, pays the real cost, checks the public field before the decision and confirms there is no success event. During that window a face-up attempt is named in the decision panel. It enters the visual formation only after confirmation. CHAIN_NEGATED and CHAIN_DISABLED are reported separately.
