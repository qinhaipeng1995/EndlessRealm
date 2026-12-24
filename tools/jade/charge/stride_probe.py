import bpy as b
import numpy as np
from mathutils import Vector as V
s=b.context.scene
rig=s.objects['Jade']
def arr(p):return tuple(round(i,3) for i in p)
for name in ['Upper','Lower','Boots']:
    o=s.objects[name]
    print(name,o.data.shape_keys,len(o.data.vertices),[g.name for g in o.vertex_groups])
    if name=='Boots':continue
    pts=np.array([tuple(v.co) for v in o.data.vertices])
    for x in np.arange(-.7,.06,.08):
        sel=pts[(pts[:,0]>x)&(pts[:,0]<x+.08)]
        if len(sel):print(round(x,2),sel.min(0).round(3),sel.max(0).round(3))
bones=rig.pose.bones
for t in [0,4,7,8,9,11,13,14,15,16,17,17.5,18,19,20,21,23,25]:
    s.frame_set(302+int(t),subframe=t-int(t))
    print(t,'pelvis',arr(bones['Root'].head))
    for side in ['L','R']:
        print(side,*[arr(bones[n+'.'+side].head) for n in ['Thigh','Shin','Boot','Sole']])
    if t==17:
        for n in ['Upper','Lower','UpperEnd','LowerEnd','Chest','Head','Ponytail','Arm.R','Elbow.R','Arm.L','Elbow.L']:
            bone=bones[n]
            print(n,arr(bone.head),arr(bone.tail),arr(bone.scale))
