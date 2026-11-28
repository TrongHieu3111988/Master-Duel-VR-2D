"""Copy complete QA evidence into the hosted review and inventory its media."""
from pathlib import Path
import json
import os
import shutil
import subprocess

root = Path(__file__).resolve().parents[1]
source = Path(os.environ['MDVR_QA_OUTPUT'])
review = root/'build/hd2d/review/v94'
artifacts = {}
for clip in [*(f'Benchmark-{item}' for item in ('A','B','C','D','E','F','G','H','I-A','I-B','J')),
             'Compare-A','Compare-B','Compare-Ogre']:
    filename = clip+'.mp4'
    path = source/filename
    probe = json.loads(subprocess.check_output(['ffprobe','-v','error','-show_format',
        '-show_streams','-of','json',str(path)],text=True))
    video = next(stream for stream in probe['streams'] if stream['codec_type']=='video')
    if float(probe['format']['duration'])<5 or video['r_frame_rate']!='24/1':
        raise ValueError(f'{filename} failed video validation')
    shutil.copyfile(path,review/filename)
    artifacts[filename] = {
        'duration':round(float(probe['format']['duration']),4),
        'width':video['width'],'height':video['height'],'fps':24,
        'audio':any(stream['codec_type']=='audio' for stream in probe['streams']),
        'bytes':path.stat().st_size,
    }
(review/'capture-manifest.json').write_text(json.dumps(artifacts,indent=2)+'\n')
