"""Assemble supplied Golden artwork and same-timecode runtime captures for review."""
import os
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

root = Path(__file__).resolve().parents[1]
out = Path(os.environ['MDVR_QA_OUTPUT'])
family = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
small = ImageFont.truetype(family, 18)
heads = ImageFont.truetype(family, 25)
w, h = 832, 468
for camera, source in [('A', 'first'), ('B', 'second')]:
    reference = root/'build/hd2d/assets/v91'/('reference-'+source+'.webp')
    targets = [
        (reference, 'Golden Reference', 'Owner visual target'),
        (out/f'v93-{camera.lower()}-219.5.jpg', 'V9.3', 'Canvas environment'),
        (out/f'v94-{camera.lower()}-219.5.jpg', 'V9.4', 'WebGL2 highway with 2D riders'),
    ]
    image = Image.new('RGB', (w*3+72,h+111), '#0a1729')
    draw = ImageDraw.Draw(image)
    draw.text((18, 12), f'CAMERA {camera}  /  RUNTIME 03:39.50', font=heads, fill='#a6f1f7')
    for i,(file,title,caption) in enumerate(targets):
        x = 18+i*(w+18)
        draw.text((x,54), title, font=small, fill='#e3f6f8')
        panel = Image.open(file).convert('RGB').resize((w,h), Image.Resampling.LANCZOS)
        image.paste(panel, (x,79))
        draw.text((x,h+84),caption,font=small,fill='#a6bfd0')
    image.save(out/('Golden-Comparison-'+camera+'.jpg'),quality=90,optimize=True)
