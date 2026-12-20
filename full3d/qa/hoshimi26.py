"""Hoshimi Quay. From the project directory:
blender -b --factory-startup --python-exit-code 1 -P qa/hoshimi26.py -- /path/to/review-directory

Metric Z-up, street faces -Y. The interchange passes over the lower east wing.
The editable file contains named sections. Only the export is batched.
"""
import bpy, sys, math, pathlib
from math import sin, cos, pi
from mathutils import Vector
from PIL import Image, ImageDraw

out=pathlib.Path(sys.argv[-1]).resolve()
out.mkdir(parents=True,exist_ok=True)
project=pathlib.Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
# One original architectural trim atlas, no external textures or font dependencies.
atlas=Image.new('RGB',(1024,512),'#10162d')
g=ImageDraw.Draw(atlas)
tiles={}
def rect(x,y,w,h,c):
    g.rectangle((x,y,x+w-1,y+h-1),fill='#'+c)
def tile(key,x,y,w,h):
    tiles[key]=[(x+3)/1024,1-(y+h-3)/512,(x+w-3)/1024,1-(y+3)/512]
for i,(k,c) in enumerate(dict(ink='151a36',indigo='323855',steel='4c5a83',pearl='bbc3d4',cyan='41edff',sun='ffc882',pink='ff4c83',white='edf9ff').items()):
    x=128*i
    rect(x,0,128,64,c)
    tile(k,x+32,0,64,64)
for i in range(4):
    x=i*256;tile('bay'+str(i),x,64,256,128)
    rect(x,64,256,128,'0e1a39')
    for j in range(4):
        l=x+64*j+3
        lit=(i+j*2)%5
        rect(l,68,58,118,['172444','365897','955775','235076','534462'][lit])
        rect(l+3,72,55,20,['243451','6783b8','ca8d88','4d84ac','a08072'][lit])
        rect(l+2,91,54,90,['141f3f','37578c','74516d','204077','53486e'][lit])
        rect(l+9,84,40,4,['596783','bee3ff','ffe2a8','75e3ff','ffefc3'][lit])
        for z in range(5):rect(l+3,110+4*z,51,2,'2b385c')
        rect(l+7+(i*3+j)%16,146,25,25,'131e3c')
        rect(l+2,166,55,13,'162041')
        rect(l,182,55,2,'6598ae')
        rect(l,69,1,118,'6078ac')
        rect(l+28,68,2,116,'192442')
tile('plant',0,192,256,128)
for x in range(0,256,64):
    rect(x,192,62,128,'354360')
    rect(x+6,201,51,96,'0c1632')
    for y in range(204,296,6):rect(x+8,y,47,3,'4d567b')
    rect(x+11,302,42,4,'ffdb93')
tile('door',256,192,256,128)
rect(260,196,248,120,'314764')
for i in range(4):
    x=261+62*i
    rect(x+2,200,56,112,'131d40')
    rect(x+4,203,52,87,'3e6d97')
    rect(x+7,214,46,5,'93fbff')
    rect(x+15,238,38,49,'20426e')
    rect(x,260,58,4,'ffbc68')
    rect(x+4,295,52,12,'1d304b')
tile('steps',512,192,512,128)
for j in range(12):
    rect(512,195+j*10,512,6,'464d72')
    rect(512,195+j*10,512,1,'dfb67b')
for i in range(2):rect(512+i*500,192,11,128,'9cd9ee')
# Original five-unit wayfinding type.
letters={'H':'999f999','O':'6999996','S':'788611e','I':'e44444e','M':'9ff9999','Q':'69999b7','U':'9999996','A':'699f999','Y':'9996444'}
def label(word,left,color):
    for n,char in enumerate(word):
        if char==' ':continue
        for j,row in enumerate(letters[char]):
            for i in range(4):
                if int(row,16)&(8>>i):
                    rect(left+n*64+12*i,365+16*j,12,16,color)
