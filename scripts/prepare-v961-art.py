"""Prepare provenance-tracked character references and an offline RGBA motion pilot."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import subprocess

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage


ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "build/hd2d/assets"
REVIEW_SOURCES = {
    "Yukira": {
        "canonical": [("133.webp", "front"), ("132.webp", "left profile"), ("134.webp", "right profile"), ("130.webp", "back")],
        "turns": [("a-y", "front three-quarter"), ("b-y", "rear three-quarter")],
        "faces": [(0, "neutral"), (2, "open declaration"), (4, "eyes closed")],
        "notes": ["Approved independent 3/4 standing views", "independent facial expressions", "independent activation plates"],
    },
    "Agoni": {
        "canonical": [("agoni-front.png", "front"), ("agoni-back.png", "back")],
        "turns": [("a-a", "front three-quarter"), ("b-a", "rear three-quarter")],
        "faces": [(0, "arrogance"), (2, "anxiety"), (3, "fear"), (5, "defeat")],
        "notes": ["Approved left and right side views", "front/rear standalone 3/4 views", "independent activation and close-up plates"],
    },
}


def make_reference(file, parts=()):
    with Image.open(file) as im:
        return (im.convert("RGBA").crop(parts) if parts else im.convert("RGBA"))


def composite_rider(key):
    lower = make_reference(ASSETS / "v92" / (key + ".webp"))
    face = make_reference(ASSETS / "v92" / (key + "-idle.webp"))
    return Image.alpha_composite(lower, face)


def digest(file):
    return sha256(file.read_bytes()).hexdigest()


def emit_dataset(folder, poses):
    folder.mkdir(parents=True, exist_ok=True)
    result = {}
    for name, spec in REVIEW_SOURCES.items():
        output = folder / name
        output.mkdir(exist_ok=True)
        items = []

        def add(image, caption, sources, status, crop=None, pose=None):
            group = output / ("identity_references" if status == "Reference" else "review_candidates")
            group.mkdir(exist_ok=True)
            filename = group / (f"{len(items)+1:02d}-" + caption.replace(" ", "-") + ".png")
            org_size = image.size
            if status == "Candidate":
                image.thumbnail((1100, 1100), Image.Resampling.LANCZOS)
            image.save(filename, optimize=True)
            items.append({
                "file": str(filename.relative_to(output)), "caption": caption, "source_size": org_size,
                "file_sha256": digest(filename), "source": [{"path": str(p.relative_to(ROOT)), "sha256": digest(p)} for p in sources],
                "approval": status, "approval_basis": "existing identity direction" if status == "Reference" else "derived existing production/QA cels",
                "usage_rights": "private project review only. Training clearance unconfirmed.", "crop": crop,
                "pose": pose, "train_ready": False,
            })

        for source, view in spec["canonical"]:
            path = ASSETS / "originals" / source
            add(make_reference(path), "standing " + view, [path], "Reference")
        for key, view in spec["turns"]:
            bike, rider = [ASSETS / "v92" / (key + tail + ".webp") for tail in ("", "-idle")]
            add(composite_rider(key), "riding " + view, [bike, rider], "Candidate")
            if poses:
                activation = poses / (key + ".png")
                joint_sources = [rider, ROOT / "build/hd2d/engine/left-hand.mjs",
                                 ROOT / "build/hd2d/engine/layered-rider.mjs",
                                 ROOT / "build/hd2d/engine/acting-pilot.mjs"]
                if key == "b-y":
                    joint_sources.append(ASSETS / "v92/a-y-idle.webp")
                add(make_reference(activation), "left hand activation " + view, joint_sources,
                    "Candidate", pose={"runtime_time": 216.19 if key.endswith("y") else 223.69,
                                       "source_png_sha256": digest(activation), "camera": key[0].upper()})
        path = ASSETS / "v82" / (name.lower() + "-cutin.webp")
        for frame, expression in spec["faces"]:
            x, y = frame % 3 * 512, frame // 3 * 512
            # Keep a single crop per authored expression. Adjacent visemes,
            # per-frame idle strips and easy flips do not enter the dataset.
            crop = (x, y, x + 512, y + 512)
            add(make_reference(path, crop), "facial " + expression, [path], "Candidate", crop)
        require_unique(items)
        result[name] = {
            "identity_reference_count": len(spec["canonical"]), "candidate_count": len(items) - len(spec["canonical"]),
            "images": items, "coverage_to_resolve": spec["notes"], "train_ready": False,
        }
        (output / "inventory.json").write_text(json.dumps(result[name], indent=2) + "\n")
        contact_sheet(output, items)
    (folder / "dataset-quality.json").write_text(json.dumps(result, indent=2) + "\n")


def require_unique(items):
    hashes = [r["file_sha256"] for r in items]
    if len(set(hashes)) != len(hashes):
        raise ValueError("Duplicate image in staging inventory")


def contact_sheet(folder, records):
    sheet = Image.new("RGB", (1120, 220 * ((len(records) + 4) // 5)), (21, 31, 45))
    draw = ImageDraw.Draw(sheet)
    for i, row in enumerate(records):
        x, y = i % 5 * 224, i // 5 * 220
        icon = make_reference(folder / row["file"])
        icon.thumbnail((208, 184))
        sheet.paste(icon, (x+(224-icon.width)//2, y+4), icon)
        draw.text((x+6, y+190), row["approval"] + " · " + str(i+1), fill="#edf6ff")
        draw.text((x+6, y+204), row["caption"][:34], fill="#b5deee")
    sheet.save(folder / "review-sheet.jpg", quality=94)


def matte_motion(video, output):
    output.mkdir(parents=True, exist_ok=True)
    width, height = 832, 480
    bytes_ = subprocess.check_output(["ffmpeg", "-v", "error", "-i", str(video), "-f", "rawvideo", "-pix_fmt", "rgb24", "-"])
    frames = np.frombuffer(bytes_, dtype=np.uint8).reshape(-1, height, width, 3)
    if len(frames) != 124:
        raise ValueError("Expected the recovered 124-frame Scenario reference")
    background = np.median(np.concatenate((frames[:, :, :16], frames[:, :, -16:]), axis=2), axis=(0, 1, 2))
    # Runtime-derived alpha trimap limits the plate to its original layout.
    source = composite_rider("a-y")
    source.thumbnail((570, 435), Image.Resampling.LANCZOS)
    canvas = Image.new("RGBA", (768, 448))
    canvas.paste(source, ((768-source.width)//2, (448-source.height)//2))
    prior = np.array(canvas.resize((width, height), Image.Resampling.LANCZOS).getchannel("A")) > 30
    allowed = ndimage.binary_dilation(prior, iterations=27)
    core = ndimage.binary_erosion(prior, iterations=9)
    selected = list(range(0, 121, 10))
    atlas = Image.new("RGBA", (width * 4, height * 4))
    measurements = []
    for index, k in enumerate(selected):
        chunk = frames[max(0,k-1):min(len(frames),k+2)].astype(np.float32)
        distance = np.linalg.norm(chunk - background, axis=-1)
        alphas = np.clip((distance - 14) / 30, 0, 1) * allowed
        current = np.clip((np.linalg.norm(frames[k]-background, axis=-1)-14)/30, 0, 1) * allowed
        median = np.median(alphas, axis=0)
        alpha = np.where(np.abs(current - median) < .23, .65 * current + .35 * median, current)
        alpha = np.maximum(alpha, core * .98)
        labels, _ = ndimage.label(alpha > .12)
        areas = np.bincount(labels.ravel())
        alpha *= (labels > 0) & (areas[labels] >= 11)
        corrected = np.clip((frames[k] - background * (1-alpha[...,None])) / np.maximum(alpha[...,None], .07), 0, 255)
        rgba = np.dstack((corrected, alpha*255)).astype(np.uint8)
        rgba[rgba[...,3]==0,:3] = 0
        im = Image.fromarray(rgba, "RGBA")
        x, y = index % 4 * width, index // 4 * height
        atlas.paste(im, (x, y))
        measurements.append({"frame": k, "time": k/24, "rect": [x,y,width,height],
                             "bounds": im.getbbox(), "alpha_coverage": float(np.mean(alpha > .12)),
                             "outside_trimap_alpha": int(np.count_nonzero(alpha[~allowed] != 0))})
    atlas_file = output / "Scenario_Idle_RGBA_Atlas.webp"
    atlas.save(atlas_file, lossless=True, method=4)
    (output / "Scenario_Idle_RGBA_Atlas.json").write_text(json.dumps({
        "source_sha256": digest(video), "source_frame_count": len(frames), "source_fps": 24, "cell": [width,height], "atlas_sha256": digest(atlas_file),
        "approval": "Candidate", "runtime_use": False, "background_model": background.tolist(),
        "limitations": ["opaque generated input", "decontamination and hair edges need artist review", "Rider and bike remain coupled in the video-derived atlas"],
        "frames": measurements}, indent=2) + "\n")
    proof = Image.new("RGB", (2*width,height), "#dee2e4")
    for yy in range(0, height, 24):
        for xx in range(0, width*2, 24):
            if (xx//24 + yy//24)%2:
                ImageDraw.Draw(proof).rectangle((xx,yy,xx+23,yy+23), fill="#aaaeb7")
    for i,k in enumerate([0,9]):
        x,y=k%4*width,k//4*height
        im=atlas.crop((x,y,x+width,y+height))
        proof.paste(im,(i*width,0),im)
    proof.save(output / "Scenario_Idle_Alpha_Check.jpg", quality=93)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("video", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--poses", type=Path)
    args = parser.parse_args()
    emit_dataset(args.output / "datasets", args.poses)
    matte_motion(args.video, args.output / "transparency")
