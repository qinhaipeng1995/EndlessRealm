"""Test the new geometry against the blade and silk, in world coordinates."""
from pathlib import Path
from mathutils.bvhtree import BVHTree
import bpy as b
import json
s=b.context.scene
folder=Path(b.data.filepath).parent
assert folder.parent.name=='JV01-D4'
face=s.objects['HairFace']
keys=list(face.data.shape_keys.key_blocks)[1:]
assert [k.name for k in keys]==['Resolve','Smile','Flinch','Locks']
def triangles(o):
    return [tuple(p.vertices) for p in o.data.polygons]
locks=keys[-1]
ids={i for i,v in enumerate(locks.data) if (v.co-face.data.vertices[i].co).length>.000001}
moving={i for i,f in enumerate(triangles(face)) if ids.intersection(f)}
assert moving
out=[]
polys={n:triangles(s.objects[n]) for n in ['Upper','Lower','Sword']}
for i in range(433):
    s.frame_set(74+i//2,subframe=(i%2)*.5)
    dg=b.context.evaluated_depsgraph_get()
    def points(obj):
        o=obj.evaluated_get(dg)
        return [o.matrix_world@v.co for v in o.data.vertices]
    def tree(name):
        return BVHTree.FromPolygons(points(s.objects[name]),polys[name])
    wave=BVHTree.FromObject(face,dg)
    hit=[sum(k in moving for k,_ in wave.overlap(tree(n))) for n in ['Upper','Lower']]
    hit.append(len(wave.overlap(BVHTree.FromObject(s.objects['Sword'],dg))))
    out.append(dict(t=i*.5,weights=[k.value for k in keys],contacts=hit))
bad=[r['t'] for r in out if any(r['contacts'])]
print('FACE',folder.name,len(out),len(bad),bad[:8])
(folder/'expression.json').write_text(json.dumps(out))