tile('sign',0,320,1024,192)
rect(6,326,1012,180,'14203f');rect(12,330,1000,4,'3eeaff')
rect(12,498,1000,5,'6774ad')
for y in (344,368,392):
    g.polygon([(29,y),(146,y+34),(146,y+49),(29,y+15)],fill='#fb6288')
rect(75,423,24,57,'8cf5ff')
label('HOSHIMI',187,'b3f3ff');label('QUAY',710,'ffda8b')
# Bake emission response to the same UV islands. Metal trim, dark louvers,
# curtain walls, light strips and signs now share one draw per resident LOD.
emission=Image.new('RGB',atlas.size)
for key,(u,v,w,h) in tiles.items():
    box=(round(u*1024)-3,round((1-h)*512)-3,round(w*1024)+3,round((1-v)*512)+3)
    gain=1 if key in ('sign','sun','white','cyan','pink') else .58 if key.startswith('bay') or key=='door' else .31
    island=atlas.crop(box).point(lambda value:int(gain*value))
    emission.paste(island,box)
m=bpy.data.materials.new('QuayTrim')
m.use_nodes=True;m.use_backface_culling=True
tree=m.node_tree;bs=tree.nodes.get('Principled BSDF')
bs.inputs['Metallic'].default_value=.19
bs.inputs['Roughness'].default_value=.42
bs.inputs['Emission Strength'].default_value=1.39
for i,(tex,slot) in enumerate([(atlas,'Base Color'),(emission,'Emission Color')]):
    dest=out/('QuayTrim-'+str(i)+'.png')
    tex.save(dest)
    image=bpy.data.images.load(str(dest));image.pack();image.filepath='//'+dest.name
    node=tree.nodes.new('ShaderNodeTexImage');node.image=image;node.location=(-460,260-i*300)
    tree.links.new(node.outputs['Color'],bs.inputs[slot])
materials=[m]
verts=[];faces=[];data=[]
def face(ids,k):
    faces.append(ids);data.append(k)
def ring(bottom,top,k,cap=False):
    n=len(bottom);p=len(verts)
    verts.extend(bottom);verts.extend(top)
    for j in range(n):
        a=p+j;b=p+(j+1)%n
        face((a,b,b+n,a+n),k if type(k)==str else k[j%len(k)])
    if cap is True or cap=='base':
        face(tuple(reversed(range(p,p+n))), 'indigo')
    if cap is True or cap in ('top','plant'):
        face(tuple(range(p+n,p+2*n)), 'plant' if cap=='plant' else 'steel')
def panel(a,b,h,k):
    p=len(verts);verts.extend([a,b,(b[0],b[1],b[2]+h),(a[0],a[1],a[2]+h)]);face((p,p+1,p+2,p+3),k)
def section(name,detail=False):
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces)
    assert not mesh.validate()
    mesh.update()
    obj=bpy.data.objects.new(('Near_' if detail else 'Shell_')+name,mesh)
    scene.collection.objects.link(obj)
    for m in materials:mesh.materials.append(m)
    uv=mesh.uv_layers.new(name='Trim')
    for f,k in zip(mesh.polygons,data):
        assert f.area>1e-7
        f.material_index=0
        x,y,u,v=tiles[k]
        for i,l in enumerate(f.loop_indices):
            uv.data[l].uv=([(x,y),(u,y),(u,v),(x,v)][i] if len(f.vertices)==4 else ((x+u)/2+.015*cos(2*pi*i/len(f.vertices)),(y+v)/2+.02*sin(2*pi*i/len(f.vertices))))
    verts.clear();faces.clear();data.clear()
def beam(a,b,w,k,d=None,cap=True):
    a,b=Vector(a),Vector(b);axis=(b-a).normalized()
    U=Vector((0,0,1) if abs(axis.z)<.98 else (0,1,0)).cross(axis).normalized()
    V=axis.cross(U)*(d or w)*.5
    U*=w*.5
    pts=lambda p:[tuple(p+o) for o in [-U-V,U-V,U+V,V-U]]
    ring(pts(a),pts(b),k,cap)
