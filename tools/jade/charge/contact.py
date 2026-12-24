"""World-aligned mesh checks, including the imported scarf's transform."""
from pathlib import Path
import bpy as b
from mathutils.bvhtree import BVHTree
import json
s=b.context.scene
src=Path(b.data.filepath).parent
assert src.name in ('JV01-E02-R4','JV01-E02-R5')
folder=src.parent/'JV01-E02-R5'
checks=[('Sword','HairFace'),('Sword','Upper'),('Sword','Lower'),('Sword','Robe'),('Upper','Lower'),('Boots','Robe')]
checks.extend([('SilkLocks',name) for name in ['Sword','Upper','Lower']])
checks.extend([('GiltHem','Boots'),('Sword','SilkTassel'),('Sword','GiltHem')])
checks.extend([('LotusGuard',part) for part in ['HairFace','Robe','Upper','Lower','SilkTassel','GiltHem']])
names=set(sum(([x,y] for x,y in checks),[]))
report={x+'-'+y:[] for x,y in checks}
for i in range(109):
    s.frame_set(302+i//2,subframe=.5*(i%2))
    dg=b.context.evaluated_depsgraph_get()
    reference=s.objects['Sword'].evaluated_get(dg).matrix_world.inverted()
    models={}
    for name in names:
        ob=s.objects[name].evaluated_get(dg)
        m=reference@ob.matrix_world
        if all(abs(m[r][c]-int(r==c))<.000001 for r in range(4) for c in range(4)):
            models[name]=BVHTree.FromObject(s.objects[name],dg)
        else:
            models[name]=BVHTree.FromPolygons([m@v.co for v in ob.data.vertices],[tuple(f.vertices) for f in ob.data.polygons])
    for x,y in checks:
        pairs=models[x].overlap(models[y])
        if pairs:report[x+'-'+y].append([i/2,len(pairs)])
print('Contact frames:',{name:len(samples) for name,samples in report.items()})
(folder/('overlap.json' if src.name.endswith('R5') else 'baseline_overlap.json')).write_text(json.dumps(report))
