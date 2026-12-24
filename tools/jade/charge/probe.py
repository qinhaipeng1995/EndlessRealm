import bpy as b
from mathutils import Vector as V
s=b.context.scene
print('frames',s.frame_start,s.frame_end)
rig=s.objects['Jade']
print('rig',rig.matrix_world)
def fmt(v):return tuple(round(x,3) for x in v)
for t in [6,9,13,15,18,21,33]:
    s.frame_set(t+74)
    print(t)
    for name in ['Root','Chest','Head','Ponytail','Arm.L','Elbow.L','Hand.L','Palm.L','SwordSocket','Arm.R','Elbow.R','Hand.R','Thigh.L','Shin.L','Boot.L','Boot.R']:
        if t not in (6,15,33) and name not in ('Boot.L','Boot.R'):continue
        p=rig.pose.bones[name]
        print(name,fmt(p.head),fmt(p.tail))
    sword=s.objects['Sword'].evaluated_get(b.context.evaluated_depsgraph_get())
    for type in ['Leather','Frost']:
        pts=[sword.matrix_world@sword.data.vertices[i].co for poly in sword.data.polygons if sword.data.materials[poly.material_index].name==type for i in poly.vertices]
        print(type,fmt(sum(pts,V((0,0,0)))/len(pts)))
print(s.objects['Sword'].matrix_world)
print([o.name for o in s.objects if o.type=='MESH'])
