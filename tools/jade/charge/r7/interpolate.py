"""Blender stores raw quaternion keys. Match GLB shortest-path interpolation.
Insert vertical root keys between the fixed half-frame samples only."""
from pathlib import Path
import bpy as b, json
from mathutils import Vector as V
src=Path(b.data.filepath).parent
assert src.name=='JV01-E02-R7'
s=b.context.scene
rig=s.objects['Jade']
bones=rig.pose.bones
prior={}
flipped=set()
for i in range(109):
    t=i/2
    s.frame_set(302+i//2,subframe=t%1)
    for p in bones:
        q=p.rotation_quaternion.copy()
        if p.name in prior and q.dot(prior[p.name])<0:
            q.negate()
            p.rotation_quaternion=q
            p.keyframe_insert('rotation_quaternion',frame=302+t)
            flipped.add(p.name)
        prior[p.name]=q
print('aligned',sorted(flipped))
root=bones['Root']
m=json.loads((src/'metrics.json').read_text())
centers=[]
for i in range(217):
    t=i/4
    s.frame_set(302+i//4,subframe=t%1)
    if i%2:
        low=min(v.co.z for v in s.objects['Boots'].evaluated_get(b.context.evaluated_depsgraph_get()).data.vertices)
        expected=(m[i//2]['heel']+m[i//2+1]['heel'])/2
        root.location+=root.bone.matrix_local.to_3x3().inverted()@V((0,0,expected-low))
        root.keyframe_insert('location',frame=302+t)
        b.context.view_layer.update()
    centers.append(root.head.z)
for f in rig.animation_data.action.fcurves:
    if 'Root' in f.data_path:
        for k in f.keyframe_points:
            if k.co.x>=302:k.interpolation='LINEAR'
(src/'centers.json').write_text(json.dumps(centers))
s.frame_set(319)
b.context.preferences.filepaths.save_version=0
b.ops.wm.save_as_mainfile(filepath=str(src/'charge.blend'))
