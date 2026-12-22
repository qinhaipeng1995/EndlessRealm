"""Compare sampled animated geometry and measured contact points."""
import bpy as b
from pathlib import Path
import json
from mathutils.bvhtree import BVHTree
from mathutils import Vector
s=b.context.scene
out=Path(b.data.filepath).parent
assert out.parent.name=='polish'
arm=s.objects['Jade']
records=[]
for f in range(49,74):
    s.frame_set(f)
    graph=b.context.evaluated_depsgraph_get()
    trees={}
    def geo(name):
        ob=s.objects[name].evaluated_get(graph)
        return [ob.matrix_world@v.co for v in ob.data.vertices], [tuple(p.vertices) for p in ob.data.polygons]
    def tree(name):
        if name not in trees:trees[name]=BVHTree.FromPolygons(*geo(name))
        return trees[name]
    def hits(a,c):return len(tree(a).overlap(tree(c)))
    if f in [52,56,60,61]:
        pts,faces=geo('Robe')
        for name in ['Boots','Trousers','HandL']:
            marks=[pts[faces[a][0]] for a,_ in tree('Robe').overlap(tree(name))]
            if marks:
                print('STRIDE',f,name,*(tuple(round(fn(p[k] for p in marks),3) for k in range(3)) for fn in [min,max]))
    feet=geo('Boots')[0]
    def low(sign):
        return round(.95+min(v.z for v in feet if (v.x-.101)*sign>0),5)
    def joint(name):
        return [round(k,5) for k in arm.pose.bones[name].head]
    sole=[]
    for side in ['L','R']:
        p=arm.pose.bones['Boot.'+side]
        delta=p.matrix@p.bone.matrix_local.inverted()
        marker=p.bone.head_local+Vector((0,-.19,-.143))
        sole.append(round((delta@marker).y,5))
    records.append(dict(frame=f,feet=[low(1),low(-1)],toe=sole,
        root=joint('Root'),hands=[joint('Hand.L'),joint('Hand.R')],
        wrist=[hits('WristL','HandL'),hits('WristL','Bracers')],
        contact=[hits('Robe','Boots'),hits('Robe','Trousers'),hits('HandR','Robe'),hits('HandL','Robe')],
        finger=hits('FingerRing','HandL') if 'FingerRing' in s.objects else None))
loop=records[6:]
def slide(j):
    return max(abs(loop[9*j+k]['toe'][j]-loop[9*j+1]['toe'][j]-.064*(k-1)) for k in range(1,4))
summary=dict(slip=max(slide(0),slide(1)),air=sum(min(r['feet'])>.002 for r in loop[:-1]),
    footMin=min(min(r['feet']) for r in records),
    maxStanceError=max(abs(min(r['feet'])) for i,r in enumerate(loop) if i%9<=5),
    detached=[r['frame'] for r in records if not all(r['wrist'])],
    maxContacts=[max(r['contact'][j] for r in loop) for j in range(4)],
    loop=all(loop[0][k]==loop[-1][k] for k in ('toe','hands','root','feet')))
(out/'stride.json').write_text(json.dumps(dict(summary=summary,records=records),indent=4))
print('STRIDE',summary)
