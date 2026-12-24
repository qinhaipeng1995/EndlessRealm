import bpy as b
from mathutils.bvhtree import BVHTree
from mathutils import Quaternion as Q,Vector as V
from math import radians
s=b.context.scene
assert 'Charge Facing' in s.objects
rig=s.objects['Jade']
for t in [8,8.5]:
    for name in ['Skirt.L','Skirt.R']:
        for angle in [0,-4,-8,-12,-16,-20,4,8,12,16,20]:
            s.frame_set(302+int(t),subframe=t-int(t))
            p=rig.pose.bones[name]
            q=p.matrix.to_quaternion()
            p.rotation_quaternion=p.rotation_quaternion@q.inverted()@Q((1,0,0),radians(angle))@q
            b.context.view_layer.update()
            dg=b.context.evaluated_depsgraph_get()
            boots=BVHTree.FromObject(s.objects['Boots'],dg)
            robe=BVHTree.FromObject(s.objects['Robe'],dg)
            pairs=boots.overlap(robe)
            if angle==0:
                o=s.objects['Boots'].evaluated_get(dg)
                pts=[o.data.polygons[i].center for i,_ in pairs]
                print('center',sum(pts,V())/len(pts))
            print(t,name,angle,len(pairs))
