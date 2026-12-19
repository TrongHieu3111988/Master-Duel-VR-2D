"""Run in Blender background mode with --python-exit-code 1 --python qa/checks/blender251.py -- output-directory."""
import bpy, json, pathlib, sys, math
out=pathlib.Path(sys.argv[-1])
report={}
for rider in ['Yukira','Agoni']:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    assert bpy.ops.import_scene.gltf(filepath=str(out/(rider+'-25.glb')))=={'FINISHED'}
    objs=bpy.context.scene.objects
    rigs=[o for o in objs if o.type=='ARMATURE']
    meshes=[o for o in objs if o.type=='MESH']
    assert rigs and meshes
    names={b.name for o in rigs for b in o.data.bones}
    fingers=[n for n in names if any(w in n for w in ('HandIndex','HandMiddle','HandRing','HandPinky','HandThumb'))]
    assert len(fingers)>=30
    actions=list(bpy.data.actions)
    assert any('synchro' in a.name.lower() for a in actions)
    if rider=='Agoni':
        assert any('swept locks' in o.name for o in meshes)
    # Force both rig and blendshape drivers onto the same exported take.
    shape_keys=[o.data.shape_keys for o in meshes if o.data.shape_keys]
    drivers=[*rigs,*shape_keys]
    for driver in drivers:
        a=driver.animation_data
        assert a,driver.name
        clips={t.name:t.strips[0].action for t in a.nla_tracks if t.strips}
        target=next((v for k,v in clips.items() if k.startswith('synchro')),None)
        if not target and a.action and a.action.name.startswith('synchro'):target=a.action
        assert target,(driver.name,list(clips))
        a.use_nla=False
        a.action=target
    traces=[]
    for f in (1,13,27,43):
        bpy.context.scene.frame_set(f)
        traces.append([float(k.value) for key in shape_keys for k in key.key_blocks])
        dg=bpy.context.evaluated_depsgraph_get()
        for o in meshes:
            m=o.evaluated_get(dg)
            assert all(math.isfinite(v) for p in m.bound_box for v in p)
    delta=max(max(a)-min(a) for a in zip(*traces))
    assert delta>.01,delta
    bpy.context.scene.frame_start=0
    bpy.context.scene.frame_end=62
    bpy.context.scene.frame_set(0)
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=str((out/(rider+'-251.blend')).resolve()))
    report[rider]=dict(morphRange=delta,rigs=len(rigs),bones=len(names),fingers=len(fingers),meshes=len(meshes),
        vertices=sum(len(o.data.vertices) for o in meshes),shapeKeyMeshes=sum(o.data.shape_keys is not None for o in meshes),
        actions=[a.name for a in actions],frames=[1,13,27,43])
(out/'blender-check.json').write_text(json.dumps(report,indent=2))
