"""Run on R7 neutral. Compare R6 (left) and R7 (right) without materials."""
import bpy
from pathlib import Path
from mathutils import Vector

scene=bpy.context.scene
out=Path(bpy.data.filepath).parent
assert out.name=='r7'
for obj in list(scene.objects):
    if obj.type=='MESH':
        obj.hide_render=not obj.users_collection[0].name.startswith(('01','02','03'))
        obj.location.y-=78
with bpy.data.libraries.load(str(out.parent/'r6/jade_figure.blend')) as (src,dst):
    dst.collections=[name for name in src.collections if name.startswith(('01','02','03'))]
assert len(dst.collections)==3
for collection in dst.collections:
    scene.collection.children.link(collection)
    for obj in collection.objects:
        obj.location.y+=78
clay=bpy.data.materials.new('Plaster')
clay.use_nodes=True
shader=clay.node_tree.nodes['Principled BSDF']
shader.inputs['Base Color'].default_value=(.57,.54,.52,1)
shader.inputs['Roughness'].default_value=.76
scene.view_layers[0].material_override=clay
scene.timeline_markers.clear()
cam=scene.objects['Turn090']
scene.camera=cam
center=Vector((0,20,189))
cam.location=center+Vector((-700,0,0))
cam.data.ortho_scale=310
scene.render.resolution_x=1240
scene.render.resolution_y=490
scene.render.filepath=str(out/'profile_clay.png')
bpy.ops.render.render(write_still=True)
