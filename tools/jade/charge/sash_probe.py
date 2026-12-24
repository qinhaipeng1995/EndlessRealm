import bpy as b
import numpy as np
from mathutils import Vector as V
from math import sin,cos,radians
s=b.context.scene
s.frame_set(319)
a=radians(48)
e=radians(12)
right=V((cos(a),0,sin(a)))
near=V((-sin(a)*cos(e),sin(e),cos(a)*cos(e)))
up=near.cross(right)
center=V((.101,-.07,.165))+right*(.11*sin(a)/.86)
def proj(v):
    d=V((v.x,v.z,-v.y))-center
    return [400+d.dot(right)*343,560-d.dot(up)*343,d.dot(near)]
for name in ['Robe','SilkTassel','HandL','Sword','GiltHem']:
    src=s.objects[name]
    obj=src.evaluated_get(b.context.evaluated_depsgraph_get())
    coords=np.array([proj(obj.matrix_world@v.co) for v in obj.data.vertices])
    print(name,coords.min(0).round(3),coords.max(0).round(3))
    if name in ('Robe','SilkTassel'):
        for y in range(610,705,12):
            line=[]
            for x in range(360,451,10):
                ids=np.where((abs(coords[:,0]-x)<6)&(abs(coords[:,1]-y)<7))[0]
                line.append(str(round(coords[ids,2].max()*100)).rjust(3) if len(ids) else '   ')
            print(y,' '.join(line))
        for x,y in [(410,625),(410,654),(410,675),(380,661),(432,639)]:
            ids=np.where((abs(coords[:,0]-x)<5)&(abs(coords[:,1]-y)<6))[0]
            if len(ids):
                j=ids[coords[ids,2].argmax()]
                print(x,y,j,src.data.vertices[j].co,[(src.vertex_groups[g.group].name,round(g.weight,3)) for g in src.data.vertices[j].groups if g.weight>.01])