def chamfer(x,y,w,d,c,z):
    return [(x+a,y+b,z) for a,b in [(-w+c,-d),(w-c,-d),(w,-d+c),(w,d-c),(w-c,d),(-w+c,d),(-w,d-c),(-w,-d+c)]]
def extrusion(x,y,w,d,c,z,h,k,cap=True):
    ring(chamfer(x,y,w,d,c,z),chamfer(x,y,w,d,c,z+h),k,cap)
# Flood defence, service levels, recessed retail concourse and cantilevered public deck
extrusion(0,.3,18,6.6,2.2,-26,18,'ink',False)
for i in range(2):
    z=-8+4*i
    extrusion(0,.3,18,6.5,2,z,3.52,'plant' if i==0 else 'bay2',False)
    extrusion(0,.3,18.4,6.8,2,z+3.52,.48,'steel')
extrusion(0,-.4,18.8,8.1,2.9,0,.46,'indigo')
extrusion(0,-.4,18.82,8.13,2.9,.33,.09,'sun',False)
section('Seawall')
extrusion(0,1,17.6,5.6,2.3,.46,4.9,'bay1',False)
for j in (-1,1):
    x=9*j
    extrusion(x,.1,5.5,5.35,1.5,.46,4.85,'bay2',False)
    panel((x-3,-5.27,.46),(x+3,-5.27,.46),4,'door')
    beam((x-4,-5.52,4.67),(x+4,-5.52,4.67),.27,'sun')
extrusion(0,0,18,6.5,1.8,5.36,.58,'indigo')
extrusion(0,0,18.1,6.6,1.8,5.65,.13,'pink',False)
extrusion(0,.45,17.6,6.35,2.5,5.94,4.1,['bay2','bay0','bay3','bay2','bay0','bay3','bay3','bay1'],False)
extrusion(0,.48,18.1,6.9,2.25,10.04,.49,'steel')
section('Retail_Terrace')
# Profiled awning with soffit lighting, wing tips and diagonal cantilevers.
def arc(i,row):
    t=i/20
    x=(t-.5)*36
    rise=1.28*math.sin(t*2*pi+.67)
    y,z=[(-5.5,5.35),(-8.7,5.78),(-9.68,6.23),(-9.59,6.42),(-8.61,6.59),(-5.5,6.1)][row]
    return (x,y+.7*(abs(t-.5)*2)**4,z+rise*(1 if 1<=row<=4 else .08))
for i in range(20):
    pts=lambda idx:[arc(idx,k) for k in (0,1,2,3,4,5)]
    ring(pts(i+1),pts(i),['indigo','steel','cyan','pearl','indigo','ink'],'base' if i==19 else 'top' if i==0 else False)
section('Origami_Canopy')
for j in range(9):
    x=(j-4)*4
    beam((x,-6.2,-19),(x,-6.2,.2),.55,'steel',.81,cap=False)
    beam((x,-6.6,-7),(x,-6.6,-.4),.12,'cyan')
    beam((x,-6.9,.45),(x,-6.3,5.48),.29,'pearl',cap=False)
    beam((x,-6.72,2.55),arc(round(10+x/1.8),1),.19,'steel')
    beam((x,-6.2,.34),(x,-6.2,10.12),.22,'steel',cap=False)
    beam((x,-6.2,6.21),(x,-6.72,9.9),.16,'sun')
for i in range(13):
    beam((-15+i*2.5,-8.25,.46),(-15+i*2.5,-8.25,1.54),.072,'pearl',cap=False)
beam((-15.3,-8.25,1.54),(15.3,-8.25,1.54),.086,'pearl')
for s in (1,-1):
    x=17.9*s
    beam((x,-4,5.5),(x,4,5.5),.24,'cyan')
    beam((x,-4,10.31),(x,4,10.31),.16,'sun')
