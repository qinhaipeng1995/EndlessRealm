import bpy as b
from mathutils import Vector
s=b.context.scene
rig=s.objects['Jade']
for f in [13,55,64]:
    s.frame_set(f)
    for label in ('Arm.L','Elbow.L','Hand.L','Palm.L','SwordSocket','Root'):
        p=rig.pose.bones[label]
        print('POSE',f,label,tuple(round(x,4) for x in p.head),tuple(round(x,4) for x in p.rotation_quaternion),tuple(round(x,4) for x in (p.parent.matrix.inverted()@p.matrix if p.parent else p.matrix).to_quaternion()))
    if f!=13:continue
    obj=s.objects['Sword'].evaluated_get(b.context.evaluated_depsgraph_get())
    for idx,mat in enumerate(obj.data.materials):
        pts=[obj.matrix_world@obj.data.vertices[j].co for face in obj.data.polygons if face.material_index==idx for j in face.vertices]
        if pts:print('WEAPON',mat.name,*(tuple(round(op(v[i] for v in pts),3) for i in range(3)) for op in [min,max]))
