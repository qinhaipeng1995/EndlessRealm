import bpy as b
from mathutils import Vector as V
from math import sin,cos,radians
import numpy as np
s=b.context.scene
s.frame_set(319)
obj=s.objects['HairFace'].evaluated_get(b.context.evaluated_depsgraph_get())
a=radians(48)
e=radians(12)
right=V((cos(a),0,sin(a)))
near=V((-sin(a)*cos(e),sin(e),cos(a)*cos(e)))
up=near.cross(right)
center=V((.101,-.07,.165))+right*(.11*sin(a)/.86)
def proj(v):
    d=V((v.x,v.z,-v.y))-center
    return [291.5+d.dot(right)*213,474-d.dot(up)*213,d.dot(near)]
coords=np.array([proj(obj.matrix_world@v.co) for v in obj.data.vertices])
for y in range(220,345,10):
    row=[]
    for x in range(130,321,10):
        vals=coords[(abs(coords[:,0]-x)<6)&(abs(coords[:,1]-y)<6),2]
        row.append(str(round(vals.max()*100)).rjust(3) if len(vals) else '   ')
    print(y,''.join(a+' ' for a in row))
r=s.objects['Jade']
for name in ['Head','Ponytail','Upper']:
    bone=r.pose.bones[name]
    print(name,proj(r.matrix_world@bone.head),proj(r.matrix_world@bone.tail))
