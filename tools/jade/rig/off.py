from pathlib import Path
import bpy as b
s=b.context.scene
for name in ['Robe','Upper','Lower','Trousers']:
    s.objects[name].hide_render=True
for name in ['UnderTunic','Hem','Sash','SleeveL','SleeveR','Collar','Waist','HipL','HipR','BindingL','BindingR']:
    s.objects[name].hide_render=False
s.render.filepath=str(Path(b.data.filepath).parent/'off_')
