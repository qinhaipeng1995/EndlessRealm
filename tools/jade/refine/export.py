"""Bake half-frame keys for the GLB without changing the editable 24 fps file."""
import bpy as b
from pathlib import Path
out=Path(b.data.filepath).parent
assert out.parent.name=='JV01-C2'
s=b.context.scene
s.frame_start=2
s.frame_end=146
s.render.fps=48
for action in b.data.actions:
    for curve in action.fcurves:
        for point in curve.keyframe_points:
            x,left,right=point.co.x,point.handle_left.x,point.handle_right.x
            point.co.x=2*x
            point.handle_left.x=2*left
            point.handle_right.x=2*right
        curve.update()
s.frame_set(2)
key='rig' if out.name=='original' else 'outfits'
exporter=Path(__file__).parents[1]/key/'export.py'
exec(compile(exporter.read_text(encoding='utf8'),str(exporter),'exec'),globals())
