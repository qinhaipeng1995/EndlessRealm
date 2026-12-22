"""Blender 4.5, isolated inspection of the two original downloads."""
from pathlib import Path
import bpy as b
import math, sys
from mathutils import Vector

out=Path('build/dev16/JV01/m1').resolve()
label=sys.argv[-1]
file=out/({'quad':'meshy-19cc76d7.glb','dense':'meshy-3dc00c89.glb'}[label])
b.ops.wm.read_factory_settings(use_empty=True)
b.ops.import_scene.gltf(filepath=str(file))
s=b.context.scene
obj=next(o for o in s.objects if o.type=='MESH')
corners=[obj.matrix_world@Vector(c) for c in obj.bound_box]
center=sum(corners,Vector())/8
print('IMPORT',label,len(obj.data.polygons),sum(len(p.vertices)==4 for p in obj.data.polygons),
      [(im.name,tuple(im.size)) for im in b.data.images],center, obj.dimensions)
s.world=b.data.worlds.new('Studio')
s.world.color=(.75,.75,.75)
s.render.engine='CYCLES'
s.cycles.samples=3
s.cycles.max_bounces=2
s.cycles.use_denoising=True
s.view_settings.view_transform='Standard'
s.view_settings.exposure=-.8
s.render.use_persistent_data=True
s.render.resolution_x=440
s.render.resolution_y=600
s.render.resolution_percentage=100
for name,v,power in [('Key',(-3,-4,4),320),('Fill',(3,-2,1),110),('Rim',(1,2,3),290)]:
    b.ops.object.light_add(type='AREA',location=center+Vector(v))
    o=b.context.object
    o.rotation_euler=(-Vector(v)).to_track_quat('-Z','Y').to_euler()
    o.data.energy=power
    o.data.size=3
    o.name=name
for i in range(8):
    angle=math.pi*i/4
    v=Vector((-math.sin(angle),-math.cos(angle),0))
    b.ops.object.camera_add(location=center+v*5)
    cam=b.context.object
    cam.name='View_%03d'%(45*i)
    cam.data.type='ORTHO'
    cam.data.ortho_scale=2.08
    cam.rotation_euler=(-v).to_track_quat('-Z','Y').to_euler()
    s.timeline_markers.new(cam.name,frame=i+1).camera=cam
s.frame_end=8
s.camera=s.objects['View_000']
s.frame_set(1)
s.render.filepath='//'+label+'_'
b.ops.file.pack_all()
b.context.preferences.filepaths.save_version=0
b.ops.wm.save_as_mainfile(filepath=str(out/(label+'.blend')))
