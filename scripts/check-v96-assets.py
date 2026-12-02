"""Check production registration, staging provenance and the captured motion evidence."""
import argparse
from hashlib import sha256
import json
from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / "docs/v96"
LEDGER = ROOT / "build/hd2d/data/episode01.json"
EXPECTED_LEDGER = "39a6d01aa0712727ce91c5ff5b2a4bfdc9919c12b5a984823f62cc0417075343"


def load(path):
    return json.loads(path.read_text(encoding="utf-8"))


def file_hash(path):
    return sha256(path.read_bytes()).hexdigest()


def require(condition, label):
    if not condition:
        raise ValueError(label)


def check():
    assets = load(DOCS / "asset-registry.json")["assets"]
    require(len({asset["asset_key"] for asset in assets}) == len(assets), "Duplicate registry asset keys")
    checked = []
    for asset in assets:
        name = asset["asset_key"]
        path = asset["production_file_path"]
        require(not asset["scenario_asset_id"] or not path, f"Scenario asset {name} promoted without owner review")
        if not path:
            continue
        file = ROOT / path
        require(file_hash(file) == asset["sha256"], f"Production hash mismatch for {name}")
        metadata = asset.get("image_metadata")
        if metadata:
            with Image.open(file) as opened:
                actual = opened.convert("RGBA")
                alpha = actual.getchannel("A")
                require(list(actual.size) == metadata["dimensions"], f"Dimension mismatch for {name}")
                require(list(alpha.getextrema()) == metadata["alpha_range"], f"Invalid alpha range for {name}")
                require(list(alpha.getbbox() or ()) == metadata["alpha_bounds"], f"Invalid alpha bounds for {name}")
                animation = asset["animation_metadata"] or {}
                if "-plate" in name or "-idle-cel" in name or "cell_px" in animation:
                    low, high = alpha.getextrema()
                    require(low == 0 and high >= 250, f"Missing transparent or nearly opaque pixels for {name}")
        anchors = asset.get("anchor_metadata") or {}
        if "right_grip_px" in anchors:
            x, y = anchors["right_grip_px"]
            width, height = metadata["dimensions"]
            require(0 <= x < width and 0 <= y < height, f"Right grip is outside {name}")
        if "metadata" in anchors:
            cel_meta = load(ROOT / anchors["metadata"])
            width, height = metadata["dimensions"]
            for position in cel_meta["frames"]:
                f = position["frame"]
                require(f["x"] + f["w"] <= width and f["y"] + f["h"] <= height, f"Atlas crop is outside {name}")
        checked.append(name)

    require(file_hash(LEDGER) == EXPECTED_LEDGER, "The authoritative Duel Ledger differs from V9.5")
    ledger = load(LEDGER)
    require((len(ledger["shots"]), ledger["duration"], len(ledger["events"]), len(ledger["draws"])) == (126, 921.3, 17, 35),
            "Wrong Episode 01 totals")
    meister, scrap = ledger["events"][-2:]
    require(meister["cards"] == [22310] and scrap["cards"] == [21904] and meister["deck"] == scrap["deck"] == 0,
            "Junk Meister and Scrap Synchron order changed")

    motion = load(DOCS / "scenario-motion-metrics.json")
    rig_parts = [motion["regions"][key] for key in ("front_wheel", "rear_wheel", "right_glove", "left_glove", "fork")]
    require(motion["frames"] == 124 and all(part["max_drift_px"] <= 2 for part in rig_parts), "I2V rigid regions exceeded drift gate")
    runtime = load(DOCS / "runtime-qa.json")
    for view, sample in runtime["camera"].items():
        require(len(sample["samples"]) == 2, f"Missing hand tests for Camera {view.upper()}")
        for test in sample["samples"]:
            require(test["palm"] == test["release"] and test["overlap"] == [0, 0], f"Presentation regression in Camera {view.upper()}")

    return {"tracked_assets": len(assets), "verified_production_files": checked, "ledger_sha256": EXPECTED_LEDGER,
            "scenario_output": "reference only", "rigid_i2v_regions_tested": len(rig_parts),
            "runtime_renderer": runtime["renderer"], "visual_owner_decision": "pending"}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--report", type=Path)
    args = parser.parse_args()
    results = json.dumps(check(), indent=2) + "\n"
    if args.report:
        args.report.write_text(results, encoding="utf-8")
    print(results, end="")
