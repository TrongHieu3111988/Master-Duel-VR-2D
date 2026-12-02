"""Stage canonical character training candidates without uploading or training."""
import argparse
from hashlib import sha256
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageOps


ROOT = Path(__file__).resolve().parents[1]
ORIGINALS = ROOT / "build/hd2d/assets/originals"
DATASETS = {
    "MDVR_Yukira_V1": {
        "trigger": "mdvr_yukira_fuzinski",
        "traits": "anime woman with black high ponytail and red streaks, asymmetrical fitted red white black riding suit with cyan armor",
        "plates": [
            ("133.webp", "front"),
            ("132.webp", "left-facing profile"),
            ("134.webp", "right-facing profile"),
            ("130.webp", "back"),
        ],
        "missing": ["independent 3/4 view", "3/4 back", "two torso crops", "two facial close-ups", "two additional poses"],
    },
    "MDVR_Agoni_V1": {
        "trigger": "mdvr_agoni",
        "traits": "anime man with layered silver violet hair, asymmetrical black and violet riding armor with angular plates and split coat",
        "plates": [("agoni-front.png", "front"), ("agoni-back.png", "back")],
        "missing": ["both side profiles", "front and rear 3/4", "two torso crops", "two facial close-ups", "two additional poses"],
    },
}


def digest(file):
    return sha256(file.read_bytes()).hexdigest()


def signature(image):
    thumbnail = ImageOps.grayscale(image).resize((9, 8), Image.Resampling.LANCZOS)
    levels = thumbnail.tobytes()
    return [levels[y * 9 + x] > levels[y * 9 + x + 1] for y in range(8) for x in range(8)]


def plate(source, target):
    with Image.open(source) as opened:
        original_size = list(opened.size)
        img = opened.convert("RGB")
        padded = Image.new("RGB", (1024, 1024), img.getpixel((0, 0)))
        img.thumbnail((960, 960), Image.Resampling.LANCZOS)
        padded.paste(img, ((1024 - img.width) // 2, (1024 - img.height) // 2))
        padded.save(target, optimize=True)
    return original_size, list(img.size), padded


def prepare(target):
    overview = Image.new("RGB", (1160, 616), "#172437")
    labels = ImageDraw.Draw(overview)
    master = {
        "source_commit": "fe36d2569ba82e8ba39f5167007e440437b5401a",
        "status": "owner source staging, pre-training",
        "training_target_per_subject": "10-12 independent approved plates and two separate holdouts",
        "train_ready": False,
        "datasets": {},
    }
    for row, (name, config) in enumerate(DATASETS.items()):
        path = target / name
        path.mkdir(parents=True, exist_ok=True)
        labels.text((18, row * 308 + 12), name + "  |  Owner reference staging", fill="#d8f1ff")
        records, hashes = [], []
        for index, (filename, view) in enumerate(config["plates"]):
            source = ORIGINALS / filename
            stem = f"{index + 1:02d}-{view.replace(' ', '-')}"
            output = path / (stem + ".png")
            size, content_size, image = plate(source, output)
            caption = f"{config['trigger']}, {config['traits']}, full body reference, {view} view, standing with arms lowered, plain dark background."
            (path / (stem + ".txt")).write_text(caption + "\n", encoding="utf-8")
            records.append({
                "source": str(source.relative_to(ROOT)), "source_sha256": digest(source),
                "file": output.name, "file_sha256": digest(output), "original_px": size, "content_px": content_size,
                "canvas_px": [1024, 1024], "view": view, "caption": caption,
                "approval": "owner identity reference", "training_rights": "owner confirmation pending",
                "training_ready": False,
            })
            hashes.append(signature(image))
            image.thumbnail((255, 255), Image.Resampling.LANCZOS)
            x, y = 18 + index * 284, row * 308 + 30
            overview.paste(image, (x, y))
            labels.text((x, y + 260), f"{view}   {size[0]} x {size[1]} source", fill="#d8f1ff")
        pairs = []
        for left, first in enumerate(hashes):
            for right, second in enumerate(hashes[left + 1:], start=left + 1):
                distance = sum(a != b for a, b in zip(first, second))
                pairs.append({"views": [records[left]["view"], records[right]["view"]], "difference_bits": distance})
        manifest = {
            "trigger": config["trigger"], "files": records, "difference_hash_distances": pairs,
            "exact_duplicates": len(records) - len({item["source_sha256"] for item in records}),
            "missing_coverage": config["missing"], "train_ready": False,
        }
        (path / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
        master["datasets"][name] = manifest
    (target / "manifest.json").write_text(json.dumps(master, indent=2) + "\n", encoding="utf-8")
    overview.save(target / "Canonical_Identity_Comparison.jpg", quality=92)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    prepare(parser.parse_args().output)
