import bpy as b
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree
s=b.context.scene
s.frame_set(13)
arm=s.objects['Jade']
for bone in arm.pose.bones:
    if bone.name.startswith(('Middle','Index','Ring','Little')):
        print(bone.name,bone.head,bone.tail,tuple(round(n,1) for n in ((bone.head.x-.097)*930/2.42+390,465-bone.head.z*930/2.42)))
g=b.context.evaluated_depsgraph_get()
for name,coords in [('HairFace',[(322,166),(329,197),(308,163),(302,152),(331,180)]),
 ('Crown',[(329,197),(344,173),(324,191)]),('Robe',[(323,422),(301,418),(388,446),(366,425),(413,425),(400,511),(400,551),(385,590),(335,592),(312,617)]),
 ('Boots',[(331,750),(458,750)]),('HandL',[(549,490),(541,487),(556,494)]),('Bracers',[(289,518),(491,488)])]:
    ob=s.objects[name]
    print(name,ob.matrix_world.translation,ob.scale)
    t=BVHTree.FromObject(ob,g)
    for x,y in coords:
        p=t.ray_cast(V((.097+(x-390)*2.42/930,-2,(465-y)*2.42/930)),V((0,1,0)))
        print(x,y,round(-p[0].y,3) if p[0] else '-')
print('bones',list(arm.data.bones.keys()))
print('materials',[(o.name,o.data.materials[0].name) for o in s.objects if o.type=='MESH'])
