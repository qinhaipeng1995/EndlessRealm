# The eyelids reuse the exact skinned face triangles so that closed eyes
# stay on the cheeks at grazing angles. Only the front UV island is used.
from mathutils import Vector
face=b.data.objects['Face']
data=face.data
xy=np.array([tuple(v.co+face.location) for v in data.vertices])*2.412
px=xy[:,0]+470
py=753-xy[:,2]
ids=[f for f in data.polygons if len(f.vertices)==4 and
     min(-xy[list(f.vertices),1])>45 and
     345<py[f.vertices[0]]<414 and
     408<px[f.vertices[0]]<546]
# Subdivide by barycentric interpolation, retaining the cheek curvature.
verts=[]
uvs=[]
faces=[]
weights=[]
count=1
for poly in ids:
    x0,x1=min(px[list(poly.vertices)]),max(px[list(poly.vertices)])
    if x1<425 or x0>545 or (x0>481 and x1<499):continue
    tris=[tri for tri in data.loop_triangles if tri.polygon_index==poly.index]
    for tri in tris:
        a,c,d=[np.array(data.vertices[i].co) for i in tri.vertices]
        indices={}
        for i in range(count+1):
            for j in range(count+1-i):
                point=a+((c-a)*i+(d-a)*j)/count
                wx,wy,wz=point+np.array(face.location)
                x=wx*2.412+470
                y=753-wz*2.412
                near=x<492
                cx,cy,rx,ry=(455,382,21,20) if near else (522,379,17,20)
                u,v=(x-cx)/rx,(y-cy)/ry
                distance=u*u+v*v
                indices[i,j]=len(verts)
                verts.append(point+np.array([0,.045,0]))
                weights.append(1.18-min(1.18,distance*(.43 if near else .30)))
                uvs.append(((x-395+4)/size,1-(y-330+size-120)/size))
        for i in range(count):
            for j in range(count-i):
                faces.append((indices[i,j],indices[i+1,j],indices[i,j+1]))
                if i+j+1<count:faces.append((indices[i+1,j],indices[i+1,j+1],indices[i,j+1]))
assert top_axis+row<size-121
Y,X=np.mgrid[330:444,395:570]
near=X<492
U=(X-np.where(near,455,522))/np.where(near,21,17)
V=(Y-np.where(near,382,379))/20
# Lid pigment, warm bounce light below and a tapered lash line.
weight=np.clip((1.13-U*U-V*V)*4.5,0,1)[:,:,None]
corner=((X-533)/9)**2+((Y-369)/10)**2
weight=np.maximum(weight,np.clip((1.18-corner)*4,0,1)[:,:,None])
normal=art[Y,X]
skin=np.where(near[:,:,None],np.array([.978,.737,.557]),np.array([.992,.816,.66]))
skin=skin+np.clip(V,-1,1)[:,:,None]*np.array([.038,.065,.094])
skin-=np.exp(-((V-.28)/.31)**2)[:,:,None]*np.array([.002,.04,.03])
lash=np.clip((.091-.045*U**2-np.abs(V-.2+.22*U**2))*16,0,1)[:,:,None]
tone=skin*(1-lash)+np.array([.034,.011,.008])*lash
atlas[size-120:size-6,4:179,:3]=normal*(1-weight)+tone*weight
mesh=b.data.meshes.new('Lids')
mesh.from_pydata(verts,[],faces)
mesh.uv_layers.new().data.foreach_set('uv',np.array([uvs[l.vertex_index] for l in mesh.loops],np.float32).ravel())
mesh.materials.append(mat)
lids=b.data.objects.new('Lids',mesh)
lids.location=face.location
b.context.scene.collection.objects.link(lids)
lids.shape_key_add(name='Basis')
blink=lids.shape_key_add(name='Blink')
for pt,w in zip(blink.data,weights):pt.co.y-=.11*w
for frame,val in [(1,0),(65,0),(67,1),(69,1),(72,0),(121,0)]:
    blink.value=val
    blink.keyframe_insert(data_path='value',frame=frame)
lids.data.shape_keys.animation_data.action.name='CloseEyes'
