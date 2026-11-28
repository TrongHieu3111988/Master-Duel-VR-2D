# V9.5 acting and hand registration

The four rigs are registered in native untrimmed pixels of the approved idle cels. The fixed torso and anatomical right grip remain on the reference motorcycle. Only the anatomical left upper sleeve, forearm and glove are transformed. The original motorcycle plates, wheelbase and projection constants are untouched. Runtime releases are sampled at the same animation timestamp as the left wrist/palm artwork.

| View | Performer | Left shoulder, elbow, wrist, palm in native cel | Right grip | Source limitation |
| --- | --- | --- | --- | --- |
| A | Yukira | (512,242), (581,312), (530,349), (487,355) | (130,315) | Front plate shows contact |
| A | Agoni | (562,194), (637,315), (558,357), (513,373) | (109,310) | The reach crosses low, below the face |
| B | Yukira | (416,162), (469,231), (510,267), (536,279) | (602,322) | The far sleeve borrows the approved Yukira left sleeve and composites behind the intact rear torso |
| B | Agoni | (276,189), (205,259), (144,300), (111,324) | (564,246) | Neutral artwork partially occludes the far right grip. The calibration predicts its position but cannot independently prove contact in this view |

The timelines cover selection, release, follow-through, recovery and a separate chant trajectory. Release motion tracks the card center from the projected palm to an arm-safe central position. The glow and emergence use the center of the printed artwork rectangle. The QA reports distinguish a registered palm from the physically held right grip. The card is digital.

Cut-Ins use the existing character atlases and phoneme-derived cel selection. Motion uses one cel at a time, subtle head rotation, outer hair drag and shoulder travel. The silhouette has a diagonal fade and masks for riders, moving arms, card reveal and HUD. Yukira has an authored blink cel. Agoni reuses available smirk/sneer and later mood cels. Dedicated eyebrow/gaze control, independent finger acting and new close-up arm poses are pending. The screen-space benchmark reports visible timing and alignment. New voice recordings and independently rigged body performances remain pending.
