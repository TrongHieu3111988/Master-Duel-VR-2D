"""Measure visible alpha bounds without resaving the production cutouts."""
from pathlib import Path
import hashlib
import json
from PIL import Image

root = Path(__file__).resolve().parents[1] / 'build/hd2d'
source = json.loads((root / 'data/registry.json').read_text())
heights = {
    8770: ('medium',2.65),20206: ('utility',1.0),22523: ('medium',2.90),
    20500: ('utility',1.48),22119: ('large',3.70),9455: ('utility',.94),
    11708: ('medium',1.72),22116: ('medium',2.62),22118: ('medium',2.78),
    16386: ('boss',6.20),12950: ('medium',1.86),16191: ('medium',2.10),
    22143: ('boss',6.62),17762: ('large',4.72),13587: ('medium',1.95),
    7687: ('medium',2.21),13868: ('large',4.86),21903: ('utility',1.28),
    11620: ('medium',2.06),18788: ('medium',2.46),18825: ('giant',7.73),
    11384: ('large',3.77),8732: ('giant',8.25),21355: ('large',4.3),
    22310: ('large',3.55),21904: ('medium',2.0),7734: ('giant',7.35),9279: ('medium',1.93),
}
cards = {}
for card in source['cards']:
    cid = card['id']
    if cid not in heights:
        continue
    category, height = heights[cid]
    asset = root / card['hologram'] if card['hologram'] else None
    row = dict(name=card['name'], category=category, worldHeight=height, fieldHeight=height,
               emergenceHeight=height, heroHeightFraction=.82 if category in ('giant','boss') else .72,
               anchor=[.5,1], flightAnchor=[.5,.52], animationProfile=card['animationProfile'],
               formationSlot='owner-relative', artwork=card['hologram'], approval=card['approval'])
    if asset and asset.exists():
        with Image.open(asset) as im:
            alpha = im.convert('RGBA').getchannel('A')
            bounds = alpha.point(lambda x: 255 if x >= 16 else 0).getbbox()
            l,t,r,b = bounds
            row.update(sourceSize=im.size, alphaBounds=bounds, padding=[l,t,im.width-r,im.height-b],
                       worldWidth=round(height*(r-l)/(b-t),4), sha256=hashlib.sha256(asset.read_bytes()).hexdigest())
    else:
        row.update(worldWidth=round(height*.72,4), missingCutout=True)
    cards[cid] = row
(root / 'data/v94-hologram-scales.json').write_text(json.dumps(
    dict(riderHeight=2.3, units='metres', status='Provisional cinematic calibration; not official dimensions',cards=cards),
    indent=2, ensure_ascii=False)+'\n')
