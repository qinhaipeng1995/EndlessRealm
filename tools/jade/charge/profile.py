import bpy as b
import numpy as np
s=b.context.scene
rig=s.objects['Jade']
for name in ['Root','Chest','Head','Ponytail','Skirt.L','Skirt.R']:
    a=rig.pose.bones.get(name)
    if a:print(name,list(a.bone.head_local),list(a.bone.tail_local),a.parent.name if a.parent else 'base')
for name in ['HairFace','Robe']:
    o=s.objects[name]
    print(name,o.matrix_world)
    pos=np.array([tuple(v.co) for v in o.data.vertices])
    ind=np.array([max(v.groups,key=lambda g:g.weight).group if v.groups else -1 for v in o.data.vertices])
    for j in np.unique(ind):
        pt=pos[ind==j]
        print(o.vertex_groups[j].name,len(pt),pt.min(0).round(3),pt.max(0).round(3))
        if o.vertex_groups[j].name=='Ponytail':
            for k in np.arange(-.7,.4,.05):
                w=pt[(pt[:,0]>=k)&(pt[:,0]<k+.05)]
                if len(w):print(round(k,2),len(w),w.min(0).round(3),w.max(0).round(3),w.mean(0).round(3))
    if name=='Robe':
        for k in np.arange(-.65,0,.05):
            w=pos[(pos[:,2]>=k)&(pos[:,2]<k+.05)]
            if len(w):print(round(k,2),len(w),w.min(0).round(3),w.max(0).round(3))
