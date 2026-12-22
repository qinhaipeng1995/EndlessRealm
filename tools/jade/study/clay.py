"""Review the same posed silhouette without texture, hair color or effects."""
import bpy as b
from pathlib import Path
s=b.context.scene
out=Path(b.data.filepath).parent
white=b.data.materials.new('Warm clay')
white.use_nodes=True
bsdf=white.node_tree.nodes['Principled BSDF']
bsdf.inputs['Base Color'].default_value=(.57,.55,.53,1)
bsdf.inputs['Roughness'].default_value=.73
s.view_layers[0].material_override=white
s.view_settings.view_transform='AgX'
s.render.filepath=str(out/'clay_')
