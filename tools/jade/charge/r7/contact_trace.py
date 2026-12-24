"""Quarter-frame actual boot meshes and view-space sightlines in the 3D source."""
import bpy as b
import numpy as np
from pathlib import Path
from math import sin,cos,radians
from mathutils import Vector as V
import json
src=Path(b.data.filepath).parent
assert src.name=='JV01-E02-R7'
s=b.context.scene
rig=s.objects['Jade']
head=rig.pose.bones['Head']
def pts(name):
    o=s.objects[name].evaluated_get(b.context.evaluated_depsgraph_get())
    a=np.empty(len(o.data.vertices)*3,'f')
    o.data.vertices.foreach_get('co',a)
    return a.reshape((-1,3))
def part(name):
    data=s.objects['Sword'].data
    return np.unique([i for f in data.polygons if data.materials[f.material_index].name==name for i in f.vertices])
blade=part('Frost')
def screen(p):
    x,y,z=np.asarray(p).T
    a,e=radians(48),radians(12)
    return np.stack([-x*cos(a)-y*sin(a),z*cos(e)+sin(e)*(-x*sin(a)+y*cos(a))],axis=-1)
report=[]
rest=np.asarray([tuple(v.co) for v in s.objects['Boots'].data.vertices])
idx=[np.where((rest[:,2]<-.932)&((rest[:,0]>.101)==side)&((rest[:,1]<-.229)==front))[0] for side in [True,False] for front in [False,True]]
print('heel/toe samples',list(map(len,idx)))
for i in range(217):
    t=i/4
    s.frame_set(302+i//4,subframe=t%1)
    boots=pts('Boots')
    h=float(boots[:,2].min()+.95)
    deformed=pts('Sword')[blade]
    mat=head.matrix@head.bone.matrix_local.inverted()
    eyes=screen([tuple(mat@V((.101+dx,-.404,z))) for dx in [-.09,.09] for z in [.33,.37]])
    cloud=screen(deformed)
    gaps=np.linalg.norm(cloud[:,None,:]-eyes,axis=-1)
    soles=[]
    for sample in idx:
        shoe=boots[sample]
        low=shoe[:,2].min()
        soles.append([float(low+.95),float(-shoe[:,1].mean()+.0675*t)])
    report.append(dict(t=t,h=h,soles=soles,eye=float(gaps.min())))
drifts=[]
for step in range(6):
    k=2 if step%2==0 else 0
    samples=report[step*36:step*36+13]
    positions=[x['soles'][k][1] for x in samples]
    drifts.append(max(positions)-min(positions))
print('lowest boot',min(r['h'] for r in report),'highest boot',max(r['h'] for r in report),'stance drifts',drifts,'eye',min(r['eye'] for r in report))
(src/'trace.json').write_text(json.dumps(dict(drift=drifts,samples=report)))
