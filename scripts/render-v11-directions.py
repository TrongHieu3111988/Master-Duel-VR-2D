"""Render an approved Blender scene to registered transparent directional frames."""

import argparse
import json
import math
from pathlib import Path
import re
import sys

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector


def clip_spec(value):
    parts = value.split(":")
    if len(parts) != 4 or not re.fullmatch(r"[a-z][a-z0-9-]*", parts[0]):
        raise argparse.ArgumentTypeError("Specify ID:START:END:STRIDE")
    start, end, stride = map(int, parts[1:])
    if start > end or stride < 1:
        raise argparse.ArgumentTypeError("Require START <= END and positive STRIDE")
    return parts[0], start, end, stride


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--subject", required=True)
    parser.add_argument("--source", required=True, help="Approved source identifier")
    parser.add_argument("--root", required=True, help="Registered scene object at ground/contact")
    parser.add_argument("--target-height", type=float, required=True, help="Fixed aim above root, metres")
    parser.add_argument("--radius", type=float, required=True)
    parser.add_argument("--lens", type=float, default=54)
    parser.add_argument("--front", type=float, default=0, help="Degrees clockwise from scene -Y")
    parser.add_argument("--elevation", type=float, default=12)
    parser.add_argument("--directions", type=int, choices=(8, 16), default=8)
    parser.add_argument("--size", type=int, default=640)
    parser.add_argument("--clip", type=clip_spec, action="append", required=True)
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:])
    if args.radius <= 0 or args.size < 32 or abs(args.elevation) >= 90:
        parser.error("Require positive radius, size >= 32 and elevation strictly between -90 and 90")
    if len({c[0] for c in args.clip}) != len(args.clip):
        parser.error("Clip IDs must be unique")

    scene = bpy.context.scene
    root = scene.objects.get(args.root)
    if root is None:
        parser.error(f"Unknown root object {args.root}")
    output = args.output.resolve()
    output.mkdir(parents=True, exist_ok=False)
    # Use the source lighting and material setup and a dedicated fixed lens.
    data = bpy.data.cameras.new("Directional sprite camera")
    data.lens = args.lens
    data.clip_end = max(100, args.radius * 4)
    camera = bpy.data.objects.new(data.name, data)
    scene.collection.objects.link(camera)
    scene.camera = camera
    scene.render.film_transparent = True
    scene.render.resolution_x = scene.render.resolution_y = args.size
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.color_depth = "8"
    scene.render.use_file_extension = True
    fps = scene.render.fps / scene.render.fps_base
    tilt = math.radians(args.elevation)
    manifest = {"subject": args.subject, "source": args.source,
                "canvas": [args.size, args.size], "projection": "perspective",
                "lens": args.lens, "elevation": args.elevation, "clips": []}

    for name, start, end, stride in args.clip:
        frames = list(range(start, end + 1, stride))
        scene.frame_set(start)
        origin = root.matrix_world.translation.copy()
        target = origin + Vector((0, 0, args.target_height))
        clip = {"id": name, "frameCount": len(frames), "fps": fps / stride,
                "duration": len(frames) * stride / fps, "views": []}
        for i in range(args.directions):
            degrees = i * 360 / args.directions
            angle = math.radians(degrees + args.front)
            offset = Vector((math.sin(angle) * math.cos(tilt),
                             -math.cos(angle) * math.cos(tilt), math.sin(tilt))) * args.radius
            camera.location = target + offset
            camera.rotation_euler = (target - camera.location).to_track_quat("-Z", "Y").to_euler()
            bpy.context.view_layer.update()
            uv = world_to_camera_view(scene, camera, origin)
            view = {"azimuth": degrees, "pivot": [uv.x, 1 - uv.y], "frames": []}
            for phase, frame in enumerate(frames):
                scene.frame_set(frame)
                relative = Path(name) / f"{i:02d}" / f"{phase:04d}.png"
                dest = output / relative
                dest.parent.mkdir(parents=True, exist_ok=True)
                scene.render.filepath = str(dest)
                bpy.ops.render.render(write_still=True)
                view["frames"].append(relative.as_posix())
            clip["views"].append(view)
        manifest["clips"].append(clip)
    (output / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
