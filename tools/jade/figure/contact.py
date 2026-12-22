"""Run in Blender on armed/jade_figure.blend. Tests evaluated geometry."""
import bpy
from mathutils.bvhtree import BVHTree
import json
from pathlib import Path

scene=bpy.context.scene
graph=bpy.context.evaluated_depsgraph_get()
def surfaces(name):
    result=[]
    for ob in scene.objects:
        if ob.name.split('.')[0]!=name:continue
        obj=ob.evaluated_get(graph)
        data=obj.to_mesh()
        result.append(BVHTree.FromPolygons([obj.matrix_world@v.co for v in data.vertices],
                                           [tuple(p.vertices) for p in data.polygons]))
        obj.to_mesh_clear()
    return result

def hits(a,b):
    lhs,rhs=surfaces(a),surfaces(b)
    assert lhs and rhs
    return [sum(len(x.overlap(y)) for y in rhs) for x in lhs]

if not any(o.name=='Grip' for o in scene.objects):
    arms={o.name.split('.')[0] for o in scene.objects if o.type=='MESH'
          and o.users_collection[0].name.startswith('08')}
    assert arms
    report={r:{a:hits(r,a) for a in sorted(arms)} for r in ('Upper','Lower')}
    print(report)
    Path(bpy.data.filepath).with_name('contact.json').write_text(json.dumps(report,indent=4))
    assert not any(any(counts) for row in report.values() for counts in row.values())
    raise SystemExit(0)

report={'grip':hits('Grip finger','Grip'),'robe':hits('Trousers','Wrap'),
        'lining':hits('Undercoat','Wrap'),
        'face':hits('Blade','Face'),'hair':hits('Blade','Lock'),
        'palm':hits('Grip finger','Palm')}
print(report)
Path(bpy.data.filepath).with_name('contact.json').write_text(json.dumps(report,indent=4))
assert len(report['grip'])==4 and all(report['grip']) and all(report['palm'])
assert not any(report['robe']+report['face']+report['hair']+report['lining'])
