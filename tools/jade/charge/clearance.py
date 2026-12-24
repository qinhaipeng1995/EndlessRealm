import bpy as b
from mathutils.bvhtree import BVHTree
from mathutils import Quaternion as Q,Vector as V
from math import radians
s=b.context.scene
rig=s.objects['Jade']
for t in [22.5,23]:
    for name in ['Arm.L','Elbow.L']:
        for axis in [(0,0,1),(1,0,0)]:
            tests={}
            for angle in [0,5,10,15,-5,-10,-15]:
                s.frame_set(302+int(t),subframe=t-int(t))
                p=rig.pose.bones[name]
                q=p.matrix.to_quaternion()
                p.rotation_quaternion=p.rotation_quaternion@q.inverted()@Q(axis,radians(angle))@q
                b.context.view_layer.update()
                dg=b.context.evaluated_depsgraph_get()
                pairs=BVHTree.FromObject(s.objects['Sword'],dg).overlap(BVHTree.FromObject(s.objects['Robe'],dg))
                if angle==0 and name=='Arm.L' and axis[2] and pairs:
                    o=s.objects['Sword'].evaluated_get(dg)
                    pts=[o.data.polygons[i].center for i,_ in pairs]
                    print('center',sum(pts,V())/len(pts),'hand',rig.pose.bones['Palm.L'].head)
                tests[angle]=len(pairs)
            print(t,name,axis,tests)
