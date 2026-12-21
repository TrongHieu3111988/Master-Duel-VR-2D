"""Run blender --background --factory-startup --python-exit-code 1 -P qa/exchange27.py -- /path/to/dcc"""
import bpy,sys,json,math
from pathlib import Path
dest=Path(sys.argv[-1]).resolve()
report={}
for name in ['Yukira','Agoni']:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene
    scene.render.fps=24
    bpy.ops.import_scene.gltf(filepath=str(dest/(name+'-27.glb')),bone_heuristic='BLENDER')
    arm=max([x for x in scene.objects if x.type=='ARMATURE'],key=lambda x:len(x.data.bones))
    eyes=['eyeBase_L','eyeBase_R'] if name=='Agoni' else ['Character1_LeftEye','Character1_RightEye']
    clips=arm.animation_data.nla_tracks
    print(name,arm.name,list(clips.keys()),flush=True)
    track=next(c for c in clips if c.name.lower().startswith('synchro'))
    action=track.strips[0].action
    arm.animation_data.action=action
    for t in clips:t.mute=True
    for m in scene.objects:
        if m.type!='MESH' or not m.data.shape_keys:continue
        anim=m.data.shape_keys.animation_data
        if not anim:continue
        for c in anim.nla_tracks:
            c.mute=True
            if c.name.lower().startswith('synchro'):anim.action=c.strips[0].action
    scene.frame_start=int(action.frame_range[0])
    scene.frame_end=int(action.frame_range[1])
    counters={}
    for eye in eyes:
        count=0
        for m in scene.objects:
            if m.type!='MESH' or eye not in m.vertex_groups:continue
            group=m.vertex_groups[eye].index
            count+=sum(any(w.group==group and w.weight>.2 for w in v.groups) for v in m.data.vertices)
        assert count>8,(eye,count)
        counters[eye]=count
    poses=[]
    for step in range(9):
        f=round(scene.frame_start+(scene.frame_end-scene.frame_start)*step/8)
        scene.frame_set(f)
        poses.append(dict(frame=f,eyes=[list(arm.pose.bones[e].matrix_basis.to_quaternion()) for e in eyes]))
    for i,e in enumerate(eyes):
        assert max(abs(p['eyes'][i][j]-poses[0]['eyes'][i][j]) for j in range(4) for p in poses)>.001,e
    report[name]=dict(eyeVertices=counters,actions=list(clips.keys()),synchro=poses)
    scene.frame_set(22)
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(compress=True,filepath=str(dest/(name+'-27.blend')))
(dest/'blender-eye-check.json').write_text(json.dumps(report,indent=2))
