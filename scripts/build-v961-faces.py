"""Prepare stable RGBA face bases for facial articulation."""
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1] / "build/hd2d/assets"
# Boxes remove only the authored mouth pixels. Eye, jaw and hair silhouettes
# always come from the unmirrored source cel.
PLATES = (
    ("yukira", 0, (386, 232, 420, 249), (399, 223), 7),
    ("agoni", 3, (201, 166, 255, 214), (271, 187), 7),
    ("agoni", 5, (211, 219, 251, 233), (242, 211), 6),
)


def build():
    atlas = Image.new("RGBA", (1536, 512))
    for index, (owner, cel, box, sample, feather) in enumerate(PLATES):
        with Image.open(ROOT / f"v82/{owner}-cutin.webp") as source:
            x, y = (cel % 3) * 512, (cel // 3) * 512
            pixels = np.array(source.convert("RGBA").crop((x, y, x + 512, y + 512)))
        sy, sx = sample[1], sample[0]
        tone = np.median(pixels[sy - 3:sy + 4, sx - 3:sx + 4, :3], axis=(0, 1))
        left, top, right, bottom = box
        x0, y0, x1, y1 = left - feather, top - feather, right + feather, bottom + feather
        yy, xx = np.mgrid[y0:y1, x0:x1]
        distance = np.hypot(np.maximum(np.maximum(left - xx, xx - right), 0),
                            np.maximum(np.maximum(top - yy, yy - bottom), 0))
        blend = np.clip(1 - distance / feather, 0, 1)[..., None]
        patch = pixels[y0:y1, x0:x1]
        new_color = tone + ((xx - sx) * .07 - (yy - sy) * .11)[..., None]
        patch[..., :3] = np.rint(np.clip(patch[..., :3] * (1 - blend) + new_color * blend, 0, 255))
        atlas.paste(Image.fromarray(pixels), (index * 512, 0))
    output = ROOT / "v961/face-bases.webp"
    output.parent.mkdir(parents=True, exist_ok=True)
    atlas.save(output, lossless=True, method=6)


if __name__ == "__main__":
    build()
