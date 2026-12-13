> Historical V1 boundaries. See V2.md for the current local profile.

# Rules and content boundaries

The browser uses meridian-local-3, card catalog meridian-3 and limits local-curated-1. Main Deck 40–60, Extra Deck 0–15, three copies maximum, Baronne limited to one locally. Draw five from a shuffled deck. The starting player skips their first draw and battle. Failed draws, zero LP and surrender can end the duel.

## Engine decision

The evaluation covered [ygopro-core](https://github.com/edo9300/ygopro-core), [Project Ignis CardScripts](https://github.com/ProjectIgnis/CardScripts) and [ocgcore-wasm](https://github.com/n1xx1/ocgcore-wasm). The C++ core uses Lua effects. A browser integration would require a compatible binary and script set, a message adapter, version pinning and compliance with the upstream AGPL and dependency terms. A WebAssembly wrapper alone does not establish card rights or the particular timing and list of any retail client. No upstream core binary, script library or proprietary game data was imported. The owner’s earlier local JavaScript engine remains independently executable headlessly. Its gameplay journal is separate from the presentation queue.

## What is covered

The local implementation handles six phases, response windows, costs, targets, two-sided Chain decisions, last-in-first-out resolution, selected quick, trigger and ignition effects, negation, battle, damage, some replay situations, hand limit, five main monster and five spell/trap slots per player, two shared extra slots, material attachment, GY, banished, face-up Extra and paired scales. The included rules allow Normal, Tribute, Flip, Special, Fusion, Synchro, Ritual, Xyz, Link and Pendulum Summons for the local recipes.

## What remains open

- No verified official card database or dated official Forbidden/Limited List. Descriptions are operational summaries of local behavior. Familiar names from the prior project have simplified interactions. No supported inferred effects for unlisted IDs. No ranked compatibility or complete competitive archetypes.
- Link handling covers the included downward markers from the Extra Monster Zones. Multi-Pendulum uses a chosen first position, ordered remaining placements and at most one return from face-up Extra. Some summons force attack position. The limited trigger ordering handles Ember Scout and does not cover the full range of simultaneous-effect choices.
- No general Field Spell system, all Damage Step subwindows, universal replacement, continuous protection, control transfer, arbitrary delayed effects, alternative victories or official ruling engine. No YDK import. No online server, ranking, disconnect/reconnect, authoritative network sync or anti-cheat.
- Four AI difficulty settings use heuristics over a seat projection. No claim of tournament play or deep search. The local privacy screen assumes trusted players sharing one browser.
- See qa/card-report.csv for local limits, IDs and actual event counts. An occurrence proves the path was reached. It does not certify all text, rulings, interactions, or a third-party format. Spell and monster art use a shared set of original illustrative tiles. 3D proxies are shared by category.
