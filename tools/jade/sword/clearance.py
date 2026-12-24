"""Find the safe range of the robe shape key at shallow knee bends."""
import bpy as b
from mathutils.bvhtree import BVHTree
from pathlib import Path
s=b.context.scene
assert Path(b.data.filepath).parent.parent.name=='JV01-D3'
key=s.objects['Robe'].data.shape_keys.key_blocks['Clearance']
for t in [96.5,97,108,122,142,143,143.5,198,199,200,200.5]:
    s.frame_set(74+int(t),subframe=t%1)
    dg=b.context.evaluated_depsgraph_get()
    v=key.value
    pants=BVHTree.FromObject(s.objects['Trousers'],dg)
    boots=BVHTree.FromObject(s.objects['Boots'],dg)
    def overlap(w):
        key.value=w
        b.context.view_layer.update()
        robe=BVHTree.FromObject(s.objects['Robe'],dg)
        return len(pants.overlap(robe))+len(boots.overlap(robe))
    print(t,round(v,4),[overlap(x) for x in [v,0,.025,.05,.1,.15,.20,.25,.30,.40,.5,.65,.8]])
