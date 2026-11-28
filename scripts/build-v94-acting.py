"""Bake landmark-registered in-betweens from a single upper-body cel at a time."""
from pathlib import Path
import itertools
import json
import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates
from scipy.interpolate import RBFInterpolator

root = Path(__file__).resolve().parents[1] / 'build/hd2d/assets'
metadata = {}
for folder, name in [('v92', 'sprites'), ('v93', 'riding-poses')]:
    for key, rect in json.loads((root/folder/(name+'.json')).read_text())['poses'].items():
        metadata[key] = (rect, root/folder/(key+'.webp'))

# Eye, shoulders, action elbow, action wrist, grip wrist, pelvis, hair/cloth.
anchors = {
 'a-y': {
  'idle':[(380,170),(338,231),(509,243),(241,253),(130,309),(475,353),(450,300),(580,72)],
  'prep':[(380,170),(338,231),(509,243),(275,249),(183,231),(475,353),(450,300),(580,72)],
  'gesture':[(379,168),(337,222),(509,243),(226,222),(120,191),(475,352),(450,300),(580,72)],
  'chant':[(417,145),(350,193),(523,235),(295,151),(267,33),(478,354),(450,300),(583,54)],
  'reaction':[(448,64),(365,140),(532,127),(280,215),(128,312),(476,351),(466,306),(595,37)],
  'accel':[(351,268),(315,275),(491,269),(221,271),(128,311),(475,353),(438,322),(589,109)],
  'brake':[(383,46),(340,109),(511,107),(265,204),(130,310),(475,353),(450,308),(523,-51)],
  'bank-left':[(253,183),(242,239),(467,235),(203,261),(130,309),(475,353),(437,304),(515,72)],
  'bank-right':[(610,186),(453,203),(646,256),(260,260),(129,312),(476,353),(541,311),(420,74)]},
 'a-a': {
  'idle':[(428,157),(327,199),(558,195),(238,248),(120,299),(494,370),(446,322),(477,64)],
  'prep':[(428,157),(327,199),(558,195),(261,250),(194,224),(494,370),(446,322),(477,64)],
  'gesture':[(425,153),(326,192),(551,190),(242,209),(116,188),(492,370),(446,322),(477,64)],
  'reaction':[(511,101),(405,151),(609,164),(260,234),(136,305),(494,372),(480,320),(557,-4)],
  'talk':[(442,16),(392,77),(562,106),(255,201),(134,299),(485,370),(463,313),(493,-67)],
  'accel':[(354,267),(282,239),(524,260),(199,264),(112,305),(495,374),(438,326),(403,171)],
  'brake':[(480,40),(398,109),(614,124),(255,203),(127,300),(491,369),(468,316),(518,-60)],
  'bank-left':[(223,172),(204,219),(471,208),(169,258),(120,306),(490,368),(418,320),(290,69)],
  'bank-right':[(607,178),(507,179),(669,221),(254,244),(117,307),(484,369),(519,315),(651,78)]},
 'b-y': {
  'idle':[(462,115),(390,157),(469,174),(518,238),(588,306),(588,306),(424,261),(234,116)],
  'prep':[(462,115),(391,157),(469,169),(496,232),(542,194),(588,306),(424,258),(234,116)],
  'gesture':[(462,115),(391,157),(465,165),(552,176),(651,143),(588,306),(424,258),(234,116)],
  'chant':[(434,103),(373,150),(447,139),(482,111),(520,17),(589,325),(420,266),(240,119)],
  'reaction':[(486,83),(405,144),(477,153),(535,238),(598,338),(598,338),(424,271),(255,99)],
  'accel':[(494,234),(402,238),(501,242),(539,271),(598,326),(598,326),(444,283),(250,179)],
  'brake':[(443,13),(397,101),(478,98),(533,228),(602,332),(602,332),(424,263),(247,107)],
  'bank-left':[(311,129),(319,147),(427,175),(505,223),(578,292),(578,292),(407,253),(188,135)],
  'bank-right':[(552,112),(469,146),(548,166),(572,226),(592,305),(592,305),(429,267),(316,126)]},
 'b-a': {
  'idle':[(303,121),(269,177),(393,177),(518,213),(592,225),(117,325),(471,251),(365,75)],
  'prep':[(304,121),(269,176),(395,177),(548,225),(606,152),(117,325),(471,251),(366,75)],
  'gesture':[(401,115),(322,164),(476,180),(551,187),(675,131),(117,325),(476,250),(372,75)],
  'reaction':[(524,32),(421,91),(526,102),(598,165),(667,271),(115,347),(485,268),(611,14)],
  'talk':[(370,17),(324,113),(451,132),(542,213),(594,231),(118,332),(471,259),(458,-27)],
  'accel':[(241,241),(227,233),(400,219),(505,238),(602,262),(112,339),(477,253),(318,151)],
  'brake':[(390,8),(338,94),(464,123),(546,216),(590,235),(117,339),(467,259),(444,-36)],
  'bank-left':[(186,65),(210,128),(402,126),(535,217),(607,246),(113,330),(451,256),(257,13)],
  'bank-right':[(651,72),(533,122),(635,130),(672,208),(690,239),(116,330),(472,258),(628,13)]},
}

