"""Measure the keyed studies, not interpolated in-betweens."""
import bpy as b
from mathutils.bvhtree import BVHTree
from pathlib import Path
import json

scene=b.context.scene
out=Path(b.data.filepath).parent
assert out.name in ('a1','a2')
report=[]
for frame in range(1,10):
    scene.frame_set(frame)
    graph=b.context.evaluated_depsgraph_get()
    def mesh(name):
        obj=scene.objects[name].evaluated_get(graph)
        geo=obj.to_mesh()
        w=obj.matrix_world
        vs=[w@v.co for v in geo.vertices]
        faces=[tuple(p.vertices) for p in geo.polygons]
        bv=BVHTree.FromPolygons(vs,faces)
        obj.to_mesh_clear()
        return vs,bv,faces
    points,body,_=mesh('output_unwrapped')
    delta=abs(min(v.z for v in points if v.x<.1)-min(v.z for v in points if v.x>=.1))
    ribbons=[mesh(x) for x in ('Upper','Lower')]
    row=dict(frame=frame,bootGap=round(delta,5),ribbons=len(ribbons[0][1].overlap(ribbons[1][1])))
    if out.name=='a2':
        for name,(verts,tree,faces) in zip(('Upper','Lower'),ribbons):
            pairs=sum(1 for i,j in tree.overlap(tree) if i<j and set(faces[i]).isdisjoint(faces[j]))
            touched={i for i,j in tree.overlap(body)}
            row[name]=dict(selfHits=pairs,attached=bool(touched),
                           beyondCollar=sum(1 for i in touched if min(verts[k].x for k in faces[i])<-.09))
    if frame>=5:
        grip=mesh('Grip')[1]
        row['fingers']=[len(grip.overlap(mesh(ob.name)[1])) for ob in scene.objects if ob.name.startswith('Grip finger')]
        row['blade']=sum(len(body.overlap(mesh(ob.name)[1])) for ob in scene.objects if ob.name.startswith('Blade'))
        row['wrist']=len(body.overlap(mesh('Wrist.001')[1]))
    print('STUDY',row)
    report.append(row)
(out/'check.json').write_text(json.dumps(report,indent=4))
for item in report:
    assert item['bootGap']<.012 and not item['ribbons']
    if out.name=='a2':
        for name in ('Upper','Lower'):
            assert item[name]==dict(selfHits=0,attached=True,beyondCollar=0)
    if item['frame']>=5:
        assert len(item['fingers'])==4 and all(item['fingers']) and not item['blade'] and item['wrist']
