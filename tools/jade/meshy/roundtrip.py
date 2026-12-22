"""Render only re-imported GLB meshes using M1's calibrated cameras."""
import bpy as b
from pathlib import Path
out=Path(b.data.filepath).parent
assert out.name=='m2'
s=b.context.scene
for obj in list(s.objects):
    if obj.type=='MESH':b.data.objects.remove(obj,do_unlink=True)
b.ops.import_scene.gltf(filepath=str(out/'jade.glb'))
objects=[o for o in s.objects if o.type=='MESH']
assert len(objects)==3
print('CHECK',[(o.name,len(o.data.polygons)) for o in objects])
s.render.filepath=str(out/'jade_')
