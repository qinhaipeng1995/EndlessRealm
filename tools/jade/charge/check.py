import bpy as b
from pathlib import Path
from mathutils.bvhtree import BVHTree
import json
root=Path(b.data.filepath).parent
assert root.name in ('JV01-E02-R3','JV01-E02-R4')
s=b.context.scene
names=['Sword','HairFace','Upper','Lower','Robe','Boots']
checks=[('Sword','HairFace'),('Sword','Upper'),('Sword','Lower'),('Sword','Robe'),('Upper','Lower'),('Boots','Robe')]
checks.extend([('SilkLocks',name) for name in ['Sword','Upper','Lower']])
if root.name.endswith('R4'):
    names.extend(['GiltHem','SilkTassel','LotusGuard'])
    checks.extend([('GiltHem','Boots'),('Sword','SilkTassel'),('Sword','GiltHem')])
    checks.extend([('LotusGuard',part) for part in ['HairFace','Robe','Upper','Lower','SilkTassel','GiltHem']])
report={a+'-'+c:[] for a,c in checks}
for i in range(109):
    s.frame_set(302+i//2,subframe=.5*(i%2))
    dg=b.context.evaluated_depsgraph_get()
    models={name:BVHTree.FromObject(s.objects[name],dg) for name in names}
    curl=s.objects['SilkLocks'].evaluated_get(dg)
    m=s.objects['Sword'].matrix_world.inverted()@curl.matrix_world
    models['SilkLocks']=BVHTree.FromPolygons([m@v.co for v in curl.data.vertices],[list(p.vertices) for p in curl.data.polygons],all_triangles=True)
    for a,c in checks:
        pairs=models[a].overlap(models[c])
        if pairs: report[a+'-'+c].append([i/2,len(pairs)])
(root/'overlap.json').write_text(json.dumps(report))
print('Contact frames:',{name:len(samples) for name,samples in report.items()})
