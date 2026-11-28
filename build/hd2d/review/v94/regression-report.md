# Master Duel VR V9.4 QA

The hybrid prototype is a two-camera review build. The full 921.3-second Episode 01 remains available from its established archive entry. Owner visual approval is pending.

## Checks observed in Chromium

| Check | Result |
| --- | --- |
| Camera and layering | 579 sampled frames per camera. Maximum WebGL/Canvas rider-point error 1.14 × 10⁻¹³ px in the shared logical stage. No reveal or persistent artwork intersections with the tested protected silhouettes. |
| Rider formation | Yukira stays at road position 0 m and Agoni at −8.167 m when views change. |
| Physical roadside flow | At 01:46 over 40 ms, a visible near lane point moved 66.0 vs 3.8 px for a mid-distance lane point in A, and 108.5 vs 0.6 px in B. The near point recedes in A and approaches in B. |
| Ghost Ogre | Projection increases from 64.6 to 128.2 px/m in A and falls from 157.5 to 44.4 px/m in B. Spawn origin matches the card artwork center in both views. The log records Regina's destruction after the authoritative resolution. Seeking earlier removes that entry. |
| Formation | Owner and CID preserved for all sampled field items. Power Patron reflows from 03:27.430 to 03:28.590 before Regina. |
| Playback | Pointer inspection, collapse, five-second inactivity, scroll resets, activation suppression, Replay/Pause/Resume, reverse Seek, log toggle and Fullscreen checked in the QA entry. Settings and held-pointer timeout suppression passed a separate interactive check. Legacy playback advanced from 02:12 through 02:17.166. |
| Episode data | Byte-identical authoritative JSON against Site v9. 126 shots, 17 Special Summons, 35 successful opponent draws, verified opening hand and zero after Junk Meister. Scrap Synchron at 13:50.482, failed draw at 13:56.373, Deck Out at 14:02.325. |
| Simulated devices | 1920 × 1080 desktop, 960 × 432 Galaxy S22 Ultra landscape simulation and 1366 × 1024 iPad Pro 2018 simulation. Chromium was used for all viewports. No physical phone, tablet or hardware GPU was available. |

Card Information uses neutral rule summaries for Regina and Baronne, linked to [Regina’s official card entry](https://www.db.yugioh-card.com/yugiohdb/card_search.action?cid=22523&ope=2&request_locale=en) and [Baronne’s official card entry](https://www.db.yugioh-card.com/yugiohdb/card_search.action?cid=16386&ope=2&request_locale=en).

## Visual review

- Matching V9.3 and V9.4 racing clips use the same camera, scripted speed, formation, resolution and time samples. The camera stays fixed relative to the riders. Guardrails and lane markings visibly advance in world depth, and geometry passes the camera independently of the skyline.
- Matching 03:39.50 stills preserve rider scale and HUD placement. The new city uses some repeated frontage modules and reads darker and less luminous than Golden Reference, particularly in A. The bridge silhouette and distant skyline coverage differ. The physical road vanishing point changes beyond the calibrated rider volume. After an early capture exposed a longitudinal spline fold, the corrected build passed 199,200 adjacent-sample checks and the circuit was recaptured.
- A larger hologram may sit partially behind the top HUD or at the frame edge. Larger persistent placement remains a tradeoff across both views. The 20 m scale study is marked as a visual measurement fixture.
- Registered upper-body in-betweens reduce jumps and keep the bike artwork independent. The asset still uses individual cels. Rear Agoni pose changes and grip attachment need closer animator review. The current Cut-In uses the prior face and voice cels.
- Baronne hero framing targets 82% of the logical overlay height before aspect and cockpit masking. The hero shrinks and travels into its world-relative slot over the same timeline. The overlay displays name, Level, ATK and DEF.
- 17 cutouts measured from available art and 11 missing verified transparent cutouts. Missing CIDs are 7687, 7734, 8770, 9279, 9455, 13587, 16191, 18788, 20206, 21904 and 22310. The Drive listing includes some flattened JPG artwork and unnamed assets. Current approved transparent images retain their original bytes and unconfirmed sources stay outside the approved mapping.

## Capture and package

The benchmarks record a runtime sample for each frame at 24 fps. They show the timeline's animation rather than real-time device frame pacing. Selected legacy V9.2/V9.3 review MP4s were re-encoded for the hosted archive. Their previous encodes remain at Git checkpoint `6c57ea9`. The verified soundtrack was used where a clip follows a contiguous canonical timeline, with no new voice recordings.
