"""Inspect grip anchors and material boundaries of the approved source."""
import bpy as b
import numpy as np
from mathutils import Vector
from pathlib import Path
s=b.context.scene
s.frame_set(5)
prop=s.objects['Grip study']
for ob in s.objects:
    if ob.parent!=prop:continue
    pts=np.array([(ob.matrix_local@v.co)[:] for v in ob.data.vertices])
    print(ob.name,len(pts),pts.min(0).round(4),pts.max(0).round(4))
    if ob.name.startswith(('Grip finger.001','Grip finger.003','Thumb','Wrist')) or ob.name=='Grip':
        for n in [8,12,14,16,24,28,32,36]:
            if len(pts)%n==0 and len(pts)//n>3:
                print('ring',n,pts[:n].mean(0).round(4),pts[-n:].mean(0).round(4))
o=s.objects['output_unwrapped']
verts=np.array([v.co[:] for v in o.data.vertices])
idx=np.empty(len(o.data.loops),np.int32)
o.data.loops.foreach_get('vertex_index',idx)
uv=np.empty((len(idx),2),np.float32)
o.data.uv_layers.active.data.foreach_get('uv',uv.ravel())
image=o.data.materials[0].node_tree.nodes['Image Texture.003'].image
w,h=image.size
p=np.empty(w*h*4,np.float32)
image.pixels.foreach_get(p)
rgb=p.reshape(h,w,4)[(uv[:,1]*h).astype(int)%h,(uv[:,0]*w).astype(int)%w,:3]
color=np.zeros_like(verts)
color[idx]=rgb
np.savez(Path(b.data.filepath).parents[1]/'rig'/'sample.npz',verts=verts,color=color)
x,y,z=verts.T
r,g,k=color.T
for label,mask in [('top',(z>.58)&((g>r*1.1)|((r>.75)&(g>.42)&(k<.42)))),('skin',(z>.15)&(z<.26)&(g>.36)&(r>g*1.17)),('silk',(z>.03)&(z<.25)&(g>r*1.2))]:
    q=verts[mask]
    print(label,len(q),q.min(0),q.max(0))
    if label=='top':
        for t in np.arange(.61,.85,.02):
            pts=q[abs(q[:,2]-t)<.01]
            if len(pts):print(round(t,2),len(pts),pts.min(0).round(3),pts.max(0).round(3))
print('weights',o.vertex_groups.keys(),s.render.fps)
for i in (1,5,7):
    s.frame_set(i)
    for name in ('Elbow.L','Hand.L','Boot.L','Boot.R'):
        bone=s.objects['A1 Pose'].pose.bones[name]
        print(i,name,bone.head,bone.tail)