section('Cantilever_Bay',True)
# Two inward angled station nameboards visible along both approaches
for sign in (-1,1):
    a,b=sorted([(sign*4,-8.45,6.75),(sign*17,-5.97,6.75)])
    panel(a,b,2.51,'sign')
    for x,y,z in (a,b):beam((x,y,z),(x,-5.2,9.9),.19,'indigo')
    for z in (6.65,9.37):beam((*a[:2],z),(*b[:2],z),.18,'pearl')
    x=18.47*sign
    panel((x,-5.4*sign,6.41),(x,5.4*sign,6.41),2.13,'sign')
    for y in (-4,4):
        beam((x,y,6.26),(x,y,9.2),.13,'steel')
        beam((x,y,9.2),(sign*17.1,y,9.55),.19,'steel')
section('Directory')
# Tower. 4-m storey grid, alternating belt terraces and folded brows. East
# roof reserved for crossing above the plaza. Keep the lift bank to west.
def tower(z,p=0):
    t=(z-10)/48
    x=-9+2.25*t
    w=7.8-1.25*t+p
    d=6.6-.9*t+p
    arr=chamfer(x,.45,w,d,2.25,z)
    return [arr[0],(x,-d-.51,z),arr[1],arr[2],(x+w+.55,.45,z),arr[3],arr[4],(x,d+1.18,z),arr[5],arr[6],(x-w-.41,.45,z),arr[7]]
