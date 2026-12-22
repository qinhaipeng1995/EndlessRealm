"""Extra R2 side study. Leave the saved file and nine main views intact."""
from pathlib import Path
import bpy as b

s = b.context.scene
out = Path(b.data.filepath).parent
assert out.name == 'a2'
s.frame_set(2)
for name in ('Upper','Lower'):
    s.objects[name].hide_render = True
s.render.filepath = str(out/('side_clay.png' if s.view_layers[0].material_override else 'side_pose.png'))
b.ops.render.render(write_still=True)
