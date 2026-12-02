"""Measure matching regions in the 832×480 Scenario V9.6 idle comparison."""
import argparse
import json
import subprocess

import numpy as np
from scipy.signal import fftconvolve


WIDTH, HEIGHT = 832, 480
TEMPLATE_RADIUS, SEARCH = 18, 16
REGIONS = {
    "front_wheel": (285, 384),
    "rear_wheel": (573, 325),
    "right_glove": (267, 173),
    "fork": (320, 333),
    "left_glove": (467, 199),
    "hair_tips": (588, 54),
}


def measure(file):
    profile = subprocess.check_output([
        "ffprobe", "-v", "error", "-select_streams", "v:0",
        "-show_entries", "stream=width,height", "-of", "csv=p=0", file,
    ], text=True).strip()
    if profile != f"{WIDTH},{HEIGHT}":
        raise ValueError(f"Expected the registered {WIDTH}x{HEIGHT} comparison, got {profile}")
    pixels = subprocess.check_output([
        "ffmpeg", "-v", "error", "-i", file, "-f", "rawvideo", "-pix_fmt", "gray", "-",
    ])
    frames = np.frombuffer(pixels, dtype=np.uint8).reshape(-1, HEIGHT, WIDTH).astype(np.float32)
    base = frames[0]
    measurements = {}
    for name, (x, y) in REGIONS.items():
        template = base[y-TEMPLATE_RADIUS:y+TEMPLATE_RADIUS+1, x-TEMPLATE_RADIUS:x+TEMPLATE_RADIUS+1]
        zero_mean = template - template.mean()
        kernel = np.ones(template.shape, dtype=np.float32)
        norm = np.linalg.norm(zero_mean)
        radius = TEMPLATE_RADIUS + SEARCH
        matches = []
        for frame in frames:
            region = frame[y-radius:y+radius+1, x-radius:x+radius+1]
            numerator = fftconvolve(region, zero_mean[::-1, ::-1], mode="valid")
            sums = fftconvolve(region, kernel, mode="valid")
            squared = fftconvolve(region**2, kernel, mode="valid")
            local_norm = np.sqrt(np.maximum(squared - sums**2 / template.size, 1e-8))
            correlation = numerator / (local_norm * norm)
            row, column = np.unravel_index(correlation.argmax(), correlation.shape)
            matches.append([column - SEARCH, row - SEARCH, correlation[row, column]])
        offsets = np.array(matches)
        distance = np.hypot(offsets[:, 0], offsets[:, 1])
        measurements[name] = {
            "region_center_xy": [x, y],
            "max_drift_px": round(float(distance.max()), 3),
            "p95_drift_px": round(float(np.quantile(distance, .95)), 3),
            "min_correlation": round(float(offsets[:, 2].min()), 4),
            "final_dx_dy_px": offsets[-1, :2].astype(int).tolist(),
        }
    return {"resolution_px": [WIDTH, HEIGHT], "frames": len(frames), "template_px": 2 * TEMPLATE_RADIUS + 1,
            "search_radius_px": SEARCH, "reference": "decoded frame 0", "regions": measurements}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("video")
    print(json.dumps(measure(parser.parse_args().video), indent=2))
