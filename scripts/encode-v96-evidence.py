"""Encode the original runtime JPEG frames with their corresponding archived audio."""
import argparse
import json
import math
from pathlib import Path
import subprocess


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("clip", choices=["A", "B", "Opening"])
    parser.add_argument("frames", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    repo = Path(__file__).resolve().parents[1]
    spec = json.loads((repo / "build/hd2d/review/v96/capture-spec.json").read_text())
    episode = json.loads((repo / "build/hd2d/data/episode01.json").read_text())
    audio = (repo / "build/hd2d" / episode["audio"]["path"]).resolve()
    segments = spec["opening" if args.clip == "Opening" else "riding"]
    fps, shift = spec["fps"], episode["audio"]["shift"]
    filters, inputs = [], []
    for number, segment in enumerate(segments):
        frames = math.floor((segment["to"] - segment["from"]) * fps + 0.5)
        start = segment["from"] - shift
        filters.append(f"[1:a]atrim=start={start:.8f}:duration={frames / fps:.8f},asetpts=PTS-STARTPTS[a{number}]")
        inputs.append(f"[a{number}]")
    filters.append("".join(inputs) + f"concat=n={len(segments)}:v=0:a=1[voice]")
    subprocess.run([
        "ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-f", "mjpeg",
        "-framerate", str(fps), "-i", str(args.frames), "-i", str(audio),
        "-filter_complex", ";".join(filters), "-map", "0:v", "-map", "[voice]",
        "-c:v", "libx264", "-crf", "20", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "96k", "-movflags", "+faststart", "-shortest", str(args.output),
    ], check=True)


if __name__ == "__main__":
    main()