def bake(key, begin, end, fractions, bounds):
    points0 = np.array(anchors[key][begin], dtype=float)
    points1 = np.array(anchors[key][end], dtype=float)
    if key == 'b-y':
        for points in (points0, points1):
            if np.linalg.norm(points[4]-points[5]) < 3:
                points[4] -= [15,21]
    left,top,width,height = bounds
    scale = .49
    ow,oh = round(width*scale),round(height*scale)
    gx,gy = np.meshgrid(np.arange(ow)/scale+left,np.arange(oh)/scale+top)
    grid = np.stack((gx.ravel(),gy.ravel()),axis=-1)
    corners = np.array(list(itertools.product([left-95,left+width+95],[top-95,top+height+95])))
    pinned = np.vstack((corners,[left+width*.29,top+height+37],[left+width*.62,top+height+37]))
    for u in fractions:
        source = begin if u < .51 else end
        source_points = points0 if u < .51 else points1
        target = (1-u)*points0+u*points1
        fn = RBFInterpolator(np.vstack((target,pinned)),
                             np.vstack((source_points-target,np.zeros_like(pinned))),
                             smoothing=85,kernel='thin_plate_spline')
        flow = fn(grid).reshape((oh,ow,2))
        x,y,w,h = metadata[key+'-'+source][0]
        with Image.open(metadata[key+'-'+source][1]) as image:
            raw = np.asarray(image.convert('RGBA'),dtype=np.float32)
        raw[:,:,:3] *= raw[:,:,3:]/255
        ix = (gx+flow[:,:,0]-x)*raw.shape[1]/w
        iy = (gy+flow[:,:,1]-y)*raw.shape[0]/h
        result = np.stack([map_coordinates(raw[:,:,ch],[iy,ix],order=1,mode='constant') for ch in range(4)],axis=2)
        result[:,:,:3] *= 255/np.maximum(1,result[:,:,3:])
        yield Image.fromarray(np.uint8(np.clip(result,0,255)))

out = root/'v94'
crossings = [.18,.36,.58,.79]
manifest = {}
for key,poses in anchors.items():
    transitions = [('idle',phase) for phase in poses if phase not in ('idle','gesture')]+[('prep','gesture')]
    dims = [metadata[key+'-'+phase][0] for phase in poses]
    left = min(x for x,y,w,h in dims)-6
    top = min(y for x,y,w,h in dims)-6
    width = max(x+w for x,y,w,h in dims)-left+6
    height = {'a-y':443,'a-a':452,'b-y':392,'b-a':444}[key]-top
    bounds = [left,top,width,height]
    frames = [list(bake(key,a,b,crossings,bounds)) for a,b in transitions]
    w,h = frames[0][0].size
    sheet = Image.new('RGBA',(w*4,h*len(frames)))
    for j,row in enumerate(frames):
        for i,image in enumerate(row):
            sheet.paste(image,(i*w,j*h))
    sheet.save(out/(key+'-transitions.webp'),quality=86,method=5)
    manifest[key] = dict(bounds=bounds, cell=[w,h], frames=crossings, rows={a+':'+b:i for i,(a,b) in enumerate(transitions)})
(out/'transitions.json').write_text(json.dumps(manifest,indent=2)+'\n')
