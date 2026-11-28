# V9.5 · Cinematic Duel QA

The test build uses the existing WebGL2 highway and both registered Golden Reference cameras. The Battlefield Workshop has a separate roster and is labeled noncanonical. The verified Camera B combo reuses Episode 01 events for Regina, Ghost Ogre, the verified destruction of Regina, and Lucina. No events, card counts or screenplay data were added to the authoritative Episode 01 file.

## Runtime results

- Four directional anatomical-left hand tracks. All four registered palm coordinates matched the card at the release sample. All settled card rectangles were outside both rider safe boxes. Bike bounds matched before and after release.
- Ghost Ogre originated at the exact printed-art center in both views and traveled to Regina along the shared world path. Camera A increased from 64.64 to 128.17 px/m. Camera B decreased from 157.50 to 44.42 px/m.
- Card Information starts closed, respects the timer and touch hold, closes on activation, and stays closed when the Cut-In ends. Select a visible hologram by clicking its silhouette or its roster entry. Seeking backward removes future History entries. The scripted event and viewer inspection are separate.
- V9.5 reuses the existing road profiles, distance and wheel animation. The route regression sampled 199,200 intervals across left, straight and right travel. It preserved continuous projected distance in both camera profiles.
- Chromium layout and fullscreen checks passed at 1920 × 1080, simulated Galaxy S22 Ultra landscape (915 × 412) and simulated iPad Pro landscape (1366 × 1024). Physical-device measurements are pending.
- Canonical Episode 01 is byte-identical to the V9.4 source. It contains 126 shots, lasts 921.3 seconds, includes 17 Special Summons and 35 successful opponent draws. Junk Meister brings the deck to zero and the failed draw after Scrap Synchron causes the Deck Out. The archived finale and first-turn opening remain preserved. The archived runtime advanced from 02:12 to 02:17 without a page error.

[Raw regression data](regression.json) · [Archive playback check](archive-0214.json) · [Runtime clip timecodes](capture-manifest.json)

## Workshop visibility at 01:48

The table reports approximately visible alpha-silhouette area after rider protection, near-monster overlap, essential HUD, and frame clipping. Heights use the 1600 × 900 logical Canvas. Values use the same physical slots with both optional panels closed. The JSON also breaks out History only, Card Information only, and both panels.

| Monster | Camera A | Camera B | Height A / B |
| --- | ---: | ---: | ---: |
| Baronne de Fleur | 88.0% | 84.8% | 195 / 165 px |
| Trishula, Dragon of the Ice Barrier | 75.8% | 72.4% | 302 / 260 px |
| Crossroad Sonic Chick | 100% | 100% | 114 / 131 px |
| Scrap Synchron | 95.2% | 100% | 122 / 115 px |
| Junk Meister | 100% | 92.0% | 178 / 149 px |
| Herald of the Arc Light | 94.6% | 100% | 162 / 149 px |

Five monsters clear the proposed 80% target in both views. Trishula remains visibly crowded by other monsters, especially in Camera B, where overlapping monsters account for 25 percentage points. Optional panels materially occlude the outer slots. At this timecode, opening both panels nearly fully covers Baronne in both views. The A/B evidence includes each panel combination. Only Sonic Chick reflows during the isolated fixture activation. The five other slots remain fixed. All slots and owners agree across camera switches.

## Pending visual work and test limits

- Scrap Synchron and Junk Meister use labeled provisional mattes traced from the matching printed artwork. Owner RGBA cutouts remain pending. The owner Drive includes a flattened Junk Meister image, which was kept as a reference.
- The rear Agoni cel hides part of the far right grip. Contact there needs dedicated authored intermediate art for unambiguous visual verification. Close-up gaze, eyebrows, independent fingers and gesture choreography still need authored acting. The current Cut-Ins use recovered face cels, phoneme selection and layered deformation.
- The workshop adds distinct motion profiles and aura timing to six images. Independent part layers are still needed for mounted Baronne, Trishula's individual heads and tail, and detailed mechanical/articulated motion. This build retains the inherited recorded track. It includes subtitle-synchronized acting and no new voice takes.
- The Canvas fallback loaded in the managed preview where WebGL2 was unavailable. Hybrid recordings and renderer measurements ran on ANGLE/SwiftShader. Physical GPU/mobile validation remains pending.
- This release is for owner visual review. The 126-shot production integration remains behind that gate.

[Scrap Synchron official identity](https://www.db.yugioh-card.com/yugiohdb/card_search.action?ope=2&request_locale=en&cid=21904) · [Junk Meister official identity](https://www.db.yugioh-card.com/yugiohdb/card_search.action?ope=2&request_locale=en&cid=22310) · [Crossroad Sonic Chick official identity](https://www.db.yugioh-card.com/yugiohdb/card_search.action?ope=2&request_locale=en&cid=21903)
