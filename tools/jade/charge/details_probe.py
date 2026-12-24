import bpy as b
import numpy as np
from mathutils import Vector as V
from math import pi
s=b.context.scene
s.frame_set(319)
rig=s.objects['Jade']
for name in ['Sword','Robe','HairFace']:
    o=s.objects[name]
    pts=np.array([tuple(v.co) for v in o.data.vertices])
    if name=='Sword':
        print('parents',[(g.index,g.name) for g in o.vertex_groups if any(any(i.group==g.index for i in v.groups) for v in o.data.vertices)])
        for mat in o.data.materials:
            sel=set(v for p in o.data.polygons if mat==o.data.materials[p.material_index] for v in p.vertices)
            if sel:
                a=pts[list(sel)]
                print(mat.name,len(a),a.min(0).round(4),a.mean(0).round(4),a.max(0).round(4))
    if name=='Robe':
        x,y,z=pts.T
        a=np.degrees(np.arctan2(x-.101,y+.165))
        for k in range(0,181,10):
            ids=np.where((np.abs(np.abs(a)-k)<4)&(z<-.27)&(x>.095))[0]
            if len(ids):
                j=ids[z[ids].argmin()]
                print(k,pts[j].round(3),[(o.vertex_groups[g.group].name,round(g.weight,2)) for g in o.data.vertices[j].groups if g.weight>.01])
        print('shapes',[(k.name,k.value) for k in o.data.shape_keys.key_blocks])
        # connected islands
        ids=list(range(len(pts)))
        def root(i):
            while ids[i]!=i:
                ids[i]=ids[ids[i]]
                i=ids[i]
            return i
        for e in o.data.edges:
            i,j=e.vertices
            ids[root(i)]=root(j)
        sub={}
        for i in range(len(pts)):sub.setdefault(root(i),[]).append(i)
        for ix in sorted(sub.values(),key=len,reverse=True)[:20]:
            q=pts[ix]
            print('island',len(ix),q.min(0).round(3),q.max(0).round(3))
    if name=='HairFace':
        print('expressions',[(k.name,k.value) for k in o.data.shape_keys.key_blocks])
