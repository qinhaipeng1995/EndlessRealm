import bpy as b
from pathlib import Path
s=b.context.scene
for ob in b.data.collections['02 Jade'].objects: ob.hide_render=True
for ob in b.data.collections['03 Underlayers'].objects:
    ob.hide_render=ob.name in ('HipL','HipR','BindingL','BindingR')
s.render.filepath=str(Path(b.data.filepath).parent/'base_')