for lvl in range(11):
    h=10.53+4*lvl
    ring(tower(h),tower(h+3.37),['bay'+str((i+lvl*3+i//2)%4) for i in range(12)])
    reach=.78 if lvl%3==1 else .12
    if reach<.5:
        ring(tower(h+3.37),tower(h+4),'steel' if lvl%2 else 'indigo')
        continue
    ring(tower(h+3.37),tower(h+3.53,reach),'steel')
    ring(tower(h+3.53,reach),tower(h+3.74,reach),'sun' if lvl%3==1 else 'indigo')
    ring(tower(h+3.74,reach),tower(h+4),'ink')
section('Quay_Loft')
for idx in (0,2,3,5,6,8,9,11):
    beam(tower(10.52,.21)[idx],tower(54.53,.21)[idx],.39,'pearl',cap=False)
for idx in (1,4,7,10):
    beam(tower(10.52,.26)[idx],tower(54.53,.26)[idx],1.1,'indigo',1.15)
    beam(tower(10.52,.88)[idx],tower(54.53,.88)[idx],.15,'cyan')
# Long illuminated blade sheaf, bolted to the atrium spine.
for sign in (-1,1):
    p=lambda y,z:(-9+2.25*(z-10)/48+sign*(7.8-1.25*(z-10)/48+1.2),y,z)
    hold=[p(-2,13),p(4,25),p(4,39),p(-3,54)]
    for u,v in zip(hold,hold[1:]):
        beam(u,v,.74,'steel',.8)
        beam((u[0]+sign*.5,*u[1:]),(v[0]+sign*.5,*v[1:]),.18,'pink')
section('Spine')
ring(tower(54.53),tower(55.4,1.5),'pearl')
ring(tower(55.4,1.5),tower(55.68,1.51),'cyan')
ring(tower(55.68,1.51),tower(56.61,.23),'plant',True)
def peak(i):
    x,y,z=tower(56.61,.2)[i];return (x+1.8,y,63+1.22*y+.38*(x+7))
for i in range(12):
    a,b=peak(i),peak((i+1)%12)
    v=tower(56.61,.2)
    if i%3!=1:
        j=len(verts);verts.extend([v[i],v[(i+1)%12],b,a]);face((j,j+1,j+2,j+3),'indigo' if i%3==0 else 'steel')
    beam(v[i],a,.23,'pearl')
    beam(a,b,.2,'cyan')
extrusion(-7,1,4,3,1,56.64,3.2,'plant')
section('Wind_Crown')
# Folded wind vanes, with lit tips. Anchor them to alternating crown posts.
for i in (0,3,5,8):
    x,y,z=peak(i)
    edge=1.5+.7*(i%3)
    beam((x,y,z-.4),(x+.29*edge,y,z+edge),.24,'steel',.44)
    beam((x+.29*edge,y,z+edge),(x+.36*edge,y,z+1.23*edge),.18,'pink',.28)
section('Roof_Vanes')
# Chamfered glass ticket vestibule, skylight cap and illuminated stile.
extrusion(0,-5.86,3.65,1.28,.74,.46,4.48,['door','bay3','bay2','ink'],False)
extrusion(0,-5.86,3.79,1.35,.68,4.94,.37,'pearl')
for side in (-1,1):
    x=side*2.91
    beam((x,-7.19,.46),(x,-7.19,4.94),.12,'cyan')
    beam((x*.35,-7.17,.46),(x*.35,-7.17,4.94),.1,'indigo')
section('Ticket_Hall')
# V-section portal frames support the projecting soffit over the two entries.
for side in (-1,1):
    x=9*side
    for direction in (-1,1):
        foot=(x+direction*3.27,-6.95,.46)
        beam(foot,(x+direction*2.4,-6.94,4.6),.24,'pearl',.34)
        beam(foot,(x+direction*4.7,-6.86,5.38),.27,'steel',.38)
        beam((foot[0],-7.08,.6),(x+direction*2.43,-7.08,4.57),.065,'sun',.16)
    beam((x-2.61,-6.94,4.6),(x+2.61,-6.94,4.6),.22,'pearl',.32)
    beam((x-2.43,-7.07,4.47),(x+2.43,-7.07,4.47),.084,'cyan',.18)
    for dx in (-2.4,2.4):beam((x+dx,-6.94,4.6),(x+dx,-5.22,5.18),.24,'steel')
section('Transit_Gates',True)
# Air handling units. The louvre and fan grille live in the trim sheet.
for x in (4,10):
    extrusion(x,1,2.31,3.36,.42,10.53,1.5,'plant','plant')
    for y in (-.4,2.4):
        port=lambda r,z:[(x+r*cos(a*pi/4),y+r*sin(a*pi/4),z) for a in range(8)]
        ring(port(1.21,12.03),port(1.13,12.27),'steel')
        ring(port(1.13,12.27),port(.94,12.27),'cyan')
        ring(port(.94,12.27),port(.94,12.03),'ink')
    beam((x-2.1,-2.36,11.95),(x+2.1,-2.36,11.95),.12,'sun')
section('Ventilation',True)
for i in range(12):
    x=(i-5.5)*2.7
    beam((x,-5.95,5.97),(x,-5.95,10),.077,'indigo',cap=False)
    beam((x,-5.97,9.54),(x+.68,-5.97,9.54),.08,'sun')
section('Clerestory',True)
bpy.ops.wm.save_as_mainfile(filepath=str(out/'hoshimi261.blend'),compress=True)
for prefix in ('Shell_','Near_'):
    bpy.ops.object.select_all(action='DESELECT')
    parts=[o for o in scene.objects if o.name.startswith(prefix)]
    for o in parts:o.select_set(True)
    bpy.context.view_layer.objects.active=parts[0]
    bpy.ops.object.join()
    obj=parts[0]
    obj.name=prefix+'HoshimiQuay'
    print(prefix,len(obj.data.polygons),'faces')
    assert len(obj.data.materials)==1 and not obj.data.validate()
    filename='hoshimi26.glb' if prefix=='Shell_' else 'hoshimi261-near.glb'
    bpy.ops.export_scene.gltf(filepath=str(project/'dist/models'/filename),use_selection=True,export_format='GLB',export_animations=False,export_tangents=False,export_yup=True)
