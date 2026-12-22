"""Sample evaluated surfaces, not just rest vertices or armature transforms."""
import bpy as b
from mathutils.bvhtree import BVHTree
from pathlib import Path
import json
import numpy as np

s=b.context.scene
out=Path(b.data.filepath).parent
assert out.name=='rig'
arm=s.objects['Jade']
assert len(arm.data.bones)==40
report=[]
for f in range(1,74):
    s.frame_set(f)
    graph=b.context.evaluated_depsgraph_get()
    def geo(name):
        ob=s.objects[name].evaluated_get(graph)
        m=ob.data
        w=ob.matrix_world
        points=[w@v.co for v in m.vertices]
        return points,[tuple(p.vertices) for p in m.polygons]
    def tree(name):
        return BVHTree.FromPolygons(*geo(name))
    up,down=tree('Upper'),tree('Lower')
    feet=geo('Boots')[0]
    row={'frame':f,'ribbonCross':len(up.overlap(down)),
        'feet':[round(min(p.z for p in feet if (p.x>.1)==side),5) for side in [True,False]],
        'soles':[[round(a,6) for a in arm.pose.bones['Sole.'+side].head] for side in ['L','R']]}
    wrist=tree('WristL')
    row['attachment']=[len(wrist.overlap(tree(n))) for n in ('HandL','Bracers')]
    if 13<=f<=37:
        pts,faces=geo('Sword')
        # Blade and hilt are independent faces in the joined sword.
        obj=s.objects['Sword']
        sharp=[face for face,poly in zip(faces,obj.data.polygons) if obj.data.materials[poly.material_index].name in ['Frost','Crystal','Azure','Catchlight']]
        assert sharp
        blade=BVHTree.FromPolygons(pts,sharp)
        row['faceHits']=len(blade.overlap(tree('HairFace')))
        row['torsoHits']=len(blade.overlap(tree('Robe')))
        shaft=[face for face,poly in zip(faces,obj.data.polygons) if obj.data.materials[poly.material_index].name=='Leather']
        grip=BVHTree.FromPolygons(pts,shaft)
        fingers=s.objects['HandL']
        pv,fs=geo('HandL')
        groups=[fingers.vertex_groups[v.groups[0].group].name for v in fingers.data.vertices]
        row['fingerContact']=[len(grip.overlap(BVHTree.FromPolygons(pv,[face for face in fs if groups[face[0]].startswith(d)]))) for d in ['Index','Middle','Ring','Little']]
    report.append(row)

summary={'frames':len(report),'ribbonCross':sum(r['ribbonCross'] for r in report),
    'detached':[r['frame'] for r in report if not all(r['attachment'])],
    'bladeHits':sum(r.get('faceHits',0)+r.get('torsoHits',0) for r in report),
    'lostGrip':[r['frame'] for r in report if 'fingerContact' in r and not all(r['fingerContact'])],
    'maxGroundError':max(abs(min(r['feet'])+.95) for r in report),
    'loopError':max(abs(v-w) for p,q in zip(report[54]['soles'],report[72]['soles']) for v,w in zip(p,q))}
summary['stanceDrift']=max(abs(r['soles'][j][1]-report[start]['soles'][j][1]-.28*k/9)
    for j,start in enumerate((54,63)) for k,r in enumerate(report[start:start+10]))
summary['braceDrift']=max(abs(report[f-1]['soles'][j][1]-report[start-1]['soles'][j][1])
    for j,start,end in [(1,13,19),(0,19,31),(1,31,37)] for f in range(start,end+1))
(out/'motion.json').write_text(json.dumps(dict(summary=summary,frames=report),indent=4))
print('CHECK',summary)
assert not any(summary[k] for k in ('ribbonCross','detached','bladeHits','lostGrip'))
assert summary['loopError']<.0001 and summary['maxGroundError']<.001
assert max(summary['stanceDrift'],summary['braceDrift'])<.0001
