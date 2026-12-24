"""Measure animated triangles, including samples between the authored poses."""
from pathlib import Path
from mathutils.bvhtree import BVHTree
import bpy as b
import json
s=b.context.scene
source=Path(b.data.filepath).parent
dest=Path('build/dev16/JV01-C2').resolve()
assert source.parent.name in ('polish',dest.name)
prior=source.parent.name=='polish'
dest=dest/source.name
dest.mkdir(parents=True,exist_ok=True)
rows=[]
for i in range(96,145):
    f=1+i/2
    s.frame_set(int(f),subframe=f-int(f))
    dg=b.context.evaluated_depsgraph_get()
    trees={}
    def mesh(name):
        if name not in trees:
            obj=s.objects[name].evaluated_get(dg)
            pts=[obj.matrix_world@v.co for v in obj.data.vertices]
            faces=[tuple(p.vertices) for p in obj.data.polygons]
            trees[name]=(BVHTree.FromPolygons(pts,faces),pts,faces)
        return trees[name]
    def hits(a,c):return mesh(a)[0].overlap(mesh(c)[0])
    r={'frame':f,'trousers':len(hits('Trousers','Robe')),'boot':len(hits('Boots','Robe')),
       'hand':len(hits('HandL','Robe'))+len(hits('HandR','Robe')),
       'ribbons':len(hits('Upper','Lower')),'hair':len(hits('HairFace','Upper'))+len(hits('HairFace','Lower')),
       'ground':round(min(p.z for p in mesh('Boots')[1])+.95,6)}
    if r['trousers']:
        pts=[s.objects['Trousers'].data.vertices[j].co for a,k in hits('Trousers','Robe') for j in mesh('Trousers')[2][a]]
        r['rest']=[[round(fn(p[k] for p in pts),4) for k in range(3)] for fn in (min,max)]
    rows.append(r)
(dest/('prior.json' if prior else 'sample.json')).write_text(json.dumps(rows,indent=4))
print('RESULT',source.name,{key:sum(row[key]>0 for row in rows) for key in ('trousers','boot','hand','ribbons','hair')},min(row['ground'] for row in rows))
