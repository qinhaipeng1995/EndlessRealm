"""Evaluate fitted accessories on the deforming character, including the run."""
import bpy as b
from mathutils.bvhtree import BVHTree
from pathlib import Path
import json
s=b.context.scene
rows=[]
out=Path(b.data.filepath).parent
links={'HairPin':['HairFace','Crown'],'Shoulder':['Robe'],'SashTabs':['Robe'],
       'Necklace':['Robe'],'FingerRing':['HandL'],'FootPins':['Boots']}
if 'StarTrail' in s.objects:links['StarTrail']=['Lower']
links['innerChain']=['UnderTunic','Collar']
for key in links['innerChain']:s.objects[key].hide_set(False)
for f in range(1,74):
    s.frame_set(f)
    graph=b.context.evaluated_depsgraph_get()
    trees={}
    def tree(name):
        if name not in trees:
            o=s.objects[name].evaluated_get(graph)
            m=o.data
            co=[o.matrix_world@v.co for v in m.vertices]
            triangles=[tuple(p.vertices) for p in m.polygons]
            trees[name]=BVHTree.FromPolygons(co,triangles)
        return trees[name]
    def hits(n,k):return len(tree(n).overlap(tree(k)))
    row={a:sum(hits('Necklace' if a=='innerChain' else a,k) for k in parents) for a,parents in links.items()}
    row['ringSword']=hits('FingerRing','Sword')
    row['tailCross']=hits('Upper','Lower')
    rows.append(row)
summary={k:[min(r[k] for r in rows),max(r[k] for r in rows),sum(r[k]==0 for r in rows)] for k in rows[0]}
(out/'contacts.json').write_text(json.dumps({'minMaxZeroFrames':summary,'frames':rows},indent=4))
print('CHECK',summary)
