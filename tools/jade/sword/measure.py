"""Read actual deformed blade coordinates. Blender -Y points forwards."""
import bpy as b
from mathutils import Vector as V
from math import atan2,degrees
s=b.context.scene
a=s.objects['Jade']
for t in [0,6,14,25,29,30,31,32,33,34,35,36,37,39,53,55,56,57,58,59]:
    s.frame_set(74+t)
    o=s.objects['Sword'].evaluated_get(b.context.evaluated_depsgraph_get())
    def fmt(v):return ' '.join('%5.2f'%x for x in [v.x,-v.y,v.z])
    def coords(name):
        return [o.matrix_world@o.data.vertices[i].co for p in o.data.polygons if o.data.materials[p.material_index].name==name for i in p.vertices]
    grip=coords('Leather')
    blade=coords('Azure')
    mid=sum(grip,V())/len(grip)
    tip=max(blade,key=lambda x:(x-mid).length)
    axis=(tip-mid).normalized()
    edge=max([p-mid-(p-mid).dot(axis)*axis for p in blade],key=lambda v:v.length).normalized()
    bones=a.pose.bones
    print('%2d'%t,fmt(mid),':',fmt(axis),'tip',fmt(tip),'edge',fmt(edge),'arm',fmt(bones['Elbow.L'].vector.normalized()),'palm',fmt(bones['Palm.L'].vector.normalized()))
    if t==0:
        for key in ['Arm.L','Elbow.L','Hand.L','Palm.L','SwordSocket']:
            p=bones[key]
            print(key,fmt(p.head),fmt(p.tail),fmt(p.vector.normalized()),p.length)
        for label,v in [('axis',axis),('edge',edge),('center',mid-bones['Palm.L'].head)]:
            print(label,'palm local',list(bones['Palm.L'].matrix.to_quaternion().inverted()@v))
