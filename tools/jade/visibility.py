"""Resolve the reference projection against the final triangles.
Sample on the UV lattice, once per chart. Do not paint hidden faces.
"""
def triangles():
    for ob in b.context.scene.objects:
        if ob.type!='MESH':continue
        mesh=ob.data
        xyz=np.empty(len(mesh.vertices)*3,np.float32)
        mesh.vertices.foreach_get('co',xyz)
        xyz=xyz.reshape(-1,3)+np.array(ob.location)
        screen=xyz[:,[0,2,1]]*np.array([2.412,-2.412,-2.412])+[470,753,0]
        uv=np.empty(len(mesh.loops)*2,np.float32)
        mesh.uv_layers.active.data.foreach_get('uv',uv)
        uv=uv.reshape(-1,2)*[size,-size]+[-.5,size-.5]
        faces=np.array([tri.vertices[:] for tri in mesh.loop_triangles])
        loops=np.array([tri.loops[:] for tri in mesh.loop_triangles])
        yield ob.name,screen[faces],uv[loops]

def samples(tris):
    # Group triangles by bounding-box area to avoid a large sparse array.
    origin=np.ceil(tris.min(axis=1)).astype(int)
    widths=np.maximum(0,np.floor(tris.max(axis=1)).astype(int)-origin+1)
    areas=widths.prod(axis=1)
    for power in range(18):
        ids=np.where((areas>=2**power)&(areas<2**(power+1)))[0]
        if not len(ids):continue
        q=np.arange(areas[ids].max())[None,:]
        x=origin[ids,0,None]+q%widths[ids,0,None]
        y=origin[ids,1,None]+q//widths[ids,0,None]
        a,b1,c=tris[ids].transpose(1,2,0)
        dx=x-a[0,:,None]
        dy=y-a[1,:,None]
        ux,uy=(b1-a)[:,:,None]
        vx,vy=(c-a)[:,:,None]
        det=ux*vy-vx*uy
        with np.errstate(divide='ignore',invalid='ignore'):
            u=(dx*vy-dy*vx)/det
            v=(dy*ux-dx*uy)/det
            i,j=np.where((u>=-1e-6)&(v>=-1e-6)&(u+v<=1.000001)&(q<areas[ids,None]))
        yield ids[i],x[i,j],y[i,j],u[i,j,None],v[i,j,None]

def interp(tri,idx,u,v):
    a=tri[idx,0]
    return a+(tri[idx,1]-a)*u+(tri[idx,2]-a)*v

layers=list(triangles())
depthMap=np.full((1200,1040),-1000.)
for name,xyz,uv in layers:
    for idx,x,y,u,v in samples((xyz[:,:,:2]-[200,155])*2):
        z=interp(xyz,idx,u,v)[:,2]
        np.maximum.at(depthMap,(y,x),z)

for name,xyz,uv in layers:
    d=xyz[:,1]-xyz[:,0]
    e=xyz[:,2]-xyz[:,0]
    normals=np.cross(d,e)
    facing=-normals[:,2]/np.maximum(1e-8,np.linalg.norm(normals,axis=1))
    for idx,x,y,u,v in samples(uv):
        p=interp(xyz,idx,u,v)
        i,j=np.rint((p[:,:2]-[200,155])*2).astype(int).T
        gap=depthMap[j,i]-p[:,2]
        weight=(gap<1.1)*np.clip((facing[idx]-.08)*5,0,1)
        sx,sy=(p[:,:2]-.5).T
        a,c=np.floor(sx).astype(int),np.floor(sy).astype(int)
        tx,ty=(sx-a)[:,None],(sy-c)[:,None]
        color=(art[c,a]*(1-tx)+art[c,a+1]*tx)*(1-ty)+(art[c+1,a]*(1-tx)+art[c+1,a+1]*tx)*ty
        # Keep the existing silhouette cleanup where a chart touches sky or grass.
        interior=(depthMap[j+1,i]>-999)&(depthMap[j-1,i]>-999)&(depthMap[j,i+1]>-999)&(depthMap[j,i-1]>-999)
        weight*=interior
        if name not in ('Scarf','Streamer','Belt','Buckle','Collar','Blade','Knot','Coat'):
            weight*=~((color[:,1]>color[:,0]+.02)&(color[:,2]<color[:,1]*.83))
        if name=='Coat':
            red,green,blue=color.T
            weight[(p[:,1]>568)&(green>red+.005)&(p[:,0]<484)]=0
            weight[(p[:,0]>545)&(p[:,1]>623)&(green>.93*red)&(blue<.7*green)]=0
        atlas[y,x,:3]+=(color-atlas[y,x,:3])*weight[:,None]

