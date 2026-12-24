"""Sample the evaluated blade, ribbons, face, hands, boot soles, and grip."""
import bpy as b
import sys
from mathutils.bvhtree import BVHTree
from pathlib import Path
import json, numpy as np
out=Path(b.data.filepath).parent
assert out.parent.name in ('JV01-D','JV01-D2','JV01-D3')
advanced=out.parent.name=='JV01-D3'
s=b.context.scene
obj=s.objects['Sword']
def polys(labels):
    return [tuple(f.vertices) for f in obj.data.polygons if obj.data.materials[f.material_index].name in labels]
blade=polys(['Azure','Frost','Crystal','Catchlight'])
grip=polys(['Leather'])
assert grip and blade
tip=max({i for face in blade for i in face},key=lambda i:obj.data.vertices[i].co.z)
hand=s.objects['HandL']
groups=[hand.vertex_groups[v.groups[0].group].name for v in hand.data.vertices]
digits=[[tuple(p.vertices) for p in hand.data.polygons if groups[p.vertices[0]].startswith(label)] for label in ('Index','Middle','Ring','Little')]
records=[]
sample='--sample' in sys.argv
times=range(433 if advanced else 193)
if sample:
    times=([0,12,16,28,40,56,59,63,67,70,74,75,76,77,78,80,82,84,106,115,119,124]
        + (list(range(192,291,2))+list(range(300,421,6)) if advanced else []))
if '--combo' in sys.argv:
    times=range(194,235)
    sample=True
if '--feet' in sys.argv:
    sample=True
    times=list(range(98,154,3))+list(range(194,289,2))+[302,352,360,364,370,380]
if 'edited' in globals():
    times=sorted(edited)
for i in times:
    s.frame_set(74+i//2,subframe=(i%2)*.5)
    dg=b.context.evaluated_depsgraph_get()
    def points(key):
        ev=s.objects[key].evaluated_get(dg)
        return [ev.matrix_world@v.co for v in ev.data.vertices]
    pts=points('Sword')
    mesh={'blade':BVHTree.FromPolygons(pts,blade),'shaft':BVHTree.FromPolygons(pts,grip)}
    def tree(key):
        if key not in mesh:
            o=s.objects[key]
            # All meshes except ribbons are already in armature space.
            if key in ('Lower','Upper'):
                mesh[key]=BVHTree.FromPolygons(points(key),[tuple(f.vertices) for f in o.data.polygons])
            else:mesh[key]=BVHTree.FromObject(o,dg)
        return mesh[key]
    def hits(u,v):return len(tree(u).overlap(tree(v)))
    finger=points('HandL')
    floor=points('Boots')
    row=dict(t=i/2,tip=list(pts[tip]),floor=round(min(v.z for v in floor)+.95,6),
        grip=[len(tree('shaft').overlap(BVHTree.FromPolygons(finger,faces))) for faces in digits],
        wrist=hits('WristL','HandL')*hits('WristL','Bracers'),
        hair=hits('blade','HairFace'),robe=hits('blade','Robe'),
        ribbon=hits('blade','Upper')+hits('blade','Lower'),body=hits('HandL','Robe')+hits('HandR','Robe'),
        cross=hits('Upper','Lower'),leg=hits('Boots','Robe')+hits('Trousers','Robe'))
    if 'FingerRing' in s.objects:
        row['ring']=hits('FingerRing','Sword')
        row['trim']=sum(hits('blade',name) for name in ['Shoulder','SashTabs','Necklace','HairPin'])
    if out.parent.name=='JV01-D2' or advanced:
        for part in ['Bracers','WristL','Robe','HairFace','Upper','Lower','Trousers']:
            row['sword'+part]=hits('Sword',part)
    if advanced:
        row['fly']=hits('Sword','HandL') if 158<=i/2<=202 else 0
        row['bladeHand']=hits('blade','HandL')
        row['offHand']=hits('Sword','HandR')
    records.append(row)
if 'edited' in globals():
    for row in records:
        prior[int(2*row['t'])]=row
    records=prior
bad={k:[r['t'] for r in records if r[k]] for k in records[0] if k not in ('t','tip','floor','grip','wrist')}
bad['loose']=[r['t'] for r in records if not r['wrist'] or
              (not (advanced and 149<r['t']<210) and not all(r['grip']))]
report=dict(bad=bad,minFloor=min(r['floor'] for r in records),records=records)
if not sample:(out/'contacts.json').write_text(json.dumps(report))
print('CONTACT',out.name,{k:(len(v),v[:14]) for k,v in bad.items() if v}, report['minFloor'])
if sample:print('Support',max(abs(v['floor']) for v in records if v['t']>=48))
